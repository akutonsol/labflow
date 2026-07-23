# Customization

LabFlow's look is driven by a small, typed design-token system. You rarely touch
component code to re-skin the product — you change tokens and regenerate.

## The three tiers

1. **Primitive tokens** — `src/theme/tokens/primitive.ts`
   Brand-agnostic raw scales (spacing, radii, type sizes, durations, easing,
   z-index, breakpoints). No colors. Change these only to reshape the whole
   scale system.

2. **Semantic contract** — `src/theme/tokens/semantic.ts`
   The fixed set of meaning-carrying token names components are allowed to use
   (`surface`, `text`, `brand`, `resultCritical`, `radiusCard`, …). Components
   consume **only** these. The `CSS_VAR` map is the single source that drives
   both CSS generation and the Tailwind mapping.

3. **Theme values** — `src/theme/themes/labflow.ts`
   The actual LabFlow colors, radii, fonts, shadows, and motion that fill the
   contract, per light and dark scheme. **This is the file you edit to rebrand.**

## Changing colors

1. Edit values in `src/theme/themes/labflow.ts` (both `light` and `dark`).
2. Regenerate the CSS:
   ```bash
   npm run theme:generate
   ```
3. Commit the updated `src/styles/theme.generated.css`.

`npm run theme:check` (part of `npm run verify`) fails if the committed CSS is
out of date, so the theme source and generated CSS can never silently drift.

> Keep contrast in mind: aim for WCAG AA (≥ 4.5:1 for normal text) on
> text/background and status-chip pairs in both modes.

## Light / dark / auto

The mode is controlled by attributes on `<html>`:

- `data-theme="labflow"` — selects the theme.
- `data-mode="light" | "dark" | "auto"` — selects the scheme. `auto` follows the
  OS `prefers-color-scheme`.

The flagship **light** theme is established by static HTML with **no JavaScript**.
`src/theme-mode/` provides a small provider (`ThemeModeProvider`), a hook
(`useThemeMode`), and a `ModeToggle` that persist the choice to
`localStorage` under the key `labflow-theme-mode` (with a safe fallback when
storage is unavailable). A tiny inline script in `index.html` restores a saved
preference before first paint to avoid a flash.

## Using tokens in components

Consume semantic Tailwind utilities — never raw colors:

```tsx
<div className="bg-surface text-fg border border-border rounded-card shadow-md">
  <span className="text-brand-text">Brand text</span>
</div>
```

Available namespaces (mapped in `src/styles/app.css` via `@theme inline`):
surfaces (`bg-canvas`, `bg-surface`, `bg-surface-raised`, …), text (`text-fg`,
`text-fg-muted`, …), borders (`border-border`, `border-divider`, `ring-ring`),
brand (`bg-brand`, `text-brand-text`, …), statuses (`text-success`,
`bg-status-completed-subtle`, `text-result-critical`, …), radii (`rounded-card`),
shadows (`shadow-md`), and fonts (`font-sans`, `font-numeric`).

## Adding a component

Put UI primitives under `src/components/ui/<Name>/`, export them through the
barrel `src/components/ui/index.ts`, use only semantic utilities, ensure a
visible focus ring, and add an adjacent `<Name>.test.tsx`.

## Status & value display primitives

LabFlow renders every status/value through shared primitives so the visual
language stays consistent (see `src/components/status/` and
`src/components/display/`):

```tsx
<WorkflowStatusBadge workflow="specimen" status={specimen.status} />
<PriorityBadge priority={order.priority} />
<SpecimenIntegrityBadge integrity={specimen.integrity} />
<ResultInterpretationBadge interpretation={result.interpretation} />
<OperationalExceptionBadge exception={workItem.operationalException} /> {/* null-safe */}
<EntityIdentifier value={order.id} label="Order" />
<LaboratoryValue value={result.value} interpretation={result.interpretation} />
<DateTimeText value={order.orderedAt} mode="datetime" /> {/* America/Chicago */}
```

- **Text comes from domain metadata; tokens/icons come from the UI.** Labels and
  descriptions are read from the Phase 1A metadata — never hand-written in the UI.
- **Non-color indicators.** Meaning never relies on color alone: every badge has
  visible text, and rejected/failed/offline/quarantined/critical carry an icon.
- **Stored interpretation.** Interpretation is displayed exactly as stored; the UI
  never derives abnormality from a value or reference range, and `LaboratoryValue`
  never silently rounds.
- **Deterministic dates.** `DateTimeText` formats with an explicit timezone
  (default `America/Chicago`) via `Intl.DateTimeFormat`; it never uses the
  viewer's local zone or the wall clock.
- **No workflow mutation.** These are presentational only — they render state,
  they never change it.

### Import boundary (Zod-free UI)

The domain has two entry points:

- **`src/domain/definitions.ts`** — lightweight, Zod-free (values, union types,
  metadata, transitions, `ResultValue`). **UI components import from here.**
- **`src/domain/index.ts`** — the full barrel including runtime Zod schemas. Used
  by fixtures, dataset validation, and repositories — **not** by UI.

An ESLint rule blocks `src/components/status`, `src/components/display`, and
`src/preview` from importing `zod`, the `domain/index` barrel, or schema modules,
so a badge never drags runtime validation into the browser bundle.

### Adding a new status safely

1. Add the machine value to its readonly array **and** its `*_METADATA` record
   (with a `tone`) in the lightweight module — `src/domain/workflow/statuses.ts`
   or `classifications.ts`. The union type and the co-located Zod enum
   (`src/domain/workflow/schemas.ts` / `classificationSchemas.ts`, built from the
   same array) update automatically — values and schema stay in sync.
2. If it needs a non-color icon, map its value in
   [`src/components/status/presentation.ts`](../src/components/status/presentation.ts)
   (`STATUS_ICON` or `INDICATOR_ICON`).
3. If you add a brand-new `SemanticTone`, `TONE_PRESENTATION` (an exhaustive
   `Record<SemanticTone, …>`) fails to compile until you add its token classes —
   and only then would a theme token be needed (edit the theme →
   `npm run theme:generate` → keep WCAG AA). The badge and its test pick up the
   new value automatically.

## Data tables & filters

LabFlow's list screens are built from generic primitives in
`src/components/data/`, powered by **TanStack Table** (headless state; LabFlow
supplies the accessible presentation). They are domain-agnostic and client-side.

### Creating a module's columns

Define a standard TanStack `ColumnDef<TData>[]` in your module (not in the generic
folder). Cells may compose the status/display primitives:

```tsx
import { type ColumnDef } from "../../components/data";
import { WorkflowStatusBadge } from "../../components/status";

const columns: ColumnDef<Order>[] = [
  { accessorKey: "orderNumber", header: "Order", enableHiding: false },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ getValue }) => (
      <WorkflowStatusBadge workflow="order" status={getValue<OrderStatus>()} />
    ),
  },
  {
    accessorKey: "tests",
    header: "Tests",
    meta: { align: "right", visibilityLabel: "Tests" },
  },
];
```

`meta` supports `visibilityLabel`, `align`, and `minWidth`. **Sorting** is on by
default per column; set `enableSorting: false` to disable it. **Column visibility**
is offered for hideable columns; set `enableHiding: false` to pin a column.

### DataTable

```tsx
<DataTable
  data={filteredRows}                 // caller filters; DataTable never fetches
  columns={columns}
  getRowId={(row) => row.id}          // explicit stable ids (no implicit index)
  caption="Orders"                    // accessible name (or `ariaLabel`)
  enableColumnVisibility
  initialSorting={[{ id: "orderNumber", desc: false }]}
  initialPageSize={25}
  pageSizeOptions={[10, 25, 50]}
  toolbar={<FilterBar … />}
  loading={isLoading}
  error={hasError ? <ErrorState onRetry={reload} /> : undefined}
  isFiltered={hasActiveFilters}
  emptyState={<EmptyState title="No records yet" />}
  filteredEmptyState={<EmptyState title="No results match these filters" />}
/>
```

- **Empty vs. filtered-empty are distinct:** pass both `emptyState`
  ("No records yet") and `filteredEmptyState` ("No results match these filters")
  plus `isFiltered` — DataTable picks the right one and keeps headers for context.
- **Loading** shows a deterministic `TableSkeleton` (aria-hidden) plus an
  accessible `role="status"` message; **error** shows a restrained `ErrorState`
  (retry only appears when you pass `onRetry`). Neither produces invalid markup.
- **Search/filter live in the caller.** Compose `SearchField`, `SelectFilter`,
  and `ActiveFilterSummary` inside a `FilterBar`, compute the filtered array, and
  pass it to `data`. The primitives never own filtering logic or entities.
- **Row navigation:** put explicit links/buttons in cells — DataTable does not
  make whole rows clickable or own routing.

### Client-side limitation & server data later

Pagination and sorting operate over the in-memory `data` array — there is **no**
server-side behavior. To move to a real API later, fetch a page/sort server-side
and feed the returned rows to `data`; controlled sorting/pagination state can be
added on top of TanStack without changing the visual components.

### Import boundary

Generic data components (like status/display) may import lightweight domain
definitions and UI/display components, but **not** Zod, the `domain/index` schema
barrel, schema modules, the repository/fixtures layer (`src/data`), or feature
pages — enforced by ESLint and `src/components/boundary.test.ts`.

## Operations dashboard & charts

The Operations Overview (`/dashboard`) is the first complete feature. It renders
the Phase 2A model as KPI cards, charts, and attention panels.

### Replacing the demo data source

The page builds its model at **one** boundary:

```tsx
// OperationsDashboardPage builds the model once, then passes narrow props down.
const model = buildDemoOperationsDashboardModel(); // the only demo-data call
```

To back the dashboard with a real API, reimplement `demoDashboardSource()` in
`src/features/operations-dashboard/model/demoAdapter.ts` (or call
`buildOperationsDashboardModel(source, clock)` with an API-assembled
`DashboardSource`). **No child component changes** — they only ever receive
view-model props, never repositories or `DEMO_DATASET`. Aggregation definitions
are frozen in [PRODUCT_SPEC.md §5.4](PRODUCT_SPEC.md); the dashboard UI never
recomputes them.

### Chart primitives

Generic, domain-agnostic chart pieces live in `src/components/charts/`:
`ChartPanel` (titled panel + fixed-min-height chart area + legend + summary
slots), `ChartLegend`, `ChartTooltip`, `ChartEmptyState`, and
`AccessibleChartSummary`. Build charts with **Recharts**, and color them **only**
with semantic variables from `chartColors.ts`:

```tsx
import { CHART_VAR, toneChartColor } from "../../components/charts";
<Bar fill={CHART_VAR.brand} />            // ✅ semantic var
<Line stroke="#2563eb" />                 // ❌ raw color — never
```

Category identity must also come from labels, the text legend, and the
accessible summary — never color alone.

### Chart accessibility

Every chart pairs its SVG (marked `aria-hidden`) with a visually hidden
`AccessibleChartSummary` — a real `<table>` that is the authoritative reading
surface. Tooltips are supplemental (nothing is hover- or keyboard-gated). Keep
the summary in sync with the series, and keep it wrapped in the component's
`sr-only` **div** (a bare `sr-only` table would ignore `width:1px` and overflow
the viewport). Recharts animation is disabled to respect reduced motion.

### Dashboard actions are presentation-only

The dashboard demonstrates navigation via explicit "View all" links to
`/work-queues`, `/specimens`, `/equipment`, etc. It has **no**
acknowledge/resolve/verify/release controls, no refresh, and no export — and it
displays no patient names. Critical items reflect **stored** interpretation only;
the UI performs no clinical calculation.

## Orders list (a customization example)

The Orders list at `/orders` is the reference pattern for a filterable list
screen. It is deliberately organized so a person — or an AI coding assistant —
can extend it by touching **feature files only**, never the generic components.

