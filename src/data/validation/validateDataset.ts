/**
 * Dataset validation — usable in tests, in development, and by ThemeForest
 * buyers after they edit fixtures.
 *
 * Contract:
 *   validateDemoDataset(dataset) → { ok, issues }   // never throws for data problems
 *   assertValidDemoDataset(dataset)                  // throws DatasetValidationError if !ok
 *
 * It (1) parses every collection through its Zod schema, (2) detects duplicate
 * ids, (3) checks cross-entity references, (4) checks reciprocal relationships,
 * (5) checks timestamp ordering, (6) checks status/timestamp coherence. Invalid
 * records are reported, never silently discarded. ISO timestamps in fixtures all
 * share the `-05:00` offset, so lexical string comparison is chronological.
 */
import {
  OrganizationSchema,
  FacilitySchema,
  DepartmentSchema,
  CollectionSiteSchema,
  StaffUserSchema,
  ClientSchema,
  ReferringProviderSchema,
  DemoPatientSchema,
  TestDefinitionSchema,
  TestPanelSchema,
  ReferenceRangeSchema,
  OrderSchema,
  OrderedTestSchema,
  SpecimenSchema,
  AliquotSchema,
  WorkItemSchema,
  ResultSchema,
  ReportSchema,
  QualityControlRunSchema,
  ControlLotSchema,
  EquipmentSchema,
  MaintenanceRecordSchema,
  InventoryItemSchema,
  ReagentLotSchema,
} from "../../domain/index.js";
import type { z } from "zod";
import { DATASET_COLLECTION_KEYS, type DemoDataset } from "../dataset.js";

export interface ValidationIssue {
  readonly entity: string;
  readonly id?: string;
  readonly code: string;
  readonly message: string;
}

export interface ValidationResult {
  readonly ok: boolean;
  readonly issues: readonly ValidationIssue[];
}

export class DatasetValidationError extends Error {
  readonly issues: readonly ValidationIssue[];
  constructor(issues: readonly ValidationIssue[]) {
    super(
      `Demo dataset is invalid (${issues.length} issue(s)): ` +
        issues
          .slice(0, 8)
          .map((i) => `[${i.entity}${i.id ? " " + i.id : ""}] ${i.message}`)
          .join("; ") +
        (issues.length > 8 ? " …" : ""),
    );
    this.name = "DatasetValidationError";
    this.issues = issues;
  }
}

const SCHEMAS: Record<keyof DemoDataset, z.ZodType> = {
  organizations: OrganizationSchema,
  facilities: FacilitySchema,
  departments: DepartmentSchema,
  collectionSites: CollectionSiteSchema,
  staffUsers: StaffUserSchema,
  clients: ClientSchema,
  referringProviders: ReferringProviderSchema,
  demoPatients: DemoPatientSchema,
  testDefinitions: TestDefinitionSchema,
  testPanels: TestPanelSchema,
  referenceRanges: ReferenceRangeSchema,
  orders: OrderSchema,
  orderedTests: OrderedTestSchema,
  specimens: SpecimenSchema,
  aliquots: AliquotSchema,
  workItems: WorkItemSchema,
  results: ResultSchema,
  reports: ReportSchema,
  qualityControlRuns: QualityControlRunSchema,
  controlLots: ControlLotSchema,
  equipment: EquipmentSchema,
  maintenanceRecords: MaintenanceRecordSchema,
  inventoryItems: InventoryItemSchema,
  reagentLots: ReagentLotSchema,
};

type Rec = { id: string } & Record<string, unknown>;

