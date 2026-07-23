import {
  WorkflowStatusBadge,
  ResultInterpretationBadge,
} from "../../../../components/status/index.js";
import {
  LaboratoryValue,
  DateTimeText,
  EntityIdentifier,
} from "../../../../components/display/index.js";
import type { ReportResultRow } from "../model/types.js";

/**
 * A semantic result table for one specimen. Stored fields only: value (via
 * `LaboratoryValue`), stored interpretation (non-color L/H/critical glyph via
 * `ResultInterpretationBadge`), stored workflow status, a stored + neutral
 * reference range (else "Reference range not displayed"), and the most appropriate
 * stored timestamp. No actions, no derived data. Long text wraps; the header
 * repeats across printed pages via print CSS on `.report-result-table`.
 */
export function ReportResultTable({
  caption,
  rows,
}: {
  caption: string;
  rows: readonly ReportResultRow[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="report-result-table w-full min-w-[42rem] border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-border text-left align-bottom text-xs uppercase tracking-wide text-fg-subtle">
            <th scope="col" className="py-2 pr-3 font-medium">
              Test
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Result
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Interpretation
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Reference context
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Workflow status
            </th>
            <th scope="col" className="py-2 font-medium">
              Reported
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.resultId}
              className="report-result-row border-b border-divider align-top"
            >
              <th scope="row" className="py-2.5 pr-3 text-left font-normal">
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-2">
                    <EntityIdentifier value={row.testCode} size="sm" />
                    <span className="text-fg">{row.testName}</span>
                  </span>
                  <EntityIdentifier value={row.resultId} size="sm" />
                </span>
              </th>
              <td className="py-2.5 pr-3">
                <LaboratoryValue
                  value={row.value}
                  unit={row.valueUnit ?? undefined}
                  size="sm"
                />
              </td>
              <td className="py-2.5 pr-3">
                <ResultInterpretationBadge
                  interpretation={row.interpretation}
                />
              </td>
              <td className="py-2.5 pr-3 text-fg">
                {row.referenceRangeDisplay ?? (
                  <span className="text-fg-subtle">
                    Reference range not displayed
                  </span>
                )}
              </td>
              <td className="py-2.5 pr-3">
                <WorkflowStatusBadge workflow="result" status={row.status} />
              </td>
              <td className="py-2.5 text-fg-subtle">
                {row.reportedAt ? (
                  <DateTimeText
                    value={row.reportedAt}
                    mode="datetime"
                    size="sm"
                  />
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
