/**
 * Safe reference-range display for the report preview — the same withholding rule
 * used by the Registry, Workbench, and Critical workspace. A range is shown ONLY
 * when it is stored AND demographically neutral (`applicabilitySex: "any"` with no
 * age bounds); a sex- or age-specific range would require unstored patient
 * demographics to select safely, so it is withheld. The range is never invented,
 * never selected by demographic assumption, and never used to derive an
 * interpretation or an in/out-of-range judgement.
 */
import type { ReferenceRange } from "../../../../domain/index.js";

/** Returns the stored range's display text, or `null` when it must be withheld. */
export function safeReferenceRangeDisplay(
  range: ReferenceRange | null | undefined,
): string | null {
  if (!range) return null;
  if (range.applicabilitySex !== "any") return null;
  if (range.ageMinYears !== undefined || range.ageMaxYears !== undefined)
    return null;
  return range.displayText;
}
