/**
 * Pure builder for the Results Registry model. Deterministic, read-only, no
 * mutation, no wall clock (ordering uses epoch-minute parsing), no clinical
 * logic. **Interpretation is copied from storage, never derived** from the value
 * or a reference range. A reference range is shown ONLY when it is stored AND
 * demographically neutral; otherwise it is withheld. A broken required
 * relationship raises a controlled `ResultsListModelError`; an empty source
 * yields an empty (but valid) model.
 */
import {
  RESULT_INTERPRETATION_VALUES,
  RESULT_STATUS_VALUES,
  type OrderPriority,
  type ResultInterpretation,
  type ResultStatus,
  type ResultValue,
} from "../../../../domain/definitions.js";
import type { StaffRole } from "../../../../domain/index.js";
import { toEpochMinutes } from "../../../../demo/clock.js";
import {
  ResultsListModelError,
  SPECIMEN_TYPE_LABELS,
  type ResultRow,
  type ResultsListModel,
  type ResultsListSource,
} from "./types.js";

/** Business priority order (STAT → urgent → routine). */
export const PRIORITY_RANK: Record<OrderPriority, number> = {
  stat: 0,
  urgent: 1,
  routine: 2,
};

/** Canonical interpretation order for the Interpretation column sort. */
export const INTERPRETATION_SORT_ORDER: readonly ResultInterpretation[] =
  RESULT_INTERPRETATION_VALUES;

/** Canonical result lifecycle order for the Status column sort. */
export const RESULT_STATUS_SORT_ORDER: readonly ResultStatus[] =
  RESULT_STATUS_VALUES;

/** Explicit cross-kind order for the Value column sort (never coerce text→number). */
export const VALUE_KIND_ORDER: readonly ResultValue["kind"][] = [
  "numeric",
  "textual",
  "qualitative",
];

/**
 * Interpretation attention tier for the **Demonstration review order** (a visual
 * presentation choice — NOT patient triage or clinical prioritization): stored
 * critical flags first, then other stored abnormal/indeterminate flags, then
 * normal/not-applicable. Derived from the STORED interpretation only.
 */
export const INTERPRETATION_ATTENTION_RANK: Record<
  ResultInterpretation,
  number
> = {
  "critical-low": 0,
  "critical-high": 0,
  "abnormal-low": 1,
  "abnormal-high": 1,
  indeterminate: 1,
  normal: 2,
  "not-applicable": 2,
};

/**
 * Workflow attention order for the demonstration review order — items still
 * awaiting review surface before terminal ones. A presentation choice, not a
 * compliance or turnaround signal.
 */
export const STATUS_ATTENTION_RANK: Record<ResultStatus, number> = {
  "awaiting-review": 0,
  preliminary: 1,
  pending: 2,
  amended: 3,
  verified: 4,
  released: 5,
};

/** Staff role display labels (presentation only). */
const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  "laboratory-director": "Laboratory director",
  "section-supervisor": "Section supervisor",
  "medical-laboratory-scientist": "Medical laboratory scientist",
  "accessioning-technician": "Accessioning technician",
  "quality-manager": "Quality manager",
  "inventory-coordinator": "Inventory coordinator",
  administrator: "Administrator",
};

/**
 * Format a stored `ResultValue` to a display/sort string. Numeric appends its
 * stored unit when present; textual/qualitative pass their stored text through.
 * Never recalculates or normalizes.
 */
export function formatResultValue(
  value: ResultValue,
  unit?: string | null,
): string {
  if (value.kind === "numeric") {
    const u = unit ?? value.unit;
    return u ? `${value.value} ${u}` : String(value.value);
  }
  return value.value;
}

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

/** Most-recent applicable stored result timestamp (released → verified → entered). */
function resultStamp(row: {
  releasedAt: string | null;
  verifiedAt: string | null;
  enteredAt: string | null;
}): number {
  const stamp = row.releasedAt ?? row.verifiedAt ?? row.enteredAt;
  return stamp ? toEpochMinutes(stamp) : Number.NEGATIVE_INFINITY;
}

