import PptxGenJS from 'pptxgenjs'
import type { ArchDocument, ArchLayer, TechItem, ProcessStep } from './architectureLlm'

// ── Design constants ─────────────────────────────────────────
const C = {
  green:    '0F4024',
  white:    'FFFFFF',
  bg:       'FAF9F7',
  text:     '23221F',
  dim:      '6B7280',
  // Per-layer accent colors (band bg, box border)
  layers: [
    { bg: 'DBEAFE', border: '93C5FD' }, // Users — blue
    { bg: 'DCFCE7', border: '86EFAC' }, // Frontend — green
    { bg: 'FEF9C3', border: 'FDE047' }, // Connectivity — yellow
    { bg: 'FCE7F3', border: 'F9A8D4' }, // Integration — pink
    { bg: 'EDE9FE', border: 'C4B5FD' }, // Data — purple
  ],
}

function makeSlideHeader(slide: PptxGenJS.Slide, pres: PptxGenJS, title: string): void {
  slide.addShape(pres.ShapeType.rect, {
    x: 0, y: 0, w: 13.33, h: 0.85,
    fill: { color: C.green },
  })
  slide.addText(title, {
    x: 0.4, y: 0, w: 12.5, h: 0.85,
    fontSize: 22, bold: true, color: C.white,
    fontFace: 'Calibri', valign: 'middle',
  })
}

// ── Slide 1: Cover ───────────────────────────────────────────
function addCover(pres: PptxGenJS, doc: ArchDocument): void {
  const slide = pres.addSlide()
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.bg } })
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 0.5, fill: { color: C.green } })
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 7.0, w: 13.33, h: 0.5, fill: { color: C.green } })

  slide.addText(doc.title, {
    x: 1.5, y: 1.8, w: 10.33, h: 1.6,
    fontSize: 38, bold: true, color: C.green,
    fontFace: 'Calibri', align: 'center',
  })
  slide.addText('Solution Architecture Document', {
    x: 1.5, y: 3.5, w: 10.33, h: 0.65,
    fontSize: 20, color: '4B5563', fontFace: 'Calibri', align: 'center',
  })
  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
  slide.addText(`${today}  ·  DEWA COE AI Intelligence Platform`, {
    x: 1.5, y: 6.35, w: 10.33, h: 0.4,
    fontSize: 10, color: '9CA3AF', fontFace: 'Calibri', align: 'center',
  })
}

// ── Slide 2: Executive Summary ───────────────────────────────
function addSummary(pres: PptxGenJS, doc: ArchDocument): void {
  const slide = pres.addSlide()
  makeSlideHeader(slide, pres, 'Executive Summary')
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 0.85, w: 13.33, h: 6.65, fill: { color: C.bg } })
  slide.addText(doc.summary, {
    x: 0.7, y: 1.3, w: 12.0, h: 5.5,
    fontSize: 15, color: C.text, fontFace: 'Calibri',
    valign: 'top', wrap: true, lineSpacingMultiple: 1.5,
  })
}

// ── Slide 3: Layered Architecture Diagram ────────────────────
function addDiagram(pres: PptxGenJS, doc: ArchDocument): void {
  const slide = pres.addSlide()
  makeSlideHeader(slide, pres, 'Architecture Overview — Layered Diagram')
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 0.85, w: 13.33, h: 6.65, fill: { color: C.bg } })

  const layers = doc.layers.slice(0, 5)
  const bandH  = 1.05
  const arrowH = 0.22
  const startY = 0.97

  layers.forEach((layer: ArchLayer, i: number) => {
    const bandY = startY + i * (bandH + arrowH)
    const palette = C.layers[i] ?? { bg: 'F3F4F6', border: 'D1D5DB' }

    // Layer band background
    slide.addShape(pres.ShapeType.rect, {
      x: 0.15, y: bandY, w: 13.0, h: bandH,
      fill: { color: palette.bg },
      line: { color: palette.border, width: 0.75 },
    })

    // Layer label box
    slide.addShape(pres.ShapeType.rect, {
      x: 0.2, y: bandY + 0.1, w: 1.7, h: bandH - 0.2,
      fill: { color: C.green },
    })
    slide.addText(layer.name.replace(/ Layer$/, ''), {
      x: 0.2, y: bandY + 0.1, w: 1.7, h: bandH - 0.2,
      fontSize: 9, bold: true, color: C.white,
      fontFace: 'Calibri', align: 'center', valign: 'middle', wrap: true,
    })

    // Component element boxes (up to 7 per layer)
    const elements = (layer.elements ?? []).slice(0, 7)
    const boxW  = 1.45
    const boxH  = bandH - 0.25
    const gapX  = 0.18
    const startX = 2.1

    elements.forEach((el: string, j: number) => {
      const bx = startX + j * (boxW + gapX)
      if (bx + boxW > 13.1) return
      slide.addShape(pres.ShapeType.rect, {
        x: bx, y: bandY + 0.125, w: boxW, h: boxH,
        fill: { color: C.white },
        line: { color: palette.border, width: 1 },
      })
      slide.addText(el, {
        x: bx + 0.05, y: bandY + 0.125, w: boxW - 0.1, h: boxH,
        fontSize: 8, color: C.text, fontFace: 'Calibri',
        align: 'center', valign: 'middle', wrap: true,
      })
    })

    // Downward arrow between bands (except after last layer)
    if (i < layers.length - 1) {
      const arrowY = bandY + bandH + 0.01
      slide.addText('↓', {
        x: 6.6, y: arrowY, w: 0.4, h: arrowH,
        fontSize: 14, bold: true, color: '374151',
        fontFace: 'Calibri', align: 'center', valign: 'middle',
      })
    }
  })
}

