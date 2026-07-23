/**
 * Pure filter + URL logic for the QC Runs Registry: apply filters (AND,
 * case-insensitive, trimmed), parse/validate URL params (invalid values fall back
 * safely), serialize only non-default values, and summarize using stored statuses
 * only. Deterministic; no fuzzy search, no clinical behavior, no calculated
 * rate/score. Attention is a stored-status filter — never derived from data.
 */
import {
  QUALITY_CONTROL_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import { isAttentionStatus } from "../../shared/index.js";
import type {
  QcRunListRow,
  QcRunsAttentionFilter,
  QcRunsFilters,
  QcRunsSummary,
  QualityControlRunsModel,
} from "./types.js";

export const EMPTY_QC_RUNS_FILTERS: QcRunsFilters = {
  search: "",
  status: "all",
  department: "all",
  test: "all",
  equipment: "all",
  lot: "all",
  attention: "all",
};

const STATUS_SET = new Set<string>(QUALITY_CONTROL_STATUS_VALUES);
const ATTENTION_SET = new Set<string>(["needs-attention", "no-attention"]);

/** Apply all filters with AND semantics. `all`/empty = no restriction. */
export function applyQcRunsFilters(
  rows: readonly QcRunListRow[],
  filters: QcRunsFilters,
): readonly QcRunListRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (q !== "" && !row.searchText.includes(q)) return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (filters.department !== "all" && row.departmentId !== filters.department)
      return false;
    if (filters.test !== "all" && row.testDefinitionId !== filters.test)
      return false;
    if (filters.equipment !== "all" && row.equipmentId !== filters.equipment)
      return false;
    if (filters.lot !== "all" && row.controlLotId !== filters.lot) return false;
    if (filters.attention === "needs-attention" && !row.isAttention)
      return false;
    if (filters.attention === "no-attention" && row.isAttention) return false;
    return true;
  });
}

/** Read a URL param bag into validated filters. */
export function parseQcRunsFilters(
  params: { get(key: string): string | null },
  valid: {
    departments: ReadonlySet<string>;
    tests: ReadonlySet<string>;
    equipment: ReadonlySet<string>;
    lots: ReadonlySet<string>;
  },
): QcRunsFilters {
  const pick = (key: string, ok: (v: string) => boolean) => {
    const raw = params.get(key);
    return raw && ok(raw) ? raw : "all";
  };
  const attentionRaw = params.get("attention");
  const attention: QcRunsAttentionFilter =
    attentionRaw && ATTENTION_SET.has(attentionRaw)
      ? (attentionRaw as QcRunsAttentionFilter)
      : "all";
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    status: pick("status", (v) => STATUS_SET.has(v)),
    department: pick("department", (v) => valid.departments.has(v)),
    test: pick("test", (v) => valid.tests.has(v)),
    equipment: pick("equipment", (v) => valid.equipment.has(v)),
    lot: pick("lot", (v) => valid.lots.has(v)),
    attention,
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeQcRunsFilters(
  filters: QcRunsFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  for (const key of [
    "status",
    "department",
    "test",
    "equipment",
    "lot",
  ] as const)
    if (filters[key] !== "all") out[key] = filters[key];
  if (filters.attention !== "all") out.attention = filters.attention;
  return out;
}

export function countActiveQcRunsFilters(filters: QcRunsFilters): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  for (const key of [
    "status",
    "department",
    "test",
    "equipment",
    "lot",
  ] as const)
    if (filters[key] !== "all") n++;
  if (filters.attention !== "all") n++;
  return n;
}

const ATTENTION_LABEL: Record<QcRunsAttentionFilter, string> = {
  all: "All runs",
  "needs-attention": "Needs attention",
  "no-attention": "No attention",
};

/** Concise, sensitive-free summary of active filters. */
export function summarizeActiveQcRunsFilters(
  filters: QcRunsFilters,
  labels: {
    department?: string;
    test?: string;
    equipment?: string;
    lot?: string;
  },
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.status !== "all")
    parts.push(
      `Status: ${QUALITY_CONTROL_STATUS_METADATA[filters.status as keyof typeof QUALITY_CONTROL_STATUS_METADATA].label}`,
    );
  if (filters.department !== "all")
    parts.push(`Department: ${labels.department ?? filters.department}`);
  if (filters.test !== "all")
    parts.push(`Test: ${labels.test ?? filters.test}`);
  if (filters.equipment !== "all")
    parts.push(`Equipment: ${labels.equipment ?? filters.equipment}`);
  if (filters.lot !== "all")
    parts.push(`Control lot: ${labels.lot ?? filters.lot}`);
  if (filters.attention !== "all")
    parts.push(`Attention: ${ATTENTION_LABEL[filters.attention]}`);
  return parts.join(" · ");
}

/**
 * Counts from the FULL model plus the current filtered rows. The six lifecycle
 * counts map 1:1 to canonical `QualityControlStatus` and sum to the total;
 * `attention` (warning + failed + under-review) is an **overlapping** subset. No
 * pass rate, failure rate, compliance percentage, quality/trend score, turnaround,
 * or readiness is calculated.
 */
export function summarizeQcRuns(
  model: QualityControlRunsModel,
  filteredRows: readonly QcRunListRow[],
  isFiltered: boolean,
): QcRunsSummary {
  const all = model.rows;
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
    attention: all.filter((r) => isAttentionStatus(r.status)).length,
  };
}
