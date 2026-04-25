# Visionary - AI Scene Intelligence

Visionary is a full-stack multimodal application that utilizes state-of-the-art Vision-Language Models (VLMs) to analyze images. It performs object detection, spatial relationship reasoning, and generates natural language scene summaries with text-to-speech (TTS) playback.

## Features
- **Multimodal AI Integration:** Supports local execution via [Ollama](https://ollama.com/) (using the `llava` model) and cloud execution via OpenAI (`gpt-4-vision-preview`) and Google Gemini (`gemini-pro-vision`).
- **Comprehensive Scene Analysis:** Detects prominent objects, their attributes, and spatial positions relative to the frame.
- **Analysis History:** Keeps track of your previously analyzed images and their scene summaries in an intuitive React frontend.
- **Text-to-Speech (TTS):** Generates and plays audio narrations of the scene summaries.

## Tech Stack
- **Backend:** FastAPI (Python), `ollama`, `openai`, `google-generativeai`, `pyttsx3`.
- **Frontend:** React, Vite, CSS, `lucide-react`.

## Setup Instructions

### Prerequisites
1. Python 3.8+ installed.
2. Node.js (for React frontend) installed.
3. [Ollama](https://ollama.com/) installed and running locally.

### 1. Backend Setup
Navigate to the root directory and set up the Python environment:
```bash
# Create and activate a virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Ensure Ollama has the llava model
ollama pull llava
```
*(Alternatively, you can run the provided `setup.sh` script to automate this backend setup.)*

### 2. Frontend Setup
Open a new terminal and set up the React app:
```bash
cd frontend
npm install
```

## Running the Application

You will need two separate terminal windows to run both the backend and frontend simultaneously.

### Start the Backend
From the root directory:
```bash
source venv/bin/activate
uvicorn main:app --reload
```
The backend API will run on `http://localhost:8000`.

### Start the Frontend
From the `frontend` directory:
```bash
npm run dev
```
The React frontend will be available at `http://localhost:5173`. Open this URL in your browser to use the application.

## Usage
1. Open the frontend in your browser.
2. Upload an image or drag-and-drop.
3. Select your desired AI Model Engine (Local Ollama is the default).
4. (Optional) Provide an API key if using cloud models like OpenAI or Google Gemini.
5. Click **Run Analysis** and view the detailed object extraction and audio-enabled scene summary.
