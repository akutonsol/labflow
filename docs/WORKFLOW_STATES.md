# LabFlow — Workflow State Contracts

Controlled demonstration state machines. Each state has a canonical machine
value, a human label, a meaning, allowed next states, terminal marker, a semantic
visual tone, and whether an existing theme token fits. **These are demonstration
states** — transitions illustrate a plausible flow and never represent clinically
valid authorization. Interactive vs. presentation-only is flagged per machine.

## Implementation (Phase 1A)

These contracts are implemented as Zod-backed readonly metadata:

- Status values + metadata: [../src/domain/workflow/statuses.ts](../src/domain/workflow/statuses.ts)
- Allowed transitions + `getAllowedTransitions`: [../src/domain/workflow/transitions.ts](../src/domain/workflow/transitions.ts)
- Priority / integrity / interpretation / exception: [../src/domain/workflow/classifications.ts](../src/domain/workflow/classifications.ts)

Machine values in code **exactly match this document** (enforced by tests). Each
status/classification carries a constrained `tone`
(`neutral|info|brand|success|warning|danger|critical`) and, for classifications,
an abstract non-color `indicator` key — never a raw color. The nuanced lab tokens
in the tables below (status-in-progress, status-pending, result-critical, …) are
resolved by the Phase 1C StatusBadge from the status value + tone. Transitions are
**metadata, not execution** — nothing here performs or authorizes a transition.

## Token & accessibility notes

- **Existing semantic tokens:** `success`, `warning`, `danger`, `info`,
  `neutral` (surface-sunken + fg-muted), `brand`, and the lab set
  `status-pending`, `status-in-progress`, `status-completed`, `status-rejected`,
  `result-normal`, `result-abnormal`, `result-critical` (each with a `-subtle`).
- **Status display primitives (Phase 1C — built):**
  [`WorkflowStatusBadge`](../src/components/status/WorkflowStatusBadge.tsx) and the
  classification badges (`PriorityBadge`, `SpecimenIntegrityBadge`,
  `ResultInterpretationBadge`, `OperationalExceptionBadge`) render these states.
  They read labels/descriptions/tone from the domain metadata and map the
  `SemanticTone` (incl. `critical` → `result-critical`) to tokens via the single
  presentation layer ([`presentation.ts`](../src/components/status/presentation.ts)).
  **No new theme tokens were needed** — the existing token set covers all seven
  tones at WCAG AA; per-status distinctions are carried by label + icon.
- **Never color-only:** every status renders **label text + a shape/icon or dot**
  (per [../src/components/ui/Badge/Badge.tsx](../src/components/ui/Badge/Badge.tsx)
  `withDot`), so meaning survives without color perception. Directional/critical
  states add glyphs (▲ ▼, alert icon).

## 1. Order status — interactive (demo)

| Value         | Label       | Meaning                             | Next states            | Terminal | Tone            | Token                         |
| ------------- | ----------- | ----------------------------------- | ---------------------- | -------- | --------------- | ----------------------------- |
| `draft`       | Draft       | Being created, not submitted        | received, cancelled    | —        | neutral         | ✅ neutral                    |
| `received`    | Received    | Submitted and accepted into the lab | in-progress, cancelled | —        | info            | ✅ info                       |
| `in-progress` | In progress | Specimens/tests being worked        | completed, cancelled   | —        | in-progress     | ✅ status-in-progress         |
| `completed`   | Completed   | All work done/released              | (amend via result)     | ✔        | success         | ✅ status-completed / success |
| `cancelled`   | Cancelled   | Order withdrawn                     | —                      | ✔        | neutral (muted) | ✅ neutral                    |

## 2. Specimen status — interactive for accessioning (demo)

