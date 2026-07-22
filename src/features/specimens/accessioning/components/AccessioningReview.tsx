import { DescriptionList } from "../../../../components/ui/index.js";
import { SpecimenIntegrityBadge } from "../../../../components/status/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import { SPECIMEN_INTEGRITY_METADATA } from "../../../../domain/definitions.js";
import type {
  AccessioningFormValues,
  AccessioningRow,
  SpecimenIntegrity,
} from "../model/index.js";

export interface AccessioningReviewProps {
  row: AccessioningRow;
  values: AccessioningFormValues;
  /** Resolves a department id to its display name. */
  departmentName: (id: string) => string;
}

/**
 * Read-only review of the local demonstration inputs against the stored
 * specimen. Presentational only — it summarizes what *would* be submitted and
 * states plainly that nothing is saved. No routing is executed.
 */
export function AccessioningReview({
  row,
  values,
  departmentName,
}: AccessioningReviewProps) {
  const integrity = values.integrity as SpecimenIntegrity;
  return (
    <div className="flex flex-col gap-4">
      <DescriptionList
        columns={2}
        items={[
          {
            term: "Specimen",
            children: (
              <span className="flex flex-col">
                <span>{row.specimenTypeLabel}</span>
                <EntityIdentifier value={row.accessionNumber} size="sm" />
              </span>
            ),
          },
          {
            term: "Order",
            children: row.orderNumber,
          },
          {
            term: "Destination department (local)",
            children: departmentName(values.destinationDepartmentId),
          },
          {
            term: "Integrity classification (local)",
            children: SPECIMEN_INTEGRITY_METADATA[integrity] ? (
              <SpecimenIntegrityBadge integrity={integrity} />
            ) : (
              values.integrity
            ),
          },
        ]}
      />

      <div className="flex flex-col gap-1">
        <p className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
          Ordered tests ({row.orderedTestCount})
        </p>
        <ul className="flex flex-col gap-0.5 text-sm text-fg">
          {row.orderedTests.map((t) => (
            <li key={t.code}>
              <span className="font-medium">{t.code}</span> · {t.name}
            </li>
          ))}
        </ul>
      </div>

      {values.handlingNote.trim() ? (
        <DescriptionList
          columns={1}
          items={[
            {
              term: "Handling note (local, not saved)",
              children: values.handlingNote.trim(),
            },
          ]}
        />
      ) : null}

      <p className="rounded-control border border-border bg-surface-sunken px-3 py-2 text-xs text-fg-muted">
        <span className="font-medium text-fg">Nothing here will be saved.</span>{" "}
        Completing this demonstration does not update the specimen record,
        create an accession number, print a label, or send data.
      </p>
    </div>
  );
}
