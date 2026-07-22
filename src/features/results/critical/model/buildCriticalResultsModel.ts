/**
 * Pure builder for the Critical Results model. Deterministic, read-only, no
 * mutation, no wall clock, no clinical logic. **Membership is decided ONLY by the
 * stored `interpretation` flag** (`critical-low` / `critical-high`) — never by the
 * value, reference range, test, status, or priority. Interpretation, value, and
 * status are copied straight from storage. A broken required relationship raises a
 * controlled `CriticalResultsModelError`; a dataset with no critical results yields
 * a valid **empty** model (the source-empty state).
 */
import {
  RESULT_INTERPRETATION_METADATA,
  RESULT_INTERPRETATION_VALUES,
  type ResultInterpretation,
} from "../../../../domain/definitions.js";
import type { StaffRole } from "../../../../domain/index.js";
import {
  CriticalResultsModelError,
  CRITICAL_INTERPRETATIONS,
  SPECIMEN_TYPE_LABELS,
  type CriticalInterpretation,
  type CriticalResultRow,
  type CriticalResultsModel,
  type CriticalResultsSource,
} from "./types.js";

const CRITICAL_SET = new Set<ResultInterpretation>(CRITICAL_INTERPRETATIONS);

/** Canonical interpretation order (critical-low before critical-high). */
const INTERP_ORDER = (i: CriticalInterpretation) =>
  RESULT_INTERPRETATION_VALUES.indexOf(i);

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

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

export function buildCriticalResultsModel(
  source: CriticalResultsSource,
): CriticalResultsModel {
  const { organization, facility } = source;
  if (!organization)
    throw new CriticalResultsModelError("organization metadata is missing.");
  if (!facility)
    throw new CriticalResultsModelError("facility metadata is missing.");

  const departmentsById = indexById(source.departments);
  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const workItemsById = indexById(source.workItems);
  const specimensById = indexById(source.specimens);
  const ordersById = indexById(source.orders);
  const patientsById = indexById(source.demoPatients);
  const facilitiesById = indexById(source.facilities);
  const equipmentById = indexById(source.equipment);
  const staffById = indexById(source.staffUsers);
  const rangesById = indexById(source.referenceRanges);

  const req = <T>(value: T | undefined, what: string, id: string): T => {
    if (value === undefined)
      throw new CriticalResultsModelError(
        `${what} not found for critical result ${id}.`,
      );
    return value;
  };

  const staffName = (id: string | undefined) =>
    id ? (staffById.get(id)?.displayName ?? null) : null;
  const staffRole = (id: string | undefined) => {
    if (!id) return null;
    const role = staffById.get(id)?.role;
    return role ? (STAFF_ROLE_LABELS[role] ?? role) : null;
  };

  // Membership: stored interpretation ONLY.
  const critical = source.results.filter((r) =>
    CRITICAL_SET.has(r.interpretation),
  );

  const rows: CriticalResultRow[] = critical.map((r) => {
    const interpretation = r.interpretation as CriticalInterpretation;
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
    const equipment = workItem.equipmentId
      ? req(equipmentById.get(workItem.equipmentId), "equipment", r.id)
      : null;

    // Reference range: stored + demographically neutral only.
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

    return {
      resultId: r.id,
      value: r.value,
      valueKind: r.value.kind,
      valueUnit:
        r.value.kind === "numeric" ? (r.unit ?? r.value.unit ?? null) : null,
      interpretation,
      interpretationLabel: RESULT_INTERPRETATION_METADATA[interpretation].label,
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
      specimenTypeLabel:
        SPECIMEN_TYPE_LABELS[specimen.specimenType] ?? specimen.specimenType,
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
      equipmentName: equipment ? equipment.name : null,
      equipmentStatus: equipment ? equipment.status : null,
      referenceRangeDisplay,
    };
  });

  /*
   * Deterministic demonstration order (stored fields only, NOT triage): stored
   * interpretation (critical-low before critical-high) → stable result id.
   */
  const ordered = [...rows].sort((a, b) => {
    const it = INTERP_ORDER(a.interpretation) - INTERP_ORDER(b.interpretation);
    if (it !== 0) return it;
    return a.resultId < b.resultId ? -1 : a.resultId > b.resultId ? 1 : 0;
  });

  // Departments that actually have a critical row (for the restrained filter).
  const seen = new Map<string, string>();
  for (const row of ordered) seen.set(row.departmentId, row.departmentName);
  const departments = [...seen.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  return {
    rows: ordered,
    departments,
    acknowledgmentRepresented: false,
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };
}
