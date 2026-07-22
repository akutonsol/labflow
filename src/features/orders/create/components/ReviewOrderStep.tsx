import { useFormContext, useWatch } from "react-hook-form";
import { DescriptionList } from "../../../../components/ui/index.js";
import { PriorityBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { buildOrderReview } from "../model/review.js";
import type {
  CreateOrderFormValues,
  CreateOrderOptions,
} from "../model/types.js";

const SEX_LABEL: Record<string, string> = {
  female: "Female",
  male: "Male",
  other: "Other",
  unknown: "Unknown",
};

export interface ReviewOrderStepProps {
  options: CreateOrderOptions;
}

/**
 * Step 4 — a read-only review of the composed (fictional) order, plus an
 * explicit no-save notice. Nothing here mutates data or persists.
 */
export function ReviewOrderStep({ options }: ReviewOrderStepProps) {
  const { control } = useFormContext<CreateOrderFormValues>();
  const values = useWatch({ control }) as CreateOrderFormValues;
  const review = buildOrderReview(values, options);
  const collectionIso = `${review.requestedCollectionDate}T${review.requestedCollectionTime}:00-05:00`;

  return (
    <div className="flex flex-col gap-5">
      <DescriptionList
        columns={2}
        items={[
          {
            term: "Patient",
            children: review.patient ? (
              <span className="flex flex-col">
                <span>{review.patient.displayName}</span>
                <EntityIdentifier value={review.patient.id} size="sm" />
              </span>
            ) : (
              "—"
            ),
          },
          {
            term: "Date of birth · sex",
            children: review.patient ? (
              <span className="flex items-center gap-2">
                <DateTimeText
                  value={review.patient.dateOfBirth}
                  mode="date"
                  size="sm"
                />
                <span className="text-fg-subtle">·</span>
                {SEX_LABEL[review.patient.administrativeSex] ??
                  review.patient.administrativeSex}
              </span>
            ) : (
              "—"
            ),
          },
          {
            term: "Client",
            children: review.client
              ? `${review.client.name} (${review.client.code})`
              : "—",
          },
          {
            term: "Referring provider",
            children: review.provider
              ? `${review.provider.displayName}${review.provider.credentials ? `, ${review.provider.credentials}` : ""}`
              : "—",
          },
          {
            term: "Collection site",
            children: review.site
              ? `${review.site.name} (${review.site.code})`
              : "—",
          },
          {
            term: "Destination facility",
            children: `${review.facility.name} (${review.facility.code})`,
          },
          {
            term: "Priority",
            children: review.priority ? (
              <PriorityBadge priority={review.priority.value} />
            ) : (
              "—"
            ),
          },
          {
            term: "Requested collection",
            children: (
              <DateTimeText value={collectionIso} mode="datetime" size="sm" />
            ),
          },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-fg">
          Selected tests
          <span className="ml-2 font-numeric tabular-nums text-fg-muted">
            {review.testCount}
          </span>
        </h3>
        {review.testsByDepartment.length === 0 ? (
          <p className="text-sm text-fg-subtle">No tests selected.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {review.testsByDepartment.map((group) => (
              <div key={group.departmentName} className="flex flex-col gap-1">
                <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
                  {group.departmentName}
                </p>
                <ul className="flex flex-col gap-0.5 text-sm text-fg">
                  {group.tests.map((t) => (
                    <li key={t.code}>
                      <span className="font-medium">{t.code}</span> · {t.name}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {review.clinicalNote || review.collectionInstructions ? (
        <DescriptionList
          columns={1}
          items={[
            {
              term: "Clinical note",
              children: review.clinicalNote || undefined,
            },
            {
              term: "Collection instructions",
              children: review.collectionInstructions || undefined,
            },
          ]}
        />
      ) : null}

      <p className="rounded-card border border-border bg-surface-sunken px-4 py-3 text-sm text-fg-muted">
        <span className="font-medium text-fg">
          Interactive demonstration — no order will be saved.
        </span>{" "}
        Completing this workflow demonstrates the form only; it is not connected
        to a backend and adds nothing to the Orders list.
      </p>
    </div>
  );
}
