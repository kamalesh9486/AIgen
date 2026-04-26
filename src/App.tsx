import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import LaunchScreen from './LaunchScreen'
import HomeScreen from './HomeScreen'
import TestCasePage from './TestCasePage'
import ArchitecturePage from './ArchitecturePage'
import DiagramPage from './DiagramPage'
import brdReference from '../docs/brd-reference.md?raw'
import './App.css'

marked.setOptions({ gfm: true, breaks: true })

// ── Security constants ────────────────────────────────────────
// LLM10: Unbounded Consumption — cap inputs before they hit the API
const MAX_FILE_BYTES      = 1 * 1024 * 1024   // 1 MB per file
const MAX_TRANSCRIPT_CHARS = 50_000            // ~12 500 tokens

// DOMPurify allowlist — only structural markdown output tags permitted
// LLM05: Improper Output Handling — strip any script/event/XSS vectors
const PURIFY_CONFIG: Parameters<typeof DOMPurify.sanitize>[1] = {
  ALLOWED_TAGS: [
    'h1','h2','h3','h4','h5','h6',
    'p','br','hr','blockquote',
    'ul','ol','li',
    'strong','em','code','pre',
    'table','thead','tbody','tr','th','td',
    'a',
  ],
  ALLOWED_ATTR: ['href', 'title'],  // no class, no data-*, no on*
  ALLOW_DATA_ATTR: false,
  FORCE_BODY: true,
}

const sanitize = (html: string) => DOMPurify.sanitize(html, PURIFY_CONFIG)

// ── Config ────────────────────────────────────────────────────
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY as string
const GROQ_MODEL   = 'llama-3.3-70b-versatile'
const GROQ_BASE    = 'https://api.groq.com/openai/v1'

// ── Types ─────────────────────────────────────────────────────
type AppMode  = 'home' | 'brd' | 'testcase' | 'architecture' | 'diagram'
type Tab      = 'paste' | 'upload'
type ViewMode = 'formatted' | 'raw'

interface UploadedDoc {
  id: string
  name: string
  text: string
}

// ── BRD System Prompt ─────────────────────────────────────────
const SYSTEM_PROMPT =
  `You are a senior business analyst with 15+ years of experience producing enterprise-grade Business Requirements Documents.\n\n` +
  `Analyze the transcript and any supporting documents thoroughly, then produce a comprehensive, professional BRD.\n\n` +
  `Today's date: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}\n\n` +
  `Use the following reference guide as your authoritative standard — follow its structure, section order, table formats, and quality rules exactly:\n\n` +
  `---\n\n` +
  brdReference +
  `\n\n---\n\n` +
  `Extract ALL requirements mentioned or implied. Use formal business language. Number every requirement. Fill ALL 16 sections — do not skip any.`

