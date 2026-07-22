/**
 * Pure selectors and numeric rules for the operations dashboard.
 *
 * Every function here is deterministic and side-effect free: no wall clock, no
 * randomness, no mutation of inputs. Time comparisons use **epoch-minute**
 * conversion (never lexical string comparison of full timestamps), and every
 * ratio guards its denominator so the model can never emit NaN or Infinity.
 */
import { toEpochMinutes, datePart } from "../../../demo/clock.js";
import {
  WORK_ITEM_STATUS_VALUES,
  type WorkItemStatus,
  type SemanticTone,
} from "../../../domain/definitions.js";

/* ---------------------------------------------------------- numeric rules -- */

/**
 * Round to `dp` decimal places, half rounding up, and normalise `-0` to `0`.
 * Returns `null` unchanged so callers can thread "not available" through.
 */
export function roundTo(value: number, dp = 1): number {
  const factor = 10 ** dp;
  const rounded = Math.round(value * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

/**
 * Percentage of `part` in `total`, rounded to `dp` places. Returns `null` when
 * `total` is 0 (never divides by zero, never yields NaN/Infinity).
 */
export function percentageOf(
  part: number,
  total: number,
  dp = 1,
): number | null {
  if (total <= 0) return null;
  return roundTo((part / total) * 100, dp);
}

/** Mean of a list of whole numbers, rounded; `null` for an empty list. */
export function averageOf(values: readonly number[], dp = 0): number | null {
  if (values.length === 0) return null;
  let sum = 0;
  for (const v of values) sum += v;
  return roundTo(sum / values.length, dp);
}

/* --------------------------------------------------------------- time ------ */

/** Whole minutes from `fromIso` to `toIso` (may be negative). Epoch-based. */
export function minutesBetween(fromIso: string, toIso: string): number {
  return toEpochMinutes(toIso) - toEpochMinutes(fromIso);
}

/** True when the ISO date/date-time falls on the given `YYYY-MM-DD`. */
export function isOnDate(iso: string | undefined, date: string): boolean {
  return iso !== undefined && datePart(iso) === date;
}

/**
 * Overdue/remaining split against `now`, using explicit buyer-readable fields.
 * `isOverdue` + positive `minutesOverdue`, OR positive `minutesUntilDue`; a
 * missing target yields neither (not overdue, `minutesUntilDue` null).
 */
export interface DueState {
  readonly isOverdue: boolean;
  readonly minutesOverdue: number;
  readonly minutesUntilDue: number | null;
}

export function dueStateOf(
  targetIso: string | undefined,
  nowIso: string,
): DueState {
  if (!targetIso) {
    return { isOverdue: false, minutesOverdue: 0, minutesUntilDue: null };
  }
  const delta = minutesBetween(nowIso, targetIso); // target − now
  if (delta < 0) {
    return { isOverdue: true, minutesOverdue: -delta, minutesUntilDue: null };
  }
  return { isOverdue: false, minutesOverdue: 0, minutesUntilDue: delta };
}

/* -------------------------------------------------------- date windows ----- */

/** Days since 1970-01-01 for a civil date (pure; Hinnant's algorithm). */
function daysFromCivil(year: number, month: number, day: number): number {
  const y = year - (month <= 2 ? 1 : 0);
  const era = Math.floor((y >= 0 ? y : y - 399) / 400);
  const yoe = y - era * 400;
  const doy =
    Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Civil date for a day-count (inverse of `daysFromCivil`; pure). */
function civilFromDays(z: number): {
  year: number;
  month: number;
  day: number;
} {
  const zz = z + 719468;
  const era = Math.floor((zz >= 0 ? zz : zz - 146096) / 146097);
  const doe = zz - era * 146097;
  const yoe = Math.floor(
    (doe -
      Math.floor(doe / 1460) +
      Math.floor(doe / 36524) -
      Math.floor(doe / 146096)) /
      365,
  );
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp < 10 ? mp + 3 : mp - 9;
  return { year: month <= 2 ? y + 1 : y, month, day };
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function formatCivil(z: number): string {
  const { year, month, day } = civilFromDays(z);
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/**
 * Inclusive chronological list of `days` `YYYY-MM-DD` dates ending on `endDate`
 * (so the first entry is `endDate − (days − 1)`). Pure integer date math — no
 * `Date`, no wall clock.
 */
export function trailingDateWindow(
  endDate: string,
  days: number,
): readonly string[] {
  const [y, m, d] = endDate.split("-").map(Number);
  const endDay = daysFromCivil(y!, m!, d!);
  const out: string[] = [];
  for (let i = days - 1; i >= 0; i--) out.push(formatCivil(endDay - i));
  return out;
}

/** The `YYYY-MM-DD` `days` before `endDate` (start of a trailing window). */
export function windowStartDate(endDate: string, days: number): string {
  const window = trailingDateWindow(endDate, days);
  return window[0]!;
}

/* --------------------------------------------------------- status sets ----- */

/** Work-item statuses that count as "active"/open workload. */
export const ACTIVE_WORK_ITEM_STATUSES: readonly WorkItemStatus[] = [
  "queued",
  "assigned",
  "in-progress",
  "awaiting-review",
  "blocked",
];

const ACTIVE_SET = new Set<WorkItemStatus>(ACTIVE_WORK_ITEM_STATUSES);

export function isActiveWorkItem(status: WorkItemStatus): boolean {
  return ACTIVE_SET.has(status);
}

/**
 * Operational urgency ordering for the priority queue tie-breaks. Lower index =
 * attended first. Blocked leads (a hard stop), then awaiting-review, then work
 * in flight, then not-yet-started states.
 */
export const WORK_ITEM_URGENCY_ORDER: readonly WorkItemStatus[] = [
  "blocked",
  "awaiting-review",
  "in-progress",
  "assigned",
  "queued",
  "completed",
];

export function workItemUrgencyRank(status: WorkItemStatus): number {
  const i = WORK_ITEM_URGENCY_ORDER.indexOf(status);
  return i === -1 ? WORK_ITEM_URGENCY_ORDER.length : i;
}

/** STAT → urgent → routine ordering (lower = more urgent). */
export function priorityRank(priority: string): number {
  if (priority === "stat") return 0;
  if (priority === "urgent") return 1;
  return 2;
}

/* --------------------------------------------------------- tone → rank ----- */

/** Severity of a semantic tone (higher = more severe). Drives exception sort. */
const TONE_SEVERITY: Readonly<Record<SemanticTone, number>> = {
  critical: 4,
  danger: 3,
  warning: 2,
  info: 1,
  brand: 1,
  success: 0,
  neutral: 0,
};

export function toneSeverity(tone: SemanticTone): number {
  return TONE_SEVERITY[tone];
}

const SEVERITY_LABELS: Readonly<Record<number, string>> = {
  4: "Critical",
  3: "High",
  2: "Elevated",
  1: "Informational",
  0: "Normal",
};

export function severityLabel(severity: number): string {
  return SEVERITY_LABELS[severity] ?? "Informational";
}

/* --------------------------------------------------------- collections ----- */

/** Build a stable `id → item` map from a collection. */
export function indexById<T extends { readonly id: string }>(
  items: readonly T[],
): ReadonlyMap<string, T> {
  const map = new Map<string, T>();
  for (const item of items) map.set(item.id, item);
  return map;
}

/** Count occurrences of a derived key across a collection. */
export function countBy<T>(
  items: readonly T[],
  key: (item: T) => string,
): ReadonlyMap<string, number> {
  const map = new Map<string, number>();
  for (const item of items) {
    const k = key(item);
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return map;
}

export { WORK_ITEM_STATUS_VALUES };
