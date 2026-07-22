/**
 * Pure filter logic for the orders list: apply filters, parse/validate URL
 * params (invalid values fall back safely), serialize only non-default values,
 * and summarize. Deterministic, case-insensitive, trimmed; AND across filter
 * categories. No fuzzy search, no clinical behavior.
 */
import {
  ORDER_STATUS_VALUES,
  ORDER_PRIORITY_VALUES,
  ORDER_STATUS_METADATA,
  ORDER_PRIORITY_METADATA,
  type OrderStatus,
  type OrderPriority,
} from "../../../../domain/definitions.js";
import type {
  OrderListFilters,
  OrderListRow,
  OrderListSummary,
} from "./types.js";

export const EMPTY_ORDER_FILTERS: OrderListFilters = {
  search: "",
  status: "all",
  priority: "all",
  site: "all",
};

const STATUS_SET = new Set<string>(ORDER_STATUS_VALUES);
const PRIORITY_SET = new Set<string>(ORDER_PRIORITY_VALUES);

/** Apply all filters with AND semantics. Empty/`all` means no restriction. */
export function applyOrderListFilters(
  rows: readonly OrderListRow[],
  filters: OrderListFilters,
): readonly OrderListRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (q === "" || row.searchText.includes(q)) &&
      (filters.status === "all" || row.status === filters.status) &&
      (filters.priority === "all" || row.priority === filters.priority) &&
      (filters.site === "all" || row.collectionSiteId === filters.site),
  );
}

/** Read a `?q&status&priority&site` param bag into validated filters. */
export function parseOrderListFilters(
  params: {
    get(key: string): string | null;
  },
  validSiteIds: ReadonlySet<string>,
): OrderListFilters {
  const rawStatus = params.get("status");
  const rawPriority = params.get("priority");
  const rawSite = params.get("site");
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    status:
      rawStatus && STATUS_SET.has(rawStatus)
        ? (rawStatus as OrderStatus)
        : "all",
    priority:
      rawPriority && PRIORITY_SET.has(rawPriority)
        ? (rawPriority as OrderPriority)
        : "all",
    site: rawSite && validSiteIds.has(rawSite) ? rawSite : "all",
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeOrderListFilters(
  filters: OrderListFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  if (filters.status !== "all") out.status = filters.status;
  if (filters.priority !== "all") out.priority = filters.priority;
  if (filters.site !== "all") out.site = filters.site;
  return out;
}

export function countActiveFilters(filters: OrderListFilters): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  if (filters.status !== "all") n++;
  if (filters.priority !== "all") n++;
  if (filters.site !== "all") n++;
  return n;
}

/** Concise human summary of active filters (no sensitive content). */
export function summarizeActiveFilters(
  filters: OrderListFilters,
  siteName?: string,
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.status !== "all")
    parts.push(`Status: ${ORDER_STATUS_METADATA[filters.status].label}`);
  if (filters.priority !== "all")
    parts.push(`Priority: ${ORDER_PRIORITY_METADATA[filters.priority].label}`);
  if (filters.site !== "all") parts.push(`Site: ${siteName ?? filters.site}`);
  return parts.join(" · ");
}

/** Counts derived from the FULL model plus the current filtered rows. */
export function summarizeOrders(
  allRows: readonly OrderListRow[],
  filteredRows: readonly OrderListRow[],
  isFiltered: boolean,
): OrderListSummary {
  const active = allRows.filter(
    (r) => !ORDER_STATUS_METADATA[r.status].terminal,
  ).length;
  const completed = allRows.filter((r) => r.status === "completed").length;
  const urgentOrStat = allRows.filter(
    (r) => r.priority === "urgent" || r.priority === "stat",
  ).length;
  return {
    total: allRows.length,
    filtered: filteredRows.length,
    active,
    completed,
    urgentOrStat,
    isFiltered,
  };
}
