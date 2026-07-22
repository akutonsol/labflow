import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import {
  PriorityBadge,
  WorkflowStatusBadge,
} from "../../../../components/status/index.js";
import { DateTimeText } from "../../../../components/display/index.js";
import type { OrderIdentity } from "../model/types.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface OrderIdentityHeaderProps {
  identity: OrderIdentity;
  dataContextLabel: string;
}

/**
 * Entity header for the order. Exactly one `<h1>` (via PageHeader). Read-only:
 * priority/status/fictional-data badges only — no Edit/Cancel/Duplicate/Add
 * test/Collect/Verify/Release/Print actions.
 */
export function OrderIdentityHeader({
  identity,
  dataContextLabel,
}: OrderIdentityHeaderProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Link to="/orders" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to orders
      </Link>

      <PageHeader
        eyebrow="Orders"
        title={`Order ${identity.orderNumber}`}
        description="A read-only view of this fictional laboratory test order."
        status={
          <span className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={identity.priority} />
            <WorkflowStatusBadge workflow="order" status={identity.status} />
            <Badge tone="brand" withDot>
              {dataContextLabel}
            </Badge>
          </span>
        }
        className="pb-0"
      />

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-subtle">
        <span className="flex items-center gap-1.5">
          Ordered
          <DateTimeText
            value={identity.orderedAt}
            mode="datetime"
            size="sm"
            className="text-fg-muted"
          />
        </span>
        {identity.collectedAt ? (
          <span className="flex items-center gap-1.5">
            Collected
            <DateTimeText
              value={identity.collectedAt}
              mode="datetime"
              size="sm"
              className="text-fg-muted"
            />
          </span>
        ) : null}
        {identity.receivedAt ? (
          <span className="flex items-center gap-1.5">
            Received
            <DateTimeText
              value={identity.receivedAt}
              mode="datetime"
              size="sm"
              className="text-fg-muted"
            />
          </span>
        ) : null}
      </p>
    </div>
  );
}
