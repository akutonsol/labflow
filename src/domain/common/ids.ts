/**
 * Stable, buyer-friendly identifier schemas.
 *
 * IDs are plain validated strings (no UUIDs, no branded-type machinery) so a
 * ThemeForest buyer can read and replace them trivially. Each entity uses a
 * documented fictional prefix ending in `-DEMO-` to make it unmistakably
 * demonstration data. Codes (facility/department/test) are separate short
 * human-facing tokens, defined in `primitives.ts`.
 *
 * This module imports nothing from the rest of the domain, so it never
 * participates in an import cycle.
 */
import { z } from "zod";

/**
 * Build an ID schema for a fixed prefix. Accepts `PREFIX-<suffix>` where suffix
 * is one or more alphanumeric / dash characters (e.g. `ORD-DEMO-001042`).
 */
function makeIdSchema(prefix: string) {
  const pattern = new RegExp(`^${prefix}-[A-Za-z0-9-]+$`);
  return z.string().regex(pattern, `Expected an id like "${prefix}-…"`);
}

// Organization / facilities / sites
export const OrganizationIdSchema = makeIdSchema("ORG-DEMO");
export const FacilityIdSchema = makeIdSchema("FAC-DEMO");
export const DepartmentIdSchema = makeIdSchema("DEP-DEMO");
export const CollectionSiteIdSchema = makeIdSchema("SITE-DEMO");

// People / business relationships
export const StaffUserIdSchema = makeIdSchema("USR-DEMO");
export const ClientIdSchema = makeIdSchema("CLT-DEMO");
export const ReferringProviderIdSchema = makeIdSchema("PRV-DEMO");
export const DemoPatientIdSchema = makeIdSchema("PT-DEMO");

// Catalog
export const TestDefinitionIdSchema = makeIdSchema("TST-DEMO");
export const TestPanelIdSchema = makeIdSchema("PNL-DEMO");
export const ReferenceRangeIdSchema = makeIdSchema("REF-DEMO");

// Orders
export const OrderIdSchema = makeIdSchema("ORD-DEMO");
export const OrderedTestIdSchema = makeIdSchema("OTS-DEMO");

// Specimens
export const SpecimenIdSchema = makeIdSchema("SPC-DEMO");
export const AliquotIdSchema = makeIdSchema("ALQ-DEMO");

// Work
export const WorkItemIdSchema = makeIdSchema("WRK-DEMO");

// Results / reports
export const ResultIdSchema = makeIdSchema("RES-DEMO");
export const ReportIdSchema = makeIdSchema("RPT-DEMO");

// Quality control
export const QualityControlRunIdSchema = makeIdSchema("QC-DEMO");
export const ControlLotIdSchema = makeIdSchema("CTL-DEMO");

// Equipment
export const EquipmentIdSchema = makeIdSchema("EQP-DEMO");
export const MaintenanceRecordIdSchema = makeIdSchema("MNT-DEMO");

// Inventory
export const InventoryItemIdSchema = makeIdSchema("INV-DEMO");
export const ReagentLotIdSchema = makeIdSchema("LOT-DEMO");

export type OrganizationId = z.infer<typeof OrganizationIdSchema>;
export type FacilityId = z.infer<typeof FacilityIdSchema>;
export type DepartmentId = z.infer<typeof DepartmentIdSchema>;
export type CollectionSiteId = z.infer<typeof CollectionSiteIdSchema>;
export type StaffUserId = z.infer<typeof StaffUserIdSchema>;
export type ClientId = z.infer<typeof ClientIdSchema>;
export type ReferringProviderId = z.infer<typeof ReferringProviderIdSchema>;
export type DemoPatientId = z.infer<typeof DemoPatientIdSchema>;
export type TestDefinitionId = z.infer<typeof TestDefinitionIdSchema>;
export type TestPanelId = z.infer<typeof TestPanelIdSchema>;
export type ReferenceRangeId = z.infer<typeof ReferenceRangeIdSchema>;
export type OrderId = z.infer<typeof OrderIdSchema>;
export type OrderedTestId = z.infer<typeof OrderedTestIdSchema>;
export type SpecimenId = z.infer<typeof SpecimenIdSchema>;
export type AliquotId = z.infer<typeof AliquotIdSchema>;
export type WorkItemId = z.infer<typeof WorkItemIdSchema>;
export type ResultId = z.infer<typeof ResultIdSchema>;
export type ReportId = z.infer<typeof ReportIdSchema>;
export type QualityControlRunId = z.infer<typeof QualityControlRunIdSchema>;
export type ControlLotId = z.infer<typeof ControlLotIdSchema>;
export type EquipmentId = z.infer<typeof EquipmentIdSchema>;
export type MaintenanceRecordId = z.infer<typeof MaintenanceRecordIdSchema>;
export type InventoryItemId = z.infer<typeof InventoryItemIdSchema>;
export type ReagentLotId = z.infer<typeof ReagentLotIdSchema>;
