# LabFlow — Domain Model & Terminology

Canonical vocabulary for the LabFlow demonstration. These terms are used
**consistently** across code, fixtures, UI copy, and docs. They model a plausible
laboratory workflow **for demonstration only** — this is not a regulatory or
clinical specification, and no term implies real diagnostic meaning.

## 1. Glossary

| Term                         | Definition (demonstration)                                                                                                        |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Order**                    | A request from a client/provider for testing on a patient-episode. Groups specimens and ordered tests.                            |
| **Test order**               | Synonym for the ordered-tests portion of an Order; use **Order** for the record and **ordered test** for a single requested test. |
| **Accession**                | The act of formally receiving and registering a specimen into the lab.                                                            |
| **Accession number**         | The stable identifier assigned at accessioning (e.g. `ACC-DEMO-004120`). Not a real patient identifier.                           |
| **Specimen**                 | A physical sample (tube, slide, swab) collected for an Order. Belongs to exactly one Order.                                       |
| **Aliquot**                  | A portion divided from a parent specimen for a specific test/instrument. Child of a Specimen.                                     |
| **Test**                     | A single analyte/assay definition from the catalog (e.g. "Hemoglobin").                                                           |
| **Test panel**               | A named group of tests ordered together (e.g. "CBC", "Basic Metabolic Panel").                                                    |
| **Work item**                | A unit of bench work: one test (or panel) to perform on a specimen/aliquot in a department.                                       |
| **Work queue**               | A filtered list of work items awaiting or in progress, by department or unified.                                                  |
| **Result**                   | The outcome recorded for a work item: value(s), units, interpretation, status.                                                    |
| **Reference range**          | The expected value range for a test (age/sex-scoped in demo), used to flag results.                                               |
| **Abnormal result**          | A result outside the reference range (low/high) — a visual flag, not a diagnosis.                                                 |
| **Critical result**          | A result in a defined critical band — a visual "must-not-miss" flag, demonstration only.                                          |
| **Verification**             | Presentation-only step where a result is checked/confirmed before release.                                                        |
| **Release**                  | Presentation-only step where a verified result becomes part of a report.                                                          |
| **Turnaround time (TAT)**    | Elapsed time from a defined start (e.g. receipt) to completion/release.                                                           |
| **Quality-control (QC) run** | A recorded run of a control material on an instrument, evaluated against control limits.                                          |
| **Reagent lot**              | A specific manufacturer lot of a reagent/control, with expiry and quantity.                                                       |
| **Inventory item**           | A stocked reagent/consumable/control, tracked by lot and quantity.                                                                |
| **Instrument**               | A laboratory analyzer/equipment record (status, department, maintenance).                                                         |
| **Client**                   | An organization that sends orders to the lab (clinic, hospital, practice).                                                        |
| **Referring provider**       | An individual clinician (fictional) associated with a client who orders tests.                                                    |
| **Collection site**          | A Northstar location where specimens are collected (the three collection centers).                                                |

**Do not use interchangeably:** Order ≠ Test ≠ Work item ≠ Result; Specimen ≠
Aliquot; Client ≠ Referring provider ≠ Collection site; Abnormal ≠ Critical;
Verification ≠ Release.

## 2. Core relationship chain (demonstration workflow)

```
Order
 ├─ has one referring Client + Provider, one Collection Site, a priority
 └─► one or more Specimens
        └─► optional Aliquots
     one or more ordered Tests (individual tests and/or panels)
        └─► Work items   (a test to perform on a specimen, in a department)
               └─► Result (value, units, interpretation, status)
                      └─► Verification  (presentation-only)
                             └─► Release → included in a Report
```

Read as: **Order → specimens + ordered tests → work items → results →
verification → release**. This is a demonstration model of a common lab flow,
**not** a regulatory statement of required steps.

## 3. Supporting relationships

- **Quality Control:** an Instrument runs QC runs against a Control (reagent lot);
  QC status gates whether the bench is "in control" (demonstration).
