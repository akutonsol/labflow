# LabFlow — Implementation Roadmap & Pattern Inventory

Governs how the frozen blueprint is built after Phase 0E. **No code is written in
this phase.** Every phase ends with the standard quality gate: `npm run verify`
green, scans clean (raw-color / forbidden-brand / private-ref / network), and no
regression of prior tests.

## Reusable UI pattern inventory

Patterns shared across modules. "Central" = build once in `src/components/*` with
tests; reuse everywhere. All patterns: semantic tokens only, light/dark, visible
focus, keyboard operable, never color-only for meaning.

| Pattern                      | Used by                             | Central?               | Accessibility                                             | Mobile                                   | Phase          |
| ---------------------------- | ----------------------------------- | ---------------------- | --------------------------------------------------------- | ---------------------------------------- | -------------- |
| KPI card                     | Dashboard, QC, Inventory, Analytics | Yes                    | labelled figure; text + trend glyph                       | 5-up→2-up→1-up                           | 1              |
| Chart panel                  | Dashboard, QC, Analytics            | Yes (Recharts wrapper) | title/desc, table fallback summary, non-color series cues | stacks full-width, scroll if needed      | 1              |
| Filter bar                   | all list screens                    | Yes                    | grouped controls, labels, clear-all                       | collapses to a filter button/sheet       | 1              |
| Search field                 | lists, catalog                      | Yes                    | labelled input, results announced                         | full-width                               | 1              |
| Data table                   | most list/detail screens            | Yes                    | `<table>` semantics, sortable `aria-sort`, caption        | horizontal scroll inside `min-w-0` frame | 1              |
| Column visibility control    | data-dense tables                   | Yes                    | menu with checkboxes, persisted                           | hidden on small; sensible defaults       | 1              |
| Sorting                      | data tables                         | Yes                    | `aria-sort`, keyboard toggle                              | same                                     | 1              |
| Pagination                   | long lists                          | Yes                    | labelled nav, current page `aria-current`                 | compact controls                         | 1              |
| Status badge (`StatusBadge`) | everywhere                          | Yes                    | label + dot/icon, not color-only                          | wraps                                    | 1              |
| Priority badge               | orders, work queues                 | Yes                    | label + icon (STAT emphasis)                              | wraps                                    | 1              |
| Entity header                | all detail screens                  | Yes                    | one `<h1>`, id, key meta, actions                         | stacks                                   | 1              |
| Metadata grid                | detail screens                      | Yes                    | `<dl>` semantics                                          | 1-column                                 | 1              |
| Timeline                     | specimen/order/equipment detail     | Yes                    | ordered list, time semantics                              | vertical                                 | 1              |
| Tabs                         | detail & multi-view screens         | Yes                    | ARIA tabs, arrow-key roving                               | scrollable tablist                       | 1              |
| Side panel                   | accessioning, work item, details    | Yes                    | focus mgmt, Escape, labelled                              | full-screen sheet                        | 1              |
| Confirmation dialog          | presentation actions                | Yes                    | modal focus trap, Escape, labelled                        | centered sheet                           | 1              |
| Form field                   | create order, settings, auth        | Yes                    | label/description/error assoc, RHF + Zod                  | full-width                               | 1              |
| Date-range control           | dashboard, analytics                | Yes                    | labelled, keyboard, presets                               | sheet on mobile                          | 1 (basic) / 10 |
| Empty state                  | all lists/panels                    | Yes                    | heading + guidance, no dead ends                          | centered                                 | 1              |
| Loading skeleton             | async-styled areas                  | Yes                    | `aria-busy`, reduced-motion respect                       | matches layout                           | 1              |
| Error state                  | all data areas                      | Yes                    | message + retry affordance                                | centered                                 | 1              |
| Report preview               | released report                     | Yes                    | print semantics, one `<h1>`                               | scales down                              | 6              |
| Print treatment              | report preview                      | Yes                    | `@media print`, hide chrome                               | n/a                                      | 6              |

> These are **demonstration** patterns; all data comes from fixtures and any
> "action" (verify, adjust, save) is presentation-only unless noted.

## Phase sequencing

Each phase is broken into commit-sized units. Dependencies flow downward; Phase 1
primitives underpin everything.

### Phase 1 — Shared domain & data-display foundation

