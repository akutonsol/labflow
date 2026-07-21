/**
 * Equipment and maintenance contracts. No real instrument connectivity — every
 * value (status, last-communication timestamp, etc.) is authored fixture data.
 *
 * `MaintenanceRecord.status`/`type` use small local presentation vocabularies
 * (not among the seven frozen workflow machines).
 */
import { z } from "zod";
import {
  EquipmentIdSchema,
  MaintenanceRecordIdSchema,
  FacilityIdSchema,
  DepartmentIdSchema,
  WorkItemIdSchema,
  StaffUserIdSchema,
} from "../common/ids.js";
import {
  IsoDateTimeSchema,
  DisplayNameSchema,
  ActiveFlagSchema,
} from "../common/primitives.js";
import { EquipmentStatusSchema } from "../workflow/statuses.js";

export const EquipmentSchema = z.object({
  id: EquipmentIdSchema,
  name: DisplayNameSchema,
  model: DisplayNameSchema,
  /** Fictional display values. */
  manufacturer: DisplayNameSchema,
  serialNumber: z.string().trim().min(1).max(40),
  facilityId: FacilityIdSchema,
  departmentId: DepartmentIdSchema,
  status: EquipmentStatusSchema,
  lastCommunicationAt: IsoDateTimeSchema.optional(),
  lastMaintenanceAt: IsoDateTimeSchema.optional(),
  nextMaintenanceAt: IsoDateTimeSchema.optional(),
  currentWorkItemId: WorkItemIdSchema.optional(),
  active: ActiveFlagSchema,
});
export type Equipment = z.infer<typeof EquipmentSchema>;

export const MAINTENANCE_TYPE_VALUES = [
  "preventive",
  "corrective",
  "calibration",
  "verification",
] as const;
export const MaintenanceTypeSchema = z.enum(MAINTENANCE_TYPE_VALUES);
export type MaintenanceType = z.infer<typeof MaintenanceTypeSchema>;

/** Local presentation sub-status for maintenance records. */
export const MAINTENANCE_STATUS_VALUES = [
  "scheduled",
  "in-progress",
  "completed",
  "overdue",
] as const;
export const MaintenanceStatusSchema = z.enum(MAINTENANCE_STATUS_VALUES);
export type MaintenanceStatus = z.infer<typeof MaintenanceStatusSchema>;

export const MaintenanceRecordSchema = z.object({
  id: MaintenanceRecordIdSchema,
  equipmentId: EquipmentIdSchema,
  type: MaintenanceTypeSchema,
  scheduledAt: IsoDateTimeSchema,
  completedAt: IsoDateTimeSchema.optional(),
  status: MaintenanceStatusSchema,
  /** Staff id or a display value. */
  performedById: StaffUserIdSchema.optional(),
  performedByDisplay: DisplayNameSchema.optional(),
  notes: z.string().trim().max(280).optional(),
  nextDueAt: IsoDateTimeSchema.optional(),
});
export type MaintenanceRecord = z.infer<typeof MaintenanceRecordSchema>;
