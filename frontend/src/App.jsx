import { useState, useEffect } from 'react'
import axios from 'axios'
import AudioInput from './components/AudioInput'
import KanbanBoard from './components/KanbanBoard'
import TranscriptPanel from './components/TranscriptPanel'
import ProcessingOverlay from './components/ProcessingOverlay'

const API_BASE = import.meta.env.VITE_API_URL || ''

export default function App() {
  const [state, setState] = useState('idle') // idle | processing | results | error
  const [tasks, setTasks] = useState([])
  const [transcript, setTranscript] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [processingStage, setProcessingStage] = useState(0)
  const [backendOnline, setBackendOnline] = useState(null)

  // Check backend health on mount
  useEffect(() => {
    axios.get(`${API_BASE}/api/health`)
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false))
  }, [])

  const handleSubmit = async (audioBlob) => {
    setState('processing')
    setProcessingStage(0)
    setErrorMsg('')

    // Simulate stage progression
    const stageTimer = setInterval(() => {
      setProcessingStage(s => Math.min(s + 1, 3))
    }, 1800)

    try {
      const formData = new FormData()
      const filename = audioBlob.name || 'recording.webm'
      formData.append('audio', audioBlob, filename)

      const response = await axios.post(`${API_BASE}/api/process`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000
      })

      clearInterval(stageTimer)
      setProcessingStage(3)

      await new Promise(r => setTimeout(r, 400))

      setTranscript(response.data.transcript || '')
      setTasks(response.data.tasks || [])
      setState('results')
    } catch (err) {
      clearInterval(stageTimer)
      const msg = err.response?.data?.error || err.message || 'Something went wrong'
      setErrorMsg(msg)
      setState('error')
    }
  }

  const handleReset = () => {
    setState('idle')
    setTasks([])
    setTranscript('')
    setErrorMsg('')
    setProcessingStage(0)
  }

  const totalWork = tasks.filter(t => t.category === 'work').length
  const totalDelegated = tasks.filter(t => t.category === 'delegated').length
  const totalPersonal = tasks.filter(t => t.category === 'personal').length

  return (
    <div className="min-h-screen bg-paper">
      {/* Grain overlay */}
      <div className="grain-overlay" />

      {/* Header */}
      <header className="border-b border-ink/10 bg-paper/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 bg-accent flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
              </svg>
            </div>
            <div>
              <h1 className="font-display font-bold text-ink leading-none">VoiceTask AI</h1>
              <p className="font-body text-muted text-xs mt-0.5">AI Sprint — Week 4</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Backend status */}
            <div className="hidden sm:flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                backendOnline === null ? 'bg-yellow-400 animate-pulse' :
                backendOnline ? 'bg-green-500' : 'bg-accent'
              }`} />
              <span className="text-xs text-muted font-body">
                {backendOnline === null ? 'Checking...' : backendOnline ? 'Backend online' : 'Backend offline'}
              </span>
            </div>

            {/* Tech stack badges */}
            <div className="hidden md:flex gap-2">
              {['Whisper-v3', 'Llama-3-70b', 'LangGraph'].map(badge => (
                <span key={badge} className="text-xs font-mono bg-ink/5 text-muted px-2 py-1 border border-ink/10">
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">

        {/* Idle / Input state */}
        {state === 'idle' && (
          <div className="animate-fade-in">
            {/* Hero */}
            <div className="mb-12">
              <div className="flex items-end gap-4 mb-4">
                <h2 className="font-display font-extrabold text-4xl md:text-5xl text-ink leading-none">
                  Speak your tasks.<br />
                  <span className="text-accent">We'll sort them.</span>
                </h2>
              </div>
              <p className="font-body text-muted text-lg max-w-xl">
                Record a voice note or upload an audio file. Our AI extracts, categorises, and drafts emails for delegated tasks — automatically.
              </p>
            </div>

            {/* Input card */}
            <div className="max-w-xl mx-auto bg-cream border border-ink/10 p-8">
              <AudioInput onSubmit={handleSubmit} isProcessing={state === 'processing'} />
            </div>

            {/* How it works */}
            <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-px bg-ink/10">
              {[
                { step: '01', label: 'Record or upload', desc: 'Voice note up to any length' },
                { step: '02', label: 'Whisper transcribes', desc: 'Groq-powered, < 2 seconds' },
                { step: '03', label: 'LangGraph routes', desc: 'Work → Delegated → Personal' },
                { step: '04', label: 'Kanban + Emails', desc: 'Cards + drafted emails ready' },
              ].map(item => (
                <div key={item.step} className="bg-paper p-6">
                  <div className="font-mono text-accent text-sm mb-2">{item.step}</div>
                  <div className="font-display font-bold text-ink text-sm mb-1">{item.label}</div>
                  <div className="font-body text-muted text-xs">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Processing state */}
        {state === 'processing' && (
          <div className="animate-fade-in">
            <ProcessingOverlay stage={processingStage} />
          </div>
        )}

        {/* Error state */}
        {state === 'error' && (
          <div className="animate-fade-in max-w-xl mx-auto text-center py-16">
            <div className="w-16 h-16 bg-accent/10 border border-accent/30 flex items-center justify-center mx-auto mb-6">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#E8441A" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            </div>
            <h3 className="font-display font-bold text-xl text-ink mb-2">Processing failed</h3>
            <p className="font-body text-muted text-sm mb-6">{errorMsg}</p>
            <button onClick={handleReset} className="btn-primary">
              Try again
            </button>
          </div>
        )}

        {/* Results state */}
        {state === 'results' && (
          <div className="animate-fade-in">
            {/* Results header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="font-display font-extrabold text-2xl text-ink">
                  {tasks.length} task{tasks.length !== 1 ? 's' : ''} extracted
                </h2>
                <div className="flex gap-4 mt-1">
                  {[
                    { label: 'Work', count: totalWork, color: 'text-work' },
                    { label: 'Delegated', count: totalDelegated, color: 'text-delegated' },
                    { label: 'Personal', count: totalPersonal, color: 'text-personal' },
                  ].map(s => (
                    <span key={s.label} className={`font-body text-sm ${s.color}`}>
                      {s.count} {s.label}
                    </span>
                  ))}
                </div>
              </div>
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2.5 border border-ink/20 text-sm font-display font-semibold hover:border-ink transition-all"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                </svg>
                New Recording
              </button>
            </div>

            {/* Transcript */}
            {transcript && (
              <div className="mb-8">
                <TranscriptPanel transcript={transcript} />
              </div>
            )}

            {/* Kanban Board */}
            {tasks.length > 0 ? (
              <KanbanBoard tasks={tasks} />
            ) : (
              <div className="text-center py-16 border border-dashed border-ink/10">
                <p className="font-body text-muted">No tasks were found in the transcript.</p>
                <button onClick={handleReset} className="mt-4 btn-primary">Try again</button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-ink/10 py-6">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
          <p className="font-body text-xs text-muted">VoiceTask AI — 12 Weeks AI Sprint · Week 4</p>
          <p className="font-mono text-xs text-muted/50">Whisper · Llama-3-70b · LangGraph · Groq</p>
        </div>
      </footer>
    </div>
  )
}