- Commits: (a) domain types + workflow-state maps + fixtures/repositories;
  (b) `StatusBadge`/priority badge + interpretation/exception indicators;
  (c) DataTable (sort/paginate/column-visibility) + FilterBar/SearchField;
  (d) EntityHeader/MetadataGrid/Tabs/SidePanel/Timeline; (e) ChartPanel wrapper +
  KPI card; (f) EmptyState/Skeleton/ErrorState + `/foundation` states section;
  (g) breadcrumb extension for detail routes.
- **Shared primitives required first:** all of the above (blocks Phases 2–11).
- **High-risk:** DataTable a11y + responsive scroll; Tabs/SidePanel focus mgmt.
- Quality gate: primitives tested in isolation before any screen uses them.

### Phase 2 — Operations dashboard (`/dashboard`)

- Depends on: Phase 1 (KPI card, chart panel, tables, badges, fixtures).
- **2A — Data model (done):** pure, deterministic aggregation layer in
  `src/features/operations-dashboard/model/` (5 KPIs, 3 visualization series, 4
  attention lists) built from the fixtures via dependency injection. No UI, no
  route, no dependencies. Frozen definitions live in PRODUCT_SPEC.md §5.4; the
  model is Zod-free and not imported by any route, so the bundle is unchanged.
- **2A.1 — Fixture rebalance (done):** the aggregations exposed an unhealthy
  fictional story, so the **demo fixtures** (not the formulas) were re-authored
  to a busy-but-healthy profile with a deterministic operational-balance checker.
  See DEMO_DATA.md "Northstar's intended operational profile".
- **2B — UI (done):** five KPI cards, three Recharts visualizations, and four
  attention panels at a lazy-loaded `/dashboard`, consuming the 2A
  `OperationsDashboardModel` through narrow view-model props. Generic chart
  primitives live in `src/components/charts/`; Recharts is isolated to the
  dashboard chunk; Zod stays out of the browser. See ARCHITECTURE.md
  "Operations Overview dashboard UI".
- High-risk: aggregation correctness (must match module lists) — mitigated in 2A
  by exact, unit-tested definitions and a Northstar integration test.

### Phase 3 — Orders & test catalog

- Depends on: Phase 1. Commits: Order List; Order Details; Create Order (RHF+Zod);
  Test Catalog Browser (optional).
- **3A — Order list (done):** the filterable orders list at a lazy `/orders`,
  built on the shared DataTable/filter primitives with a URL-synced filter
  contract (`?q&status&priority&site`), privacy-conscious rows, and a
  model → adapter → UI boundary. It is the reference customization example (see
  CUSTOMIZATION.md "Orders list").
- **3B — Order details (done):** a read-only `/orders/:orderId` (lazy, dynamic)
  with Overview/Tests/Specimens/Activity tabs (`?tab=` synced), a derived
  activity timeline, a privacy-conscious patient summary, dynamic breadcrumbs,
  and list → detail links. Added generic `Tabs`/`DescriptionList` primitives. No
  create/edit/cancel/transition behavior.
- **3B.1 — Activity usability (done):** presentation-only category filtering +
  progressive disclosure (latest 20, "show all N") on the Activity tab; the
  derived timeline model is unchanged and complete.
- **3C — Create order (done):** an interactive, **presentation-only** four-step
  workflow at a lazy `/orders/new` (React Hook Form + Zod), with reusable form
  primitives (`components/forms/*`) and a generic `Stepper`. Completing it saves
  nothing — no dataset mutation, Orders-list entry, storage, network request, or
  invented id — and says so plainly. Zod/RHF are isolated to the create chunk. See
  CUSTOMIZATION.md "Create order".
- **3D — Test catalog browser (done):** a **read-only** browser at a lazy
  `/orders/test-catalog` with Tests/Panels views (URL-synced `?view`), URL-synced
  filters (`?q&department&resultKind`) and test selection (`?test`), an in-page
  detail panel, reference-range presentation, and a native-`<details>` panel
  browser. Configures/persists nothing; no Zod/RHF/Recharts in its chunk (reuses
  the shared TanStack `data` chunk). See CUSTOMIZATION.md "Test catalog".

### Phase 4 — Specimens & accessioning

