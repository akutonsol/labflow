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

## Domain layer (Phase 1A)

Shared, typed data contracts consumed by future fixtures and screens. Zod
schemas with `z.infer` types; readonly metadata; no classes, no UI imports, no
browser/network/current-time access.

```
src/domain/
  common/        ids.ts · primitives.ts · pagination.ts     (validated scalars)
  workflow/      metadata.ts · statuses.ts · transitions.ts · classifications.ts
  organization/  organization.ts   people/ people.ts   catalog/ catalog.ts
  orders/ specimens/ work/ results/ quality/ equipment/ inventory/
  index.ts       controlled barrel — import { OrderSchema, type Order, … }
src/demo/
  clock.ts       DEMO_TODAY / DEMO_NOW + pure date helpers
```

- **Schema ↔ type:** every schema is the runtime contract; its `z.infer` type is
  the compile-time shape. Schemas parse **independently** (ID-based
  relationships, no embedded graphs, no recursion).
- **Deterministic time rule:** the domain and demo layers never call `Date.now()`
  or `new Date()`. All relative time derives from the fixed `DEMO_TODAY`
  (`2026-07-21`) / `DEMO_NOW` anchors in `src/demo/clock.ts`, whose helpers are
  pure integer arithmetic.
- **Workflow metadata ≠ execution:** the seven frozen status machines
  (order, specimen, work-item, result, QC, equipment, inventory) expose readonly
  metadata + allowed transitions; `getAllowedTransitions` describes possibilities
  and never mutates or performs anything. Presentation-only flows are flagged.
- **Stored vs. calculated:** result `interpretation` is stored presentation data,
  never inferred from a value; the domain has no clinical logic.
- **Tone vocabulary:** status/classification metadata carry a constrained,
  UI-agnostic `tone` (`neutral|info|brand|success|warning|danger|critical`) and
  an abstract `indicator` key — never raw colors or lucide imports. Phase 1C's
  StatusBadge maps these to tokens (and adds `critical`).
- **Future fixture validation:** Phase 1B adds `src/data/` fixtures + repositories
  and a fixture-validation test asserting cross-entity referential integrity
  (every referenced id resolves) using these schemas.

Imports use clear relative paths (no `@/` alias configured; one can be added
later without new dependencies).

## Demonstration data & repositories (Phase 1B)

A deterministic fictional dataset for Northstar Diagnostics plus a read-only
query layer, under `src/data/` (see [DEMO_DATA.md](DEMO_DATA.md) for counts and
the buyer guide):

```
src/data/
  fixtures/      literal master data + a deterministic operational-graph builder
  dataset.ts     frozen DEMO_DATASET (deep-frozen) + DemoDataset type
  validation/    validateDemoDataset / assertValidDemoDataset (+ tests)
  repositories/  one read-only repository per area + pure query utils
  index.ts       barrel: dataset + validation + repositories
```

- **Deterministic:** no randomness and no wall clock — every timestamp derives
  from the `DEMO_NOW` anchor via pure arithmetic, so the dataset is byte-stable.
- **Schema-validated & coherent:** `validateDemoDataset` parses every collection
  with its Phase 1A Zod schema and checks duplicate ids, cross-entity references,
  reciprocal links, timestamp ordering, and status/timestamp coherence.
- **Read-only:** repositories are synchronous and expose only queries (list with
  filter/search/sort/pagination, `get…`). No mutation methods, no server
  simulation, no latency. Returned data is frozen/copied so `DEMO_DATASET` can't
  be mutated. Presentation-only UI actions (later phases) stay local and never
  write back.
- **Swappable:** a buyer replaces demo data with a real API by reimplementing the
  repository objects to return the same shapes — screens depend on the repository
  interface, not on `DEMO_DATASET`.
- **Not in the bundle yet:** no screen imports `src/data/` in this phase, so it is
  tree-shaken out of the production build.

## Status & entity-display primitives (Phase 1C)

Reusable, non-interactive primitives that turn domain metadata into one
consistent visual language, under `src/components/`:

```
components/status/       WorkflowStatusBadge (typed by workflow), PriorityBadge,
                         SpecimenIntegrityBadge, ResultInterpretationBadge,
                         OperationalExceptionBadge, StatusBadgeBase, presentation.ts
components/display/       EntityIdentifier, LaboratoryValue, DateTimeText,
                         dateTimeFormat.ts
```

- **Metadata authoritative for text; UI authoritative for tokens/icons.** Badges
  read labels/descriptions/tone from the Phase 1A domain metadata (no hand-written
  label registry that could drift). `presentation.ts` is the **single** mapping
  from the domain `SemanticTone` to semantic Tailwind utilities — an exhaustive
  `Record<SemanticTone, …>`, so a new domain tone fails to compile until mapped.
  Icons (lucide-react) live only in this UI layer.
- **Never color-only.** Every badge shows visible text; rejected/failed/offline/
  quarantined and critical results add a required icon; low/high add L/H flags and
  arrows; critical uses the dedicated `critical` tone + explicit "Critical low/high".
- **Stored, never derived.** `ResultInterpretationBadge`/`LaboratoryValue` display
  the interpretation exactly as stored — no value/reference-range inference, no
  rounding, no clinical logic. Badges are plain `<span>`s (not focusable).
- **Deterministic time.** `DateTimeText`/`dateTimeFormat` use `Intl.DateTimeFormat`
  with an explicit timezone (default `America/Chicago`) and locale — never the
  viewer's machine settings, never `Date.now()`. Invalid input fails safe; valid
  input renders a semantic `<time dateTime="…">`.

No theme tokens were added: the existing set covers all seven tones at WCAG AA in
both modes (verified by a contrast test).

## Domain layers: lightweight definitions vs. runtime schemas (Phase 1C.1)

The domain is split so **presentation code never pulls Zod into the browser
bundle**, while runtime validation stays mandatory at data boundaries:

| Layer                       | Modules                                                                                                                       | Imports Zod? | Consumed by                                |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------ |
| **Lightweight definitions** | `workflow/{metadata,statuses,classifications,transitions}.ts`, `results/resultValue.ts`, barrel **`domain/definitions.ts`**   | **No**       | UI components, `/foundation`               |
| **Runtime schemas**         | `workflow/{schemas,classificationSchemas}.ts`, `common/*`, entity schemas, `results/results.ts`, barrel **`domain/index.ts`** | Yes          | fixtures, dataset validation, repositories |

- **One source of truth.** Machine values live once as readonly arrays in the
  lightweight modules; union types derive from them; Zod enums are built from the
  same arrays (`z.enum(ORDER_STATUS_VALUES)`). The `ResultValue` TS shape lives in
  `results/resultValue.ts` and `results.ts` asserts its Zod schema matches it.
- **Import rule (enforced by ESLint `no-restricted-imports`):** files under
  `src/components/status`, `src/components/display`, and `src/preview` may import
  `domain/definitions.js` but **not** `zod`, the `domain/index` barrel, or any
  schema module. A transitive import-boundary test
  (`src/components/boundary.test.ts`) proves no presentation entry point can reach
  Zod.

  ```ts
  // ✅ presentation code
  import {
    ORDER_STATUS_METADATA,
    type OrderStatus,
  } from "../../domain/definitions.js";
  // ❌ would pull Zod into the bundle
  import { OrderStatusSchema } from "../../domain/index.js";
  ```

- **`/foundation` is code-split** (`React.lazy` + `Suspense`): the design-preview
  primitives load only when that route is visited; the primary shell routes never
  download them. Result: the main application chunk carries **no Zod and no
  foundation-preview weight**. Runtime validation still runs wherever a dataset is
  loaded or validated (`src/data`).

**Extending safely (buyers):** add a new value to the lightweight array + metadata
**and** rely on the co-located Zod enum (built from that array) — the schema, union
type, and metadata update together. Never move Zod into UI code.

## Data-display foundation (Phase 1D)

Generic, domain-agnostic, **client-side** table/filter/state primitives under
`src/components/data/`, built on **TanStack Table** (`@tanstack/react-table`,
MIT — headless state + row models; LabFlow provides the accessible presentation):

```
components/data/
  DataTable/     DataTable · DataTableHeader · DataTablePagination ·
                 DataTableColumnVisibility · types.ts (ColumnDef re-exports)
  FilterBar/ · SearchField/ · SelectFilter/ · ActiveFilterSummary/
  states/        EmptyState · ErrorState · LoadingState · TableSkeleton
  index.ts       barrel
```

- **Generic & isolated.** These components know nothing about laboratory entities.
  They do not fetch, filter (search/filter live in the caller), mutate their
  input, or import repositories/fixtures/domain schemas. Enforced by ESLint and
  the transitive `src/components/boundary.test.ts` (which distinguishes the
  repository layer `src/data` from the component layer `src/components/data`).
- **DataTable** owns sort / pagination / column-visibility view state via TanStack
  and renders semantic `<table>` markup with `flexRender`. Module screens supply
  their own `ColumnDef<TData>[]` (which may compose the status/display primitives
  in cells).
- **Row navigation** is via explicit links/buttons in cells — the generic
  DataTable does not make rows clickable or own routing.
- **TanStack loads only with `/foundation`** in this phase (no operational route
  uses DataTable yet), so it stays out of the main shell chunk; `/foundation`
  remains code-split. Zod remains absent from all browser chunks.
- **Client-side only:** pagination/sorting operate over the in-memory `data`
  array. A buyer can later swap to controlled/server state without changing the
  visual components (documented in CUSTOMIZATION.md).

## Operations-dashboard data model (Phase 2A)

A **pure, deterministic** aggregation layer for the Operations Overview
dashboard, owned by a feature folder and kept separate from generic components,
domain schemas, fixtures, repositories, and routing:

```
src/features/operations-dashboard/
  model/
    types.ts             view-model contracts (no React/CSS/colors/icons)
    selectors.ts         pure numeric rules, epoch-minute time math, date windows
    aggregations.ts      KPI / visualization / attention builders + display limits
    buildDashboardModel.ts   buildOperationsDashboardModel(source, clock)
    demoAdapter.ts       the ONLY file that reads DEMO_DATASET (adapter)
    index.ts · dashboardModel.test.ts
  index.ts
```

- **Dependency injection, no wall clock.** `buildOperationsDashboardModel(source,
clock)` is a pure function of an injected `DashboardSource` (collections) and a
  `DashboardClock` (`{ today, now }`). It reads no wall clock, no browser API,
  mutates nothing, and returns the same model every time. `demoAdapter.ts`
  assembles the source from the frozen `DEMO_DATASET` and passes `DEMO_TODAY` /
  `DEMO_NOW`; a buyer reimplements only that adapter to use a real API.
- **Presentation-ready, framework-free.** The model carries stable keys, labels,
  numbers, units, `SemanticTone`s, abstract indicator keys, entity IDs, and ISO
  timestamps — **never** React nodes, CSS classes, raw colors, or Lucide icons.
  Phase 2B maps it onto KPI cards, charts, and attention tables.
- **Zod-free core; adapter isolated.** The pure files import entity types
  **type-only** (erased at build) plus the lightweight `domain/definitions.js`
  and the pure `demo/clock.js`. Only `demoAdapter.ts` pulls the dataset (and its
  Zod). **No route imports this feature in Phase 2A**, so the browser bundle is
  unchanged and Zod stays absent from every chunk.
- **No clinical derivation.** Every value is an aggregate over **stored**
  fictional fields. The layer never interprets a result value, computes
  criticality/QC pass-fail, infers abnormality from a reference range, changes a
  workflow status, or decides release. Critical items use the **stored**
  `interpretation` only. See PRODUCT_SPEC.md §5.4 for the frozen definitions.
- **Deterministic numeric rules.** Percentages round to one decimal (half up);
  every ratio returns `null` for a zero denominator (never NaN/Infinity);
  durations are whole minutes via epoch-minute conversion (never lexical
  timestamp comparison); attention lists expose `totalAvailable` alongside a
  documented `limit` (no silent truncation).

## Operations Overview dashboard UI (Phase 2B)

The first complete buyer-facing feature. It renders the Phase 2A model (over the
rebalanced Northstar fixtures) as five KPI cards, three charts, and four
attention panels, at `/dashboard`.

```
src/components/charts/            generic, domain-agnostic chart primitives
  ChartPanel · ChartLegend · ChartTooltip · ChartEmptyState ·
  AccessibleChartSummary · chartColors.ts (semantic var refs)
src/features/operations-dashboard/
  components/
    OperationsDashboardPage.tsx   builds the model, composes the layout
    DashboardDataContext.tsx      error boundary (safe, stack-free failure state)
    DashboardKpiCard.tsx
    TurnaroundTrendChart · SpecimensByDepartmentChart · WorkStatusChart
    PriorityWorkQueue · RecentSpecimenActivity · EquipmentAttention ·
    ExceptionAttentionFeed · AttentionPanel · format.ts
  columns/priorityWorkQueueColumns.tsx
  model/                          Phase 2A pure model (unchanged)
```