### Where things live

| Concern               | File                                                      |
| --------------------- | --------------------------------------------------------- |
| Row/model types       | `src/features/orders/list/model/types.ts`                 |
| Model builder + order | `src/features/orders/list/model/buildOrderListModel.ts`   |
| Filter logic + URL    | `src/features/orders/list/model/filters.ts`               |
| Demo data adapter     | `src/features/orders/list/model/demoAdapter.ts`           |
| Table columns         | `src/features/orders/list/columns/orderColumns.tsx`       |
| Filter bar UI         | `src/features/orders/list/components/OrdersFilterBar.tsx` |
| Page + URL state      | `src/features/orders/list/components/OrdersPage.tsx`      |

### Replace the demo data with an API

Reimplement `orderListSource()` in `demoAdapter.ts` to return an
`OrderListSource` assembled from REST/GraphQL responses (same entity shapes),
then keep calling `buildOrderListModel`. Nothing else changes — columns and
components only ever see the resulting view model.

### Add a column

Add a `ColumnDef<OrderListRow>` to `orderColumns.tsx` (compose the shared
display/status primitives in the cell). If the value isn't on the row yet, add
it in `buildOrderListModel.ts` and `types.ts`. Set `enableHiding: false` for an
essential column and a `sortingFn` for non-default sorting.

### Add a filter

1. Add the field to `OrderListFilters` in `types.ts`.
2. Handle it in `applyOrderListFilters`, `parseOrderListFilters` (**validate**,
   fall back to a default), `serializeOrderListFilters`, `countActiveFilters`,
   and `summarizeActiveFilters` in `filters.ts`.
3. Add a `SelectFilter`/control to `OrdersFilterBar.tsx`.
4. Add its key to `FILTER_PARAM_KEYS` in `OrdersPage.tsx`.
   Keeping URL validation in `parseOrderListFilters` is what makes invalid links
   fall back safely.

### URL parameters

`?q=` search · `?status=` order status · `?priority=` · `?site=` collection-site
id. Defaults are omitted from the URL; invalid values fall back to "all". Search
terms may include fictional IDs/names — a production integration should evaluate
its own URL-privacy requirements before echoing user/patient data into the query
string.

### What an AI assistant should NOT rewrite

Do not modify the generic `src/components/data/*` (DataTable, FilterBar,
SelectFilter, EmptyState) or `src/components/{status,display,charts,ui}/*` (incl.
`Tabs`, `DescriptionList`) to add order-specific behavior — compose them from the
feature instead. Do not import repositories/fixtures/`DEMO_DATASET` outside a
feature `demoAdapter.ts`, and do not import Zod or the schema-bearing
`domain/index` barrel into UI.

## Order details (`/orders/:orderId`)

The read-only detail screen follows the same boundary as the list.

| Concern                 | File                                                         |
| ----------------------- | ------------------------------------------------------------ |
| Detail model + lookup   | `src/features/orders/detail/model/buildOrderDetailModel.ts`  |
| Activity derivation     | `src/features/orders/detail/model/activity.ts`               |
| Demo adapter            | `src/features/orders/detail/model/demoAdapter.ts`            |
| Tabs + `?tab=` state    | `src/features/orders/detail/components/OrderDetailsPage.tsx` |
| Test / specimen columns | `src/features/orders/detail/columns/*.tsx`                   |

- **Route entry:** `/orders/:orderId` (lazy) → `OrderDetailsPage`, which reads
  `useParams().orderId`, calls the adapter once, and renders a not-found state,
  a safe error state (thrown model error), or the header + tabs.
- **Replace the adapter with an API:** reimplement `orderDetailSource()` to
  assemble an `OrderDetailSource` from `GET /orders/:id` (and the related
  collections it needs); keep calling `buildOrderDetailModel(source, id)`. The
  `found`/`not-found`/thrown-error contract, tabs, badges, tables, and states all
  stay the same.
- **Tabs & URL:** the active tab is the single source of truth in `?tab=`
  (invalid → `overview`, default omitted). Changing tabs never rebuilds the
  model. To add a tab, extend `OrderDetailTab`/`ORDER_DETAIL_TABS` and add a
  `TabPanel` in `OrderDetailTabs`.
- **Dynamic breadcrumbs:** the page calls `useSetBreadcrumbs([...])`
  (`src/app/breadcrumbs/`) with the resolved order number; the shell header's
  `Breadcrumbs` renders it. Don't hard-code order logic into `Breadcrumbs`.
- **Loading/error/not-found** all belong in `OrderDetailsPage` (route boundary),
  not in the presentational children. No business/clinical logic lives in view
  components — they only format resolved model values.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Order Details
> adapter to `GET /orders/:id` while preserving the existing model, tabs, badges,
> tables and error states."_ → edit only `orderDetailSource()` in
> `detail/model/demoAdapter.ts` (and add fetch plumbing); leave the pure builder,
> components, columns, and states untouched.

### Activity tab: categories & progressive disclosure

The Activity tab keeps the **complete, unchanged** derived timeline but presents
it usably (`detail/model/activityCategories.ts`):

- **Categories** — All / Order / Specimens / Work items / Results, derived from
  each event's `relatedEntityType` through an **exhaustive**
  `Record<ActivityEntityType, …>`. To support a new event entity type, add its
  mapping there — TypeScript (and a test) fail until you do. Never string-match
  the visible label.
- **Default limit** — the newest `ACTIVITY_DEFAULT_LIMIT` (20) matching events; a
  "Show all N events" ⇄ "Show latest 20" button appears only when more match.
  Changing the limit is a one-line edit to that constant. Changing category
  resets to the collapsed view; neither filtering nor expansion touches the URL
  or the model.
- The filter is a labelled `role="group"` of `aria-pressed` toggle buttons — not
  a tablist (it filters one list; it does not navigate independent panels).

## Create order (`/orders/new`)

An interactive **presentation-only** workflow — a single React Hook Form across
four steps (Patient & client → Tests → Collection details → Review) validated by
Zod. Completing it **saves nothing**: no dataset mutation, no Orders-list entry,
no repository write, no storage, no network request, and no invented order id.

| Concern                           | File                                                                       |
| --------------------------------- | -------------------------------------------------------------------------- |
| Option lists (patients, tests, …) | `src/features/orders/create/model/buildCreateOrderOptions.ts`              |
| Validation schema                 | `src/features/orders/create/model/formSchema.ts` (only Zod importer)       |
| Review projection                 | `src/features/orders/create/model/review.ts`                               |
| Demo adapter + defaults           | `src/features/orders/create/model/demoAdapter.ts`                          |
| Form orchestration                | `src/features/orders/create/components/CreateOrderPage.tsx`                |
| Steps + completion                | `src/features/orders/create/components/*Step.tsx`, `OrderDemoComplete.tsx` |
| Reusable form primitives          | `src/components/forms/*`, `src/components/ui/Stepper/*`                    |

- **Add or change a field:** extend `CreateOrderFormValues` (`model/types.ts`),
  add its validation to the `createOrderFormSchema(options)` factory, add a neutral
  default in `createOrderDefaults`, add the control to the relevant step, and list
  its field name in `STEP_FIELDS` (and `FIELD_ID` for focus). The schema is the
  single source of validation truth; steps never validate ad hoc.
- **Keep Zod out of the UI:** only `model/formSchema.ts` imports `zod`. The page
  imports the compiled schema through the model barrel and `@hookform/resolvers/zod`
  — never `zod` or a schema module directly. ESLint enforces this on
  `create/components/**` and `create/columns/**`.
- **Reading validation results imperatively:** the orchestrator reads errors via
  `getFieldState(name)` (live control state) inside handlers, because RHF's
  `formState.errors` proxy only reflects the latest validation on the next render.
  Inline field errors are read in the subscribed child render as normal.
- **Replace the demonstration with a real submit:** reimplement `createOrderSource()`
  in `create/model/demoAdapter.ts` to assemble options from your API, keep the pure
  builder/schema/review, and replace the `onValid` handler in `CreateOrderPage`
  (which currently only sets the completion review) with a `POST /orders` call —
  then route to the created order instead of rendering `OrderDemoComplete`.

> **Example prompt for an AI assistant:** _"Connect LabFlow's Create Order
> workflow to `POST /orders`, validate the response, preserve the existing
> four-step form and error handling, and replace the demonstration completion
> screen with the created-order route."_ → edit `createOrderSource()` (for option
> data) and the `onValid` handler in `CreateOrderPage.tsx`; leave the schema,
> steps, review projection, stepper, and form primitives untouched.

## Test catalog (`/orders/test-catalog`)

A **read-only** browser over the fictional catalog — tests, panels, and
reference-range presentation. It configures nothing and persists nothing; there
are no edit/activate/configure controls, and no clinical interpretation lives in
the UI.

| Concern                            | File                                                                              |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| Catalog view model + build         | `src/features/orders/catalog/model/buildCatalogModel.ts`                          |
| Filters + URL (view/q/…/test)      | `src/features/orders/catalog/model/filters.ts`                                    |
| Demo adapter                       | `src/features/orders/catalog/model/demoAdapter.ts`                                |
| Page + view/filter/selection state | `src/features/orders/catalog/components/TestCatalogPage.tsx`                      |
| Table columns                      | `src/features/orders/catalog/columns/testCatalogColumns.tsx`                      |
| Test detail + ranges               | `src/features/orders/catalog/components/{TestDetailPanel,ReferenceRangeList}.tsx` |
| Panel browser                      | `src/features/orders/catalog/components/{TestPanelBrowser,TestPanelItem}.tsx`     |

- **URL parameters:** `view` (`panels`; default Tests omitted), `q`, `department`,
  `resultKind` (Tests-view filters), and `test` (selected test id, Tests-view
  only). Invalid values fall back safely; defaults are omitted; unrelated params
  are preserved; Clear-all removes the filter params but keeps `view`.
- **Add a catalog field:** extend `CatalogTestRow` (`model/types.ts`), populate it
  in `buildCatalogModel`, and surface it in a `testCatalogColumns` column and/or
  the `TestDetailPanel` `DescriptionList`. Keep it presentation-only — no derived
  interpretation.
- **Add a filter:** add the field to `CatalogFilters`, apply it in
  `applyCatalogFilters` (AND semantics), parse/validate it in `parseCatalogFilters`,
  serialize it in `serializeCatalogFilters`, and add a `SelectFilter` to
  `CatalogFilterBar`. The URL stays the single source of truth.
- **Replace reference-range (or any catalog) data:** reimplement `catalogSource()`
  in `catalog/model/demoAdapter.ts` to assemble a `CatalogSource` from your API;
  keep calling `buildCatalogModel`. Nothing else changes — the builder, filters,
  columns, detail panel, and panel browser are all data-source agnostic.
- **Leave untouched:** the generic `DataTable`, `Tabs`/`TabPanel`,
  `DescriptionList`, and the FilterBar family — compose them, don't fork them. **No
  clinical interpretation belongs in this UI:** ranges are stored presentation
  values and are never compared against a result or used to derive
  normal/abnormal/critical status.

> **Example prompt for an AI assistant:** _"Connect LabFlow's Test Catalog adapter
> to `GET /tests`, `GET /panels` and `GET /reference-ranges` while preserving the
> existing filters, detail panel, URL state and fictional-data disclaimer."_ →
> reimplement `catalogSource()` in `catalog/model/demoAdapter.ts`; leave the pure
> builder, filters, columns, detail panel, panel browser, and the disclaimer
> untouched.

## Specimen list (`/specimens`)

A **read-only** list of fictional specimens from collection through completion.
It follows the same boundary as the orders list; no specimen mutation belongs in
its components.

