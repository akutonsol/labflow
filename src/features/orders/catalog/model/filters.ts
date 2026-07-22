/**
 * Pure filter + URL logic for the Test Catalog. Apply filters (AND semantics,
 * case-insensitive, trimmed), parse/validate URL params (invalid values fall
 * back safely), serialize only non-default values, and validate the view /
 * selected-test params. Deterministic, no fuzzy search, no clinical behavior.
 */
import {
  CATALOG_RESULT_KIND_VALUES,
  CATALOG_VIEW_VALUES,
  type CatalogFilters,
  type CatalogModel,
  type CatalogSummary,
  type CatalogTestRow,
  type CatalogView,
} from "./types.js";

export const EMPTY_CATALOG_FILTERS: CatalogFilters = {
  search: "",
  department: "all",
  resultKind: "all",
};

const RESULT_KIND_SET = new Set<string>(CATALOG_RESULT_KIND_VALUES);
const VIEW_SET = new Set<string>(CATALOG_VIEW_VALUES);

/** Apply all Tests-view filters with AND semantics. `all`/empty = no restriction. */
export function applyCatalogFilters(
  rows: readonly CatalogTestRow[],
  filters: CatalogFilters,
): readonly CatalogTestRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (q === "" || row.searchText.includes(q)) &&
      (filters.department === "all" ||
        row.departmentId === filters.department) &&
      (filters.resultKind === "all" || row.resultKind === filters.resultKind),
  );
}

/** Parse a `view` param → a valid view (default "tests" when absent/invalid). */
export function parseCatalogView(raw: string | null): CatalogView {
  return raw && VIEW_SET.has(raw) ? (raw as CatalogView) : "tests";
}

/** Read `?q&department&resultKind` into validated filters. */
export function parseCatalogFilters(
  params: { get(key: string): string | null },
  validDepartmentIds: ReadonlySet<string>,
): CatalogFilters {
  const rawDept = params.get("department");
  const rawKind = params.get("resultKind");
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    department: rawDept && validDepartmentIds.has(rawDept) ? rawDept : "all",
    resultKind: rawKind && RESULT_KIND_SET.has(rawKind) ? rawKind : "all",
  };
}

/**
 * Resolve a `test` param to a valid selected test id, or null. Only valid in the
 * Tests view — in the Panels view the selection is ignored.
 */
export function parseSelectedTest(
  raw: string | null,
  view: CatalogView,
  validTestIds: ReadonlySet<string>,
): string | null {
  if (view !== "tests") return null;
  return raw && validTestIds.has(raw) ? raw : null;
}

/** Only non-default filter values, for writing back to the URL. */
export function serializeCatalogFilters(
  filters: CatalogFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  if (filters.department !== "all") out.department = filters.department;
  if (filters.resultKind !== "all") out.resultKind = filters.resultKind;
  return out;
}

export function countActiveCatalogFilters(filters: CatalogFilters): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  if (filters.department !== "all") n++;
  if (filters.resultKind !== "all") n++;
  return n;
}

/** Counts from the full model plus the current filtered test rows. */
export function summarizeCatalog(
  model: CatalogModel,
  filteredTestCount: number,
  isFiltered: boolean,
): CatalogSummary {
  return {
    totalTests: model.meta.totalTests,
    totalPanels: model.meta.totalPanels,
    departmentCount: model.meta.departmentCount,
    totalReferenceRanges: model.meta.totalReferenceRanges,
    filteredTests: filteredTestCount,
    isFiltered,
  };
}