- **Model → view boundary.** `OperationsDashboardPage` calls the demo adapter
  **once** (the only place that reaches demo data) and passes **narrow
  view-model props** to presentational children. No child imports repositories,
  `DEMO_DATASET`, or the aggregations; none recomputes a KPI or reads a clock.
  Enforced by a source-scan test (`components/dashboard.test.tsx`). A buyer swaps
  the data source by changing what the page builds (see `demoAdapter.ts`) — the
  children are untouched.
- **Generic charts, semantic colors.** Chart components live in
  `src/components/charts/`, know nothing about the dashboard, and paint **only**
  semantic CSS variables (`var(--lf-*)` via `chartColors.ts`) — never raw hex.
  Category identity always comes from labels + a text legend, not color alone.
- **Accessible charts.** Every chart's data is mirrored in a visually hidden
  `AccessibleChartSummary` (a real `<table>`, the authoritative reading surface);
  the SVG is `aria-hidden` and tooltips are supplemental. Recharts animation is
  disabled (respects reduced motion; keeps rendering deterministic). The sr-only
  summary is wrapped in a `sr-only` **div** (a table box ignores `width:1px`, so
  wrapping prevents viewport overflow).
- **No clinical derivation / no actions.** The UI only formats stored model
  values; critical items use stored interpretation; there are no
  acknowledge/resolve/verify/release controls, no refresh, no export, no
  "live"/"real-time" language. Attention items are presentation-only.
- **Route code-splitting.** `/dashboard` lazy-loads
  `OperationsDashboardPage` behind `Suspense` (restrained in-shell fallback).
  **Recharts loads only with the dashboard chunk**; TanStack Table sits in a
  shared `data` chunk used by both `/dashboard` and `/foundation`; **Zod stays
  absent from every browser chunk**; the main shell chunk is essentially
  unchanged (+~0.9 kB for the route wiring). `/` still redirects to `/dashboard`
  and the dashboard renders inside the AppShell with correct breadcrumbs.

## Orders list (Phase 3A)

The Orders list at `/orders` — the first list-and-filter feature. It reuses the
shared `DataTable`/filter primitives and follows the same model → adapter → UI
boundary as the dashboard.

```
src/features/orders/list/
  model/
    types.ts              view-model + source + filter contracts (Zod-free)
    buildOrderListModel.ts pure builder + default ordering (compareOrders)
    filters.ts            apply / parse+validate URL / serialize / summarize
    demoAdapter.ts        the ONLY file that reaches DEMO_DATASET
    index.ts
  components/
    OrdersPage.tsx        builds the model, owns URL filter state
    OrdersSummary.tsx     restrained one-line counts (not a dashboard)
    OrdersFilterBar.tsx   composes FilterBar/SearchField/SelectFilter/…
    OrdersTable.tsx       composes DataTable + both empty states
  columns/orderColumns.tsx
  orderListModel.test.ts · orderList.test.tsx
```

- **Boundary.** `OrdersPage` (and only it) calls the demo adapter; children and
  columns receive narrow view-model props. Enforced by ESLint (Zod-free UI +
  columns) and a source-scan test. Swap the data source by reimplementing
  `orderListSource()` in `demoAdapter.ts` — no child/column changes.
- **Privacy-conscious rows.** An `OrderListRow` carries fictional display names
  and IDs only — never patient address, contact, diagnosis, insurance,
  government identifiers, or clinical narrative.
- **Default ordering** (`compareOrders`): priority (STAT → urgent → routine) →
  active (non-terminal) before terminal → newest `orderedAt` (epoch-parsed) →
  stable order id. Column sorts use business order for priority/status and
  epoch-parsed time for dates — never display strings.
- **URL is the single source of truth for filters.** `?q&status&priority&site`
  parse with validation (invalid → default), serialize omitting defaults, and
  restore on direct navigation / back-forward. No second filter state, no
  localStorage. A generic `DataTable` `resetPageSignal` returns the table to page
  one when filters change (domain-agnostic; the table only watches the value).
- **Code-split.** `/orders` lazy-loads its page; it does **not** load Recharts
  and reuses the shared `data` (TanStack) chunk; Zod stays absent. No detail,
  create, edit, cancel, or transition behavior exists in Phase 3A (rows are not
  clickable and there are no detail links).

## Order details (Phase 3B)

A read-only order detail at the dynamic route `/orders/:orderId`, with tabs and
the same model → adapter → UI boundary.

```
src/features/orders/detail/
  model/
    types.ts               view-model + source + lookup contract (Zod-free)
    buildOrderDetailModel.ts  resolves relations; found / not-found / throws
    activity.ts            derives the timeline from stored timestamps
    demoAdapter.ts         the ONLY detail file that reaches DEMO_DATASET
  components/
    OrderDetailsPage.tsx   route param → lookup; header + tabs; safe states
    OrderIdentityHeader · OrderOverview · PatientSummary ·
    ClientProviderSummary · OrderedTestsTable · RelatedSpecimensTable ·
    OrderActivityTimeline · OrderDetailTabs · DetailPanel
  columns/ orderedTestColumns.tsx · specimenColumns.tsx
```

- **Lookup contract.** `buildDemoOrderDetailModel(orderId)` returns a
  discriminated `{ kind: "found", model } | { kind: "not-found", orderId }`;
  malformed/unknown ids fall to not-found; a **broken required relationship** of
  an existing order throws `OrderDetailModelError`, caught by the page's error
  boundary. Not-found and model-error are distinct, safe (stack-free) states.
- **Privacy-conscious patient summary.** Only the fields the screen inventory
  allows — display name, patient id, date of birth, administrative sex — clearly
  labelled _Fictional_. No contact, insurance, identifiers, or history.
