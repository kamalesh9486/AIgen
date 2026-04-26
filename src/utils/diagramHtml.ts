import type { DiagramDocument } from './diagramLlm'
import { buildSvg } from './diagramSvg'

export function generateHtml(doc: DiagramDocument): string {
  const svg = buildSvg(doc)
  const safeTitle = doc.title.replace(/</g, '&lt;').replace(/>/g, '&gt;')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${safeTitle}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background: #F7F6F1;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      font-family: -apple-system, BlinkMacSystemFont, sans-serif;
      padding: 2rem;
    }
    .diagram-wrap {
      width: 100%;
      max-width: 1200px;
      box-shadow: 0 4px 32px rgba(0,0,0,0.10);
      border-radius: 8px;
      overflow: hidden;
    }
  </style>
</head>
<body>
  <div class="diagram-wrap">
    ${svg}
  </div>
</body>
</html>`
}
