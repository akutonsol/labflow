/**
 * The local, **non-persistent** result draft — plain data + explicit initializers.
 *
 * The draft lives only in React component state. Cloning from a stored result is
 * **explicit** (`draftFromExistingResult`), never a reference to the stored
 * object, so editing the draft can never mutate the dataset. Changing the value
 * kind clears the incompatible value predictably (`draftWithValueKind`).
 * Interpretation is always chosen by the user — never derived here.
 */
import type { ResultInterpretation, WorkbenchExistingResult } from "./types.js";

export type ValueKindChoice = "" | "numeric" | "textual" | "qualitative";
export type InterpretationChoice = "" | ResultInterpretation;

/** Local draft values. Everything is a string/boolean — no ids, status, or dates. */
export interface ResultDraft {
  readonly valueKind: ValueKindChoice;
  /** Raw text; parsed per kind at validation time (numeric is never coerced). */
  readonly value: string;
  readonly unit: string;
  readonly interpretation: InterpretationChoice;
  readonly note: string;
  readonly confirmed: boolean;
}

/** Stable ids for label association + focus management. */
export const RESULT_DRAFT_FIELD_IDS = {
  valueKind: "rw-value-kind",
  value: "rw-value",
  unit: "rw-unit",
  interpretation: "rw-interpretation",
  note: "rw-note",
  confirmed: "rw-confirm",
} as const;

export type ResultDraftField = keyof typeof RESULT_DRAFT_FIELD_IDS;

/** Bounds (mirror the domain primitives where applicable). */
export const TEXTUAL_VALUE_MAX = 2000;
export const QUALITATIVE_VALUE_MAX = 80;
export const UNIT_MAX = 24;
export const NOTE_MAX = 280;

/** An empty draft. Unit may seed from stored test metadata; nothing else does. */
export function emptyResultDraft(defaultUnit: string | null): ResultDraft {
  return {
    valueKind: "",
    value: "",
    unit: defaultUnit ?? "",
    interpretation: "",
    note: "",
    confirmed: false,
  };
}

/**
 * Explicitly clone a draft from a stored fictional result. The stored value is
 * copied into a plain string; the stored object is never referenced or mutated.
 * Interpretation is copied (it was stored, not derived). The note starts empty
 * and the confirmation is unchecked.
 */
export function draftFromExistingResult(
  existing: WorkbenchExistingResult,
): ResultDraft {
  return {
    valueKind: existing.valueKind,
    value: String(existing.value.value),
    unit: existing.valueUnit ?? "",
    interpretation: existing.interpretation,
    note: "",
    confirmed: false,
  };
}

/** Change the value kind, clearing the now-incompatible value field. */
export function draftWithValueKind(
  draft: ResultDraft,
  valueKind: ValueKindChoice,
): ResultDraft {
  if (draft.valueKind === valueKind) return draft;
  return { ...draft, valueKind, value: "" };
}