export function buildResultsListModel(
  source: ResultsListSource,
): ResultsListModel {
  const { organization, facility } = source;
  if (!organization)
    throw new ResultsListModelError("organization metadata is missing.");
  if (!facility)
    throw new ResultsListModelError("facility metadata is missing.");

  const departmentsById = indexById(source.departments);
  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const specimensById = indexById(source.specimens);
  const ordersById = indexById(source.orders);
  const patientsById = indexById(source.demoPatients);
  const facilitiesById = indexById(source.facilities);
  const workItemsById = indexById(source.workItems);
  const staffById = indexById(source.staffUsers);
  const rangesById = indexById(source.referenceRanges);

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new ResultsListModelError(`${what} not found for result ${id}.`);
    return value;
  };

  const staffName = (id: string | undefined) =>
    id ? (staffById.get(id)?.displayName ?? null) : null;
  const staffRole = (id: string | undefined) => {
    if (!id) return null;
    const role = staffById.get(id)?.role;
    return role ? (STAFF_ROLE_LABELS[role] ?? role) : null;
  };

  const rows: ResultRow[] = source.results.map((r) => {
    const ot = req(orderedTestsById.get(r.orderedTestId), "ordered test", r.id);
    const def = req(
      testDefsById.get(r.testDefinitionId),
      "test definition",
      r.id,
    );
    const workItem = req(workItemsById.get(r.workItemId), "work item", r.id);
    const specimen = req(specimensById.get(r.specimenId), "specimen", r.id);
    const order = req(ordersById.get(specimen.orderId), "order", r.id);
    const patient = req(patientsById.get(specimen.patientId), "patient", r.id);
    const department = req(
      departmentsById.get(def.departmentId),
      "department",
      r.id,
    );
    const destinationFacility = req(
      facilitiesById.get(specimen.destinationFacilityId),
      "destination facility",
      r.id,
    );

    // Reference range: display ONLY a stored, demographically-neutral range.
    // A sex- or age-specific range would require unstored demographic context to
    // select, so it is withheld ("Reference range not displayed").
    const range = r.referenceRangeId
      ? (rangesById.get(r.referenceRangeId) ?? null)
      : null;
    const referenceRangeDisplay =
      range &&
      range.applicabilitySex === "any" &&
      range.ageMinYears === undefined &&
      range.ageMaxYears === undefined
        ? range.displayText
        : null;

    const specimenTypeLabel =
      SPECIMEN_TYPE_LABELS[specimen.specimenType] ?? specimen.specimenType;

    // Search over identifiers + relationship context ONLY — never the result
    // payload (numeric/textual/qualitative values are intentionally excluded).
    const searchText = [
      r.id,
      def.code,
      def.name,
      specimen.accessionNumber,
      specimen.id,
      order.orderNumber,
      patient.displayName,
      patient.id,
      workItem.id,
      department.name,
      department.code,
    ]
      .join(" ")
      .toLowerCase();

    return {
      resultId: r.id,
      value: r.value,
      valueKind: r.value.kind,
      valueUnit:
        r.value.kind === "numeric" ? (r.unit ?? r.value.unit ?? null) : null,
      numericValue: r.value.kind === "numeric" ? r.value.value : null,
      interpretation: r.interpretation,
      status: r.status,
      enteredAt: r.enteredAt ?? null,
      verifiedAt: r.verifiedAt ?? null,
      releasedAt: r.releasedAt ?? null,
      amendedAt: r.amendedAt ?? null,
      enteredByName: staffName(r.enteredById),
      enteredByRole: staffRole(r.enteredById),
      verifiedByName: staffName(r.verifiedById),
      verifiedByRole: staffRole(r.verifiedById),
      testDefinitionId: def.id,
      testCode: def.code,
      testName: def.name,
      orderedTestId: ot.id,
      orderedTestStatus: ot.status,
      workItemId: workItem.id,
      workItemStatus: workItem.status,
      specimenId: specimen.id,
      accessionNumber: specimen.accessionNumber,
      specimenType: specimen.specimenType,
      specimenTypeLabel,
      specimenStatus: specimen.status,
      orderId: order.id,
      orderNumber: order.orderNumber,
      priority: order.priority,
      demoPatientId: patient.id,
      patientDisplayName: patient.displayName,
      departmentId: department.id,
      departmentName: department.name,
      departmentCode: department.code,
      facilityName: destinationFacility.name,
      referenceRangeDisplay,
      searchText,
    };
  });

  /*
   * Demonstration review order (a visual presentation choice, NOT patient triage
   * or clinical prioritization): stored critical interpretation → other stored
   * abnormal/indeterminate → workflow attention → priority (STAT→urgent→routine)
   * → most recent applicable stored timestamp (newest first) → stable result id.
   * Every tier reads STORED fields only; nothing is calculated from a value.
   */
  const ordered = [...rows].sort((a, b) => {
    const it =
      INTERPRETATION_ATTENTION_RANK[a.interpretation] -
      INTERPRETATION_ATTENTION_RANK[b.interpretation];
    if (it !== 0) return it;
    const st =
      STATUS_ATTENTION_RANK[a.status] - STATUS_ATTENTION_RANK[b.status];
    if (st !== 0) return st;
    const pr = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pr !== 0) return pr;
    const ts = resultStamp(b) - resultStamp(a); // newest first
    if (ts !== 0) return ts;
    return a.resultId < b.resultId ? -1 : a.resultId > b.resultId ? 1 : 0;
  });

  const departments = [...source.departments]
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map((d) => ({ id: d.id, name: d.name }));

  return {
    rows: ordered,
    departments,
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };
}
