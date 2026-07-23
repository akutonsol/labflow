import type { StoredReportMeta } from "../model/types.js";

/**
 * The report document footer, visible in print. It carries the fictional-data and
 * not-for-clinical-use disclaimers and the "interpretation labels are stored, not
 * calculated" statement, plus the stored report id/status when available. It
 * includes **no** signature line, authorized-by/electronic-signature claim,
 * confidentiality/legal boilerplate presented as real, accreditation/compliance
 * claim, delivery statement, or recipient acknowledgment.
 */
export function ReportFooter({ report }: { report: StoredReportMeta | null }) {
  return (
    <footer className="flex flex-col gap-2 border-t border-border pt-4 text-xs text-fg-subtle">
      <p className="font-semibold uppercase tracking-wide text-fg-muted">
        Demonstration — not for clinical use
      </p>
      <p>
        Interpretation labels are stored fictional values and are not calculated
        or clinically validated by this template.
      </p>
      <p>
        All patient, order, specimen, and result information shown here is
        fictional demonstration data. LabFlow is a frontend template — this
        preview was not generated, signed, authorized, delivered, or stored as a
        clinical report.
      </p>
      {report ? (
        <p>
          Stored fictional report {report.reportId} · {report.statusLabel}
          {report.version > 1 ? ` · version ${report.version}` : ""}
        </p>
      ) : null}
    </footer>
  );
}