| Concern                 | File                                                          |
| ----------------------- | ------------------------------------------------------------- |
| Row model + resolution  | `src/features/specimens/list/model/buildSpecimenListModel.ts` |
| Filters + URL state     | `src/features/specimens/list/model/filters.ts`                |
| Demo adapter            | `src/features/specimens/list/model/demoAdapter.ts`            |
| Page + URL filter state | `src/features/specimens/list/components/SpecimensPage.tsx`    |
| Table columns           | `src/features/specimens/list/columns/specimenColumns.tsx`     |

- **URL parameters:** `q`, `status`, `department`, `integrity`, `priority`
  (invalid → safe fallback; defaults omitted; search replaces, selects push;
  Clear-all removes these while preserving unrelated params). The URL is the
  single source of truth — no localStorage.
- **Add a column:** extend `SpecimenListRow` (`model/types.ts`), populate it in
  `buildSpecimenListModel`, and add a `ColumnDef` to `specimenColumns.tsx` (with
  a `meta.visibilityLabel`; sort dates via `toEpochMinutes`, business/status/
  integrity order via the exported ranks — never format-string sorting).
- **Add a filter:** add the field to `SpecimenListFilters`, apply it in
  `applySpecimenFilters` (AND semantics), parse/validate in
  `parseSpecimenFilters`, serialize in `serializeSpecimenFilters`, add its param
  key to `FILTER_PARAM_KEYS` in `SpecimensPage`, and add a `SelectFilter` to
  `SpecimenFilterBar`.
- **Replace the demo data with an API:** reimplement `specimenListSource()` in
  `list/model/demoAdapter.ts` to assemble a `SpecimenListSource` from
  `GET /specimens` (and the related collections it needs); keep calling
  `buildSpecimenListModel`. No child/column changes.
- **Where specimen-detail links belong (later):** when `/specimens/:specimenId`
  exists, make the **Accession** cell a `<Link>` there (like the Order cell links
  to `/orders/:orderId`). Until then it stays a plain `EntityIdentifier`.
- **Leave untouched / never add:** the generic `DataTable`, FilterBar family, and
  status/display badges — compose them, don't fork them. **No specimen mutation**
  (accession, reject, recollect, transition, aliquot, barcode) belongs in these
  list components; status/integrity are stored presentation data and the UI never
  derives specimen acceptability.
- **Production URL-privacy note:** the URL carries only non-sensitive filter
  facets (status/department/integrity/priority) and a free-text search the user
  typed. Against real data, avoid putting patient identifiers or accession numbers
  in the query string (they can leak via history, referrers, and server logs);
  keep the free-text search client-only or scrub it before persisting analytics.

> **Example prompt for an AI assistant:** _"Connect LabFlow's Specimen List
> adapter to `GET /specimens` while preserving the existing filters, URL state,
> table columns, stored status/integrity badges and privacy-conscious field
> projection."_ → reimplement `specimenListSource()` in
> `specimens/list/model/demoAdapter.ts`; leave the pure builder, filters,
> columns, and the privacy-conscious row projection untouched.

## Accessioning workspace (`/specimens/accessioning`)

A **frontend-only demonstration** master-detail workspace. It **saves nothing** —
no dataset mutation, status transition, accession-number generation, aliquot/
work-item creation, order update, storage write, network request, barcode scan,
or label print.

| Concern                        | File                                                                              |
| ------------------------------ | --------------------------------------------------------------------------------- |
| Queue model + resolution/order | `src/features/specimens/accessioning/model/buildAccessioningModel.ts`             |
| Filters, URL, form validator   | `src/features/specimens/accessioning/model/filters.ts`                            |
| Demo adapter                   | `src/features/specimens/accessioning/model/demoAdapter.ts`                        |
| Page + URL/selection state     | `src/features/specimens/accessioning/components/AccessioningPage.tsx`             |
| Queue / selected panel         | `.../components/{AccessioningQueue,SelectedSpecimenPanel}.tsx`                    |
| Local form / review / done     | `.../components/{AccessioningForm,AccessioningReview,AccessioningCompletion}.tsx` |

- **URL parameters:** `q`, `queue` (`ready`/`incoming`/`other`), `priority`,
  `department`, and `specimen` (selection). Invalid values fall back safely;
  defaults omitted; search replaces / selects push; Clear-all removes the filter
  params but keeps the selection and unrelated params. The selection is validated
  against the full queue, so it survives filter changes.
- **Queue grouping/order:** Ready (`received`) → Incoming (`collected`) → Other
  active (`expected`/`accessioned`/`in-processing`); rejected + completed are
  excluded. Ordered queue-group → priority → oldest operational time → id (a
  demonstration order, not clinical logic). Only `received` specimens are eligible
  to complete the demonstration.
- **Local form state:** all inputs live in `SelectedSpecimenPanel` React state,
  seeded from the stored specimen via `accessioningFormDefaults`. Nothing is
  written anywhere. Validation is the pure `validateAccessioningForm`; the panel
  renders inline errors + a focusable error summary and moves focus to the first
  invalid field.
- **Why completion does not persist:** `onComplete` only advances a local stage to
  the honest completion panel — there is no adapter write method. This is where a
  buyer would add a real accessioning service.
- **Customize form fields safely:** extend `AccessioningFormValues`
  (`model/types.ts`), seed it in `accessioningFormDefaults`, add a rule to
  `validateAccessioningForm`, an id to `ACCESSIONING_FIELD_IDS`, and a control to
  `AccessioningForm`. Keep it presentation-only — do **not** add signatures,
  attestations, chain-of-custody certifications, real barcodes, label-printer
  selection, or any clinical acceptability decision.
- **Preserve the no-clinical-decision boundary:** the workspace never decides
  accept/reject, never derives specimen acceptability, and never transitions a
  status. Scanner and printer integrations are intentionally **not** included —
  they need real hardware/driver access, are out of scope for a frontend template,
  and would imply capabilities the template does not have.
- **Production URL-privacy warning:** the URL carries filter facets, a free-text
  search, and a specimen id — never a patient name or personal value. Against real
  data, avoid putting patient identifiers in the query string (history, referrers,
  and server logs can leak them); keep the search client-only or scrub it before
  persisting analytics.

> **Example prompt for an AI assistant:** _"Connect the LabFlow accessioning
> workspace to a real accessioning API. Preserve the queue model, accessible
> selection, local validation, privacy-conscious projection, workflow status
> vocabulary, and explicit loading/error states. Replace only the demo adapter and
> completion boundary. Do not add barcode-scanner, label-printer, clinical
> acceptability, or status-transition behavior unless those capabilities are
> separately specified, authorized, tested, and documented."_ → reimplement
> `accessioningSource()` in `accessioning/model/demoAdapter.ts` and the completion
> handler in `AccessioningPage`/`SelectedSpecimenPanel`; leave the builder,
> filters, validator, queue, and privacy-conscious projection untouched.

## Specimen detail (`/specimens/:specimenId`)

A **read-only** specimen record with URL-driven tabs. It shows no result values
and offers no specimen actions.

| Concern               | File                                                                                                |
| --------------------- | --------------------------------------------------------------------------------------------------- |
| Detail model + lookup | `src/features/specimens/detail/model/buildSpecimenDetailModel.ts`                                   |
| Activity derivation   | `src/features/specimens/detail/model/activity.ts`                                                   |
| Demo adapter          | `src/features/specimens/detail/model/demoAdapter.ts`                                                |
| Page + `?tab=` state  | `src/features/specimens/detail/components/SpecimenDetailsPage.tsx`                                  |
| Tab bodies            | `.../components/{SpecimenOverview,SpecimenTestsWork,SpecimenAliquots,SpecimenActivityTimeline}.tsx` |

- **Route + tabs:** `/specimens/:specimenId` with `?tab=overview|tests|aliquots|activity`
  (default `overview` omitted; invalid → overview; unrelated params preserved).
  The static `specimens/accessioning` route is registered **above** this dynamic
  route in `AppRoutes` — keep that ordering so accessioning is never captured.
- **Relationship resolution:** `buildSpecimenDetailLookup(source, id)` resolves the
  order, patient, site, facility, department, ordered tests → definitions, work
  items, results, equipment, and aliquots. An unknown id returns
  `{ kind: "not-found" }`; a broken **required** relationship throws
  `SpecimenDetailModelError` (caught by the page boundary). Optional relationships
  render empty states.
- **Why result values are withheld:** the model reads only result **workflow
  status** (and presence). Values, units, reference ranges, and interpretation
  belong to the dedicated Results module and are deliberately not surfaced here.
- **Activity derivation rules:** an event is emitted only when its stored timestamp
  exists; nothing is inferred from an "ideal" workflow, and no users/devices/
  scanners/locations/reasons are invented. Newest first, deterministic tie-break,
  demo-clock parsing (no wall clock). It is **not** an audit trail — the UI says so.
- **Add a field:** extend the relevant view-model type (`model/types.ts`), populate
  it in `buildSpecimenDetailModel`, and surface it in the matching tab component.
  Keep it read-only and privacy-conscious.
- **Replace the demo data with an API:** reimplement `specimenDetailSource()` in
  `detail/model/demoAdapter.ts` to assemble a `SpecimenDetailSource` from
  `GET /specimens/:id` (and the related collections); keep calling
  `buildSpecimenDetailLookup`. No component changes.
- **Where future specimen actions belong / mutation-free rule:** the list and
  detail components must stay **mutation-free**. A real accept/reject/recollect/
  aliquot/transition capability belongs behind a separate, authorized service and
  a dedicated action surface — never wired into these read-only views.

> **Example prompt for an AI assistant:** _"Connect the LabFlow specimen-details
> feature to a real specimen API. Preserve the detail model, privacy-conscious
> projection, canonical workflow vocabulary, accessible URL-driven tabs,
> relationship error handling, and read-only activity presentation. Replace only
> the demo adapter. Do not add specimen transitions, accessioning, rejection,
> recollection, aliquot creation, barcode scanning, label printing, result values,
> or audit-log claims unless each capability is separately specified, authorized,
> secured, tested, and documented."_ → reimplement `specimenDetailSource()` in
> `detail/model/demoAdapter.ts`; leave the builder, activity derivation, tabs, and
> the privacy-conscious projection untouched.

## Unified work queue (`/work-queues`)

A **read-only** projection of work items across departments. It shows no result
values and offers no workflow actions.

The row model, filters, columns, table, and filter bar are **shared** (in
`work-queues/shared/`, extracted in Phase 5B) with the department queue; only the
page, summary, and demo adapter are unified-queue-specific.

| Concern                 | File                                                              |
| ----------------------- | ----------------------------------------------------------------- |
| Row model + ordering    | `src/features/work-queues/shared/model/buildWorkQueueModel.ts`    |
| Filters + URL + summary | `src/features/work-queues/shared/model/filters.ts`                |
| Table columns           | `src/features/work-queues/shared/components/workQueueColumns.tsx` |
| Table + filter bar      | `src/features/work-queues/shared/components/WorkQueue*.tsx`       |
| Demo adapter            | `src/features/work-queues/list/model/demoAdapter.ts`              |
| Page + URL filter state | `src/features/work-queues/list/components/WorkQueuesPage.tsx`     |

- **URL parameters:** `q`, `status`, `department`, `priority`, `exception`
  (canonical values + `any-exception`/`no-exception`), `equipment`
  (`assigned`/`unassigned`), `result` (`recorded`/`not-recorded`). Invalid values
  fall back safely; defaults omitted; search replaces / selects push; Clear-all
  removes the queue params but keeps unrelated ones. The URL is the single source
  of truth — no localStorage.
- **Stored vs derived:** every status/priority/exception/equipment/result value is
  read straight from stored records. The **only** derived thing is the
  presentation _ordering_ and the summary _bucketing_ (documented in `types.ts`);
  no urgency/SLA/turnaround/overdue is ever calculated.