- Commits: Specimen List; Accessioning Workspace; Specimen Details + Timeline tab.
- **4A — Specimen list (done):** a **read-only** filterable list at a lazy
  `/specimens` on the shared DataTable/filter primitives, with a URL-synced
  filter contract (`?q&status&department&integrity&priority`), a stored-status
  operational summary, a demonstration default order (priority → status attention
  → oldest operational time → id), privacy-conscious rows, order-detail links, and
  a model → adapter → UI boundary. No accessioning, transitions, or mutation; no
  `/specimens/:specimenId` yet. No Zod/RHF/Recharts in its chunk (reuses the
  shared TanStack `data` chunk). See CUSTOMIZATION.md "Specimen list".
- **4B — Accessioning workspace (done):** an interactive, **presentation-only**
  master-detail demonstration at a lazy `/specimens/accessioning` — a grouped
  queue (Ready/Incoming/Other; rejected + completed excluded) + a selected-specimen
  workspace with a local, non-persistent form (pure validator, no RHF/Zod) and a
  two-stage review → completion. URL-synced `?q&queue&priority&department&specimen`.
  Completing it saves nothing (dataset byte-identical; no status/accession/aliquot/
  network/storage change, proven by a behavioral test). No Zod/RHF/Recharts/TanStack
  in its chunk. See CUSTOMIZATION.md "Accessioning workspace".
- **4C — Specimen detail (done):** a **read-only** record at a lazy dynamic
  `/specimens/:specimenId` with URL-driven tabs (Overview / Tests & work /
  Aliquots / Activity, `?tab=`), a found/not-found/model-error contract, and a
  deterministic derived activity timeline (stored timestamps only, newest-first,
  progressive disclosure, no audit-trail claim). Result **values/ranges/
  interpretation are withheld** (workflow status only). The specimen list Accession
  and the accessioning panel now link here. No mutation; no Zod/RHF/Recharts/
  TanStack in its chunk. See CUSTOMIZATION.md "Specimen detail".

### Phase 5 — Work queues

- Commits: Unified Queue; Department Queue; Work-Item Details.
- **5A — Unified work queue (done):** a **read-only** queue at a lazy
  `/work-queues` projecting all 62 fictional work items across departments, on the
  shared DataTable/filter primitives, with a URL-synced filter contract
  (`?q&status&department&priority&exception&equipment&result`), a stored-status
  summary (queued/in-progress/completed/exception; documented status→bucket
  mapping), a demonstration default order (exception → priority → attention →
  time → id), privacy-conscious rows (no user attribution), result-value
  exclusion (workflow status only), and specimen/order detail links. No status
  transitions, assignment, or mutation; no Zod/RHF/Recharts in its chunk (reuses
  the shared TanStack `data` chunk). See CUSTOMIZATION.md "Unified work queue".
- **5B — Department work queue (done):** a **read-only**, department-scoped queue
  at the lazy, dynamic `/work-queues/:departmentId`. Reuses the Phase 5A internals
  (extracted into `work-queues/shared/`) — row model, filters, ordering, columns,
  table, filter bar — adding only the department page, a one-line lifecycle summary
  (Active/Awaiting review/Blocked/Completed sum to total; exception overlaps), a
  stored-fact department context panel, and its own demo adapter. Department is
  fixed by the route (no department select); the unified queue's Department column
  now links here. Unknown department → "Department not found" state; a broken
  required relationship throws `DepartmentQueueModelError` (caught by an error
  boundary). Route-collision-safe against the reserved 3-segment
  `work-queues/items/:workItemId` (Phase 5C). Same truthfulness/privacy envelope;
  code-split, reuses the shared `data` chunk, no Zod/RHF/Recharts. See
  CUSTOMIZATION.md "Department work queue".
