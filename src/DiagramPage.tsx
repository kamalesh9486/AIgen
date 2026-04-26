import { useState, useRef, useCallback, useEffect } from 'react'
import { generateDiagram, MAX_FILE_BYTES } from './utils/diagramLlm'
import { buildSvg } from './utils/diagramSvg'
import { generateHtml } from './utils/diagramHtml'
import type { DiagramDocument } from './utils/diagramLlm'
import './DiagramPage.css'

interface UploadedDoc { id: string; name: string; text: string }
interface Props { onBack: () => void }

const MAX_PROMPT_CHARS = 50_000

export default function DiagramPage({ onBack }: Props) {
  const [tab,         setTab]         = useState<'paste' | 'upload'>('paste')
  const [prompt,      setPrompt]      = useState('')
  const [promptFile,  setPromptFile]  = useState('')
  const [docs,        setDocs]        = useState<UploadedDoc[]>([])
  const [loading,     setLoading]     = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error,       setError]       = useState('')
  const [retryIn,     setRetryIn]     = useState<number | null>(null)
  const [result,      setResult]      = useState<DiagramDocument | null>(null)
  const [svgStr,      setSvgStr]      = useState('')

  const promptFileRef = useRef<HTMLInputElement>(null)
  const docFileRef    = useRef<HTMLInputElement>(null)
  const retryRef      = useRef<ReturnType<typeof setInterval> | null>(null)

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

  const handlePromptFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      setError(`File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max is 1 MB.`)
      e.target.value = ''; return
    }
    setPrompt(await readText(file)); setPromptFile(file.name)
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
    if (!prompt.trim()) { setError('Please describe the system or architecture you want to diagram.'); return }
    if (prompt.length > MAX_PROMPT_CHARS) {
      setError(`Input too long (${prompt.length.toLocaleString()} chars). Max is ${MAX_PROMPT_CHARS.toLocaleString()}.`); return
    }
    setLoading(true); setError(''); setResult(null); setSvgStr('')
    try {
      const doc = await generateDiagram(
        prompt,
        docs.map(d => ({ name: d.name, text: d.text }))
      )
      const svg = buildSvg(doc)
      setResult(doc)
      setSvgStr(svg)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      if (msg.includes('429') || msg.toLowerCase().includes('rate_limit')) {
        setError('RATE_LIMIT'); setRetryIn(65)
      } else {
        setError(`Error: ${msg}`)
      }
    } finally {
      setLoading(false)
    }
  }

  // ── Download HTML ─────────────────────────────────────────
  const handleDownload = () => {
    if (!result) return
    setDownloading(true)
    try {
      const html = generateHtml(result)
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = `architecture_diagram_${Date.now()}.html`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setDownloading(false)
    }
  }

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="app diag-page">
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />

      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <button className="tc-back-btn" onClick={onBack} type="button" title="Back to home">←</button>
            <div className="brand-icon diag-brand-icon">AD</div>
            <div>
              <div className="brand-name">Arch<em>diagram</em></div>
              <div className="brand-sub">AI Architecture Diagram Generator</div>
            </div>
          </div>
          <div className="header-badge diag-badge">
            <span className="badge-dot diag-badge-dot" />
            Groq · LLaMA 3.3 70B
          </div>
        </div>
      </header>

      <main className="main-layout">

        {/* LEFT: Input */}
        <div className="panel input-panel">
          <div className="field">
            <label className="field-label">System Description</label>
            <div className="tab-group">
              <button className={`tab-btn${tab === 'paste'  ? ' active' : ''}`} onClick={() => setTab('paste')}  type="button">Paste Text</button>
              <button className={`tab-btn${tab === 'upload' ? ' active' : ''}`} onClick={() => setTab('upload')} type="button">Upload File</button>
            </div>

            {tab === 'paste' ? (
              <textarea
                className="text-input textarea"
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="Describe the system architecture — include components, layers, integrations, user roles, and data flows. Example: 'Email subscription portal using Power Automate for workflow, Dataverse for storage, API gateway for connectivity, and SharePoint for user management.'"
                rows={14}
              />
            ) : (
              <div
                className="drop-zone"
                onClick={() => promptFileRef.current?.click()}
                role="button" tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && promptFileRef.current?.click()}
              >
                <span className="drop-icon">↑</span>
                <span className="drop-label">{promptFile || 'Click to upload'}</span>
                <span className="drop-sub">.txt · .md supported</span>
                {promptFile && <span className="drop-success">✓ {promptFile}</span>}
                <input ref={promptFileRef} type="file" accept=".txt,.md" style={{ display: 'none' }} onChange={handlePromptFile} />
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
              <span className="drop-sub">ERDs · API specs · existing docs (.txt, .md)</span>
              <input ref={docFileRef} type="file" accept=".txt,.md,.csv,.json" multiple style={{ display: 'none' }} onChange={handleDocFiles} />
            </div>

            {docs.length > 0 && (
              <ul className="doc-list">
                {docs.map(d => (
                  <li key={d.id} className="doc-item">
                    <span className="doc-name">{d.name}</span>
                    <button className="doc-remove" onClick={() => removeDoc(d.id)} type="button" title="Remove">×</button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Rate-limit countdown */}
          {retryIn !== null && (
            <div className="retry-banner">
              <span>Rate limit hit — retrying in <strong>{retryIn}s</strong></span>
              <button onClick={cancelRetry} type="button" className="retry-cancel">Cancel</button>
            </div>
          )}

          {error && error !== 'RATE_LIMIT' && (
            <div className="error-msg">{error}</div>
          )}

          <button
            className="generate-btn diag-generate-btn"
            onClick={generate}
            disabled={loading || retryIn !== null}
            type="button"
          >
            {loading ? (
              <>
                <div className="loading-ring diag-ring" />
                <div className="loading-core diag-core" />
                Generating diagram…
              </>
            ) : retryIn !== null ? (
              `Retrying in ${retryIn}s…`
            ) : (
              'Generate Diagram'
            )}
          </button>
        </div>

        {/* RIGHT: Output */}
        <div className="panel output-panel">
          {!result && !loading && (
            <div className="empty-state">
              <div className="diag-glyph">◈</div>
              <p className="empty-title">Your diagram will appear here</p>
              <p className="empty-desc">
                Describe a system and click Generate to produce an interactive SVG architecture diagram you can download as a standalone HTML file.
              </p>
            </div>
          )}

          {loading && (
            <div className="empty-state">
              <div className="loading-ring diag-ring" style={{ width: '3rem', height: '3rem' }} />
              <p className="empty-title" style={{ marginTop: '1rem' }}>Analyzing architecture…</p>
              <p className="empty-desc">Building component layout and connection map</p>
            </div>
          )}

          {result && svgStr && (
            <div className="diag-result">
              <div className="diag-result-header">
                <div>
                  <h2 className="diag-result-title">{result.title}</h2>
                  <p className="diag-result-meta">
                    {result.columns.length} columns · {result.nodes.length} nodes · {result.edges.length} connections
                  </p>
                </div>
                <button
                  className="generate-btn diag-export-btn"
                  onClick={handleDownload}
                  disabled={downloading}
                  type="button"
                >
                  {downloading ? 'Downloading…' : '↓ Download HTML'}
                </button>
              </div>

              {/* Inline SVG preview */}
              <div
                className="diag-svg-wrap"
                dangerouslySetInnerHTML={{ __html: svgStr }}
              />

              {/* Column / node summary */}
              <div className="diag-columns">
                {result.columns.map(col => {
                  const colNodes = result.nodes.filter(n => n.column === col)
                  return (
                    <div key={col} className="diag-col-card">
                      <div className="diag-col-name">{col}</div>
                      <div className="diag-col-nodes">
                        {colNodes.map(n => (
                          <span key={n.id} className="diag-col-node">{n.label}</span>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              <button
                className="generate-btn diag-generate-btn diag-export-full"
                onClick={handleDownload}
                disabled={downloading}
                type="button"
              >
                {downloading ? 'Downloading…' : '↓ Download as HTML'}
              </button>
            </div>
          )}
        </div>

      </main>
    </div>
  )
}
