import type { DiagramDocument, DiagramNode } from './diagramLlm'

// ── Layout constants ─────────────────────────────────────────
const W          = 1200
const HEADER_H   = 80
const COL_LABEL_Y = 132
const NODE_START_Y = 158
const NODE_GAP   = 82
const NODE_W     = 200
const NODE_H     = 48
const FOOTER_PAD = 40

interface Pos { x: number; y: number; cx: number; cy: number }

function escXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function trunc(s: string, max = 28): string {
  return s.length > max ? s.slice(0, max - 1) + '…' : s
}

// ── SVG builder ───────────────────────────────────────────────
export function buildSvg(doc: DiagramDocument): string {
  const { title, columns, nodes, edges } = doc
  const N = Math.max(1, columns.length)
  const laneW = W / N

  // Group nodes by column, sort by row within each column
  const byCol: Record<string, DiagramNode[]> = {}
  for (const node of nodes) {
    if (!byCol[node.column]) byCol[node.column] = []
    byCol[node.column].push(node)
  }
  for (const col of columns) {
    byCol[col]?.sort((a, b) => (a.row ?? 0) - (b.row ?? 0))
  }

  // Dynamic canvas height based on tallest column
  const maxRows = Math.max(1, ...columns.map(col => byCol[col]?.length ?? 0))
  const H = Math.max(800, NODE_START_Y + maxRows * NODE_GAP + FOOTER_PAD + 30)

  // Compute absolute positions keyed by node.id
  const pos: Record<string, Pos> = {}
  for (let i = 0; i < columns.length; i++) {
    const col = columns[i]
    const cx  = laneW * i + laneW / 2
    ;(byCol[col] ?? []).forEach((node, idx) => {
      const y = NODE_START_Y + idx * NODE_GAP
      pos[node.id] = { x: cx - NODE_W / 2, y, cx, cy: y + NODE_H / 2 }
    })
  }

  // ── Defs ────────────────────────────────────────────────────
  const defs = `<defs>
    <marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
      <path d="M0,0 L0,6 L8,3 z" fill="#1F7A3E"/>
    </marker>
  </defs>`

  // ── Header ──────────────────────────────────────────────────
  const header = `<rect x="0" y="0" width="${W}" height="${HEADER_H}" fill="#0B2B17"/>
  <text x="56" y="50" font-family="monospace" font-size="19" fill="#8DC6A2" letter-spacing="4">${escXml(title.toUpperCase())}</text>`

  // ── Column dividers ──────────────────────────────────────────
  const dividers = columns.slice(0, -1).map((_, i) => {
    const x = Math.round(laneW * (i + 1))
    return `<line x1="${x}" y1="${HEADER_H + 14}" x2="${x}" y2="${H - 32}" stroke="#D9DEE6" stroke-dasharray="5 6" stroke-width="1"/>`
  }).join('\n  ')

  // ── Column labels ────────────────────────────────────────────
  const colLabels = columns.map((col, i) => {
    const cx = Math.round(laneW * i + laneW / 2)
    return `<text x="${cx}" y="${COL_LABEL_Y}" font-family="monospace" font-size="13" fill="#0B1220" text-anchor="middle" letter-spacing="3">${escXml(col)}</text>`
  }).join('\n  ')

  // ── Edges ────────────────────────────────────────────────────
  const edgeSvg = edges.map(edge => {
    const src = pos[edge.from]
    const tgt = pos[edge.to]
    if (!src || !tgt) return ''

    let x1 = src.cx, y1 = src.cy, x2 = tgt.cx, y2 = tgt.cy

    if (src.cx < tgt.cx - 2) {
      x1 = src.x + NODE_W; y1 = src.cy
      x2 = tgt.x;          y2 = tgt.cy
    } else if (src.cx > tgt.cx + 2) {
      x1 = src.x;          y1 = src.cy
      x2 = tgt.x + NODE_W; y2 = tgt.cy
    } else {
      // Same column — bottom of src to top of tgt
      x1 = src.cx; y1 = src.y + NODE_H
      x2 = tgt.cx; y2 = tgt.y
    }

    const mx = (x1 + x2) / 2
    const my = (y1 + y2) / 2

    let out = `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#1F7A3E" stroke-width="2" fill="none" marker-end="url(#arr)"/>`

    if (edge.sequence != null) {
      out += `\n  <circle cx="${mx}" cy="${my}" r="14" fill="#FFFFFF" stroke="#1F7A3E" stroke-width="2"/>
  <text x="${mx}" y="${my + 5}" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#1F7A3E">${edge.sequence}</text>`
    }

    return out
  }).filter(Boolean).join('\n  ')

  // ── Nodes ────────────────────────────────────────────────────
  const nodeSvg = nodes.map(node => {
    const p = pos[node.id]
    if (!p) return ''
    return `<rect x="${p.x}" y="${p.y}" width="${NODE_W}" height="${NODE_H}" rx="6" fill="#FFFFFF" stroke="#B6D9C3" stroke-width="1.5"/>
  <text x="${p.cx}" y="${p.cy + 5}" font-family="-apple-system,BlinkMacSystemFont,sans-serif" font-size="13" fill="#0B1220" text-anchor="middle">${escXml(trunc(node.label))}</text>`
  }).filter(Boolean).join('\n  ')

  // ── Footer ───────────────────────────────────────────────────
  const footer = `<text x="${W / 2}" y="${H - 12}" text-anchor="middle" font-family="serif" font-style="italic" font-size="20" fill="#0B1220" opacity="0.45">${escXml(title)}</text>`

  return [
    `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;display:block">`,
    `  <rect width="${W}" height="${H}" fill="#F7F6F1"/>`,
    `  ${defs}`,
    `  ${header}`,
    `  ${dividers}`,
    `  ${colLabels}`,
    `  ${edgeSvg}`,
    `  ${nodeSvg}`,
    `  ${footer}`,
    `</svg>`,
  ].join('\n')
}
