import { useEffect, useState } from 'react'
import './LaunchScreen.css'

interface Props {
  onComplete: () => void
}

export default function LaunchScreen({ onComplete }: Props) {
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    // Start exit animation at 2.8s, call onComplete after it finishes (0.8s)
    const t1 = setTimeout(() => setExiting(true),  2800)
    const t2 = setTimeout(() => onComplete(),       3600)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [onComplete])

  return (
    <div className={`launch${exiting ? ' launch-exit' : ''}`}>

      {/* Ambient glows */}
      <div className="launch-glow launch-glow-1" />
      <div className="launch-glow launch-glow-2" />
      <div className="launch-glow launch-glow-3" />

      {/* Grid lines (subtle editorial texture) */}
      <div className="launch-grid" />

      {/* Centre content */}
      <div className="launch-body">

        {/* Icon */}
        <div className="launch-icon-wrap">
          <div className="launch-icon-ring" />
          <div className="launch-icon-ring launch-icon-ring-2" />
          <div className="launch-icon">A</div>
          <div className="launch-orbit-dot" />
        </div>

        {/* Brand name */}
        <h1 className="launch-name">
          AI<em>gen</em>
        </h1>

        {/* Tagline */}
        <p className="launch-tagline">
          AI Requirements Generator
        </p>

        {/* Separator */}
        <div className="launch-sep" />

        {/* Powered by */}
        <div className="launch-powered">
          <span className="launch-powered-label">Powered by</span>
          <span className="launch-powered-stack">
            <span className="launch-chip groq">Groq</span>
            <span className="launch-times">×</span>
            <span className="launch-chip llama">LLaMA 3.3 70B</span>
          </span>
        </div>

      </div>

      {/* Bottom progress bar */}
      <div className="launch-progress-track">
        <div className="launch-progress-fill" />
      </div>

    </div>
  )
}
