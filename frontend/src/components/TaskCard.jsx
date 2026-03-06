import { useState } from 'react'

const PRIORITY_STYLES = {
  high: 'bg-red-100 text-red-800',
  medium: 'bg-yellow-100 text-yellow-800',
  low: 'bg-green-100 text-green-800',
}

const CATEGORY_META = {
  work: {
    label: 'Work',
    cardClass: 'card-work',
    labelClass: 'bg-work text-paper',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
      </svg>
    )
  },
  delegated: {
    label: 'Delegated',
    cardClass: 'card-delegated',
    labelClass: 'bg-delegated text-paper',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    )
  },
  personal: {
    label: 'Personal',
    cardClass: 'card-personal',
    labelClass: 'bg-personal text-paper',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
      </svg>
    )
  }
}

export default function TaskCard({ task }) {
  const [showEmail, setShowEmail] = useState(false)
  const [emailBody, setEmailBody] = useState(task.drafted_email || '')
  const [copied, setCopied] = useState(false)
  const [edited, setEdited] = useState(false)

  const meta = CATEGORY_META[task.category] || CATEGORY_META.work

  const handleEmailChange = (e) => {
    setEmailBody(e.target.value)
    setEdited(e.target.value !== task.drafted_email)
  }

  const handleReset = () => {
    setEmailBody(task.drafted_email || '')
    setEdited(false)
  }

  const copyEmail = () => {
    navigator.clipboard.writeText(emailBody)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={`${meta.cardClass} p-4 animate-slide-up`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="font-display font-semibold text-ink text-sm leading-tight flex-1">
          {task.title}
        </h3>
        <span className={`text-xs px-2 py-0.5 font-mono whitespace-nowrap ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium}`}>
          {task.priority}
        </span>
      </div>

      {/* Description */}
      <p className="text-ink/70 text-xs font-body leading-relaxed mb-3">
        {task.description}
      </p>

      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-2">
        <span className={`flex items-center gap-1 text-xs px-2 py-0.5 ${meta.labelClass} font-display font-semibold`}>
          {meta.icon}
          {meta.label}
          {task.assignee && ` — ${task.assignee}`}
        </span>
        {task.deadline && (
          <span className="flex items-center gap-1 text-xs text-muted font-body">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            {task.deadline}
          </span>
        )}
      </div>

      {/* ── EMAIL DRAFT SECTION ── */}
      {task.drafted_email && (
        <div className="mt-4 border-t border-delegated/20 pt-3">

          {/* Toggle header */}
          <button
            onClick={() => setShowEmail(!showEmail)}
            className="w-full flex items-center justify-between group"
          >
            <div className="flex items-center gap-1.5">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#5C1A3A" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              <span className="text-xs text-delegated font-display font-bold">
                Drafted Email
              </span>
              {edited && (
                <span className="text-xs bg-yellow-100 text-yellow-700 font-mono px-1.5 py-0.5 rounded">
                  edited
                </span>
              )}
            </div>
            <svg
              width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#5C1A3A" strokeWidth="2"
              className={`transition-transform duration-200 ${showEmail ? 'rotate-180' : ''}`}
            >
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>

          {showEmail && (
            <div className="mt-3 flex flex-col gap-2 animate-fade-in">

              {/* Instruction hint */}
              <p className="text-xs text-muted font-body flex items-center gap-1">
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                </svg>
                Click inside to edit before sending
              </p>

              {/* Editable textarea */}
              <textarea
                value={emailBody}
                onChange={handleEmailChange}
                rows={10}
                spellCheck
                className="w-full text-xs text-ink font-mono leading-relaxed bg-white/70 border border-delegated/30 focus:border-delegated focus:outline-none p-3 resize-none transition-colors"
                placeholder="Email body..."
              />

              {/* Char count + action buttons */}
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-muted">
                  {emailBody.length} chars
                </span>
                <div className="flex gap-2">
                  {edited && (
                    <button
                      onClick={handleReset}
                      className="flex items-center gap-1 text-xs text-muted font-display font-semibold hover:text-ink transition-colors px-2 py-1 border border-ink/10 hover:border-ink/30"
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                        <path d="M3 3v5h5"/>
                      </svg>
                      Reset
                    </button>
                  )}
                  <button
                    onClick={copyEmail}
                    className="flex items-center gap-1.5 text-xs font-display font-semibold px-3 py-1.5 transition-all bg-delegated text-paper hover:bg-delegated/80"
                  >
                    {copied ? (
                      <>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                        Copied!
                      </>
                    ) : (
                      <>
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                        </svg>
                        Copy email
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
