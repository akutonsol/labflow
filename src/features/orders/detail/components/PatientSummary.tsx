import { Badge } from "../../../../components/ui/index.js";
import { DescriptionList } from "../../../../components/ui/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { DetailPanel } from "./DetailPanel.js";
import type { OrderPatientSummary } from "../model/types.js";

const SEX_LABEL: Record<string, string> = {
  female: "Female",
  male: "Male",
  other: "Other",
  unknown: "Unknown",
};

export interface PatientSummaryProps {
  patient: OrderPatientSummary;
}

/**
 * A restrained, clearly-fictional patient summary. Carries only the
 * demonstration fields the screen inventory allows (display name, date of birth,
 * administrative sex) — never contact, insurance, identifiers, or history.
 */
export function PatientSummary({ patient }: PatientSummaryProps) {
  return (
    <DetailPanel
      title="Patient"
      note={
        <Badge tone="neutral" withDot>
          Fictional
        </Badge>
      }
    >
      <DescriptionList
        items={[
          { term: "Name", children: patient.displayName },
          {
            term: "Patient ID",
            children: <EntityIdentifier value={patient.id} size="sm" />,
          },
          {
            term: "Date of birth",
            children: (
              <DateTimeText value={patient.dateOfBirth} mode="date" size="sm" />
            ),
          },
          {
            term: "Administrative sex",
            children:
              SEX_LABEL[patient.administrativeSex] ?? patient.administrativeSex,
          },
        ]}
      />
    </DetailPanel>
  );
}