- **Default ordering:** exception present → priority (STAT→urgent→routine) →
  active-status attention → oldest timestamp → id. Column sorts use business
  priority, documented lifecycle status order, canonical exception order, and
  `toEpochMinutes` for dates — never format-string sorting.
- **Why result values are excluded:** the model reads only result **workflow
  status** (and presence). Values, units, reference ranges, and interpretation
  belong to the dedicated Results module.
- **Add a column:** extend `WorkQueueRow` (`shared/model/types.ts`), populate it in
  `buildWorkQueueModel`, and add a `ColumnDef` to `shared/components/workQueueColumns.tsx`
  (with a `meta.visibilityLabel`; keep Work item + Work status pinned via
  `enableHiding:false`). The column appears in **both** the unified and department
  queues. Do **not** add a workflow/mutation control.
- **Add a filter:** add the field to `WorkQueueFilters`, apply it in
  `applyWorkQueueFilters` (AND), parse/validate in `parseWorkQueueFilters`,
  serialize in `serializeWorkQueueFilters`, add its key to `FILTER_PARAM_KEYS` in
  **both** `WorkQueuesPage` and `DepartmentQueuePage`, and add a `SelectFilter` to
  `shared/components/WorkQueueFilterBar` (all shared filters except Department show
  in the department queue).
- **Replace the demo data with an API:** reimplement `workQueueSource()` in
  `list/model/demoAdapter.ts` to assemble a `WorkQueueSource` from `GET
/work-items` (and the related collections); keep calling `buildWorkQueueModel`.
  No child/column changes.
- **Why workflow actions do not belong here:** this is a read-only queue. Any
  real assign/start/complete/rerun/cancel/result-entry capability belongs behind a
  separate, authorized service and its own action surface — never wired into these
  list components.
- **Production URL-privacy note:** the URL carries filter facets and a free-text
  search — never a patient name or personal value. Against real data, avoid
  putting patient identifiers or accession numbers in the query string (history,
  referrers, and server logs can leak them); keep the search client-only or scrub
  it before persisting analytics.

> **Example prompt for an AI assistant:** _"Connect the LabFlow unified Work Queue
> to a real work-items API. Preserve the queue model, canonical status and
> priority vocabularies, accessible URL-driven filters, stable operational
> ordering, privacy-conscious patient projection, result-value exclusion,
> relationship error handling, and reusable DataTable behavior. Replace only the
> demo adapter. Do not add status transitions, assignment, instrument controls,
> result entry, clinical prioritization, SLA calculations, or real-time claims
> unless those capabilities are separately specified, authorized, secured, tested,
> and documented."_ → reimplement `workQueueSource()` in
> `work-queues/list/model/demoAdapter.ts`; leave the builder, filters, ordering,
> columns, and privacy-conscious projection untouched.

## Department work queue (`/work-queues/:departmentId`)

A **read-only**, department-scoped view of the same work items, reusing the shared
queue internals above. The department is fixed by the route (there is no department
filter select), and the unified queue's Department column links here.

| Concern                      | File                                                                     |
| ---------------------------- | ------------------------------------------------------------------------ |
| Scoped model + summary + ctx | `src/features/work-queues/department/model/buildDepartmentQueueModel.ts` |
| Demo adapter                 | `src/features/work-queues/department/model/demoAdapter.ts`               |
| Page + not-found + error     | `src/features/work-queues/department/components/DepartmentQueuePage.tsx` |
| Route (2- vs 3-segment)      | `src/app/router/AppRoutes.tsx`                                           |

- **Route-collision safety:** the dynamic `work-queues/:departmentId` is registered
  **after** the explicit 3-segment `work-queues/items/:workItemId` guard (reserved
  for the Phase 5C work-item detail, currently → not-found), so `items` can never be
  captured as a department id. Keep any future static `work-queues/*` child route
  **above** the dynamic route.
- **Scoped, not rewritten:** `buildDepartmentQueueLookup` calls the shared
  `buildWorkQueueModel` and **filters** rows to the department — rows are never
  re-projected. An unknown department returns a `not-found` lookup → the "Department
  not found" state; a broken required relationship (organization/facility) throws
  `DepartmentQueueModelError`, caught by a stack-free error boundary.
- **Summary buckets:** `Active` = queued + assigned + in-progress; `Awaiting review`
  = awaiting-review; `Blocked` = blocked; `Completed` = completed (these sum to the
  total). `with exception` overlaps (a stored `operationalException` is present). No
  staffing/capacity/SLA/overdue/turnaround/productivity is ever calculated.
- **URL filters:** identical to the unified queue **minus** `department` (`q`,
  `status`, `priority`, `exception`, `equipment`, `result`); same safe-fallback,
  push/replace, and Clear-all-preserves-unrelated behavior.
- **Replace the demo data with an API:** reimplement `departmentQueueSource()` in
  `department/model/demoAdapter.ts` to assemble a `WorkQueueSource` (ideally already
  scoped to the department, e.g. `GET /departments/:id/work-items`); keep calling
  `buildDepartmentQueueLookup`. No page/column changes.

> **Example prompt for an AI assistant:** _"Connect the LabFlow department Work
> Queue to a real department-scoped work-items API (e.g.
> `GET /departments/:id/work-items` plus related collections). Preserve the shared
> queue model, canonical vocabularies, URL-driven filters (no department select),
> stable ordering, privacy-conscious projection, result-value exclusion, the
> department context panel (stored facts only), the not-found and
> `DepartmentQueueModelError` states, and route-collision safety against
> `work-queues/items/:workItemId`. Replace only the demo adapter. Do not add
> staffing, capacity, SLA, turnaround, assignment, instrument controls, result
> entry, or real-time claims unless separately specified, authorized, secured,
> tested, and documented."_ → reimplement `departmentQueueSource()` in
> `work-queues/department/model/demoAdapter.ts`; leave the shared builder, the
> scoping/summary logic, filters, columns, and projection untouched.

## Work-item detail (`/work-queues/items/:workItemId`)

A **read-only** detail view of ONE work item's stored operational context, with
URL-driven tabs. It shows no result values and offers no workflow actions.

| Concern                                      | File                                                                 |
| -------------------------------------------- | -------------------------------------------------------------------- |
| Model + relationships                        | `src/features/work-queues/detail/model/buildWorkItemDetailModel.ts`  |
| Activity derivation                          | `src/features/work-queues/detail/model/activity.ts`                  |
| Demo adapter                                 | `src/features/work-queues/detail/model/demoAdapter.ts`               |
| Page + tabs + states                         | `src/features/work-queues/detail/components/WorkItemDetailsPage.tsx` |
| Overview / Relationships / Result / Activity | `src/features/work-queues/detail/components/WorkItem*.tsx`           |
| Route ordering                               | `src/app/router/AppRoutes.tsx`                                       |

- **Route ordering & collision safety:** the 3-segment
  `work-queues/items/:workItemId` is registered **before** the 2-segment
  `work-queues/:departmentId`, so `items` is never captured as a department id.
  Keep this ordering if you add routes. The **entry point** is the Work item column
  `Link` in the shared queue columns (`shared/components/workQueueColumns.tsx`) —
  used by both the unified and department queues.
- **Tabs & URL parameters:** `?tab=overview|relationships|result|activity`. Overview
  is the default and is normalized OUT of the URL; an invalid tab falls back to
  Overview; unrelated params are preserved. Backed by the shared `Tabs`/`TabPanel`
  primitives (one tablist, full ARIA/keyboard).
- **Relationship resolution:** `buildWorkItemDetailLookup` resolves the required
  chain (ordered test → test definition, specimen, order, patient, department,
  destination facility, collection site). A broken required relationship throws
  `WorkItemDetailModelError`; an unknown id returns `{ kind: "not-found" }`. Assigned
  staff, equipment, and result are **optional** — absent, never fabricated.
- **Assigned-staff projection rules:** staff is a stored operational relationship —
  **display name + role label only**. It is worded "Assigned staff in the fictional
  dataset", never "Performed by"/"Responsible scientist", and carries no
  contact/biography/schedule/productivity/authorization. Result `enteredById`/
  `verifiedById` staff ids are never projected.
- **Result-value exclusion:** the model reads only result **workflow status** +
  workflow timestamps. Values, units, reference ranges, interpretation, verifier
  identity, and report previews belong to the dedicated Results module — the Result
  context tab states this explicitly.
- **Activity derivation (not an audit log):** `deriveWorkItemActivity` emits an
  event ONLY when its stored timestamp exists (work item queued/started/completed;
  specimen collected/received/accessioned; result entered/verified/released). It
  invents no assignment/equipment/exception/retry/scanner/actor events, sorts newest
  first with a deterministic key tie-break via `toEpochMinutes` (no wall clock), and
  is labelled "not an audit log". It is a presentation view over stored fictional
  timestamps — not immutable history, chain of custody, or compliance tracking.
- **Where future workflow actions belong:** any real assign/start/complete/rerun/
  cancel/result-entry/verify/release/QC/instrument capability belongs behind a
  **separate, authorized service and its own action surface** — never wired into
  these read-only detail components (this is why they stay mutation-free).
- **Replace the demo data with an API:** reimplement `workItemDetailSource()` in
  `detail/model/demoAdapter.ts` to assemble a `WorkItemDetailSource` from a
  `GET /work-items/:id` (plus related collections); keep calling
  `buildWorkItemDetailLookup`. No page/component changes.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Work-item Detail
> feature to a real work-item API. Preserve canonical statuses, the relationship
> model, privacy-conscious patient and staff projection, accessible URL-driven
> tabs, result-value exclusion, stored-timestamp activity derivation, and explicit
> missing/error states. Replace only the demo adapter. Do not add assignments,
> workflow transitions, instrument controls, result entry, clinical decisions,
> audit-log claims, or live behavior unless separately specified, authorized,
> secured, tested, and documented."_ → reimplement `workItemDetailSource()` in
> `work-queues/detail/model/demoAdapter.ts`; leave the builder, activity derivation,
> tabs, and projection untouched.

## Results Registry (`/results`)

The **first** LabFlow surface authorized to display fictional result payloads. A
**read-only** registry: it shows stored values and interpretations but performs no
result entry, verification, release, amendment, or report generation.

| Concern                   | File                                                        |
| ------------------------- | ----------------------------------------------------------- |
| Row model + review order  | `src/features/results/list/model/buildResultsListModel.ts`  |
| Filters + URL + summary   | `src/features/results/list/model/filters.ts`                |
| Demo adapter              | `src/features/results/list/model/demoAdapter.ts`            |
| Page + URL filter state   | `src/features/results/list/components/ResultsPage.tsx`      |
| Table columns             | `src/features/results/list/columns/resultColumns.tsx`       |
| Demonstration-data notice | `src/features/results/list/components/ResultDemoNotice.tsx` |

- **First authorized result-payload surface.** Orders, Specimens, and Work Queues
  withhold result values; `/results` renders the stored `ResultValue` union
  (numeric + optional stored unit; bounded textual; qualitative label) via the
  shared `LaboratoryValue`. A visible (not tooltip/footer) notice states the values
  are not diagnostic/validated data.
- **ResultValue union handling.** Numeric shows the stored number + stored unit
  (never recalculated/normalized); textual wraps safely (no HTML/markdown
  execution); qualitative shows the stored label verbatim. A `formatResultValue`
  helper produces sort/display strings; numeric sorts numerically, text/qualitative
  lexically, cross-kind by an explicit `VALUE_KIND_ORDER`.
- **Stored interpretation rule.** The `ResultInterpretation` is displayed exactly as
  stored via `ResultInterpretationBadge` (non-color L/H/⚠/?/— glyphs). It is **never
  derived** from a value or reference range. Tests prove copy-not-derive.