| Value           | Label         | Meaning                          | Next states             | Terminal | Tone        | Token                       |
| --------------- | ------------- | -------------------------------- | ----------------------- | -------- | ----------- | --------------------------- |
| `expected`      | Expected      | Ordered, not yet collected       | collected, rejected     | —        | neutral     | ✅ neutral                  |
| `collected`     | Collected     | Drawn at a collection site       | received, rejected      | —        | info        | ✅ info                     |
| `received`      | Received      | Arrived at the lab               | accessioned, rejected   | —        | info        | ✅ info                     |
| `accessioned`   | Accessioned   | Registered with accession number | in-processing, rejected | —        | brand       | ✅ brand                    |
| `in-processing` | In processing | Aliquoted / on the bench         | completed, rejected     | —        | in-progress | ✅ status-in-progress       |
| `completed`     | Completed     | All tests done                   | —                       | ✔        | success     | ✅ status-completed         |
| `rejected`      | Rejected      | Unusable (see integrity)         | —                       | ✔        | rejected    | ✅ status-rejected / danger |

## 3. Work-item status — interactive (demo)

| Value             | Label           | Meaning                        | Next states              | Terminal | Tone        | Token                 |
| ----------------- | --------------- | ------------------------------ | ------------------------ | -------- | ----------- | --------------------- |
| `queued`          | Queued          | Waiting in a work queue        | assigned, blocked        | —        | pending     | ✅ status-pending     |
| `assigned`        | Assigned        | Claimed by a scientist         | in-progress, blocked     | —        | info        | ✅ info               |
| `in-progress`     | In progress     | Being performed                | awaiting-review, blocked | —        | in-progress | ✅ status-in-progress |
| `awaiting-review` | Awaiting review | Result entered, needs check    | completed, blocked       | —        | warning     | ✅ warning            |
| `completed`       | Completed       | Reviewed/verified              | —                        | ✔        | success     | ✅ status-completed   |
| `blocked`         | Blocked         | Held (QC/instrument/recollect) | queued, in-progress      | —        | danger      | ✅ danger             |

## 4. Result status — **presentation-only** verification/release

| Value             | Label           | Meaning                      | Next states                  | Terminal | Tone    | Token               |
| ----------------- | --------------- | ---------------------------- | ---------------------------- | -------- | ------- | ------------------- |
| `pending`         | Pending         | No value yet                 | preliminary, awaiting-review | —        | pending | ✅ status-pending   |
| `preliminary`     | Preliminary     | Provisional value shown      | awaiting-review              | —        | info    | ✅ info             |
| `awaiting-review` | Awaiting review | Entered, needs verification  | verified                     | —        | warning | ✅ warning          |
| `verified`        | Verified        | Checked (presentation-only)  | released, amended            | —        | success | ✅ status-completed |
| `released`        | Released        | On the report (presentation) | amended                      | ~        | brand   | ✅ brand            |
| `amended`         | Amended         | Corrected after release      | released                     | —        | warning | ✅ warning          |

> **Verification, release, and amend are presentation-only** in V1 — the controls
> render and animate but perform no real clinical action.

## 5. QC status — interactive views, presentation-only review (demo)

| Value          | Label        | Meaning               | Next states                  | Terminal | Tone        | Token                       |
| -------------- | ------------ | --------------------- | ---------------------------- | -------- | ----------- | --------------------------- |
| `scheduled`    | Scheduled    | Planned QC run        | in-progress                  | —        | neutral     | ✅ neutral                  |
| `in-progress`  | In progress  | Running               | passed, warning, failed      | —        | in-progress | ✅ status-in-progress       |
| `passed`       | Passed       | Within control limits | —                            | ✔        | success     | ✅ result-normal / success  |
| `warning`      | Warning      | Within warning limits | under-review, passed, failed | —        | warning     | ✅ warning                  |
| `failed`       | Failed       | Out of control limits | under-review                 | —        | danger      | ✅ result-critical / danger |
| `under-review` | Under review | Being investigated    | passed, failed               | —        | info        | ✅ info                     |

## 6. Equipment status — presentation-only actions (demo)

| Value         | Label       | Meaning             | Next states                         | Terminal | Tone           | Token                                        |
| ------------- | ----------- | ------------------- | ----------------------------------- | -------- | -------------- | -------------------------------------------- |
| `online`      | Online      | Ready               | busy, maintenance, warning, offline | —        | success        | ✅ success                                   |
| `busy`        | Busy        | Actively processing | online, warning, offline            | —        | in-progress    | ✅ status-in-progress                        |
| `maintenance` | Maintenance | Scheduled service   | online, offline                     | —        | warning        | ✅ warning                                   |
| `warning`     | Warning     | Needs attention     | maintenance, offline, online        | —        | warning        | ✅ warning                                   |
| `offline`     | Offline     | Not available       | online, maintenance                 | —        | neutral/danger | ✅ neutral (muted); consider dedicated later |

