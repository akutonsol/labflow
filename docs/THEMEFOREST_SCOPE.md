# LabFlow — ThemeForest Scope & Feature Matrix

An honest statement of what a buyer receives. LabFlow is a **frontend
demonstration template**. It must never be described as a working LIMS, a medical
device, or a compliant/certified product, and it makes **no HIPAA, regulatory,
clinical-validation, or production-readiness claims**.

## Categories

- **INCLUDED** — real, shipped frontend: interactive demonstrations,
  presentation-only examples, and reusable components/patterns.
- **NOT INCLUDED** — not in the product at all; the buyer must build it.
- **PRESENTATION-ONLY** — the control/screen is included and looks real, but
  performs **no** real action (no persistence, no network, no authorization).

## INCLUDED (shipped frontend)

| Item                                                                               | Notes            |
| ---------------------------------------------------------------------------------- | ---------------- |
| Design system (tokens, light/dark, Tailwind 4)                                     | Built (Phase 0C) |
| Responsive app shell (sidebar, drawer, header, breadcrumbs)                        | Built (Phase 0D) |
| ~34 required screens across 11 modules                                             | Phases 2–11      |
| Operations dashboard, orders list & details (functional read-only)                 | Phases 2–3       |
| Test catalog browser (functional read-only: search/filter/detail)                  | Built (Phase 3D) |
| Specimen list (functional read-only: search/filter/sort/paginate)                  | Built (Phase 4A) |
| Specimen detail (functional read-only: tabs + derived activity)                    | Built (Phase 4C) |
| Unified work queue (functional read-only: search/filter/sort/paginate)             | Built (Phase 5A) |
| Department work queue (functional read-only: scoped queue + context)               | Built (Phase 5B) |
| Work-item detail (functional read-only: tabs + relationships + activity)           | Built (Phase 5C) |
| Results registry (functional read-only: values, interpretation, filters)           | Built (Phase 6A) |
| Result entry workbench (interactive presentation-only draft demo)                  | Built (Phase 6B) |
| Critical results workspace (read-only master-detail + presentation-only ack)       | Built (Phase 6C) |
| Order report preview (read-only, print-optimized; browser print only)              | Built (Phase 6D) |
| Quality control overview (read-only: stored-status distribution + filters)         | Built (Phase 7A) |
| QC runs registry (read-only: stored runs, sortable table, search/filters)          | Built (Phase 7B) |
| QC run detail (read-only: stored measurement/relationships/activity)               | Built (Phase 7C) |
| Equipment registry (read-only: status, placement, maintenance/QC/work context)     | Built (Phase 8A) |
| Equipment detail (read-only: identity, maintenance history + activity, QC/work)    | Built (Phase 8B) |
| Inventory registry (read-only: status, quantity, placement, reagent-lot context)   | Built (Phase 9A) |
| Reagents & supplies browser (read-only master-detail: item identity + stored lots) | Built (Phase 9B) |
| Reusable UI patterns (tables, charts, badges, forms, dialogs, …)                   | Phase 1          |
| Coherent fictional dataset (fixtures + repositories)                               | Phase 1          |
| Dashboards & analytics computed from fixtures                                      | Phases 2, 10     |
| Accessibility (landmarks, focus, keyboard, non-color status)                       | Throughout       |
| Documentation (install, customize, architecture, this blueprint)                   | Throughout       |

## NOT INCLUDED (buyer must provide)

| Item                                                           |
| -------------------------------------------------------------- |
| Backend / server                                               |
| Database / persistence                                         |
| Real authentication & authorization                            |
| External medical integrations (EHR/EMR, HL7/FHIR, instruments) |
| Production clinical logic / decision support                   |
| Real report delivery (print/fax/email/portal)                  |
| Real notifications (email/SMS/push)                            |
| Real instrument/analyzer connections                           |
| Regulatory compliance (HIPAA, CLIA, CAP, IVDR, etc.)           |

## PRESENTATION-ONLY (included, but not functional)

These render, animate, and read realistically, but take **no** real action and
are labeled honestly in the UI:

| Item                                                            | Behavior in template                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Create order (`/orders/new`, Phase 3C)                          | interactive 4-step form (RHF+Zod); completing it saves **nothing** — no dataset mutation, Orders-list entry, storage, or network. Does not even edit local demo state. Labeled "no order will be saved."                                                                                                                                                     |
| Accessioning workspace (`/specimens/accessioning`, Phase 4B)    | interactive master-detail queue + local form; completing it saves **nothing** — no dataset mutation, status transition, accession-number generation, aliquot/work-item creation, storage, network, barcode scan, or label print. Labeled prominently.                                                                                                        |
| Result entry workbench (`/results/items/:workItemId`, Phase 6B) | interactive draft → review → completion for one work item; completing it saves **nothing** — no result created/edited, no id generated, no status/verification/release/amendment/acknowledgement, no storage, network, or notification. The stored fictional result baseline is read-only. Labeled prominently.                                              |
| Critical results acknowledgment (`/results/critical`, Phase 6C) | interactive note + confirm → review → completion for a selected critical record; completing it **acknowledges, records, notifies, escalates, and persists nothing** — no acknowledgment/audit event, no recipient/communication, no status change, no storage/network/notification. Acknowledgment state is shown as "not represented". Labeled prominently. |
| Result verification / release controls                          | UI only; no clinical release occurs                                                                                                                                                                                                                                                                                                                          |
| Critical-result acknowledgement                                 | UI only; no alerting occurs                                                                                                                                                                                                                                                                                                                                  |
| User / role management                                          | edits local demo state only; no real accounts                                                                                                                                                                                                                                                                                                                |
| Equipment / maintenance actions                                 | none — the Equipment Registry (8A) and Detail (8B) are fully read-only: no connect/restart/calibrate/schedule/start/complete/cancel/assign/lockout, no telemetry, no readiness/uptime/overdue calculation                                                                                                                                                    |
| Inventory / stock actions                                       | none — the Inventory Registry (9A) is fully read-only: no reorder/purchase/receive/adjust/transfer/discard/quarantine/activate/scan, and no low-stock/expiry/days-of-supply/value calculation                                                                                                                                                                |
| Sign-in & password recovery                                     | navigates; **no authentication**                                                                                                                                                                                                                                                                                                                             |
| Report generation                                               | renders a print-style preview only                                                                                                                                                                                                                                                                                                                           |
| Search & notifications (header)                                 | search is "planned"; notifications show empty state                                                                                                                                                                                                                                                                                                          |

## Honesty rules for the product page & docs

- State plainly: frontend template, fictional data, no backend, not a LIMS, no
  compliance/production-readiness claims.
- Clearly mark presentation-only features wherever shown.
- Never imply the template authorizes clinical decisions or releases results.
- All demo people/organizations/identifiers are fictional (Northstar Diagnostics,
  Dr. Maya Chen, `PT-DEMO-####`).

Marketing copy and store screenshots are produced in **Phase 12**, not now.
