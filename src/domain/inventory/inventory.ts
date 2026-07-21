/**
 * Inventory contracts. No purchasing, financial, or stock-adjustment engine —
 * quantities and statuses are authored/stored data; any "adjust" control in the
 * template is presentation-only.
 *
 * `InventoryItem.status` and `ReagentLot.status` use the frozen InventoryStatus
 * vocabulary.
 */
import { z } from "zod";
import {
  InventoryItemIdSchema,
  ReagentLotIdSchema,
  FacilityIdSchema,
  DepartmentIdSchema,
} from "../common/ids.js";
import {
  IsoDateTimeSchema,
  DisplayNameSchema,
  QuantitySchema,
  ActiveFlagSchema,
} from "../common/primitives.js";
import { InventoryStatusSchema } from "../workflow/statuses.js";

export const INVENTORY_CATEGORY_VALUES = [
  "reagent",
  "consumable",
  "control",
  "calibrator",
] as const;
export const InventoryCategorySchema = z.enum(INVENTORY_CATEGORY_VALUES);
export type InventoryCategory = z.infer<typeof InventoryCategorySchema>;

export const InventoryItemSchema = z.object({
  id: InventoryItemIdSchema,
  name: DisplayNameSchema,
  code: z.string().trim().min(1).max(24),
  category: InventoryCategorySchema,
  facilityId: FacilityIdSchema,
  departmentId: DepartmentIdSchema.optional(),
  status: InventoryStatusSchema,
  quantityOnHand: QuantitySchema,
  reorderLevel: QuantitySchema,
  unitOfMeasure: z.string().trim().min(1).max(24),
  reagentLotIds: z.array(ReagentLotIdSchema),
  storageLocation: z.string().trim().max(80).optional(),
  active: ActiveFlagSchema,
});
export type InventoryItem = z.infer<typeof InventoryItemSchema>;

export const ReagentLotSchema = z.object({
  id: ReagentLotIdSchema,
  inventoryItemId: InventoryItemIdSchema,
  lotNumber: z.string().trim().min(1).max(40),
  /** Fictional display manufacturer. */
  manufacturer: DisplayNameSchema,
  receivedAt: IsoDateTimeSchema,
  openedAt: IsoDateTimeSchema.optional(),
  expiresAt: IsoDateTimeSchema,
  quantityRemaining: QuantitySchema,
  status: InventoryStatusSchema,
  quarantinedReason: z.string().trim().max(280).optional(),
});
export type ReagentLot = z.infer<typeof ReagentLotSchema>;