- **Reference-range withholding.** A range is shown only when the result stores a
  `referenceRangeId` **and** the range is demographically neutral
  (`applicabilitySex: "any"`, no `ageMin/MaxYears`). Sex- or age-specific ranges
  require unstored patient demographics to select, so they show "Reference range not
  displayed". Ranges are never invented, and their bounds never drive
  interpretation or in/out-of-range.
- **Summary definitions.** Six lifecycle counts map 1:1 to canonical `ResultStatus`
  and sum to the total; `flagged` = stored interpretation ∈ {abnormal-low/high,
  critical-low/high, indeterminate} and `critical` = {critical-low/high} are
  **overlapping** subsets (`FLAGGED_INTERPRETATIONS` / `CRITICAL_INTERPRETATIONS` in
  `filters.ts`). No positivity/abnormality/turnaround/compliance metric.
- **Demonstration review order.** A visual presentation choice, NOT patient triage:
  stored critical → other stored abnormal/indeterminate → workflow attention →
  priority (STAT→urgent→routine) → most recent applicable stored timestamp → stable
  id. Every tier reads stored fields only (`buildResultsListModel.ts`).
- **Filters / URL parameters.** `?q&status&interpretation&department&priority&kind`.
  Invalid → safe fallback; defaults omitted; search replaces / selects push;
  Clear-all removes only these keys (unrelated params preserved); filtering resets
  pagination; no localStorage. **Search matches identifiers + relationship context
  only — never the result payload** (a deliberate privacy/safety choice; extend
  `searchText` in the builder only after a review).
- **Privacy projection.** A fictional patient display name + demo id only (no
  DOB/sex/MRN/contact/insurance/diagnosis). Staff entered-by/verified-by are display
  name + role only (no contact/bio/schedule/productivity/authorization claim).
- **Table columns.** Result / Value / Interpretation / Workflow status are pinned
  (non-hideable); Specimen/Order/Reference/Timing/Work item are visible;
  Patient/Department start hidden (column visibility). Add a column by extending
  `ResultRow`, populating it in the builder, and adding a `ColumnDef` with a
  `meta.visibilityLabel`. **Do not add a workflow/mutation control.**
- **Future detail link.** The result id is intentionally NOT a link yet — the Result
  Detail route (`/results/items/:workItemId` per SCREEN_INVENTORY) does not exist. It
  will be wired once that route ships. When adding dynamic `/results/:param` routes,
  register static children (`/results/critical`, `/results/reports/:orderId`) first.
- **Replace the demo data with an API:** reimplement `resultsListSource()` in
  `results/list/model/demoAdapter.ts` to assemble a `ResultsListSource` from
  `GET /results` (plus related collections and the applicable reference ranges); keep
  calling `buildResultsListModel`. No child/column changes.
- **Why workflow actions do not belong here:** this is a read-only registry. Result
  entry, verification, release, amendment, critical acknowledgement, and report
  generation/delivery belong behind a separate, clinically-governed, authorized,
  secured service and its own action surface — never wired into these components.
- **Production URL + clinical-safety note:** the URL carries filter facets and a
  free-text search — never a patient name or result value. Against real data, keep
  patient identifiers and result payloads out of the query string (history,
  referrers, and logs can leak them), and never present these fictional values, the
  ordering, or the ranges as clinically validated.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Results Registry to
> a real results API. Preserve the ResultValue union, stored interpretation
> vocabulary, privacy-conscious projection, accessible URL-driven filters, stable
> review ordering, reference-range withholding rules, explicit loading/error states,
> and reusable DataTable behavior. Replace only the demo adapter. Do not derive
> interpretations, select ranges from unstored demographic assumptions, add
> verification/release/amendment actions, expose sensitive patient data, or make
> diagnostic/real-time claims unless separately specified, clinically governed,
> authorized, secured, tested, and documented."_ → reimplement `resultsListSource()`
> in `results/list/model/demoAdapter.ts`; leave the builder, review ordering,
> filters, columns, and projection untouched.

## Result Entry Workbench (`/results/items/:workItemId`)

A **frontend-only** result-entry demonstration, centered on a **work item** (which
may or may not already have a result). It steps through a local draft → review →
completion flow and **saves nothing** — no result is created, edited, verified,
released, amended, acknowledged, or persisted; the dataset stays byte-identical.

| Concern                              | File                                                                |
| ------------------------------------ | ------------------------------------------------------------------- |
| Model + existing result              | `src/features/results/workbench/model/buildResultWorkbenchModel.ts` |
| Local draft + initializers           | `src/features/results/workbench/model/draft.ts`                     |
| Pure validation                      | `src/features/results/workbench/model/validation.ts`                |
| Demo adapter                         | `src/features/results/workbench/model/demoAdapter.ts`               |
| Page + staged state machine          | `src/features/results/workbench/components/ResultWorkbenchPage.tsx` |
| Context / form / review / completion | `src/features/results/workbench/components/Result*.tsx`             |
| Route ordering                       | `src/app/router/AppRoutes.tsx`                                      |

- **Work-item-centered identity + route ordering.** The route is
  `/results/items/:workItemId`, registered **before** any future dynamic
  `/results/:param`. The static `/results/critical` and `/results/reports/:orderId`
  (when added) must also precede such a route; keep this ordering.
- **Existing-result vs no-result.** `buildResultWorkbenchLookup` resolves the work
  item's stored context and, when present, an existing-result baseline. With a stored
  result, the read-only **"Stored fictional result"** card is shown and the draft is
  cloned via `draftFromExistingResult` (an explicit value copy — never a reference).
  With no result, an empty draft is used (`emptyResultDraft`); no id/status/timestamp
  is fabricated. The unit may seed from the test definition's `defaultUnit`.
- **Model / adapter / form boundary.** The model + draft + validator are pure
  (Zod-free, React-free); only `demoAdapter.ts` reaches the dataset. The form uses the
  generic form primitives (`FormField`, `TextInput`, `Textarea`, `Select`,
  `Checkbox`, `FormErrorSummary`) + local `useState` — **no React Hook Form, no Zod**.
- **ResultValue discriminated-union form.** `ResultDraft.valueKind` selects the value
  control: numeric → a text input (parsed with `parseNumericDraftValue`; **blank is
  never zero**, NaN/±Infinity rejected); textual → a bounded textarea; qualitative → a
  bounded plain-text input (no invented option set — the domain stores free qualitative
  strings). `draftWithValueKind` clears the incompatible value on kind change.
- **Explicit interpretation.** Interpretation is a required `Select` over the canonical
  `ResultInterpretation` vocabulary. It is **never** derived from the value, a range,
  the text, the test, or a prior result — `validation.ts` only checks that one was
  chosen.
- **Reference-range withholding** matches the Registry (stored + `applicabilitySex:
"any"` + no age bounds, else an explicit reason).
- **Validation / focus.** `validateResultDraft` returns ordered `{field, message}`; a
  failed "Review demonstration" reveals a focusable `FormErrorSummary` and moves focus
  to the first invalid field (`document.getElementById(RESULT_DRAFT_FIELD_IDS[...])`).
  The completion heading is focused on completion. Errors are associated via
  `aria-describedby` and never color-only.
- **Review / completion / no-persistence.** The review is local ("Nothing will be
  saved or submitted"); a critical draft shows a restrained fictional reminder (no
  alarm/acknowledgement). Completion states plainly that nothing was created, changed,
  or sent — no toast, no id. "Return to workbench" resets only local state. A
  behavioral test drives the whole path and asserts the dataset is byte-identical and
  `fetch`/`localStorage.setItem` are never called.
- **Where a buyer adds a real result service.** Replace the demo data by
  reimplementing `resultWorkbenchSource()` in `workbench/model/demoAdapter.ts` from
  `GET /work-items/:id` (+ related collections, the applicable range, and any existing
  result). The **completion boundary** (`ResultDraftCompletion` / the page's
  `setStage("complete")`) is where a real result-draft `POST`/`PUT` would be wired —
  behind auth, governance, and its own tests.
- **Why verification/release/critical acknowledgement stay separate.** Those are
  distinct, governed capabilities with their own authorization, audit, and safety
  requirements. The workbench is a **presentation of entry UI only**; it must never
  imply operational eligibility, and it displays the work item's stored status
  prominently for any status.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Result Entry Workbench
> to a real result-draft API. Preserve the work-item relationship model, ResultValue
> discriminated union, explicit stored/canonical interpretation selection,
> privacy-conscious context, reference-range withholding, accessible validation and
> focus management, review stage, and loading/error states. Replace only the demo
> adapter and final completion boundary. Do not derive interpretations, generate
> identifiers client-side, verify or release results, acknowledge critical values,
> expose sensitive patient data, or imply clinical authorization unless each
> capability is separately specified, governed, authorized, secured, tested, and
> documented."_ → reimplement `resultWorkbenchSource()` in
> `workbench/model/demoAdapter.ts` and wire the completion boundary; leave the model,
> draft cloning, validator, and form untouched.

## Critical Results workspace (`/results/critical`)

A specialized **read-only** master-detail view of the fictional results with a stored
critical interpretation, plus a **presentation-only** acknowledgment demonstration. It
monitors, notifies, acknowledges, records, and persists nothing.

| Concern                        | File                                                               |
| ------------------------------ | ------------------------------------------------------------------ |
| Model + membership             | `src/features/results/critical/model/buildCriticalResultsModel.ts` |
| Filters + URL selection        | `src/features/results/critical/model/filters.ts`                   |
| Acknowledgment draft/validator | `src/features/results/critical/model/acknowledgment.ts`            |
| Demo adapter                   | `src/features/results/critical/model/demoAdapter.ts`               |
| Page + master-detail           | `src/features/results/critical/components/CriticalResultsPage.tsx` |
| Detail + staged ack demo       | `src/features/results/critical/components/CriticalResultPanel.tsx` |
| Route ordering                 | `src/app/router/AppRoutes.tsx`                                     |

- **Critical membership rule.** A result is included **iff its stored `interpretation`
  is `critical-low`/`critical-high`** — decided in `buildCriticalResultsModel` by a
  `Set.has` on the stored flag. It is never inferred from the value, reference range,
  test, status, or priority. To change what counts as critical, change the stored data
  or a governed classification service — not this view.
- **Master-detail URL selection.** Selection is `?result=RES-DEMO-…`, validated against
  the full (unfiltered) row set (`parseSelectedCriticalResult`): a valid id restores, an
  invalid one clears to the empty prompt, and selection survives filter changes. Queue
  items are real `<button>`s with `aria-current` + a visible "Selected" marker (never
  color alone). No patient/value text is ever placed in the URL.
- **Restrained filters (no search).** `interpretation` / `department` / `status` only.
  **Search is intentionally omitted** — with two records it adds no usability and every
  identifier is visible in the queue. Clear-all preserves the selection and unrelated
  params. Add a filter by extending `CriticalResultsFilters`, `applyCriticalFilters`,
  `parseCriticalFilters`, `serializeCriticalFilters`, and the `FILTER_PARAM_KEYS` in the
  page.
- **Stored-vs-derived boundary.** The interpretation badge, value, status, and timestamps
  are copied from storage; the detail states explicitly that the critical flag is stored,
  not calculated. The reference range follows the same withholding rule as the Registry
  (stored + demographically neutral, else the withheld message) and is **never** used to
  decide criticality.
- **Why acknowledgment state is "not represented".** The dataset stores no
  acknowledgment/notification/contact/communication field (`acknowledgmentRepresented`
  is a literal `false`). The UI therefore says "Acknowledgment status is not represented
  in the fictional demonstration dataset" — never "Unacknowledged"/"Pending"/"Escalated"
  or a timer, because absence of data is not proof of a negative clinical event.
- **Local acknowledgment demonstration.** A `useState` stage machine (form → review →
  completion) with a pure `validateAcknowledgmentDraft`. It collects only an optional
  bounded note + a required presentation-scope confirmation. **Prohibited invented
  fields** — recipient, phone/email, contact method, read-back, provider response,
  patient notification, escalation reason, clinical action, actor signature — are never
  requested, because they would imply data/capabilities that do not exist. Completion
  records, notifies, and persists nothing.
