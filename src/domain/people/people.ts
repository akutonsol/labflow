/**
 * People & business-relationship contracts.
 *
 * `DemoPatient` is deliberately named to signal it is **fictional presentation
 * data**, not a real or complete patient record. It carries no medical history,
 * diagnoses, insurance, government identifiers, contact information, or
 * race/ethnicity (V1). It exists only to label demonstration orders/specimens.
 */
import { z } from "zod";
import {
  StaffUserIdSchema,
  ClientIdSchema,
  ReferringProviderIdSchema,
  DemoPatientIdSchema,
  DepartmentIdSchema,
  FacilityIdSchema,
  CollectionSiteIdSchema,
} from "../common/ids.js";
import {
  DisplayNameSchema,
  IsoDateSchema,
  ActiveFlagSchema,
} from "../common/primitives.js";

/** Roles covering the seven documented personas. */
export const STAFF_ROLE_VALUES = [
  "laboratory-director",
  "section-supervisor",
  "medical-laboratory-scientist",
  "accessioning-technician",
  "quality-manager",
  "inventory-coordinator",
  "administrator",
] as const;
export const StaffRoleSchema = z.enum(STAFF_ROLE_VALUES);
export type StaffRole = z.infer<typeof StaffRoleSchema>;

export const StaffUserSchema = z.object({
  id: StaffUserIdSchema,
  displayName: DisplayNameSchema,
  /** 1–3 character initials for the CSS avatar. */
  initials: z.string().trim().min(1).max(3),
  role: StaffRoleSchema,
  departmentIds: z.array(DepartmentIdSchema),
  facilityIds: z.array(FacilityIdSchema),
  active: ActiveFlagSchema,
  /**
   * Optional avatar URL. Fixtures leave this undefined (avatars are rendered
   * from initials); no image asset is bundled or implied.
   */
  avatarUrl: z.string().url().optional(),
});
export type StaffUser = z.infer<typeof StaffUserSchema>;

export const CLIENT_TYPE_VALUES = [
  "hospital",
  "clinic",
  "physician-practice",
  "reference-lab",
] as const;
export const ClientTypeSchema = z.enum(CLIENT_TYPE_VALUES);
export type ClientType = z.infer<typeof ClientTypeSchema>;

export const ClientSchema = z.object({
  id: ClientIdSchema,
  organizationName: DisplayNameSchema,
  code: z.string().trim().min(1).max(24),
  type: ClientTypeSchema,
  primaryContactName: DisplayNameSchema.optional(),
  primaryContactEmail: z.string().email().optional(),
  facilityId: FacilityIdSchema.optional(),
  collectionSiteId: CollectionSiteIdSchema.optional(),
  active: ActiveFlagSchema,
});
export type Client = z.infer<typeof ClientSchema>;

export const ReferringProviderSchema = z.object({
  id: ReferringProviderIdSchema,
  displayName: DisplayNameSchema,
  /** Presentation credentials string, e.g. "MD", "DO", "NP". */
  credentials: z.string().trim().max(32).optional(),
  clientId: ClientIdSchema,
  specialty: DisplayNameSchema.optional(),
  active: ActiveFlagSchema,
});
export type ReferringProvider = z.infer<typeof ReferringProviderSchema>;

/** Administrative sex only — a minimal, neutral demographic field. */
export const ADMINISTRATIVE_SEX_VALUES = [
  "female",
  "male",
  "other",
  "unknown",
] as const;
export const AdministrativeSexSchema = z.enum(ADMINISTRATIVE_SEX_VALUES);
export type AdministrativeSex = z.infer<typeof AdministrativeSexSchema>;

/**
 * Fictional demonstration patient reference — NOT a patient record. See the
 * module doc-comment for the explicit list of what is intentionally excluded.
 */
export const DemoPatientSchema = z.object({
  id: DemoPatientIdSchema,
  displayName: DisplayNameSchema,
  dateOfBirth: IsoDateSchema,
  administrativeSex: AdministrativeSexSchema,
  /** Optional fictional MRN for display only. */
  demoMedicalRecordNumber: z
    .string()
    .regex(/^MRN-DEMO-[A-Za-z0-9-]+$/)
    .optional(),
});
export type DemoPatient = z.infer<typeof DemoPatientSchema>;
