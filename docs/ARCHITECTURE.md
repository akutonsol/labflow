# Architecture

LabFlow is a single, self-contained Vite + React + TypeScript application. It is
**not** a monorepo and depends on no external design-system package.

## Directory layout

```
src/
  theme/                     Design foundation (framework-agnostic core)
    tokens/
      primitive.ts           Tier 1 — brand-agnostic raw scales (no color)
      semantic.ts            Tier 2 — the token contract + CSS_VAR map
    themes/
      labflow.ts             Tier 3 — LabFlow color/shape/motion values
    build/
      css.ts                 Theme object → CSS custom properties (deterministic)
    index.ts                 Public entry for the token/theme layer
  styles/
    app.css                  Tailwind entry + @theme inline semantic mapping
    theme.generated.css      GENERATED from labflow.ts (committed)
  components/
    ui/                      Foundation components (Button, Card, MetricReadout)
      index.ts               Controlled barrel export
  theme-mode/                Light/dark/auto provider, hook, and toggle
  preview/                   The single foundation-preview screen
  lib/                       cn() classname helper
  test/                      Vitest setup
scripts/
  generate-theme.ts          Writes/【checks】 src/styles/theme.generated.css
```

## Data flow: token → pixel

```
primitive.ts ─┐
              ├─► labflow.ts ──► scripts/generate-theme.ts ──► theme.generated.css
semantic.ts ──┘        (fills)      (themeToCss, deterministic)   (--lf-* variables)
                                                                        │
                                    app.css @theme inline maps ─────────┘
                                    Tailwind utilities → var(--lf-*)
                                                                        │
                                    components use utilities ───────────┘
                                    (bg-surface, text-fg, …) → rendered pixels
```

Because components bind to semantic utilities (which resolve to CSS variables),
switching `data-mode` re-skins the entire UI with **zero component changes and no
rebuild**.

## Key guarantees

- **Contract completeness / determinism.** `themeToCss` is generated entirely
  from the `CSS_VAR` map; a missing token throws at build time, and identical
  input always yields byte-identical output. Both are covered by tests, and
  `theme:check` gates the committed CSS against drift.
- **No-JS base theme.** The flagship light theme renders from static CSS +
  `index.html` attributes; JavaScript only upgrades to a persisted preference.
- **Self-contained.** Fonts (Inter Variable) and icons (lucide-react) are
  bundled locally; no CDN or external runtime asset; no backend.

## Testing

Vitest + Testing Library (jsdom). Tests cover the token contract, CSS-generation
determinism, light/dark generation, the three components (including disabled and
loading accessibility), and the pure theme-mode preference logic.

## Out of scope (by design, for this phase)

Application shell, sidebar, header, data tables, charts, and any laboratory
workflow screens are intentionally not implemented in the foundation. The
`preview/` screen exists only to validate the foundation visually.
