import * as React from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { FormField, Select } from "../../../../components/forms/index.js";
import type {
  CreateOrderFormValues,
  CreateOrderOptions,
} from "../model/types.js";

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const SEX_LABEL: Record<string, string> = {
  female: "Female",
  male: "Male",
  other: "Other",
  unknown: "Unknown",
};

/** "Apr 15, 2004" from a YYYY-MM-DD string — pure, no Date/clock. */
function shortDob(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${MONTHS[Number(m[2]) - 1] ?? m[2]} ${Number(m[3])}, ${m[1]}`;
}

export interface PatientClientStepProps {
  options: CreateOrderOptions;
}

/**
 * Step 1 — patient, client, referring provider, collection site, priority.
 * Provider options are filtered by the selected client; changing the client
 * clears an incompatible provider, and the provider field is disabled until a
 * client is chosen. Native selects; no clinical recommendation.
 */
export function PatientClientStep({ options }: PatientClientStepProps) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<CreateOrderFormValues>();

  const clientId = useWatch({ control, name: "clientId" });
  const providerId = useWatch({ control, name: "referringProviderId" });

  const providersForClient = React.useMemo(
    () => options.providers.filter((p) => p.clientId === clientId),
    [options.providers, clientId],
  );

  // Clear an incompatible provider when the client changes.
  React.useEffect(() => {
    if (providerId && !providersForClient.some((p) => p.id === providerId)) {
      setValue("referringProviderId", "", { shouldValidate: false });
    }
  }, [clientId, providerId, providersForClient, setValue]);

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <FormField
        id="co-patient"
        label="Patient"
        required
        error={errors.patientId?.message}
        description="Fictional demonstration patient."
      >
        {(f) => (
          <Select
            {...register("patientId")}
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
          >
            <option value="">Select a patient…</option>
            {options.patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.displayName} · {shortDob(p.dateOfBirth)} ·{" "}
                {SEX_LABEL[p.administrativeSex] ?? p.administrativeSex}
              </option>
            ))}
          </Select>
        )}
      </FormField>

      <FormField
        id="co-priority"
        label="Priority"
        required
        error={errors.priority?.message}
      >
        {(f) => (
          <Select
            {...register("priority")}
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
          >
            {options.priorities.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label} — {p.description}
              </option>
            ))}
          </Select>
        )}
      </FormField>

      <FormField
        id="co-client"
        label="Client"
        required
        error={errors.clientId?.message}
      >
        {(f) => (
          <Select
            {...register("clientId")}
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
          >
            <option value="">Select a client…</option>
            {options.clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </Select>
        )}
      </FormField>

      <FormField
        id="co-provider"
        label="Referring provider"
        required
        error={errors.referringProviderId?.message}
        description={
          clientId ? undefined : "Select a client to choose a provider."
        }
      >
        {(f) => (
          <Select
            {...register("referringProviderId")}
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
            disabled={!clientId}
          >
            <option value="">
              {clientId ? "Select a provider…" : "Select a client first"}
            </option>
            {providersForClient.map((p) => (
              <option key={p.id} value={p.id}>
                {p.displayName}
                {p.credentials ? `, ${p.credentials}` : ""}
                {p.specialty ? ` · ${p.specialty}` : ""}
              </option>
            ))}
          </Select>
        )}
      </FormField>

      <FormField
        id="co-site"
        label="Collection site"
        required
        error={errors.collectionSiteId?.message}
      >
        {(f) => (
          <Select
            {...register("collectionSiteId")}
            id={f.id}
            invalid={f.invalid}
            aria-describedby={f.describedBy}
          >
            <option value="">Select a collection site…</option>
            {options.collectionSites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </Select>
        )}
      </FormField>
    </div>
  );
}
