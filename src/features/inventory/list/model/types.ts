/**
 * Inventory Registry — pure, read-only, presentation-ready contracts.
 *
 * A read-only projection of the fictional stored inventory items with their
 * placement, stored status, stored quantity, and **stored** reagent-lot context.
 * **Nothing here calculates replenishment, low-stock, reorder need, days of supply,
 * expiry state, lot suitability, consumption, or inventory value.** Item status is
 * copied from storage — never derived from quantity, reorder level, lot expiry, lot
 * status, the wall clock, or the number of lots. Quantities and dates are shown as
 * stored values only. No React/CSS/colors/icons; entity types are imported type-only
 * so no Zod reaches a browser bundle.
 */
import type {
  InventoryStatus,
  SemanticTone,
} from "../../../../domain/definitions.js";
import type {
  Organization,
  Facility,
  Department,
  InventoryItem,
  InventoryCategory,
  ReagentLot,
} from "../../../../domain/index.js";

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

/** One stored-status count for a distribution (reagent-lot statuses). */
export interface LotStatusCount {
  readonly status: InventoryStatus;
  readonly label: string;
  readonly tone: SemanticTone;
  readonly count: number;
}

/** One inventory-item row for the registry. Presentation-ready; stored fields only. */
export interface InventoryListRow {
  readonly itemId: string;
  readonly name: string;
  readonly code: string;
  readonly category: InventoryCategory;
  readonly categoryLabel: string;
  // Stored status (copied — never derived).
  readonly status: InventoryStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  readonly isAttention: boolean;
  // Stored quantity + reorder level (shown independently; never compared).
  readonly quantityOnHand: number;
  readonly reorderLevel: number;
  readonly unitOfMeasure: string;
  // Organization (facility required; department optional).
  readonly facilityId: string;
  readonly facilityName: string;
  readonly facilityCode: string;
  readonly departmentId: string | null;
  readonly departmentName: string | null;
  readonly departmentCode: string | null;
  readonly storageLocation: string | null;
  // Manufacturer/supplier context — the distinct manufacturers of the item's
  // stored reagent lots (a stored relationship, never invented by name-matching).
  readonly manufacturers: readonly string[];
  readonly manufacturerLabel: string | null;
  // Reagent-lot context — stored relationships + stored dates only.
  readonly lotCount: number;
  readonly lotStatusDistribution: readonly LotStatusCount[];
  readonly lotAttentionCount: number;
  /** Nearest stored expiration DATE among the item's lots (never an urgency state). */
  readonly nearestExpiresAt: string | null;
  /** Most recent stored received/opened date among the item's lots. */
  readonly latestReceivedOrOpenedAt: string | null;
  /** Lowercased identifiers + placement context for search (no patient/result data). */
  readonly searchText: string;
}

/** An option for a filter select. */
export interface InventoryFilterOption {
  readonly id: string;
  readonly label: string;
}

/**
 * A restrained summary from stored item statuses only. The six status counts map
 * 1:1 to canonical `InventoryStatus` and **sum to the total**; `attention`
 * (everything other than in-stock), `withLots`, and `withoutLots` are overlapping /
 * complementary subsets. No inventory value, low-stock percentage, reorder count,
 * days of supply, expiring-soon count, consumption rate, waste, or stock-health
 * score is ever calculated.
 */
export interface InventorySummary {
  readonly total: number;
  readonly filtered: number;
  readonly isFiltered: boolean;
  readonly inStock: number;
  readonly lowStock: number;
  readonly expiring: number;
  readonly expired: number;
  readonly outOfStock: number;
  readonly quarantined: number;
  readonly attention: number;
  readonly withLots: number;
  readonly withoutLots: number;
}

/** The full, presentation-ready inventory registry view model. */
export interface InventoryListModel {
  readonly rows: readonly InventoryListRow[];
  readonly categories: readonly InventoryFilterOption[];
  readonly departments: readonly InventoryFilterOption[];
  readonly facilities: readonly InventoryFilterOption[];
  readonly manufacturers: readonly InventoryFilterOption[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Reagent-lot context filter tri-state. */
export type LotFilter = "all" | "has-lots" | "no-lots";

/** Filter state. AND across categories; `all`/empty = no restriction. */
export interface InventoryFilters {
  readonly search: string;
  readonly status: string;
  readonly category: string;
  readonly department: string;
  readonly facility: string;
  readonly supplier: string;
  readonly lots: LotFilter;
}

/** Thrown when a required inventory relationship cannot resolve. */
export class InventoryListModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InventoryListModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface InventoryListSource {
  readonly organization: Organization | undefined;
  readonly departments: readonly Department[];
  readonly facilities: readonly Facility[];
  readonly inventoryItems: readonly InventoryItem[];
  readonly reagentLots: readonly ReagentLot[];
}
