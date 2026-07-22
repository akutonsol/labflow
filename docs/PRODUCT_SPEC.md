# LabFlow — Product Spec (Version 1 Blueprint)

> **Status:** frozen blueprint for implementation phases 1–12. This is a
> documentation contract; it defines what will be built, not built code.
> LabFlow is a **frontend demonstration template**, not a working system.

## 1. Product definition

LabFlow is a **commercial React frontend admin template** for developers and
agencies building interfaces for clinical laboratories, diagnostic centers,
pathology laboratories, specimen-processing operations, and related laboratory
software. It ships polished, responsive, accessible screens with coherent
fictional demonstration data.

**LabFlow is NOT** — a functioning LIMS, a medical device, a diagnostic system, a
clinical decision-support system, a production backend, a HIPAA-compliant
product, a regulatory-certified product, a substitute for laboratory validation,
or a complete patient-record system. It authorizes **no** clinical decisions.

Every organization, person, identifier, specimen, result, and event in LabFlow is
**fictional** and exists only to demonstrate UI. Status words such as "critical"
or "verified" are **visual states in a template**, never medical assertions.

## 2. Buyer value (why this exists commercially)

A ThemeForest buyer gets a complete, consistent laboratory admin UI kit: a design
system (tokens, light/dark), an application shell, and ~34 purposeful screens
covering the full lab operational surface, wired to internally consistent mock
data. It saves weeks of UI scaffolding for anyone building lab/diagnostic
software, and reads as one coherent product rather than a pile of disconnected
demos. See [THEMEFOREST_SCOPE.md](THEMEFOREST_SCOPE.md) for the honest
included / not-included / presentation-only matrix.

## 3. Canonical demonstration organization

One fictional organization is used **everywhere** for consistency.

| Field            | Value                                                                                                |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| Organization     | **Northstar Diagnostics**                                                                            |
| Primary facility | **Northstar Central Laboratory**                                                                     |
| Collection sites | Riverside Collection Center · Lakeside Collection Center · Westfield Collection Center               |
| Departments      | Hematology · Clinical Chemistry · Microbiology · Molecular Diagnostics · Immunology · Histopathology |
| Signed-in user   | **Dr. Maya Chen — Laboratory Director** (already in the shell header)                                |

Additional fictional **staff roles** (created only when a screen needs them, no
biographies): accessioning technician, medical laboratory scientist, section
supervisor, pathologist, quality manager, inventory coordinator, administrator.

All names, organizations, and identifiers here are invented for demonstration.

## 4. Version 1 personas

Each persona lists responsibilities, primary modules, the decisions the UI
supports (demonstration only — the UI never authorizes clinical action),
information-density needs, demonstrated actions, and explicit out-of-scope.

### 4.1 Laboratory Director (Dr. Maya Chen)

- **Responsibilities:** overall lab operations, turnaround performance, quality posture.
- **Primary modules:** Dashboard, Analytics, Quality Control, Clients.
- **Decisions supported (demo):** where are bottlenecks, is TAT on target, what needs attention today.
- **Density:** high-level KPIs + trend charts; drill-down on demand.
- **Demonstrated actions:** filter dashboards/analytics, open exception panels, navigate to detail.
- **Out of scope:** actually running the lab, approving results, HR/finance.

### 4.2 Section Supervisor

- **Responsibilities:** a department's throughput, work assignment, result review/verification.
- **Primary modules:** Work Queues, Results, Quality Control, Equipment.
- **Decisions supported (demo):** what's queued/blocked, what awaits review, QC status of the bench.
- **Density:** dense department work tables + review panels.
- **Demonstrated actions:** filter/sort queues, open work items, presentation-only "verify"/"release" controls.
- **Out of scope:** real verification authority, staffing systems.

### 4.3 Medical Laboratory Scientist (MLS)

- **Responsibilities:** processing specimens, entering/checking results, running QC.
- **Primary modules:** Work Queues, Results, Quality Control.
- **Decisions supported (demo):** which work item next, is a value in range, does QC pass.
- **Density:** focused single-item workspaces with reference ranges.
- **Demonstrated actions:** presentation-only result entry, QC run views, flagging.
- **Out of scope:** real analyzer interfacing, real result release.

### 4.4 Accessioning Technician

- **Responsibilities:** receiving specimens, accessioning, integrity checks, routing.
- **Primary modules:** Specimens, Orders.
- **Decisions supported (demo):** what's expected/received, is a specimen acceptable, where does it route.
- **Density:** scan-oriented accessioning workspace + specimen lists.
- **Demonstrated actions:** presentation-only accession, integrity flagging, routing.
- **Out of scope:** real barcode hardware, real label printing.

### 4.5 Quality Manager

