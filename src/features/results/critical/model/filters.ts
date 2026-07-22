/**
 * Pure filter + URL logic for the Critical Results workspace. Restrained filters
 * (interpretation / department / status) with AND semantics; invalid URL values
 * fall back safely; only non-default values serialize. **Search is intentionally
 * omitted** — with a two-record dataset it adds no usability, and identifiers are
 * always visible in the queue. Selection (`?result=`) is validated separately.
 */
import {
  RESULT_STATUS_VALUES,
  RESULT_STATUS_METADATA,
  RESULT_INTERPRETATION_METADATA,
} from "../../../../domain/definitions.js";
import {
  CRITICAL_INTERPRETATIONS,
  type CriticalResultRow,
  type CriticalResultsFilters,
} from "./types.js";

export const EMPTY_CRITICAL_FILTERS: CriticalResultsFilters = {
  interpretation: "all",
  department: "all",
  status: "all",
};

const INTERPRETATION_SET = new Set<string>(CRITICAL_INTERPRETATIONS);
const STATUS_SET = new Set<string>(RESULT_STATUS_VALUES);

/** Apply all filters with AND semantics. `all` = no restriction. */
export function applyCriticalFilters(
  rows: readonly CriticalResultRow[],
  filters: CriticalResultsFilters,
): readonly CriticalResultRow[] {
  return rows.filter((row) => {
    if (
      filters.interpretation !== "all" &&
      row.interpretation !== filters.interpretation
    )
      return false;
    if (filters.department !== "all" && row.departmentId !== filters.department)
      return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    return true;
  });
}

/** Read a URL param bag into validated filters. */
export function parseCriticalFilters(
  params: { get(key: string): string | null },
  validDepartmentIds: ReadonlySet<string>,
): CriticalResultsFilters {
  const pick = (key: string, ok: (v: string) => boolean) => {
    const raw = params.get(key);
    return raw && ok(raw) ? raw : "all";
  };
  return {
    interpretation: pick("interpretation", (v) => INTERPRETATION_SET.has(v)),
    department: pick("department", (v) => validDepartmentIds.has(v)),
    status: pick("status", (v) => STATUS_SET.has(v)),
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeCriticalFilters(
  filters: CriticalResultsFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of ["interpretation", "department", "status"] as const)
    if (filters[key] !== "all") out[key] = filters[key];
  return out;
}

export function countActiveCriticalFilters(
  filters: CriticalResultsFilters,
): number {
  let n = 0;
  for (const key of ["interpretation", "department", "status"] as const)
    if (filters[key] !== "all") n++;
  return n;
}

/** Validate the selected result id against the (unfiltered) critical rows. */
export function parseSelectedCriticalResult(
  raw: string | null,
  validResultIds: ReadonlySet<string>,
): string | null {
  return raw && validResultIds.has(raw) ? raw : null;
}

/** Concise, sensitive-free summary of active filters. */
export function summarizeActiveCriticalFilters(
  filters: CriticalResultsFilters,
  departmentName?: string,
): string {
  const parts: string[] = [];
  if (filters.interpretation !== "all")
    parts.push(
      `Interpretation: ${RESULT_INTERPRETATION_METADATA[filters.interpretation as keyof typeof RESULT_INTERPRETATION_METADATA].label}`,
    );
  if (filters.department !== "all")
    parts.push(`Department: ${departmentName ?? filters.department}`);
  if (filters.status !== "all")
    parts.push(
      `Status: ${RESULT_STATUS_METADATA[filters.status as keyof typeof RESULT_STATUS_METADATA].label}`,
    );
  return parts.join(" · ");
}
