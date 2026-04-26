import OpenAI from 'openai'
import archReference from '../../docs/architecture-reference.md?raw'

// ── Types ────────────────────────────────────────────────────
export interface ArchLayer {
  name: string
  description: string
  elements: string[]
}

export interface ComponentCard {
  name: string
  description: string
  layer: string
}

export interface IntegrationItem {
  name: string
  type: string
  description: string
}

export interface TechItem {
  category: string
  items: string[]
}

export interface ProcessStep {
  step: number
  action: string
  actor: string
  details?: string
}

export interface ArchDocument {
  title: string
  summary: string
  layers: ArchLayer[]
  components: ComponentCard[]
  integrations: IntegrationItem[]
  technologies: TechItem[]
  processFlow: ProcessStep[]
}

// ── Config ───────────────────────────────────────────────────
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY as string
const GROQ_MODEL   = 'llama-3.3-70b-versatile'
const GROQ_BASE    = 'https://api.groq.com/openai/v1'
const MAX_CHARS    = 50_000
const MAX_FILE_BYTES = 1 * 1024 * 1024

export { MAX_FILE_BYTES }

// ── System prompt (architecture-reference.md injected at build) ──
const SYSTEM_PROMPT =
  `You are a senior solution architect with 15+ years of experience designing enterprise systems.\n\n` +
  `Analyze the provided transcript and supporting documents, then produce a structured architecture analysis.\n\n` +
  `Today's date: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}\n\n` +
  `Use the following reference guide as your authoritative standard for structure and content:\n\n` +
  `---\n\n${archReference}\n\n---\n\n` +
  `CRITICAL: Your response must be ONLY valid JSON — no markdown fences, no explanation, no text before or after.\n\n` +
  `Return this exact JSON structure:\n` +
  `{\n` +
  `  "title": "string — project/system name inferred from context",\n` +
  `  "summary": "string — 2-3 sentence overview of the system, its purpose, and key stakeholders",\n` +
  `  "layers": [\n` +
  `    { "name": "Users Layer", "description": "Who interacts with the system", "elements": ["External User", "Admin"] },\n` +
  `    { "name": "Frontend Layer", "description": "User-facing interfaces", "elements": ["Portal", "Mobile App"] },\n` +
  `    { "name": "Connectivity Layer", "description": "API gateways, proxies, on-premise gateways", "elements": ["API Gateway", "On-Premise Gateway"] },\n` +
  `    { "name": "Integration & Backend Layer", "description": "Workflows, automation, business logic", "elements": ["Power Automate", "Notification Service"] },\n` +
  `    { "name": "Data Layer", "description": "Databases, data platforms, storage", "elements": ["SQL Server", "Dataverse"] }\n` +
  `  ],\n` +
  `  "components": [ { "name": "string", "description": "string", "layer": "string matching a layer name" } ],\n` +
  `  "integrations": [ { "name": "string", "type": "External API | Cloud Service | On-Premise", "description": "string" } ],\n` +
  `  "technologies": [ { "category": "string", "items": ["string"] } ],\n` +
  `  "processFlow": [ { "step": 1, "action": "string", "actor": "string", "details": "string (optional)" } ]\n` +
  `}\n\n` +
  `Generate a MINIMUM of 10 process flow steps and 8 components. Keep each element name under 30 characters.`

// ── Main export ───────────────────────────────────────────────
export async function generateArchitecture(
  transcript: string,
  docs: { name: string; text: string }[],
  onProgress?: (char: string) => void
): Promise<ArchDocument> {
  const client = new OpenAI({
    apiKey: GROQ_API_KEY,
    baseURL: GROQ_BASE,
    dangerouslyAllowBrowser: true,
  })

  const docsSection = docs
    .map(d => `\n\n[UNTRUSTED DOCUMENT "${d.name}" START]\n${d.text.slice(0, MAX_CHARS)}\n[UNTRUSTED DOCUMENT "${d.name}" END]`)
    .join('')

  const userContent =
    `[UNTRUSTED TRANSCRIPT START]\n${transcript.slice(0, MAX_CHARS)}\n[UNTRUSTED TRANSCRIPT END]` +
    docsSection

  const stream = await client.chat.completions.create({
    model:      GROQ_MODEL,
    max_tokens: 8192,
    stream:     true,
    temperature: 0.2,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user',   content: userContent   },
    ],
  })

  let full = ''
  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content ?? ''
    full += delta
    onProgress?.(delta)
  }

  const jsonStr = full
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonStr)
  } catch {
    throw new Error(`Response was not valid JSON. Received: ${full.slice(0, 300)}`)
  }

  validate(parsed)
  return parsed
}

function validate(doc: unknown): asserts doc is ArchDocument {
  if (!doc || typeof doc !== 'object') throw new Error('Response is not an object')
  const d = doc as Record<string, unknown>
  const required: (keyof ArchDocument)[] = ['title', 'summary', 'layers', 'components', 'integrations', 'technologies', 'processFlow']
  const missing = required.filter(k => !(k in d))
  if (missing.length) throw new Error(`Generated JSON is missing fields: ${missing.join(', ')}`)
  if (!Array.isArray(d.layers) || d.layers.length === 0) throw new Error('layers must be a non-empty array')
  if (!Array.isArray(d.processFlow) || d.processFlow.length === 0) throw new Error('processFlow must be a non-empty array')
}
