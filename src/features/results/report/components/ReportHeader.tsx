import { DateTimeText } from "../../../../components/display/index.js";
import type {
  ReportFacilityContext,
  ReportOrderContext,
  StoredReportMeta,
} from "../model/types.js";

/**
 * The report document header. It shows the fictional Northstar organization /
 * destination facility + stored presentation-safe address, a neutral title, a
 * prominent permanent **DEMONSTRATION — NOT FOR CLINICAL USE** watermark, the order
 * number, and — only when a stored `Report` exists — its stored id/status/
 * timestamps. It invents no accreditation/CLIA/license numbers, medical-director
 * signature, certification seals, QR/barcodes, or verification codes, and never
 * uses the wall clock.
 */
export function ReportHeader({
  facility,
  order,
  report,
}: {
  facility: ReportFacilityContext;
  order: ReportOrderContext;
  report: StoredReportMeta | null;
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-border pb-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-base font-semibold text-fg">
            {facility.organizationName}
          </span>
          <span className="text-sm text-fg-muted">
            {facility.facilityName} ({facility.facilityCode})
          </span>
          {facility.addressLines.map((line) => (
            <span key={line} className="text-xs text-fg-subtle">
              {line}
            </span>
          ))}
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <span
            className="rounded-control border border-warning-subtle bg-warning-subtle px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-warning print:border print:border-fg print:bg-transparent print:text-fg"
            role="note"
          >
            Demonstration — not for clinical use
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-fg">
          Laboratory Result Preview
        </h2>
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div className="flex gap-1.5">
            <dt className="text-fg-subtle">Order</dt>
            <dd className="font-medium text-fg">{order.orderNumber}</dd>
          </div>
          {report ? (
            <>
              <div className="flex gap-1.5">
                <dt className="text-fg-subtle">Report</dt>
                <dd className="font-medium text-fg">{report.reportId}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt className="text-fg-subtle">Report status</dt>
                <dd className="font-medium text-fg">{report.statusLabel}</dd>
              </div>
              {report.releasedAt ? (
                <div className="flex gap-1.5">
                  <dt className="text-fg-subtle">Released</dt>
                  <dd className="text-fg">
                    <DateTimeText
                      value={report.releasedAt}
                      mode="datetime"
                      size="sm"
                    />
                  </dd>
                </div>
              ) : null}
              {report.version > 1 ? (
                <div className="flex gap-1.5">
                  <dt className="text-fg-subtle">Version</dt>
                  <dd className="text-fg">{report.version}</dd>
                </div>
              ) : null}
            </>
          ) : null}
        </dl>
      </div>
    </header>
  );
}
