/**
 * Pure, deterministic timestamp helpers for fixtures.
 *
 * Every fixture timestamp is derived from the fixed demo anchors (2026-07-21,
 * Central Daylight Time `-05:00`) using integer arithmetic only — no `Date`, no
 * `Date.now()`, no randomness. Output is always in the `-05:00` local offset so
 * ordering across fixtures is consistent and comparable.
 */

const OFFSET = "-05:00";

function daysFromCivil(year: number, month: number, day: number): number {
  const y = year - (month <= 2 ? 1 : 0);
  const era = Math.floor((y >= 0 ? y : y - 399) / 400);
  const yoe = y - era * 400;
  const doy =
    Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function civilFromDays(z: number): [number, number, number] {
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
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return [m <= 2 ? y + 1 : y, m, d];
}

const two = (n: number) => String(n).padStart(2, "0");
const four = (n: number) => String(n).padStart(4, "0");

/** Local wall-clock minutes for the demo "now" (2026-07-21 09:30). */
const NOW_LOCAL_MIN = daysFromCivil(2026, 7, 21) * 1440 + 9 * 60 + 30;

function isoFromLocalMinutes(totalLocalMin: number): string {
  const days = Math.floor(totalLocalMin / 1440);
  const minOfDay = totalLocalMin - days * 1440;
  const [y, m, d] = civilFromDays(days);
  return `${four(y)}-${two(m)}-${two(d)}T${two(Math.floor(minOfDay / 60))}:${two(minOfDay % 60)}:00${OFFSET}`;
}

/** ISO date-time at `deltaMinutes` from the demo "now" (negative = past). */
export function isoFromNow(deltaMinutes: number): string {
  return isoFromLocalMinutes(NOW_LOCAL_MIN + deltaMinutes);
}

/** Whole minutes before "now". */
export function minutesAgo(minutes: number): string {
  return isoFromNow(-minutes);
}

/** ISO date-time `daysAgo` days before the demo day at `hour:minute` local. */
export function at(daysAgo: number, hour: number, minute: number): string {
  const dayStart = (daysFromCivil(2026, 7, 21) - daysAgo) * 1440;
  return isoFromLocalMinutes(dayStart + hour * 60 + minute);
}

/** ISO date-time `daysAhead` days after the demo day at `hour:minute` local. */
export function ahead(daysAhead: number, hour: number, minute: number): string {
  return at(-daysAhead, hour, minute);
}
