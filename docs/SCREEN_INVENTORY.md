# LabFlow — Screen Inventory & Route Plan

Canonical Version 1 screen list. **34 required + 4 optional = 38 planned
screens**, plus **2 deferred**. Timeline/maintenance/analytics sub-views are
tabs of their parent screen (not separate screens); empty/loading/error are
embedded states demonstrated across screens and collected in `/foundation`.

**Legend** — Personas: Dir (Director), Sup (Supervisor), MLS, Acc (Accessioning),
QM (Quality Mgr), Inv (Inventory), Admin. V1: **R** required · **O** optional ·
**D** deferred. Patterns are defined in
[IMPLEMENTATION_ROADMAP.md](IMPLEMENTATION_ROADMAP.md#reusable-ui-pattern-inventory).

## 1. Dashboard — Phase 2

| Screen              | Route        | Persona  | V1  | Purpose & main info                                    | Interactions                   | Patterns                                                                      | Data                                      |
| ------------------- | ------------ | -------- | --- | ------------------------------------------------------ | ------------------------------ | ----------------------------------------------------------------------------- | ----------------------------------------- |
| Operations Overview | `/dashboard` | Dir, Sup | R   | KPIs, dept volume, TAT trend, priority/critical panels | filter range, drill to modules | KPI card, chart panel, data table, status/priority badge, empty/loading/error | specimens, work items, results, equipment |

## 2. Orders — Phase 3

| Screen               | Route                  | Persona    | V1  | Purpose & main info                                                         | Interactions                                                                                              | Patterns                                                                 | Data                                         |
| -------------------- | ---------------------- | ---------- | --- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------- |
| Order List           | `/orders`              | Acc, Sup   | R   | All orders: id, client, priority, status, dates                             | filter/sort/search, paginate, row → detail                                                                | data table, filter bar, status/priority badge, pagination                | orders, clients                              |
| Order Details        | `/orders/:orderId`     | Acc, Sup   | R   | Order + specimens + ordered tests + status                                  | tabs, open specimen, presentation-only cancel                                                             | entity header, metadata grid, tabs, side panel, timeline                 | orders, specimens, tests                     |
| Create Order         | `/orders/new`          | Acc        | R   | 4-step form to compose a demo order (**presentation only — saves nothing**) | pick patient/client/provider/site, select tests/panels, set collection, review, complete (no persistence) | stepper, form fields, error summary, review description list             | patients, clients, providers, tests, sites   |
| Test Catalog Browser | `/orders/test-catalog` | Admin, Acc | R   | Browse tests/panels, codes, specimen reqs, reference ranges (**read-only**) | search, department/result-type filters, Tests/Panels views, open test detail, expand panel members        | tabs, data table, filter bar, detail panel, disclosure, description list | tests, panels, reference ranges, departments |

## 3. Specimens & accessioning — Phase 4

| Screen                            | Route                     | Persona  | V1    | Purpose & main info                                                                                | Interactions                                                                                       | Patterns                                                                            | Data                                           |
| --------------------------------- | ------------------------- | -------- | ----- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------- |
| Specimen List                     | `/specimens`              | Acc      | R     | Specimens: accession, type, status, integrity (**read-only**)                                      | filter/sort/search, paginate, link to order                                                        | data table, filter bar, status/integrity/priority badge, pagination                 | specimens, orders, patients, tests             |
| Accessioning Workspace            | `/specimens/accessioning` | Acc      | R     | Master-detail accessioning demo (**presentation only — saves nothing**)                            | search/filter/select queue, review stored specimen, local form, review → complete (no persistence) | master-detail, queue list, filter bar, form field, error summary, empty/error state | specimens, orders, patients, tests             |
| Specimen Details (+ Activity tab) | `/specimens/:specimenId`  | Acc, MLS | R     | Specimen record: identity, order/patient, tests & work, aliquots, derived activity (**read-only**) | URL-driven tabs, link to order, progressive-disclosure timeline                                    | entity header, metadata grid, tabs, timeline                                        | specimens, orders, tests, work items, aliquots |
| Collection & Routing Overview     | `/specimens/routing`      | Acc      | **D** | Site-to-lab routing view                                                                           | —                                                                                                  | (deferred)                                                                          | specimens, sites                               |

## 4. Work queues — Phase 5

| Screen                | Route                            | Persona  | V1  | Purpose & main info                                   | Interactions                                                                                                                                     | Patterns                                                                  | Data                                                                                                |
| --------------------- | -------------------------------- | -------- | --- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Unified Work Queue    | `/work-queues`                   | Sup, MLS | R   | All work items across departments (**read-only**)     | search/filter (status/dept/priority/exception/equipment/result), sort, paginate, link to specimen/order                                          | data table, filter bar, status/priority/exception badge                   | work items, ordered tests, specimens, orders, patients, equipment, results                          |
| Department Work Queue | `/work-queues/:departmentId`     | Sup, MLS | R   | One department's queue (**read-only, built**)         | search/filter (status/priority/exception/equipment/result — no dept select), sort, paginate, link to specimen/order                              | data table, filter bar, department context panel, badges                  | work items scoped to one department + department/facility/equipment context                         |
| Work-Item Details     | `/work-queues/items/:workItemId` | MLS      | R   | One work item's stored context (**read-only, built**) | URL-driven tabs (Overview/Relationships/Result context/Activity), link to order/specimen/dept queue; result values withheld; no workflow actions | entity header, tabs, metadata grid, relationship chain, activity timeline | work item + ordered test, specimen, order, patient, staff, equipment, result (workflow status only) |

## 5. Results — Phase 6

| Screen                     | Route                        | Persona  | V1  | Purpose & main info                                                                            | Interactions                                                                                                                                                      | Patterns                                                                                        | Data                                                                      |
| -------------------------- | ---------------------------- | -------- | --- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Results Registry           | `/results`                   | Sup, MLS | R   | Results across items: value, interp, status (**read-only, built**)                             | search/filter (status/interpretation/dept/priority/kind), sort, paginate, link to specimen/order/work-item; result values shown, ranges withheld when demographic | data table, filter bar, LaboratoryValue, status/interpretation badge, demo notice               | results, tests, specimens, orders, patients, staff, ranges                |
| Result Entry Workbench     | `/results/items/:workItemId` | MLS, Sup | R   | Work-item result-entry demonstration (**presentation only — saves nothing, built**)            | value-kind draft (numeric/textual/qualitative), explicit interpretation, review, non-persistent complete; existing-result baseline is read-only                   | stepper, form field, radio group, metadata grid, LaboratoryValue, error summary, demo notice    | work item, test, specimen, order, patient, existing result, ranges        |
| Critical Results workspace | `/results/critical`          | Sup, Dir | R   | Stored critical-low/high results, master-detail (**read-only + presentation-only ack, built**) | filter (interpretation/dept/status), URL selection, review a record, presentation-only acknowledgment demo (saves/notifies nothing)                               | master-detail, queue list, filter bar, LaboratoryValue, interpretation badge, form, demo notice | results, tests, specimens, orders, patients, staff, ranges                |
| Order Report Preview       | `/results/reports/:orderId`  | Sup      | R   | Order-centered print-style result preview; stored Report or derived (**read-only, built**)     | browser print (on click), back, view order; stored-vs-derived label, unreleased notice; values shown, ranges withheld when demographic                            | report document, print CSS, specimen-grouped result tables, watermark, entity header            | orders, results, specimens, patients, clients, providers, reports, ranges |

## 6. Quality control — Phase 7

| Screen               | Route                             | Persona | V1    | Purpose & main info                                                                                                                                                                                              | Interactions                                                                                                                                     | Patterns                                                                                                                         | Data                                                                                                                                             |
| -------------------- | --------------------------------- | ------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| QC Overview          | `/quality-control`                | QM, Sup | R     | Read-only QC status by department/instrument, control-lot context (**built**)                                                                                                                                    | filter (department · status · test · equipment · lot), URL-synced; no drill (Run Detail not built)                                               | scope notice, summary line, stored-status distribution donut, attention panel, control-lot list, recent-runs table, status badge | qc runs, control lots, equipment, departments, tests (no patient/order/specimen/result data)                                                     |
| QC Runs              | `/quality-control/runs`           | QM, MLS | R     | Read-only registry of all stored QC runs with stored status/measurement/target/relationship context (**built**)                                                                                                  | search + filter (status · attention · department · test · equipment · lot), sort, column visibility, URL-synced; no drill (Run Detail not built) | data table, filter bar, status badge, column visibility, empty/error states                                                      | qc runs, control lots, equipment, departments, tests, staff (reviewer name/role only; no patient/order/specimen/result/work-item data)           |
| QC Run Details       | `/quality-control/runs/:qcRunId`  | QM      | R     | Read-only detail of one stored QC run: stored measurement/target/status (independent), test/lot/equipment/routing, stored review context, stored-timestamp activity (**built** — no limit calc / Levey-Jennings) | navigation-only (back to runs / overview); no review/QC actions                                                                                  | metadata grid, status badge, activity list, not-found/error states                                                               | qc runs, control lots, equipment, tests, departments, facility, staff (reviewer name/role only; no patient/order/specimen/result/work-item data) |
| Control-Lot Overview | `/quality-control/controls`       | QM, Inv | O     | Control lots in use, expiry                                                                                                                                                                                      | filter, open lot                                                                                                                                 | data table, status badge                                                                                                         | reagent lots                                                                                                                                     |
| Nonconformance Log   | `/quality-control/nonconformance` | QM      | **D** | NC records                                                                                                                                                                                                       | —                                                                                                                                                | (deferred)                                                                                                                       | qc, exceptions                                                                                                                                   |

## 7. Equipment — Phase 7

| Screen                                | Route                     | Persona | V1  | Purpose & main info                                                                                                                                        | Interactions                                                                                                                                         | Patterns                                                                    | Data                                                                                                                                                |
| ------------------------------------- | ------------------------- | ------- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Equipment List                        | `/equipment`              | Sup, QM | R   | Read-only registry of stored equipment: status, placement, model/serial, stored maintenance/QC/work context (**built** — no connectivity/readiness)        | search + filter (status · department · facility · manufacturer · maintenance · QC), sort, column visibility, URL-synced; no drill (Detail not built) | data table, filter bar, status badge, column visibility, empty/error states | equipment, maintenance records, QC runs, work items, departments, facilities (no patient/order/specimen/result data)                                |
| Equipment Details (+ Maintenance tab) | `/equipment/:equipmentId` | Sup, QM | R   | Read-only detail: identity/placement/status, stored maintenance history + activity, stored QC/work context (**built** — no connectivity/readiness/actions) | URL-driven tabs (Overview/Maintenance), back to registry; no maintenance/instrument actions                                                          | entity header, metadata grid, tabs, timeline, not-found/error states        | equipment, maintenance records, QC runs, work items, departments, facility, staff (performer name/role only; no patient/order/specimen/result data) |

## 8. Inventory — Phase 8

| Screen                        | Route                    | Persona | V1  | Purpose & main info                                                                                                                                                     | Interactions                                                                                                                                        | Patterns                                                                                       | Data                                                                                                |
| ----------------------------- | ------------------------ | ------- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Inventory Registry (Overview) | `/inventory`             | Inv     | R   | Read-only registry of stored items: status, quantity, placement, reagent-lot context (**built** — no stock-health/replenishment/expiry calc)                            | search + filter (status · category · department · facility · manufacturer · lots), sort, column visibility, URL-synced; no drill (Detail not built) | data table, filter bar, status badge, column visibility, empty/error states                    | inventory items, reagent lots, departments, facilities (no patient/order/specimen/work/result data) |
| Reagents & Supplies           | `/inventory/items`       | Inv     | R   | Read-only master-detail browser: item identity, quantity/storage context, and stored reagent-lot relationships (**built** — no low-stock/expiry calc, no stock actions) | search + filter (category · status · department · lots), URL item selection + Overview/Reagent-lots tabs; no lot links (Lot Details not built)      | master-detail, browser list, filter bar, tabs, metadata grid, status badge, empty/error states | inventory items, reagent lots, departments, facility (no patient/order/specimen/work/result data)   |
| Lot Details                   | `/inventory/lots/:lotId` | Inv     | R   | Lot: quantity, expiry, usage                                                                                                                                            | presentation-only adjust                                                                                                                            | entity header, metadata grid, status badge                                                     | reagent lots                                                                                        |

## 9. Clients & providers — Phase 9

| Screen                  | Route                | Persona    | V1  | Purpose & main info                      | Interactions              | Patterns                                       | Data                       |
| ----------------------- | -------------------- | ---------- | --- | ---------------------------------------- | ------------------------- | ---------------------------------------------- | -------------------------- |
| Client List             | `/clients`           | Dir, Admin | R   | Referring organizations                  | filter/search, open       | data table, filter bar, pagination             | clients                    |
| Client Details          | `/clients/:clientId` | Dir, Admin | R   | Client profile, providers, recent orders | tabs, open provider/order | entity header, metadata grid, tabs, data table | clients, providers, orders |
| Referring-Provider List | `/clients/providers` | Admin      | R   | Providers across clients                 | filter/search             | data table, filter bar                         | providers, clients         |
| Collection-Site List    | `/clients/sites`     | Dir, Admin | R   | The three collection centers             | open site                 | data table, entity header, metadata grid       | sites                      |

## 10. Analytics — Phase 10

| Screen                                  | Route        | Persona | V1  | Purpose & main info                         | Interactions             | Patterns                                        | Data                           |
| --------------------------------------- | ------------ | ------- | --- | ------------------------------------------- | ------------------------ | ----------------------------------------------- | ------------------------------ |
| Analytics (TAT · Volume · Quality tabs) | `/analytics` | Dir, QM | R   | Turnaround, volume, quality trends (tabbed) | tabs, date-range, filter | tabs, chart panel, date-range control, KPI card | orders, results, specimens, qc |

## 11. Settings & administration — Phase 11

| Screen                     | Route                        | Persona | V1  | Purpose & main info                             | Interactions                    | Patterns                                                  | Data              |
| -------------------------- | ---------------------------- | ------- | --- | ----------------------------------------------- | ------------------------------- | --------------------------------------------------------- | ----------------- |
| Settings Home              | `/settings`                  | Admin   | R   | Settings hub / cards                            | navigate                        | entity header, metadata grid                              | —                 |
| Users & Roles              | `/settings/users`            | Admin   | R   | Fictional users & roles (**presentation-only**) | presentation-only add/edit role | data table, form field, status badge, confirmation dialog | staff, roles      |
| Facility Settings          | `/settings/facilities`       | Admin   | R   | Facility & site configuration                   | presentation-only edit          | form field, metadata grid                                 | facilities, sites |
| Notification Preferences   | `/settings/notifications`    | Admin   | R   | Toggle demo notification preferences            | toggle (local only)             | form field, tabs                                          | preferences       |
| Test Catalog Configuration | `/settings/catalog`          | Admin   | O   | Configure catalog/panels (presentation)         | presentation-only edit          | data table, form field                                    | tests, panels     |
| Reference Ranges           | `/settings/reference-ranges` | Admin   | O   | Reference ranges by test (presentation)         | presentation-only edit          | data table, form field                                    | ranges            |

## 12. Utility / auth presentation — Phase 11 (outside the app shell)

| Screen          | Route              | Persona | V1        | Purpose & main info                     | Interactions               | Patterns                | Data |
| --------------- | ------------------ | ------- | --------- | --------------------------------------- | -------------------------- | ----------------------- | ---- |
| Sign-In         | `/sign-in`         | —       | R         | **Presentation-only** sign-in (no auth) | fake submit → dashboard    | form field, error state | —    |
| Forgot Password | `/forgot-password` | —       | R         | **Presentation-only** recovery          | fake submit → confirmation | form field, empty state | —    |
| Not-Found       | `/*`               | —       | R (built) | 404 inside shell                        | back to dashboard          | error state             | —    |

**Embedded states (not screens):** empty state, loading skeleton, error state —
demonstrated within every screen and collected as a reference section on
`/foundation` (added in Phase 1).

---

## Route plan

### Application-shell routes (nested under `AppShell`)

```
/                             → redirect to /dashboard         (built)
/dashboard                    Operations Overview
/orders                       Order List                      (built)
/orders/new                   Create Order (presentation)     (built)
/orders/test-catalog          Test Catalog Browser (read-only)(built)
/orders/:orderId              Order Details                   (built)
/specimens                    Specimen List (read-only)       (built)
/specimens/accessioning       Accessioning Workspace (presentation) (built)
/specimens/:specimenId        Specimen Details (read-only; tabs) (built)
/specimens/routing            Collection & Routing            (deferred)
/work-queues                  Unified Work Queue (read-only)   (built)
/work-queues/:departmentId    Department Work Queue (read-only)  (built)
/work-queues/items/:workItemId Work-Item Details (read-only)   (built)
/results                      Results Registry (read-only)     (built)
/results/items/:workItemId    Result Entry Workbench (demo)     (built)
/results/critical             Critical Results workspace       (built)
/results/reports/:orderId     Order Report Preview (read-only)  (built)
/quality-control              QC Overview                      (built)
/quality-control/runs         QC Runs                          (built)
/quality-control/runs/:qcRunId QC Run Details                  (built)
/quality-control/controls     Control-Lot Overview            (optional)
/quality-control/nonconformance Nonconformance Log            (deferred)
/equipment                    Equipment List                   (built)
/equipment/:equipmentId       Equipment Details (tabs: overview | maintenance)  (built)
/inventory                    Inventory Registry (Overview)    (built)
/inventory/items              Reagents & Supplies              (built)
/inventory/lots/:lotId        Lot Details
/clients                      Client List
/clients/:clientId            Client Details
/clients/providers            Referring-Provider List
/clients/sites                Collection-Site List
/analytics                    Analytics (tabs: turnaround | volume | quality)
/settings                     Settings Home
/settings/users               Users & Roles
/settings/facilities          Facility Settings
/settings/notifications       Notification Preferences
/settings/catalog             Test Catalog Configuration      (optional)
/settings/reference-ranges    Reference Ranges                (optional)
/*                            Not-Found                       (built)
```

### Routes outside the application shell (standalone)

```
/sign-in                      Sign-In (presentation-only)
/forgot-password              Forgot Password (presentation-only)
/foundation                   Design foundation preview       (built)
```

**Route count:** 36 required + 4 optional = **40 routes** (plus 2 deferred:
`/specimens/routing`, `/quality-control/nonconformance`). Every route has a
unique purpose. Detail routes use stable example identifiers (`:orderId`,
`:specimenId`, …); **no real-looking protected data appears in any URL** — demo
patient references use `PT-DEMO-####`.

### Ordering note (relative child paths)

Static child paths precede parameter paths under the same parent (e.g.
`/orders/new` and `/orders/test-catalog` before `/orders/:orderId`) so specific routes
match first — mirrors the existing `AppRoutes` pattern.

## Breadcrumb expectations

Breadcrumbs derive from navigation + route metadata
([../src/app/navigation/navigation.ts](../src/app/navigation/navigation.ts)).

| Route                            | Breadcrumb trail                                    |
| -------------------------------- | --------------------------------------------------- |
| `/dashboard`                     | Dashboard                                           |
| `/orders`                        | Lab Operations › Orders                             |
| `/orders/new`                    | Lab Operations › Orders › Create order              |
| `/orders/test-catalog`           | Lab Operations › Orders › Test catalog              |
| `/orders/:orderId`               | Lab Operations › Orders › `ORD-DEMO-01042`          |
| `/specimens/accessioning`        | Lab Operations › Specimens › Accessioning           |
| `/specimens/:specimenId`         | Lab Operations › Specimens › `SPC-DEMO-009331`      |
| `/quality-control`               | Quality › Quality Control                           |
| `/quality-control/runs/:qcRunId` | Quality › Quality Control › Runs › `QC-DEMO-002145` |
| `/settings/users`                | System › Settings › Users & Roles                   |

The current `breadcrumbsFor` handles top-level items; **Phase 1** extends it to
append list/detail/entity crumbs from route params (entity id or resolved label).
Current page is never a link and carries `aria-current="page"`.