export function validateDemoDataset(dataset: DemoDataset): ValidationResult {
  const issues: ValidationIssue[] = [];
  const add = (
    entity: string,
    id: string | undefined,
    code: string,
    message: string,
  ) => issues.push({ entity, id, code, message });

  // 1) Schema parse + 2) duplicate id detection (per collection + global).
  const idSet: Record<string, Set<string>> = {};
  const globalIds = new Set<string>();
  for (const key of DATASET_COLLECTION_KEYS) {
    const schema = SCHEMAS[key];
    const rows = dataset[key] as readonly Rec[];
    const set = new Set<string>();
    for (const row of rows) {
      const parsed = schema.safeParse(row);
      if (!parsed.success) {
        add(
          key,
          row?.id,
          "schema",
          parsed.error.issues[0]?.message ?? "schema error",
        );
      }
      if (set.has(row.id))
        add(key, row.id, "duplicate-id", `duplicate id in ${key}`);
      set.add(row.id);
      if (globalIds.has(row.id))
        add(key, row.id, "duplicate-id-global", "id reused across collections");
      globalIds.add(row.id);
    }
    idSet[key] = set;
  }

  const has = (key: keyof DemoDataset, id: string | undefined) =>
    id === undefined || idSet[key]!.has(id);
  const ref = (
    entity: string,
    rowId: string,
    key: keyof DemoDataset,
    id: string | undefined,
    field: string,
  ) => {
    if (id !== undefined && !idSet[key]!.has(id))
      add(entity, rowId, "missing-ref", `${field} → ${id} not found in ${key}`);
  };
  const lte = (a?: string, b?: string) =>
    a === undefined || b === undefined || a <= b;
  const order = (
    entity: string,
    rowId: string,
    seq: ReadonlyArray<[string, string | undefined]>,
  ) => {
    for (let i = 0; i < seq.length - 1; i++) {
      for (let j = i + 1; j < seq.length; j++) {
        const [na, va] = seq[i]!;
        const [nb, vb] = seq[j]!;
        if (!lte(va, vb))
          add(
            entity,
            rowId,
            "timestamp-order",
            `${na} must not be after ${nb}`,
          );
      }
    }
  };

  // Lookup maps for reciprocal / agreement checks.
  const byId = <T extends Rec>(rows: readonly T[]) =>
    new Map(rows.map((r) => [r.id, r]));
  const orders = byId(dataset.orders);
  const orderedTests = byId(dataset.orderedTests);
  const specimens = byId(dataset.specimens);
  const workItems = byId(dataset.workItems);
  const results = byId(dataset.results);
  const providers = byId(dataset.referringProviders);
  const testDefs = byId(dataset.testDefinitions);
  const ranges = byId(dataset.referenceRanges);
  const equipment = byId(dataset.equipment);

  // 3–6) Structural checks per entity.
  const org = dataset.organizations[0];
  if (org) {
    ref(
      "organizations",
      org.id,
      "facilities",
      org.primaryFacilityId,
      "primaryFacilityId",
    );
    for (const f of org.facilityIds)
      ref("organizations", org.id, "facilities", f, "facilityIds");
  }
  for (const d of dataset.departments)
    if (org && d.facilityId !== org.primaryFacilityId)
      add(
        "departments",
        d.id,
        "coherence",
        "department not in the primary facility",
      );
  for (const s of dataset.collectionSites)
    ref(
      "collectionSites",
      s.id,
      "organizations",
      s.organizationId,
      "organizationId",
    );
  for (const u of dataset.staffUsers) {
    for (const f of u.facilityIds)
      ref("staffUsers", u.id, "facilities", f, "facilityIds");
    for (const dp of u.departmentIds)
      ref("staffUsers", u.id, "departments", dp, "departmentIds");
  }
  for (const p of dataset.referringProviders)
    ref("referringProviders", p.id, "clients", p.clientId, "clientId");
  for (const t of dataset.testDefinitions)
    ref("testDefinitions", t.id, "departments", t.departmentId, "departmentId");
  for (const pn of dataset.testPanels)
    for (const t of pn.testDefinitionIds)
      ref("testPanels", pn.id, "testDefinitions", t, "testDefinitionIds");
  for (const r of dataset.referenceRanges)
    ref(
      "referenceRanges",
      r.id,
      "testDefinitions",
      r.testDefinitionId,
      "testDefinitionId",
    );

  for (const o of dataset.orders) {
    ref("orders", o.id, "demoPatients", o.patientId, "patientId");
    ref("orders", o.id, "clients", o.clientId, "clientId");
    ref(
      "orders",
      o.id,
      "referringProviders",
      o.referringProviderId,
      "referringProviderId",
    );
    ref(
      "orders",
      o.id,
      "collectionSites",
      o.collectionSiteId,
      "collectionSiteId",
    );
    ref(
      "orders",
      o.id,
      "facilities",
      o.destinationFacilityId,
      "destinationFacilityId",
    );
    ref("orders", o.id, "staffUsers", o.createdById, "createdById");
    const prov = providers.get(o.referringProviderId);
    if (prov && prov.clientId !== o.clientId)
      add(
        "orders",
        o.id,
        "coherence",
        "provider does not belong to the order's client",
      );
    for (const otId of o.orderedTestIds) {
      const ot = orderedTests.get(otId);
      if (!ot) {
        add("orders", o.id, "missing-ref", `orderedTestIds → ${otId}`);
        continue;
      }
      if (ot.orderId !== o.id)
        add(
          "orders",
          o.id,
          "coherence",
          `ordered test ${otId} references a different order`,
        );
    }
    for (const spId of o.specimenIds) {
      const sp = specimens.get(spId);
      if (!sp) {
        add("orders", o.id, "missing-ref", `specimenIds → ${spId}`);
        continue;
      }
      if (sp.orderId !== o.id)
        add(
          "orders",
          o.id,
          "coherence",
          `specimen ${spId} references a different order`,
        );
    }
    order("orders", o.id, [
      ["orderedAt", o.orderedAt],
      ["collectedAt", o.collectedAt],
      ["receivedAt", o.receivedAt],
    ]);
  }

  for (const ot of dataset.orderedTests) {
    ref("orderedTests", ot.id, "orders", ot.orderId, "orderId");
    ref(
      "orderedTests",
      ot.id,
      "testDefinitions",
      ot.testDefinitionId,
      "testDefinitionId",
    );
    ref("orderedTests", ot.id, "specimens", ot.specimenId, "specimenId");
    if (ot.specimenId) {
      const sp = specimens.get(ot.specimenId);
      if (sp && sp.orderId !== ot.orderId)
        add(
          "orderedTests",
          ot.id,
          "coherence",
          "specimen belongs to a different order",
        );
    }
    if (ot.workItemId) {
      const wi = workItems.get(ot.workItemId);
      if (!wi)
        add(
          "orderedTests",
          ot.id,
          "missing-ref",
          `workItemId → ${ot.workItemId}`,
        );
      else if (wi.orderedTestId !== ot.id)
        add(
          "orderedTests",
          ot.id,
          "reciprocal",
          "work item does not point back to this ordered test",
        );
    }
    if (ot.resultId) {
      const rs = results.get(ot.resultId);
      if (!rs)
        add("orderedTests", ot.id, "missing-ref", `resultId → ${ot.resultId}`);
      else if (rs.orderedTestId !== ot.id)
        add(
          "orderedTests",
          ot.id,
          "reciprocal",
          "result does not point back to this ordered test",
        );
    }
  }

  for (const sp of dataset.specimens) {
    ref("specimens", sp.id, "orders", sp.orderId, "orderId");
    ref("specimens", sp.id, "demoPatients", sp.patientId, "patientId");
    ref("specimens", sp.id, "departments", sp.departmentId, "departmentId");
    const o = orders.get(sp.orderId);
    if (o && o.patientId !== sp.patientId)
      add(
        "specimens",
        sp.id,
        "coherence",
        "patient does not match the order's patient",
      );
    for (const otId of sp.orderedTestIds) {
      const ot = orderedTests.get(otId);
      if (!ot) {
        add("specimens", sp.id, "missing-ref", `orderedTestIds → ${otId}`);
        continue;
      }
      if (ot.specimenId !== sp.id)
        add(
          "specimens",
          sp.id,
          "reciprocal",
          `ordered test ${otId} is not assigned to this specimen`,
        );
    }
    for (const aId of sp.aliquotIds) {
      if (!has("aliquots", aId))
        add("specimens", sp.id, "missing-ref", `aliquotIds → ${aId}`);
    }
    if (sp.status === "rejected" && !sp.rejectionReason)
      add(
        "specimens",
        sp.id,
        "coherence",
        "rejected specimen missing a rejection reason",
      );
    if (sp.status !== "rejected" && sp.rejectionReason)
      add(
        "specimens",
        sp.id,
        "coherence",
        "non-rejected specimen carries a rejection reason",
      );
    const needsAccession =
      sp.status === "accessioned" ||
      sp.status === "in-processing" ||
      sp.status === "completed";
    if (needsAccession && !sp.accessionedAt)
      add(
        "specimens",
        sp.id,
        "coherence",
        `${sp.status} specimen missing accessionedAt`,
      );
    if (sp.status === "completed" && !sp.completedAt)
      add(
        "specimens",
        sp.id,
        "coherence",
        "completed specimen missing completedAt",
      );
    order("specimens", sp.id, [
      ["collectedAt", sp.collectedAt],
      ["receivedAt", sp.receivedAt],
      ["accessionedAt", sp.accessionedAt],
      ["completedAt", sp.completedAt],
    ]);
  }

  for (const a of dataset.aliquots) {
    ref("aliquots", a.id, "specimens", a.parentSpecimenId, "parentSpecimenId");
    ref("aliquots", a.id, "departments", a.departmentId, "departmentId");
    for (const otId of a.orderedTestIds)
      ref("aliquots", a.id, "orderedTests", otId, "orderedTestIds");
  }

  for (const wi of dataset.workItems) {
    ref("workItems", wi.id, "orderedTests", wi.orderedTestId, "orderedTestId");
    ref("workItems", wi.id, "specimens", wi.specimenId, "specimenId");
    ref("workItems", wi.id, "departments", wi.departmentId, "departmentId");
    ref("workItems", wi.id, "staffUsers", wi.assignedUserId, "assignedUserId");
    ref("workItems", wi.id, "equipment", wi.equipmentId, "equipmentId");
    const ot = orderedTests.get(wi.orderedTestId);
    if (ot && ot.specimenId && ot.specimenId !== wi.specimenId)
      add(
        "workItems",
        wi.id,
        "coherence",
        "specimen disagrees with the ordered test",
      );
    if (wi.status === "completed" && !wi.completedAt)
      add(
        "workItems",
        wi.id,
        "coherence",
        "completed work item missing completedAt",
      );
    if (wi.status === "in-progress" && !wi.startedAt)
      add(
        "workItems",
        wi.id,
        "coherence",
        "in-progress work item missing startedAt",
      );
    order("workItems", wi.id, [
      ["queuedAt", wi.queuedAt],
      ["startedAt", wi.startedAt],
      ["completedAt", wi.completedAt],
    ]);
  }

  for (const rs of dataset.results) {
    ref("results", rs.id, "orderedTests", rs.orderedTestId, "orderedTestId");
    ref("results", rs.id, "workItems", rs.workItemId, "workItemId");
    ref(
      "results",
      rs.id,
      "testDefinitions",
      rs.testDefinitionId,
      "testDefinitionId",
    );
    ref("results", rs.id, "specimens", rs.specimenId, "specimenId");
    ref("results", rs.id, "staffUsers", rs.enteredById, "enteredById");
    ref("results", rs.id, "staffUsers", rs.reviewedById, "reviewedById");
    ref("results", rs.id, "staffUsers", rs.verifiedById, "verifiedById");
    const ot = orderedTests.get(rs.orderedTestId);
    if (ot && ot.testDefinitionId !== rs.testDefinitionId)
      add(
        "results",
        rs.id,
        "coherence",
        "test definition disagrees with the ordered test",
      );
    const def = testDefs.get(rs.testDefinitionId);
    if (def && (rs.value as { kind: string }).kind !== def.resultKind)
      add(
        "results",
        rs.id,
        "coherence",
        `value kind ${(rs.value as { kind: string }).kind} != test result kind ${def.resultKind}`,
      );
    if ((rs.value as { kind: string }).kind === "numeric" && !rs.unit)
      add("results", rs.id, "coherence", "numeric result missing unit");
    if (rs.referenceRangeId) {
      const rg = ranges.get(rs.referenceRangeId);
      if (rg && rg.testDefinitionId !== rs.testDefinitionId)
        add(
          "results",
          rs.id,
          "coherence",
          "reference range is for a different test",
        );
    }
    if (rs.status === "released" && !rs.releasedAt)
      add("results", rs.id, "coherence", "released result missing releasedAt");
    if (rs.status === "verified" && !rs.verifiedAt)
      add("results", rs.id, "coherence", "verified result missing verifiedAt");
    if (rs.status === "amended" && !(rs.amendedAt && rs.releasedAt))
      add(
        "results",
        rs.id,
        "coherence",
        "amended result missing amendedAt/releasedAt",
      );
    order("results", rs.id, [
      ["enteredAt", rs.enteredAt],
      ["reviewedAt", rs.reviewedAt],
      ["verifiedAt", rs.verifiedAt],
      ["releasedAt", rs.releasedAt],
      ["amendedAt", rs.amendedAt],
    ]);
  }

  for (const rp of dataset.reports) {
    ref("reports", rp.id, "orders", rp.orderId, "orderId");
    for (const rId of rp.resultIds) {
      const rs = results.get(rId);
      if (!rs) {
        add("reports", rp.id, "missing-ref", `resultIds → ${rId}`);
        continue;
      }
      const ot = orderedTests.get(rs.orderedTestId);
      if (ot && ot.orderId !== rp.orderId)
        add(
          "reports",
          rp.id,
          "coherence",
          `result ${rId} does not belong to the report's order`,
        );
    }
    if ((rp.status === "released" || rp.status === "amended") && !rp.releasedAt)
      add(
        "reports",
        rp.id,
        "coherence",
        `${rp.status} report missing releasedAt`,
      );
  }

  for (const q of dataset.qualityControlRuns) {
    ref("qualityControlRuns", q.id, "equipment", q.equipmentId, "equipmentId");
    ref(
      "qualityControlRuns",
      q.id,
      "departments",
      q.departmentId,
      "departmentId",
    );
    ref(
      "qualityControlRuns",
      q.id,
      "controlLots",
      q.controlLotId,
      "controlLotId",
    );
    ref(
      "qualityControlRuns",
      q.id,
      "testDefinitions",
      q.testDefinitionId,
      "testDefinitionId",
    );
    ref(
      "qualityControlRuns",
      q.id,
      "staffUsers",
      q.reviewedById,
      "reviewedById",
    );
    const eq = equipment.get(q.equipmentId);
    if (eq && eq.departmentId !== q.departmentId)
      add(
        "qualityControlRuns",
        q.id,
        "coherence",
        "equipment is in a different department",
      );
    order("qualityControlRuns", q.id, [
      ["scheduledAt", q.scheduledAt],
      ["startedAt", q.startedAt],
      ["completedAt", q.completedAt],
    ]);
  }

  for (const c of dataset.controlLots)
    for (const t of c.testDefinitionIds)
      ref("controlLots", c.id, "testDefinitions", t, "testDefinitionIds");

  for (const e of dataset.equipment) {
    ref("equipment", e.id, "facilities", e.facilityId, "facilityId");
    ref("equipment", e.id, "departments", e.departmentId, "departmentId");
    if (e.currentWorkItemId) {
      const wi = workItems.get(e.currentWorkItemId);
      if (!wi)
        add(
          "equipment",
          e.id,
          "missing-ref",
          `currentWorkItemId → ${e.currentWorkItemId}`,
        );
      else if (wi.equipmentId !== e.id)
        add(
          "equipment",
          e.id,
          "reciprocal",
          "current work item does not point back to this equipment",
        );
    }
  }
  for (const m of dataset.maintenanceRecords) {
    ref("maintenanceRecords", m.id, "equipment", m.equipmentId, "equipmentId");
    ref(
      "maintenanceRecords",
      m.id,
      "staffUsers",
      m.performedById,
      "performedById",
    );
    order("maintenanceRecords", m.id, [
      ["scheduledAt", m.scheduledAt],
      ["completedAt", m.completedAt],
    ]);
  }

  for (const it of dataset.inventoryItems) {
    ref("inventoryItems", it.id, "facilities", it.facilityId, "facilityId");
    ref(
      "inventoryItems",
      it.id,
      "departments",
      it.departmentId,
      "departmentId",
    );
    for (const lotId of it.reagentLotIds) {
      if (!has("reagentLots", lotId))
        add("inventoryItems", it.id, "missing-ref", `reagentLotIds → ${lotId}`);
    }
    if (it.status === "out-of-stock" && it.quantityOnHand !== 0)
      add(
        "inventoryItems",
        it.id,
        "coherence",
        "out-of-stock item has non-zero quantity",
      );
  }
  for (const lot of dataset.reagentLots) {
    ref(
      "reagentLots",
      lot.id,
      "inventoryItems",
      lot.inventoryItemId,
      "inventoryItemId",
    );
    const item = dataset.inventoryItems.find(
      (i) => i.id === lot.inventoryItemId,
    );
    if (item && !item.reagentLotIds.includes(lot.id))
      add(
        "reagentLots",
        lot.id,
        "reciprocal",
        "inventory item does not list this lot",
      );
    if (lot.status === "quarantined" && !lot.quarantinedReason)
      add(
        "reagentLots",
        lot.id,
        "coherence",
        "quarantined lot missing a reason",
      );
    if (lot.status === "out-of-stock" && lot.quantityRemaining !== 0)
      add(
        "reagentLots",
        lot.id,
        "coherence",
        "out-of-stock lot has non-zero quantity",
      );
  }

  return { ok: issues.length === 0, issues };
}

/** Throws DatasetValidationError when the dataset is invalid. */
export function assertValidDemoDataset(dataset: DemoDataset): void {
  const { ok, issues } = validateDemoDataset(dataset);
  if (!ok) throw new DatasetValidationError(issues);
}
