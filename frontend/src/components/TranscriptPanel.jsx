import { useState } from 'react'

export default function TranscriptPanel({ transcript }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className="border border-ink/10 bg-cream">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-ink/5 transition-colors"
      >
        <div className="flex items-center gap-3">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
          <span className="font-display font-semibold text-sm text-ink">Raw Transcript</span>
        </div>
        <svg
          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          className={`text-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {expanded && (
        <div className="px-5 pb-5 animate-fade-in">
          <p className="font-body text-sm text-ink/80 leading-relaxed italic border-l-2 border-muted/30 pl-4">
            "{transcript}"
          </p>
        </div>
      )}
    </div>
  )
}
