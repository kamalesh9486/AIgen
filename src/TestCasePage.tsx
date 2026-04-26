import { useState, useRef, useCallback, useEffect } from 'react'
import type ExcelJSTypes from 'exceljs'
import testcaseReference from '../docs/testcase-reference.md?raw'
import './TestCasePage.css'

// ── Security constants ────────────────────────────────────────
const MAX_FILE_BYTES       = 1 * 1024 * 1024
const MAX_TRANSCRIPT_CHARS = 50_000

// ── Config ───────────────────────────────────────────────────
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY as string
const GROQ_MODEL   = 'llama-3.3-70b-versatile'
const GROQ_BASE    = 'https://api.groq.com/openai/v1'

// ── Types ────────────────────────────────────────────────────
type Tab = 'paste' | 'upload'

interface UploadedDoc {
  id: string
  name: string
  text: string
}

interface TestCase {
  id: string
  scenario: string
  test_case: string
  pre_condition: string
  test_steps: string
  test_data: string
  expected_result: string
  post_condition: string
}

interface TestPlan {
  project_name: string
  module: string
  feature: string
  build_version: string
  test_cases: TestCase[]
}

// ── System Prompt ─────────────────────────────────────────────
const SYSTEM_PROMPT =
  `You are a senior QA engineer with 15+ years of experience writing comprehensive test cases for enterprise applications.\n\n` +
  `Analyze the meeting transcript and any supporting documents provided, then generate a complete set of test cases.\n\n` +
  `Today's date: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}\n\n` +
  `Use the following reference guide as your authoritative standard — follow its JSON schema, coverage areas, and quality rules exactly:\n\n` +
  `---\n\n` +
  testcaseReference +
  `\n\n---\n\n` +
  `CRITICAL: Your response must be ONLY valid JSON — no markdown fences, no explanation, no text before or after the JSON object.`