- **Responsibilities:** QC monitoring, nonconformance oversight, quality analytics.
- **Primary modules:** Quality Control, Analytics, Equipment.
- **Decisions supported (demo):** are controls in range, what failed, quality trends.
- **Density:** QC run tables + Levey-Jennings-style charts.
- **Demonstrated actions:** review QC runs, open exceptions, presentation-only review.
- **Out of scope:** real CAPA workflows, accreditation submissions.

### 4.6 Inventory Coordinator

- **Responsibilities:** reagent/supply stock, lot tracking, expirations.
- **Primary modules:** Inventory, Equipment.
- **Decisions supported (demo):** what's low/expiring, which lot is active.
- **Density:** stock tables with expiry/low-stock emphasis.
- **Demonstrated actions:** presentation-only stock adjustment, lot detail views.
- **Out of scope:** real procurement/ordering, supplier integration.

### 4.7 System Administrator

- **Responsibilities:** users/roles, test catalog, facility and notification settings.
- **Primary modules:** Settings.
- **Decisions supported (demo):** who has access, catalog/reference-range configuration.
- **Density:** configuration forms and role tables.
- **Demonstrated actions:** presentation-only user/role and settings management.
- **Out of scope:** real authentication, real permission enforcement, audit logging.

## 5. Operations Overview dashboard — information architecture

The first dashboard (`/dashboard`). Every element is derived from the shared
fixtures (see [DEMO_DATA.md](DEMO_DATA.md)); no decorative or duplicate metrics.
All aggregates are computed from fixture records anchored to the demo date
`2026-07-21`. Charts use Recharts. Every element defines empty/loading/error and
responsive behavior.

### 5.1 Top KPI row (5 KPI cards)

| KPI                      | Question                           | Source entities | Aggregation                                    | In initial release |
| ------------------------ | ---------------------------------- | --------------- | ---------------------------------------------- | ------------------ |
| Specimens received today | How much arrived today?            | Specimens       | count where `receivedDate == DEMO_TODAY`       | Required           |
| Pending accessioning     | What's waiting to be accessioned?  | Specimens       | count status ∈ {received} not yet accessioned  | Required           |
| Active work items        | How much work is in progress?      | Work items      | count status ∈ {queued, assigned, in-progress} | Required           |
| Awaiting result review   | What needs review?                 | Results         | count status ∈ {awaiting-review}               | Required           |
| TAT compliance           | Are we meeting turnaround targets? | Orders/Results  | % of completed orders within target TAT        | Required           |

KPI card: label, big numeric (tabular), optional delta vs. prior day, subtle
trend. Empty → "0" with muted caption. Loading → skeleton. Error → inline
"Couldn't load" with retry affordance (presentation-only). Responsive: 5-up →
2-up → 1-up.

### 5.2 Operational visualizations (3 charts)

| Chart                         | Question                          | Source         | Aggregation                      | Visualization     | Initial  |
| ----------------------------- | --------------------------------- | -------------- | -------------------------------- | ----------------- | -------- |
| Specimens by department       | Where is volume concentrated?     | Specimens      | count grouped by department      | Horizontal bar    | Required |
| Turnaround-time trend         | Is TAT improving?                 | Orders/Results | median TAT per day, last 14 days | Line              | Required |
| Work-item status distribution | What's the shape of the workload? | Work items     | count grouped by status          | Donut/stacked bar | Required |

Empty → centered "No data for this range." Loading → chart skeleton. Error →
inline message. Responsive: charts stack to full width; keep one legend, no 3-D,
no decorative gradients.

### 5.3 Operational tables / panels (4)

| Panel                          | Question                        | Source              | Method                                                  | Initial  |
| ------------------------------ | ------------------------------- | ------------------- | ------------------------------------------------------- | -------- |
| Priority work queue            | What's most urgent?             | Work items          | filter priority ∈ {stat, urgent}, sort by age           | Required |
| Recent specimen activity       | What just happened?             | Specimen events     | latest N events by timestamp                            | Required |
| Equipment attention            | Any instruments need attention? | Equipment           | filter status ∈ {maintenance, warning, offline}         | Required |
| Critical / exception attention | What must not be missed?        | Results, exceptions | filter interpretation ∈ {critical-*} or exception flags | Required |

Each panel: compact list/table, "view all" link to the module, empty state
("Nothing needs attention"), loading skeleton, error message. Responsive: 2×2 →
single column.

Redundant charts and vanity metrics are intentionally excluded.

### 5.4 Frozen aggregation contract (Phase 2A)

The pure data model in `src/features/operations-dashboard/model/` implements
these exact definitions. All timing uses **epoch-minute** comparison against the
injected clock (`DEMO_TODAY` / `DEMO_NOW`); every ratio returns `null` on a zero
denominator; nothing is derived clinically.

**Dashboard window.** A trailing **14-day** window `[today − 13 … today]`
inclusive (`2026-07-08 … 2026-07-21`), matching DEMO_DATA.md.