- **Derived activity timeline.** `activity.ts` emits an event **only** when its
  stored timestamp exists (order/specimen/work-item/result milestones), latest
  first, deduped, with a "presentation view, not a persisted event log" caveat.
  A status with no timestamp is shown via a status badge, never invented as an
  event. The derivation is **complete and unchanged**; the Activity tab layers
  presentation-only usability on top (`activityCategories.ts`, Phase 3B.1): an
  accessible category filter (All / Order / Specimens / Work items / Results,
  derived from the event's `relatedEntityType` via an **exhaustive**
  `Record<ActivityEntityType, …>` — a new entity type fails to compile until
  mapped) plus progressive disclosure (latest 20 by default, a real "Show all N
  events" ⇄ "Show latest 20" button, changing category resets to collapsed).
  Filtering/limiting never mutate the model. Date grouping is intentionally
  omitted — every demo order's events fall on a single calendar date, so it
  would add no scannability.
- **Generic primitives added.** `Tabs`/`TabPanel` (roving-tabindex, automatic
  activation, Arrow/Home/End, `aria-selected`/`aria-controls`) and
  `DescriptionList` (semantic `<dl>` metadata grid) live in `components/ui/` and
  know nothing about Orders. The active tab syncs to `?tab=` (invalid → overview,
  default omitted, single source of truth).
- **Dynamic breadcrumbs.** A narrow `BreadcrumbProvider` (in `src/app/breadcrumbs/`)
  lets a deep route publish a resolved trail the shell header reads; the detail
  page sets `Lab Operations › Orders (link) › <order number> (current)` via
  `useSetBreadcrumbs`. Static routes fall back to the navigation metadata (one
  source of truth per route). The `Breadcrumbs` component now renders a crumb as
  a link when it carries an `href`.
- **List → detail.** The Orders list order-number cell is now an explicit
  `<Link>` to `/orders/:orderId` (accessible name "View order …"); rows stay
  non-clickable and patient names are never linked.
- **Code-split.** `/orders/:orderId` lazy-loads separately from the list; both
  reuse the shared TanStack `data` chunk, load no Recharts, and keep Zod out of
  the browser. No editing/cancellation/creation/transition behavior exists.

## Create order (Phase 3C)

An interactive, **frontend-only** Create Order workflow at `/orders/new`: a
single React Hook Form across four steps, Zod validation, and an honest
completion state. It is the first screen that accepts input — and it deliberately
persists **nothing**.

```
src/features/orders/create/
  model/
    types.ts               option/form/review contracts (Zod-free, entity types only)
    buildCreateOrderOptions.ts  pure builder: patients/clients/providers/sites/tests/panels
    formSchema.ts          the ONLY in-feature Zod importer (schema factory over options)
    review.ts              buildOrderReview — resolves + groups selected tests by department
    demoAdapter.ts         the ONLY create file that reaches DEMO_DATASET; neutral defaults
    index.ts
  components/
    CreateOrderPage.tsx    orchestrator: one useForm, per-step trigger, focus + summary
    CreateOrderStepper.tsx · PatientClientStep · TestSelectionStep ·
    CollectionDetailsStep · ReviewOrderStep · OrderDemoComplete · SelectedTestsSummary
  createOrderModel.test.ts · createOrder.test.tsx
```

- **Truthfulness boundary (the whole point).** Completing the workflow never
  mutates `DEMO_DATASET`, adds to the Orders list, writes a repository, touches
  local/session storage, sends a network request, or invents a persisted order
  id. The Review step and the completion screen say so in plain language
  ("Interactive demonstration — no order will be saved"; "Nothing was written to
  the Orders list, no record was created, and no network request was made"). A
  test asserts the Orders list still holds 28 orders and that `fetch`/
  `Storage.setItem` are never called.
- **Single form, four steps.** One `useForm` with `zodResolver`, `mode:
"onTouched"`, and default `shouldUnregister: false` (unmounted-step values are
  retained). `Next` runs `trigger(STEP_FIELDS[step])`; an invalid step renders a
  focusable `FormErrorSummary` (each item links to its field), moves focus to the
  first invalid control, and blocks advancement. The stepper only exposes
  already-reached steps; future steps are inert. Submit exists solely on Review.
- **Reading freshly-committed errors.** RHF's `formState.errors` proxy syncs on
  the next render, so the orchestrator reads errors through `getFieldState(name)`
  (live control state) inside its handlers — otherwise the summary/focus would
  reflect the previous click. Inline field errors come from the subscribed child
  render as usual.
- **Options boundary + safe failure.** `buildDemoCreateOrderOptions()` builds the
  option lists once at the page boundary; a missing organization/facility or a
  broken relationship throws `CreateOrderOptionsError`, caught by the page's error
  boundary (stack-free state). Clients with **no** referring provider are excluded
  so the flow never dead-ends. Defaults are deterministic (date `DEMO_TODAY`, time
  `09:30`, priority `routine`, destination = the single facility) — no wall clock.
- **Privacy-conscious options.** A `PatientOption` carries only display name,
  patient id, date of birth, and administrative sex — never contact, insurance,
  identifiers, or history.
- **Reusable form primitives.** Domain-agnostic `FormField` (label/description/
  error + `aria-describedby`/`aria-invalid` wiring, required conveyed via a
  described-by "Required" so the `<label>` text stays the field name), `TextInput`,
  `Select`, `Textarea` (live char counter), `Checkbox`, and `FormErrorSummary`
  live in `components/forms/`; a generic `Stepper` lives in `components/ui/`. None
  know anything about Orders or import Zod.
- **Code-split; Zod isolated.** `/orders/new` lazy-loads its own chunk — the
  **only** browser chunk that carries Zod, React Hook Form, and
  `@hookform/resolvers`. The list, detail, dashboard, and main shell chunks stay
  free of all three (verified against the built bundle). Enforced by ESLint
  (Zod-free UI/columns, the schema factory under `model/` excepted) and a
  source-scan test.

## Test catalog browser (Phase 3D)

A **read-only** Test Catalog Browser at `/orders/test-catalog` — the reference
data behind orders: test definitions, panels, and reference-range presentation.
Same `model → adapter → UI` boundary as the other orders features.

```
src/features/orders/catalog/
  model/
    types.ts               view-model + filter + source contracts (Zod-free)
    buildCatalogModel.ts    pure builder: resolves depts/ranges/panel memberships
    filters.ts             apply / parse+validate URL (view, q, department, resultKind, test)
    demoAdapter.ts         the ONLY catalog file that reaches DEMO_DATASET
    index.ts
  components/
    TestCatalogPage.tsx    builds the model; owns view/filter/selection URL state
    CatalogSummary · CatalogFilterBar · TestCatalogTable · TestDetailPanel ·
    ReferenceRangeList · TestPanelBrowser · TestPanelItem
  columns/ testCatalogColumns.tsx
  catalogModel.test.ts · testCatalog.test.tsx
```

- **Read-only, truthful.** Nothing here configures, activates/deactivates,
  edits, orders, or persists. There are no Edit/Delete/Duplicate/Configure
  controls — the only per-row action is an explicit "View details" button. A
  visible disclaimer ("Not clinical reference data") and the detail panel's
  notice make clear that reference ranges are **stored fictional presentation
  data**, never compared against a result or used to derive normal/abnormal/
  critical status.
- **Resolved, deterministic model.** `buildCatalogModel` resolves each test's
  department, reference ranges, and panel memberships (reverse lookup), and each
  panel's members — throwing a controlled `CatalogModelError` on any broken
  relationship. Tests sort department → name → code; panels name → code; ranges
  by applicability (any → female → male) → display text. Empty source yields a
  valid empty model. No wall clock, no clinical calculation, no interpretation.
- **URL is the single source of truth.** Two views via the generic `Tabs`
  (`?view=panels`, default omitted); Tests-view filters `?q&department&resultKind`
  (invalid → safe fallback, defaults omitted, search replaces / selects push,
  Clear-all preserves `view`); the selected test `?test=<id>` (invalid → removed;
  ignored in Panels view). No localStorage. Filtering resets table pagination via
  a `resetPageSignal`.
- **Reuses the shared primitives.** DataTable (10/25 pagination, column
  visibility, caption, internal horizontal scroll, source- and filtered-empty
  states), `Tabs`/`TabPanel`, `DescriptionList`, and the FilterBar family — no
  new generic components. Panels use native `<details>/<summary>` disclosures
  (keyboard-accessible, no custom accordion). The in-page `TestDetailPanel` is a
  section (not a modal) that shows the empty instruction until a test is chosen.
- **Orders integration.** The Orders list header gains a **secondary** "Test
  catalog" link (Create order stays the primary action). Breadcrumbs read
  `Lab Operations › Orders › Test catalog`.
- **Code-split; no Zod/RHF/Recharts.** `/orders/test-catalog` lazy-loads its own
  chunk, reuses the shared TanStack `data` chunk, and carries no Zod, React Hook
  Form, or Recharts (verified against the built bundle). Enforced by ESLint
  (Zod-free UI/columns) and a source-scan test.

## Specimen list (Phase 4A)

A **read-only** specimen list at `/specimens` — the first screen of the
Specimens module. Same `model → adapter → UI` boundary as the orders features.

```
src/features/specimens/list/
  model/
    types.ts               view-model + filter + source contracts (Zod-free)
    buildSpecimenListModel.ts  resolves order/patient/site/facility/dept/tests/aliquots
    filters.ts             apply / parse+validate URL / serialize / summarize
    demoAdapter.ts         the ONLY specimen file that reaches DEMO_DATASET
    index.ts
  components/
    SpecimensPage.tsx      builds the model, owns URL filter state
    SpecimenSummary.tsx    restrained stored-status counts (not a dashboard)
    SpecimenFilterBar.tsx  composes FilterBar/SearchField/SelectFilter/…
    SpecimenTable.tsx      composes DataTable + both empty states
  columns/ specimenColumns.tsx
  specimenListModel.test.ts · specimenList.test.tsx
```

- **Read-only, truthful.** No accessioning, rejection, recollection, aliquot
  creation, barcode/scan, transitions, or mutation exist. The header carries no
  such actions; the accession is **not** a link (no `/specimens/:id` route yet).
  Status and integrity are **stored presentation data** — no acceptability
  decision is derived, no real-time/scanner/barcode integration is implied.
- **Privacy-conscious rows.** A `SpecimenListRow` carries a fictional patient
  display name and demo id only — never date of birth, administrative sex, MRN,
  contact details, diagnosis, insurance, narrative history, or result values.
- **Resolved, deterministic model.** `buildSpecimenListModel` resolves each
  specimen's order, patient, collection site, destination facility, department,
  ordered tests → test definitions, and aliquots, plus any **stored** operational
  exception from a linked work item (read straight from `WorkItem`, never
  derived). A broken required relationship throws `SpecimenListModelError`; empty
  source yields a valid empty model.
- **Default ordering** (a demonstration presentation order, **not** a clinical
  rule): priority (STAT → urgent → routine) → a status **attention** order
  (received → rejected → collected → expected → accessioned → in-processing →
  completed) → oldest operational timestamp (received/collected/accessioned,
  epoch-parsed) → stable specimen id. Column sorts use business priority order,
  the documented specimen lifecycle order, the documented integrity order, and
  epoch-parsed timestamps — never display strings.
- **URL is the single source of truth for filters.** `?q&status&department&
integrity&priority` parse with validation (invalid → default), serialize
  omitting defaults, and restore on direct navigation / back-forward. Search
  replaces (no history spam); selects push; Clear-all removes the specimen
  filter params while preserving unrelated params. No localStorage. A
  `resetPageSignal` returns the table to page one when filters change.
- **Reuses the shared primitives.** DataTable (10/25/50 pagination, column
  visibility with Accession + Status pinned, caption, internal horizontal
  scroll, source- and filtered-empty states), the FilterBar family, and the
  status/display badges (`PriorityBadge`, `SpecimenIntegrityBadge`,
  `WorkflowStatusBadge`, `EntityIdentifier`, `DateTimeText`'s `<time>`). The
  Order number links to `/orders/:orderId`; rows stay non-clickable.
- **Code-split; no Zod/RHF/Recharts.** `/specimens` lazy-loads its own chunk,
  reuses the shared TanStack `data` chunk, and carries no Zod, React Hook Form,
  or Recharts (verified against the built bundle). Enforced by ESLint (Zod-free
  UI/columns) and a source-scan test.

## Accessioning workspace (Phase 4B)

An interactive, **frontend-only demonstration** at `/specimens/accessioning` —
a responsive master-detail workspace (queue on the left, selected-specimen
workspace on the right) that shows how accessioning _could_ be designed while
saving nothing. Same `model → adapter → UI` boundary.

```
src/features/specimens/accessioning/
  model/
    types.ts               queue/row/filter/form contracts (Zod-free)
    buildAccessioningModel.ts  resolves relationships, groups + orders the queue
    filters.ts             apply / parse+validate URL + selection + pure form validator
    demoAdapter.ts         the ONLY accessioning file that reaches DEMO_DATASET
    index.ts
  components/
    AccessioningPage.tsx   builds the model; owns filter + selection URL state
    AccessioningFilters.tsx · AccessioningQueue.tsx · SelectedSpecimenPanel.tsx
    AccessioningForm.tsx · AccessioningReview.tsx · AccessioningCompletion.tsx
  accessioningModel.test.ts · accessioning.test.tsx
```

- **Demonstration boundary (the whole point).** Nothing persists: no
  `DEMO_DATASET` mutation, no status transition, no accession-number generation,
  no aliquot/work-item creation, no order update, no `localStorage`/
  `sessionStorage`, no network request, no barcode scan, no label print. A
  prominent (non-tooltip) notice states this, the review/completion restate it,
  and a **behavioral** test drives the full flow then asserts the dataset is
  byte-identical, the specimen stays `received` with its accession number, counts
  stay 36/28, and `fetch`/`Storage.setItem` are never called.
- **Queue model.** `buildAccessioningModel` resolves each specimen's order,
  patient, site, destination facility, department, ordered tests → definitions,
  aliquots, and any stored operational exception (read straight from a work item),
  throwing a controlled `AccessioningModelError` on a broken relationship. Rows
  are grouped **Ready** (`received`) → **Incoming** (`collected`) → **Other
  active** (`expected`/`accessioned`/`in-processing`); **rejected and completed
  are excluded** (never available to accession). Only `received` rows are
  `eligible`. No status is reinterpreted.
- **Default order** (a demonstration presentation order, **not** clinical
  priority): queue group → priority (STAT → urgent → routine) → oldest operational
  timestamp (epoch-parsed) → stable specimen id.
- **URL is the single source of truth.** `?q&queue&priority&department` filters +
  `?specimen=<id>` selection. Invalid values fall back safely; defaults omitted;
  search replaces / selects push; Clear-all removes filter params while preserving
  the selection and unrelated params. **Selection is validated against the full
  queue** (not the filtered view), so it survives filter changes; an unknown id
  clears to the empty panel. No localStorage.
- **Eligibility & the local form.** For a `received` specimen the workspace enables
  a compact, **non-persistent** form (destination department, integrity
  classification — both seeded from the stored values — an optional bounded
  handling note, and a routing-review acknowledgment). Collected specimens show an
  "incoming — not yet received" explanation and no form; other active specimens
  show their stored state and why the demonstration is unavailable. A two-stage
  **Review demonstration → Complete demonstration** flow ends in an honest
  completion panel; "Return to workspace" resets only local state.
- **No RHF/Zod here — by design.** The form is small and its validation is a pure
  function (`validateAccessioningForm`) over the existing generic form primitives,
  with accessible inline errors, a focusable `FormErrorSummary`, and first-invalid
  focus. This keeps the accessioning chunk lean (**no Zod/RHF/Recharts/TanStack**);
  it reuses only the shared design primitives. Enforced by ESLint (Zod-free UI) and
  a source-scan test.
- **Route precedence.** `specimens/accessioning` is a **static** child registered
  above the dynamic routes; the dynamic `specimens/:specimenId` (Phase 4C) ranks
  after it so it is never captured. The specimen list header links here as its
  primary action.

## Specimen detail (Phase 4C)

A **read-only** specimen record at the dynamic route `/specimens/:specimenId`,
with URL-driven tabs — the end of the Specimens module. Same `model → adapter →
UI` boundary as the order detail.

```
src/features/specimens/detail/
  model/
    types.ts               view-model + lookup + source contracts (Zod-free)
    buildSpecimenDetailModel.ts  resolves relations; found / not-found / throws
    activity.ts            derives the timeline from stored timestamps
    demoAdapter.ts         the ONLY detail file that reaches DEMO_DATASET
    index.ts
  components/
    SpecimenDetailsPage.tsx   route param → lookup; header + tabs; safe states
    SpecimenOverview · SpecimenTestsWork · SpecimenAliquots · SpecimenActivityTimeline
  specimenDetailModel.test.ts · specimenDetail.test.tsx
```

- **Lookup contract.** `buildDemoSpecimenDetailLookup(specimenId)` returns a
  discriminated `{ kind: "found", model } | { kind: "not-found", specimenId }`;
  an unknown id falls to a feature-level **not-found** state (never a fabricated
  specimen), and a **broken required relationship** of an existing specimen throws
  `SpecimenDetailModelError`, caught by the page's error boundary (stack-free).
  Optional relationships (aliquots, work items, results, equipment) are explicitly
  optional and render coherent empty states.
- **Privacy + result withholding.** Rows carry a fictional patient display name +
  demo id only — never DOB, sex, MRN, contact, insurance, diagnosis, or history.
  The model reads only result **workflow status** (and presence) — never a result
  value, unit, reference range, or interpretation. Those are reserved for the
  dedicated Results module.
- **URL-driven tabs.** Overview / Tests & work / Aliquots / Activity via the
  generic `Tabs` (`?tab=`, default `overview` omitted; invalid → overview; unrelated
  params preserved; back/forward restores). One tablist; no nested tabs.
- **Overview** — restrained sections (identity, order & patient, collection,
  laboratory routing) over stored facts only; "Not recorded" for absent
  timestamps. No derived acceptability, turnaround compliance, or lateness.
- **Tests & work** — a compact semantic list (not a DataTable) of ordered tests
  with stored work/result **status** badges, stored equipment name, and stored
  operational exception; an honest "Not started" / "No result recorded" state
  where absent. No values, no verify/release/rerun/equipment controls.
- **Aliquots** — stored aliquots only (id, label, status, created, storage); a
  polished empty state for the common no-aliquot case (no "Create aliquot").
- **Activity timeline** — a deterministic, read-only list **derived from stored
  timestamps** in `activity.ts` (specimen collected/received/accessioned/completed,
  aliquot created, work queued/started/completed, result entered/verified/released).
  An event is emitted **only** when its timestamp exists; nothing is invented (no
  users, devices, scanners, locations, reasons); newest first with a stable
  tie-break; no wall clock. Progressive disclosure (latest 12, "show all") keeps
  rich specimens compact (the richest has 28 events); a **category filter is
  omitted** (a single specimen has too few categories to warrant one). A visible
  caveat states it is derived demonstration data, **not** an audit trail, immutable
  history, compliance record, chain of custody, or real-time tracker. The timeline
  is self-contained — it does **not** import Orders-feature internals.
- **Entry points.** The specimen list's **Accession** cell is now a `<Link>` to
  `/specimens/:specimenId` (the Order link is preserved; rows stay non-clickable);
  the accessioning workspace's selected-specimen header gains a restrained "View
  specimen details" link. No mutation action was added to either.
- **Code-split; no Zod/RHF/Recharts/TanStack.** `/specimens/:specimenId`
  lazy-loads its own chunk (verified against the built bundle) — the detail uses
  custom semantic lists, not the DataTable. Enforced by ESLint (Zod-free UI) and a
  source-scan test.

## Unified work queue (Phase 5A)

A **read-only** unified work queue at `/work-queues` — the first Work Queues
screen and a central operational view. Same `model → adapter → UI` boundary as
the orders/specimen lists.

The reusable row model, filters, table, columns, and filter bar live in a
`shared/` leaf (extracted in Phase 5B) that both the unified list and the
department queue consume; only the per-screen page/summary/adapter differ.

```
src/features/work-queues/
  shared/                  reusable internals (imported by list + department)
    model/
      types.ts               view-model + filter/summary + source contracts (Zod-free)
      buildWorkQueueModel.ts resolves relations; default operational ordering
      filters.ts             apply / parse+validate URL / serialize / summarize
      index.ts
    components/
      WorkQueueFilterBar.tsx composes FilterBar/SearchField/SelectFilter/…
                             (Department select is optional — omitted per-department)
      WorkQueueTable.tsx     composes DataTable + both empty states (parameterized
                             caption / initial column visibility / empty copy)
      workQueueColumns.tsx   (Department cell links to /work-queues/:departmentId)
      index.ts
    index.ts
  list/                    unified queue (Phase 5A)
    model/ demoAdapter.ts  the ONLY unified-queue file that reaches DEMO_DATASET
           index.ts        (re-exports shared model + the demo adapter)
    components/
      WorkQueuesPage.tsx     builds the model, owns URL filter state
      WorkQueueSummary.tsx   restrained stored-status counts (not a dashboard)
    workQueueModel.test.ts · workQueue.test.tsx
  department/              department-scoped queue (Phase 5B)
    model/
      types.ts               DepartmentQueueModel/Lookup + DepartmentQueueModelError
      buildDepartmentQueueModel.ts  reuses shared builder, scopes rows to one dept
      demoAdapter.ts         the ONLY department-queue file that reaches DEMO_DATASET
      index.ts
    components/
      DepartmentQueuePage.tsx    found / not-found / error states; URL filter state
      DepartmentQueueSummary.tsx one-line lifecycle counts (not a dashboard)
    departmentQueueModel.test.ts · departmentQueue.test.tsx
```

- **Read-only, truthful.** No status transitions, assignment, start/pause/
  complete/rerun/cancel, result entry/verify/release, QC/equipment controls,
  specimen mutations, batch actions, persistence, or network. No row menus,
  checkboxes, or workflow buttons; the page header carries no primary action.
  The table is never described as an audit log, live queue, or clinical
  prioritization system.
- **Row projection (stored, not derived).** Each `WorkQueueRow` resolves its
  work item (status, timestamps, stored operational exception), ordered test →
  definition (code/name), specimen (accession, type, status, integrity), order
  (number, **priority**), fictional patient (display name + demo id), department,
  destination facility, **optional** equipment (name/status), and **optional**
  result **workflow status** (presence only). A broken required relationship
  throws `WorkQueueModelError`. Every status/priority/exception is read straight
  from stored records — nothing is calculated.
- **Privacy + result withholding.** No DOB, sex, MRN, contact, insurance,
  diagnosis, history, **no `assignedUserId`/user attribution**, and **no result
  values, units, reference ranges, or interpretation** (only result workflow
  status).
- **Summary buckets** (stored `WorkItemStatus` → display; documented in
  `types.ts`): `queued` = queued + assigned; `inProgress` = in-progress +
  awaiting-review + blocked; `completed` = completed; `exception` = a stored
  `operationalException` is present. Buckets sum to the total. **No** overdue/
  SLA/turnaround/capacity/urgency is calculated.
- **Default operational order** (a demonstration presentation order, **not**
  clinical prioritization; urgency derives only from stored priority + stored
  exception flag): stored exception present → priority (STAT → urgent → routine)
  → active-status **attention** rank (blocked → awaiting-review → queued →
  assigned → in-progress → completed) → oldest operational timestamp (epoch-
  parsed) → stable work-item id. Column sorts use business priority, the
  **documented lifecycle** status order (`WORK_ITEM_STATUS_VALUES`), the canonical
  exception order, and epoch timestamps.
- **URL is the single source of truth.** `?q&status&department&priority&exception
&equipment&result` (exception adds `any-exception`/`no-exception`; equipment
  `assigned`/`unassigned`; result `recorded`/`not-recorded`). Invalid → safe
  fallback; defaults omitted; search replaces / selects push; Clear-all removes
  the queue params while preserving unrelated ones; filtering resets pagination.
  No localStorage.
- **Reuses the shared primitives.** DataTable (10/25/50 pagination, column
  visibility with **Work item + Work status pinned**, caption, internal scroll,
  source/filtered-empty states), the FilterBar family, and the status/display
  badges. The Specimen (accession) → `/specimens/:id` and Order → `/orders/:id`
  are the only per-row links; rows stay non-clickable.
- **Code-split; no Zod/RHF/Recharts.** `/work-queues` lazy-loads its own chunk,
  **reuses the shared TanStack `data` chunk** (its own chunk carries no TanStack),
  and no Zod/RHF/Recharts (verified against the built bundle). Enforced by ESLint
  (Zod-free UI/columns) and a source-scan test.

## Department work queue (Phase 5B)

A **read-only**, department-scoped queue at the dynamic `/work-queues/:departmentId`.
It **reuses** the Phase 5A `shared/` internals (row model, filters, ordering,
columns, table, filter bar) and adds only the department page, a one-line
department summary, and its own demo adapter — no Phase 5A logic is duplicated.

- **Route + collision safety.** The dynamic 2-segment `work-queues/:departmentId`
  route is registered **after** an explicit 3-segment `work-queues/items/:workItemId`
  guard (reserved for the future Phase 5C work-item detail, currently → not-found)
  so `items` is never captured as a department id. A test asserts
  `/work-queues/items/example` resolves to the not-found page, not a department.
- **Department fixed by the route.** No department filter select; the remaining
  filters (`q/status/priority/exception/equipment/result`) behave exactly as the
  unified queue. The unified queue's Department column is now a **Link** to the
  matching department queue (the entry point).
- **Scoped, not rewritten.** The model calls the shared `buildWorkQueueModel` and
  **filters** rows to the department (rows are never re-projected). An unknown
  department id returns a deliberate **not-found** feature state ("Department not
  found"); a broken **required** relationship (organization/facility) throws
  `DepartmentQueueModelError`, caught by a stack-free error boundary.
- **Department summary (stored, lifecycle).** `Active` = queued + assigned +
  in-progress; `Awaiting review` = awaiting-review; `Blocked` = blocked;
  `Completed` = completed — these four sum to the total. `with exception` is an
  **overlapping** subset (a stored `operationalException` is present). No
  staffing/capacity/SLA/overdue/turnaround/productivity metric is calculated.
- **Department context (counted facts only).** Facility, department code, count of
  represented tests, referenced equipment (name + stored workflow status badge),
  and unassigned-equipment count — no utilization or workload.
- **Same truthfulness + privacy envelope** as Phase 5A (no mutations/actions/result
  values/`assignedUserId`/patient PHI/network/storage). The table hides the
  Department column by default and captions with the department name.
- **Code-split; reuses shared chunks.** `/work-queues/:departmentId` lazy-loads its
  own small chunk (~2.6 kB gzip), reuses the shared TanStack `data` chunk (no
  duplicated `getCoreRowModel`), and carries no Zod/RHF/Recharts (verified against
  the built bundle).

## Work-item detail (Phase 5C)

A **read-only** work-item detail experience at the dynamic 3-segment
`/work-queues/items/:workItemId`. It shows the complete stored operational context
of ONE fictional work item while **withholding result values** and offering no
workflow mutations. It reuses the shared `data` chunk but has its **own** model
(no queue-table dependency).

```
src/features/work-queues/detail/
  model/
    types.ts               view-model + activity + lookup/error + source contract
    buildWorkItemDetailModel.ts  resolves relations; throws / not-found lookup
    activity.ts            deterministic stored-timestamp timeline (latest first)
    demoAdapter.ts         the ONLY detail file that reaches DEMO_DATASET
    index.ts
  components/
    WorkItemDetailsPage.tsx    header + URL-driven tabs; not-found + error boundary
    WorkItemOverview.tsx       Overview: work item / ordered test / assignment / routing
    WorkItemRelationships.tsx  Order → Specimen → Ordered test → Work item → Result
    WorkItemResultContext.tsx  result workflow status + timestamps (values withheld)
    WorkItemActivityTimeline.tsx  <ol> timeline; not-an-audit-log caveat
  workItemDetailModel.test.ts · workItemDetail.test.tsx
```

- **Route + collision safety.** The 3-segment `work-queues/items/:workItemId` route
  is registered **before** the 2-segment `work-queues/:departmentId`, so `items` is
  never captured as a department id. A test asserts `/work-queues/items/example`
  resolves to the **work-item** not-found state (not a department, not a 404). The
  **entry point** is the Work item column in **both** queue tables — the work-item
  id is now a descriptive `Link` to the detail route.
- **Scoped model; throw vs not-found.** `buildWorkItemDetailLookup` resolves the
  work item and its required relations (ordered test → test definition, specimen,
  order, patient, department, destination facility, collection site). An unknown id
  returns a deliberate **not-found** feature state ("Work item not found"); a broken
  **required** relationship throws `WorkItemDetailModelError`, caught by a stack-free
  error boundary. Assigned staff, equipment, and result are **optional** and may be
  absent (rendered "Unassigned" / "No result recorded" — never fabricated).
- **Assigned-staff projection.** Staff is a **stored operational relationship** —
  display name + role label only. It is worded "Assigned staff in the fictional
  dataset", never "Performed by" / "Responsible scientist", and carries no
  contact/biography/schedule/productivity/authorization claim.
- **Result values withheld.** The Result context tab intentionally demonstrates
  result **workflow status** + workflow timestamps while reserving the payload:
  "Result values and clinical interpretation are intentionally reserved for the
  dedicated Results module." No value/unit/reference range/interpretation/verifier
  identity/report preview, and no verify/release/amend controls.
- **Activity = derived, not an audit log.** `deriveWorkItemActivity` emits an event
  **only** when its stored timestamp exists (work item queued/started/completed;
  specimen collected/received/accessioned; result entered/verified/released). It
  invents no assignment/equipment/exception/retry/scanner/actor events, sorts newest
  first with a deterministic key tie-break via `toEpochMinutes` (no wall clock), and
  carries the caveat "Activity is derived from stored timestamps in the fictional
  demonstration dataset. It is not an audit log." A single work item yields ≤ 9
  milestones, so progressive disclosure is intentionally omitted.
- **Tabs + URL state.** Four tabs (Overview / Relationships / Result context /
  Activity) via `?tab=`; Overview is the default and is normalized OUT of the URL;
  an invalid tab falls back to Overview; unrelated query params are preserved; one
  tablist with the shared `Tabs`/`TabPanel` ARIA/keyboard semantics.
- **Same truthfulness + privacy envelope.** No mutations/actions/result values/
  patient PHI/`enteredById`-`verifiedById` staff ids/network/storage. Read-only.
- **Code-split; reuses the shared `data` chunk.** `/work-queues/items/:workItemId`
  lazy-loads its own chunk (~5.4 kB gzip), reuses the shared `data` chunk, and
  carries no Zod/RHF/Recharts and no duplicated TanStack (verified against the built
  bundle). Enforced by ESLint (Zod-free UI) and a source-scan test.

## Results Registry (Phase 6A)

A **read-only** Results Registry at `/results` — the **first** LabFlow surface
authorized to display the fictional `ResultValue` payloads deliberately withheld
from Orders, Specimens, and Work Queues. It is a structured-presentation
demonstration, **not** a diagnostic, clinically-validated, or result-processing
tool.

```
src/features/results/list/
  model/
    types.ts               view-model + filters + summary + source contract (Zod-free)
    buildResultsListModel.ts  resolves relations; review order; range withholding
    filters.ts             apply / parse+validate URL / serialize / summarize
    demoAdapter.ts         the ONLY results file that reaches DEMO_DATASET
    index.ts
  components/
    ResultsPage.tsx        builds the model, owns URL filter state
    ResultDemoNotice.tsx   visible non-alarmist demonstration-data notice
    ResultsSummary.tsx     restrained stored-status counts (not a dashboard)
    ResultsFilterBar.tsx   composes FilterBar/SearchField/SelectFilter/…
    ResultsTable.tsx       composes DataTable + both empty states
  columns/ resultColumns.tsx
  resultsListModel.test.ts · resultsList.test.tsx
```

- **Authorized result payloads, truthfully framed.** This route renders the stored
  fictional `ResultValue` union (numeric value + optional stored unit; bounded
  textual; qualitative label) via the shared `LaboratoryValue`. A visible
  (non-tooltip, non-footer) notice states the values are "not diagnostic results,
  medical advice, or clinically validated reference data".
- **Interpretation is copied, never derived.** The stored `ResultInterpretation`
  renders through `ResultInterpretationBadge` with a **non-color** glyph (L/H
  arrows, ⚠ for critical, ? indeterminate, — N/A). The model never infers an
  interpretation from a value or a reference range; a model test proves a numeric
  "normal" stays normal regardless of magnitude.
- **Reference range: display stored + neutral, else withhold.** A range is shown
  only when the result stores a `referenceRangeId` **and** that range is
  demographically neutral (`applicabilitySex: "any"`, no age bounds). A sex- or
  age-specific range would require unstored patient demographics to select, so it
  is withheld ("Reference range not displayed"). Ranges are never invented and
  their bounds are never used to derive interpretation or in/out-of-range.
- **Row projection (stored, not derived).** Each row resolves its result, ordered
  test → definition (code/name/department), work item (status), specimen
  (accession/type/status), order (number/**priority**), fictional patient (display
  name + demo id), department, destination facility, and **optional** stored
  entered-by/verified-by staff (display name + role only). A broken required
  relationship throws `ResultsListModelError`.
- **Privacy + staff restraint.** No DOB/sex/MRN/contact/insurance/diagnosis, and no
  staff contact/biography/schedule/productivity. Staff attribution is a stored
  operational relationship, never an authorization/performance claim.
- **Summary buckets.** Six lifecycle counts map 1:1 to canonical `ResultStatus`
  (pending/preliminary/awaiting-review/verified/released/amended) and **sum to the
  total**; `flagged` (stored interpretation ∈ abnormal-low/high, critical-low/high,
  indeterminate) and `critical` (critical-low/high ⊂ flagged) are **overlapping**
  interpretation subsets, documented in `filters.ts`. No positivity rate,
  abnormality trend, turnaround, verification-compliance, or clinical-risk metric.
- **Demonstration review order** (a visual presentation choice, **not** patient
  triage or clinical prioritization; every tier reads stored fields only): stored
  critical → other stored abnormal/indeterminate → workflow attention → priority
  (STAT→urgent→routine) → most recent applicable stored timestamp → stable id.
- **URL is the single source of truth.** `?q&status&interpretation&department&
priority&kind`. Invalid → safe fallback; defaults omitted; search replaces /
  selects push; Clear-all removes only Results params, preserving unrelated ones;
  filtering resets pagination; no localStorage. **Search matches identifiers +
  relationship context only** — the result payload (numeric/textual/qualitative
  value) is deliberately excluded from `searchText`.
- **Columns.** Result / Value / Interpretation / Workflow status are **pinned**
  (non-hideable); Specimen, Order (+priority), Reference context, Timing, and Work
  item are visible; Patient and Department start hidden (available via column
  visibility). The Specimen → `/specimens/:id`, Order → `/orders/:id`, and Work item
  → `/work-queues/items/:id` are the per-row links; rows stay non-clickable. The
  **result id is not yet a link** — its detail route does not exist (see below).
  Numeric values sort numerically, textual/qualitative lexically, cross-kind by an
  explicit `ValueKind` order (text is never coerced to a number).
- **Code-split; no Recharts/RHF/Zod.** `/results` lazy-loads its own chunk
  (~5.5 kB gzip), reuses the shared TanStack `data` chunk, and carries no Recharts,
  no RHF, and no Zod (verified against the built bundle). Enforced by ESLint
  (Zod-free UI/columns) and a source-scan test.
- **Route order (future).** SCREEN_INVENTORY plans two more Results routes after
  the workbench (below): `/results/critical` and `/results/reports/:orderId`. When
  any dynamic `/results/:param` route is added, the static children (`critical`,
  `reports`) MUST be registered **before** it. The Result id in the Registry now
  links to the workbench (`/results/items/:workItemId`).

## Result Entry Workbench (Phase 6B)

A **frontend-only**, work-item-centered result-entry demonstration at
`/results/items/:workItemId`. It shows how a buyer could structure result-entry UI
and steps through a local **draft → review → completion** flow that **creates,
edits, verifies, releases, amends, acknowledges, and persists NOTHING** — the
dataset is left byte-identical. It follows the Accessioning pattern: a pure model +
a pure validator + local React state, with **no React Hook Form and no Zod**.

```
src/features/results/workbench/
  model/
    types.ts               view model + existing-result baseline + source contract
    buildResultWorkbenchModel.ts  resolves relations + stored result + neutral range
    draft.ts               local draft type, field ids, bounds, explicit initializers
    validation.ts          pure validator (blank ≠ zero; NaN/Infinity rejected)
    demoAdapter.ts         the ONLY workbench file that reaches DEMO_DATASET
    index.ts
  components/
    ResultWorkbenchPage.tsx    header + notice + staged state machine + states
    ResultContextPanel.tsx     read-only context + stored-result baseline
    ResultDraftForm.tsx        value-kind radiogroup + per-kind value + interpretation
    ResultDraftReview.tsx      local review + critical fictional reminder
    ResultDraftCompletion.tsx  honest, non-persistent completion
  resultWorkbenchModel.test.ts · resultWorkbench.test.tsx
```

- **Work-item-centered + collision-safe.** The 3-segment `results/items/:workItemId`
  is registered **before** any future dynamic `/results/:param`; tests assert
  `/results/critical` and `/results/reports/:orderId` are NOT captured as a
  workbench (they resolve to the not-found page), and `/results` stays the Registry.
  An unknown work-item id shows a "Work item not found" state (never fabricated).
- **Existing-result vs no-result.** When a result is stored, a clearly-separated,
  read-only **"Stored fictional result"** baseline (value + interpretation + status
  - timestamps) is shown and the draft is **explicitly cloned** from it
    (`draftFromExistingResult`); editing the draft never mutates the stored object.
    With no result, a plain "No result is currently included…" note is shown and the
    draft starts empty (no fabricated id/status/timestamp; unit may seed from the test
    definition).
- **Local draft (discriminated by value kind).** A keyboard-accessible radio group
  chooses numeric / textual / qualitative; switching the kind clears the incompatible
  value. Numeric is a text input — **blank is never coerced to zero**, and
  NaN/±Infinity are rejected. Qualitative is a **bounded plain-text field** (no
  invented option set, since the domain stores free qualitative strings).
  **Interpretation is always chosen explicitly** from the canonical vocabulary — it
  is never derived from the value, a range, the text, the test, or a prior result.
- **Reference-range withholding** matches the Registry: a range is shown only when
  stored AND demographically neutral, otherwise an explicit reason is displayed.
- **Accessible validation + focus** (mirrors Accessioning): a pure
  `validateResultDraft` returns ordered `{field, message}`; a failed "Review" reveals
  a focusable `FormErrorSummary` and moves focus to the first invalid field; the
  completion heading is focused (announced) on completion. Errors are never
  color-only.
- **Review + completion (honest).** The review restates "Nothing will be saved or
  submitted"; a critical draft shows a restrained fictional-data reminder (no alarm,
  no acknowledgement, no notification). Completion states plainly that no result was
  created/changed, no status updated, and no network request or notification sent —
  no success toast, no created id. "Return to workbench" resets only local state.
- **No persistence — enforced behaviorally.** A test drives the full completion path
  and asserts `DEMO_DATASET` is byte-identical, results stay 56, work items stay 62,
  the stored result is deeply equal, no result is added and no status changes for a
  no-result work item, and — via reversible, instance-level spies — that none of
  `fetch`, `localStorage.setItem`, `sessionStorage.setItem`, the `Notification`
  constructor, `Notification.requestPermission`, or `navigator.sendBeacon` is invoked
  (the last three installed as test-local stubs since jsdom omits them).
- **Entry points.** The Registry's Result id links here ("Open result workbench
  for…"); the Work-item Detail Result Context tab adds a **navigation-only** link
  ("Open result workbench" / "Open result-entry demonstration") — that tab exposes no
  mutation action and still withholds result values.
- **Code-split; no RHF/Zod/Recharts.** `/results/items/:workItemId` lazy-loads its
  own chunk (~6.2 kB gzip), reuses the shared `data` + `forms` chunks, and carries no
  React Hook Form, no Zod, and no Recharts (verified against the built bundle).
  Enforced by ESLint (Zod-free UI) and a source-scan test.

## Critical Results workspace (Phase 6C)

A specialized **read-only** master-detail workspace at the static `/results/critical`
for the fictional results whose **stored** interpretation is `critical-low` or
`critical-high`, plus a **presentation-only** acknowledgment demonstration. It
monitors, notifies, acknowledges, records, and persists **nothing** — the dataset is
left byte-identical.

```
src/features/results/critical/
  model/
    types.ts               view model + acknowledgment-not-represented flag + source
    buildCriticalResultsModel.ts  membership by stored interpretation only
    filters.ts             interpretation/department/status + URL selection (no search)
    acknowledgment.ts      local demo draft (note + confirm) + pure validator
    demoAdapter.ts         the ONLY critical file that reaches DEMO_DATASET
    index.ts
  components/
    CriticalResultsPage.tsx    header + notice + filters + master-detail + states
    CriticalResultsQueue.tsx   selectable critical-result list (URL selection)
    CriticalResultsFilters.tsx interpretation / department / status
    CriticalResultPanel.tsx    detail (A–E) + staged acknowledgment demo
    CriticalAcknowledgment{Form,Review,Completion}.tsx
```

- **Membership by stored interpretation ONLY.** A result is included iff its stored
  `interpretation` is `critical-low`/`critical-high` — never derived from the value,
  reference range, test, status, or priority. A test proves a non-critical record with
  an extreme numeric value (250) is excluded, and that removing all reference ranges
  does not change membership. There are exactly two such records in the dataset.
- **Route order.** `/results/critical` is a **static** Results child registered
  **before** the dynamic `results/items/:workItemId` (and any future `/results/:param`)
  so `critical` is never captured dynamically. Tests assert `/results/critical` is the
  workspace, `/results/items/:workItemId` stays the workbench, `/results` stays the
  Registry, and `/results/reports/:orderId` (Phase 6D) is not captured.
- **Acknowledgment is "not represented", not "unacknowledged".** The dataset stores no
  acknowledgment/notification/contact/communication field, so `acknowledgmentRepresented`
  is `false` and the UI states "Acknowledgment status is not represented in the fictional
  demonstration dataset." It never shows "Unacknowledged", "Pending acknowledgment",
  "Escalated", or a timer — absence of data is not proof of a negative clinical event.
- **URL selection + restrained filters.** Master-detail selection is `?result=` (valid
  → restores; invalid → clears to a prompt; resolved against the full model so it
  survives filter changes). Filters are `interpretation` / `department` / `status`;
  **search is intentionally omitted** (a two-record dataset gains nothing, and every
  identifier is already visible). Clear-all preserves the selection and unrelated params.
- **Detail = stored facts only.** Result value (via `LaboratoryValue`) + stored
  interpretation badge (non-color glyph) + status + timestamps; test + neutral stored
  reference range (else the withheld explanation) with an explicit "this critical flag
  is stored, not calculated" note; related work-item/specimen/order links + fictional
  patient + department/facility + equipment; attribution = fictional entered-by/
  verified-by names + roles only (no "responsible clinician", no contacts).
- **Presentation-only acknowledgment demo.** A local draft → review → completion flow
  (Accessioning-style: a pure validator + `useState`, no RHF/Zod). The opening action is
  "Review acknowledgment demonstration"; it collects only an optional bounded note + a
  required presentation-scope confirmation — never a recipient, contact method,
  read-back, response, escalation reason, or signature. Completion states plainly that
  no acknowledgment was recorded, no status changed, no audit event created, and no
  notification sent. No Acknowledge/Notify/Escalate/Resolve controls exist.
- **No side effects — enforced behaviorally.** A test drives the full acknowledgment
  demonstration and asserts `DEMO_DATASET` byte-identical, results 56, work items 62,
  the selected record deeply equal (value/interpretation/status unchanged, still in the
  queue), and that `fetch`, `localStorage.setItem`, `sessionStorage.setItem`, the
  `Notification` constructor, `Notification.requestPermission`, and `navigator.sendBeacon`
  are never invoked (reversible spies, per the Phase 6B.1 strategy).
- **Entry points.** The Registry PageHeader has a "View critical results" nav action;
  the Workbench adds a "View critical workspace" nav link only when the stored result
  interpretation is critical. Neither adds a row-level acknowledgment action.
- **Code-split; no RHF/Zod/Recharts.** `/results/critical` lazy-loads its own chunk
  (~6.5 kB gzip), reuses the shared `data` + `forms` chunks, and carries no React Hook
  Form, no Zod, and no Recharts (verified against the built bundle).

## Order Result Report Preview (Phase 6D)

An **order-centered**, read-only, print-optimized preview at `/results/reports/:orderId`
that arranges stored fictional results in a report layout. It generates, signs,
authorizes, delivers, persists, and validates **nothing** — printing uses the browser's
own dialog only after a button press.

```
src/features/results/report/
  model/
    types.ts               view model + stored-vs-derived source kind + source
    buildReportPreviewModel.ts  order → specimen-grouped rows; stored Report or derived
    referenceContext.ts    the shared reference-range withholding rule
    demoAdapter.ts         the ONLY report file that reaches DEMO_DATASET
    index.ts
  components/
    ReportPreviewPage.tsx  page h1 + toolbar + document; not-found + error boundary
    ReportPreviewToolbar.tsx  Back / View order / Print preview (browser dialog only)
    ReportDocument.tsx     the printable `.report-print-root` (header→sections→footer)
    ReportHeader.tsx · ReportPatientOrder.tsx · ReportSpecimenSection.tsx
    ReportResultTable.tsx · ReportFooter.tsx
```

- **Stored Report vs derived preview (truthful).** The dataset has 10 stored `Report`s
  (9 released, 1 amended) across 10 of the 28 orders. The model resolves one of three
  honest states: `stored-report` (a `Report` exists → its stored id/status/timestamps
  are shown, labelled "Stored fictional report metadata"); `derived-preview` (the order
  has results but no `Report` → a visual preview is assembled, labelled "Presentation
  preview assembled from fictional result records" with an explicit "no Report record
  exists / none was generated" note); `empty` (no results → "No result records are
  available for this fictional order."). A missing `Report` **never** fabricates an
  id/status/timestamp; the preview is never called generated/finalized/official/signed/
  released.
- **Route order + collision safety.** `/results/reports/:orderId` is registered after
  the static `results/critical` and the 3-segment `results/items/:workItemId`, and
  before any future `/results/:param`. Tests assert the preview renders, critical/
  workbench/registry stay distinct, and an unknown order id shows a feature-level
  "Report preview not found" (no fabricated order/report).
- **Order-centered model + grouping.** Results are the order's (via ordered test →
  order), grouped by their **stored specimen** relationship (a missing required specimen/
  order/patient/facility throws `ReportPreviewModelError`). Deterministic order:
  specimens by accession, rows by test code then id — no wall clock. Value,
  interpretation, and status are copied from storage; the reference range uses the same
  neutral-only withholding rule (`referenceContext.ts`).
- **Privacy projection.** A fictional patient display name + demo id only — never DOB,
  sex, MRN, address, phone/email, insurance, diagnosis, history, or the order's
  `clinicalNote`. Client name, referring-provider name + credentials, and the stored
  presentation-safe facility address are shown; no contacts.
- **Header/watermark + footer.** The header shows the Northstar org/facility + stored
  address, "Laboratory Result Preview", a permanent **DEMONSTRATION — NOT FOR CLINICAL
  USE** watermark, the order number, and stored report id/status/released when present —
  and invents no accreditation/CLIA/license numbers, medical-director signature,
  certification seals, QR/barcodes, or verification codes. The footer carries the
  fictional-data + not-for-clinical-use disclaimers and "interpretation labels are
  stored, not calculated" — with no signature line or authorized-by/delivery claim.
- **Unreleased/amended.** Unreleased (pending/preliminary/awaiting-review) results show
  their exact stored status and a section notice ("This preview includes fictional
  records that are not stored as released."); they are never hidden or implied finalized.
  Amended reports use only stored status/version — no invented amendment history.
- **Print behavior + CSS.** The toolbar's "Print preview" calls `window.print()` only on
  direct activation (disabled when there is nothing to print) — no auto-print, no PDF
  library, no download, no file creation. Scoped `@media print` rules in `app.css` hide
  the whole app shell + page header + toolbar and print only `.report-print-root`
  (the classic hide-all-then-reveal technique — no shell component is touched), keep the
  specimen heading with its table, repeat table headers across pages, and avoid splitting
  a row. Meaning never relies on background color (badges carry text + a glyph), so
  monochrome print stays readable.
- **No side effects — enforced behaviorally.** A test drives navigation + a print click
  and asserts `window.print` is called exactly once (never on render), the dataset is
  byte-identical, results stay 56, reports stay 10, and `fetch`/`localStorage.setItem`/
  `sessionStorage.setItem`/the `Notification` constructor/`Notification.requestPermission`/
  `navigator.sendBeacon` are never invoked (reversible spies).
- **Entry points.** A restrained "Report preview" link in the Registry Order cell, and a
  "View report preview" nav link in the Workbench, Critical detail, all → this route.
  Wording stays "Report preview" (not "final report") since a stored Report may not exist.
- **Code-split; no PDF/print/RHF/Zod/Recharts.** `/results/reports/:orderId` lazy-loads
  its own chunk (~5.2 kB gzip), reuses the shared `data` chunk, and carries no PDF or
  print library, no React Hook Form, no Zod, and no Recharts (verified against the bundle).

## Quality Control Overview (Phase 7A)

A **read-only** QC operations overview at `/quality-control` that presents stored fictional
QC runs with their control-lot and equipment context. It calculates **no** control limits,
means, or SDs, evaluates **no** Westgard/QC rules, and offers **no** approve/reject/rerun/
acknowledge/calibrate/lockout action — every status and warning is authored, stored data
shown verbatim.

```
src/features/quality-control/overview/
  model/
    types.ts                view model, filters, summary, QualityControlOverviewModelError
    buildQualityControlOverviewModel.ts  runs → equipment/department/lot (required) + test (optional)
    filters.ts              AND filters, URL parse/validate/serialize, stored-status summary
    demoAdapter.ts          the ONLY QC file that reaches DEMO_DATASET
    index.ts
  components/
    QualityControlOverviewPage.tsx  page h1 + notice + summary + filters + grid + lots + table
    QualityControlSummary.tsx       one-line stored-status counts (+ attention overlap, lots)
    QualityControlFilters.tsx       Department · QC status · Test · Equipment · Control lot
    QualityControlStatusChart.tsx   stored-status distribution donut (reuses shared chart infra)
    QualityControlAttention.tsx     runs whose STORED status ∈ {warning, failed, under-review}
    QualityControlLots.tsx          control lots represented — stored status + expiry date
    RecentQualityControlRuns.tsx    semantic table; no row links (Run Detail not built)
```

- **Status copied, never calculated.** Each run's `status` (and `warningText`) is read
  straight from storage and rendered via `QUALITY_CONTROL_STATUS_METADATA`. Attention
  membership is exactly the stored set `{warning, failed, under-review}` (`QC_ATTENTION_
STATUSES`) — a test proves an extreme injected `observedValue` (999999) changes neither
  status nor attention, and the row synthesizes no `mean`/`controlLimit`/`standardDeviation`
  field. The domain itself stores QC status/warnings ("no Westgard rules and no clinical QC
  calculations in V1"), so the UI has nothing to compute.
- **Distribution, not a fabricated trend.** The dataset has one measured point per test/lot
  series and a `targetDisplay` _string_ (not numeric limits), so a Levey-Jennings/trend plot
  is **not** supported by stored data. Per the scope rule ("do not fabricate — replace with a
  useful stored-data distribution"), the chart is a stored-QC-status **distribution donut**
  built on the shared `components/charts` infra (`ChartPanel`/`AccessibleChartSummary`/
  `ChartLegend`/`ChartTooltip`/`CHART_VAR`, Recharts `PieChart`, `isAnimationActive={false}`),
  with an honest note that it does not calculate limits, evaluate rules, or plot a trend, and
  a full table fallback. Adding this pulled Recharts into a **shared `charts-` chunk** that
  the dashboard and QC now both reference (the dashboard chunk shrank accordingly).
- **Required vs optional relationships.** Every run resolves to its equipment, department,
  and control lot (**required** — a broken link throws `QualityControlOverviewModelError`)
  and its test definition (**optional** — absence projects `null`, never a fabricated code).
  Newest-first ordering uses `toEpochMinutes(completedAt ?? startedAt ?? scheduledAt)` with a
  stable run-id tie-break — no wall clock.
- **Filters + URL state.** Department · QC status · Test · Equipment · Control lot, AND
  semantics, options built from present values only. State round-trips through the URL
  (`department`/`status`/`test`/`equipment`/`lot`); invalid params fall back to `all`; Clear
  preserves unrelated params; a filtered-empty state is distinct from the source-empty state.
- **Control-lot context — stored, not derived.** The lots section shows each lot's stored
  status (e.g. "In stock", "Expiring soon" — a stored `InventoryStatus`, not a computed
  judgement) and its **expiry date** — never a wall-clock "days remaining", "expires in", or
  activation-readiness derivation.
- **Privacy projection.** QC runs, control lots, equipment, departments, and tests only —
  **no** patient, order, specimen, or result data. Tests assert the rendered DOM and the
  serialized model contain no `PT-/ORD-/SPC-/ACC-/RES-DEMO-` id, no DOB/sex/MRN/diagnosis,
  no `Westgard`, and no `pass rate`/`compliance score`/`quality score`.
- **No side effects.** A test renders the page with `fetch` and `localStorage.setItem`
  spied (reversible) and asserts neither is called, the dataset is byte-identical, and no
  approve/reject/rerun/acknowledge/disable/authorize/calibrate control exists.
- **Code-split; no RHF/Zod.** `/quality-control` lazy-loads its own chunk (~5.4 kB gzip),
  reuses the shared `data` and `charts-` chunks, and carries no React Hook Form or Zod
  (the model layer is React-free and Zod-free, entity types imported type-only).

## Quality Control Runs Registry (Phase 7B)

A **read-only** registry at `/quality-control/runs` that lists **all** stored fictional QC
runs with their stored workflow context. Like the overview it calculates **no** control
limits/means/SDs, evaluates **no** Westgard/QC rules, and offers **no** QC/equipment/lot
action — every status, measurement, target, and warning is authored, stored data.

```
src/features/quality-control/
  shared/                     canonical QC status helpers (overview + runs share one source)
    qcStatus.ts               QC_ATTENTION_STATUSES, isAttentionStatus, QC_STATUS_SORT_ORDER, qcStatusRank
    index.ts
  runs/
    model/
      types.ts                QcRunListRow, QcRunsFilters, QcRunsSummary, QualityControlRunsModelError
      buildQualityControlRunsModel.ts  runs → equipment/department/lot (required) + test/reviewer (optional)
      filters.ts              AND filters (incl. attention), URL parse/validate/serialize, stored-status summary
      demoAdapter.ts          the ONLY runs file that reaches DEMO_DATASET
      index.ts
    columns/
      qualityControlRunColumns.tsx  10 columns; numeric observed-value + lifecycle status sorts
    components/
      QualityControlRunsPage.tsx    page h1 + notice + summary + filter bar + table; error boundary
      QualityControlRunsSummary.tsx one-line stored-status counts (+ attention overlap)
      QualityControlRunsFilterBar.tsx  Search · QC status · Attention · Department · Test · Equipment · Control lot
      QualityControlRunsTable.tsx   composes the shared DataTable + both empty states
```

- **Shared status source, not duplicated.** `QC_ATTENTION_STATUSES` and the canonical
  lifecycle order live once in `quality-control/shared/qcStatus.ts`; the overview re-exports
  the attention set from there and the registry imports it directly, so the stored
  `{warning, failed, under-review}` rule has a single definition. Attention membership is
  copied from stored status only — a test proves an extreme injected `observedValue`
  (999999) changes neither status nor attention.
- **Stored-only projection.** `observedValue` and `targetDisplay` are copied verbatim; the
  target is a display string and is **never** parsed into numeric bounds (no `targetLow`/
  `mean`/`controlLimit`/`standardDeviation` fields are synthesized). Lot/equipment statuses
  and the lot **expiry date** are stored values, never compared to the wall clock.
- **Required vs optional relationships.** Each run resolves its equipment, department,
  control lot, facility, and organization (**required** — a broken link throws
  `QualityControlRunsModelError`), its test definition (**optional** — absent → `null`,
  rendered "Test not specified", never a fabricated code), and its reviewer (**optional
  staff** — projected as name + role **only** when a stored `reviewedById` resolves, never
  inferred from `reviewedAt`). No patient/order/specimen/result/work-item data is projected.
- **Accessible DataTable.** Reuses the shared TanStack `DataTable`: 10 columns (QC run,
  Test, Observed value, Target context, Status, Control lot, Equipment, Department, Warning/
  review, Timing). QC run + Status are pinned (non-hideable); Department + Timing start
  hidden and are available through column visibility. Observed values sort **numerically**
  (missing pushed last); Status sorts by the canonical lifecycle order; timing sorts by the
  stored timestamp parsed to epoch (never the formatted string); every sort has a stable
  run-id tie-break. Default order is newest-first. Rows are **not** clickable and the run id
  is **not** a link (the detail route `/quality-control/runs/:qcRunId` is not built yet).
  No action column, checkboxes, row menus, or batch selection. With only 8 runs, pagination
  naturally collapses to one page (no manufactured paging).
- **Filters + URL state.** Search (ids + relationship context + stored presentation-safe
  warning text only — never result/patient/order/specimen data), QC status, Attention
  (needs-attention / no-attention), Department, Test, Equipment, Control lot — AND semantics,
  URL is the source of truth (`q`/`status`/`department`/`test`/`equipment`/`lot`/
  `attention`), invalid params fall back, defaults omitted, Clear preserves unrelated params,
  and a filter change resets the table to page one.
- **Route order + entry points.** The static `/quality-control/runs` is registered before
  any future dynamic `/quality-control/:param` and the future run-detail
  `/quality-control/runs/:qcRunId`. The overview header gains a navigation-only "View QC
  runs" action; the registry header carries a "Back to Quality Control" link. The overview's
  chart/summary/filters/attention/recent-runs/control-lot sections are unchanged.
- **Code-split; no Recharts/RHF/Zod.** `/quality-control/runs` lazy-loads its own chunk
  (~5.5 kB gzip), reuses the shared `data` (TanStack) chunk, and carries no Recharts, no
  React Hook Form, and no Zod (the model layer is React-free and Zod-free, entity types
  imported type-only). The QC Overview's `charts-` chunk is untouched.

## Quality Control Run Detail (Phase 7C)

A **read-only** detail of ONE stored fictional QC run at the dynamic
`/quality-control/runs/:qcRunId`. It explains a run and its relationships without
calculating control rules, deriving acceptance, or offering any QC action. (The
SCREEN_INVENTORY's aspirational "values vs. limits / Levey-Jennings" is deliberately
narrowed by this phase — the same route, but stored data shown independently, no chart.)

```
src/features/quality-control/detail/
  model/
    types.ts                QcRunDetailModel + section types, lookup union, QualityControlRunDetailModelError
    activity.ts             deriveQualityControlRunActivity (Scheduled/Started/Completed/Reviewed)
    buildQualityControlRunDetailModel.ts  buildQualityControlRunDetailLookup(source, runId)
    demoAdapter.ts          the ONLY detail file that reaches DEMO_DATASET
    index.ts
  components/
    QualityControlRunDetailsPage.tsx  header + notice + sections + NotFound + error boundary
    QualityControlRunOverview.tsx     A: QC measurement + D: review context
    QualityControlRunRelationships.tsx  B: test + control lot · C: equipment + routing
    QualityControlRunActivity.tsx     stored-timestamp activity (ordered list, not an audit log)
```

- **Lookup, not fabrication.** `buildQualityControlRunDetailLookup` returns a discriminated
  `{ kind: "found" | "not-found" }` union — an unknown id renders a feature-level "QC run not
  found" (never a fabricated run); a broken required relationship (equipment / control lot /
  department / facility / organization) throws `QualityControlRunDetailModelError`, caught by
  a stack-free error boundary. The optional test definition and optional reviewer stay optional.
- **Stored measurement, independent of status.** Section A shows `observedValue` (or "Not
  recorded"), `targetDisplay` verbatim (never parsed into bounds), the stored status badge,
  and any stored warning — with the explicit note "The observed value, target context, and
  status are stored independently. This template does not calculate the status." A test proves
  an extreme `observedValue` (999999), an impossible target, an offline equipment status, and
  an expired lot **all** leave the stored QC status unchanged.
- **Stored review context (section D).** Present **only** when a stored `reviewedById` exists:
  a fictional reviewer display name + role + `reviewedAt`, labelled "Stored fictional review
  context." When absent → "Review context is not represented for this fictional QC run." The
  reviewer is never called an approver/authorizer/signer/resolver and is never inferred from
  `reviewedAt`; there is no review action.
- **Relationships (sections B/C).** Test (code/name/unit or "Test not specified"); control lot
  (number/name/id, stored status, stored **expiry date**, manufacturer — no computed
  expiration state/suitability/days-remaining); equipment (name/id, stored status, fictional
  model/manufacturer/serial — no inferred connectivity/readiness/utilization); department,
  facility, organization. No patient/order/specimen/result/work-item data.
- **Stored-timestamp activity.** `deriveQualityControlRunActivity` emits an event **only** when
  its stored timestamp exists — Scheduled (`scheduledAt`), Started (`startedAt`), Completed
  (`completedAt`), Reviewed (`reviewedAt` **and** `reviewedById`, with reviewer attribution).
  At most four events → newest-first, stable key tie-break, no wall clock, no inferred missing
  events, no event for warning text without a timestamp. Rendered as a semantic `<ol>` with a
  visible caveat: "Activity is derived from stored timestamps in the fictional dataset. It is
  not an audit log." (Not immutable history, chain of custody, compliance record, or real-time.)
- **Entry points + route order.** Registered AFTER the static `/quality-control/runs` (and the
  exact `/quality-control`) so neither is captured dynamically. The Registry's QC-run id is now
  a descriptive `Link` to the detail (rows stay non-clickable); the Overview's attention-panel
  and recent-runs run ids link to the detail (cards/rows stay non-clickable). The detail header
  carries navigation-only "Back to QC runs" + "Quality Control overview" links.
- **Code-split; no TanStack/Recharts/RHF/Zod.** `/quality-control/runs/:qcRunId` lazy-loads its
  own chunk (~5 kB gzip), carries no data-table/chart/form library, and the model layer is
  React-free and Zod-free (entity types imported type-only). Entry links add negligible size.

## Equipment Registry (Phase 8A)

A **read-only** registry at `/equipment` that lists the stored fictional laboratory equipment
with its placement, stored status, and **stored** maintenance / QC / work relationships. It
**connects to no instrument, monitors nothing, changes no state, and calculates no readiness/
uptime/utilization** — the notice says as much.

```
src/features/equipment/list/
  model/
    types.ts                EquipmentListRow, EquipmentFilters, EquipmentSummary, EquipmentListModelError,
                            EQUIPMENT_ATTENTION_STATUSES, ACTIVE_WORK_ITEM_STATUSES
    buildEquipmentListModel.ts  equipment → department/facility (required) + maintenance/QC/work (stored counts)
    filters.ts              AND filters (incl. maintenance/QC context), URL parse/validate/serialize, stored summary
    demoAdapter.ts          the ONLY equipment file that reaches DEMO_DATASET
    index.ts
  columns/
    equipmentColumns.tsx    9 columns; numeric count sorts + canonical status sort
  components/
    EquipmentPage.tsx       page h1 + notice + summary + filter bar + table; error boundary
    EquipmentSummary.tsx    one-line stored-status counts (+ attention/maintenance/QC overlaps)
    EquipmentFilterBar.tsx  Search · Status · Department · Facility · Manufacturer · Maintenance · QC
    EquipmentTable.tsx      composes the shared DataTable + both empty states
```

- **Status copied, never derived.** Each row's `EquipmentStatus` comes straight from storage via
  `EQUIPMENT_STATUS_METADATA` — never inferred from maintenance dates, QC runs, work counts, the
  wall clock, install date, or missing data. `EQUIPMENT_ATTENTION_STATUSES` (`offline`/`warning`/
  `maintenance`) mirrors the Operations Dashboard's canonical equipment-attention set; a model
  test asserts the two flag the exact same instruments (drift guard). Online equipment is never
  called "available"/"ready"/"safe".
- **Stored-only maintenance context.** The maintenance column shows the stored record **count** and
  the latest record (by stored date) — its type + **stored** status (a stored `overdue` status is
  shown verbatim) + stored date. There is **no** overdue/due-soon/days-until/next-service
  calculation and **no** comparison to the current time. A test proves an ancient service date
  leaves the equipment status unchanged and synthesizes no `overdue`/`dueSoon`/`daysUntilService`
  field. (The frozen dataset stores no install/commission date, so a stored `lastMaintenanceAt`
  drives the optional "Last serviced" column instead — "Not recorded" when absent.)
- **Relationship-derived counts.** QC-run count and QC-represented flag come from stored QC-run
  relationships; work-item count + active count come from stored work items (active =
  `ACTIVE_WORK_ITEM_STATUSES` = the non-terminal, non-`blocked` canonical statuses). These are
  counts, **not** workload/utilization/capacity figures. Required department/facility/organization
  links throw `EquipmentListModelError`; maintenance/QC/work relationships may be empty. No
  patient/order/specimen/result-value data is projected.
- **Accessible DataTable.** Reuses the shared TanStack `DataTable`: 9 columns (Equipment, Model,
  Status, Department, Facility, Maintenance context, QC context, Work context, Last serviced).
  Equipment + Status are pinned (non-hideable); Facility + Last serviced start hidden. Counts sort
  numerically; Status sorts by the canonical `EQUIPMENT_STATUS_VALUES` order; dates sort by stored
  epoch (never the formatted string); every sort has a stable equipment-id tie-break. **Default
  order** = attention-first, then canonical status order, then name, then id — a **display
  ordering, not a readiness prioritization** (documented). Rows are non-clickable and the id is
  **not** a link (the `/equipment/:equipmentId` detail is not built). No action column, checkboxes,
  row menus, or connect/restart/calibrate/service controls.
- **Filters + URL state.** Search (id/name/manufacturer/model/serial/department/facility — never
  patient/result data), Status, Department, Facility, Manufacturer, Maintenance (has-records/
  no-records), QC (represented/not-represented) — AND semantics; URL is the source of truth
  (`q`/`status`/`department`/`facility`/`manufacturer`/`maintenance`/`qc`); invalid params fall
  back; defaults omitted; Clear preserves unrelated params; a filter change resets to page one.
  **Serial-number note:** the demo serials are simple alphanumerics; a real deployment should
  URL-encode serial-number search values (they may contain `/`, spaces, or reserved characters)
  and treat them as opaque identifiers, never as a patient/result key.
- **Route + shell.** `/equipment` replaces the metadata placeholder as a lazy `FEATURE_ROUTES`
  entry (rendered via the NAV_ITEMS map). The future Equipment Detail (`/equipment/:equipmentId`,
  with a maintenance tab) is not built; when added it becomes a dynamic route after the static
  `/equipment`. The shell breadcrumb-placeholder test moved from `/equipment` to `/inventory`.
- **Code-split; no Recharts/RHF/Zod/telemetry.** `/equipment` lazy-loads its own chunk (~5 kB
  gzip), reuses the shared `data` (TanStack) chunk, and carries no Recharts, React Hook Form, Zod,
  or any instrument/telemetry library (the model layer is React-free and Zod-free, entity types
  imported type-only).

## Equipment Detail (Phase 8B)

A **read-only** detail of ONE stored fictional equipment item at the dynamic
`/equipment/:equipmentId`, with two URL-driven tabs (**Overview**, **Maintenance**). It connects
to no instrument, monitors no telemetry, calculates no readiness/uptime/utilization, and performs
no maintenance action.

```
src/features/equipment/
  shared/                     canonical status helpers (registry + detail share one source)
    equipmentStatus.ts        EQUIPMENT_ATTENTION_STATUSES, ACTIVE_WORK_ITEM_STATUSES, QC_ATTENTION_STATUSES, order + helpers
    index.ts
  detail/
    model/
      types.ts                EquipmentDetailModel + section types, lookup union, EquipmentDetailModelError, EQUIPMENT_DETAIL_TABS
      buildEquipmentDetailModel.ts  buildEquipmentDetailLookup(source, id) → equipment + placement (req) + maintenance/QC/work (stored)
      maintenanceActivity.ts  deriveMaintenanceActivity (Scheduled/Completed from stored dates)
      demoAdapter.ts          the ONLY detail file that reaches DEMO_DATASET
      index.ts
    components/
      EquipmentDetailsPage.tsx  header + notice + URL tabs + NotFound + error boundary
      EquipmentOverview.tsx     identity · placement · maintenance context · QC context · work context
      EquipmentMaintenance.tsx  stored maintenance record list + MaintenanceTimeline
      MaintenanceTimeline.tsx   derived stored-date activity (not an audit log)
```

- **Shared status source.** `EQUIPMENT_ATTENTION_STATUSES` / `ACTIVE_WORK_ITEM_STATUSES` /
  `QC_ATTENTION_STATUSES` were extracted to `equipment/shared/`; the registry re-exports the first
  two from there, and the detail imports all three — one canonical source per feature (the QC
  attention set is duplicated from Quality Control rather than imported, to keep the features
  decoupled). Membership is by stored status only.
- **Lookup, not fabrication.** `buildEquipmentDetailLookup` returns a `found`/`not-found` union — an
  unknown id renders "Equipment not found" (never a fabricated item); a broken required relationship
  (department / facility / organization) throws `EquipmentDetailModelError`, caught by a stack-free
  error boundary. Maintenance/QC/work collections may be empty.
- **Overview tab.** Identity (id/name/manufacturer/model/serial/stored status), placement (org/
  facility/department), maintenance context (record count + **stored** `lastMaintenanceAt`/
  `nextMaintenanceAt` shown verbatim — never a due/overdue conclusion — + a "View maintenance" tab
  switch), QC context (stored run count + stored-status distribution + attention count + latest
  stored run timestamp), work context (stored count + stored-status distribution + active count).
  **No** uptime/downtime/utilization/readiness/availability/connection-health/compliance/failure
  figure. `lastCommunicationAt` is intentionally **not** surfaced (no live-status indicator).
- **Maintenance tab.** Every stored `MaintenanceRecord` for the equipment (newest first, stable id
  tie-break): type, **stored** status (labelled "Stored status"; a stored `overdue` shown verbatim),
  scheduled/completed/next-due dates, notes, and the performer (name + role) **only** from a stored
  `performedById`/`performedByDisplay`. Plus a `MaintenanceTimeline`: events derived **only** from
  stored dates — **Scheduled** (`scheduledAt`) and **Completed** (`completedAt`); the schema stores
  no start timestamp so **no "Started" event is invented** (documented). Latest first, no wall clock,
  no `overdue` event derived from dates, with a visible "not an audit log or live service record"
  caveat. No schedule/start/complete/cancel/reschedule/assign/calibrate/upload/edit action.
- **Date/status independence.** Equipment status and each maintenance status are copied
  independently — a test proves an ancient scheduled date derives no overdue state, a maintenance
  `overdue` status leaves the equipment status unchanged, and `lastMaintenanceAt`/`nextMaintenanceAt`
  are the stored equipment fields (never recomputed from records or compared to the clock).
- **Tabs + URL.** `?tab=overview` (default, omitted) / `?tab=maintenance`; invalid → Overview;
  unrelated params preserved; back/forward restores; one tablist, ARIA/keyboard via the shared `Tabs`.
- **Entry points + route order.** Registered AFTER the static `/equipment` (a FEATURE_ROUTES entry)
  so the list is never captured. The Registry's equipment name is now a descriptive `Link` to the
  detail (rows stay non-clickable). Two **optional** navigation-only links were added where equipment
  already appears — the QC Run Detail equipment and the Work-item Detail assigned equipment now link
  to `/equipment/:equipmentId` (route strings only; no cross-feature imports, no model/truthfulness
  changes). The detail header carries a "Back to Equipment" link.
- **Code-split; no TanStack/Recharts/RHF/Zod/telemetry.** `/equipment/:equipmentId` lazy-loads its
  own chunk (~5 kB gzip), carries no data-table/chart/form/telemetry library, and the model layer is
  React-free and Zod-free (entity types imported type-only). The two entry links add negligible size.

## Inventory Registry (Phase 9A)

A **read-only** registry at `/inventory` that lists the stored fictional inventory items with
their placement, stored status, stored quantity, and **stored** reagent-lot context. It
**calculates no replenishment, low-stock, reorder need, days of supply, expiry state, lot
suitability, consumption, or inventory value** — the notice says as much. (The SCREEN_INVENTORY's
aspirational "stock health / KPI" Overview is deliberately narrowed by this phase to a read-only
registry — the same route, no derived metrics; the established 7A/8A pattern.)

```
src/features/inventory/list/
  model/
    types.ts                InventoryListRow, InventoryFilters, InventorySummary, InventoryListModelError,
                            INVENTORY_ATTENTION_STATUSES
    buildInventoryListModel.ts  items → facility (required) + department (optional) + reagent lots (stored)
    filters.ts              AND filters (incl. category/supplier/lots context), URL parse/validate/serialize, stored summary
    demoAdapter.ts          the ONLY inventory file that reaches DEMO_DATASET
    index.ts
  columns/
    inventoryColumns.tsx    9 columns; numeric quantity/lot sorts + canonical status sort
  components/
    InventoryPage.tsx       page h1 + notice + summary + filter bar + table; error boundary
    InventorySummary.tsx    one-line stored-status counts (+ attention/lots overlaps)
    InventoryFilterBar.tsx  Search · Status · Category · Department · Facility · Manufacturer · Reagent lots
    InventoryTable.tsx      composes the shared DataTable + both empty states
```

- **Status copied, never derived.** Each row's `InventoryStatus` (in-stock / low-stock / expiring /
  expired / out-of-stock / quarantined) comes straight from storage via `INVENTORY_STATUS_METADATA`
  — never inferred from quantity, reorder level, lot expiry, lot status, the wall clock, or the
  number of lots. `INVENTORY_ATTENTION_STATUSES` is every non-`in-stock` status. A test proves that
  an item with quantity 0 far below a huge reorder level (and an ancient lot expiry) keeps its stored
  `in-stock` status and synthesizes no `belowReorder`/`lowStock`/`reorderAmount`/`daysOfSupply` field.
- **Quantity + expiration safety.** Quantity and reorder level are shown **independently** (never
  subtracted, thresholded, or turned into a reorder amount). The nearest expiration is the **stored**
  earliest lot `expiresAt` date, shown as a date — never an expired/expiring urgency conclusion and
  never compared to `Date.now`/`DEMO_TODAY`. A stored status such as `low-stock`/`expired`/
  `quarantined` displays verbatim (the shared badge also surfaces the canonical status _description_
  — e.g. "Below reorder point." — which is stored status metadata, not a per-item computation).
- **Relationship-derived context.** Facility is required (a broken link throws
  `InventoryListModelError`); the **department is optional** (facility-level central stock stores
  none → `null`). Reagent-lot count, stored lot-status distribution, and manufacturer context come
  from the item's stored `reagentLotIds` (manufacturers are the distinct manufacturers of the item's
  stored lots — a stored relationship, never invented by name/code matching). No patient/order/
  specimen/work/result-value data is projected.
- **Accessible DataTable.** Reuses the shared TanStack `DataTable`: 9 columns (Inventory item,
  Category, Status, Quantity, Storage, Manufacturer, Reagent lots, Nearest expiration, Latest
  received/opened). Inventory item + Status are pinned (non-hideable); Manufacturer + Latest
  received/opened start hidden. Quantity + lot count sort numerically; Status sorts by the canonical
  `INVENTORY_STATUS_VALUES` order; dates sort by stored epoch (missing pushed last/first
  predictably); every sort has a stable item-id tie-break. **Default order** = attention-first, then
  canonical status order, then name, then id — a **display ordering, not a purchasing priority**
  (documented). Rows are non-clickable and the id/name is **not** a link (the future
  `/inventory/lots/:lotId` / item detail is not built). No action column, checkboxes, row menus, or
  reorder/receive/adjust/transfer/discard/quarantine/scan controls.
- **Filters + URL state.** Search (id/name/code/category/storage/department/facility + the item's
  stored lot manufacturers — never patient/result data), Status, Category, Department, Facility,
  Manufacturer, Reagent lots (has-lots/no-lots) — AND semantics; URL is the source of truth
  (`q`/`status`/`category`/`department`/`facility`/`supplier`/`lots`); invalid params fall back;
  defaults omitted; Clear preserves unrelated params; a filter change resets to page one.
  **Identifier note:** demo item codes/lot numbers are simple alphanumerics; a real deployment should
  URL-encode supplier-catalog and lot-identifier search values (they may hold `/`, spaces, or
  reserved characters) and treat them as opaque identifiers, never as a patient/result key.
- **Route + shell.** `/inventory` replaces the metadata placeholder as a lazy `FEATURE_ROUTES` entry.
  The future Reagents & Supplies (`/inventory/items`, static) and Lot Details
  (`/inventory/lots/:lotId`, dynamic) are not built; when added the static routes stay above the
  dynamic lot route. The shell breadcrumb-placeholder test moved from `/inventory` to `/clients`.
- **Code-split; no Recharts/RHF/Zod/barcode.** `/inventory` lazy-loads its own chunk (~5 kB gzip),
  reuses the shared `data` (TanStack) chunk, and carries no Recharts, React Hook Form, Zod, or any
  barcode/inventory library (the model layer is React-free and Zod-free, entity types type-only).

## Reagents & Supplies Browser (Phase 9B)

A **read-only master-detail** browser at the static `/inventory/items` that **complements** the
operational `/inventory` registry: the registry is a dense sortable/paginated table for scanning
all stock at once, while the browser is a select-an-item experience emphasizing one item's identity,
storage, and stored reagent-lot relationships. It calculates no stock needs, expiry, suitability, or
value, and performs no purchasing or stock action.

```
src/features/inventory/
  shared/                     canonical status/category helpers (registry + browser share one source)
    inventoryStatus.ts        INVENTORY_ATTENTION_STATUSES, INVENTORY_STATUS_ORDER, INVENTORY_CATEGORY_LABELS + helpers
    index.ts
  items/
    model/
      types.ts                InventoryItemRow (+ InventoryItemLotView), InventoryItemFilters, INVENTORY_ITEM_TABS, InventoryItemsModelError
      buildInventoryItemsModel.ts  items → facility (req) + department (opt) + full stored lots
      filters.ts              AND filters, URL parse/validate/serialize, selection + tab resolvers
      demoAdapter.ts          the ONLY items file that reaches DEMO_DATASET
      index.ts
    components/
      InventoryItemsPage.tsx  header + notice + filters + master-detail grid; error boundary
      InventoryItemBrowser.tsx  left list of selectable item buttons (aria-current + "Selected")
      InventoryItemFilters.tsx  Search · Category · Status · Department · Reagent lots
      SelectedInventoryItem.tsx  right panel: item header + URL-driven Overview / Reagent-lots tabs
      InventoryItemOverview.tsx  identity · quantity context · storage · lot summary
      InventoryItemLots.tsx   every stored lot (status/dates/quantity/manufacturer), no lot links
```

- **Shared status source.** `INVENTORY_ATTENTION_STATUSES` (every non-`in-stock` status),
  `INVENTORY_STATUS_ORDER`, and `INVENTORY_CATEGORY_LABELS` were extracted to `inventory/shared`; the
  registry (9A) now re-exports/imports them, so both sub-features share one canonical source.
- **URL selection + tabs.** The selected item lives in `?item=INV-DEMO-…` and is resolved against the
  **full** item set, so it survives filter changes (documented); an unknown id clears the selection
  (never a fabricated item). The detail's `?tab=overview` (default, omitted) / `?tab=lots` drives the
  shared `Tabs` (one tablist, ARIA + keyboard); invalid → Overview; unrelated params preserved;
  back/forward restores. Each browser entry is a real `<button aria-current>` with a descriptive
  accessible name and a visible "Selected" marker (never color alone).
- **Stored-only projection.** Item status, quantity, reorder level, and unit are copied verbatim
  (Overview states "Quantity, reorder level, and status are stored independently. This template does
  not calculate replenishment."). Every lot's status/manufacturer/quantity/received/opened/expiry is
  copied verbatim; lots are ordered by canonical stored status → stored expiry date → id. The
  earliest expiration is the stored earliest-lot date. **No** low-stock/expired/expiring/reorder/
  suitability/usable-quantity/value derivation, and no date is compared to `Date.now`/`DEMO_TODAY`. A
  test proves an extreme quantity below reorder and an ancient lot expiry leave both the item and lot
  statuses unchanged.
- **Relationships + central stock.** Facility is required (a broken link throws
  `InventoryItemsModelError`); the department is optional — an item with none renders **"Central
  stock"**. Manufacturer context comes only through the item's stored `reagentLotIds` (distinct lot
  manufacturers). No patient/order/specimen/work/result-value data is projected.
- **Reagent lots tab.** Lists every stored lot as a non-clickable card; lot ids are **not** links
  (the `/inventory/lots/:lotId` detail is not built). There are **no** activate/quarantine/release/
  receive/consume/transfer/discard/adjust/print/scan controls. An honest empty state shows when an
  item has no lots.
- **Route order + entry points.** The static `/inventory/items` is registered before any future
  dynamic `/inventory/lots/:lotId`. The registry header gains a "Browse reagents & supplies" link;
  the browser header carries a "Back to Inventory" link. Filters: Search (identity + storage + stored
  lot numbers + stored manufacturers), Category, Status, Department, Reagent lots (one-lot/
  multiple-lots/no-lots); Clear preserves the selection and unrelated params.
- **Code-split; no TanStack/Recharts/RHF/Zod/barcode.** `/inventory/items` lazy-loads its own chunk
  (~5 kB gzip) — it uses a plain selectable list + the shared `Tabs`/`DescriptionList`, **not** the
  TanStack DataTable — and the model layer is React-free and Zod-free (entity types type-only).

## Out of scope (by design, for this phase)

The other workflow modules (QC **control-lot overview**, Inventory **lot detail**, analytics) and any real persistence
are not implemented — those routes still render the metadata-driven placeholder.
`/dashboard`, `/orders`, `/orders/:orderId`, `/orders/new`, `/orders/test-catalog`,
`/specimens`, `/specimens/accessioning`, `/specimens/:specimenId`, `/work-queues`,
`/work-queues/:departmentId`, `/work-queues/items/:workItemId`, `/results`,
`/results/items/:workItemId`, `/results/critical`, `/results/reports/:orderId`,
`/quality-control`, `/quality-control/runs`, `/quality-control/runs/:qcRunId`, `/equipment`, `/equipment/:equipmentId`, `/inventory`, and `/inventory/items` are the live feature routes; the `preview/` screen (`/foundation`) validates the design
foundation and the data/chart primitives. Create Order, the Accessioning workspace, the
Result Entry Workbench, and the Critical Results acknowledgment demo are interactive
presentations only (they create, persist, and transmit nothing); the Test Catalog,
Specimen list, Specimen detail, unified Work queue, Department work queue, Work-item
detail, Results Registry, Critical Results workspace, Report Preview, QC Overview, QC
Runs Registry, QC Run Detail, the Equipment Registry, the Equipment Detail, the Inventory Registry, and the Reagents & Supplies Browser are read-only browsers (they mutate, configure, and persist nothing — the
Report Preview only opens the browser's print dialog). The Work Queues module is complete
(5A · 5B · 5C); **the Results module is complete** (6A registry · 6B workbench · 6C critical
· 6D report preview); **the Quality Control module is complete** (7A overview · 7B runs · 7C
run detail); **the Equipment module is complete** (8A registry · 8B detail); **the Inventory
module has the read-only registry + reagents & supplies browser** (9A registry · 9B browser). Real result,
critical-value, QC, equipment, and inventory actions (verification, release, amendment, acknowledgement,
notification, escalation, report generation/signing/delivery, QC approval/rejection/rerun,
Westgard evaluation, control-limit calculation, calibration, lot activation, instrument
connect/disconnect/restart/lockout, maintenance scheduling, readiness/uptime/utilization
computation, and inventory purchasing/receiving/adjustment/transfer/reorder/lot-state changes and
low-stock/expiry/days-of-supply calculation) belong behind separate, operationally- and clinically-governed, authorized,
secured, **monitored** services and their own action surfaces — never wired into these screens.
