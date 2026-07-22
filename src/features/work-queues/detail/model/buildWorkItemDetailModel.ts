/**
 * Pure builder + lookup for the work-item detail model. Deterministic, read-only,
 * no mutation, no wall clock, no clinical logic, no interpretation, no capacity/
 * SLA/turnaround calculation. An unknown work-item id returns a
 * `{ kind: "not-found" }` lookup (never a fabricated item); a **broken required
 * relationship** of an existing work item throws a controlled
 * `WorkItemDetailModelError`. Optional relationships (assigned staff, equipment,
 * result, and optional timestamps) are handled explicitly and may be absent.
 */
import { OPERATIONAL_EXCEPTION_METADATA } from "../../../../domain/definitions.js";
import { deriveWorkItemActivity } from "./activity.js";
import {
  WorkItemDetailModelError,
  SPECIMEN_TYPE_LABELS,
  CONTAINER_TYPE_LABELS,
  STAFF_ROLE_LABELS,
  type WorkItemDetailLookup,
  type WorkItemDetailModel,
  type WorkItemDetailSource,
  type WorkItemResultContext,
} from "./types.js";

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

/**
 * Resolve a work-item detail model by id. Returns a discriminated lookup so the
 * page can render a safe not-found state; throws only on a broken required
 * relationship of an existing work item.
 */
export function buildWorkItemDetailLookup(
  source: WorkItemDetailSource,
  workItemId: string,
): WorkItemDetailLookup {
  const { organization, facility } = source;
  if (!organization)
    throw new WorkItemDetailModelError("organization metadata is missing.");
  if (!facility)
    throw new WorkItemDetailModelError("facility metadata is missing.");

  const workItem = source.workItems.find((w) => w.id === workItemId);
  if (!workItem) return { kind: "not-found", workItemId };

  const req = <T>(value: T | undefined, what: string): T => {
    if (value === undefined)
      throw new WorkItemDetailModelError(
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
  const sitesById = indexById(source.collectionSites);
  const facilitiesById = indexById(source.facilities);
  const staffById = indexById(source.staffUsers);
  const equipmentById = indexById(source.equipment);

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
  const order = req(ordersById.get(orderedTest.orderId), "order");
  const patient = req(patientsById.get(order.patientId), "patient");
  const department = req(
    departmentsById.get(workItem.departmentId),
    "department",
  );
  const testDepartment = req(
    departmentsById.get(testDef.departmentId),
    "test department",
  );
  const destinationFacility = req(
    facilitiesById.get(specimen.destinationFacilityId),
    "destination facility",
  );
  const site = req(sitesById.get(specimen.collectionSiteId), "collection site");

  // Optional relationships (may be absent — never fabricated).
  const staff = workItem.assignedUserId
    ? req(staffById.get(workItem.assignedUserId), "assigned staff")
    : null;
  const equipment = workItem.equipmentId
    ? req(equipmentById.get(workItem.equipmentId), "equipment")
    : null;
  const resultRecord =
    source.results.find((r) => r.workItemId === workItem.id) ?? null;

  const exceptionLabel = workItem.operationalException
    ? OPERATIONAL_EXCEPTION_METADATA[workItem.operationalException].label
    : null;

  const testLabel = `${testDef.code} · ${testDef.name}`;

  const resultContext: WorkItemResultContext | null = resultRecord
    ? {
        resultId: resultRecord.id,
        status: resultRecord.status,
        enteredAt: resultRecord.enteredAt ?? null,
        verifiedAt: resultRecord.verifiedAt ?? null,
        releasedAt: resultRecord.releasedAt ?? null,
      }
    : null;

  const activity = deriveWorkItemActivity({
    workItem,
    specimen,
    result: resultRecord,
    testLabel,
  });

  const model: WorkItemDetailModel = {
    identity: {
      workItemId: workItem.id,
      status: workItem.status,
      testCode: testDef.code,
      testName: testDef.name,
      priority: orderedTest.priority,
      operationalException: workItem.operationalException ?? null,
      operationalExceptionLabel: exceptionLabel,
      departmentId: department.id,
      departmentName: department.name,
    },
    core: {
      workItemId: workItem.id,
      status: workItem.status,
      queuedAt: workItem.queuedAt,
      startedAt: workItem.startedAt ?? null,
      completedAt: workItem.completedAt ?? null,
      targetCompletionAt: workItem.targetCompletionAt ?? null,
      operationalExceptionLabel: exceptionLabel,
      holdReason: workItem.holdReason ?? null,
    },
    orderedTest: {
      orderedTestId: orderedTest.id,
      code: testDef.code,
      name: testDef.name,
      status: orderedTest.status,
      departmentName: testDepartment.name,
    },
    assignment: {
      staffId: staff ? staff.id : null,
      staffName: staff ? staff.displayName : null,
      staffRoleLabel: staff
        ? (STAFF_ROLE_LABELS[staff.role] ?? staff.role)
        : null,
      equipmentId: equipment ? equipment.id : null,
      equipmentName: equipment ? equipment.name : null,
      equipmentModel: equipment ? equipment.model : null,
      equipmentStatus: equipment ? equipment.status : null,
    },
    routing: {
      facilityName: destinationFacility.name,
      departmentName: department.name,
      departmentCode: department.code,
      collectionSiteName: site.name,
      collectionSiteCode: site.code,
    },
    relationships: {
      order: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        priority: order.priority,
        demoPatientId: patient.id,
        patientDisplayName: patient.displayName,
      },
      specimen: {
        specimenId: specimen.id,
        accessionNumber: specimen.accessionNumber,
        specimenTypeLabel:
          SPECIMEN_TYPE_LABELS[specimen.specimenType] ?? specimen.specimenType,
        containerTypeLabel:
          CONTAINER_TYPE_LABELS[specimen.containerType] ??
          specimen.containerType,
        status: specimen.status,
        integrity: specimen.integrity,
      },
      orderedTest: {
        orderedTestId: orderedTest.id,
        code: testDef.code,
        name: testDef.name,
        status: orderedTest.status,
      },
      workItem: {
        workItemId: workItem.id,
        status: workItem.status,
        departmentName: department.name,
      },
      result: resultContext,
    },
    result: resultContext,
    activity,
    meta: {
      organizationName: organization.name,
      facilityName: facility.name,
      dataContextLabel: "Fictional demonstration data",
      timezone: "America/Chicago",
    },
  };

  return { kind: "found", model };
}
