from fastapi import FastAPI, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import ollama
import pyttsx3
import base64
from io import BytesIO
from PIL import Image
import json
import openai
import google.generativeai as genai

app = FastAPI(title="Visionary - AI Scene Intelligence")

# Add CORS middleware to allow React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def speak_text(text: str):
    """
    Synchronous TTS speaking function meant to be run in a BackgroundTask.
    """
    engine = pyttsx3.init()
    engine.setProperty('rate', 150)
    engine.say(text)
    engine.runAndWait()

@app.post("/api/speak")
async def api_speak(text: str = Form(...), background_tasks: BackgroundTasks = BackgroundTasks()):
    """
    Endpoint to trigger TTS without blocking the request.
    """
    background_tasks.add_task(speak_text, text)
    return {"status": "speaking", "text": text}


def process_analysis(b64_img: str, model_id: str, api_key: str) -> dict:
    """
    Routes the base64 image and prompt to the appropriate LLM provider.
    Enforces a strict JSON Schema output.
    """
    prompt = """
    Analyze this image and return ONLY a valid JSON object. Do not include markdown code blocks or any other text outside the JSON.
    The JSON must follow this exact structure:
    {
      "objects": [
        {
          "name": "Person",
          "attributes": ["large", "smiling"],
          "position": ["center-left foreground"]
        },
        {
          "name": "Cat",
          "attributes": ["white with light orange patches", "small"],
          "position": ["upper-center foreground", "on top of head"]
        }
      ],
      "scene_summary": "A smiling person is holding a small white and orange cat on top of their head."
    }
    
    Identify all prominent objects, list 1-3 descriptive attributes for each, describe their spatial position relative to the frame and other objects, and provide a 1-sentence scene_summary.
    """
    
    provider, model_name = model_id.split(":")
    
    try:
        if provider == "ollama":
            # Local Ollama
            response = ollama.generate(
                model=model_name,
                prompt=prompt,
                images=[b64_img],
                format='json',
                context=[],
                options={"temperature": 0.0}
            )
            raw_text = response.get('response', '{}')
            return json.loads(raw_text)
            
        elif provider == "openai":
            if not api_key:
                return {"error": "API Key is required for OpenAI models."}
                
            client = openai.OpenAI(api_key=api_key)
            response = client.chat.completions.create(
                model=model_name,
                response_format={ "type": "json_object" },
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt},
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:image/jpeg;base64,{b64_img}"
                                }
                            }
                        ]
                    }
                ]
            )
            raw_text = response.choices[0].message.content
            return json.loads(raw_text)
            
        elif provider == "gemini":
            if not api_key:
                return {"error": "API Key is required for Gemini models."}
                
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel(model_name, generation_config={"response_mime_type": "application/json"})
            response = model.generate_content([
                {"mime_type": "image/jpeg", "data": b64_img},
                prompt
            ])
            return json.loads(response.text)
            
        else:
            return {"error": f"Unknown provider: {provider}"}
            
    except Exception as e:
        return {"error": f"Failed to connect or parse ({provider}): {str(e)}"}

@app.post("/api/analyze")
async def api_analyze(
    file: UploadFile = File(None), 
    image_b64: str = Form(None),
    model: str = Form("ollama:llava"),
    api_key: str = Form("")
):
    """
    Accepts either an uploaded file or a raw base64 string from the webcam.
    Sends to the requested LLM and returns structured JSON.
    """
    try:
        b64_img = None
        if file is not None:
            contents = await file.read()
            image = Image.open(BytesIO(contents))
            buffered = BytesIO()
            if image.mode == 'RGBA':
                image = image.convert('RGB')
            image.save(buffered, format="JPEG")
            b64_img = base64.b64encode(buffered.getvalue()).decode("utf-8")
        elif image_b64 is not None:
            if "base64," in image_b64:
                b64_img = image_b64.split("base64,")[1]
            else:
                b64_img = image_b64
        else:
            return JSONResponse(status_code=400, content={"error": "No image provided."})
            
        result = process_analysis(b64_img, model, api_key)
        return result
    
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
