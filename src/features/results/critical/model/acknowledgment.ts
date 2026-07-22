/**
 * The local, **non-persistent** acknowledgment demonstration draft + a pure
 * validator. This lives only in React component state. It deliberately collects
 * **nothing** that would imply a real critical-value communication — no recipient,
 * phone/email, method, read-back, provider response, patient notification,
 * escalation reason, clinical action, or actor signature. Only an optional bounded
 * demonstration note + a required presentation-scope acknowledgment.
 */
export interface AcknowledgmentDraft {
  readonly note: string;
  readonly confirmed: boolean;
}

/** Stable ids for label association + focus management. */
export const ACK_FIELD_IDS = {
  note: "crit-ack-note",
  confirmed: "crit-ack-confirm",
} as const;

export type AcknowledgmentField = keyof typeof ACK_FIELD_IDS;

export const ACK_NOTE_MAX = 280;

export function emptyAcknowledgmentDraft(): AcknowledgmentDraft {
  return { note: "", confirmed: false };
}

export interface AcknowledgmentError {
  readonly field: AcknowledgmentField;
  readonly message: string;
}

export function validateAcknowledgmentDraft(
  draft: AcknowledgmentDraft,
): readonly AcknowledgmentError[] {
  const errors: AcknowledgmentError[] = [];
  if (draft.note.length > ACK_NOTE_MAX)
    errors.push({
      field: "note",
      message: `Keep the note under ${ACK_NOTE_MAX} characters.`,
    });
  if (!draft.confirmed)
    errors.push({
      field: "confirmed",
      message:
        "Confirm you understand this demonstration records and sends nothing.",
    });
  return errors;
}
