import {
  FormField,
  Select,
  Textarea,
  Checkbox,
} from "../../../../components/forms/index.js";
import {
  SPECIMEN_INTEGRITY_VALUES,
  SPECIMEN_INTEGRITY_METADATA,
} from "../../../../domain/definitions.js";
import {
  ACCESSIONING_FIELD_IDS,
  HANDLING_NOTE_MAX,
  type AccessioningDepartmentOption,
  type AccessioningFormValues,
} from "../model/index.js";

const INTEGRITY_OPTIONS = SPECIMEN_INTEGRITY_VALUES.map((value) => ({
  value,
  label: SPECIMEN_INTEGRITY_METADATA[value].label,
}));

export interface AccessioningFormProps {
  values: AccessioningFormValues;
  departments: readonly AccessioningDepartmentOption[];
  /** Returns the error message for a field, or undefined. */
  errorFor: (field: keyof AccessioningFormValues) => string | undefined;
  onChange: <K extends keyof AccessioningFormValues>(
    field: K,
    value: AccessioningFormValues[K],
  ) => void;
}

/**
 * The local, **non-persistent** accessioning form. All inputs mutate only local
 * component state; nothing here writes to the dataset, creates an accession
 * number, prints a label, or transitions a status. Fields are limited to what a
 * buyer might reasonably customize — no signatures, attestations, barcodes, or
 * clinical acceptability approvals.
 */
export function AccessioningForm({
  values,
  departments,
  errorFor,
  onChange,
}: AccessioningFormProps) {
  const F = ACCESSIONING_FIELD_IDS;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <FormField
          id={F.destinationDepartmentId}
          label="Destination department"
          required
          error={errorFor("destinationDepartmentId")}
          description="Initialized from the stored department."
        >
          {(f) => (
            <Select
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
              value={values.destinationDepartmentId}
              onChange={(e) =>
                onChange("destinationDepartmentId", e.target.value)
              }
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </Select>
          )}
        </FormField>

        <FormField
          id={F.integrity}
          label="Integrity classification"
          required
          error={errorFor("integrity")}
          description="Initialized from the stored integrity value."
        >
          {(f) => (
            <Select
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
              value={values.integrity}
              onChange={(e) => onChange("integrity", e.target.value)}
            >
              {INTEGRITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}
        </FormField>
      </div>

      <FormField
        id={F.handlingNote}
        label="Handling note (optional)"
        description="Short demonstration content — not a clinical narrative. Never saved."
        error={errorFor("handlingNote")}
      >
        {(f) => (
          <Textarea
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
            maxLength={HANDLING_NOTE_MAX}
            showCount
            currentLength={values.handlingNote.length}
            value={values.handlingNote}
            onChange={(e) => onChange("handlingNote", e.target.value)}
            placeholder="e.g. Route to bench 2 on receipt. (Demo)"
          />
        )}
      </FormField>

      <div className="flex flex-col gap-1.5">
        <Checkbox
          id={F.routingAcknowledged}
          checked={values.routingAcknowledged}
          onChange={(e) => onChange("routingAcknowledged", e.target.checked)}
          invalid={Boolean(errorFor("routingAcknowledged"))}
          aria-describedby={
            errorFor("routingAcknowledged")
              ? `${F.routingAcknowledged}-err`
              : undefined
          }
          label="I reviewed the displayed destination and ordered tests for this demonstration."
          description="This confirms a demonstration review only — it is not a medical authorization or a production verification."
        />
        {errorFor("routingAcknowledged") ? (
          <p
            id={`${F.routingAcknowledged}-err`}
            className="text-xs font-medium text-danger"
          >
            {errorFor("routingAcknowledged")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
