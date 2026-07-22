import { DescriptionList } from "../../../../components/ui/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import { DetailPanel } from "./DetailPanel.js";
import type { OrderClientProvider } from "../model/types.js";

const CLIENT_TYPE_LABEL: Record<string, string> = {
  hospital: "Hospital",
  clinic: "Clinic",
  "physician-practice": "Physician practice",
  "reference-lab": "Reference lab",
};

export interface ClientProviderSummaryProps {
  clientProvider: OrderClientProvider;
}

/** Client and referring-provider facts (fictional business relationships). */
export function ClientProviderSummary({
  clientProvider: cp,
}: ClientProviderSummaryProps) {
  const providerName = cp.providerCredentials
    ? `${cp.providerDisplayName}, ${cp.providerCredentials}`
    : cp.providerDisplayName;
  return (
    <DetailPanel title="Client & referring provider">
      <DescriptionList
        items={[
          { term: "Client", children: cp.clientName },
          {
            term: "Client code",
            children: <EntityIdentifier value={cp.clientCode} size="sm" />,
          },
          {
            term: "Client type",
            children: CLIENT_TYPE_LABEL[cp.clientType] ?? cp.clientType,
          },
          { term: "Referring provider", children: providerName },
          { term: "Specialty", children: cp.providerSpecialty ?? undefined },
        ]}
      />
    </DetailPanel>
  );
}
