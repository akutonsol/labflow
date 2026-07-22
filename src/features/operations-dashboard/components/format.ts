/**
 * Pure presentation formatters for the dashboard. These format already-computed
 * model values for display — they perform **no** aggregation, no clinical
 * derivation, and read no clock. Deterministic given their inputs.
 */
import type { PriorityQueueRow } from "../model/types.js";

const INTEGER = new Intl.NumberFormat("en-US");

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * Format a `YYYY-MM-DD` date as "Jul 8" — pure string math, no `Date`, no clock,
 * no timezone shift. Returns the input unchanged if it is not a plain ISO date.
 */
export function shortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const month = MONTHS[Number(m[2]) - 1] ?? m[2];
  return `${month} ${Number(m[3])}`;
}

export function formatCount(n: number): string {
  return INTEGER.format(n);
}

/** Percentage or "N/A" for a null (zero-denominator) value. */
export function formatPercent(value: number | null): string {
  return value === null ? "N/A" : `${value}%`;
}

/** Signed percentage for a delta, e.g. "+45.5%" / "−12%". */
export function formatSignedPercent(value: number | null): string {
  if (value === null) return "—";
  if (value > 0) return `+${value}%`;
  if (value < 0) return `−${Math.abs(value)}%`;
  return "0%";
}

/** Whole-minute duration → "2h 40m" / "45m" / "1h". Negative is clamped to 0. */
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return `${rem}m`;
  if (rem === 0) return `${h}h`;
  return `${h}h ${rem}m`;
}

/** A due label for a work item, using the model's overdue/until-due fields. */
export function dueLabel(row: PriorityQueueRow): string {
  if (row.isOverdue) return `${formatDuration(row.minutesOverdue)} overdue`;
  if (row.minutesUntilDue !== null)
    return `in ${formatDuration(row.minutesUntilDue)}`;
  return "—";
}
