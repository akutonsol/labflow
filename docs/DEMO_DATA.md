# LabFlow — Demonstration Data Strategy

How LabFlow's fictional data is authored so screens are coherent, dashboards
aggregate correctly, and nothing is random or real. **No fixtures are created in
this phase** — this is the contract they will follow (Phase 1).

## Principles

1. **Deterministic, stable IDs** — every entity has a fixed id
   ([DOMAIN_MODEL.md §4](DOMAIN_MODEL.md#4-identifier-conventions-fictional-stable)).
   No id is generated at render time.
2. **No render-time randomness** — no `Math.random()`, no `Date.now()`, no
   `new Date()` without a fixed input in fixtures or components. Values are
   authored constants (consistent with the theme layer's existing rule).
3. **Internally consistent relationships** — every specimen belongs to a real
   fixture order; every work item to a real specimen+test; every result to a real
   work item; every QC run to a real instrument+control. No dangling references.
4. **Realistic but obviously fictional** — plausible lab values, units, and names
   that are clearly invented (Northstar Diagnostics; `PT-DEMO-####`). No real
   organizations, providers, or patients.
5. **Centralized dates** — all dates derive from a single constant.
6. **No sensitive narrative** — representative age/sex diversity via structured
   fields only; **no** medical histories, diagnoses, or free-text clinical
   narratives.
7. **Plausible values with consistent units & ranges** — each test has fixed
   units and a reference range; results are authored to sit in a mix of normal /
   abnormal / (few) critical bands. Critical values are explicitly labeled
   demonstration content.
8. **Reusable fixture repositories** — data lives in a fixtures layer with typed
   accessors, **not** inline in page components. Dashboards and lists read the
   same repositories so aggregates always match detail views.

## Fixed demonstration date

Implemented in [../src/demo/clock.ts](../src/demo/clock.ts) (Phase 1A) as pure,
deterministic anchors — the domain/demo layers never read the wall clock:

```
DEMO_TODAY = 2026-07-21               // "today" for all relative computations
DEMO_NOW   = 2026-07-21T09:30:00-05:00 // fixed "now" (mid-morning, Central Time)
```

All relative labels ("received today", "expiring in 5 days", TAT windows) are
computed against `DEMO_TODAY`, never the real clock. A 14-day trailing window
(`2026-07-08 … 2026-07-21`) backs the dashboard/analytics trends.

**Buyers can re-anchor dates** by changing the single `DEMO_TODAY` constant (and,
if desired, running a documented offset over fixture dates). Because fixtures are
authored relative to this anchor, shifting it moves the whole dataset coherently.
This will be documented in `CUSTOMIZATION.md` when the fixtures land.

## Proposed fixtures layer (Phase 1, not built yet)

```
src/data/
  demoDate.ts        DEMO_TODAY + date helpers (pure, deterministic)
  fixtures/          departments, sites, clients, providers, tests/panels,
                     orders, specimens, aliquots, workItems, results,
                     qcRuns, controls, equipment, inventory, staff/roles
  repositories/      typed read accessors + derived selectors (aggregations)
  index.ts           controlled barrel
```

- **Repositories** expose read-only accessors (`getOrders()`,
  `getWorkItemsByDepartment()`, `getDashboardKpis()`), so screens never import raw
  arrays and dashboard aggregates are computed in one place from fixture records.
- **Fixture validation (Phase 1B):** every fixture record is parsed with its
  Phase 1A schema, and a validation test asserts **cross-entity referential
  integrity** — every referenced id (e.g. `Order.specimenIds`, `Result.workItemId`)
  resolves to an existing fixture. The domain schemas parse independently; this
  fixture pass is what guarantees the graph is internally consistent.
- **Volume/consistency targets (indicative):** ~6 departments, 3 sites, ~12
  clients, ~25 providers, ~40 tests across ~10 panels, ~120 orders, ~200
  specimens, ~350 work items/results, ~60 QC runs, ~25 instruments, ~50 inventory
  lots. Tuned so lists paginate and charts look real without being unwieldy.

## Safety rules

- No real patient/organization data, ever. Demo patients are `PT-DEMO-####` with
  structured age/sex only.
- "Critical" results and QC "failures" are seeded sparingly and labeled as
  demonstration content in UI copy.
- No protected-looking identifiers in URLs (routes use `ORD-…`, `SPC-…`, etc.).
- Fixtures contain **no** narrative medical history or diagnoses.
