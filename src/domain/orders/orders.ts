/**
 * Order and ordered-test contracts. Relationships are ID-based (no embedded
 * entity graphs). The optional `clinicalNote` is a short, generic demonstration
 * string — never detailed medical history.
 *
 * `OrderedTest.status` reuses the frozen WorkItemStatus vocabulary: an ordered
 * test is executed as a work item, so its processing status mirrors that
 * lifecycle rather than introducing a new state machine.
 */
import { z } from "zod";
import {
  OrderIdSchema,
  OrderedTestIdSchema,
  DemoPatientIdSchema,
  ClientIdSchema,
  ReferringProviderIdSchema,
  CollectionSiteIdSchema,
  FacilityIdSchema,
  TestDefinitionIdSchema,
  SpecimenIdSchema,
  WorkItemIdSchema,
  ResultIdSchema,
  StaffUserIdSchema,
} from "../common/ids.js";
import { IsoDateTimeSchema } from "../common/primitives.js";
import { OrderStatusSchema } from "../workflow/schemas.js";
import { WorkItemStatusSchema } from "../workflow/schemas.js";
import { OrderPrioritySchema } from "../workflow/classificationSchemas.js";

export const OrderSchema = z.object({
  id: OrderIdSchema,
  orderNumber: z.string().trim().min(1).max(32),
  patientId: DemoPatientIdSchema,
  clientId: ClientIdSchema,
  referringProviderId: ReferringProviderIdSchema,
  collectionSiteId: CollectionSiteIdSchema,
  destinationFacilityId: FacilityIdSchema,
  priority: OrderPrioritySchema,
  status: OrderStatusSchema,
  orderedAt: IsoDateTimeSchema,
  collectedAt: IsoDateTimeSchema.optional(),
  receivedAt: IsoDateTimeSchema.optional(),
  /** Optional short generic note. No medical history. */
  clinicalNote: z.string().trim().max(280).optional(),
  orderedTestIds: z.array(OrderedTestIdSchema),
  specimenIds: z.array(SpecimenIdSchema),
  createdById: StaffUserIdSchema,
});
export type Order = z.infer<typeof OrderSchema>;

export const OrderedTestSchema = z.object({
  id: OrderedTestIdSchema,
  orderId: OrderIdSchema,
  testDefinitionId: TestDefinitionIdSchema,
  specimenId: SpecimenIdSchema.optional(),
  workItemId: WorkItemIdSchema.optional(),
  resultId: ResultIdSchema.optional(),
  status: WorkItemStatusSchema,
  priority: OrderPrioritySchema,
  orderedAt: IsoDateTimeSchema,
  targetCompletionAt: IsoDateTimeSchema.optional(),
});
export type OrderedTest = z.infer<typeof OrderedTestSchema>;
