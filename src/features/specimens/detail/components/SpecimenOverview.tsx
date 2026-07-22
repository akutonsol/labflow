import { Link } from "react-router-dom";
import { DescriptionList } from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  SpecimenIntegrityBadge,
  PriorityBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import type { SpecimenDetailModel } from "../model/types.js";

const ORDER_LINK =
  "rounded-sm text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const NOT_RECORDED = <span className="text-fg-subtle">Not recorded</span>;

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-fg">{title}</h2>
      {children}
    </section>
  );
}

/**
 * Overview tab — restrained sections (identity, order & patient, collection,
 * laboratory routing) over stored facts only. No derived acceptability,
 * turnaround compliance, lateness, or safety judgment. Privacy-conscious: a
 * fictional patient display name + demo id only.
 */
export function SpecimenOverview({ model }: { model: SpecimenDetailModel }) {
  const { identity, order, collection, routing } = model;
  const time = (v: string | null) =>
    v ? <DateTimeText value={v} mode="datetime" size="sm" /> : NOT_RECORDED;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Section title="Specimen identity">
        <DescriptionList
          columns={2}
          items={[
            { term: "Accession", children: identity.accessionNumber },
            { term: "Specimen id", children: identity.specimenId },
            { term: "Specimen type", children: identity.specimenTypeLabel },
            { term: "Container", children: identity.containerTypeLabel },
            {
              term: "Status",
              children: (
                <WorkflowStatusBadge
                  workflow="specimen"
                  status={identity.status}
                />
              ),
            },
            {
              term: "Integrity",
              children: (
                <SpecimenIntegrityBadge integrity={identity.integrity} />
              ),
            },
            {
              term: "Rejection reason",
              children: model.rejectionReason ?? undefined,
            },
            {
              term: "Operational exception",
              children: model.operationalException ?? undefined,
            },
          ]}
        />
      </Section>

      <Section title="Order & patient">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Order",
              children: (
                <Link
                  to={`/orders/${order.orderId}`}
                  className={ORDER_LINK}
                  aria-label={`View order ${order.orderNumber}`}
                >
                  {order.orderNumber}
                </Link>
              ),
            },
            {
              term: "Priority",
              children: <PriorityBadge priority={order.priority} />,
            },
            {
              term: "Patient",
              children: (
                <span className="flex flex-col">
                  <span>{order.patientDisplayName}</span>
                  <EntityIdentifier value={order.demoPatientId} size="sm" />
                </span>
              ),
            },
            { term: "Client", children: order.clientName },
            { term: "Referring provider", children: order.providerDisplayName },
          ]}
        />
      </Section>

      <Section title="Collection">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Collection site",
              children: `${collection.collectionSiteName} (${collection.collectionSiteCode})`,
            },
            { term: "Collected", children: time(collection.collectedAt) },
            { term: "Received", children: time(collection.receivedAt) },
          ]}
        />
      </Section>

      <Section title="Laboratory routing">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Destination facility",
              children: `${routing.destinationFacilityName} (${routing.destinationFacilityCode})`,
            },
            {
              term: "Department",
              children: `${routing.departmentName} (${routing.departmentCode})`,
            },
            { term: "Accessioned", children: time(routing.accessionedAt) },
            { term: "Completed", children: time(routing.completedAt) },
            {
              term: "Ordered tests",
              children: String(routing.orderedTestCount),
            },
            { term: "Work items", children: String(routing.workItemCount) },
            { term: "Aliquots", children: String(routing.aliquotCount) },
          ]}
        />
      </Section>
    </div>
  );
}