- **Validation/focus.** Same pattern as the workbench/accessioning: a failed "Review
  acknowledgment demonstration" reveals a focusable `FormErrorSummary` and moves focus to
  the first invalid field; the completion heading is focused (announced) on completion.
- **No side effects.** A behavioral test drives the full demonstration and asserts the
  dataset is byte-identical and `fetch`/`localStorage.setItem`/`sessionStorage.setItem`/
  the `Notification` constructor/`Notification.requestPermission`/`navigator.sendBeacon`
  are never called (reversible spies).
- **Replace the demo data with an API.** Reimplement `criticalResultsSource()` in
  `critical/model/demoAdapter.ts` from a governed critical-results endpoint (+ related
  collections and applicable ranges); keep calling `buildCriticalResultsModel`. Any real
  acknowledgment/notification is a **separate governed service** wired at the completion
  boundary — never in this adapter or these components.
- **Future report route ordering.** When `/results/reports/:orderId` (Phase 6D) and any
  dynamic `/results/:param` are added, the static children (`/results/critical`,
  `/results/reports/:orderId`) MUST be registered before the dynamic route.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Critical Results workspace
> to governed critical-result and acknowledgment APIs. Preserve stored-interpretation
> membership, privacy-conscious projection, accessible URL-driven selection, explicit
> missing acknowledgment-state handling, reference-range withholding, and clear
> loading/error states. Replace only the demo adapters and final acknowledgment boundary.
> Do not infer criticality, invent recipients or communication events, send notifications,
> record acknowledgments, create audit events, or add escalation/SLA logic unless each
> capability is separately specified, clinically governed, authorized, secured, tested,
> monitored, and documented."_ → reimplement `criticalResultsSource()` in
> `critical/model/demoAdapter.ts` and wire a governed acknowledgment service at the
> completion boundary; leave membership, filters, selection, and projection untouched.

## Order Result Report Preview (`/results/reports/:orderId`)

An **order-centered**, read-only, print-optimized preview that arranges stored fictional
results in a report layout. It generates, signs, delivers, persists, and validates
nothing; printing uses the browser's own dialog.

| Concern                | File                                                           |
| ---------------------- | -------------------------------------------------------------- |
| Model (order-centered) | `src/features/results/report/model/buildReportPreviewModel.ts` |
| Reference-range safety | `src/features/results/report/model/referenceContext.ts`        |
| Demo adapter           | `src/features/results/report/model/demoAdapter.ts`             |
| Page + toolbar         | `src/features/results/report/components/ReportPreviewPage.tsx` |
| Printable document     | `src/features/results/report/components/ReportDocument.tsx`    |
| Print CSS              | `src/styles/app.css` (`@media print`)                          |
| Route ordering         | `src/app/router/AppRoutes.tsx`                                 |

- **Order-centered model.** The route identity is the order id (no redundant query
  state). `buildReportPreviewLookup` resolves the order, patient, client/provider,
  destination facility (+ stored address), and the order's results (via ordered test →
  order), grouped by their **stored specimen** relationship. Deterministic order:
  specimens by accession, rows by test code then id (no wall clock). A broken required
  relationship throws `ReportPreviewModelError`; an unknown order returns `{ kind:
"not-found" }`.
- **Stored Report vs derived preview.** `model.source` is `stored-report` (a stored
  `Report` exists → its id/status/timestamps are shown, "Stored fictional report
  metadata"), `derived-preview` (results but no Report → "Presentation preview assembled
  from fictional result records" + "no Report record exists / none was generated"; **no
  id/status/timestamp is fabricated**), or `empty` (no results → honest empty state). The
  preview is never described as generated/finalized/official/signed/released.
- **Grouping rules.** One `ReportSpecimenSection` per stored specimen; every result must
  resolve to a stored specimen (else a model error — never silently grouped). This is a
  presentation layout, **not** a chain-of-custody record.
- **Reference-range safety.** `safeReferenceRangeDisplay` shows a stored range only when
  demographically neutral (`applicabilitySex: "any"`, no age bounds), else "Reference
  range not displayed" — the same rule as the Registry/Workbench/Critical.
- **Unreleased/amended.** Unreleased (pending/preliminary/awaiting-review) results show
  their exact stored status + a section notice; they are never hidden or implied
  finalized. Amended reports use stored status/version only (no invented history).
- **Privacy projection.** A fictional patient display name + demo id only — never DOB,
  sex, MRN, address, phone/email, insurance, diagnosis, history, or the order's
  `clinicalNote`. Client name + provider name/credentials + stored facility address are
  shown; no contacts.
- **Forbidden signatures/accreditation.** The header/footer invent no signature line,
  authorized-by/electronic-signature claim, accreditation/CLIA/license numbers,
  certification seal, QR/barcode, or verification code, and make no delivery/recipient
  claim.
- **Print behavior + CSS.** The toolbar's "Print preview" calls `window.print()` only on
  a click (disabled when there is nothing to print). Scoped `@media print` rules in
  `app.css` use the "hide everything, then reveal `.report-print-root`" technique to
  print only the document (shell/header/toolbar hidden) without touching any shell
  component; they keep the specimen heading with its table, repeat table headers, and
  avoid splitting a row. Meaning never relies on background color, so monochrome print
  is readable. **No PDF/print library, no file generation, no download** — the browser's
  dialog is the only print path.
- **No-file-generation boundary.** LabFlow never creates, stores, downloads, emails, or
  delivers a report file, and never writes to storage/network on this route (proven by a
  behavioral test that also asserts `window.print` fires exactly once after activation).
- **Where real report services belong.** Reimplement `reportPreviewSource()` in
  `report/model/demoAdapter.ts` from governed order/result/report endpoints; keep calling
  `buildReportPreviewLookup`. Real report **generation, signing/authorization, PDF
  rendering, and delivery** are separate governed services — never this adapter or these
  components.
- **Route ordering.** `/results/reports/:orderId` is registered after `results/critical`
  and `results/items/:workItemId`, and before any future dynamic `/results/:param`.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Report Preview to governed
> order, result, and report APIs. Preserve the order-centered relationship model,
> stored-vs-derived report distinction, privacy-conscious patient projection, ResultValue
> union, stored interpretation/status display, reference-range withholding,
> unreleased-result labeling, accessible tables, and permanent demonstration watermark
> until real clinical governance is established. Replace only the demo adapter. Do not add
> report signing, authorization, PDF generation, delivery, accreditation claims, or
> sensitive patient fields unless separately specified, legally and clinically governed,
> authorized, secured, tested, monitored, and documented."_ → reimplement
> `reportPreviewSource()` in `report/model/demoAdapter.ts`; wire real report
> generation/signing/delivery as separate governed services; leave the grouping model,
> reference-range rule, watermark, and disclaimers untouched.

## Quality Control Overview (`/quality-control`)

A **read-only** QC operations overview that presents stored fictional QC runs with their
control-lot and equipment context. It calculates no control limits/means/SDs, evaluates no
Westgard/QC rules, and offers no QC/equipment action — status and warnings are stored data
shown verbatim.

| Concern                   | File                                                                              |
| ------------------------- | --------------------------------------------------------------------------------- |
| Model (run-centered)      | `src/features/quality-control/overview/model/buildQualityControlOverviewModel.ts` |
| Filters + URL + summary   | `src/features/quality-control/overview/model/filters.ts`                          |
| Demo adapter              | `src/features/quality-control/overview/model/demoAdapter.ts`                      |
| Page                      | `src/features/quality-control/overview/components/QualityControlOverviewPage.tsx` |
| Status distribution chart | `src/features/quality-control/overview/components/QualityControlStatusChart.tsx`  |
| Recent-runs table         | `src/features/quality-control/overview/components/RecentQualityControlRuns.tsx`   |
| Route                     | `src/app/router/AppRoutes.tsx` (`/quality-control`)                               |

- **Status/attention are stored, never calculated.** Each run's `status` and `warningText`
  come straight from storage; `buildQualityControlOverviewModel` renders them via
  `QUALITY_CONTROL_STATUS_METADATA` and synthesizes no `mean`/`controlLimit`/
  `standardDeviation`. Attention membership is exactly the stored set `{warning, failed,
under-review}` (`QC_ATTENTION_STATUSES`) — never inferred from the value, target, or range.
  Do **not** add a rule engine here; QC evaluation is a separate governed service.
- **Chart is a distribution, not a fabricated trend.** The demo data stores one measured
  point per test/lot series and a `targetDisplay` _string_ (no numeric limits), so a
  Levey-Jennings/trend plot has no honest source. The chart is a stored-status distribution
  donut on the shared `components/charts` infra, with a note that it does not calculate
  limits/evaluate rules/plot a trend and a full table fallback. If you connect real QC data
  **with** stored numeric measurements and limits, that is when a governed trend chart may
  replace it — do not fabricate one from `targetDisplay`.
- **Required vs optional relationships.** Every run must resolve to its equipment,
  department, and control lot (a broken link throws `QualityControlOverviewModelError`); the
  test definition is optional (absence → `null`, never a fabricated code). Newest-first order
  uses stored timestamps via `toEpochMinutes` — no wall clock.
- **Filters + URL.** Department/status/test/equipment/lot, AND semantics, options from
  present values only, state round-tripped through the URL (invalid → `all`, Clear preserves
  unrelated params). A filtered-empty state is distinct from the source-empty state.
- **Control-lot context is stored, not derived.** Lots show their stored `InventoryStatus`
  (e.g. "In stock", "Expiring soon") and **expiry date** — never a wall-clock "days
  remaining"/"expires in" or activation-readiness judgement.
- **Privacy projection.** QC runs, control lots, equipment, departments, and tests only — no
  patient/order/specimen/result data (asserted against the DOM and the serialized model). No
  pass rate / compliance score / quality score.
- **Where real QC services belong.** Reimplement `qualityControlOverviewSource()` in
  `overview/model/demoAdapter.ts` from governed QC endpoints; keep calling
  `buildQualityControlOverviewModel`. QC **rule evaluation, control-limit calculation,
  approval/rejection/rerun, review acknowledgment, calibration, lot activation, and equipment
  lockout** are separate governed services — never this adapter or these components.

> **Example prompt for an AI assistant:** _"Connect the LabFlow QC Overview to a governed
> quality-control API. Preserve the read-only presentation: keep status and warnings as
> stored data (never calculate control limits, means, SDs, or evaluate Westgard/QC rules),
> keep attention membership driven by stored status only, keep the stored-status distribution
> chart honest (do not fabricate a measurement trend without stored numeric measurements and
> limits), keep control-lot expiry as a stored date, and project no patient/order/specimen/
> result data. Replace only the demo adapter. Do not add QC approval/rejection/rerun, review
> acknowledgment, calibration, lot activation, equipment lockout, or any rule engine unless
> that capability is separately specified, clinically governed, authorized, secured, tested,
> monitored, and documented."_ → reimplement `qualityControlOverviewSource()` in
> `overview/model/demoAdapter.ts`; wire real QC evaluation and actions as separate governed
> services; leave the stored-status model, attention rule, distribution chart, and disclaimers
> untouched.

## Quality Control Runs Registry (`/quality-control/runs`)

A **read-only** registry listing **all** stored fictional QC runs with their stored
workflow context, built on the shared accessible DataTable. It calculates no QC outcomes,
evaluates no control rules, and offers no QC/equipment/lot action.

