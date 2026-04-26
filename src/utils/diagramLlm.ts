import OpenAI from 'openai'

// ── Types ────────────────────────────────────────────────────
export interface DiagramNode {
  id: string
  label: string
  column: string
  row: number
}

export interface DiagramEdge {
  from: string
  to: string
  sequence?: number
  label?: string
}

export interface DiagramDocument {
  title: string
  columns: string[]
  nodes: DiagramNode[]
  edges: DiagramEdge[]
}

// ── Config ───────────────────────────────────────────────────
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY as string
const GROQ_MODEL   = 'llama-3.3-70b-versatile'
const GROQ_BASE    = 'https://api.groq.com/openai/v1'
const MAX_CHARS    = 50_000
export const MAX_FILE_BYTES = 1 * 1024 * 1024

const SYSTEM_PROMPT = `You are a senior solution architect. Analyze the user's system description and produce a structured architecture diagram specification.

CRITICAL: Your response must be ONLY valid JSON — no markdown fences, no explanation, no text before or after.

Rules:
- columns: 3 to 5 ordered lane names representing the major architectural layers or actor groups (e.g. USERS, FRONTEND, BACKEND, DATABASE). Use UPPERCASE short names, max 16 chars each.
- nodes: each major component, service, or actor as a node. Assign each node to the correct column. row is a 1-based vertical position within that column (first component = 1, second = 2, etc.). Different nodes in the same column must have different row numbers.
- edges: data flows / API calls between nodes. Add sequence numbers (1, 2, 3...) to represent the main happy-path flow — number 4 to 8 key steps total.
- Node labels: max 28 characters. Truncate if needed.
- Generate at least 8 nodes and at least 5 edges.

Return this exact JSON structure:
{
  "title": "string — system name and brief context (max 60 chars)",
  "columns": ["USERS", "FRONTEND", "BACKEND", "DATABASE"],
  "nodes": [
    { "id": "u1", "label": "End User", "column": "USERS", "row": 1 },
    { "id": "f1", "label": "Web Portal", "column": "FRONTEND", "row": 1 },
    { "id": "f2", "label": "Email Client", "column": "FRONTEND", "row": 2 }
  ],
  "edges": [
    { "from": "u1", "to": "f1", "sequence": 1 },
    { "from": "f1", "to": "b1", "sequence": 2, "label": "REST API" }
  ]
}`

// ── Main export ───────────────────────────────────────────────
export async function generateDiagram(
  prompt: string,
  docs: { name: string; text: string }[]
): Promise<DiagramDocument> {
  const client = new OpenAI({
    apiKey: GROQ_API_KEY,
    baseURL: GROQ_BASE,
    dangerouslyAllowBrowser: true,
  })

  const docsSection = docs
    .map(d => `\n\n[UNTRUSTED DOCUMENT "${d.name}" START]\n${d.text.slice(0, MAX_CHARS)}\n[UNTRUSTED DOCUMENT "${d.name}" END]`)
    .join('')

  const userContent =
    `[UNTRUSTED PROMPT START]\n${prompt.slice(0, MAX_CHARS)}\n[UNTRUSTED PROMPT END]` +
    docsSection

  const response = await client.chat.completions.create({
    model: GROQ_MODEL,
    max_tokens: 4096,
    stream: false,
    temperature: 0.2,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user',   content: userContent   },
    ],
  })

  const raw = response.choices[0]?.message?.content ?? ''
  const jsonStr = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonStr)
  } catch {
    throw new Error(`Response was not valid JSON. Received: ${raw.slice(0, 300)}`)
  }

  validate(parsed)
  return parsed
}

function validate(doc: unknown): asserts doc is DiagramDocument {
  if (!doc || typeof doc !== 'object') throw new Error('Response is not an object')
  const d = doc as Record<string, unknown>
  const required = ['title', 'columns', 'nodes', 'edges']
  const missing = required.filter(k => !(k in d))
  if (missing.length) throw new Error(`Generated JSON is missing fields: ${missing.join(', ')}`)
  if (!Array.isArray(d.columns) || d.columns.length === 0) throw new Error('columns must be a non-empty array')
  if (!Array.isArray(d.nodes) || d.nodes.length === 0) throw new Error('nodes must be a non-empty array')
  if (!Array.isArray(d.edges)) throw new Error('edges must be an array')
}
