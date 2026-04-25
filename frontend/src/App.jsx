import { useState, useRef } from 'react'
import { Upload, Image as ImageIcon, Box, Volume2, Loader2, Sparkles, Clock } from 'lucide-react'
import './index.css'

function App() {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [model, setModel] = useState('ollama:llava')
  const [apiKey, setApiKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)
  const [history, setHistory] = useState([])
  const fileInputRef = useRef(null)

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      setFile(selectedFile)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreview(reader.result)
      }
      reader.readAsDataURL(selectedFile)
      
      // Reset state
      setResults(null)
      setError(null)
    }
  }

  const runAnalysis = async () => {
    if (!file && !preview) {
      setError("Please select an image first.")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      if (file) {
        formData.append('file', file)
      } else if (preview) {
        formData.append('image_b64', preview)
      }
      formData.append('model', model)
      if (apiKey) {
        formData.append('api_key', apiKey)
      }

      const response = await fetch('http://localhost:8000/api/analyze', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (response.ok && !data.error) {
        setResults(data)
        setHistory(prev => [{
          id: Date.now(),
          image: preview,
          results: data,
          timestamp: new Date().toLocaleTimeString()
        }, ...prev])
      } else {
        setError(data.error || "Failed to analyze image.")
      }
    } catch (err) {
      setError("Failed to connect to the backend server. Is it running?")
    } finally {
      setLoading(false)
    }
  }

  const speakSummary = async (text) => {
    try {
      const formData = new FormData()
      formData.append('text', text)
      await fetch('http://localhost:8000/api/speak', {
        method: 'POST',
        body: formData,
      })
    } catch (err) {
      console.error("Failed to speak", err)
    }
  }

  return (
    <div className="app-container">
      {/* Sidebar Area */}
      <aside className="sidebar">
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '2.5rem' }}>
            <Sparkles size={32} color="var(--accent-color)" /> Visionary
          </h1>
          <p style={{ color: 'var(--text-light)', marginBottom: '2rem' }}>AI Scene Intelligence</p>
        </div>

        <h3>INPUT IMAGE</h3>
        <div 
          className="upload-area" 
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileSelect} 
            accept="image/*"
          />
          <Upload size={32} color="var(--text-light)" style={{ marginBottom: '10px' }} />
          <p>Drop image here or click to browse</p>
        </div>

        {preview && (
          <img src={preview} alt="Preview" className="image-preview" />
        )}

        <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '1rem 0' }} />

        <h3>ANALYSIS PARAMETERS</h3>
        <div className="control-group">
          <label>Model Engine</label>
          <select value={model} onChange={e => setModel(e.target.value)}>
            <option value="ollama:llava">Local: Ollama (llava)</option>
            <option value="openai:gpt-4-vision-preview">Cloud: OpenAI (GPT-4V)</option>
            <option value="gemini:gemini-pro-vision">Cloud: Google (Gemini Pro)</option>
          </select>
        </div>

        {(model.startsWith('openai') || model.startsWith('gemini')) && (
          <div className="control-group" style={{ marginTop: '1rem' }}>
            <label>API Key</label>
            <input 
              type="password" 
              placeholder="Required for cloud models"
              value={apiKey} 
              onChange={e => setApiKey(e.target.value)} 
            />
          </div>
        )}

        <button 
          className="btn-primary" 
          onClick={runAnalysis} 
          disabled={loading || (!file && !preview)}
          style={{ marginTop: '1.5rem' }}
        >
          {loading ? (
            <>
              <div className="loading-spinner"></div> Analyzing...
            </>
          ) : (
            <>
              <ImageIcon size={20} /> Run Analysis
            </>
          )}
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem', fontFamily: '"Georgia", serif' }}>Analysis Report</h2>
        <div style={{ marginBottom: '2rem', color: 'var(--text-light)' }}>
          View comprehensive scene breakdown and prominent objects.
        </div>

        {error && (
          <div className="error-box">
            <strong>Error:</strong> {error}
          </div>
        )}

        {!results && !error && !loading && (
          <div style={{ textAlign: 'center', color: 'var(--text-light)', marginTop: '5rem' }}>
            <Box size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
            <p>Upload an image and run analysis to see results.</p>
          </div>
        )}

        {loading && (
          <div style={{ textAlign: 'center', marginTop: '5rem', color: 'var(--text-light)' }}>
            <div className="loading-spinner" style={{ width: '48px', height: '48px', margin: '0 auto 1rem', borderTopColor: 'var(--accent-color)', borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: 'transparent', borderWidth: '4px' }}></div>
            <p>Analyzing visually using the selected model...</p>
          </div>
        )}

        {results && (
          <>
            <div style={{ marginBottom: '1.5rem', fontWeight: '600', fontSize: '1.1rem' }}>
              Object Detection &bull; {results.objects?.length || 0} objects found
            </div>

            <div className="objects-grid">
              {results.objects?.map((obj, idx) => (
                <div key={idx} className="object-card">
                  <div className="object-title">
                    <Box size={20} color="var(--accent-color)" /> {obj.name || "Unknown"}
                  </div>
                  <div className="tags-container" style={{ marginBottom: '0.75rem' }}>
                    {obj.attributes?.map((attr, i) => (
                      <span key={i} className="tag tag-attr">{attr}</span>
                    ))}
                  </div>
                  <div className="tags-container">
                    {obj.position?.map((pos, i) => (
                      <span key={i} className="tag tag-pos">{pos}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {results.scene_summary && (
              <div className="scene-summary">
                <button 
                  className="btn-speak" 
                  onClick={() => speakSummary(results.scene_summary)}
                  title="Play Summary Audio"
                >
                  <Volume2 size={24} />
                </button>
                <div className="summary-content">
                  <h4>Scene Understanding</h4>
                  <p>{results.scene_summary}</p>
                </div>
              </div>
            )}
          </>
        )}

        {/* History Section */}
        {history.length > 0 && (
          <div className="history-section">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-main)', fontSize: '1.2rem', marginBottom: '1.5rem', textTransform: 'none' }}>
              <Clock size={20} /> Analysis History
            </h3>
            
            {history.map((item) => (
              <div key={item.id} className="history-item">
                <img src={item.image} alt="History Preview" className="history-image" />
                <div className="history-details">
                  <div className="history-header">
                    <span>{item.results.objects?.length || 0} objects detected</span>
                    <span className="history-time">{item.timestamp}</span>
                  </div>
                  
                  {item.results.scene_summary && (
                    <div className="history-summary">
                      {item.results.scene_summary}
                    </div>
                  )}
                  
                  <div className="history-stats">
                    <Box size={16} /> 
                    <span style={{ marginLeft: '4px' }}>
                      {item.results.objects?.map(o => o.name).join(', ') || 'No objects identified'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default App
