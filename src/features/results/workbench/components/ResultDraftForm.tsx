import {
  FormField,
  TextInput,
  Textarea,
  Select,
  Checkbox,
} from "../../../../components/forms/index.js";
import {
  RESULT_INTERPRETATION_VALUES,
  RESULT_INTERPRETATION_METADATA,
} from "../../../../domain/definitions.js";
import { cn } from "../../../../lib/cn.js";
import {
  RESULT_DRAFT_FIELD_IDS,
  NOTE_MAX,
  QUALITATIVE_VALUE_MAX,
  TEXTUAL_VALUE_MAX,
  UNIT_MAX,
  type ResultDraft,
  type ResultDraftField,
  type ValueKindChoice,
} from "../model/index.js";

const KIND_OPTIONS: { value: Exclude<ValueKindChoice, "">; label: string }[] = [
  { value: "numeric", label: "Numeric" },
  { value: "textual", label: "Textual" },
  { value: "qualitative", label: "Qualitative" },
];

const INTERPRETATION_OPTIONS = RESULT_INTERPRETATION_VALUES.map((value) => ({
  value,
  label: RESULT_INTERPRETATION_METADATA[value].label,
}));

export interface ResultDraftFormProps {
  draft: ResultDraft;
  errorFor: (field: ResultDraftField) => string | undefined;
  onChange: <K extends keyof ResultDraft>(
    field: K,
    value: ResultDraft[K],
  ) => void;
  onValueKind: (kind: ValueKindChoice) => void;
}

/**
 * The local, **non-persistent** result draft form. Every input mutates only local
 * component state — nothing here creates, edits, verifies, releases, or persists a
 * result, and no interpretation is derived. Numeric value is a text input (blank
 * is never coerced to zero); the value kind is a keyboard-accessible radio group
 * that resets the incompatible value on change; interpretation is always chosen
 * explicitly from the canonical vocabulary.
 */
export function ResultDraftForm({
  draft,
  errorFor,
  onChange,
  onValueKind,
}: ResultDraftFormProps) {
  const F = RESULT_DRAFT_FIELD_IDS;
  const kindError = errorFor("valueKind");
  const valueError = errorFor("value");

  return (
    <div className="flex flex-col gap-5">
      {/* Value kind — an accessible radio group. */}
      <div className="flex flex-col gap-1.5">
        <span
          id={`${F.valueKind}-label`}
          className="text-sm font-medium text-fg"
        >
          Value kind <span className="text-danger">*</span>
        </span>
        <div
          role="radiogroup"
          aria-labelledby={`${F.valueKind}-label`}
          aria-describedby={kindError ? `${F.valueKind}-err` : undefined}
          className="inline-flex w-fit flex-wrap gap-1 rounded-pill border border-border bg-surface p-1"
        >
          {KIND_OPTIONS.map((o) => {
            const active = draft.valueKind === o.value;
            return (
              <button
                key={o.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onValueKind(o.value)}
                className={cn(
                  "rounded-pill px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-brand text-fg-on-brand"
                    : "text-fg-muted hover:bg-hover",
                )}
              >
                {o.label}
              </button>
            );
          })}
        </div>
        {kindError ? (
          <p
            id={`${F.valueKind}-err`}
            className="text-xs font-medium text-danger"
          >
            {kindError}
          </p>
        ) : null}
      </div>

      {/* Value — the control depends on the chosen kind. */}
      {draft.valueKind === "" ? (
        <p className="text-sm text-fg-subtle">
          Choose a value kind above to enter a value.
        </p>
      ) : draft.valueKind === "numeric" ? (
        <FormField
          id={F.value}
          label="Numeric value"
          required
          error={valueError}
          description="A finite number. Blank is not treated as zero."
        >
          {(f) => (
            <TextInput
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
              inputMode="decimal"
              value={draft.value}
              onChange={(e) => onChange("value", e.target.value)}
              placeholder="e.g. 5.4"
              className="max-w-48"
            />
          )}
        </FormField>
      ) : draft.valueKind === "textual" ? (
        <FormField
          id={F.value}
          label="Textual value"
          required
          error={valueError}
          description="Plain text only — never saved."
        >
          {(f) => (
            <Textarea
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
              maxLength={TEXTUAL_VALUE_MAX}
              showCount
              currentLength={draft.value.length}
              value={draft.value}
              onChange={(e) => onChange("value", e.target.value)}
              placeholder="e.g. No malignancy identified. (Demo)"
            />
          )}
        </FormField>
      ) : (
        <FormField
          id={F.value}
          label="Qualitative value"
          required
          error={valueError}
          description="A short plain-text label (e.g. Positive, Negative, No growth)."
        >
          {(f) => (
            <TextInput
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
              maxLength={QUALITATIVE_VALUE_MAX}
              value={draft.value}
              onChange={(e) => onChange("value", e.target.value)}
              placeholder="e.g. Negative"
              className="max-w-72"
            />
          )}
        </FormField>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FormField
          id={F.unit}
          label="Unit (optional)"
          error={errorFor("unit")}
          description="Initialized from stored test metadata; editable for the demo."
        >
          {(f) => (
            <TextInput
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
              maxLength={UNIT_MAX}
              value={draft.unit}
              onChange={(e) => onChange("unit", e.target.value)}
              placeholder="e.g. mmol/L"
            />
          )}
        </FormField>

        <FormField
          id={F.interpretation}
          label="Interpretation"
          required
          error={errorFor("interpretation")}
          description="Select explicitly — never derived from the value or a range."
        >
          {(f) => (
            <Select
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
              value={draft.interpretation}
              onChange={(e) =>
                onChange(
                  "interpretation",
                  e.target.value as ResultDraft["interpretation"],
                )
              }
            >
              <option value="">Select an interpretation…</option>
              {INTERPRETATION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      </div>

      <FormField
        id={F.note}
        label="Demonstration note (optional)"
        error={errorFor("note")}
        description="Short demonstration content — not a clinical narrative. Never saved."
      >
        {(f) => (
          <Textarea
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
            maxLength={NOTE_MAX}
            showCount
            currentLength={draft.note.length}
            value={draft.note}
            onChange={(e) => onChange("note", e.target.value)}
            placeholder="e.g. Repeat on next draw for the demo."
          />
        )}
      </FormField>

      <div className="flex flex-col gap-1.5">
        <Checkbox
          id={F.confirmed}
          checked={draft.confirmed}
          onChange={(e) => onChange("confirmed", e.target.checked)}
          invalid={Boolean(errorFor("confirmed"))}
          aria-describedby={
            errorFor("confirmed") ? `${F.confirmed}-err` : undefined
          }
          label="I understand this draft is a frontend demonstration and will not create, verify, release, or modify a result."
          description="This is a product-scope acknowledgment, not a clinical authorization."
        />
        {errorFor("confirmed") ? (
          <p
            id={`${F.confirmed}-err`}
            className="text-xs font-medium text-danger"
          >
            {errorFor("confirmed")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
