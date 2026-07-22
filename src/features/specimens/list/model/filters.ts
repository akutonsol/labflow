/**
 * Pure filter + URL logic for the specimen list: apply filters (AND semantics,
 * case-insensitive, trimmed), parse/validate URL params (invalid values fall
 * back safely), serialize only non-default values, and summarize using stored
 * statuses only. Deterministic; no fuzzy search, no clinical behavior.
 */
import {
  SPECIMEN_STATUS_VALUES,
  SPECIMEN_INTEGRITY_VALUES,
  ORDER_PRIORITY_VALUES,
  SPECIMEN_STATUS_METADATA,
  SPECIMEN_INTEGRITY_METADATA,
  ORDER_PRIORITY_METADATA,
} from "../../../../domain/definitions.js";
import type {
  SpecimenListFilters,
  SpecimenListModel,
  SpecimenListRow,
  SpecimenListSummary,
} from "./types.js";

export const EMPTY_SPECIMEN_FILTERS: SpecimenListFilters = {
  search: "",
  status: "all",
  department: "all",
  integrity: "all",
  priority: "all",
};

const STATUS_SET = new Set<string>(SPECIMEN_STATUS_VALUES);
const INTEGRITY_SET = new Set<string>(SPECIMEN_INTEGRITY_VALUES);
const PRIORITY_SET = new Set<string>(ORDER_PRIORITY_VALUES);

/** Apply all filters with AND semantics. `all`/empty means no restriction. */
export function applySpecimenFilters(
  rows: readonly SpecimenListRow[],
  filters: SpecimenListFilters,
): readonly SpecimenListRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (q === "" || row.searchText.includes(q)) &&
      (filters.status === "all" || row.status === filters.status) &&
      (filters.department === "all" ||
        row.departmentId === filters.department) &&
      (filters.integrity === "all" || row.integrity === filters.integrity) &&
      (filters.priority === "all" || row.priority === filters.priority),
  );
}

/** Read a `?q&status&department&integrity&priority` bag into validated filters. */
export function parseSpecimenFilters(
  params: { get(key: string): string | null },
  validDepartmentIds: ReadonlySet<string>,
): SpecimenListFilters {
  const rawStatus = params.get("status");
  const rawDept = params.get("department");
  const rawIntegrity = params.get("integrity");
  const rawPriority = params.get("priority");
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    status: rawStatus && STATUS_SET.has(rawStatus) ? rawStatus : "all",
    department: rawDept && validDepartmentIds.has(rawDept) ? rawDept : "all",
    integrity:
      rawIntegrity && INTEGRITY_SET.has(rawIntegrity) ? rawIntegrity : "all",
    priority:
      rawPriority && PRIORITY_SET.has(rawPriority) ? rawPriority : "all",
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeSpecimenFilters(
  filters: SpecimenListFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  if (filters.status !== "all") out.status = filters.status;
  if (filters.department !== "all") out.department = filters.department;
  if (filters.integrity !== "all") out.integrity = filters.integrity;
  if (filters.priority !== "all") out.priority = filters.priority;
  return out;
}

export function countActiveSpecimenFilters(
  filters: SpecimenListFilters,
): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  if (filters.status !== "all") n++;
  if (filters.department !== "all") n++;
  if (filters.integrity !== "all") n++;
  if (filters.priority !== "all") n++;
  return n;
}

/** Concise human summary of active filters (no sensitive content). */
export function summarizeActiveSpecimenFilters(
  filters: SpecimenListFilters,
  departmentName?: string,
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.status !== "all")
    parts.push(
      `Status: ${SPECIMEN_STATUS_METADATA[filters.status as keyof typeof SPECIMEN_STATUS_METADATA].label}`,
    );
  if (filters.department !== "all")
    parts.push(`Department: ${departmentName ?? filters.department}`);
  if (filters.integrity !== "all")
    parts.push(
      `Integrity: ${SPECIMEN_INTEGRITY_METADATA[filters.integrity as keyof typeof SPECIMEN_INTEGRITY_METADATA].label}`,
    );
  if (filters.priority !== "all")
    parts.push(
      `Priority: ${ORDER_PRIORITY_METADATA[filters.priority as keyof typeof ORDER_PRIORITY_METADATA].label}`,
    );
  return parts.join(" · ");
}

/**
 * Operational counts from the FULL model plus the current filtered rows. All
 * buckets use **stored statuses only** — no safety or performance calculation.
 */
export function summarizeSpecimens(
  model: SpecimenListModel,
  filteredRows: readonly SpecimenListRow[],
  isFiltered: boolean,
): SpecimenListSummary {
  const all = model.rows;
  const count = (pred: (r: SpecimenListRow) => boolean) =>
    all.filter(pred).length;
  return {
    total: all.length,
    filtered: filteredRows.length,
    isFiltered,
    pendingReceipt: count(
      (r) => r.status === "expected" || r.status === "collected",
    ),
    pendingAccessioning: count((r) => r.status === "received"),
    inProcessing: count(
      (r) => r.status === "accessioned" || r.status === "in-processing",
    ),
    rejected: count((r) => r.status === "rejected"),
    completed: count((r) => r.status === "completed"),
  };
}
