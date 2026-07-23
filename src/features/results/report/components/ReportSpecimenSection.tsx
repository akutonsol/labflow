import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { DateTimeText } from "../../../../components/display/index.js";
import { ReportResultTable } from "./ReportResultTable.js";
import type { ReportSpecimenSection as SpecimenSectionModel } from "../model/types.js";

/**
 * One specimen grouping: an accessible heading (accession + type/container +
 * stored status + collected/received timestamps) followed by its result table.
 * Grouping is by the stored specimen relationship — this is a presentation layout,
 * not a chain-of-custody record. In print, the heading is kept with the start of
 * its table (`.report-specimen-heading { break-after: avoid }`).
 */
export function ReportSpecimenSection({
  section,
}: {
  section: SpecimenSectionModel;
}) {
  return (
    <section
      aria-label={`Specimen ${section.accessionNumber}`}
      className="report-specimen-section flex flex-col gap-2"
    >
      <div className="report-specimen-heading flex flex-col gap-1 border-b border-border pb-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h3 className="text-sm font-semibold text-fg">
            {section.accessionNumber}
          </h3>
          <span className="text-sm text-fg-muted">
            {section.specimenTypeLabel} · {section.containerTypeLabel}
          </span>
          <WorkflowStatusBadge workflow="specimen" status={section.status} />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-fg-subtle">
          {section.departmentName ? (
            <span>{section.departmentName}</span>
          ) : null}
          {section.collectedAt ? (
            <span>
              Collected{" "}
              <DateTimeText
                value={section.collectedAt}
                mode="datetime"
                size="sm"
              />
            </span>
          ) : null}
          {section.receivedAt ? (
            <span>
              Received{" "}
              <DateTimeText
                value={section.receivedAt}
                mode="datetime"
                size="sm"
              />
            </span>
          ) : null}
        </div>
      </div>
      <ReportResultTable
        caption={`Results for specimen ${section.accessionNumber}`}
        rows={section.rows}
      />
    </section>
  );
}