| Concern                 | File                                                                                |
| ----------------------- | ----------------------------------------------------------------------------------- |
| Canonical status source | `src/features/quality-control/shared/qcStatus.ts`                                   |
| Model (run-centered)    | `src/features/quality-control/runs/model/buildQualityControlRunsModel.ts`           |
| Filters + URL + summary | `src/features/quality-control/runs/model/filters.ts`                                |
| Demo adapter            | `src/features/quality-control/runs/model/demoAdapter.ts`                            |
| Columns (+ sorting)     | `src/features/quality-control/runs/columns/qualityControlRunColumns.tsx`            |
| Page                    | `src/features/quality-control/runs/components/QualityControlRunsPage.tsx`           |
| Route                   | `src/app/router/AppRoutes.tsx` (`/quality-control/runs`, static; detail link later) |

- **Canonical status, shared not duplicated.** `QC_ATTENTION_STATUSES` and the lifecycle
  order live once in `quality-control/shared/qcStatus.ts`. The overview and the registry both
  consume it — do **not** re-declare the attention set. Attention is a stored-status fact, so
  the registry's Attention filter and summary never derive it from a measurement.
- **Stored-only measurements + target.** `observedValue` and `targetDisplay` are copied
  verbatim; the target is a **display string** shown as-is and never parsed into numeric
  bounds. Do not add a rule engine, mean/SD, or control limits here.
- **Relationships.** Equipment, department, control lot, facility, and organization are
  required (a broken link throws `QualityControlRunsModelError`). The test definition is
  optional (absent → "Test not specified", never a fabricated code). The reviewer is optional
  staff — projected as **name + role only** when a stored `reviewedById` resolves, never
  inferred from `reviewedAt`, and never with contact/bio. No patient/order/specimen/result/
  work-item data is projected.
