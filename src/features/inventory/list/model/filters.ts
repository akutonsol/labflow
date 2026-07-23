/**
 * Pure filter + URL logic for the Inventory Registry: apply filters (AND,
 * case-insensitive, trimmed), parse/validate URL params (invalid values fall back
 * safely), serialize only non-default values, and summarize using stored statuses
 * only. Deterministic; no fuzzy search, no low-stock/reorder/expiry calculation.
 */
import {
  INVENTORY_STATUS_VALUES,
  INVENTORY_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import { INVENTORY_ATTENTION_STATUSES } from "./types.js";
import type {
  InventoryFilters,
  InventoryListModel,
  InventoryListRow,
  InventorySummary,
  LotFilter,
} from "./types.js";

export const EMPTY_INVENTORY_FILTERS: InventoryFilters = {
  search: "",
  status: "all",
  category: "all",
  department: "all",
  facility: "all",
  supplier: "all",
  lots: "all",
};

const STATUS_SET = new Set<string>(INVENTORY_STATUS_VALUES);
const ATTENTION_SET = new Set<string>(INVENTORY_ATTENTION_STATUSES);
const LOTS_SET = new Set<string>(["has-lots", "no-lots"]);

/** Apply all filters with AND semantics. `all`/empty = no restriction. */
export function applyInventoryFilters(
  rows: readonly InventoryListRow[],
  filters: InventoryFilters,
): readonly InventoryListRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (q !== "" && !row.searchText.includes(q)) return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (filters.category !== "all" && row.category !== filters.category)
      return false;
    if (filters.department !== "all" && row.departmentId !== filters.department)
      return false;
    if (filters.facility !== "all" && row.facilityId !== filters.facility)
      return false;
    if (
      filters.supplier !== "all" &&
      !row.manufacturers.includes(filters.supplier)
    )
      return false;
    if (filters.lots === "has-lots" && row.lotCount === 0) return false;
    if (filters.lots === "no-lots" && row.lotCount > 0) return false;
    return true;
  });
}

/** Read a URL param bag into validated filters. */
export function parseInventoryFilters(
  params: { get(key: string): string | null },
  valid: {
    categories: ReadonlySet<string>;
    departments: ReadonlySet<string>;
    facilities: ReadonlySet<string>;
    suppliers: ReadonlySet<string>;
  },
): InventoryFilters {
  const pick = (key: string, ok: (v: string) => boolean) => {
    const raw = params.get(key);
    return raw && ok(raw) ? raw : "all";
  };
  const lotsRaw = params.get("lots");
  const lots: LotFilter =
    lotsRaw && LOTS_SET.has(lotsRaw) ? (lotsRaw as LotFilter) : "all";
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    status: pick("status", (v) => STATUS_SET.has(v)),
    category: pick("category", (v) => valid.categories.has(v)),
    department: pick("department", (v) => valid.departments.has(v)),
    facility: pick("facility", (v) => valid.facilities.has(v)),
    supplier: pick("supplier", (v) => valid.suppliers.has(v)),
    lots,
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeInventoryFilters(
  filters: InventoryFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  for (const key of [
    "status",
    "category",
    "department",
    "facility",
    "supplier",
  ] as const)
    if (filters[key] !== "all") out[key] = filters[key];
  if (filters.lots !== "all") out.lots = filters.lots;
  return out;
}

export function countActiveInventoryFilters(filters: InventoryFilters): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  for (const key of [
    "status",
    "category",
    "department",
    "facility",
    "supplier",
    "lots",
  ] as const)
    if (filters[key] !== "all") n++;
  return n;
}

const LOTS_LABEL: Record<LotFilter, string> = {
  all: "Any",
  "has-lots": "Has reagent lots",
  "no-lots": "No reagent lots",
};

/** Concise, sensitive-free summary of active filters. */
export function summarizeActiveInventoryFilters(
  filters: InventoryFilters,
  labels: { category?: string; department?: string; facility?: string },
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.status !== "all")
    parts.push(
      `Status: ${INVENTORY_STATUS_METADATA[filters.status as keyof typeof INVENTORY_STATUS_METADATA].label}`,
    );
  if (filters.category !== "all")
    parts.push(`Category: ${labels.category ?? filters.category}`);
  if (filters.department !== "all")
    parts.push(`Department: ${labels.department ?? filters.department}`);
  if (filters.facility !== "all")
    parts.push(`Facility: ${labels.facility ?? filters.facility}`);
  if (filters.supplier !== "all")
    parts.push(`Manufacturer: ${filters.supplier}`);
  if (filters.lots !== "all")
    parts.push(`Reagent lots: ${LOTS_LABEL[filters.lots]}`);
  return parts.join(" · ");
}

/**
 * Counts from the FULL model plus the current filtered rows. The six status counts
 * map 1:1 to canonical `InventoryStatus` and sum to the total; `attention`
 * (everything other than in-stock) is an **overlapping** subset; `withLots` /
 * `withoutLots` are complementary. No inventory value, low-stock percentage, reorder
 * count, days of supply, expiring-soon count, consumption rate, or stock-health
 * score is calculated.
 */
export function summarizeInventory(
  model: InventoryListModel,
  filteredRows: readonly InventoryListRow[],
  isFiltered: boolean,
): InventorySummary {
  const all = model.rows;
  const byStatus = (s: string) => all.filter((r) => r.status === s).length;
  return {
    total: all.length,
    filtered: filteredRows.length,
    isFiltered,
    inStock: byStatus("in-stock"),
    lowStock: byStatus("low-stock"),
    expiring: byStatus("expiring"),
    expired: byStatus("expired"),
    outOfStock: byStatus("out-of-stock"),
    quarantined: byStatus("quarantined"),
    attention: all.filter((r) => ATTENTION_SET.has(r.status)).length,
    withLots: all.filter((r) => r.lotCount > 0).length,
    withoutLots: all.filter((r) => r.lotCount === 0).length,
  };
}
