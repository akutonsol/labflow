/**
 * Runtime-validated primitive contracts shared across the domain.
 *
 * Dates are validated by **format and basic calendar validity only** (pure
 * arithmetic — no `Date`, no date library). They are sufficient for coherent
 * demonstration data; they intentionally do not enforce every external
 * laboratory or RFC standard. No browser, network, or current-time access.
 */
import { z } from "zod";

/* ------------------------------------------------------------------ dates -- */

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATE_TIME_RE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(?:\.(\d{3}))?(Z|[+-]\d{2}:\d{2})?$/;

function isLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  const table = [
    31,
    isLeap(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return table[month - 1] ?? 0;
}

/** Pure calendar-validity check for a `YYYY-MM-DD` triple. */
function isValidYmd(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2999) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > daysInMonth(year, month)) return false;
  return true;
}

/** `YYYY-MM-DD`, e.g. `2026-07-21`. Format + calendar validity, nothing more. */
export const IsoDateSchema = z.string().refine((value) => {
  const m = ISO_DATE_RE.exec(value);
  if (!m) return false;
  return isValidYmd(Number(m[1]), Number(m[2]), Number(m[3]));
}, "Expected an ISO date (YYYY-MM-DD)");

/**
 * ISO date-time, e.g. `2026-07-21T09:30:00-05:00`. Validates the date part plus
 * basic time ranges (hour 0–23, minute/second 0–59). Not full RFC 3339.
 */
export const IsoDateTimeSchema = z.string().refine((value) => {
  const m = ISO_DATE_TIME_RE.exec(value);
  if (!m) return false;
  if (!isValidYmd(Number(m[1]), Number(m[2]), Number(m[3]))) return false;
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = m[6] === undefined ? 0 : Number(m[6]);
  return hour <= 23 && minute <= 59 && second <= 59;
}, "Expected an ISO date-time (YYYY-MM-DDThh:mm[:ss][Z|±hh:mm])");

export type IsoDate = z.infer<typeof IsoDateSchema>;
export type IsoDateTime = z.infer<typeof IsoDateTimeSchema>;

/* ------------------------------------------------------------------ text --- */

/** A required, trimmed, non-empty display name. */
export const DisplayNameSchema = z.string().trim().min(1).max(200);
export type DisplayName = z.infer<typeof DisplayNameSchema>;

/** Optional short free text (descriptions, notes). No medical narrative. */
export const DescriptionSchema = z.string().trim().max(1000);
export type Description = z.infer<typeof DescriptionSchema>;

/** Short human-facing code, e.g. facility `NCL`, department `HEM`, test `HGB`. */
export const CodeSchema = z
  .string()
  .regex(
    /^[A-Z0-9][A-Z0-9-]{0,15}$/,
    "Expected an uppercase code (A–Z, 0–9, -)",
  );
export const FacilityCodeSchema = CodeSchema;
export const DepartmentCodeSchema = CodeSchema;
export const TestCodeSchema = CodeSchema;
export type Code = z.infer<typeof CodeSchema>;

/** Accession number assigned at accessioning (fictional demo prefix). */
export const AccessionNumberSchema = z
  .string()
  .regex(/^ACC-DEMO-[A-Za-z0-9-]+$/, 'Expected an accession like "ACC-DEMO-…"');
export type AccessionNumber = z.infer<typeof AccessionNumberSchema>;

/** Measurement unit token, e.g. `g/dL`, `mmol/L`, `10^9/L`. Free but bounded. */
export const UnitSchema = z.string().trim().min(1).max(24);
export type Unit = z.infer<typeof UnitSchema>;

/* -------------------------------------------------------------- result value */

/** A finite numeric result value. */
export const NumericValueSchema = z.number().finite();
/** A textual (free-form) result value. */
export const TextualValueSchema = z.string().trim().min(1).max(2000);
/** A reference-range numeric boundary. */
export const RangeBoundarySchema = z.number().finite();

/* ------------------------------------------------------------- misc scalars */

export const ActiveFlagSchema = z.boolean();

/** Non-negative quantity for inventory/stock counts. */
export const QuantitySchema = z.number().nonnegative();

/** Turnaround / duration expressed in whole minutes. */
export const MinutesSchema = z.number().int().nonnegative();

/** IANA-style timezone token (format only, e.g. `America/Chicago`). */
export const TimezoneSchema = z.string().trim().min(1).max(64);

/**
 * Presentation-only postal address fields. No geocoding, no validation beyond
 * length; purely for display in demonstration screens.
 */
export const AddressSchema = z.object({
  line1: DisplayNameSchema,
  line2: z.string().trim().max(200).optional(),
  city: DisplayNameSchema,
  region: z.string().trim().max(120),
  postalCode: z.string().trim().max(24),
  country: DisplayNameSchema,
});
export type Address = z.infer<typeof AddressSchema>;
