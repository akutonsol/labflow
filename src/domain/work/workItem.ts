/**
 * Work-item contract — a unit of bench work (one ordered test on a specimen, in
 * a department). No scheduling engine and no automatic assignment logic; any
 * assignment shown in the template is authored fixture data.
 */
import { z } from "zod";
import {
  WorkItemIdSchema,
  OrderedTestIdSchema,
  SpecimenIdSchema,
  DepartmentIdSchema,
  EquipmentIdSchema,
  StaffUserIdSchema,
} from "../common/ids.js";
import { IsoDateTimeSchema } from "../common/primitives.js";
import { WorkItemStatusSchema } from "../workflow/schemas.js";
import {
  OrderPrioritySchema,
  OperationalExceptionSchema,
} from "../workflow/classificationSchemas.js";

export const WorkItemSchema = z.object({
  id: WorkItemIdSchema,
  orderedTestId: OrderedTestIdSchema,
  specimenId: SpecimenIdSchema,
  departmentId: DepartmentIdSchema,
  equipmentId: EquipmentIdSchema.optional(),
  assignedUserId: StaffUserIdSchema.optional(),
  priority: OrderPrioritySchema,
  status: WorkItemStatusSchema,
  queuedAt: IsoDateTimeSchema,
  startedAt: IsoDateTimeSchema.optional(),
  targetCompletionAt: IsoDateTimeSchema.optional(),
  completedAt: IsoDateTimeSchema.optional(),
  operationalException: OperationalExceptionSchema.optional(),
  holdReason: z.string().trim().max(280).optional(),
});
export type WorkItem = z.infer<typeof WorkItemSchema>;
