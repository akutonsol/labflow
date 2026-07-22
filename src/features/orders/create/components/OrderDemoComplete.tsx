import { useNavigate } from "react-router-dom";
import { CircleCheck } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import {
  Button,
  Card,
  DescriptionList,
} from "../../../../components/ui/index.js";
import { PriorityBadge } from "../../../../components/status/index.js";
import { DateTimeText } from "../../../../components/display/index.js";
import type { OrderReview } from "../model/types.js";

export interface OrderDemoCompleteProps {
  review: OrderReview;
  onRestart: () => void;
}

/**
 * Honest completion state for the demonstration workflow. It explicitly states
 * that **nothing was saved** (no backend), shows a fixed summary of what was
 * composed, and offers restart / return actions. No fake order id, no
 * persistence claim, no data mutation. Exactly one `<h1>` (via PageHeader).
 */
export function OrderDemoComplete({
  review,
  onRestart,
}: OrderDemoCompleteProps) {
  const navigate = useNavigate();
  const collectionIso = `${review.requestedCollectionDate}T${review.requestedCollectionTime}:00-05:00`;
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <PageHeader
        eyebrow="Orders"
        title="Order demonstration complete"
        description="The frontend workflow was completed successfully. No order was saved because this template is not connected to a backend."
        status={
          <span className="flex items-center gap-1.5 text-sm font-medium text-success">
            <CircleCheck className="size-4" aria-hidden="true" />
            Demonstration only
          </span>
        }
      />

      <Card variant="default" padding="lg" className="flex flex-col gap-4">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Patient",
              children: review.patient?.displayName ?? "—",
            },
            {
              term: "Priority",
              children: review.priority ? (
                <PriorityBadge priority={review.priority.value} />
              ) : (
                "—"
              ),
            },
            { term: "Tests selected", children: review.testCount },
            {
              term: "Requested collection",
              children: (
                <DateTimeText value={collectionIso} mode="datetime" size="sm" />
              ),
            },
          ]}
        />
        <p className="rounded-control border border-border bg-surface-sunken px-3 py-2 text-xs text-fg-muted">
          Nothing was written to the Orders list, no record was created, and no
          network request was made.
        </p>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={onRestart}>
          Start another demonstration
        </Button>
        <Button variant="secondary" onClick={() => navigate("/orders")}>
          Return to orders
        </Button>
      </div>
    </div>
  );
}
