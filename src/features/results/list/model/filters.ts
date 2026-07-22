/**
 * Pure filter + URL logic for the Results Registry: apply filters (AND,
 * case-insensitive, trimmed), parse/validate URL params (invalid values fall
 * back safely), serialize only non-default values, and summarize using stored
 * fields only. Deterministic; no fuzzy search, no clinical behavior.
 */
import {
  RESULT_STATUS_VALUES,
  RESULT_INTERPRETATION_VALUES,
  ORDER_PRIORITY_VALUES,
  RESULT_STATUS_METADATA,
  RESULT_INTERPRETATION_METADATA,
  ORDER_PRIORITY_METADATA,
  type ResultInterpretation,
} from "../../../../domain/definitions.js";
import type {
  ResultsFilters,
  ResultsListModel,
  ResultRow,
  ResultsSummary,
} from "./types.js";

export const EMPTY_RESULTS_FILTERS: ResultsFilters = {
  search: "",
  status: "all",
  interpretation: "all",
  department: "all",
  priority: "all",
  kind: "all",
};

const STATUS_SET = new Set<string>(RESULT_STATUS_VALUES);
const INTERPRETATION_SET = new Set<string>(RESULT_INTERPRETATION_VALUES);
const PRIORITY_SET = new Set<string>(ORDER_PRIORITY_VALUES);
const KIND_SET = new Set(["numeric", "textual", "qualitative"]);

/**
 * "Flagged" stored interpretations = anything other than `normal` /
 * `not-applicable`. Documented + tested; a fixed set, not a silent bucket.
 */
export const FLAGGED_INTERPRETATIONS: ReadonlySet<ResultInterpretation> =
  new Set([
    "abnormal-low",
    "abnormal-high",
    "critical-low",
    "critical-high",
    "indeterminate",
  ]);

/** "Critical" stored interpretations (an overlapping subset of flagged). */
export const CRITICAL_INTERPRETATIONS: ReadonlySet<ResultInterpretation> =
  new Set(["critical-low", "critical-high"]);

/** Apply all filters with AND semantics. `all`/empty = no restriction. */
export function applyResultsFilters(
  rows: readonly ResultRow[],
  filters: ResultsFilters,
): readonly ResultRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (q !== "" && !row.searchText.includes(q)) return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (
      filters.interpretation !== "all" &&
      row.interpretation !== filters.interpretation
    )
      return false;
    if (filters.department !== "all" && row.departmentId !== filters.department)
      return false;
    if (filters.priority !== "all" && row.priority !== filters.priority)
      return false;
    if (filters.kind !== "all" && row.valueKind !== filters.kind) return false;
    return true;
  });
}

/** Read a URL param bag into validated filters. */
export function parseResultsFilters(
  params: { get(key: string): string | null },
  validDepartmentIds: ReadonlySet<string>,
): ResultsFilters {
  const pick = (key: string, ok: (v: string) => boolean) => {
    const raw = params.get(key);
    return raw && ok(raw) ? raw : "all";
  };
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    status: pick("status", (v) => STATUS_SET.has(v)),
    interpretation: pick("interpretation", (v) => INTERPRETATION_SET.has(v)),
    department: pick("department", (v) => validDepartmentIds.has(v)),
    priority: pick("priority", (v) => PRIORITY_SET.has(v)),
    kind: pick("kind", (v) => KIND_SET.has(v)),
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeResultsFilters(
  filters: ResultsFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  for (const key of [
    "status",
    "interpretation",
    "department",
    "priority",
    "kind",
  ] as const)
    if (filters[key] !== "all") out[key] = filters[key];
  return out;
}

export function countActiveResultsFilters(filters: ResultsFilters): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  for (const key of [
    "status",
    "interpretation",
    "department",
    "priority",
    "kind",
  ] as const)
    if (filters[key] !== "all") n++;
  return n;
}

const KIND_LABEL: Record<string, string> = {
  numeric: "Numeric",
  textual: "Textual",
  qualitative: "Qualitative",
};

/** Concise, sensitive-free summary of active filters. */
export function summarizeActiveResultsFilters(
  filters: ResultsFilters,
  departmentName?: string,
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.status !== "all")
    parts.push(
      `Status: ${RESULT_STATUS_METADATA[filters.status as keyof typeof RESULT_STATUS_METADATA].label}`,
    );
  if (filters.interpretation !== "all")
    parts.push(
      `Interpretation: ${RESULT_INTERPRETATION_METADATA[filters.interpretation as keyof typeof RESULT_INTERPRETATION_METADATA].label}`,
    );
  if (filters.department !== "all")
    parts.push(`Department: ${departmentName ?? filters.department}`);
  if (filters.priority !== "all")
    parts.push(
      `Priority: ${ORDER_PRIORITY_METADATA[filters.priority as keyof typeof ORDER_PRIORITY_METADATA].label}`,
    );
  if (filters.kind !== "all")
    parts.push(`Value: ${KIND_LABEL[filters.kind] ?? filters.kind}`);
  return parts.join(" · ");
}

/**
 * Counts from the FULL model plus the current filtered rows. Lifecycle buckets
 * map 1:1 to canonical `ResultStatus` and sum to the total. `flagged` and
 * `critical` are overlapping stored-interpretation subsets (see
 * `FLAGGED_INTERPRETATIONS` / `CRITICAL_INTERPRETATIONS`). No positivity rate,
 * abnormality trend, turnaround, or verification-compliance is calculated.
 */
export function summarizeResults(
  model: ResultsListModel,
  filteredRows: readonly ResultRow[],
  isFiltered: boolean,
): ResultsSummary {
  const all = model.rows;
  const byStatus = (s: string) => all.filter((r) => r.status === s).length;
  return {
    total: all.length,
    filtered: filteredRows.length,
    isFiltered,
    pending: byStatus("pending"),
    preliminary: byStatus("preliminary"),
    awaitingReview: byStatus("awaiting-review"),
    verified: byStatus("verified"),
    released: byStatus("released"),
    amended: byStatus("amended"),
    flagged: all.filter((r) => FLAGGED_INTERPRETATIONS.has(r.interpretation))
      .length,
    critical: all.filter((r) => CRITICAL_INTERPRETATIONS.has(r.interpretation))
      .length,
  };
}
