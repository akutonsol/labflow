/**
 * Specimen and aliquot contracts. ID-based relationships only; no barcode
 * generation.
 *
 * Specimen **timeline events** (chain-of-custody entries shown on the Specimen
 * Details timeline tab) are a distinct `SpecimenEvent` entity that will be added
 * with the fixtures in Phase 1B; they are intentionally not modeled in 1A.
 *
 * `Aliquot.status` uses a small local presentation sub-status (not one of the
 * seven frozen workflow machines).
 */
import { z } from "zod";
import {
  SpecimenIdSchema,
  AliquotIdSchema,
  OrderIdSchema,
  DemoPatientIdSchema,
  CollectionSiteIdSchema,
  FacilityIdSchema,
  DepartmentIdSchema,
  OrderedTestIdSchema,
} from "../common/ids.js";
import {
  AccessionNumberSchema,
  IsoDateTimeSchema,
  DisplayNameSchema,
} from "../common/primitives.js";
import { SpecimenStatusSchema } from "../workflow/schemas.js";
import { SpecimenIntegritySchema } from "../workflow/classificationSchemas.js";
import { SpecimenTypeSchema } from "../catalog/catalog.js";

export const CONTAINER_TYPE_VALUES = [
  "edta-tube",
  "sst",
  "sodium-citrate",
  "sterile-container",
  "swab-transport",
  "slide",
] as const;
export const ContainerTypeSchema = z.enum(CONTAINER_TYPE_VALUES);
export type ContainerType = z.infer<typeof ContainerTypeSchema>;

export const SpecimenSchema = z.object({
  id: SpecimenIdSchema,
  accessionNumber: AccessionNumberSchema,
  orderId: OrderIdSchema,
  patientId: DemoPatientIdSchema,
  specimenType: SpecimenTypeSchema,
  containerType: ContainerTypeSchema,
  status: SpecimenStatusSchema,
  integrity: SpecimenIntegritySchema,
  collectionSiteId: CollectionSiteIdSchema,
  destinationFacilityId: FacilityIdSchema,
  departmentId: DepartmentIdSchema,
  collectedAt: IsoDateTimeSchema.optional(),
  receivedAt: IsoDateTimeSchema.optional(),
  accessionedAt: IsoDateTimeSchema.optional(),
  completedAt: IsoDateTimeSchema.optional(),
  rejectionReason: z.string().trim().max(280).optional(),
  aliquotIds: z.array(AliquotIdSchema),
  orderedTestIds: z.array(OrderedTestIdSchema),
});
export type Specimen = z.infer<typeof SpecimenSchema>;

/** Local presentation sub-status for aliquots (not a frozen workflow machine). */
export const ALIQUOT_STATUS_VALUES = [
  "created",
  "in-processing",
  "completed",
  "discarded",
] as const;
export const AliquotStatusSchema = z.enum(ALIQUOT_STATUS_VALUES);
export type AliquotStatus = z.infer<typeof AliquotStatusSchema>;

export const AliquotSchema = z.object({
  id: AliquotIdSchema,
  parentSpecimenId: SpecimenIdSchema,
  label: DisplayNameSchema,
  departmentId: DepartmentIdSchema,
  status: AliquotStatusSchema,
  createdAt: IsoDateTimeSchema,
  storageLocation: z.string().trim().max(80).optional(),
  orderedTestIds: z.array(OrderedTestIdSchema),
});
export type Aliquot = z.infer<typeof AliquotSchema>;