**KPI 1 — Specimens received today.** Count specimens with a populated
`receivedAt` whose date equals `today` (America/Chicago). Uses `receivedAt`, not
`collectedAt`. A rejected specimen received today **still counts** as received. A
comparison to the immediately preceding demonstration day is included only when
received history exists before today (never invented).

**KPI 2 — Pending accessioning.** Count specimens with `status === "received"`,
a populated `receivedAt`, and **no** `accessionedAt`. Excludes expected /
collected / accessioned / in-processing / completed / rejected. Reports the
oldest waiting time in minutes. Its `warningThresholdMinutes` (120) is an
**arbitrary presentation threshold for tone only — not a clinical standard**.

**KPI 3 — Active work items.** Count work items whose status is in the active set
`{queued, assigned, in-progress, awaiting-review, blocked}` (completed excluded).
Provides a per-status breakdown plus `blockedCount`, `statCount` (STAT priority
among active), and `overdueCount` (active items with `targetCompletionAt < now`).
"Overdue" is an operational timing label, not a clinical assertion.

**KPI 4 — Awaiting result review.** Canonical source = **Result records** with
`status === "awaiting-review"` (chosen over work-item `awaiting-review` to avoid
double counting; documented on the model as `source: "result-status"`). Provides
the STAT/urgent subset (traced via the linked work item), the oldest waiting time
(via `reviewedAt ?? enteredAt`), and the **stored**-critical subset
(`interpretation ∈ {critical-low, critical-high}`) — never inferred from a value.

**KPI 5 — Turnaround-time compliance.** Over completed work items in the window
with both `completedAt` and `targetCompletionAt`: compliant when `completedAt <=
targetCompletionAt` (epoch minutes). Incomplete items and items missing either
timestamp are excluded. Numerator and denominator are exposed; the percentage is
`null` when the denominator is 0. Any "target" is a **fictional operational
target**, not a regulatory threshold.

**Visualization 1 — Specimens by department.** Today's received specimens grouped
by department, including **all six** departments (zeros included), in the
canonical fixture department order (stable categories/colors). Each carries
count + percentage of today's total (`null` when total is 0).

**Visualization 2 — Turnaround-time trend.** One point per date across the 14-day
window (zero-activity dates included, chronological): completed / compliant /
noncompliant counts, daily compliance percentage (`null` when none completed),
and average completion duration in minutes. No interpolation, no invented records.

**Visualization 3 — Work-item status distribution.** The **open** workload
(completed **excluded**, blocked **included**), per active status: count,
percentage of the open workload, label + tone from lightweight metadata, in the
canonical status order.

**Attention 1 — Priority work queue** (limit **6**). Active work items ordered by
priority (STAT → urgent → routine) → overdue before on-target → status urgency
(`blocked → awaiting-review → in-progress → assigned → queued`) → earliest
`targetCompletionAt` → stable id. Each row resolves accession number, test
name/code, department name/code, priority, status, target, overdue/until-due
minutes, assigned staff name, and any operational exception.

**Attention 2 — Recent specimen activity** (limit **6**). Events derived **only**
from the four stored specimen timestamps (`collectedAt → collected`,
`receivedAt → received`, `accessionedAt → accessioned`, `completedAt →
completed`), latest-first (tie-break accession then event then key). Rejection has
**no** dedicated timestamp, so **no synthetic "rejected" event** is emitted — the
row's `specimenStatus` conveys rejection. Labeled as a presentation view over
stored timestamps.

**Attention 3 — Equipment attention** (limit **6**). Equipment with status
`offline | warning | maintenance` (online/busy excluded), ordered
`offline → warning → maintenance` → earliest `nextMaintenanceAt` → stable id, with
a concise stored/presentation reason. Not real instrument monitoring.

**Attention 4 — Critical & operational exceptions** (limit **8**). One combined,
typed feed: **critical results** (stored interpretation only), **operational
exceptions** on active work items, **rejected specimens**, and **QC runs**
(`failed | warning | under-review`). De-duplicated by composite key
`kind:entityId`; sorted by severity (derived from semantic tone) → recency
(newer first) → key. Each item is flagged `presentationOnly` (future actions are
non-functional in V1).

**No-clinical-derivation rule.** The layer aggregates stored presentation fields
only — no interpretation of numeric values, reference-range abnormality,
criticality, QC pass/fail, diagnosis, or release decisions.

**Future API boundary.** Screens (Phase 2B onward) consume
`OperationsDashboardModel`; the data source is swapped by reimplementing
`demoAdapter.ts` (or calling `buildOperationsDashboardModel` with an
API-assembled `DashboardSource`) — the pure model and selectors are unchanged.

**Demonstration story (Phase 2A.1).** These definitions were **not** changed to
improve the numbers. The **fixtures** were rebalanced so Northstar reads as a
healthy laboratory (see DEMO_DATA.md "Northstar's intended operational profile"
for the final KPI values and the demonstration-story bands, which are not
clinical/regulatory/industry benchmarks).
