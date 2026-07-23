/**
 * Pure filter + URL logic for the Equipment Registry: apply filters (AND,
 * case-insensitive, trimmed), parse/validate URL params (invalid values fall back
 * safely), serialize only non-default values, and summarize using stored statuses
 * only. Deterministic; no fuzzy search, no readiness/uptime/utilization figures.
 */
import {
  EQUIPMENT_STATUS_VALUES,
  EQUIPMENT_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import { EQUIPMENT_ATTENTION_STATUSES } from "./types.js";
import type {
  EquipmentFilters,
  EquipmentListModel,
  EquipmentListRow,
  EquipmentSummary,
  MaintenanceFilter,
  QcFilter,
} from "./types.js";

export const EMPTY_EQUIPMENT_FILTERS: EquipmentFilters = {
  search: "",
  status: "all",
  department: "all",
  facility: "all",
  manufacturer: "all",
  maintenance: "all",
  qc: "all",
};

const STATUS_SET = new Set<string>(EQUIPMENT_STATUS_VALUES);
const ATTENTION_SET = new Set<string>(EQUIPMENT_ATTENTION_STATUSES);
const MAINTENANCE_SET = new Set<string>(["has-records", "no-records"]);
const QC_SET = new Set<string>(["represented", "not-represented"]);

/** Apply all filters with AND semantics. `all`/empty = no restriction. */
export function applyEquipmentFilters(
  rows: readonly EquipmentListRow[],
  filters: EquipmentFilters,
): readonly EquipmentListRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (q !== "" && !row.searchText.includes(q)) return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (filters.department !== "all" && row.departmentId !== filters.department)
      return false;
    if (filters.facility !== "all" && row.facilityId !== filters.facility)
      return false;
    if (
      filters.manufacturer !== "all" &&
      row.manufacturer !== filters.manufacturer
    )
      return false;
    if (
      filters.maintenance === "has-records" &&
      row.maintenance.recordCount === 0
    )
      return false;
    if (filters.maintenance === "no-records" && row.maintenance.recordCount > 0)
      return false;
    if (filters.qc === "represented" && !row.qcRepresented) return false;
    if (filters.qc === "not-represented" && row.qcRepresented) return false;
    return true;
  });
}

/** Read a URL param bag into validated filters. */
export function parseEquipmentFilters(
  params: { get(key: string): string | null },
  valid: {
    departments: ReadonlySet<string>;
    facilities: ReadonlySet<string>;
    manufacturers: ReadonlySet<string>;
  },
): EquipmentFilters {
  const pick = (key: string, ok: (v: string) => boolean) => {
    const raw = params.get(key);
    return raw && ok(raw) ? raw : "all";
  };
  const maintenanceRaw = params.get("maintenance");
  const maintenance: MaintenanceFilter =
    maintenanceRaw && MAINTENANCE_SET.has(maintenanceRaw)
      ? (maintenanceRaw as MaintenanceFilter)
      : "all";
  const qcRaw = params.get("qc");
  const qc: QcFilter = qcRaw && QC_SET.has(qcRaw) ? (qcRaw as QcFilter) : "all";
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    status: pick("status", (v) => STATUS_SET.has(v)),
    department: pick("department", (v) => valid.departments.has(v)),
    facility: pick("facility", (v) => valid.facilities.has(v)),
    manufacturer: pick("manufacturer", (v) => valid.manufacturers.has(v)),
    maintenance,
    qc,
  };
}

/** Only non-default values, for writing back to the URL. */
export function serializeEquipmentFilters(
  filters: EquipmentFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  for (const key of [
    "status",
    "department",
    "facility",
    "manufacturer",
  ] as const)
    if (filters[key] !== "all") out[key] = filters[key];
  if (filters.maintenance !== "all") out.maintenance = filters.maintenance;
  if (filters.qc !== "all") out.qc = filters.qc;
  return out;
}

export function countActiveEquipmentFilters(filters: EquipmentFilters): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  for (const key of [
    "status",
    "department",
    "facility",
    "manufacturer",
    "maintenance",
    "qc",
  ] as const)
    if (filters[key] !== "all") n++;
  return n;
}

const MAINTENANCE_LABEL: Record<MaintenanceFilter, string> = {
  all: "All",
  "has-records": "Has maintenance records",
  "no-records": "No maintenance records",
};
const QC_LABEL: Record<QcFilter, string> = {
  all: "All",
  represented: "Represented in QC",
  "not-represented": "Not in QC",
};

/** Concise, sensitive-free summary of active filters. */
export function summarizeActiveEquipmentFilters(
  filters: EquipmentFilters,
  labels: { department?: string; facility?: string },
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.status !== "all")
    parts.push(
      `Status: ${EQUIPMENT_STATUS_METADATA[filters.status as keyof typeof EQUIPMENT_STATUS_METADATA].label}`,
    );
  if (filters.department !== "all")
    parts.push(`Department: ${labels.department ?? filters.department}`);
  if (filters.facility !== "all")
    parts.push(`Facility: ${labels.facility ?? filters.facility}`);
  if (filters.manufacturer !== "all")
    parts.push(`Manufacturer: ${filters.manufacturer}`);
  if (filters.maintenance !== "all")
    parts.push(`Maintenance: ${MAINTENANCE_LABEL[filters.maintenance]}`);
  if (filters.qc !== "all") parts.push(`QC: ${QC_LABEL[filters.qc]}`);
  return parts.join(" · ");
}

/**
 * Counts from the FULL model plus the current filtered rows. The five status
 * counts map 1:1 to canonical `EquipmentStatus` and sum to the total; `attention`
 * (offline + warning + maintenance), `withMaintenance`, and `inQc` are overlapping
 * subsets. No online percentage, uptime, availability, utilization, readiness,
 * maintenance-compliance, failure-rate, or downtime figure is calculated.
 */
export function summarizeEquipment(
  model: EquipmentListModel,
  filteredRows: readonly EquipmentListRow[],
  isFiltered: boolean,
): EquipmentSummary {
  const all = model.rows;
  const byStatus = (s: string) => all.filter((r) => r.status === s).length;
  return {
    total: all.length,
    filtered: filteredRows.length,
    isFiltered,
    online: byStatus("online"),
    busy: byStatus("busy"),
    maintenance: byStatus("maintenance"),
    warning: byStatus("warning"),
    offline: byStatus("offline"),
    attention: all.filter((r) => ATTENTION_SET.has(r.status)).length,
    withMaintenance: all.filter((r) => r.maintenance.recordCount > 0).length,
    inQc: all.filter((r) => r.qcRepresented).length,
  };
}
