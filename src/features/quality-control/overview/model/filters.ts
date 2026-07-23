/**
 * Pure filter + URL logic for the QC overview: apply filters (AND), parse/validate
 * URL params (invalid values fall back safely), serialize only non-default values,
 * and summarize using stored statuses only. Deterministic; no fuzzy search, no
 * clinical behavior, no calculated rate/score.
 */
import {
  QUALITY_CONTROL_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import {
  QC_ATTENTION_STATUSES,
  type QcFilters,
  type QcRunRow,
  type QcSummary,
  type QualityControlOverviewModel,
} from "./types.js";

export const EMPTY_QC_FILTERS: QcFilters = {
  department: "all",
  status: "all",
  test: "all",
  equipment: "all",
  lot: "all",
};

const STATUS_SET = new Set<string>(QUALITY_CONTROL_STATUS_VALUES);
const ATTENTION_SET = new Set<string>(QC_ATTENTION_STATUSES);

/** Apply all filters with AND semantics. `all` = no restriction. */
export function applyQcFilters(
  rows: readonly QcRunRow[],
  filters: QcFilters,
): readonly QcRunRow[] {
  return rows.filter((row) => {
    if (filters.department !== "all" && row.departmentId !== filters.department)
      return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (filters.test !== "all" && row.testDefinitionId !== filters.test)
      return false;
    if (filters.equipment !== "all" && row.equipmentId !== filters.equipment)
      return false;
    if (filters.lot !== "all" && row.controlLotId !== filters.lot) return false;
    return true;
  });
}

/** Read a URL param bag into validated filters. */
export function parseQcFilters(
  params: { get(key: string): string | null },
  valid: {
    departments: ReadonlySet<string>;
    tests: ReadonlySet<string>;
    equipment: ReadonlySet<string>;
    lots: ReadonlySet<string>;
  },
): QcFilters {
  const pick = (key: string, ok: (v: string) => boolean) => {
    const raw = params.get(key);
    return raw && ok(raw) ? raw : "all";
  };
  return {
    department: pick("department", (v) => valid.departments.has(v)),
    status: pick("status", (v) => STATUS_SET.has(v)),
    test: pick("test", (v) => valid.tests.has(v)),
    equipment: pick("equipment", (v) => valid.equipment.has(v)),
    lot: pick("lot", (v) => valid.lots.has(v)),
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeQcFilters(filters: QcFilters): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of [
    "department",
    "status",
    "test",
    "equipment",
    "lot",
  ] as const)
    if (filters[key] !== "all") out[key] = filters[key];
  return out;
}

export function countActiveQcFilters(filters: QcFilters): number {
  let n = 0;
  for (const key of [
    "department",
    "status",
    "test",
    "equipment",
    "lot",
  ] as const)
    if (filters[key] !== "all") n++;
  return n;
}

/** Concise, sensitive-free summary of active filters. */
export function summarizeActiveQcFilters(
  filters: QcFilters,
  labels: {
    department?: string;
    test?: string;
    equipment?: string;
    lot?: string;
  },
): string {
  const parts: string[] = [];
  if (filters.department !== "all")
    parts.push(`Department: ${labels.department ?? filters.department}`);
  if (filters.status !== "all")
    parts.push(
      `Status: ${QUALITY_CONTROL_STATUS_METADATA[filters.status as keyof typeof QUALITY_CONTROL_STATUS_METADATA].label}`,
    );
  if (filters.test !== "all")
    parts.push(`Test: ${labels.test ?? filters.test}`);
  if (filters.equipment !== "all")
    parts.push(`Equipment: ${labels.equipment ?? filters.equipment}`);
  if (filters.lot !== "all")
    parts.push(`Control lot: ${labels.lot ?? filters.lot}`);
  return parts.join(" · ");
}

/**
 * Counts from the FULL model plus the current filtered rows. The six status counts
 * map 1:1 to canonical `QualityControlStatus` and sum to the total; `attention`
 * (warning + failed + under-review) is an **overlapping** subset. No pass rate,
 * failure percentage, compliance/quality score, or readiness is calculated.
 */
export function summarizeQc(
  model: QualityControlOverviewModel,
  filteredRows: readonly QcRunRow[],
  isFiltered: boolean,
): QcSummary {
  const all = model.runs;
  const byStatus = (s: string) => all.filter((r) => r.status === s).length;
  return {
    total: all.length,
    filtered: filteredRows.length,
    isFiltered,
    scheduled: byStatus("scheduled"),
    inProgress: byStatus("in-progress"),
    passed: byStatus("passed"),
    warning: byStatus("warning"),
    failed: byStatus("failed"),
    underReview: byStatus("under-review"),
    attention: all.filter((r) => ATTENTION_SET.has(r.status)).length,
    controlLotsRepresented: model.controlLots.length,
  };
}
