/**
 * Pure filter + URL logic for the unified work queue: apply filters (AND,
 * case-insensitive, trimmed), parse/validate URL params (invalid values fall
 * back safely), serialize only non-default values, and summarize using stored
 * statuses only. Deterministic; no fuzzy search, no clinical behavior.
 */
import {
  WORK_ITEM_STATUS_VALUES,
  ORDER_PRIORITY_VALUES,
  OPERATIONAL_EXCEPTION_VALUES,
  WORK_ITEM_STATUS_METADATA,
  ORDER_PRIORITY_METADATA,
  OPERATIONAL_EXCEPTION_METADATA,
} from "../../../../domain/definitions.js";
import type {
  WorkQueueFilters,
  WorkQueueModel,
  WorkQueueRow,
  WorkQueueSummary,
} from "./types.js";

export const EMPTY_WORK_QUEUE_FILTERS: WorkQueueFilters = {
  search: "",
  status: "all",
  department: "all",
  priority: "all",
  exception: "all",
  equipment: "all",
  result: "all",
};

const STATUS_SET = new Set<string>(WORK_ITEM_STATUS_VALUES);
const PRIORITY_SET = new Set<string>(ORDER_PRIORITY_VALUES);
const EXCEPTION_SET = new Set<string>(OPERATIONAL_EXCEPTION_VALUES);
const EQUIPMENT_VALUES = new Set(["assigned", "unassigned"]);
const RESULT_VALUES = new Set(["recorded", "not-recorded"]);
const EXCEPTION_SPECIAL = new Set(["any-exception", "no-exception"]);

/** Apply all filters with AND semantics. `all`/empty = no restriction. */
export function applyWorkQueueFilters(
  rows: readonly WorkQueueRow[],
  filters: WorkQueueFilters,
): readonly WorkQueueRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (q !== "" && !row.searchText.includes(q)) return false;
    if (filters.status !== "all" && row.workItemStatus !== filters.status)
      return false;
    if (filters.department !== "all" && row.departmentId !== filters.department)
      return false;
    if (filters.priority !== "all" && row.priority !== filters.priority)
      return false;
    if (filters.exception !== "all") {
      if (filters.exception === "any-exception") {
        if (!row.operationalException) return false;
      } else if (filters.exception === "no-exception") {
        if (row.operationalException) return false;
      } else if (row.operationalException !== filters.exception) return false;
    }
    if (filters.equipment !== "all") {
      const assigned = row.equipmentId !== null;
      if (filters.equipment === "assigned" && !assigned) return false;
      if (filters.equipment === "unassigned" && assigned) return false;
    }
    if (filters.result !== "all") {
      if (filters.result === "recorded" && !row.hasResult) return false;
      if (filters.result === "not-recorded" && row.hasResult) return false;
    }
    return true;
  });
}

/** Read a URL param bag into validated filters. */
export function parseWorkQueueFilters(
  params: { get(key: string): string | null },
  validDepartmentIds: ReadonlySet<string>,
): WorkQueueFilters {
  const pick = (key: string, ok: (v: string) => boolean) => {
    const raw = params.get(key);
    return raw && ok(raw) ? raw : "all";
  };
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    status: pick("status", (v) => STATUS_SET.has(v)),
    department: pick("department", (v) => validDepartmentIds.has(v)),
    priority: pick("priority", (v) => PRIORITY_SET.has(v)),
    exception: pick(
      "exception",
      (v) => EXCEPTION_SET.has(v) || EXCEPTION_SPECIAL.has(v),
    ),
    equipment: pick("equipment", (v) => EQUIPMENT_VALUES.has(v)),
    result: pick("result", (v) => RESULT_VALUES.has(v)),
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeWorkQueueFilters(
  filters: WorkQueueFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  for (const key of [
    "status",
    "department",
    "priority",
    "exception",
    "equipment",
    "result",
  ] as const)
    if (filters[key] !== "all") out[key] = filters[key];
  return out;
}

export function countActiveWorkQueueFilters(filters: WorkQueueFilters): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  for (const key of [
    "status",
    "department",
    "priority",
    "exception",
    "equipment",
    "result",
  ] as const)
    if (filters[key] !== "all") n++;
  return n;
}

const EQUIPMENT_LABEL: Record<string, string> = {
  assigned: "Equipment assigned",
  unassigned: "No equipment",
};
const RESULT_LABEL: Record<string, string> = {
  recorded: "Result recorded",
  "not-recorded": "No result",
};
const EXCEPTION_SPECIAL_LABEL: Record<string, string> = {
  "any-exception": "Any exception",
  "no-exception": "No exception",
};

/** Concise, sensitive-free summary of active filters. */
export function summarizeActiveWorkQueueFilters(
  filters: WorkQueueFilters,
  departmentName?: string,
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.status !== "all")
    parts.push(
      `Status: ${WORK_ITEM_STATUS_METADATA[filters.status as keyof typeof WORK_ITEM_STATUS_METADATA].label}`,
    );
  if (filters.department !== "all")
    parts.push(`Department: ${departmentName ?? filters.department}`);
  if (filters.priority !== "all")
    parts.push(
      `Priority: ${ORDER_PRIORITY_METADATA[filters.priority as keyof typeof ORDER_PRIORITY_METADATA].label}`,
    );
  if (filters.exception !== "all")
    parts.push(
      `Exception: ${
        EXCEPTION_SPECIAL_LABEL[filters.exception] ??
        OPERATIONAL_EXCEPTION_METADATA[
          filters.exception as keyof typeof OPERATIONAL_EXCEPTION_METADATA
        ].label
      }`,
    );
  if (filters.equipment !== "all")
    parts.push(EQUIPMENT_LABEL[filters.equipment] ?? filters.equipment);
  if (filters.result !== "all")
    parts.push(RESULT_LABEL[filters.result] ?? filters.result);
  return parts.join(" · ");
}

/**
 * Counts from the FULL model plus the current filtered rows. Buckets use stored
 * statuses only (see `WorkQueueSummary`): queued = queued+assigned, inProgress =
 * in-progress+awaiting-review+blocked, completed = completed. `exception` counts
 * rows with a stored operationalException. No SLA/turnaround/urgency calculation.
 */
export function summarizeWorkQueue(
  model: WorkQueueModel,
  filteredRows: readonly WorkQueueRow[],
  isFiltered: boolean,
): WorkQueueSummary {
  const all = model.rows;
  const count = (pred: (r: WorkQueueRow) => boolean) => all.filter(pred).length;
  return {
    total: all.length,
    filtered: filteredRows.length,
    isFiltered,
    queued: count(
      (r) => r.workItemStatus === "queued" || r.workItemStatus === "assigned",
    ),
    inProgress: count(
      (r) =>
        r.workItemStatus === "in-progress" ||
        r.workItemStatus === "awaiting-review" ||
        r.workItemStatus === "blocked",
    ),
    completed: count((r) => r.workItemStatus === "completed"),
    exception: count((r) => r.operationalException !== null),
  };
}