// ── Slide 4: Components ──────────────────────────────────────
function addComponents(pres: PptxGenJS, doc: ArchDocument): void {
  const slide = pres.addSlide()
  makeSlideHeader(slide, pres, 'Components')
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 0.85, w: 13.33, h: 6.65, fill: { color: C.bg } })

  const rows: PptxGenJS.TableRow[] = [
    [
      { text: 'Component', options: { bold: true, color: C.white, fill: { color: C.green }, fontSize: 11 } },
      { text: 'Layer',     options: { bold: true, color: C.white, fill: { color: C.green }, fontSize: 11 } },
      { text: 'Description', options: { bold: true, color: C.white, fill: { color: C.green }, fontSize: 11 } },
    ],
    ...doc.components.slice(0, 18).map((c, i) => [
      { text: c.name,        options: { fontSize: 9, color: C.text, fill: { color: i % 2 === 0 ? C.white : C.bg } } },
      { text: c.layer,       options: { fontSize: 9, color: C.text, fill: { color: i % 2 === 0 ? C.white : C.bg } } },
      { text: c.description, options: { fontSize: 9, color: C.text, fill: { color: i % 2 === 0 ? C.white : C.bg } } },
    ] as PptxGenJS.TableRow),
  ]

  slide.addTable(rows, {
    x: 0.4, y: 1.05, w: 12.5,
    colW: [2.8, 3.0, 6.7],
    border: { type: 'solid', color: 'E5E7EB', pt: 0.5 },
    fontFace: 'Calibri',
  })
}

// ── Slide 5: Integrations ────────────────────────────────────
function addIntegrations(pres: PptxGenJS, doc: ArchDocument): void {
  const slide = pres.addSlide()
  makeSlideHeader(slide, pres, 'Integrations & External Services')
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 0.85, w: 13.33, h: 6.65, fill: { color: C.bg } })

  const rows: PptxGenJS.TableRow[] = [
    [
      { text: 'Service',     options: { bold: true, color: C.white, fill: { color: C.green }, fontSize: 11 } },
      { text: 'Type',        options: { bold: true, color: C.white, fill: { color: C.green }, fontSize: 11 } },
      { text: 'Description', options: { bold: true, color: C.white, fill: { color: C.green }, fontSize: 11 } },
    ],
    ...doc.integrations.slice(0, 18).map((item, i) => [
      { text: item.name,        options: { fontSize: 9, color: C.text, fill: { color: i % 2 === 0 ? C.white : C.bg } } },
      { text: item.type,        options: { fontSize: 9, color: C.text, fill: { color: i % 2 === 0 ? C.white : C.bg } } },
      { text: item.description, options: { fontSize: 9, color: C.text, fill: { color: i % 2 === 0 ? C.white : C.bg } } },
    ] as PptxGenJS.TableRow),
  ]

  slide.addTable(rows, {
    x: 0.4, y: 1.05, w: 12.5,
    colW: [3.0, 2.5, 7.0],
    border: { type: 'solid', color: 'E5E7EB', pt: 0.5 },
    fontFace: 'Calibri',
  })
}

