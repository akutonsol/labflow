/**
 * Pure filter, URL, and selection logic for the Reagents & Supplies Browser: apply
 * filters (AND, case-insensitive, trimmed), parse/validate URL params (invalid
 * values fall back safely), serialize only non-default values, and resolve the
 * selected item + active tab from the URL. Deterministic; no fuzzy search, no
 * low-stock/expiry calculation.
 */
import {
  INVENTORY_STATUS_VALUES,
  INVENTORY_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import { INVENTORY_CATEGORY_LABELS } from "../../shared/index.js";
import {
  INVENTORY_ITEM_TABS,
  type InventoryItemFilters,
  type InventoryItemRow,
  type InventoryItemTab,
  type LotFilter,
} from "./types.js";

export const EMPTY_INVENTORY_ITEM_FILTERS: InventoryItemFilters = {
  search: "",
  category: "all",
  status: "all",
  department: "all",
  lots: "all",
};

const STATUS_SET = new Set<string>(INVENTORY_STATUS_VALUES);
const LOTS_SET = new Set<string>(["one-lot", "multiple-lots", "no-lots"]);
const TAB_SET = new Set<string>(INVENTORY_ITEM_TABS);

/** Apply all filters with AND semantics. `all`/empty = no restriction. */
export function applyInventoryItemFilters(
  items: readonly InventoryItemRow[],
  filters: InventoryItemFilters,
): readonly InventoryItemRow[] {
  const q = filters.search.trim().toLowerCase();
  return items.filter((item) => {
    if (q !== "" && !item.searchText.includes(q)) return false;
    if (filters.category !== "all" && item.category !== filters.category)
      return false;
    if (filters.status !== "all" && item.status !== filters.status)
      return false;
    if (
      filters.department !== "all" &&
      item.departmentId !== filters.department
    )
      return false;
    if (filters.lots === "one-lot" && item.lotCount !== 1) return false;
    if (filters.lots === "multiple-lots" && item.lotCount <= 1) return false;
    if (filters.lots === "no-lots" && item.lotCount !== 0) return false;
    return true;
  });
}

/** Read a URL param bag into validated filters. */
export function parseInventoryItemFilters(
  params: { get(key: string): string | null },
  valid: {
    categories: ReadonlySet<string>;
    departments: ReadonlySet<string>;
  },
): InventoryItemFilters {
  const pick = (key: string, ok: (v: string) => boolean) => {
    const raw = params.get(key);
    return raw && ok(raw) ? raw : "all";
  };
  const lotsRaw = params.get("lots");
  const lots: LotFilter =
    lotsRaw && LOTS_SET.has(lotsRaw) ? (lotsRaw as LotFilter) : "all";
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    category: pick("category", (v) => valid.categories.has(v)),
    status: pick("status", (v) => STATUS_SET.has(v)),
    department: pick("department", (v) => valid.departments.has(v)),
    lots,
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeInventoryItemFilters(
  filters: InventoryItemFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  for (const key of ["category", "status", "department"] as const)
    if (filters[key] !== "all") out[key] = filters[key];
  if (filters.lots !== "all") out.lots = filters.lots;
  return out;
}

export function countActiveInventoryItemFilters(
  filters: InventoryItemFilters,
): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  for (const key of ["category", "status", "department", "lots"] as const)
    if (filters[key] !== "all") n++;
  return n;
}

/**
 * Resolve the selected item id from `?item=`. Returns a valid stored id or `null`
 * (an unknown id clears the selection — never a fabricated item). Selection is
 * resolved against the FULL item set so it survives filter changes.
 */
export function parseSelectedItem(
  raw: string | null,
  validItemIds: ReadonlySet<string>,
): string | null {
  return raw && validItemIds.has(raw) ? raw : null;
}

/** Resolve the active detail tab from `?tab=`; invalid → `overview`. */
export function parseInventoryItemTab(raw: string | null): InventoryItemTab {
  return raw && TAB_SET.has(raw) ? (raw as InventoryItemTab) : "overview";
}

const LOTS_LABEL: Record<LotFilter, string> = {
  all: "Any",
  "one-lot": "One lot",
  "multiple-lots": "Multiple lots",
  "no-lots": "No lots",
};

/** Concise, sensitive-free summary of active filters. */
export function summarizeActiveInventoryItemFilters(
  filters: InventoryItemFilters,
  departmentName?: string,
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.category !== "all")
    parts.push(
      `Category: ${INVENTORY_CATEGORY_LABELS[filters.category] ?? filters.category}`,
    );
  if (filters.status !== "all")
    parts.push(
      `Status: ${INVENTORY_STATUS_METADATA[filters.status as keyof typeof INVENTORY_STATUS_METADATA].label}`,
    );
  if (filters.department !== "all")
    parts.push(`Department: ${departmentName ?? filters.department}`);
  if (filters.lots !== "all")
    parts.push(`Reagent lots: ${LOTS_LABEL[filters.lots]}`);
  return parts.join(" · ");
}
