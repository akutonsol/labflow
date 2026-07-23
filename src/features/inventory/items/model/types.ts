/**
 * Reagents & Supplies Browser — pure, read-only, presentation-ready contracts.
 *
 * A read-only master-detail projection of the fictional stored inventory items and
 * their **stored** reagent lots. **Nothing here calculates stock needs, low-stock,
 * expiry state, reorder need, lot suitability, usable quantity, or inventory
 * value.** Item and lot statuses are copied from storage — never derived from
 * quantity, reorder level, dates, one another, or the wall clock. Quantities and
 * dates are shown as stored values only. No React/CSS/colors/icons; entity types
 * are imported type-only so no Zod reaches a browser bundle.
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

/** The two URL-driven tabs of the selected-item detail. */
export const INVENTORY_ITEM_TABS = ["overview", "lots"] as const;
export type InventoryItemTab = (typeof INVENTORY_ITEM_TABS)[number];

/** One stored-status count for a distribution (reagent-lot statuses). */
export interface LotStatusCount {
  readonly status: InventoryStatus;
  readonly label: string;
  readonly tone: SemanticTone;
  readonly count: number;
}

/** One stored reagent lot, presentation-ready. Stored fields only. */
export interface InventoryItemLotView {
  readonly lotId: string;
  readonly lotNumber: string;
  readonly manufacturer: string;
  readonly status: InventoryStatus;
  readonly statusLabel: string;
  readonly statusTone: SemanticTone;
  readonly quantityRemaining: number;
  readonly unit: string;
  readonly receivedAt: string;
  readonly openedAt: string | null;
  readonly expiresAt: string;
  readonly quarantinedReason: string | null;
}

/**
 * One inventory item, presentation-ready — the master row **and** the detail
 * source. Stored fields only; the department is optional (central stock).
 */
export interface InventoryItemRow {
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
  // Organization (facility required; department optional → "Central stock").
  readonly facilityName: string;
  readonly facilityCode: string;
  readonly departmentId: string | null;
  readonly departmentName: string | null;
  readonly departmentCode: string | null;
  readonly storageLocation: string | null;
  // Reagent-lot context — stored relationships + stored dates only.
  readonly lotCount: number;
  readonly lotStatusDistribution: readonly LotStatusCount[];
  readonly manufacturers: readonly string[];
  readonly manufacturerLabel: string | null;
  /** Earliest stored lot expiry DATE (never an urgency state). */
  readonly earliestExpiresAt: string | null;
  /** Most recent stored received/opened date among the item's lots. */
  readonly latestReceivedOrOpenedAt: string | null;
  /** The item's stored lots, ordered by canonical status → stored expiry → id. */
  readonly lots: readonly InventoryItemLotView[];
  /** Lowercased identifiers + placement + stored lot numbers/manufacturers. */
  readonly searchText: string;
}

/** An option for a filter select. */
export interface InventoryItemFilterOption {
  readonly id: string;
  readonly label: string;
}

/** The full, presentation-ready reagents & supplies browser view model. */
export interface InventoryItemsModel {
  readonly items: readonly InventoryItemRow[];
  readonly categories: readonly InventoryItemFilterOption[];
  readonly departments: readonly InventoryItemFilterOption[];
  readonly meta: {
    readonly organizationName: string;
    readonly facilityName: string;
    readonly dataContextLabel: string;
    readonly timezone: string;
  };
}

/** Lot-context filter tri+ state. */
export type LotFilter = "all" | "one-lot" | "multiple-lots" | "no-lots";

/** Filter state. AND across categories; `all`/empty = no restriction. */
export interface InventoryItemFilters {
  readonly search: string;
  readonly category: string;
  readonly status: string;
  readonly department: string;
  readonly lots: LotFilter;
}

/** Thrown when a required inventory relationship cannot resolve. */
export class InventoryItemsModelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InventoryItemsModelError";
  }
}

/* --------------------------------------------------------------- source ---- */
export interface InventoryItemsSource {
  readonly organization: Organization | undefined;
  readonly departments: readonly Department[];
  readonly facilities: readonly Facility[];
  readonly inventoryItems: readonly InventoryItem[];
  readonly reagentLots: readonly ReagentLot[];
}
