/**
 * Canonical inventory status/category helpers shared across the Inventory feature
 * (registry + reagents & supplies browser). These centralize the **stored** status
 * semantics so no sub-feature re-declares them. **Nothing here calculates a
 * low-stock/expiry/reorder/suitability conclusion** — status is authored/stored
 * data; attention membership is decided ONLY by stored status. Pure, React-free,
 * Zod-free (imports the lightweight `domain/definitions`, never a schema module).
 */
import {
  INVENTORY_STATUS_VALUES,
  type InventoryStatus,
} from "../../../domain/definitions.js";

/**
 * Stored inventory statuses that receive **attention** treatment — every canonical
 * status other than `in-stock`. Membership is by stored status ONLY (never derived
 * from quantity, reorder level, lot expiry, lot status, or the wall clock).
 */
export const INVENTORY_ATTENTION_STATUSES = [
  "low-stock",
  "expiring",
  "expired",
  "out-of-stock",
  "quarantined",
] as const;
export type InventoryAttentionStatus =
  (typeof INVENTORY_ATTENTION_STATUSES)[number];

const ATTENTION_SET = new Set<InventoryStatus>(INVENTORY_ATTENTION_STATUSES);

/** True when a stored inventory status is an attention status. */
export function isInventoryAttentionStatus(status: InventoryStatus): boolean {
  return ATTENTION_SET.has(status);
}

/** Canonical inventory status display order (for deterministic sorting). */
export const INVENTORY_STATUS_ORDER: readonly InventoryStatus[] =
  INVENTORY_STATUS_VALUES;

/** Index of a stored status in the canonical order. */
export function inventoryStatusRank(status: InventoryStatus): number {
  return INVENTORY_STATUS_ORDER.indexOf(status);
}

/** Buyer-readable labels for stored inventory categories (display text only). */
export const INVENTORY_CATEGORY_LABELS: Record<string, string> = {
  reagent: "Reagent",
  consumable: "Consumable",
  control: "Control",
  calibrator: "Calibrator",
};
