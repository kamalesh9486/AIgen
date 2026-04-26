import { useState, useRef, useCallback, useEffect } from 'react'
import { generateArchitecture, MAX_FILE_BYTES } from './utils/architectureLlm'
import { generatePptx } from './utils/architecturePptx'
import type { ArchDocument } from './utils/architectureLlm'
import './ArchitecturePage.css'

interface UploadedDoc { id: string; name: string; text: string }

interface Props { onBack: () => void }

const MAX_TRANSCRIPT_CHARS = 50_000

export default function ArchitecturePage({ onBack }: Props) {
  const [tab,            setTab]            = useState<'paste' | 'upload'>('paste')
  const [transcript,     setTranscript]     = useState('')
  const [transcriptFile, setTranscriptFile] = useState('')
  const [docs,           setDocs]           = useState<UploadedDoc[]>([])
  const [loading,        setLoading]        = useState(false)
  const [exporting,      setExporting]      = useState(false)
  const [error,          setError]          = useState('')
  const [parseError,     setParseError]     = useState('')
  const [result,         setResult]         = useState<ArchDocument | null>(null)
  const [retryIn,        setRetryIn]        = useState<number | null>(null)

  const txFileRef  = useRef<HTMLInputElement>(null)
  const docFileRef = useRef<HTMLInputElement>(null)
  const retryRef   = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Auto-retry countdown ──────────────────────────────────
  useEffect(() => {
    if (retryIn === null) return
    if (retryIn <= 0) { setRetryIn(null); generate(); return }
    retryRef.current = setInterval(() =>
      setRetryIn(prev => (prev !== null ? prev - 1 : null)), 1000)
    return () => { if (retryRef.current) clearInterval(retryRef.current) }
  }, [retryIn]) // eslint-disable-line react-hooks/exhaustive-deps

  const cancelRetry = () => {
    if (retryRef.current) clearInterval(retryRef.current)
    setRetryIn(null); setError('')
  }

  // ── File helpers ──────────────────────────────────────────
  const readText = (file: File): Promise<string> =>
    new Promise((res, rej) => {
      const r = new FileReader(); r.readAsText(file)
      r.onload = () => res(r.result as string); r.onerror = rej
    })

  const handleTxFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      setError(`File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is 1 MB.`)
      e.target.value = ''; return
    }
    setTranscript(await readText(file)); setTranscriptFile(file.name)
    e.target.value = ''
  }

  const handleDocFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    const oversized = files.find(f => f.size > MAX_FILE_BYTES)
    if (oversized) {
      setError(`"${oversized.name}" exceeds 1 MB.`); e.target.value = ''; return
    }
    const newDocs = await Promise.all(
      files.map(async file => ({
        id:   crypto.randomUUID(),
        name: file.name,
        text: file.type === 'application/pdf' ? '[PDF skipped — paste as text]' : await readText(file),
      }))
    )
    setDocs(prev => [...prev, ...newDocs]); e.target.value = ''
  }

  const removeDoc = useCallback((id: string) => setDocs(prev => prev.filter(d => d.id !== id)), [])

  // ── Generate ──────────────────────────────────────────────
  const generate = async () => {
    if (!transcript.trim()) { setError('Please provide a transcript or requirements document.'); return }
    if (transcript.length > MAX_TRANSCRIPT_CHARS) {
      setError(`Transcript too long (${transcript.length.toLocaleString()} chars). Max is 50,000.`); return
    }
    setLoading(true); setError(''); setParseError(''); setResult(null)
    try {
      const docResult = await generateArchitecture(
        transcript,
        docs.map(d => ({ name: d.name, text: d.text }))
      )
      setResult(docResult)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      if (msg.includes('429') || msg.toLowerCase().includes('rate_limit')) {
        setError('RATE_LIMIT'); setRetryIn(65)
      } else if (msg.includes('not valid JSON') || msg.includes('missing fields')) {
        setParseError(msg)
      } else {
        setError(`Error: ${msg}`)
      }
    } finally {
      setLoading(false)
    }
  }

  // ── Export ────────────────────────────────────────────────
  const handleExport = async () => {
    if (!result) return
    setExporting(true)
    try {
      const blob = await generatePptx(result)
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `architecture_${Date.now()}.pptx`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      setError(`Export failed: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setExporting(false)
    }
  }

  // ── Slide layer colour palette (matches PPTX) ─────────────
  const LAYER_COLOURS = ['#dbeafe', '#dcfce7', '#fef9c3', '#fce7f3', '#ede9fe']

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="app arch-page">
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />

      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <button className="tc-back-btn" onClick={onBack} type="button" title="Back to home">←</button>
            <div className="brand-icon arch-brand-icon">SA</div>
            <div>
              <div className="brand-name">Arch<em>gen</em></div>
              <div className="brand-sub">AI Architecture Document Generator</div>
            </div>
          </div>
          <div className="header-badge arch-badge">
            <span className="badge-dot arch-badge-dot" />
            Groq · LLaMA 3.3 70B
          </div>
        </div>
      </header>

      <main className="main-layout">

        {/* LEFT: Input */}
        <div className="panel input-panel">
          <div className="field">
            <label className="field-label">Meeting Transcript / Requirements</label>
            <div className="tab-group">
              <button className={`tab-btn${tab === 'paste'  ? ' active' : ''}`} onClick={() => setTab('paste')}  type="button">Paste Text</button>
              <button className={`tab-btn${tab === 'upload' ? ' active' : ''}`} onClick={() => setTab('upload')} type="button">Upload File</button>
            </div>

            {tab === 'paste' ? (
              <textarea
                className="text-input textarea"
                value={transcript}
                onChange={e => setTranscript(e.target.value)}
                placeholder="Paste meeting transcript, design brief, or requirements here — include component names, integrations, user roles, and workflows…"
                rows={14}
              />
            ) : (
              <div
                className="drop-zone"
                onClick={() => txFileRef.current?.click()}
                role="button" tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && txFileRef.current?.click()}
              >
                <span className="drop-icon">↑</span>
                <span className="drop-label">{transcriptFile || 'Click to upload'}</span>
                <span className="drop-sub">.txt · .md supported</span>
                {transcriptFile && <span className="drop-success">✓ {transcriptFile}</span>}
                <input ref={txFileRef} type="file" accept=".txt,.md" style={{ display: 'none' }} onChange={handleTxFile} />
              </div>
            )}
          </div>

          <div className="field">
            <label className="field-label">
              Supporting Documents
              <span className="tag-optional">optional</span>
            </label>
            <div
              className="drop-zone drop-zone-sm"
              onClick={() => docFileRef.current?.click()}
              role="button" tabIndex={0}
              onKeyDown={e => e.key === 'Enter' && docFileRef.current?.click()}
            >
              <span className="drop-icon">+</span>
              <span className="drop-label">Add documents</span>
              <span className="drop-sub">ERDs · API specs · BRD · existing docs (.txt, .md)</span>
              <input ref={docFileRef} type="file" accept=".txt,.md" multiple style={{ display: 'none' }} onChange={handleDocFiles} />
            </div>
            {docs.length > 0 && (
              <div className="chip-list">
                {docs.map(doc => (
                  <span key={doc.id} className="chip">
                    {doc.name.length > 26 ? doc.name.slice(0, 23) + '…' : doc.name}
                    <button className="chip-x" onClick={() => removeDoc(doc.id)} type="button">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Errors */}
          {error === 'RATE_LIMIT' ? (
            <div className="error-banner rate-limit-banner">
              <div className="rl-top"><span className="rl-icon">⏱</span><strong>Rate limit — auto-retrying</strong></div>
              <p className="rl-reason">Retrying in <strong>{retryIn}s</strong> <button className="rl-cancel" onClick={cancelRetry} type="button">(cancel)</button></p>
              <div className="rl-bar"><div className="rl-bar-fill" style={{ width: `${((65 - (retryIn ?? 0)) / 65) * 100}%` }} /></div>
            </div>
          ) : error ? (
            <div className="error-banner">{error}</div>
          ) : null}
          {parseError && <div className="error-banner">{parseError}</div>}

          <button className="generate-btn arch-generate-btn" onClick={generate} disabled={loading} type="button">
            {loading ? <><span className="spinner" />Generating Architecture…</> : 'Generate Architecture ✦'}
          </button>
        </div>

        {/* RIGHT: Output */}
        <div className="panel output-panel">
          {!result && !loading ? (
            <div className="empty-state">
              <span className="empty-glyph arch-glyph">⬡</span>
              <p className="empty-title">Your architecture document will appear here</p>
              <p className="empty-sub">Paste a transcript and click Generate</p>
            </div>
          ) : loading && !result ? (
            <div className="loading-state">
              <div className="loading-orb-wrap">
                <div className="loading-ring arch-ring" />
                <div className="loading-core arch-core" />
                <div className="loading-dot" />
              </div>
              <p className="loading-text">Analysing & generating architecture…</p>
              <p className="loading-sub">Usually 20–40 seconds</p>
            </div>
          ) : result ? (
            <div className="arch-deck-wrap">
              {/* Deck header */}
              <div className="arch-deck-header">
                <h2 className="arch-deck-title">{result.title}</h2>
                <span className="arch-deck-meta">
                  {result.layers.length} layers · {result.components.length} components · {result.processFlow.length} steps
                </span>
              </div>

              {/* 8-slide grid */}
              <div className="arch-deck">

                {/* Slide 1 — Cover */}
                <div className="arch-slide">
                  <div className="arch-slide-bar" />
                  <div className="arch-slide-head">
                    <span className="arch-slide-num">01</span>
                    <span className="arch-slide-title">Cover</span>
                  </div>
                  <div className="arch-slide-body arch-slide-cover">
                    <div className="arch-slide-cover-title">{result.title}</div>
                    <div className="arch-slide-cover-sub">Solution Architecture Document</div>
                    <div className="arch-slide-cover-sub">{new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                  </div>
                </div>

                {/* Slide 2 — Executive Summary */}
                <div className="arch-slide">
                  <div className="arch-slide-bar" />
                  <div className="arch-slide-head">
                    <span className="arch-slide-num">02</span>
                    <span className="arch-slide-title">Executive Summary</span>
                  </div>
                  <div className="arch-slide-body">
                    <div className="arch-slide-text">
                      {result.summary.slice(0, 100)}{result.summary.length > 100 ? '…' : ''}
                    </div>
                  </div>
                </div>

                {/* Slide 3 — Architecture Overview */}
                <div className="arch-slide">
                  <div className="arch-slide-bar" />
                  <div className="arch-slide-head">
                    <span className="arch-slide-num">03</span>
                    <span className="arch-slide-title">Architecture Overview</span>
                  </div>
                  <div className="arch-slide-body">
                    {result.layers.slice(0, 5).map((layer, i) => (
                      <div
                        key={i}
                        className="arch-mini-band"
                        style={{ background: LAYER_COLOURS[i % LAYER_COLOURS.length] }}
                      >
                        <span className="arch-mini-band-label">{layer.name}</span>
                        <div className="arch-mini-dots">
                          {layer.elements.slice(0, 4).map((el, j) => (
                            <span key={j} className="arch-mini-dot">{el}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Slide 4 — Components */}
                <div className="arch-slide">
                  <div className="arch-slide-bar" />
                  <div className="arch-slide-head">
                    <span className="arch-slide-num">04</span>
                    <span className="arch-slide-title">Components</span>
                  </div>
                  <div className="arch-slide-body">
                    {result.components.slice(0, 4).map((comp, i) => (
                      <div key={i} className="arch-mini-row">
                        <span className="arch-mini-row-name">{comp.name}</span>
                        <span className="arch-mini-row-tag">{comp.layer}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Slide 5 — Integrations */}
                <div className="arch-slide">
                  <div className="arch-slide-bar" />
                  <div className="arch-slide-head">
                    <span className="arch-slide-num">05</span>
                    <span className="arch-slide-title">Integrations</span>
                  </div>
                  <div className="arch-slide-body">
                    {result.integrations.slice(0, 4).map((intg, i) => (
                      <div key={i} className="arch-mini-row">
                        <span className="arch-mini-row-name">{intg.name}</span>
                        <span className="arch-mini-row-tag">{intg.type}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Slide 6 — Technology Stack */}
                <div className="arch-slide">
                  <div className="arch-slide-bar" />
                  <div className="arch-slide-head">
                    <span className="arch-slide-num">06</span>
                    <span className="arch-slide-title">Technology Stack</span>
                  </div>
                  <div className="arch-slide-body">
                    <div className="arch-mini-tech-grid">
                      {result.technologies.slice(0, 4).map((tech, i) => (
                        <div key={i} className="arch-mini-tech">
                          <div className="arch-mini-tech-cat">{tech.category}</div>
                          <div className="arch-mini-tech-count">{tech.items.length} items</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Slide 7 — Process Flow */}
                <div className="arch-slide">
                  <div className="arch-slide-bar" />
                  <div className="arch-slide-head">
                    <span className="arch-slide-num">07</span>
                    <span className="arch-slide-title">Process Flow</span>
                  </div>
                  <div className="arch-slide-body">
                    {result.processFlow.slice(0, 5).map((step, i) => (
                      <div key={i} className="arch-mini-step">
                        <span className="arch-mini-step-num">{step.step}</span>
                        <span className="arch-mini-step-text">{step.actor}: {step.action}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Slide 8 — Thank You */}
                <div className="arch-slide">
                  <div className="arch-slide-bar" />
                  <div className="arch-slide-head">
                    <span className="arch-slide-num">08</span>
                    <span className="arch-slide-title">Thank You</span>
                  </div>
                  <div className="arch-slide-body arch-slide-thankyou">
                    <span className="arch-slide-ty-text">Thank You</span>
                  </div>
                </div>

              </div>

              {/* Export button */}
              <button
                className="generate-btn arch-export-btn arch-export-full"
                onClick={handleExport}
                disabled={exporting}
                type="button"
              >
                {exporting ? <><span className="spinner" />Exporting…</> : 'Export PPTX ↓'}
              </button>
            </div>
          ) : null}
        </div>

      </main>
    </div>
  )
}
