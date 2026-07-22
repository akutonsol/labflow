/**
 * Pure, deterministic validation for the local result draft — no React, no Zod,
 * no clinical logic. Returns an ordered array of `{field, message}` (empty =
 * valid). A blank numeric value is an error, never coerced to zero; NaN/Infinity
 * are rejected; textual/qualitative values must be non-blank after trimming and
 * within bounds. Interpretation and the confirmation are required. Nothing here
 * derives an interpretation or a reference range.
 */
import {
  NOTE_MAX,
  QUALITATIVE_VALUE_MAX,
  TEXTUAL_VALUE_MAX,
  UNIT_MAX,
  type ResultDraft,
  type ResultDraftField,
} from "./draft.js";

export interface ResultDraftError {
  readonly field: ResultDraftField;
  readonly message: string;
}

/** Parse a numeric draft string to a finite number, or null (blank/NaN/±Infinity). */
export function parseNumericDraftValue(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null; // blank is never zero
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null; // rejects NaN, Infinity, -Infinity
}

export function validateResultDraft(
  draft: ResultDraft,
): readonly ResultDraftError[] {
  const errors: ResultDraftError[] = [];

  // 1. Value kind is required (and gates value validation).
  if (draft.valueKind === "") {
    errors.push({
      field: "valueKind",
      message: "Select a value kind (numeric, textual, or qualitative).",
    });
  } else if (draft.valueKind === "numeric") {
    const trimmed = draft.value.trim();
    if (trimmed === "")
      errors.push({ field: "value", message: "Enter a numeric value." });
    else if (parseNumericDraftValue(draft.value) === null)
      errors.push({
        field: "value",
        message: "Enter a finite number (not text, blank, or infinity).",
      });
  } else if (draft.valueKind === "textual") {
    if (draft.value.trim() === "")
      errors.push({ field: "value", message: "Enter a textual value." });
    else if (draft.value.length > TEXTUAL_VALUE_MAX)
      errors.push({
        field: "value",
        message: `Keep the value under ${TEXTUAL_VALUE_MAX} characters.`,
      });
  } else if (draft.valueKind === "qualitative") {
    if (draft.value.trim() === "")
      errors.push({ field: "value", message: "Enter a qualitative value." });
    else if (draft.value.length > QUALITATIVE_VALUE_MAX)
      errors.push({
        field: "value",
        message: `Keep the value under ${QUALITATIVE_VALUE_MAX} characters.`,
      });
  }

  // 2. Unit is optional but bounded.
  if (draft.unit.length > UNIT_MAX)
    errors.push({
      field: "unit",
      message: `Keep the unit under ${UNIT_MAX} characters.`,
    });

  // 3. Interpretation must be explicitly selected — never derived.
  if (draft.interpretation === "")
    errors.push({
      field: "interpretation",
      message: "Select an interpretation.",
    });

  // 4. Note is optional but bounded.
  if (draft.note.length > NOTE_MAX)
    errors.push({
      field: "note",
      message: `Keep the note under ${NOTE_MAX} characters.`,
    });

  // 5. Confirmation is required.
  if (!draft.confirmed)
    errors.push({
      field: "confirmed",
      message: "Confirm you understand this is a frontend demonstration.",
    });

  return errors;
}