- **Table.** Reuses the shared `DataTable`. QC run + Status are pinned; Department + Timing
  start hidden (column visibility, local only). Observed values sort numerically, Status by
  the canonical lifecycle order, timing by stored epoch — each with a stable run-id tie-break.
  Rows are not clickable and the run id is **not** a link until the detail route
  (`/quality-control/runs/:qcRunId`) exists — that is where the future per-run link belongs
  (wrap the QC-run cell's `EntityIdentifier` in a `Link` to that route once built).
- **Filters + URL.** Search matches ids + relationship context + stored presentation-safe
  warning text only (never result/patient data). Params: `q`/`status`/`department`/`test`/
  `equipment`/`lot`/`attention`; invalid values fall back; Clear preserves unrelated params.
- **Where real QC services belong.** Reimplement `qualityControlRunsSource()` in
  `runs/model/demoAdapter.ts` from governed endpoints; keep calling
  `buildQualityControlRunsModel`. QC **rule evaluation, control-limit calculation, approval/
  rejection/rerun, review acknowledgment, calibration, lot activation, and equipment lockout**
  are separate governed services — never this adapter or these components.

> **Example prompt for an AI assistant:** _"Connect the LabFlow QC Runs Registry to governed
> QC-run, control-lot, test, equipment, and department APIs. Preserve canonical stored
> statuses, stored-only measurements and target context, accessible URL filters, stable
> ordering, optional relationship handling, and reusable DataTable behavior. Replace only the
> demo adapter. Do not calculate control limits, evaluate QC rules, derive attention from
> measurements, authorize patient testing, change equipment or lot state, or add QC workflow
> actions unless separately specified, scientifically governed, authorized, validated,
> secured, tested, monitored, and documented."_ → reimplement `qualityControlRunsSource()` in
> `runs/model/demoAdapter.ts`; leave the shared status source, stored-only projection,
> sorting/filter logic, and disclaimers untouched.

## Quality Control Run Detail (`/quality-control/runs/:qcRunId`)

A **read-only** detail of ONE stored fictional QC run. It explains the run and its
relationships without calculating control rules, deriving acceptance, or offering any QC
action.

| Concern             | File                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------ |
| Lookup + builder    | `src/features/quality-control/detail/model/buildQualityControlRunDetailModel.ts`           |
| Activity derivation | `src/features/quality-control/detail/model/activity.ts`                                    |
| Demo adapter        | `src/features/quality-control/detail/model/demoAdapter.ts`                                 |
| Page (+ not-found)  | `src/features/quality-control/detail/components/QualityControlRunDetailsPage.tsx`          |
| Route               | `src/app/router/AppRoutes.tsx` (`/quality-control/runs/:qcRunId`, dynamic, after the list) |

- **Route order + entry points.** Registered after the static `/quality-control/runs` and the
  exact `/quality-control` so neither is captured. The Registry's run-id cell and the
  Overview's attention + recent-run ids link here (rows/cards stay non-clickable). To add a
  future per-run link elsewhere, point a `Link` at `/quality-control/runs/${runId}`.
- **Lookup, never fabrication.** `buildQualityControlRunDetailLookup` returns `found` /
  `not-found`; an unknown id renders "QC run not found" (no fabricated run). A broken required
  relationship throws `QualityControlRunDetailModelError` (caught → "QC run details are
  unavailable"). Test and reviewer are optional.
- **Measurement independent of status.** `observedValue`/`targetDisplay` are copied verbatim
  (target never parsed); the status badge is the stored status; the note states the template
  does not calculate the status. Do not add a rule engine, mean/SD, or control limits.
- **Review context.** Present only from a stored `reviewedById` (name + role + `reviewedAt`,
  "Stored fictional review context"); otherwise "not represented". Never approver/authorizer/
  signer/resolver; never inferred from `reviewedAt`; no review action.
- **Activity.** `deriveQualityControlRunActivity` emits Scheduled/Started/Completed/Reviewed
  **only** when the stored timestamp exists (Reviewed also requires `reviewedById`). It is a
  presentation over stored timestamps — **not an audit log / chain of custody / compliance
  record / real-time tracker** (the caveat is shown in the UI).
- **Where real QC review/actions belong.** Reimplement `qualityControlRunDetailSource()` in
  `detail/model/demoAdapter.ts` from governed endpoints; keep calling
  `buildQualityControlRunDetailLookup`. QC rule evaluation, status derivation, review
  acknowledgment, rerun, calibration, lot activation, and equipment lockout are separate
  governed services — never this adapter or these components.

> **Example prompt for an AI assistant:** _"Connect the LabFlow QC Run Detail feature to
> governed QC-run, control-lot, test, equipment, department, and review-context APIs. Preserve
> canonical stored statuses, stored-only measurements and target display, explicit optional
> relationships, accessible activity derived only from stored timestamps, and clear missing/
> error states. Replace only the demo adapter. Do not calculate control rules, derive QC
> status, infer reviewer actions, authorize patient testing, change equipment or lot state, or
> add QC workflow actions unless separately specified, scientifically governed, authorized,
> validated, secured, tested, monitored, and documented."_ → reimplement
> `qualityControlRunDetailSource()` in `detail/model/demoAdapter.ts`; leave the lookup,
> stored-only projection, activity derivation, and disclaimers untouched.

## Equipment Registry (`/equipment`)

A **read-only** registry of the stored fictional laboratory equipment with placement, stored
status, and stored maintenance / QC / work context. It connects to no instrument, changes no
state, and calculates no readiness/uptime/utilization.

| Concern                    | File                                                                   |
| -------------------------- | ---------------------------------------------------------------------- |
| Model (equipment-centered) | `src/features/equipment/list/model/buildEquipmentListModel.ts`         |
| Filters + URL + summary    | `src/features/equipment/list/model/filters.ts`                         |
| Demo adapter               | `src/features/equipment/list/model/demoAdapter.ts`                     |
| Columns (+ sorting)        | `src/features/equipment/list/columns/equipmentColumns.tsx`             |
| Page                       | `src/features/equipment/list/components/EquipmentPage.tsx`             |
| Route                      | `src/app/router/AppRoutes.tsx` (`/equipment`; detail link added later) |

- **Status copied, never derived.** Equipment status is the stored `EquipmentStatus` — never
  inferred from maintenance dates, QC, work counts, the wall clock, or missing data. The
  attention set (`EQUIPMENT_ATTENTION_STATUSES` = offline/warning/maintenance) mirrors the
  Operations Dashboard's canonical definition; a model test guards against drift. Do not label
  online equipment "available"/"ready"/"safe", and do not add readiness scoring.
- **Stored-only maintenance dates.** The maintenance column shows the stored record count + the
  latest record's type + **stored** status (a stored `overdue` is shown verbatim) + stored date.
  Do **not** compute overdue/due-soon/days-until/next-service or compare any date to
  `Date.now`/`DEMO_TODAY`. (The dataset stores no install/commission date, so the optional "Last
  serviced" column uses the stored `Equipment.lastMaintenanceAt`.)
- **Relationship-derived counts.** QC-run and work-item counts come from stored relationships
  (active work = `ACTIVE_WORK_ITEM_STATUSES`). They are counts, not utilization/workload. No
  patient/order/specimen/result-value data is projected. Required department/facility/
  organization links throw `EquipmentListModelError`.
- **Table.** Reuses the shared `DataTable`. Equipment + Status pinned; Facility + Last serviced
  hidden by default (column visibility, local only). Counts sort numerically; status by the
  canonical order; dates by stored epoch; each with a stable id tie-break. Default order is
  attention-first display ordering — **not** a readiness priority. Rows are non-clickable and the
  id is **not** a link until the detail route (`/equipment/:equipmentId`) exists — that is where
  the future per-equipment link belongs (wrap the Equipment cell's id in a `Link`).
- **Filters + URL.** Search matches identity + placement only (never patient/result data).
  Params: `q`/`status`/`department`/`facility`/`manufacturer`/`maintenance`/`qc`; invalid values
  fall back; Clear preserves unrelated params. **Serial numbers:** demo serials are simple
  alphanumerics; when connecting real data, URL-encode serial-number search values (they may hold
  `/`, spaces, or reserved characters) and treat them as opaque identifiers.
- **Where real instrument services belong.** Reimplement `equipmentListSource()` in
  `list/model/demoAdapter.ts` from governed endpoints; keep calling `buildEquipmentListModel`.
  Instrument **connect/disconnect/restart/lockout, calibration, maintenance scheduling, status
  changes, telemetry, and readiness/uptime/utilization computation** are separate governed
  services — never this adapter or these components.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Equipment Registry to governed
> equipment, facility, department, maintenance, QC-run, and work-item APIs. Preserve canonical
> stored statuses, accessible URL filters, stable display ordering, stored-only maintenance
> dates, relationship-derived counts, and reusable DataTable behavior. Replace only the demo
> adapter. Do not infer readiness, calculate uptime or overdue maintenance, connect to
> instruments, change equipment state, or add calibration/control actions unless separately
> specified, operationally governed, authorized, secured, validated, tested, monitored, and
> documented."_ → reimplement `equipmentListSource()` in `list/model/demoAdapter.ts`; leave the
> stored-status rule, attention set, count derivation, sorting/filter logic, and disclaimers
> untouched.

## Equipment Detail (`/equipment/:equipmentId`)

A **read-only** detail of ONE stored fictional equipment item with URL-driven Overview /
Maintenance tabs. It connects to no instrument, calculates no readiness, and performs no
maintenance action.

| Concern                 | File                                                                       |
| ----------------------- | -------------------------------------------------------------------------- |
| Shared status source    | `src/features/equipment/shared/equipmentStatus.ts`                         |
| Lookup + builder        | `src/features/equipment/detail/model/buildEquipmentDetailModel.ts`         |
| Maintenance activity    | `src/features/equipment/detail/model/maintenanceActivity.ts`               |
| Demo adapter            | `src/features/equipment/detail/model/demoAdapter.ts`                       |
| Page (+ tabs/not-found) | `src/features/equipment/detail/components/EquipmentDetailsPage.tsx`        |
| Route                   | `src/app/router/AppRoutes.tsx` (`/equipment/:equipmentId`, after the list) |

- **Route order + entry points.** Registered after the static `/equipment`. The Registry's
  equipment name links here (rows stay non-clickable). Two optional navigation-only links point
  here from where equipment already appears — QC Run Detail and Work-item Detail — as plain route
  strings (no cross-feature imports; those features' models/tests are unchanged). To add a future
  per-equipment link elsewhere, point a `Link` at `/equipment/${equipmentId}`.
- **Tabs.** `?tab=overview` (default, omitted) / `?tab=maintenance`; invalid → Overview; unrelated
  params preserved; back/forward restores. One tablist via the shared `Tabs` (ARIA + keyboard).
- **Lookup, never fabrication.** `buildEquipmentDetailLookup` returns `found`/`not-found`; an unknown
  id renders "Equipment not found". A broken required relationship throws
  `EquipmentDetailModelError` (caught → "Equipment details are unavailable"). Maintenance/QC/work may
  be empty.
- **Stored dates, independent of status.** `lastMaintenanceAt`/`nextMaintenanceAt` are the stored
  equipment fields shown verbatim (never recomputed from records or compared to the clock); each
  maintenance record's status is stored (a stored `overdue` shown verbatim, labelled "Stored
  status"). Do **not** compute overdue/due-soon/days-until or surface `lastCommunicationAt` as a live
  indicator. Do not add readiness/uptime/utilization.
- **Maintenance activity.** `deriveMaintenanceActivity` emits Scheduled/Completed events from stored
  dates only — no "Started" (the schema has no start timestamp) and no `overdue` event. It is a
  presentation over stored timestamps — **not an audit log or live service record** (caveat shown).
  If a future schema adds a `startedAt`, add a Started event there.
- **Staff wording.** The performer is projected only from a stored `performedById`/
  `performedByDisplay` (name + role, "stored maintenance context") — never "certified/authorized/
  approved by", "responsible engineer", or "currently assigned"; no contacts/bio/schedule.
- **Where real instrument/maintenance services belong.** Reimplement `equipmentDetailSource()` in
  `detail/model/demoAdapter.ts` from governed endpoints; keep calling `buildEquipmentDetailLookup`.
  Instrument connect/disconnect/restart/lockout, calibration, maintenance scheduling/start/complete/
  cancel, status changes, telemetry, and readiness/uptime computation are separate governed services
  — never this adapter or these components.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Equipment Detail feature to governed
> equipment, maintenance, QC-run, work-item, department, facility, and staff APIs. Preserve canonical
> stored statuses, accessible URL-driven tabs, stored-only maintenance dates, explicit missing
> states, privacy-conscious staff projection, and deterministic maintenance history. Replace only the
> demo adapter. Do not infer readiness, calculate overdue maintenance or uptime, connect to
> instruments, change equipment state, or add scheduling/calibration/service actions unless
> separately specified, operationally governed, authorized, secured, validated, tested, monitored,
> and documented."_ → reimplement `equipmentDetailSource()` in `detail/model/demoAdapter.ts`; leave
> the lookup, stored-only projection, maintenance activity, and disclaimers untouched.

## Inventory Registry (`/inventory`)

A **read-only** registry of the stored fictional inventory items with placement, stored status,
stored quantity, and stored reagent-lot context. It calculates no replenishment/low-stock/expiry/
days-of-supply/value and performs no purchasing or stock action.

| Concern                 | File                                                                       |
| ----------------------- | -------------------------------------------------------------------------- |
| Model (item-centered)   | `src/features/inventory/list/model/buildInventoryListModel.ts`             |
| Filters + URL + summary | `src/features/inventory/list/model/filters.ts`                             |
| Demo adapter            | `src/features/inventory/list/model/demoAdapter.ts`                         |
| Columns (+ sorting)     | `src/features/inventory/list/columns/inventoryColumns.tsx`                 |
| Page                    | `src/features/inventory/list/components/InventoryPage.tsx`                 |
| Route                   | `src/app/router/AppRoutes.tsx` (`/inventory`; item/lot detail added later) |

- **Status copied, never derived.** Item status is the stored `InventoryStatus` (in-stock /
  low-stock / expiring / expired / out-of-stock / quarantined) — never inferred from quantity,
  reorder level, lot expiry, lot status, the wall clock, or the number of lots.
  `INVENTORY_ATTENTION_STATUSES` = every non-in-stock status. Do not add low-stock/expiry derivation.
- **Quantity + expiration are stored, shown independently.** Quantity and reorder level are never
  subtracted, thresholded, or turned into a reorder amount; the nearest expiration is the stored
  earliest lot `expiresAt` date shown as-is (never expired/expiring/days-remaining, never compared to
  `Date.now`/`DEMO_TODAY`). The shared status badge surfaces the canonical status _description_ (e.g.
  "Below reorder point.") — that is stored status metadata, not a per-item computation.
- **Relationships.** Facility is required (a broken link throws `InventoryListModelError`); the
  department is optional (central stock stores none → `null`). Reagent-lot count/status distribution
  and manufacturer context come from the item's stored `reagentLotIds` (manufacturers = distinct
  manufacturers of the item's stored lots, never invented by name/code matching). No patient/order/
  specimen/work/result-value data.
- **Table.** Reuses the shared `DataTable`. Inventory item + Status pinned; Manufacturer + Latest
  received/opened hidden by default. Quantity + lot count sort numerically; status by the canonical
  order; dates by stored epoch; each with a stable id tie-break. Default order is attention-first
  display ordering — **not** a purchasing priority. Rows are non-clickable and the id/name is **not**
  a link until the future item/lot detail exists — that is where the future per-item/lot link belongs.
- **Filters + URL.** Search matches identity + placement + the item's stored lot manufacturers only
  (never patient/result data). Params: `q`/`status`/`category`/`department`/`facility`/`supplier`/
  `lots`; invalid values fall back; Clear preserves unrelated params. **Identifiers:** demo codes/lot
  numbers are simple alphanumerics; when connecting real data, URL-encode supplier-catalog and
  lot-identifier search values (they may hold `/`, spaces, or reserved characters) and treat them as
  opaque identifiers.
- **Where real inventory services belong.** Reimplement `inventoryListSource()` in
  `list/model/demoAdapter.ts` from governed endpoints; keep calling `buildInventoryListModel`.
  Purchasing/reorder, receiving, quantity adjustment, transfer, discard, lot activation/quarantine/
  release, barcode scanning, and low-stock/expiry/days-of-supply/value computation are separate
  governed services — never this adapter or these components.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Inventory Registry to governed
> inventory-item, reagent-lot, facility, department, supplier, and catalog APIs. Preserve canonical
> stored statuses, accessible URL filters, stable display ordering, stored-only quantity and
> expiration context, explicit optional relationships, and reusable DataTable behavior. Replace only
> the demo adapter. Do not derive low-stock or expiry status, calculate reorder quantities, determine
> lot suitability, scan inventory, or add purchasing/adjustment/transfer actions unless separately
> specified, operationally governed, authorized, secured, validated, tested, monitored, and
> documented."_ → reimplement `inventoryListSource()` in `list/model/demoAdapter.ts`; leave the
> stored-status rule, attention set, quantity/expiration boundary, sorting/filter logic, and
> disclaimers untouched.

## Reagents & Supplies Browser (`/inventory/items`)

A **read-only master-detail** browser of the stored fictional inventory items + reagent lots. It
**complements** the operational `/inventory` registry rather than duplicating it: the registry is a
dense sortable/paginated table for scanning all stock; this browser is a select-an-item experience
emphasizing one item's identity, storage, and stored reagent-lot relationships. No stock calculation
or purchasing/stock action.

| Concern                   | File                                                                          |
| ------------------------- | ----------------------------------------------------------------------------- |
| Shared status source      | `src/features/inventory/shared/inventoryStatus.ts`                            |
| Model (item + lots)       | `src/features/inventory/items/model/buildInventoryItemsModel.ts`              |
| Filters + URL + selection | `src/features/inventory/items/model/filters.ts`                               |
| Demo adapter              | `src/features/inventory/items/model/demoAdapter.ts`                           |
| Page (master-detail)      | `src/features/inventory/items/components/InventoryItemsPage.tsx`              |
| Route                     | `src/app/router/AppRoutes.tsx` (`/inventory/items`, static; lot detail later) |

- **Registry vs Browser.** Keep `/inventory` as the dense operational table and `/inventory/items` as
  the master-detail browser; do not merge them. The registry links here via "Browse reagents &
  supplies"; the browser links back via "Back to Inventory".
- **URL selection + tabs.** The selection is `?item=INV-DEMO-…` (resolved against the full item set so
  it survives filter changes; an unknown id clears it — never fabricated). The detail's
  `?tab=overview` (default, omitted) / `?tab=lots` drives the shared `Tabs` (invalid → Overview;
  unrelated params preserved; back/forward restores). Browser entries are real `<button aria-current>`
  with descriptive names + a visible "Selected" marker (never color alone).
- **Stored-only, never derived.** Item + lot statuses, quantity, reorder level, and unit are copied
  verbatim; lots are ordered by canonical status → stored expiry → id; the earliest expiration is the
  stored earliest-lot date. Do **not** derive low-stock/expiry/reorder/suitability/usable-quantity/
  value or compare any date to `Date.now`/`DEMO_TODAY`. The department is optional — an item with none
  renders "Central stock". Manufacturer context comes only through the item's stored `reagentLotIds`.
- **Lots tab.** Non-clickable cards; lot ids are **not** links until the `/inventory/lots/:lotId`
  detail exists — that is where the future per-lot link belongs. No activate/quarantine/release/
  receive/consume/transfer/discard/adjust/print/scan controls.
- **Where real inventory services belong.** Reimplement `inventoryItemsSource()` in
  `items/model/demoAdapter.ts` from governed endpoints; keep calling `buildInventoryItemsModel`.
  Purchasing/reorder, receiving, adjustment, transfer, discard, lot activation/quarantine/release,
  scanning, and low-stock/expiry/suitability computation are separate governed services — never this
  adapter or these components.

> **Example prompt for an AI assistant:** _"Connect the LabFlow Reagents & Supplies Browser to
> governed inventory-item, reagent-lot, facility, department, manufacturer, and catalog APIs. Preserve
> accessible URL-driven selection and tabs, canonical stored statuses, central-stock handling,
> stored-only quantities and dates, explicit optional relationships, and clear empty/error states.
> Replace only the demo adapter. Do not derive stock or expiry status, calculate replenishment or lot
> suitability, scan inventory, or add receiving/purchasing/adjustment/transfer actions unless
> separately specified, operationally governed, authorized, secured, validated, tested, monitored, and
> documented."_ → reimplement `inventoryItemsSource()` in `items/model/demoAdapter.ts`; leave the
> shared status source, stored-only projection, selection/tab logic, and disclaimers untouched.

## Navigation & routing

The navigation information architecture lives in one typed file:
`src/app/navigation/navigation.ts`.

**Add a navigation entry / route:** add a `NavItem` to the appropriate group in
`NAV_GROUPS` (`path`, `label`, `description`, `icon`, `group`). The sidebar,
mobile drawer, breadcrumbs, and a working placeholder route are generated from
it — no other edits needed. See `docs/ARCHITECTURE.md` for the details.

## Sidebar preference

The desktop sidebar's expanded/collapsed choice persists to `localStorage` under
`labflow-sidebar-collapsed` via `src/app/shell/sidebarPreference.ts`. Invalid or
unavailable storage falls back to expanded without breaking layout. This state is
desktop-only and does not affect the mobile drawer.

## Responsive navigation behavior

The permanent sidebar appears at the **`lg` breakpoint (1024px) and up**. Below
that — including tablet widths (768–1023px) — navigation is delivered through the
modal drawer opened from the header's menu button. This single, stable breakpoint
avoids an awkward in-between state and keeps tablet layouts predictable. The
content frame uses `min-w-0` so future dense tables manage their own horizontal
scroll without forcing the whole viewport to overflow.
