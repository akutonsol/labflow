import { DescriptionList, Badge } from "../../../../components/ui/index.js";
import {
  PriorityBadge,
  WorkflowStatusBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { DetailPanel } from "./DetailPanel.js";
import { PatientSummary } from "./PatientSummary.js";
import { ClientProviderSummary } from "./ClientProviderSummary.js";
import type {
  OrderClientProvider,
  OrderIdentity,
  OrderPatientSummary,
} from "../model/types.js";

export interface OrderOverviewProps {
  identity: OrderIdentity;
  patient: OrderPatientSummary;
  clientProvider: OrderClientProvider;
}

/**
 * The Overview tab: restrained, read-only fact panels grouped by concern
 * (order, patient, client/provider, collection/destination, optional note).
 * Semantic description lists; no editable controls.
 */
export function OrderOverview({
  identity,
  patient,
  clientProvider: cp,
}: OrderOverviewProps) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <DetailPanel title="Order information">
        <DescriptionList
          items={[
            {
              term: "Order number",
              children: (
                <EntityIdentifier value={identity.orderNumber} size="sm" />
              ),
            },
            {
              term: "Priority",
              children: <PriorityBadge priority={identity.priority} />,
            },
            {
              term: "Status",
              children: (
                <WorkflowStatusBadge
                  workflow="order"
                  status={identity.status}
                />
              ),
            },
            {
              term: "Ordered",
              children: (
                <DateTimeText
                  value={identity.orderedAt}
                  mode="datetime"
                  size="sm"
                />
              ),
            },
            {
              term: "Collected",
              children: identity.collectedAt ? (
                <DateTimeText
                  value={identity.collectedAt}
                  mode="datetime"
                  size="sm"
                />
              ) : undefined,
            },
            {
              term: "Received",
              children: identity.receivedAt ? (
                <DateTimeText
                  value={identity.receivedAt}
                  mode="datetime"
                  size="sm"
                />
              ) : undefined,
            },
            {
              term: "Created by",
              children: identity.createdByName ?? undefined,
            },
            { term: "Ordered tests", children: identity.orderedTestCount },
            { term: "Specimens", children: identity.specimenCount },
          ]}
        />
      </DetailPanel>

      <PatientSummary patient={patient} />

      <ClientProviderSummary clientProvider={cp} />

      <DetailPanel title="Collection & destination">
        <DescriptionList
          items={[
            { term: "Collection site", children: cp.collectionSiteName },
            {
              term: "Site code",
              children: (
                <EntityIdentifier value={cp.collectionSiteCode} size="sm" />
              ),
            },
            {
              term: "Destination facility",
              children: cp.destinationFacilityName,
            },
            {
              term: "Facility code",
              children: (
                <EntityIdentifier
                  value={cp.destinationFacilityCode}
                  size="sm"
                />
              ),
            },
          ]}
        />
      </DetailPanel>

      {identity.clinicalNote ? (
        <DetailPanel
          title="Clinical note"
          note={
            <Badge tone="neutral" withDot>
              Demonstration content
            </Badge>
          }
          className="lg:col-span-2"
        >
          <p className="text-sm text-fg-muted">{identity.clinicalNote}</p>
        </DetailPanel>
      ) : null}
    </div>
  );
}
