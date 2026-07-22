/**
 * Pure builder + lookup for the Result Entry Workbench. Deterministic, read-only,
 * no mutation, no wall clock, no clinical logic. It resolves one work item's
 * stored relationships plus its **stored fictional result** (when present) and a
 * demographically-neutral reference range (else withheld). An unknown work-item
 * id returns a `{ kind: "not-found" }` lookup (never a fabricated item); a broken
 * **required** relationship throws `ResultWorkbenchModelError`. Optional result,
 * equipment, and range are handled explicitly and may be absent. Interpretation
 * is read straight from the stored result — never derived.
 */
import { OPERATIONAL_EXCEPTION_METADATA } from "../../../../domain/definitions.js";
import {
  ResultWorkbenchModelError,
  SPECIMEN_TYPE_LABELS,
  type ResultWorkbenchLookup,
  type ResultWorkbenchModel,
  type ResultWorkbenchSource,
  type WorkbenchExistingResult,
} from "./types.js";

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

export function buildResultWorkbenchLookup(
  source: ResultWorkbenchSource,
  workItemId: string,
): ResultWorkbenchLookup {
  const { organization, facility } = source;
  if (!organization)
    throw new ResultWorkbenchModelError("organization metadata is missing.");
  if (!facility)
    throw new ResultWorkbenchModelError("facility metadata is missing.");

  const workItem = source.workItems.find((w) => w.id === workItemId);
  if (!workItem) return { kind: "not-found", workItemId };

  const req = <T>(value: T | undefined, what: string): T => {
    if (value === undefined)
      throw new ResultWorkbenchModelError(
        `${what} not found for work item ${workItem.id}.`,
      );
    return value;
  };

  const departmentsById = indexById(source.departments);
  const orderedTestsById = indexById(source.orderedTests);
  const testDefsById = indexById(source.testDefinitions);
  const specimensById = indexById(source.specimens);
  const ordersById = indexById(source.orders);
  const patientsById = indexById(source.demoPatients);
  const facilitiesById = indexById(source.facilities);
  const sitesById = indexById(source.collectionSites);
  const equipmentById = indexById(source.equipment);
  const rangesById = indexById(source.referenceRanges);

  // Required relationships.
  const orderedTest = req(
    orderedTestsById.get(workItem.orderedTestId),
    "ordered test",
  );
  const testDef = req(
    testDefsById.get(orderedTest.testDefinitionId),
    "test definition",
  );
  const specimen = req(specimensById.get(workItem.specimenId), "specimen");
  const order = req(ordersById.get(specimen.orderId), "order");
  const patient = req(patientsById.get(specimen.patientId), "patient");
  const department = req(
    departmentsById.get(workItem.departmentId),
    "department",
  );
  const destinationFacility = req(
    facilitiesById.get(specimen.destinationFacilityId),
    "destination facility",
  );
  const site = req(sitesById.get(specimen.collectionSiteId), "collection site");

  // Optional relationships (never fabricated).
  const equipment = workItem.equipmentId
    ? req(equipmentById.get(workItem.equipmentId), "equipment")
    : null;
  const resultRecord =
    source.results.find((r) => r.workItemId === workItem.id) ?? null;

  const exceptionLabel = workItem.operationalException
    ? OPERATIONAL_EXCEPTION_METADATA[workItem.operationalException].label
    : null;

  // Reference range: display ONLY a stored, demographically-neutral range. A sex-
  // or age-specific range needs unstored demographic context to select safely.
  const range =
    resultRecord && resultRecord.referenceRangeId
      ? (rangesById.get(resultRecord.referenceRangeId) ?? null)
      : null;
  const referenceRangeDisplay =
    range &&
    range.applicabilitySex === "any" &&
    range.ageMinYears === undefined &&
    range.ageMaxYears === undefined
      ? range.displayText
      : null;

  const existingResult: WorkbenchExistingResult | null = resultRecord
    ? {
        resultId: resultRecord.id,
        value: resultRecord.value,
        valueKind: resultRecord.value.kind,
        valueUnit:
          resultRecord.value.kind === "numeric"
            ? (resultRecord.unit ?? resultRecord.value.unit ?? null)
            : null,
        interpretation: resultRecord.interpretation,
        status: resultRecord.status,
        enteredAt: resultRecord.enteredAt ?? null,
        verifiedAt: resultRecord.verifiedAt ?? null,
        releasedAt: resultRecord.releasedAt ?? null,
        amendedAt: resultRecord.amendedAt ?? null,
      }
    : null;

  const specimenTypeLabel =
    SPECIMEN_TYPE_LABELS[specimen.specimenType] ?? specimen.specimenType;

  const model: ResultWorkbenchModel = {
    identity: {
      workItemId: workItem.id,
      workItemStatus: workItem.status,
      testCode: testDef.code,
      testName: testDef.name,
      priority: orderedTest.priority,
      accessionNumber: specimen.accessionNumber,
      operationalException: workItem.operationalException ?? null,
      operationalExceptionLabel: exceptionLabel,
    },
    context: {
      workItemId: workItem.id,
      workItemStatus: workItem.status,
      orderedTestId: orderedTest.id,
      orderedTestStatus: orderedTest.status,
      testCode: testDef.code,
      testName: testDef.name,
      departmentName: department.name,
      departmentCode: department.code,
      facilityName: destinationFacility.name,
      collectionSiteName: site.name,
      specimenId: specimen.id,
      accessionNumber: specimen.accessionNumber,
      specimenTypeLabel,
      specimenStatus: specimen.status,
      integrity: specimen.integrity,
      orderId: order.id,
      orderNumber: order.orderNumber,
      priority: order.priority,
      demoPatientId: patient.id,
      patientDisplayName: patient.displayName,
      equipmentName: equipment ? equipment.name : null,
      equipmentStatus: equipment ? equipment.status : null,
      operationalExceptionLabel: exceptionLabel,
      referenceRangeDisplay,
      defaultUnit: testDef.defaultUnit ?? null,
    },
    existingResult,
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };

  return { kind: "found", model };
}
