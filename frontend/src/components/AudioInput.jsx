import { useRef, useState, useEffect } from 'react'
import { useAudioRecorder } from '../hooks/useAudioRecorder'

export default function AudioInput({ onSubmit, isProcessing }) {
  const { isRecording, duration, audioBlob, error, startRecording, stopRecording, reset, formatDuration } = useAudioRecorder()
  const fileInputRef = useRef(null)
  const audioRef = useRef(null)
  const [uploadedFile, setUploadedFile] = useState(null)
  const [mode, setMode] = useState('record') // 'record' | 'upload'
  const [audioURL, setAudioURL] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)

  const activeBlob = mode === 'record' ? audioBlob : uploadedFile

  // Create object URL when audioBlob changes, revoke on cleanup
  useEffect(() => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob)
      setAudioURL(url)
      setCurrentTime(0)
      return () => URL.revokeObjectURL(url)
    } else {
      setAudioURL(null)
      setIsPlaying(false)
      setCurrentTime(0)
      setAudioDuration(0)
    }
  }, [audioBlob])

  const togglePlayback = () => {
    if (!audioRef.current) return
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play()
    }
  }

  const handleSeek = (e) => {
    const val = parseFloat(e.target.value)
    setCurrentTime(val)
    if (audioRef.current) audioRef.current.currentTime = val
  }

  const formatTime = (secs) => {
    if (!secs || isNaN(secs)) return '0:00'
    const m = Math.floor(secs / 60)
    const s = Math.floor(secs % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      setUploadedFile(file)
      reset()
    }
  }

  const handleSubmit = () => {
    if (activeBlob) onSubmit(activeBlob)
  }

  const handleReset = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ''
    }
    reset()
    setUploadedFile(null)
    setAudioURL(null)
    setIsPlaying(false)
    setCurrentTime(0)
    setAudioDuration(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const progressPercent = audioDuration > 0 ? (currentTime / audioDuration) * 100 : 0
  const bars = Array.from({ length: 20 }, (_, i) => i)

  return (
    <div className="w-full">
      {/* Mode Toggle */}
      <div className="flex mb-6 border border-ink/20">
        <button
          onClick={() => { setMode('record'); handleReset() }}
          className={`flex-1 py-2.5 font-display font-semibold text-sm transition-all ${
            mode === 'record' ? 'bg-ink text-paper' : 'bg-transparent text-muted hover:text-ink'
          }`}
        >
          Record Voice
        </button>
        <button
          onClick={() => { setMode('upload'); handleReset() }}
          className={`flex-1 py-2.5 font-display font-semibold text-sm transition-all ${
            mode === 'upload' ? 'bg-ink text-paper' : 'bg-transparent text-muted hover:text-ink'
          }`}
        >
          Upload File
        </button>
      </div>

      {mode === 'record' && (
        <div className="flex flex-col items-center gap-6">
          {/* Waveform visualizer */}
          <div className="flex items-center justify-center gap-1 h-10">
            {bars.map((i) => (
              <div
                key={i}
                className={`w-1 rounded-full bg-accent transition-all duration-150 ${
                  isRecording ? 'waveform-bar' : 'h-1 opacity-30'
                }`}
                style={isRecording ? {
                  animationDelay: `${i * 0.04}s`,
                  animationDuration: `${0.5 + (i % 5) * 0.15}s`
                } : {}}
              />
            ))}
          </div>

          {/* Timer — shown while recording */}
          {isRecording && (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              <span className="font-mono text-3xl font-medium text-ink">
                {formatDuration(duration)}
              </span>
            </div>
          )}

          {/* Record button — only shown when no blob yet */}
          {!audioBlob && (
            <>
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isProcessing}
                className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-200 ${
                  isRecording
                    ? 'bg-accent recording-ring'
                    : 'bg-ink hover:bg-accent'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {isRecording ? (
                  <div className="w-6 h-6 bg-paper rounded-sm" />
                ) : (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-paper">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" fill="currentColor"/>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="12" y1="19" x2="12" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                    <line x1="8" y1="23" x2="16" y2="23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                )}
              </button>
              {!isRecording && (
                <p className="text-muted text-sm font-body">Click to start recording</p>
              )}
            </>
          )}

          {/* ── REVIEW STATE — shown after recording stops ── */}
          {audioBlob && !isRecording && (
            <div className="w-full flex flex-col gap-5 animate-fade-in">

              {/* Review header banner */}
              <div className="flex items-center gap-2 bg-ink/5 border border-ink/10 px-4 py-2.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#E8441A" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <p className="font-display font-semibold text-ink text-xs">
                  Review your recording — happy with it?
                </p>
              </div>

              {/* Hidden audio element */}
              <audio
                ref={audioRef}
                src={audioURL}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => { setIsPlaying(false); setCurrentTime(0) }}
                onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
                onLoadedMetadata={() => setAudioDuration(audioRef.current?.duration || 0)}
              />

              {/* Player */}
              <div className="w-full bg-white/50 border border-ink/10 px-4 py-4 flex items-center gap-4">
                {/* Play/Pause */}
                <button
                  onClick={togglePlayback}
                  className="w-11 h-11 bg-ink flex items-center justify-center flex-shrink-0 hover:bg-accent transition-colors rounded-full"
                >
                  {isPlaying ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                      <rect x="6" y="4" width="4" height="16" rx="1"/>
                      <rect x="14" y="4" width="4" height="16" rx="1"/>
                    </svg>
                  ) : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                      <polygon points="6,3 20,12 6,21"/>
                    </svg>
                  )}
                </button>

                {/* Progress track */}
                <div className="flex-1 flex flex-col gap-2">
                  <div className="relative w-full h-2 bg-ink/10 rounded-full cursor-pointer">
                    {/* Fill */}
                    <div
                      className="absolute left-0 top-0 h-full bg-accent rounded-full transition-all duration-100"
                      style={{ width: `${progressPercent}%` }}
                    />
                    {/* Scrubber thumb — invisible range input on top */}
                    <input
                      type="range"
                      min="0"
                      max={audioDuration || 1}
                      step="0.01"
                      value={currentTime}
                      onChange={handleSeek}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                  <div className="flex justify-between">
                    <span className="font-mono text-xs text-muted">{formatTime(currentTime)}</span>
                    <span className="font-mono text-xs text-muted">{formatTime(audioDuration || duration)}</span>
                  </div>
                </div>
              </div>

              {/* Decision buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleReset}
                  className="flex items-center justify-center gap-2 px-4 py-3 border border-ink/30 text-ink font-display font-semibold text-sm hover:border-accent hover:text-accent transition-all"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
                    <path d="M3 3v5h5"/>
                  </svg>
                  Re-record
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={isProcessing}
                  className="btn-primary flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  {isProcessing ? 'Processing...' : 'Looks good →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {mode === 'upload' && (
        <div className="flex flex-col items-center gap-6">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="w-full border-2 border-dashed border-ink/20 hover:border-accent transition-colors cursor-pointer p-12 flex flex-col items-center gap-3"
          >
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" className="text-muted">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              <polyline points="17 8 12 3 7 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <line x1="12" y1="3" x2="12" y2="15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            {uploadedFile ? (
              <div className="text-center">
                <p className="font-display font-semibold text-ink">{uploadedFile.name}</p>
                <p className="text-muted text-sm">{(uploadedFile.size / 1024).toFixed(1)} KB</p>
              </div>
            ) : (
              <div className="text-center">
                <p className="font-display font-semibold text-ink">Drop audio file here</p>
                <p className="text-muted text-sm">.wav, .mp3, .m4a, .webm supported</p>
              </div>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.wav,.mp3,.m4a,.webm,.ogg"
            className="hidden"
            onChange={handleFileUpload}
          />
          {uploadedFile && (
            <div className="flex gap-3">
              <button onClick={handleReset} className="px-5 py-2.5 border border-ink/30 text-ink font-display font-semibold text-sm hover:border-ink transition-all">
                Clear
              </button>
              <button
                onClick={handleSubmit}
                disabled={isProcessing}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? 'Processing...' : 'Extract Tasks →'}
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mt-4 text-accent text-sm font-body text-center">{error}</p>
      )}
    </div>
  )
}
