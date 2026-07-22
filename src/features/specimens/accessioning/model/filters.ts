/**
 * Pure filter + URL + form-validation logic for the accessioning workspace.
 * Apply filters (AND, case-insensitive, trimmed), parse/validate URL params
 * (invalid values fall back safely), serialize only non-default values, and
 * validate the local (non-persistent) form. Deterministic; no clinical logic.
 */
import {
  ORDER_PRIORITY_VALUES,
  SPECIMEN_INTEGRITY_VALUES,
  ORDER_PRIORITY_METADATA,
} from "../../../../domain/definitions.js";
import {
  ACCESSIONING_QUEUE_VALUES,
  QUEUE_GROUP_LABELS,
  HANDLING_NOTE_MAX,
  type AccessioningFilters,
  type AccessioningFormValues,
  type AccessioningRow,
} from "./types.js";

export const EMPTY_ACCESSIONING_FILTERS: AccessioningFilters = {
  search: "",
  queue: "all",
  priority: "all",
  department: "all",
};

const QUEUE_SET = new Set<string>(ACCESSIONING_QUEUE_VALUES);
const PRIORITY_SET = new Set<string>(ORDER_PRIORITY_VALUES);
const INTEGRITY_SET = new Set<string>(SPECIMEN_INTEGRITY_VALUES);

/** Apply all filters with AND semantics. `all`/empty = no restriction. */
export function applyAccessioningFilters(
  rows: readonly AccessioningRow[],
  filters: AccessioningFilters,
): readonly AccessioningRow[] {
  const q = filters.search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (q === "" || row.searchText.includes(q)) &&
      (filters.queue === "all" || row.queueGroup === filters.queue) &&
      (filters.priority === "all" || row.priority === filters.priority) &&
      (filters.department === "all" || row.departmentId === filters.department),
  );
}

/** Read a `?q&queue&priority&department` bag into validated filters. */
export function parseAccessioningFilters(
  params: { get(key: string): string | null },
  validDepartmentIds: ReadonlySet<string>,
): AccessioningFilters {
  const rawQueue = params.get("queue");
  const rawPriority = params.get("priority");
  const rawDept = params.get("department");
  return {
    search: (params.get("q") ?? "").slice(0, 200),
    queue: rawQueue && QUEUE_SET.has(rawQueue) ? rawQueue : "all",
    priority:
      rawPriority && PRIORITY_SET.has(rawPriority) ? rawPriority : "all",
    department: rawDept && validDepartmentIds.has(rawDept) ? rawDept : "all",
  };
}

/**
 * Resolve the `specimen` param to a valid queue specimen id, or null. Selection
 * is validated against the full queue model (not the filtered view), so a
 * selection survives filter changes; an unknown id falls back to null.
 */
export function parseSelectedSpecimen(
  raw: string | null,
  validSpecimenIds: ReadonlySet<string>,
): string | null {
  return raw && validSpecimenIds.has(raw) ? raw : null;
}

/** Only non-default values, for writing back to the URL. */
export function serializeAccessioningFilters(
  filters: AccessioningFilters,
): Record<string, string> {
  const out: Record<string, string> = {};
  const q = filters.search.trim();
  if (q !== "") out.q = q;
  if (filters.queue !== "all") out.queue = filters.queue;
  if (filters.priority !== "all") out.priority = filters.priority;
  if (filters.department !== "all") out.department = filters.department;
  return out;
}

export function countActiveAccessioningFilters(
  filters: AccessioningFilters,
): number {
  let n = 0;
  if (filters.search.trim() !== "") n++;
  if (filters.queue !== "all") n++;
  if (filters.priority !== "all") n++;
  if (filters.department !== "all") n++;
  return n;
}

/** Concise, sensitive-free summary of active filters. */
export function summarizeActiveAccessioningFilters(
  filters: AccessioningFilters,
  departmentName?: string,
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.queue !== "all")
    parts.push(
      `Queue: ${QUEUE_GROUP_LABELS[filters.queue as keyof typeof QUEUE_GROUP_LABELS]}`,
    );
  if (filters.priority !== "all")
    parts.push(
      `Priority: ${ORDER_PRIORITY_METADATA[filters.priority as keyof typeof ORDER_PRIORITY_METADATA].label}`,
    );
  if (filters.department !== "all")
    parts.push(`Department: ${departmentName ?? filters.department}`);
  return parts.join(" · ");
}

/* ------------------------------------------------------ local form ---- */

/** Field ids used for error association + focus (stable across the form). */
export const ACCESSIONING_FIELD_IDS = {
  destinationDepartmentId: "acc-department",
  integrity: "acc-integrity",
  handlingNote: "acc-note",
  routingAcknowledged: "acc-ack",
} as const;

/** Neutral defaults derived from the stored specimen (no clinical inference). */
export function accessioningFormDefaults(
  row: AccessioningRow,
): AccessioningFormValues {
  return {
    destinationDepartmentId: row.departmentId,
    integrity: row.integrity,
    handlingNote: "",
    routingAcknowledged: false,
  };
}

export interface AccessioningFieldError {
  readonly field: keyof AccessioningFormValues;
  readonly message: string;
}

/**
 * Validate the local form. Pure: returns an ordered list of errors (empty when
 * valid). No persistence, no clinical acceptability decision — this only checks
 * that the demonstration inputs are internally consistent.
 */
export function validateAccessioningForm(
  values: AccessioningFormValues,
  validDepartmentIds: ReadonlySet<string>,
): readonly AccessioningFieldError[] {
  const errors: AccessioningFieldError[] = [];
  if (!validDepartmentIds.has(values.destinationDepartmentId))
    errors.push({
      field: "destinationDepartmentId",
      message: "Select a destination department.",
    });
  if (!INTEGRITY_SET.has(values.integrity))
    errors.push({
      field: "integrity",
      message: "Select an integrity classification.",
    });
  if (values.handlingNote.length > HANDLING_NOTE_MAX)
    errors.push({
      field: "handlingNote",
      message: `Keep the note under ${HANDLING_NOTE_MAX} characters.`,
    });
  if (!values.routingAcknowledged)
    errors.push({
      field: "routingAcknowledged",
      message:
        "Confirm you reviewed the destination and tests for this demonstration.",
    });
  return errors;
}