// ── Slide 6: Technology Stack ────────────────────────────────
function addTechStack(pres: PptxGenJS, doc: ArchDocument): void {
  const slide = pres.addSlide()
  makeSlideHeader(slide, pres, 'Technology Stack')
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 0.85, w: 13.33, h: 6.65, fill: { color: C.bg } })

  const cols = 3
  const boxW = 3.9
  const boxH = 1.6
  const gapX = 0.15
  const gapY = 0.2
  const startX = 0.4
  const startY = 1.1

  doc.technologies.slice(0, 9).forEach((tech: TechItem, i: number) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const bx  = startX + col * (boxW + gapX)
    const by  = startY + row * (boxH + gapY)

    slide.addShape(pres.ShapeType.rect, {
      x: bx, y: by, w: boxW, h: boxH,
      fill: { color: C.white },
      line: { color: 'D1D5DB', width: 0.75 },
    })
    slide.addShape(pres.ShapeType.rect, {
      x: bx, y: by, w: boxW, h: 0.38,
      fill: { color: C.green },
    })
    slide.addText(tech.category, {
      x: bx + 0.1, y: by, w: boxW - 0.2, h: 0.38,
      fontSize: 10, bold: true, color: C.white,
      fontFace: 'Calibri', valign: 'middle',
    })
    slide.addText(tech.items.slice(0, 6).join('\n'), {
      x: bx + 0.12, y: by + 0.42, w: boxW - 0.24, h: boxH - 0.5,
      fontSize: 9, color: C.text, fontFace: 'Calibri',
      valign: 'top', wrap: true, bullet: { code: '2022' },
    })
  })
}

// ── Slide 7: Process Flow ────────────────────────────────────
function addProcessFlow(pres: PptxGenJS, doc: ArchDocument): void {
  const slide = pres.addSlide()
  makeSlideHeader(slide, pres, 'Process Flow')
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 0.85, w: 13.33, h: 6.65, fill: { color: C.bg } })

  const steps = doc.processFlow.slice(0, 14)
  const colBreak = Math.ceil(steps.length / 2)
  const itemH = 0.44
  const startY = 1.1

  steps.forEach((s: ProcessStep, i: number) => {
    const col = i < colBreak ? 0 : 1
    const row = i < colBreak ? i : i - colBreak
    const bx  = col === 0 ? 0.4 : 6.9
    const by  = startY + row * (itemH + 0.08)

    // Step badge
    slide.addShape(pres.ShapeType.rect, {
      x: bx, y: by, w: 0.38, h: 0.38,
      fill: { color: C.green },
    })
    slide.addText(String(s.step), {
      x: bx, y: by, w: 0.38, h: 0.38,
      fontSize: 10, bold: true, color: C.white,
      fontFace: 'Calibri', align: 'center', valign: 'middle',
    })

    // Step content
    const label = `${s.actor}: ${s.action}${s.details ? `  — ${s.details}` : ''}`
    slide.addText(label, {
      x: bx + 0.46, y: by, w: 5.75, h: 0.38,
      fontSize: 9, color: C.text, fontFace: 'Calibri',
      valign: 'middle', wrap: true,
    })
  })
}

// ── Slide 8: Thank You ───────────────────────────────────────
function addClosing(pres: PptxGenJS): void {
  const slide = pres.addSlide()
  slide.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 13.33, h: 7.5, fill: { color: C.green } })
  slide.addText('Thank You', {
    x: 1.5, y: 2.5, w: 10.33, h: 1.5,
    fontSize: 48, bold: true, color: C.white,
    fontFace: 'Calibri', align: 'center',
  })
  slide.addText('DEWA COE AI Intelligence Platform', {
    x: 1.5, y: 4.2, w: 10.33, h: 0.6,
    fontSize: 16, color: 'A7C7B0', fontFace: 'Calibri', align: 'center',
  })
}

// ── Main export ───────────────────────────────────────────────
export async function generatePptx(doc: ArchDocument): Promise<Blob> {
  const pres = new PptxGenJS()
  pres.layout  = 'LAYOUT_WIDE'
  pres.title   = doc.title
  pres.subject = 'Solution Architecture Document'
  pres.author  = 'AIgen · DEWA COE AI Intelligence Platform'

  addCover(pres, doc)
  addSummary(pres, doc)
  addDiagram(pres, doc)
  addComponents(pres, doc)
  addIntegrations(pres, doc)
  addTechStack(pres, doc)
  addProcessFlow(pres, doc)
  addClosing(pres)

  return pres.write({ outputType: 'blob' }) as Promise<Blob>
}
