import { FileText, Info } from "lucide-react";
import { ReportHeader } from "./ReportHeader.js";
import { ReportPatientOrder } from "./ReportPatientOrder.js";
import { ReportSpecimenSection } from "./ReportSpecimenSection.js";
import { ReportFooter } from "./ReportFooter.js";
import type { ReportPreviewModel } from "../model/types.js";

/**
 * The printable report document (`.report-print-root`). It assembles the header +
 * patient/order context + specimen-grouped result tables + footer, and labels its
 * relationship to a stored `Report` truthfully:
 * - `stored-report`  → "Stored fictional report metadata".
 * - `derived-preview`→ "Presentation preview assembled from fictional result
 *   records" + an explicit "no Report record exists" note.
 * - `empty`          → an honest empty state (no fabricated rows or Report).
 * It never describes the preview as generated/finalized/official/signed/released.
 */
export function ReportDocument({ model }: { model: ReportPreviewModel }) {
  return (
    <article
      aria-label={`Laboratory result preview for order ${model.order.orderNumber}`}
      className="report-print-root flex flex-col gap-6 rounded-card border border-border bg-surface p-6 shadow-sm sm:p-8 print:border-0 print:shadow-none"
    >
      <ReportHeader
        facility={model.facility}
        order={model.order}
        report={model.report}
      />

      <ReportPatientOrder order={model.order} />

      {/* Truthful stored-vs-derived label. */}
      {model.source === "stored-report" ? (
        <p className="flex items-center gap-2 text-sm text-fg-muted">
          <FileText
            className="size-4 shrink-0 text-fg-subtle"
            aria-hidden="true"
          />
          Stored fictional report metadata.
        </p>
      ) : model.source === "derived-preview" ? (
        <div className="flex items-start gap-2 rounded-card border border-border bg-surface-raised p-3 text-sm text-fg-muted">
          <Info
            className="mt-0.5 size-4 shrink-0 text-fg-subtle"
            aria-hidden="true"
          />
          <span>
            Presentation preview assembled from fictional result records. No
            stored report record exists for this fictional order, and none was
            generated.
          </span>
        </div>
      ) : null}

      {/* Unreleased-result notice. */}
      {model.hasUnreleasedResults ? (
        <div className="flex items-start gap-2 rounded-card border border-warning-subtle bg-warning-subtle p-3 text-sm text-warning print:border print:border-fg print:bg-transparent print:text-fg">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            This preview includes fictional records that are not stored as
            released.
          </span>
        </div>
      ) : null}

      {model.specimens.length === 0 ? (
        <p className="rounded-card border border-dashed border-border bg-surface p-5 text-sm text-fg-muted">
          No result records are available for this fictional order.
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {model.specimens.map((section) => (
            <ReportSpecimenSection key={section.specimenId} section={section} />
          ))}
        </div>
      )}

      <ReportFooter report={model.report} />
    </article>
  );
}
