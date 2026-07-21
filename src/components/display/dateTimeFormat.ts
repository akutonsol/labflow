/**
 * Pure, deterministic date/time formatting via `Intl.DateTimeFormat`.
 *
 * No date library. No `Date.now()` and no unparameterized `new Date()` — the only
 * `Date` construction takes an explicit ISO string. Timezone and locale are
 * always explicit (default `America/Chicago`, `en-US`) so output never depends on
 * the viewer's machine settings. Invalid input returns `null` (fail-safe).
 */
export const DEFAULT_TIME_ZONE = "America/Chicago";
const LOCALE = "en-US";

export type DateTimeMode = "date" | "time" | "datetime";

function toDate(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

function fmt(
  date: Date,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone, ...options }).format(date);
}

const DATE_OPTS: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "short",
  day: "numeric",
};
const TIME_OPTS: Intl.DateTimeFormatOptions = {
  hour: "numeric",
  minute: "2-digit",
};

export function formatDate(
  iso: string,
  timeZone = DEFAULT_TIME_ZONE,
): string | null {
  const date = toDate(iso);
  return date ? fmt(date, timeZone, DATE_OPTS) : null;
}

export function formatTime(
  iso: string,
  timeZone = DEFAULT_TIME_ZONE,
): string | null {
  const date = toDate(iso);
  return date ? fmt(date, timeZone, TIME_OPTS) : null;
}

export function formatDateTime(
  iso: string,
  timeZone = DEFAULT_TIME_ZONE,
): string | null {
  const date = toDate(iso);
  if (!date) return null;
  return `${fmt(date, timeZone, DATE_OPTS)}, ${fmt(date, timeZone, TIME_OPTS)}`;
}

export function formatByMode(
  iso: string,
  mode: DateTimeMode,
  timeZone = DEFAULT_TIME_ZONE,
): string | null {
  switch (mode) {
    case "date":
      return formatDate(iso, timeZone);
    case "time":
      return formatTime(iso, timeZone);
    case "datetime":
      return formatDateTime(iso, timeZone);
  }
}
