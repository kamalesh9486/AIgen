# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start dev server (Vite HMR)
npm run build      # Type-check + production build (tsc -b && vite build)
npm run lint       # ESLint with flat config
npm run preview    # Preview production build locally
```

No test framework is installed. There are no test files in this project.

## Architecture

This is a **client-side-only React 19 + TypeScript SPA** — no backend, no server. All LLM calls happen directly from the browser.

### Screen flow

```
LaunchScreen (3.6s animated intro)
  → HomeScreen (pick BRD or Test Case)
    → App.tsx (BRD mode)
    → TestCasePage.tsx (Test Case mode)
```

`App.tsx` manages the top-level routing state (`currentScreen`, `appMode`). Navigation is state-driven — there is no React Router.

### LLM integration

- **Groq** is the primary LLM, accessed via the `openai` npm package pointed at Groq's API endpoint. The API key is currently hardcoded in `App.tsx` and `TestCasePage.tsx` — this is a known issue.
- `@google/generative-ai` is installed but used as an alternative path.
- Both generators follow the same pattern: build a prompt with `[UNTRUSTED ...]` markers around user content, call the LLM, then parse the response.

### BRD Generator (`App.tsx`)

- Accepts a meeting transcript + optional supporting documents via file upload
- Sends to Groq, receives markdown back
- Parses markdown via `marked`, sanitizes HTML via `DOMPurify` (strict allowlist) before rendering with `dangerouslySetInnerHTML`
- PDF export uses the browser's native print dialog

### Test Case Generator (`TestCasePage.tsx`)

- Accepts requirements text + optional context docs
- Expects Groq to return structured JSON (`TestPlan` type) rather than markdown
- Parses and validates the JSON, renders a table UI
- Exports to `.xlsx` via `exceljs` with styled headers, frozen rows, and alternating row colors

### Security constraints (preserve these)

- File size hard-capped at 1 MB per upload
- Transcript input capped at 50 000 characters
- All user/LLM content wrapped in `[UNTRUSTED ...]` in prompts to resist injection
- DOMPurify sanitization before any `innerHTML` assignment — do not remove or loosen the allowlist

## Key files

| File | Role |
|------|------|
| `src/App.tsx` | BRD generator + top-level screen router (701 lines — near cap) |
| `src/TestCasePage.tsx` | Test case generator + Excel export |
| `src/HomeScreen.tsx` | Landing page with mode-select cards |
| `src/LaunchScreen.tsx` | Animated intro (auto-advances after 3.6 s) |
| `src/App.css` | Design tokens, animations, all shared styles |

## Stack notes

- **React 19** — uses the new JSX transform (`react-jsx`), no `import React` needed
- **Vite plugin** uses Oxc (not Babel) for fast JSX transformation
- **TypeScript 6** — strict unused-variable checks are on (`noUnusedLocals`, `noUnusedParameters`)
- **ESLint** uses flat config (`eslint.config.js`) — pass `--flag unstable_ts_config` if upgrading TypeScript ESLint
