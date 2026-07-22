import { useFormContext, useWatch } from "react-hook-form";
import {
  FormField,
  TextInput,
  Select,
  Textarea,
} from "../../../../components/forms/index.js";
import {
  CLINICAL_NOTE_MAX,
  COLLECTION_INSTRUCTIONS_MAX,
  type CreateOrderFormValues,
  type CreateOrderOptions,
} from "../model/types.js";

export interface CollectionDetailsStepProps {
  options: CreateOrderOptions;
}

/**
 * Step 3 — collection date/time (native inputs, defaulted from the frozen demo
 * clock), destination facility, and two optional bounded free-text fields with
 * character counters. No barcode/accession fields, no scheduling availability,
 * no medical-history prompt.
 */
export function CollectionDetailsStep({ options }: CollectionDetailsStepProps) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<CreateOrderFormValues>();

  const note = useWatch({ control, name: "clinicalNote" }) ?? "";
  const instructions =
    useWatch({ control, name: "collectionInstructions" }) ?? "";

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <FormField
          id="co-date"
          label="Requested collection date"
          required
          error={errors.requestedCollectionDate?.message}
        >
          {(f) => (
            <TextInput
              type="date"
              {...register("requestedCollectionDate")}
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
            />
          )}
        </FormField>

        <FormField
          id="co-time"
          label="Requested collection time"
          required
          error={errors.requestedCollectionTime?.message}
        >
          {(f) => (
            <TextInput
              type="time"
              {...register("requestedCollectionTime")}
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
            />
          )}
        </FormField>

        <FormField
          id="co-facility"
          label="Destination facility"
          required
          error={errors.destinationFacilityId?.message}
        >
          {(f) => (
            <Select
              {...register("destinationFacilityId")}
              id={f.id}
              invalid={f.invalid}
              aria-describedby={f.describedBy}
            >
              <option value={options.destinationFacility.id}>
                {options.destinationFacility.name} (
                {options.destinationFacility.code})
              </option>
            </Select>
          )}
        </FormField>
      </div>

      <FormField
        id="co-note"
        label="Clinical note (optional)"
        description="Short fictional demonstration content — not a medical history."
        error={errors.clinicalNote?.message}
      >
        {(f) => (
          <Textarea
            {...register("clinicalNote")}
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
            maxLength={CLINICAL_NOTE_MAX}
            showCount
            currentLength={note.length}
            placeholder="e.g. Fasting sample requested. (Demo)"
          />
        )}
      </FormField>

      <FormField
        id="co-instructions"
        label="Collection instructions (optional)"
        description="Optional handling notes for the collection site."
        error={errors.collectionInstructions?.message}
      >
        {(f) => (
          <Textarea
            {...register("collectionInstructions")}
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
            maxLength={COLLECTION_INSTRUCTIONS_MAX}
            showCount
            currentLength={instructions.length}
            placeholder="e.g. Call patient before collection. (Demo)"
          />
        )}
      </FormField>
    </div>
  );
}