- **Inventory:** Reagent lots are Inventory items; work/QC consume them (shown, not simulated).
- **Equipment:** Instruments belong to a Department and process work items.
- **Analytics:** derived aggregates over Orders/Specimens/Work items/Results/QC.

## 4. Identifier conventions (fictional, stable)

Deterministic, obviously-fictional IDs. Every entity id uses a documented
`-DEMO-` prefix (validated in [../src/domain/common/ids.ts](../src/domain/common/ids.ts))
so the data is unmistakably a demonstration. Codes (facility `NCL`, department
`HEM`, test `HGB`) are separate short human-facing tokens.

| Entity          | Prefix       | Example ID            |
| --------------- | ------------ | --------------------- |
| Organization    | `ORG-DEMO-`  | `ORG-DEMO-001`        |
| Facility        | `FAC-DEMO-`  | `FAC-DEMO-001`        |
| Department      | `DEP-DEMO-`  | `DEP-DEMO-001`        |
| Collection site | `SITE-DEMO-` | `SITE-DEMO-RIVERSIDE` |
| Staff user      | `USR-DEMO-`  | `USR-DEMO-001`        |
| Client          | `CLT-DEMO-`  | `CLT-DEMO-001`        |
| Provider        | `PRV-DEMO-`  | `PRV-DEMO-001`        |
| Demo patient    | `PT-DEMO-`   | `PT-DEMO-0042`        |
| Test definition | `TST-DEMO-`  | `TST-DEMO-HGB`        |
| Test panel      | `PNL-DEMO-`  | `PNL-DEMO-CBC`        |
| Reference range | `REF-DEMO-`  | `REF-DEMO-HGB-F`      |
| Order           | `ORD-DEMO-`  | `ORD-DEMO-01042`      |
| Ordered test    | `OTS-DEMO-`  | `OTS-DEMO-001`        |
| Accession       | `ACC-DEMO-`  | `ACC-DEMO-004120`     |
| Specimen        | `SPC-DEMO-`  | `SPC-DEMO-009331`     |
| Aliquot         | `ALQ-DEMO-`  | `ALQ-DEMO-001`        |
| Work item       | `WRK-DEMO-`  | `WRK-DEMO-051820`     |
| Result          | `RES-DEMO-`  | `RES-DEMO-078210`     |
| Report          | `RPT-DEMO-`  | `RPT-DEMO-001`        |
| QC run          | `QC-DEMO-`   | `QC-DEMO-002145`      |
| Control lot     | `CTL-DEMO-`  | `CTL-DEMO-001`        |
| Equipment       | `EQP-DEMO-`  | `EQP-DEMO-014`        |
| Maintenance     | `MNT-DEMO-`  | `MNT-DEMO-001`        |
| Inventory item  | `INV-DEMO-`  | `INV-DEMO-001`        |
| Reagent lot     | `LOT-DEMO-`  | `LOT-DEMO-0087`       |

Patient episodes are referenced by a **fictional demo identifier only** (e.g.
`PT-DEMO-0042`) with no real names or protected data in URLs or fixtures.

## 5. Schemas, types & interpretation (Phase 1A)

The domain is implemented as Zod schemas with `z.infer` types under
[../src/domain/](../src/domain/) and re-exported from `src/domain/index.ts`:

- **Schema = runtime contract; type = compile-time shape.** Each entity schema
  parses **independently** — validating an `Order` does not require its specimens
  or results to exist. Cross-entity referential integrity is validated later,
  against the Phase 1B fixtures.
- **ID-based relationships only** — no embedded entity graphs, no recursive
  schemas.
- **Stored vs. calculated interpretation.** A result's `interpretation`
  (normal / abnormal / critical / …) is **stored presentation data**. The domain
  never derives it from the numeric value and implements no clinical decision
  logic. Frontend schema validation is data-shape validation, not clinical
  validation.
- **Transition metadata ≠ execution.** `getAllowedTransitions` and the status
  metadata describe documented possibilities; they never mutate or perform a
  transition. See [WORKFLOW_STATES.md](WORKFLOW_STATES.md).
