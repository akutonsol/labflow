# Installation

## Requirements

- **Node.js** ≥ 20.19 (or ≥ 22.12). Node 24+ recommended. (Required by Vite 8.)
- **npm** ≥ 10. LabFlow uses npm and ships a committed `package-lock.json`.

No database, backend, API key, or external service is required. LabFlow is a
frontend-only template with fictional, in-memory demonstration data.

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev
```

Open the local URL printed by Vite. You will see the **design foundation
preview** — the theme, the three foundation components, and the status colors.

## Production build

```bash
npm run build      # outputs static assets to dist/
npm run preview    # serve the built output locally to verify
```

The build in `dist/` is fully static and self-contained (fonts and icons are
bundled — no CDN). You can host it on any static host.

## Verifying the project

```bash
npm run verify
```

This runs, without modifying files: generated-theme freshness check, TypeScript
type-check, ESLint, Prettier check, the test suite, and a production build.

## Environment variables

None are required. See [`.env.example`](../.env.example) for the convention if
you later add your own configuration. Only `VITE_`-prefixed variables are exposed
to the client bundle — never place a private secret behind that prefix.
