/**
 * Organization, facility, department, and collection-site contracts for the
 * canonical fictional organization (Northstar Diagnostics). Relationships use
 * IDs only — no embedded entity graphs. No real regulatory identifiers.
 */
import { z } from "zod";
import {
  OrganizationIdSchema,
  FacilityIdSchema,
  DepartmentIdSchema,
  CollectionSiteIdSchema,
} from "../common/ids.js";
import {
  DisplayNameSchema,
  CodeSchema,
  TimezoneSchema,
  AddressSchema,
  ActiveFlagSchema,
} from "../common/primitives.js";

/** The six canonical laboratory disciplines. */
export const DEPARTMENT_DISCIPLINE_VALUES = [
  "hematology",
  "clinical-chemistry",
  "microbiology",
  "molecular-diagnostics",
  "immunology",
  "histopathology",
] as const;
export const DepartmentDisciplineSchema = z.enum(DEPARTMENT_DISCIPLINE_VALUES);
export type DepartmentDiscipline = z.infer<typeof DepartmentDisciplineSchema>;

export const FACILITY_TYPE_VALUES = [
  "central-laboratory",
  "collection-center",
] as const;
export const FacilityTypeSchema = z.enum(FACILITY_TYPE_VALUES);
export type FacilityType = z.infer<typeof FacilityTypeSchema>;

export const OrganizationSchema = z.object({
  id: OrganizationIdSchema,
  name: DisplayNameSchema,
  code: CodeSchema,
  primaryFacilityId: FacilityIdSchema,
  facilityIds: z.array(FacilityIdSchema),
});
export type Organization = z.infer<typeof OrganizationSchema>;

export const FacilitySchema = z.object({
  id: FacilityIdSchema,
  organizationId: OrganizationIdSchema,
  name: DisplayNameSchema,
  code: CodeSchema,
  type: FacilityTypeSchema,
  address: AddressSchema,
  timezone: TimezoneSchema,
  departmentIds: z.array(DepartmentIdSchema),
  active: ActiveFlagSchema,
});
export type Facility = z.infer<typeof FacilitySchema>;

export const DepartmentSchema = z.object({
  id: DepartmentIdSchema,
  facilityId: FacilityIdSchema,
  name: DisplayNameSchema,
  code: CodeSchema,
  discipline: DepartmentDisciplineSchema,
  active: ActiveFlagSchema,
});
export type Department = z.infer<typeof DepartmentSchema>;

/** Presentation-only operating status for a collection site. */
export const COLLECTION_SITE_STATUS_VALUES = ["open", "closed"] as const;
export const CollectionSiteStatusSchema = z.enum(COLLECTION_SITE_STATUS_VALUES);
export type CollectionSiteStatus = z.infer<typeof CollectionSiteStatusSchema>;

export const CollectionSiteSchema = z.object({
  id: CollectionSiteIdSchema,
  organizationId: OrganizationIdSchema,
  name: DisplayNameSchema,
  code: CodeSchema,
  address: AddressSchema,
  timezone: TimezoneSchema,
  operatingStatus: CollectionSiteStatusSchema,
  active: ActiveFlagSchema,
});
export type CollectionSite = z.infer<typeof CollectionSiteSchema>;
