import type { ReactNode } from "react";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { DateTimeText } from "../../../../components/display/index.js";
import { DescriptionList } from "../../../../components/ui/index.js";
import type { QcRunMeasurement, QcRunReviewContext } from "../model/types.js";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-fg">{title}</h2>
      {children}
    </section>
  );
}

export interface QualityControlRunOverviewProps {
  measurement: QcRunMeasurement;
  review: QcRunReviewContext | null;
}

/**
 * Section A (QC measurement) + Section D (review context). The observed value,
 * target context, and status are shown as **independent stored facts** — the
 * template never calculates the status from the value or target, and never parses
 * `targetDisplay` into numeric bounds. The review context shows a stored fictional
 * reviewer (name + role) only when a stored `reviewedById` exists; it never labels
 * the run reviewed/unreviewed/approved/authorized/signed/resolved beyond the stored
 * status, and offers no review action.
 */
export function QualityControlRunOverview({
  measurement,
  review,
}: QualityControlRunOverviewProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Section title="QC measurement">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Observed value",
              children:
                measurement.observedValue !== null ? (
                  <span className="font-numeric tabular-nums text-fg">
                    {measurement.observedValue}
                    {measurement.unit ? (
                      <span className="text-fg-subtle">
                        {" "}
                        {measurement.unit}
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span className="text-fg-subtle">Not recorded</span>
                ),
            },
            {
              term: "Target context",
              children: (
                <span className="text-fg">{measurement.targetDisplay}</span>
              ),
            },
            {
              term: "Status",
              children: (
                <WorkflowStatusBadge
                  workflow="qualityControl"
                  status={measurement.status}
                />
              ),
            },
            {
              term: "Warning / review note",
              children: measurement.warningText ?? undefined,
            },
          ]}
        />
        <p className="text-xs text-fg-subtle">
          The observed value, target context, and status are stored
          independently. This template does not calculate the status.
        </p>
      </Section>

      <Section title="Review context">
        {review ? (
          <>
            <DescriptionList
              columns={2}
              items={[
                {
                  term: "Reviewer",
                  children: review.reviewerName ?? "Not resolved",
                },
                { term: "Role", children: review.reviewerRole ?? undefined },
                {
                  term: "Reviewed",
                  children: review.reviewedAt ? (
                    <DateTimeText
                      value={review.reviewedAt}
                      mode="datetime"
                      size="sm"
                    />
                  ) : undefined,
                },
              ]}
            />
            <p className="text-xs text-fg-subtle">
              Stored fictional review context.
            </p>
          </>
        ) : (
          <p className="text-sm text-fg-muted">
            Review context is not represented for this fictional QC run.
          </p>
        )}
      </Section>
    </div>
  );
}
