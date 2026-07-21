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

## Application shell & routing

The shell is composed from small layout components under
`src/components/layout/`:

```
AppShell        skip link + sidebar + mobile drawer + header + <main> outlet
  Sidebar             desktop, collapsible (lg+); System group pinned bottom
  MobileNavigation    modal drawer (< lg): focus trap, Escape/backdrop/route close
  AppHeader           sticky; mobile nav trigger + breadcrumbs + header affordances
  Breadcrumbs         route-aware, from navigation metadata
  PageHeader          per-page title block (exactly one <h1>)
  ContentFrame        max-width + responsive padding; min-w-0 for dense children
```

- **Navigation is one typed source of truth:** `src/app/navigation/navigation.ts`
  (`NAV_GROUPS` → `NAV_ITEMS`). Sidebar, drawer, breadcrumbs, and the router all
  derive from it — labels and paths are never duplicated.
- **Router:** `src/app/router/` — `AppRoutes` (router-agnostic route tree) mounted
  by `AppRouter` under `BrowserRouter` (declarative SPA mode). `AppRoutes` is
  imported directly by tests under `MemoryRouter`.
- **Module pages:** every operational route renders `src/pages/ModulePage.tsx`, a
  metadata-driven placeholder (title, description, "Foundation ready" badge). No
  per-module files, no fake data.
- **Shell state:** `src/app/shell/` — a typed, testable sidebar-collapse
  preference (`sidebarPreference.ts`, key `labflow-sidebar-collapsed`) plus a
  narrow `SidebarProvider`/`useSidebar`. The mobile drawer's open state is local
  to `AppShell` and independent of desktop collapse.

### Adding a route

1. Add a `NavItem` to the right group in `navigation.ts` (path, label,
   description, icon, group).
2. Nothing else is required: the sidebar, mobile drawer, breadcrumbs, and a
   working placeholder route all appear automatically.
3. To give a route a bespoke screen later, add a page component and point its
   `<Route>` at it in `AppRoutes` instead of `ModulePage`.

### Functional vs. presentation-only

Navigation (sidebar/drawer/breadcrumbs) is fully functional. Some header
affordances are **presentation-only and labeled honestly**: global search
("Search interface — planned"), notifications (empty state), and the fictional
profile menu (Dr. Maya Chen — disabled Profile/Preferences/Sign out; no auth).
The theme control and mobile-nav trigger are functional.

## Product blueprint (governs feature phases)

The frozen Version 1 product and domain contract lives in `docs/` and governs all
feature implementation (Phases 1–12):

- [PRODUCT_SPEC.md](PRODUCT_SPEC.md) — definition, personas, dashboard IA
- [SCREEN_INVENTORY.md](SCREEN_INVENTORY.md) — screens + route plan
- [DOMAIN_MODEL.md](DOMAIN_MODEL.md) — terminology & relationships
- [WORKFLOW_STATES.md](WORKFLOW_STATES.md) — state / priority / exception contracts
- [DEMO_DATA.md](DEMO_DATA.md) — fixtures & demo-date strategy
- [IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md) — build order & reusable patterns
- [THEMEFOREST_SCOPE.md](THEMEFOREST_SCOPE.md) — scope matrix

Planned feature source will live under `src/data/` (fixtures + repositories),
`src/components/` (shared patterns), and `src/pages/<module>/` (screens), all
consuming semantic tokens and the existing shell. The blueprint is a
documentation contract; no domain models, fixtures, or feature UI exist yet.

## Out of scope (by design, for this phase)

Data tables, charts, and laboratory workflow screens are intentionally not
implemented. Operational routes render intentional placeholders; the
`preview/` screen (now at `/foundation`) validates the design foundation.