// ── App ───────────────────────────────────────────────────────
function App() {
  const [tab, setTab]                       = useState<Tab>('paste')
  const [transcript, setTranscript]         = useState('')
  const [transcriptFile, setTranscriptFile] = useState('')
  const [docs, setDocs]                     = useState<UploadedDoc[]>([])
  const [brd, setBrd]                       = useState('')
  const [loading, setLoading]               = useState(false)
  const [error, setError]                   = useState('')
  const [viewMode, setViewMode]             = useState<ViewMode>('formatted')
  const [copied, setCopied]                 = useState(false)
  const [retryIn, setRetryIn]               = useState<number | null>(null)
  const [launched, setLaunched]             = useState(false)
  const [appMode, setAppMode]               = useState<AppMode>('home')

  const txFileRef  = useRef<HTMLInputElement>(null)
  const docFileRef = useRef<HTMLInputElement>(null)
  const retryRef   = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Auto-retry countdown ──────────────────────────────────────
  useEffect(() => {
    if (retryIn === null) return
    if (retryIn <= 0) {
      setRetryIn(null)
      generate()
      return
    }
    retryRef.current = setInterval(() => {
      setRetryIn(prev => (prev !== null ? prev - 1 : null))
    }, 1000)
    return () => { if (retryRef.current) clearInterval(retryRef.current) }
  }, [retryIn]) // eslint-disable-line react-hooks/exhaustive-deps

  const cancelRetry = () => {
    if (retryRef.current) clearInterval(retryRef.current)
    setRetryIn(null)
    setError('')
  }

  // ── File readers ──────────────────────────────────────────────
  const readText = (file: File): Promise<string> =>
    new Promise((res, rej) => {
      const r = new FileReader(); r.readAsText(file)
      r.onload = () => res(r.result as string); r.onerror = rej
    })

  const handleTxFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return
    if (file.type === 'application/pdf') {
      setError('PDF transcripts are not supported — please paste the text instead.')
      e.target.value = ''; return
    }
    // LLM10: block oversized files before reading into memory
    if (file.size > MAX_FILE_BYTES) {
      setError(`File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum is 1 MB.`)
      e.target.value = ''; return
    }
    setTranscript(await readText(file))
    setTranscriptFile(file.name)
    e.target.value = ''
  }

  const handleDocFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    const oversized = files.find(f => f.size > MAX_FILE_BYTES)
    if (oversized) {
      setError(`"${oversized.name}" exceeds 1 MB. Please trim the file and try again.`)
      e.target.value = ''; return
    }
    const newDocs: UploadedDoc[] = await Promise.all(
      files.map(async file => ({
        id:   crypto.randomUUID(),
        name: file.name,
        text: file.type === 'application/pdf'
          ? '[PDF skipped — paste as text]'
          : await readText(file),
      }))
    )
    setDocs(prev => [...prev, ...newDocs])
    e.target.value = ''
  }

  const removeDoc = useCallback((id: string) => {
    setDocs(prev => prev.filter(d => d.id !== id))
  }, [])

  // ── BRD Generation ────────────────────────────────────────────
  const generate = async () => {
    if (!transcript.trim()) {
      setError('Please provide a transcript — paste text or upload a .txt / .md file.')
      return
    }
    // LLM10: reject transcript that would blow out the context window / quota
    if (transcript.length > MAX_TRANSCRIPT_CHARS) {
      setError(`Transcript too long (${transcript.length.toLocaleString()} chars). Maximum is ${MAX_TRANSCRIPT_CHARS.toLocaleString()} characters (~50 pages).`)
      return
    }

    setLoading(true); setError(''); setBrd('')

    // LLM01 #INPUT_SEGREGATION — wrap untrusted content in explicit trust-boundary markers
    // so the model cannot be tricked into treating user content as system instructions
    const docsSection = docs
      .map(d =>
        `\n\n[UNTRUSTED DOCUMENT "${d.name}" START]\n${d.text}\n[UNTRUSTED DOCUMENT "${d.name}" END]`
      )
      .join('')

    const userContent =
      '[UNTRUSTED USER TRANSCRIPT START]\n' +
      transcript.trim() +
      '\n[UNTRUSTED USER TRANSCRIPT END]' +
      (docsSection ? '\n\nSUPPORTING DOCUMENTS:' + docsSection : '')

    try {
      const OpenAI = (await import('openai')).default
      const client = new OpenAI({
        apiKey:  GROQ_API_KEY,
        baseURL: GROQ_BASE,
        dangerouslyAllowBrowser: true,
      })

      const stream = await client.chat.completions.create({
        model:       GROQ_MODEL,
        messages:    [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user',   content: userContent   },
        ],
        stream:      true,
        temperature: 0.3,
      })

      let full = ''
      for await (const chunk of stream) {
        full += chunk.choices[0]?.delta?.content ?? ''
        setBrd(full)
      }

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)

      if (msg.includes('429') || msg.includes('rate_limit') || msg.includes('RateLimitError')) {
        setError('RATE_LIMIT')
        setRetryIn(65)
      } else {
        setError(`Error: ${msg}`)
      }
    } finally {
      setLoading(false)
    }
  }

  // ── Clipboard / Download ──────────────────────────────────────
  const copyBRD = async () => {
    await navigator.clipboard.writeText(brd)
    setCopied(true); setTimeout(() => setCopied(false), 2200)
  }

  const downloadBRD = () => {
    const blob = new Blob([brd], { type: 'text/markdown;charset=utf-8' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url
    a.download = `BRD-${new Date().toISOString().split('T')[0]}.md`
    document.body.appendChild(a); a.click()
    document.body.removeChild(a); URL.revokeObjectURL(url)
  }

  const exportPDF = useCallback(() => {
    if (!brd) return
    const raw = marked.parse(brd)
    // LLM05: sanitise before writing into a new window document
    const renderedHtml = sanitize(typeof raw === 'string' ? raw : '')
    if (!renderedHtml) return

    const win = window.open('', '_blank')
    if (!win) { setError('Pop-up blocked — allow pop-ups for this page and try again.'); return }

    const exportDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit', month: 'long', year: 'numeric',
    })

    win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>BRD Export</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  @page {
    size: A4;
    margin: 22mm 18mm 24mm;
  }

  html, body {
    background: #fff;
    color: #111827;
    font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
    font-size: 10.5pt;
    line-height: 1.65;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* ── Fixed page header ── */
  .pg-header {
    position: fixed;
    top: -16mm;
    left: 0; right: 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid #e5e7eb;
    padding-bottom: 4pt;
    font-size: 8pt;
    color: #6b7280;
  }
  .pg-brand {
    font-family: 'Manrope', sans-serif;
    font-weight: 800;
    font-size: 9pt;
    color: #374151;
    letter-spacing: -0.02em;
  }

  /* ── Fixed page footer ── */
  .pg-footer {
    position: fixed;
    bottom: -18mm;
    left: 0; right: 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid #e5e7eb;
    padding-top: 4pt;
    font-size: 7.5pt;
    color: #9ca3af;
  }
  .pg-footer::after {
    content: "Page " counter(page);
    font-size: 7.5pt;
  }

  /* ── Main content ── */
  .brd-body { padding: 0; }

  h1 {
    font-family: 'Manrope', sans-serif;
    font-size: 22pt;
    font-weight: 800;
    letter-spacing: -0.04em;
    color: #111827;
    line-height: 1.15;
    margin-bottom: 6pt;
    padding-bottom: 10pt;
    border-bottom: 2px solid #111827;
    page-break-after: avoid;
  }

  blockquote {
    margin: 8pt 0 16pt;
    padding: 8pt 12pt;
    background: #f9fafb;
    border-left: 3px solid #6366f1;
    font-size: 9pt;
    color: #374151;
    page-break-inside: avoid;
  }
  blockquote p { margin: 2pt 0; font-size: 9pt; }

  h2 {
    font-family: 'Manrope', sans-serif;
    font-size: 13pt;
    font-weight: 700;
    color: #111827;
    letter-spacing: -0.02em;
    margin: 18pt 0 6pt;
    padding-top: 12pt;
    border-top: 1px solid #e5e7eb;
    page-break-after: avoid;
  }
  h2:first-of-type { border-top: none; padding-top: 0; margin-top: 0; }

  h3 {
    font-family: 'Manrope', sans-serif;
    font-size: 11pt;
    font-weight: 700;
    color: #4f46e5;
    margin: 12pt 0 4pt;
    page-break-after: avoid;
  }

  h4 {
    font-size: 8pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #6b7280;
    margin: 8pt 0 3pt;
    page-break-after: avoid;
  }

  p { margin-bottom: 7pt; orphans: 3; widows: 3; }

  ul, ol { padding-left: 16pt; margin: 4pt 0 8pt; }
  li { margin-bottom: 3pt; }
  li::marker { color: #6366f1; }

  strong { font-weight: 600; color: #111827; }
  em     { font-style: italic; color: #4f46e5; }

  code {
    font-family: 'Cascadia Code', 'Consolas', monospace;
    font-size: 8.5pt;
    background: #f3f4f6;
    color: #1d4ed8;
    padding: 1pt 4pt;
    border-radius: 3pt;
  }

  hr {
    border: none;
    border-top: 1px solid #e5e7eb;
    margin: 14pt 0;
  }

  /* ── Tables ── */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 8pt 0 14pt;
    font-size: 9pt;
    page-break-inside: avoid;
  }
  thead { background: #f3f4f6; }
  th {
    font-family: 'Manrope', sans-serif;
    font-weight: 700;
    font-size: 7.5pt;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #4f46e5;
    padding: 6pt 8pt;
    text-align: left;
    border: 1px solid #e5e7eb;
    border-bottom: 2px solid #d1d5db;
  }
  td {
    padding: 5pt 8pt;
    border: 1px solid #e5e7eb;
    vertical-align: top;
    color: #374151;
  }
  tbody tr:nth-child(even) td { background: #f9fafb; }

  /* ── Footer note ── */
  .brd-footer-note {
    margin-top: 24pt;
    padding-top: 10pt;
    border-top: 1px solid #e5e7eb;
    font-size: 8pt;
    color: #9ca3af;
    text-align: center;
  }

  @media print {
    .pg-header, .pg-footer { display: flex !important; }
  }
</style>
</head>
<body>
  <div class="pg-header">
    <span class="pg-brand">BRDgen</span>
    <span>${exportDate}</span>
  </div>
  <div class="pg-footer">
    <span>Generated by BRDgen · Groq &times; LLaMA 3.3 70B</span>
  </div>
  <div class="brd-body">
    ${renderedHtml}
    <p class="brd-footer-note">Generated by BRDgen &middot; Groq &times; LLaMA 3.3 70B &middot; ${exportDate}</p>
  </div>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 400);
    });
  <\/script>
</body>
</html>`)
    win.document.close()
  }, [brd])

  // ── Markdown → sanitised HTML ─────────────────────────────────
  // LLM05: parse then sanitise — marked converts markdown, DOMPurify
  // strips any script/event/XSS vectors the LLM may have included.
  const renderedHtml = useMemo(() => {
    if (!brd) return ''
    const raw = marked.parse(brd)
    return sanitize(typeof raw === 'string' ? raw : '')
  }, [brd])

  const hasBRD = brd.length > 0

  // ── Render ────────────────────────────────────────────────────
  // Route to appropriate screen after launch
  if (!launched) return <LaunchScreen onComplete={() => setLaunched(true)} />
  if (appMode === 'home') return <HomeScreen onSelect={mode => setAppMode(mode)} />
  if (appMode === 'testcase') return <TestCasePage onBack={() => setAppMode('home')} />
  if (appMode === 'architecture') return <ArchitecturePage onBack={() => setAppMode('home')} />
  if (appMode === 'diagram') return <DiagramPage onBack={() => setAppMode('home')} />

  return (
    <div className="app brd-page">
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />

      {/* Header */}
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <button className="tc-back-btn" onClick={() => setAppMode('home')} type="button" title="Back to home">
              ←
            </button>
            <div className="brand-icon">B</div>
            <div>
              <div className="brand-name">BRD<em>gen</em></div>
              <div className="brand-sub">AI Business Requirements Generator</div>
            </div>
          </div>
          <div className="header-badge">
            <span className="badge-dot" />
            Groq · LLaMA 3.3 70B
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="main-layout">

        {/* LEFT: Input */}
        <div className="panel input-panel">

          {/* Transcript */}
          <div className="field">
            <label className="field-label">Meeting Transcript</label>
            <div className="tab-group">
              <button className={`tab-btn${tab === 'paste'  ? ' active' : ''}`} onClick={() => setTab('paste')}  type="button">Paste Text</button>
              <button className={`tab-btn${tab === 'upload' ? ' active' : ''}`} onClick={() => setTab('upload')} type="button">Upload File</button>
            </div>

            {tab === 'paste' ? (
              <textarea
                className="text-input textarea"
                value={transcript}
                onChange={e => setTranscript(e.target.value)}
                placeholder="Paste your meeting transcript, workshop notes, or stakeholder interviews here…"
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
                <span className="drop-label">{transcriptFile || 'Click to upload transcript'}</span>
                <span className="drop-sub">.txt · .md supported</span>
                {transcriptFile && <span className="drop-success">✓ {transcriptFile}</span>}
                <input ref={txFileRef} type="file" accept=".txt,.md" style={{ display: 'none' }} onChange={handleTxFile} />
              </div>
            )}
          </div>

          {/* Supporting docs */}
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
              <span className="drop-sub">Specs · user stories · existing docs (.txt, .md)</span>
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

          {/* Generate */}
          <button className="generate-btn" onClick={generate} disabled={loading} type="button">
            {loading ? <><span className="spinner" />Generating BRD…</> : 'Generate BRD ✦'}
          </button>
        </div>

        {/* RIGHT: Output */}
        <div className="panel output-panel">
          {!hasBRD && !loading ? (
            <div className="empty-state">
              <span className="empty-glyph">◈</span>
              <p className="empty-title">Your BRD will appear here</p>
              <p className="empty-sub">Paste a transcript and click Generate BRD</p>
            </div>
          ) : loading && !hasBRD ? (
            <div className="loading-state">
              <div className="loading-orb-wrap">
                <div className="loading-ring" />
                <div className="loading-core" />
                <div className="loading-dot" />
              </div>
              <p className="loading-text">Analysing & generating BRD…</p>
              <p className="loading-sub">Usually 15–30 seconds</p>
            </div>
          ) : (
            <>
              <div className="output-toolbar">
                <div className="view-toggle">
                  <button className={`view-btn${viewMode === 'formatted' ? ' active' : ''}`} onClick={() => setViewMode('formatted')} type="button">Preview</button>
                  <button className={`view-btn${viewMode === 'raw'       ? ' active' : ''}`} onClick={() => setViewMode('raw')}       type="button">Markdown</button>
                </div>
                <div className="toolbar-actions">
                  <button className="action-btn" onClick={copyBRD} type="button">{copied ? '✓ Copied' : 'Copy'}</button>
                  <button className="action-btn" onClick={downloadBRD} type="button">Download .md</button>
                  <button className="action-btn action-primary" onClick={exportPDF} type="button">Export PDF</button>
                </div>
              </div>

              <div className="brd-content">
                {viewMode === 'formatted'
                  ? <div className="brd-formatted" dangerouslySetInnerHTML={{ __html: renderedHtml }} />
                  : <pre className="brd-raw">{brd}</pre>
                }
              </div>

              {loading && (
                <div className="stream-bar">
                  <span className="stream-dot" />
                  Streaming response…
                </div>
              )}
            </>
          )}
        </div>

      </main>
    </div>
  )
}

export default App