// ── Excel export ─────────────────────────────────────────────
async function exportToExcel(plan: TestPlan) {
  const ExcelJS = (await import('exceljs')).default

  const wb = new ExcelJS.Workbook()
  wb.creator  = 'AIgen · Test Case Generator'
  wb.created  = new Date()

  const ws = wb.addWorksheet('Test Case Template')

  // ── Column widths ──────────────────────────────────────────
  ws.columns = [
    { key: 'A', width: 14 },
    { key: 'B', width: 28 },
    { key: 'C', width: 38 },
    { key: 'D', width: 28 },
    { key: 'E', width: 40 },
    { key: 'F', width: 28 },
    { key: 'G', width: 38 },
    { key: 'H', width: 28 },
    { key: 'I', width: 28 },
    { key: 'J', width: 18 },
    { key: 'K', width: 22 },
  ]

  // ── Header section styles ──────────────────────────────────
  const labelFill: ExcelJSTypes.Fill = {
    type: 'pattern', pattern: 'solid',
    fgColor: { argb: 'FF1F4E79' },
  }
  const labelFont: Partial<ExcelJSTypes.Font> = {
    bold: true, color: { argb: 'FFFFFFFF' }, size: 11, name: 'Calibri',
  }
  const valueFill: ExcelJSTypes.Fill = {
    type: 'pattern', pattern: 'solid',
    fgColor: { argb: 'FFD6E4F0' },
  }
  const valueFont: Partial<ExcelJSTypes.Font> = {
    size: 11, name: 'Calibri', color: { argb: 'FF1F4E79' },
  }
  const thinBorder: Partial<ExcelJSTypes.Borders> = {
    top:    { style: 'thin', color: { argb: 'FF1F4E79' } },
    left:   { style: 'thin', color: { argb: 'FF1F4E79' } },
    bottom: { style: 'thin', color: { argb: 'FF1F4E79' } },
    right:  { style: 'thin', color: { argb: 'FF1F4E79' } },
  }

  const today = new Date().toLocaleDateString('en-GB', {
    day: '2-digit', month: 'long', year: 'numeric',
  })

  // ── Meta rows (1–7) ────────────────────────────────────────
  const metaRows: [string, string][] = [
    ['Project Name', plan.project_name || ''],
    ['Module',       plan.module        || ''],
    ['Feature',      plan.feature       || ''],
    ['Build Version', plan.build_version || '1.0'],
    ['Prepared By',  'AI Generated — AIgen'],
    ['Reviewed By',  ''],
    ['Date',         today],
  ]

  metaRows.forEach(([label, value], i) => {
    const row = ws.getRow(i + 1)
    row.height = 20

    const labelCell = row.getCell(1)
    labelCell.value  = label
    labelCell.fill   = labelFill
    labelCell.font   = labelFont
    labelCell.border = thinBorder
    labelCell.alignment = { vertical: 'middle', horizontal: 'left' }

    // Merge A:B for label
    ws.mergeCells(i + 1, 1, i + 1, 2)

    const valueCell = row.getCell(3)
    valueCell.value  = value
    valueCell.fill   = valueFill
    valueCell.font   = valueFont
    valueCell.border = thinBorder
    valueCell.alignment = { vertical: 'middle', horizontal: 'left' }

    // Merge C:G for value
    ws.mergeCells(i + 1, 3, i + 1, 7)

    // LOGO placeholder merged area (I1:K4)
    if (i === 0) {
      const logoCell = row.getCell(9)
      logoCell.value = 'LOGO'
      logoCell.font  = { ...labelFont, size: 14 }
      logoCell.fill  = labelFill
      logoCell.border = thinBorder
      logoCell.alignment = { vertical: 'middle', horizontal: 'center' }
      ws.mergeCells(1, 9, 4, 11)
    }
  })

  // ── Empty separator row 8 ──────────────────────────────────
  ws.getRow(8).height = 8

  // ── Column header row 9 ───────────────────────────────────
  const headers = [
    'TEST CASE ID', 'TEST SCENARIO', 'TEST CASE', 'PRE-CONDITION',
    'TEST STEPS', 'TEST DATA', 'EXPECTED RESULT', 'POST CONDITION',
    'ACTUAL RESULT', 'STATUS (PASS/FAIL)', 'REMARKS',
  ]

  const headerFill: ExcelJSTypes.Fill = {
    type: 'pattern', pattern: 'solid',
    fgColor: { argb: 'FF1F4E79' },
  }
  const headerFont: Partial<ExcelJSTypes.Font> = {
    bold: true, color: { argb: 'FFFFFFFF' }, size: 11, name: 'Calibri',
  }

  const hdrRow = ws.getRow(9)
  hdrRow.height = 28
  headers.forEach((h, colIdx) => {
    const cell = hdrRow.getCell(colIdx + 1)
    cell.value  = h
    cell.fill   = headerFill
    cell.font   = headerFont
    cell.border = thinBorder
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
  })

  // ── Data rows (starting row 10) ───────────────────────────
  const dataFillEven: ExcelJSTypes.Fill = {
    type: 'pattern', pattern: 'solid',
    fgColor: { argb: 'FFDEEAF1' },
  }
  const dataFillOdd: ExcelJSTypes.Fill = {
    type: 'pattern', pattern: 'solid',
    fgColor: { argb: 'FFFFFFFF' },
  }
  const dataFont: Partial<ExcelJSTypes.Font> = { size: 10, name: 'Calibri' }

  plan.test_cases.forEach((tc, i) => {
    const rowIdx = 10 + i
    const row    = ws.getRow(rowIdx)
    row.height   = 60

    const fill = i % 2 === 0 ? dataFillOdd : dataFillEven
    const values = [
      tc.id,
      tc.scenario,
      tc.test_case,
      tc.pre_condition,
      tc.test_steps,
      tc.test_data,
      tc.expected_result,
      tc.post_condition,
      '', // Actual Result — filled by tester
      '', // Status — filled by tester
      '', // Remarks — filled by tester
    ]

    values.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1)
      cell.value  = val
      cell.fill   = fill
      cell.font   = dataFont
      cell.border = thinBorder
      cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true }
    })
  })

  // ── Freeze header rows ─────────────────────────────────────
  ws.views = [{ state: 'frozen', ySplit: 9 }]

  // ── Generate and download ──────────────────────────────────
  const buffer = await wb.xlsx.writeBuffer()
  const blob   = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `TestCases-${new Date().toISOString().split('T')[0]}.xlsx`
  document.body.appendChild(a); a.click()
  document.body.removeChild(a); URL.revokeObjectURL(url)
}