## 7. Inventory status — presentation-only adjustments (demo)

| Value          | Label         | Meaning             | Next states                      | Terminal | Tone         | Token                                    |
| -------------- | ------------- | ------------------- | -------------------------------- | -------- | ------------ | ---------------------------------------- |
| `in-stock`     | In stock      | Adequate quantity   | low-stock, expiring, quarantined | —        | success      | ✅ success                               |
| `low-stock`    | Low stock     | Below reorder point | in-stock, out-of-stock, expiring | —        | warning      | ✅ warning                               |
| `expiring`     | Expiring soon | Near expiry         | expired, in-stock, quarantined   | —        | warning      | ✅ warning                               |
| `expired`      | Expired       | Past expiry         | quarantined, out-of-stock        | ~        | danger       | ✅ danger                                |
| `out-of-stock` | Out of stock  | None available      | in-stock                         | —        | danger       | ✅ danger                                |
| `quarantined`  | Quarantined   | Held from use       | in-stock, out-of-stock           | —        | info/neutral | ✅ info; consider dedicated "hold" later |

### New tokens likely required later

Most states reuse existing tokens (label text disambiguates shared tones). Two
**optional future tokens** are flagged, not required for V1: a dedicated
**`offline`/inactive** tone and a **`hold`/quarantine** tone. Any addition follows
the token pipeline in [CUSTOMIZATION.md](CUSTOMIZATION.md) (edit theme →
`theme:generate` → commit) and the `StatusBadge` tone set.

---

## 8. Priority contract — Order priority

| Value     | Label   | Tone    | Non-color indicator                   |
| --------- | ------- | ------- | ------------------------------------- |
| `routine` | Routine | neutral | plain label, no emphasis              |
| `urgent`  | Urgent  | warning | clock icon + "Urgent"                 |
| `stat`    | STAT    | danger  | filled badge, alert icon, bold "STAT" |

## 9. Specimen integrity contract

| Value                   | Label              | Tone    | Non-color indicator          |
| ----------------------- | ------------------ | ------- | ---------------------------- |
| `acceptable`            | Acceptable         | success | check icon                   |
| `hemolyzed`             | Hemolyzed          | warning | droplet-warning icon + label |
| `clotted`               | Clotted            | warning | icon + label                 |
| `insufficient`          | Insufficient (QNS) | warning | icon + label                 |
| `mislabeled`            | Mislabeled         | danger  | alert icon + label           |
| `leaking`               | Leaking            | danger  | alert icon + label           |
| `temperature-excursion` | Temp excursion     | danger  | thermometer icon + label     |

## 10. Result interpretation contract

| Value            | Label         | Tone            | Non-color indicator      |
| ---------------- | ------------- | --------------- | ------------------------ |
| `normal`         | Normal        | result-normal   | no flag                  |
| `abnormal-low`   | Low           | result-abnormal | **L** flag + ▼           |
| `abnormal-high`  | High          | result-abnormal | **H** flag + ▲           |
| `critical-low`   | Critical low  | result-critical | **LL** + ▼▼ + alert icon |
| `critical-high`  | Critical high | result-critical | **HH** + ▲▲ + alert icon |
| `indeterminate`  | Indeterminate | warning/neutral | "?" glyph + label        |
| `not-applicable` | N/A           | neutral         | em-dash                  |

## 11. Operational exception contract

| Value                    | Label                  | Tone    | Non-color indicator |
| ------------------------ | ---------------------- | ------- | ------------------- |
| `delayed`                | Delayed                | warning | clock icon          |
| `recollection-requested` | Recollection requested | warning | repeat icon         |
| `instrument-hold`        | Instrument hold        | danger  | pause/alert icon    |
| `qc-hold`                | QC hold                | danger  | shield-alert icon   |
| `manual-review-required` | Manual review required | warning | eye/flag icon       |

Every priority, integrity, interpretation, and exception indicator pairs a
**label and a glyph/icon** with its tone — color is never the sole signal.
