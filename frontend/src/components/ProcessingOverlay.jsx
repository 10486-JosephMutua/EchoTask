const STAGES = [
  { label: 'Uploading audio...', icon: '⟳' },
  { label: 'Transcribing with Whisper-v3...', icon: '◎' },
  { label: 'Extracting tasks with Llama-3-70b...', icon: '◈' },
  { label: 'Routing through LangGraph...', icon: '◇' },
]

export default function ProcessingOverlay({ stage = 0 }) {
  return (
    <div className="flex flex-col items-center gap-8 py-12">
      {/* Spinner */}
      <div className="relative w-20 h-20">
        <div className="absolute inset-0 border-2 border-ink/10 rounded-full" />
        <div className="absolute inset-0 border-2 border-t-accent border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin" />
        <div className="absolute inset-3 border border-t-transparent border-r-accent border-b-transparent border-l-transparent rounded-full animate-spin-slow" style={{ animationDirection: 'reverse' }} />
      </div>

      {/* Stages */}
      <div className="flex flex-col gap-2 w-full max-w-xs">
        {STAGES.map((s, i) => (
          <div
            key={i}
            className={`flex items-center gap-3 px-4 py-2.5 transition-all duration-300 ${
              i === stage ? 'bg-ink text-paper' : i < stage ? 'text-ink/40' : 'text-ink/20'
            }`}
          >
            <span className={`font-mono text-sm ${i === stage ? 'animate-pulse' : ''}`}>{s.icon}</span>
            <span className="font-body text-sm">{s.label}</span>
            {i < stage && <span className="ml-auto text-accent">✓</span>}
          </div>
        ))}
      </div>
    </div>
  )
}