// ── Component ────────────────────────────────────────────────
interface Props {
  onBack: () => void
}

export default function TestCasePage({ onBack }: Props) {
  const [tab, setTab]                       = useState<Tab>('paste')
  const [transcript, setTranscript]         = useState('')
  const [transcriptFile, setTranscriptFile] = useState('')
  const [docs, setDocs]                     = useState<UploadedDoc[]>([])
  const [plan, setPlan]                     = useState<TestPlan | null>(null)
  const [rawJson, setRawJson]               = useState('')
  const [loading, setLoading]               = useState(false)
  const [error, setError]                   = useState('')
  const [parseError, setParseError]         = useState('')
  const [retryIn, setRetryIn]               = useState<number | null>(null)
  const [exporting, setExporting]           = useState(false)
  const [copied, setCopied]                 = useState(false)

  const txFileRef  = useRef<HTMLInputElement>(null)
  const docFileRef = useRef<HTMLInputElement>(null)
  const retryRef   = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Auto-retry countdown ──────────────────────────────────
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
    setRetryIn(null); setError('')
  }

  // ── File readers ──────────────────────────────────────────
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

  // ── JSON parse helper ─────────────────────────────────────
  const parseTestPlan = (raw: string): TestPlan | null => {
    // Strip markdown code fences if present
    const cleaned = raw
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```\s*$/, '')
      .trim()
    return JSON.parse(cleaned) as TestPlan
  }

  // ── Generation ────────────────────────────────────────────
  const generate = async () => {
    if (!transcript.trim()) {
      setError('Please provide a transcript — paste text or upload a .txt / .md file.')
      return
    }
    if (transcript.length > MAX_TRANSCRIPT_CHARS) {
      setError(`Transcript too long (${transcript.length.toLocaleString()} chars). Maximum is ${MAX_TRANSCRIPT_CHARS.toLocaleString()} characters.`)
      return
    }

    setLoading(true); setError(''); setParseError(''); setPlan(null); setRawJson('')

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
        apiKey: GROQ_API_KEY,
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
        temperature: 0.2,
      })

      let full = ''
      for await (const chunk of stream) {
        full += chunk.choices[0]?.delta?.content ?? ''
      }

      setRawJson(full)

      try {
        const parsed = parseTestPlan(full)
        if (!parsed?.test_cases?.length) throw new Error('No test cases found in response')
        setPlan(parsed)
      } catch (pe) {
        setParseError(`Could not parse AI response as JSON. Raw output is shown below. (${pe instanceof Error ? pe.message : String(pe)})`)
      }

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err)
      if (msg.includes('429') || msg.includes('rate_limit') || msg.includes('RateLimitError')) {
        setError('RATE_LIMIT'); setRetryIn(65)
      } else {
        setError(`Error: ${msg}`)
      }
    } finally {
      setLoading(false)
    }
  }

  // ── Export ────────────────────────────────────────────────
  const handleExport = async () => {
    if (!plan) return
    setExporting(true)
    try {
      await exportToExcel(plan)
    } catch (e) {
      setError(`Export failed: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setExporting(false)
    }
  }

  const copyJson = async () => {
    if (!rawJson) return
    await navigator.clipboard.writeText(rawJson)
    setCopied(true); setTimeout(() => setCopied(false), 2200)
  }

  const hasPlan = plan !== null

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="app">
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="bg-glow bg-glow-3" />

      {/* Header */}
      <header className="app-header">
        <div className="header-inner">
          <div className="brand">
            <button className="tc-back-btn" onClick={onBack} type="button" title="Back to home">
              ←
            </button>
            <div className="brand-icon tc-brand-icon">TC</div>
            <div>
              <div className="brand-name">Test<em>gen</em></div>
              <div className="brand-sub">AI Test Case Generator</div>
            </div>
          </div>
          <div className="header-badge tc-badge">
            <span className="badge-dot tc-badge-dot" />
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
                placeholder="Paste your meeting transcript, requirements document, or feature spec here…"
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
              <span className="drop-sub">Specs · BRD · existing docs (.txt, .md)</span>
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
          <button className="generate-btn tc-generate-btn" onClick={generate} disabled={loading} type="button">
            {loading ? <><span className="spinner" />Generating Test Cases…</> : 'Generate Test Cases ✦'}
          </button>
        </div>

        {/* RIGHT: Output */}
        <div className="panel output-panel">
          {!hasPlan && !loading && !parseError ? (
            <div className="empty-state">
              <span className="empty-glyph tc-empty-glyph">◫</span>
              <p className="empty-title">Your test cases will appear here</p>
              <p className="empty-sub">Paste a transcript and click Generate Test Cases</p>
            </div>
          ) : loading ? (
            <div className="loading-state">
              <div className="loading-orb-wrap">
                <div className="loading-ring tc-loading-ring" />
                <div className="loading-core tc-loading-core" />
                <div className="loading-dot tc-loading-dot" />
              </div>
              <p className="loading-text">Analysing & generating test cases…</p>
              <p className="loading-sub">Usually 20–40 seconds</p>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div className="output-toolbar">
                <div className="tc-summary">
                  {hasPlan && (
                    <span className="tc-count-badge">
                      {plan!.test_cases.length} test cases generated
                    </span>
                  )}
                  {parseError && (
                    <span className="tc-parse-error-badge">Parse error — raw output below</span>
                  )}
                </div>
                <div className="toolbar-actions">
                  {hasPlan && (
                    <>
                      <button className="action-btn" onClick={copyJson} type="button">
                        {copied ? '✓ Copied' : 'Copy JSON'}
                      </button>
                      <button
                        className="action-btn action-primary tc-export-btn"
                        onClick={handleExport}
                        disabled={exporting}
                        type="button"
                      >
                        {exporting ? <><span className="spinner tc-spinner" />Exporting…</> : 'Export Excel ↓'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Parse error fallback */}
              {parseError ? (
                <div className="tc-parse-error-wrap">
                  <div className="error-banner" style={{ marginBottom: '1rem' }}>{parseError}</div>
                  <pre className="brd-raw">{rawJson}</pre>
                </div>
              ) : hasPlan && (
                <>
                  {/* Meta info */}
                  <div className="tc-meta-grid">
                    <div className="tc-meta-item">
                      <span className="tc-meta-label">Project</span>
                      <span className="tc-meta-value">{plan!.project_name || '—'}</span>
                    </div>
                    <div className="tc-meta-item">
                      <span className="tc-meta-label">Module</span>
                      <span className="tc-meta-value">{plan!.module || '—'}</span>
                    </div>
                    <div className="tc-meta-item">
                      <span className="tc-meta-label">Feature</span>
                      <span className="tc-meta-value">{plan!.feature || '—'}</span>
                    </div>
                    <div className="tc-meta-item">
                      <span className="tc-meta-label">Build</span>
                      <span className="tc-meta-value">{plan!.build_version || '1.0'}</span>
                    </div>
                  </div>

                  {/* Table */}
                  <div className="tc-table-wrap">
                    <table className="tc-table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Scenario</th>
                          <th>Test Case</th>
                          <th>Pre-condition</th>
                          <th>Test Steps</th>
                          <th>Test Data</th>
                          <th>Expected Result</th>
                          <th>Post Condition</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plan!.test_cases.map(tc => (
                          <tr key={tc.id}>
                            <td className="tc-id-cell">{tc.id}</td>
                            <td>{tc.scenario}</td>
                            <td>{tc.test_case}</td>
                            <td>{tc.pre_condition}</td>
                            <td className="tc-steps-cell">{tc.test_steps}</td>
                            <td>{tc.test_data}</td>
                            <td>{tc.expected_result}</td>
                            <td>{tc.post_condition}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}
        </div>

      </main>
    </div>
  )
}
