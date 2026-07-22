import {
  FormField,
  Textarea,
  Checkbox,
} from "../../../../components/forms/index.js";
import {
  ACK_FIELD_IDS,
  ACK_NOTE_MAX,
  type AcknowledgmentDraft,
  type AcknowledgmentField,
} from "../model/index.js";

export interface CriticalAcknowledgmentFormProps {
  draft: AcknowledgmentDraft;
  errorFor: (field: AcknowledgmentField) => string | undefined;
  onChange: <K extends keyof AcknowledgmentDraft>(
    field: K,
    value: AcknowledgmentDraft[K],
  ) => void;
}

/**
 * The local, **non-persistent** acknowledgment demonstration form. It deliberately
 * collects nothing that would imply a real critical-value communication — no
 * recipient, contact method, read-back, response, escalation reason, or signature.
 * Only an optional bounded note + a required presentation-scope confirmation. Every
 * input mutates local component state; nothing here acknowledges, notifies, records,
 * or persists.
 */
export function CriticalAcknowledgmentForm({
  draft,
  errorFor,
  onChange,
}: CriticalAcknowledgmentFormProps) {
  const F = ACK_FIELD_IDS;
  return (
    <div className="flex flex-col gap-5">
      <FormField
        id={F.note}
        label="Demonstration note (optional)"
        error={errorFor("note")}
        description="Short demonstration content — not a clinical narrative or communication log. Never saved."
      >
        {(f) => (
          <Textarea
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
            maxLength={ACK_NOTE_MAX}
            showCount
            currentLength={draft.note.length}
            value={draft.note}
            onChange={(e) => onChange("note", e.target.value)}
            placeholder="e.g. Reviewed the stored record for the demo."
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
          label="I understand this demonstration will not acknowledge the result, notify anyone, change workflow status, or create an audit record."
          description="This is a product-scope acknowledgment, not a clinical acknowledgment or communication."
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
