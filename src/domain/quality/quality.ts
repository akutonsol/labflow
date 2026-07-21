/**
 * Quality-control contracts. No Westgard rules and no clinical QC calculations
 * in V1 — a run's status and any warning text are authored/stored data.
 *
 * `ControlLot.status` reuses the frozen InventoryStatus vocabulary (a control
 * lot is stock with expiry/quarantine semantics).
 */
import { z } from "zod";
import {
  QualityControlRunIdSchema,
  ControlLotIdSchema,
  EquipmentIdSchema,
  DepartmentIdSchema,
  TestDefinitionIdSchema,
  StaffUserIdSchema,
} from "../common/ids.js";
import {
  IsoDateTimeSchema,
  DisplayNameSchema,
  NumericValueSchema,
} from "../common/primitives.js";
import { QualityControlStatusSchema } from "../workflow/statuses.js";
import { InventoryStatusSchema } from "../workflow/statuses.js";

export const QualityControlRunSchema = z.object({
  id: QualityControlRunIdSchema,
  equipmentId: EquipmentIdSchema,
  departmentId: DepartmentIdSchema,
  controlLotId: ControlLotIdSchema,
  testDefinitionId: TestDefinitionIdSchema.optional(),
  scheduledAt: IsoDateTimeSchema,
  startedAt: IsoDateTimeSchema.optional(),
  completedAt: IsoDateTimeSchema.optional(),
  status: QualityControlStatusSchema,
  observedValue: NumericValueSchema.optional(),
  /** Human-facing target text, e.g. "5.0 ± 0.3 mmol/L". */
  targetDisplay: DisplayNameSchema,
  warningText: z.string().trim().max(280).optional(),
  reviewedById: StaffUserIdSchema.optional(),
  reviewedAt: IsoDateTimeSchema.optional(),
});
export type QualityControlRun = z.infer<typeof QualityControlRunSchema>;

export const ControlLotSchema = z.object({
  id: ControlLotIdSchema,
  lotNumber: z.string().trim().min(1).max(40),
  name: DisplayNameSchema,
  /** Fictional display manufacturer. */
  manufacturer: DisplayNameSchema,
  receivedAt: IsoDateTimeSchema,
  openedAt: IsoDateTimeSchema.optional(),
  expiresAt: IsoDateTimeSchema,
  status: InventoryStatusSchema,
  testDefinitionIds: z.array(TestDefinitionIdSchema),
});
export type ControlLot = z.infer<typeof ControlLotSchema>;
