/**
 * Canonical, deterministic demonstration clock.
 *
 * Every relative time in LabFlow (fixtures, "today", turnaround windows) is
 * computed against these fixed anchors — **never** the real wall clock. This
 * module calls neither `Date.now()` nor `new Date()`; date math is pure integer
 * arithmetic. It performs no formatting and no I/O.
 *
 * `DEMO_NOW` represents a plausible mid-morning operating moment at Northstar
 * Central Laboratory (Central Time, `-05:00`) on the demo date.
 */

/** The fixed "today" for the whole template. */
export const DEMO_TODAY = "2026-07-21" as const;

/** The fixed "now" — 09:30 local (Central Time) on the demo date. */
export const DEMO_NOW = "2026-07-21T09:30:00-05:00" as const;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_RE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d{3})?(Z|[+-]\d{2}:\d{2})?$/;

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

function offsetMinutes(offset: string | undefined): number {
  if (!offset || offset === "Z") return 0;
  const sign = offset[0] === "-" ? -1 : 1;
  const hours = Number(offset.slice(1, 3));
  const minutes = Number(offset.slice(4, 6));
  return sign * (hours * 60 + minutes);
}

/** Convert an ISO date-time to whole minutes since the UNIX epoch (UTC). Pure. */
export function toEpochMinutes(isoDateTime: string): number {
  const m = DATE_TIME_RE.exec(isoDateTime);
  if (!m) throw new Error(`clock: not an ISO date-time: "${isoDateTime}"`);
  const days = daysFromCivil(Number(m[1]), Number(m[2]), Number(m[3]));
  const local = days * 1440 + Number(m[4]) * 60 + Number(m[5]);
  return local - offsetMinutes(m[7]);
}

/** The `YYYY-MM-DD` date portion of an ISO date or date-time. */
export function datePart(iso: string): string {
  return iso.slice(0, 10);
}

/** True when the given ISO date/date-time falls on `DEMO_TODAY`. */
export function isToday(iso: string): boolean {
  return datePart(iso) === DEMO_TODAY;
}

/** Compare two ISO dates/date-times by date portion: -1 | 0 | 1. */
export function compareIsoDate(a: string, b: string): -1 | 0 | 1 {
  const da = datePart(a);
  const db = datePart(b);
  if (da < db) return -1;
  if (da > db) return 1;
  return 0;
}

/** Whole minutes elapsed from `fromIso` to `toIso` (may be negative). Pure. */
export function elapsedMinutes(fromIso: string, toIso: string): number {
  return toEpochMinutes(toIso) - toEpochMinutes(fromIso);
}

/** Minutes from a timestamp to the fixed demo "now". */
export function minutesSinceDemoNow(fromIso: string): number {
  return elapsedMinutes(fromIso, DEMO_NOW);
}

/** Validate that a plain `YYYY-MM-DD` string is well-formed (used by helpers). */
export function isIsoDate(value: string): boolean {
  return DATE_RE.test(value);
}
