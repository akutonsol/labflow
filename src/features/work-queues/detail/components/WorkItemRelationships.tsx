import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { DescriptionList } from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  SpecimenIntegrityBadge,
  PriorityBadge,
} from "../../../../components/status/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import type { WorkItemDetailModel } from "../model/types.js";

const LINK =
  "rounded-sm text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Node({
  step,
  title,
  children,
}: {
  step: string;
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
          {step}
        </span>
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Connector() {
  return (
    <div className="flex justify-center py-0.5" aria-hidden="true">
      <ChevronDown className="size-4 text-fg-subtle" />
    </div>
  );
}

/**
 * Relationships tab — the stored relationship chain
 * Order → Specimen → Ordered test → Work item → Result context. This is a
 * navigational presentation of fictional demonstration records; it is not a
 * production database schema or an audit chain. No result values or
 * interpretations appear here.
 */
export function WorkItemRelationships({
  model,
}: {
  model: WorkItemDetailModel;
}) {
  const { order, specimen, orderedTest, workItem, result } =
    model.relationships;

  return (
    <div className="flex flex-col">
      <Node step="Order" title={`Order ${order.orderNumber}`}>
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Order",
              children: (
                <Link
                  to={`/orders/${order.orderId}`}
                  className={LINK}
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
          ]}
        />
      </Node>

      <Connector />

      <Node
        step="Specimen"
        title={
          <Link
            to={`/specimens/${specimen.specimenId}`}
            className={LINK}
            aria-label={`View specimen ${specimen.accessionNumber}`}
          >
            {specimen.accessionNumber}
          </Link>
        }
      >
        <DescriptionList
          columns={2}
          items={[
            { term: "Specimen type", children: specimen.specimenTypeLabel },
            { term: "Container", children: specimen.containerTypeLabel },
            {
              term: "Status",
              children: (
                <WorkflowStatusBadge
                  workflow="specimen"
                  status={specimen.status}
                />
              ),
            },
            {
              term: "Integrity",
              children: (
                <SpecimenIntegrityBadge integrity={specimen.integrity} />
              ),
            },
          ]}
        />
      </Node>

      <Connector />

      <Node
        step="Ordered test"
        title={`${orderedTest.code} · ${orderedTest.name}`}
      >
        <DescriptionList
          columns={2}
          items={[
            { term: "Ordered test id", children: orderedTest.orderedTestId },
            {
              term: "Status",
              children: (
                <WorkflowStatusBadge
                  workflow="workItem"
                  status={orderedTest.status}
                />
              ),
            },
          ]}
        />
      </Node>

      <Connector />

      <Node step="Work item" title={workItem.workItemId}>
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Status",
              children: (
                <WorkflowStatusBadge
                  workflow="workItem"
                  status={workItem.status}
                />
              ),
            },
            { term: "Department", children: workItem.departmentName },
          ]}
        />
      </Node>

      <Connector />

      <Node step="Result context" title="Result">
        {result ? (
          <DescriptionList
            columns={2}
            items={[
              { term: "Result id", children: result.resultId },
              {
                term: "Workflow status",
                children: (
                  <WorkflowStatusBadge
                    workflow="result"
                    status={result.status}
                  />
                ),
              },
            ]}
          />
        ) : (
          <p className="text-sm text-fg-muted">No result recorded.</p>
        )}
      </Node>
    </div>
  );
}
