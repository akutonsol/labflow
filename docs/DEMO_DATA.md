# LabFlow — Demonstration Data Strategy

How LabFlow's fictional data is authored so screens are coherent, dashboards
aggregate correctly, and nothing is random or real. The fixtures and read-only
repositories are implemented in `src/data/` (Phase 1B); this document is their
governing contract.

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

## Fixtures layer (Phase 1B — built)

```
src/data/
  fixtures/
    _time.ts         pure ISO timestamp helpers anchored to DEMO_NOW
    organization.ts  organization · facility · departments · collection sites
    people.ts        staff · clients · providers · demo patients
    catalog.ts       test definitions · panels · reference ranges
    equipment.ts     equipment · maintenance records
    inventory.ts     inventory items · reagent lots
    quality.ts       control lots · QC runs
    operations.ts    orders → ordered tests → specimens → aliquots →
                     work items → results → reports (deterministic builder)
    index.ts         re-exports raw collections
  dataset.ts         DemoDataset type + frozen DEMO_DATASET
  validation/
    validateDataset.ts   validateDemoDataset / assertValidDemoDataset
  repositories/      read-only query layer (one file per area) + query utils
  index.ts           controlled barrel (dataset + validation + repositories)
```

Master data (organization, people, catalog, equipment, inventory, quality) is
authored as literal arrays. The tightly-coupled **operational graph** is built by
a deterministic pass over a fixed table of order archetypes — same output every
run, reciprocal IDs guaranteed by construction. `DEMO_DATASET` is deep-frozen.

### Final entity counts

| Entity             | n   |     | Entity          | n   |     | Entity             | n   |
| ------------------ | --- | --- | --------------- | --- | --- | ------------------ | --- |
| organizations      | 1   |     | referenceRanges | 15  |     | results            | 62  |
| facilities         | 1   |     | orders          | 28  |     | reports            | 12  |
| departments        | 6   |     | orderedTests    | 80  |     | qualityControlRuns | 8   |
| collectionSites    | 3   |     | specimens       | 38  |     | controlLots        | 3   |
| staffUsers         | 12  |     | aliquots        | 6   |     | equipment          | 8   |
| clients            | 8   |     | workItems       | 76  |     | maintenanceRecords | 8   |
| referringProviders | 14  |     | testDefinitions | 18  |     | inventoryItems     | 18  |
| demoPatients       | 22  |     | testPanels      | 4   |     | reagentLots        | 20  |

### Validating modified fixtures

After editing any fixture, run the validator (used by the test suite, dev, and
buyers):

```ts
import { DEMO_DATASET, validateDemoDataset } from "./src/data";
const { ok, issues } = validateDemoDataset(DEMO_DATASET); // { ok, issues[] }
// or: assertValidDemoDataset(DEMO_DATASET)  // throws DatasetValidationError
```

It parses every collection with its Zod schema and checks duplicate IDs,
cross-entity references, reciprocal relationships, timestamp ordering, and
status/timestamp coherence. Invalid records are reported, never discarded.
`npm run test:run` runs this automatically.

### Repository conventions & read-only limitation

Screens read through the **repositories** (`orderRepository`, `specimenRepository`,
…), never raw arrays. They are **synchronous and strictly read-only** — there are
no create/update/delete/assign/verify/release/adjust methods, no server
simulation, and no artificial latency. Lists support case-insensitive search,
multi-value filters, deterministic (stable, tie-broken) sorting, and
`{ items, total }` pagination. Returned data is frozen and copied, so consumers
cannot mutate `DEMO_DATASET`. Presentation-only UI actions in later phases stay
local to the component and never write back to this dataset.

### Replacing fixtures with a real API (buyer guide)

A buyer swaps demo data for a backend by reimplementing the repository objects to
call `fetch`/GraphQL/etc. and return the **same shapes** (`ListResult<T>`, entity
types). Because screens depend only on the repository interface — not on
`DEMO_DATASET` — no screen code changes. (Async APIs would change return types to
`Promise<…>`; adapt call sites accordingly.)

### Stored vs. calculated interpretation

Result `interpretation` is **authored/stored** on each fixture result. Nothing in
the data layer derives interpretation from a value or reference range, and there
is no QC or clinical calculation — consistent with the domain contract.

### Derived specimen-activity events (dashboard)

Phase 1B did **not** add a separate specimen-event repository. The Phase 2A
dashboard's "Recent specimen activity" list is therefore a **presentation view
over the four stored specimen timestamps** (`collectedAt`, `receivedAt`,
`accessionedAt`, `completedAt`) — one derived event per populated timestamp, no
invented history and no persisted event state. Because there is no stored
rejection timestamp, rejection emits **no** synthetic event; a rejected
specimen's rows instead carry `specimenStatus: "rejected"`.

### Dashboard aggregation reads the same fixtures

The operations-dashboard model
(`src/features/operations-dashboard/`) aggregates these same frozen collections
(via a thin adapter over `DEMO_DATASET`), so dashboard KPIs and module lists can
never disagree. Exact metric definitions are frozen in PRODUCT_SPEC.md §5.4.

## Safety rules

- No real patient/organization data, ever. Demo patients are `PT-DEMO-####` with
  structured age/sex only.
- "Critical" results and QC "failures" are seeded sparingly and labeled as
  demonstration content in UI copy.
- No protected-looking identifiers in URLs (routes use `ORD-…`, `SPC-…`, etc.).
- Fixtures contain **no** narrative medical history or diagnoses.