- **5C — Work-item detail (done):** a **read-only** work-item detail experience at
  the lazy, dynamic 3-segment `/work-queues/items/:workItemId` (registered before
  the 2-segment department route so `items` is never a department id). Its own model
  (no queue-table dependency) resolves one work item's stored context — ordered
  test, specimen, order, fictional patient, routing, **optional** assigned staff
  (display name + role only, "Assigned staff in the fictional dataset" — never a
  performer/authorizer claim), **optional** equipment, and **optional** result
  workflow context. Four URL-driven tabs (Overview / Relationships / Result context
  / Activity); the Result context tab withholds values ("reserved for the Results
  module"); Activity is a deterministic stored-timestamp timeline with a
  not-an-audit-log caveat. Unknown id → "Work item not found"; broken required
  relationship → `WorkItemDetailModelError` (error boundary). The Work item column
  in **both** queue tables now links here. Code-split (~5.4 kB gzip), reuses the
  shared `data` chunk, no Zod/RHF/Recharts/TanStack. **Work Queues module complete.**
  See CUSTOMIZATION.md "Work-item detail".

### Phase 6 — Results & report preview

- Commits: Results Workspace; Result Detail (presentation verify/review);
  Critical-Results Queue; Released-Report Preview + print treatment.
- High-risk: presentation-only verify/release must read honestly (never implies real release).
- **6A — Results Registry (done):** a **read-only** registry at a lazy `/results`
  — the **first** surface authorized to display fictional `ResultValue` payloads.
  Renders numeric/textual/qualitative stored values via `LaboratoryValue`, the
  **stored** interpretation via `ResultInterpretationBadge` (non-color glyph; never
  derived), result workflow status, and related test/specimen/order/patient
  context, with optional stored entered-by/verified-by staff (name + role only). A
  reference range is shown only when stored AND demographically neutral, else
  "Reference range not displayed" (never invented, never a source of
  interpretation). URL-synced filters (`?q&status&interpretation&department&
priority&kind`; search excludes the result payload), a stored-status summary (six
  canonical-status buckets sum to total; flagged/critical overlapping subsets), a
  documented **Demonstration review order** (stored fields only), and
  specimen/order/work-item links. A visible non-alarmist demonstration-data notice.
  No entry/verify/release/amend/acknowledge/report actions; no derived
  interpretation, no range calculation; no Zod/RHF/Recharts in its chunk (reuses the
  shared `data` chunk). Result Detail, Critical-Results Queue, and Report Preview not
  yet built. See CUSTOMIZATION.md "Results Registry".
- **6B — Result Entry Workbench (done):** a **frontend-only** result-entry
  demonstration at the lazy, work-item-centered `/results/items/:workItemId`. It
  resolves one work item's stored context + existing result and steps through a local
  **draft → review → completion** flow that creates, edits, verifies, releases,
  amends, acknowledges, and persists **nothing** (the dataset stays byte-identical —
  proven by a full-interaction test). Accessioning-style: a pure model + pure
  validator + local React state, **no RHF, no Zod**. The value kind (numeric/textual/
  qualitative) is a keyboard-accessible radio group (switching clears the value;
  numeric blank ≠ zero; NaN/∞ rejected; qualitative is bounded plain text);
  interpretation is **always chosen explicitly** (never derived). An existing result
  shows a read-only "Stored fictional result" baseline and the draft is explicitly
  cloned from it; a no-result item starts an empty draft (no fabricated id). Accessible
  validation with a focusable error summary; an honest, non-persistent completion
  message. Registry Result id + Work-item Detail Result Context link here (nav-only).
  Code-split (~6.2 kB gzip), reuses the shared `data` + `forms` chunks, no
  RHF/Zod/Recharts. Critical-Results Queue and Report Preview not yet built. See
  CUSTOMIZATION.md "Result Entry Workbench".
- **6C — Critical Results workspace (done):** a specialized **read-only** master-detail
  workspace at the static, lazy `/results/critical` for the fictional results with a
  **stored** `critical-low`/`critical-high` interpretation (exactly two), plus a
  presentation-only acknowledgment demonstration. **Membership is decided by the stored
  interpretation only** — never from the value, range, test, or status (a non-critical
  record with an extreme value is excluded; removing ranges does not change membership).
  URL master-detail selection (`?result=`) + restrained filters (interpretation/
  department/status; **no search**, documented). The detail shows the stored value,
  interpretation glyph, status, timestamps, neutral reference range (else withheld), a
  "stored-flag not calculated" note, related links, and fictional attribution (name +
  role only). **Acknowledgment state is "not represented", never "unacknowledged"** —
  the dataset stores no acknowledgment/notification field. The acknowledgment demo
  (note + confirm → review → complete; pure validator, no RHF/Zod) records, notifies,
  and persists nothing — a full-interaction test asserts the dataset is byte-identical
  and fetch/localStorage/sessionStorage/Notification/sendBeacon are never called.
  Registry + Workbench link here (nav-only). Route-ordered before `results/items/…`.
  Code-split (~6.5 kB gzip), reuses the shared `data` + `forms` chunks. Released-Report
  Preview not yet built. See CUSTOMIZATION.md "Critical Results workspace".
- **6D — Order Result Report Preview (done):** an order-centered, read-only,
  print-optimized preview at the lazy `/results/reports/:orderId`. It groups an order's
  stored results by specimen and shows one of three **truthful** states: stored `Report`
  metadata (10 orders have one), a labelled derived preview (order has results but no
  Report — none is fabricated), or an honest empty state (no results). A permanent
  DEMONSTRATION — NOT FOR CLINICAL USE watermark + fictional-data/not-for-clinical-use
  disclaimers; privacy-conscious patient projection (no DOB/sex/MRN/contact/diagnosis/
  clinicalNote); stored value/interpretation/status; neutral reference range (else
  withheld); unreleased results shown honestly with a section notice; no signature/
  accreditation/CLIA/license/QR/barcode. "Print preview" opens the browser's own dialog
  only on click (no auto-print, no PDF/download/file). Scoped `@media print` CSS in
  `app.css` prints only the report document (shell/toolbar hidden). A behavioral test
  proves `window.print` fires exactly once after activation, never on render, and that
  the dataset stays byte-identical with no fetch/storage/Notification/sendBeacon.
  Registry/Workbench/Critical link here (nav-only, "Report preview"). Route-ordered after
  `results/critical` + `results/items/…`. Code-split (~5.2 kB gzip), reuses the shared
  `data` chunk, no PDF/print/RHF/Zod/Recharts. **Results module complete.** See
  CUSTOMIZATION.md "Order Result Report Preview".

### Phase 7 — Quality control & equipment

- Commits: QC Overview; QC Runs; QC Run Details (Levey-Jennings); Control-Lot
  (optional); Equipment List; Equipment Details + Maintenance tab.
- High-risk: a QC surface must never look like it evaluates control rules or gates
  patient testing — status/warnings are stored, never calculated, and there are no
  approve/reject/rerun/acknowledge/calibrate/lockout actions.
- **7A — Quality Control Overview (done):** a **read-only** QC operations overview at
  the lazy `/quality-control` that presents stored fictional QC runs with their
  control-lot and equipment context. It calculates **no** control limits/means/SDs,
  evaluates **no** Westgard/QC rules, and offers **no** QC/equipment action — every
  status and `warningText` is authored, stored data shown verbatim (a test proves an
  extreme injected `observedValue` changes neither status nor attention). Attention
  membership is exactly the stored set `{warning, failed, under-review}`. Because the
  data has one measured point per series and a `targetDisplay` _string_ (not numeric
  limits), a trend/Levey-Jennings plot is not supported — the chart is instead a
  stored-QC-status **distribution donut** (shared `charts-` chunk, honest note, table
  fallback), never a fabricated trend. URL-synced filters (department/status/test/
  equipment/lot, AND, invalid→`all`, Clear preserves unrelated params); a stored-status
  summary; a control-lot section with stored status + **expiry date** (no wall-clock
  "days remaining"); a recent-runs table with **no** row links (Run Detail not built).
  **No** patient/order/specimen/result data (asserted against DOM + serialized model);
  no side effects (fetch/localStorage spied, dataset byte-identical). Required links
  (equipment/department/lot) throw `QualityControlOverviewModelError`; the optional test
  projects `null` when absent. Code-split (~5.4 kB gzip), reuses the shared `data` +
  `charts-` chunks, no RHF/Zod. QC Runs, Run Details, and Control-Lot detail not yet
  built. See CUSTOMIZATION.md "Quality Control Overview".
- **7B — Quality Control Runs Registry (done):** a **read-only** registry at the lazy,
  static `/quality-control/runs` listing **all** stored fictional QC runs on the shared
  accessible DataTable. Status/measurements/target/warnings are stored data shown verbatim
  — **no** control-limit/mean/SD calculation, Westgard/QC-rule evaluation, or QC/equipment/
  lot action; the target string is never parsed into bounds (a test proves an extreme
  `observedValue` changes neither status nor attention). `QC_ATTENTION_STATUSES` + the
  lifecycle order were extracted to `quality-control/shared/` so the overview and registry
  share one canonical source (no duplication). 10 columns (QC run + Status pinned;
  Department + Timing hidden by default); observed values sort **numerically**, status by
  lifecycle order, timing by stored epoch, all with a stable run-id tie-break; newest-first
  default; rows non-clickable and the run id is **not** a link (detail route not built).
  URL-synced search + filters (`q`/`status`/`department`/`test`/`equipment`/`lot`/
  `attention`, AND, invalid→fallback, Clear preserves unrelated params). Required equipment/
  department/lot/facility/organization links throw `QualityControlRunsModelError`; the test
  definition and the reviewer (staff name + role, only from a stored `reviewedById`, never
  from `reviewedAt`) stay optional. **No** patient/order/specimen/result/work-item data;
  no side effects (fetch/localStorage spied, dataset byte-identical). Entry points: the
  overview header's navigation-only "View QC runs" action + the registry's "Back to Quality
  Control" link (the overview's chart/summary/filters/attention/recent-runs/lots unchanged).
  Code-split (~5.5 kB gzip), reuses the shared `data` (TanStack) chunk, no Recharts/RHF/Zod;
  the overview's `charts-` chunk is untouched. QC Run Detail and Control-Lot overview not yet
  built. See CUSTOMIZATION.md "Quality Control Runs Registry".
- **7C — Quality Control Run Detail (done):** a **read-only** detail of ONE stored fictional
  QC run at the dynamic, lazy `/quality-control/runs/:qcRunId`. It explains a run without
  calculating control rules, deriving acceptance, or offering any QC action (the inventory's
  "vs limits / Levey-Jennings" is deliberately narrowed — same route, no chart). A discriminated
  `found`/`not-found` lookup renders "QC run not found" for an unknown id (never a fabricated
  run); a broken required relationship throws `QualityControlRunDetailModelError` (caught →
  "QC run details are unavailable"). Sections: **A** QC measurement (stored `observedValue`/
  `targetDisplay`/status shown as independent facts — "does not calculate the status"; a test
  proves an extreme value, impossible target, offline equipment, and expired lot all leave the
  status unchanged); **D** review context (fictional reviewer name + role + `reviewedAt` from a
  stored `reviewedById` only — never approver/authorizer/signer, never inferred from
  `reviewedAt`; else "not represented"); **B** test + control lot (optional test → "Test not
  specified"; stored lot status + **expiry date**, no days-remaining); **C** equipment + routing
  (stored status, fictional model/serial, department/facility/organization — no inferred
  connectivity/readiness). Activity is derived **only** from stored timestamps (Scheduled/
  Started/Completed/Reviewed; Reviewed needs `reviewedById`+`reviewedAt`), ≤4 events, newest
  first, with the visible caveat "It is not an audit log." Entry points: the Registry run-id
  Link + the Overview attention/recent run-id Links (rows/cards stay non-clickable); the detail
  header carries "Back to QC runs" + "Quality Control overview". **No** patient/order/specimen/
  result/work-item data; no side effects (asserted). Code-split (~5 kB gzip), no TanStack/
  Recharts/RHF/Zod. **Quality Control module complete** (7A · 7B · 7C). Control-Lot overview
  (optional) not built. See CUSTOMIZATION.md "Quality Control Run Detail".
- **8A — Equipment Registry (done):** a **read-only** registry at the lazy `/equipment` listing
  the 8 stored fictional instruments on the shared accessible DataTable. Status is the stored
  `EquipmentStatus` shown verbatim — **never** derived from maintenance dates, QC, work counts,
  the wall clock, or missing data; the attention set (offline/warning/maintenance) mirrors the
  Operations Dashboard's canonical definition (a model test guards the drift). Maintenance context
  is stored-only (record count + latest record type/**stored** status/date — a stored `overdue` is
  shown verbatim); there is **no** overdue/due-soon/days-until calculation and no date is compared
  to the clock (a test proves an ancient service date leaves status unchanged and synthesizes no
  overdue field). QC-run and work-item counts (active = non-terminal, non-blocked canonical
  statuses) come from stored relationships — counts, not utilization. 9 columns (Equipment + Status
  pinned; Facility + Last serviced hidden by default); counts sort numerically, status by canonical
  order, dates by stored epoch, all with a stable id tie-break; **default order = attention-first
  display ordering, not a readiness priority**; rows non-clickable and the id is not a link (detail
  not built). URL-synced search + filters (`q`/`status`/`department`/`facility`/`manufacturer`/
  `maintenance`/`qc`). Required department/facility/organization links throw
  `EquipmentListModelError`. **No** patient/order/specimen/result-value data; **no** instrument
  control (connect/restart/calibrate/service/schedule/lockout); no side effects (fetch/localStorage
  spied, dataset byte-identical). The `/equipment` placeholder is replaced; the shell
  breadcrumb-placeholder test moved to `/inventory`. Code-split (~5 kB gzip), reuses the shared
  `data` (TanStack) chunk, no Recharts/RHF/Zod/telemetry. Equipment Detail (+ maintenance tab) not
  yet built. See CUSTOMIZATION.md "Equipment Registry".
- **8B — Equipment Detail (done):** a **read-only** detail of ONE stored fictional equipment item at
  the dynamic, lazy `/equipment/:equipmentId` with URL-driven **Overview** / **Maintenance** tabs. It
  connects to no instrument, calculates no readiness/uptime/utilization, and performs no maintenance
  action. A `found`/`not-found` lookup renders "Equipment not found" for an unknown id (never
  fabricated); a broken required relationship throws `EquipmentDetailModelError` (caught → "Equipment
  details are unavailable"). **Overview:** identity, placement, maintenance context (stored
  `lastMaintenanceAt`/`nextMaintenanceAt` verbatim — no due/overdue conclusion — + a tab switch), QC
  context (stored run count + stored-status distribution + attention + latest run), work context
  (stored count + distribution + active). **Maintenance:** every stored `MaintenanceRecord` (newest
  first) with type + **stored** status ("Stored status", `overdue` verbatim) + dates + notes +
  performer (name/role only from a stored `performedById`), plus a `MaintenanceTimeline` deriving
  Scheduled/Completed events from stored dates only (no "Started" — the schema has no start
  timestamp; documented) with a "not an audit log or live service record" caveat. Date/status
  independence is tested (old date derives no overdue; maintenance `overdue` leaves equipment status
  unchanged; equipment dates are stored, not recomputed). `lastCommunicationAt` is **not** surfaced.
  Entry points: the Registry equipment-name Link + optional route-string links from QC Run Detail and
  Work-item Detail (no cross-feature imports; their models/tests unchanged). `EQUIPMENT_ATTENTION_
STATUSES`/`ACTIVE_WORK_ITEM_STATUSES`/`QC_ATTENTION_STATUSES` were extracted to `equipment/shared`.
  **No** patient/order/specimen/result-value data; **no** control/maintenance actions; no side
  effects. Code-split (~5 kB gzip), no TanStack/Recharts/RHF/Zod/telemetry. **Equipment module
  complete** (8A · 8B). See CUSTOMIZATION.md "Equipment Detail".

### Phase 8 — Inventory

- Commits: Inventory Overview; Reagents & Supplies (expiry/low-stock filters); Lot Details.
- High-risk: an inventory surface must never look like it calculates replenishment, low-stock,
  or expiry, or offers purchasing/stock actions — status/quantities/dates are stored, never
  computed, and there are no reorder/receive/adjust/transfer/scan/lot-state controls.
- **9A — Inventory Registry (done):** a **read-only** registry at the lazy `/inventory` listing the
  18 stored fictional inventory items on the shared accessible DataTable (the SCREEN_INVENTORY's
  aspirational "stock health" Overview is deliberately narrowed to a read-only registry — same route,
  no derived metrics). Item status is the stored `InventoryStatus` shown verbatim — **never** derived
  from quantity, reorder level, lot expiry, lot status, the wall clock, or lot count; the attention
  set is every non-in-stock status (5 items). Quantity + reorder level are shown independently (never
  subtracted or turned into a below-reorder flag); the nearest expiration is the stored earliest lot
  date shown as-is (no expired/expiring/days-remaining, no clock comparison) — a test proves an
  extreme quantity below a huge reorder level and an ancient lot expiry leave the stored status
  unchanged and synthesize no derived field. Reagent-lot count/status distribution + manufacturer
  context come from the item's stored `reagentLotIds`. Facility required (broken → throws
  `InventoryListModelError`); **department optional** (two central items store none). 9 columns
  (Inventory item + Status pinned; Manufacturer + received hidden by default); quantity/lot sort
  numerically, status by canonical order, dates by stored epoch, all with a stable id tie-break;
  **default order = attention-first display ordering, not a purchasing priority**; rows non-clickable
  and the id/name is not a link (detail not built). URL-synced search + filters (`q`/`status`/
  `category`/`department`/`facility`/`supplier`/`lots`). **No** patient/order/specimen/work/
  result-value data; **no** purchasing/stock action; no side effects. The `/inventory` placeholder is
  replaced; the shell breadcrumb-placeholder test moved to `/clients`. Code-split (~5 kB gzip), reuses
  the shared `data` (TanStack) chunk, no Recharts/RHF/Zod/barcode. Reagents & Supplies
  (`/inventory/items`) and Lot Details (`/inventory/lots/:lotId`) not yet built. See CUSTOMIZATION.md
  "Inventory Registry".
- **9B — Reagents & Supplies Browser (done):** a **read-only master-detail** browser at the static,
  lazy `/inventory/items` that **complements** the operational `/inventory` registry (a dense table)
  with a select-an-item experience emphasizing one item's identity, storage, and stored reagent-lot
  relationships. `INVENTORY_ATTENTION_STATUSES`/`INVENTORY_STATUS_ORDER`/`INVENTORY_CATEGORY_LABELS`
  were extracted to `inventory/shared` (the registry re-exports/imports them). Left = a list of
  selectable item buttons (`aria-current` + "Selected" marker, attention-first display order); right =
  the selected item with URL-driven **Overview** / **Reagent lots** tabs. Selection is `?item=`
  (resolved against the full set so it survives filter changes; unknown → cleared, never fabricated);
  tab is `?tab=lots` (invalid → Overview). Overview shows identity + quantity context ("Quantity,
  reorder level, and status are stored independently. This template does not calculate replenishment.")
  - storage ("Central stock" when the department is absent) + a stored lot summary. Reagent lots lists
    every stored lot (status/manufacturer/quantity/received/opened/expiry, ordered by canonical status →
    stored expiry → id) as non-clickable cards with **no** lot links (Lot Details not built) and **no**
    activate/quarantine/release/receive/consume/transfer/discard/adjust/print/scan controls. Item + lot
    statuses/quantities/dates are copied verbatim — a test proves an extreme quantity below reorder and
    an ancient lot expiry leave both statuses unchanged; no `Date.now`/`DEMO_TODAY` comparison. Facility
    required (broken → `InventoryItemsModelError`); department optional. **No** patient/order/specimen/
    work/result-value data; no side effects. Filters: search + category + status + department + lots
    (one/multiple/no); Clear preserves the selection + unrelated params. Registry gains a "Browse
    reagents & supplies" link; the browser carries "Back to Inventory". Code-split (~5 kB gzip); it uses
    a plain selectable list + shared `Tabs`/`DescriptionList`, **not** the TanStack DataTable, and no
    Recharts/RHF/Zod/barcode. Lot Details (`/inventory/lots/:lotId`) not yet built. See CUSTOMIZATION.md
    "Reagents & Supplies Browser".

### Phase 9 — Clients / providers / sites

- Commits: Client List; Client Details; Referring-Provider List; Collection-Site List.

### Phase 10 — Analytics

- Commits: Analytics shell + tabs; Turnaround; Volume; Quality; date-range control.

### Phase 11 — Settings & utility/auth

- Commits: Settings Home; Users & Roles; Facility Settings; Notification Prefs;
  Catalog/Reference-range config (optional); Sign-In; Forgot Password (standalone,
  presentation-only).

### Phase 12 — Marketplace polish, docs & packaging

- Commits: cross-screen QA; documentation completion; performance/bundle review;
  ThemeForest packaging per [THEMEFOREST_SCOPE.md](THEMEFOREST_SCOPE.md).

## Cross-cutting

- **Dependencies:** Phase 1 blocks all; Phase 2 wants representative fixtures from
  Phase 1; report preview (6) needs the entity/print patterns.
- **High-risk interactions:** table responsiveness, focus management (tabs, side
  panels, dialogs, drawer already done), chart accessibility, print CSS.
- **Optional features:** Test Catalog Browser, Control-Lot Overview, Test Catalog
  Configuration, Reference Ranges. Built only if schedule permits; their absence
  never breaks navigation.
- **Explicitly deferred (post-V1):** Collection & Routing Overview, Nonconformance
  Log, and any real backend/auth/integrations (see THEMEFOREST_SCOPE).
- **Quality gate before each next phase:** `npm run verify` green; scans clean;
  exactly one `<h1>` per route; no raw colors in components; presentation-only
  actions labeled; no new dependencies without explicit approval.
