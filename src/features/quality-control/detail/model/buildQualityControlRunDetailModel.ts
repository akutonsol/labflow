/**
 * Pure builder + lookup for the QC run detail model. Deterministic, read-only, no
 * mutation, no wall clock, no clinical logic. **Status is copied from storage —
 * never calculated** (no Westgard rules, no mean/SD/control-limit computation, no
 * pass/fail evaluation); attention membership is decided ONLY by the stored
 * status. `observedValue`/`targetDisplay` are copied verbatim (target never parsed
 * into bounds). Lot expiry + lot/equipment statuses are stored values, never
 * compared to the current time. An unknown run id returns a `{ kind: "not-found" }`
 * lookup (never a fabricated run); a **broken required relationship** of an
 * existing run throws a controlled `QualityControlRunDetailModelError`. The
 * optional test definition and the optional reviewer stay optional.
 */
import {
  QUALITY_CONTROL_STATUS_METADATA,
  INVENTORY_STATUS_METADATA,
  EQUIPMENT_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import type { StaffRole } from "../../../../domain/index.js";
import { isAttentionStatus } from "../../shared/index.js";
import { deriveQualityControlRunActivity } from "./activity.js";
import {
  QualityControlRunDetailModelError,
  type QualityControlRunDetailLookup,
  type QualityControlRunDetailModel,
  type QualityControlRunDetailSource,
} from "./types.js";

/** Buyer-readable labels for the stored staff roles this detail may surface. */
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

/**
 * Resolve a QC run detail model by id. Returns a discriminated lookup so the page
 * can render a safe not-found state; throws only on a broken required relationship
 * of an existing run.
 */
export function buildQualityControlRunDetailLookup(
  source: QualityControlRunDetailSource,
  runId: string,
): QualityControlRunDetailLookup {
  const { organization, facility } = source;
  if (!organization)
    throw new QualityControlRunDetailModelError(
      "organization metadata is missing.",
    );
  if (!facility)
    throw new QualityControlRunDetailModelError(
      "facility metadata is missing.",
    );

  const run = source.qualityControlRuns.find((r) => r.id === runId);
  if (!run) return { kind: "not-found", runId };

  const req = <T>(value: T | undefined, what: string): T => {
    if (value === undefined)
      throw new QualityControlRunDetailModelError(
        `${what} not found for QC run ${run.id}.`,
      );
    return value;
  };

  const department = req(
    indexById(source.departments).get(run.departmentId),
    "department",
  );
  const equipment = req(
    indexById(source.equipment).get(run.equipmentId),
    "equipment",
  );
  const lot = req(
    indexById(source.controlLots).get(run.controlLotId),
    "control lot",
  );
  // Test definition is OPTIONAL on a QC run.
  const testDef = run.testDefinitionId
    ? req(
        indexById(source.testDefinitions).get(run.testDefinitionId),
        "test definition",
      )
    : null;
  // Reviewer is OPTIONAL — resolved only from a stored `reviewedById`.
  const reviewer = run.reviewedById
    ? (indexById(source.staffUsers).get(run.reviewedById) ?? null)
    : null;

  const statusMeta = QUALITY_CONTROL_STATUS_METADATA[run.status];
  const lotMeta = INVENTORY_STATUS_METADATA[lot.status];
  const equipmentMeta = EQUIPMENT_STATUS_METADATA[equipment.status];

  const observedValue = run.observedValue ?? null;
  const unit = testDef ? (testDef.defaultUnit ?? null) : null;

  const reviewerName = reviewer ? reviewer.displayName : null;
  const reviewerRole = reviewer
    ? (STAFF_ROLE_LABELS[reviewer.role] ?? reviewer.role)
    : null;

  const activity = deriveQualityControlRunActivity({
    runId: run.id,
    scheduledAt: run.scheduledAt,
    startedAt: run.startedAt ?? null,
    completedAt: run.completedAt ?? null,
    reviewedAt: run.reviewedAt ?? null,
    reviewedById: run.reviewedById ?? null,
    reviewerName,
  });

  const model: QualityControlRunDetailModel = {
    identity: {
      runId: run.id,
      status: run.status,
      statusLabel: statusMeta.label,
      statusTone: statusMeta.tone,
      isAttention: isAttentionStatus(run.status),
      testCode: testDef ? testDef.code : null,
      testName: testDef ? testDef.name : null,
      equipmentName: equipment.name,
      lotNumber: lot.lotNumber,
    },
    measurement: {
      observedValue,
      unit,
      targetDisplay: run.targetDisplay,
      status: run.status,
      statusLabel: statusMeta.label,
      statusTone: statusMeta.tone,
      warningText: run.warningText ?? null,
    },
    test: {
      testDefinitionId: testDef ? testDef.id : null,
      testCode: testDef ? testDef.code : null,
      testName: testDef ? testDef.name : null,
      unit,
    },
    lot: {
      lotId: lot.id,
      lotNumber: lot.lotNumber,
      lotName: lot.name,
      manufacturer: lot.manufacturer,
      status: lot.status,
      statusLabel: lotMeta.label,
      statusTone: lotMeta.tone,
      expiresAt: lot.expiresAt,
    },
    equipment: {
      equipmentId: equipment.id,
      name: equipment.name,
      model: equipment.model ?? null,
      manufacturer: equipment.manufacturer ?? null,
      serialNumber: equipment.serialNumber ?? null,
      status: equipment.status,
      statusLabel: equipmentMeta.label,
      statusTone: equipmentMeta.tone,
    },
    routing: {
      departmentName: department.name,
      departmentCode: department.code,
      facilityName: facility.name,
      organizationName: organization.name,
    },
    review: run.reviewedById
      ? {
          reviewerId: run.reviewedById,
          reviewerName,
          reviewerRole,
          reviewedAt: run.reviewedAt ?? null,
        }
      : null,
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
