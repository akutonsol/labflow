import { Link } from "react-router-dom";
import { ArrowLeft, Printer, Info } from "lucide-react";
import { Button } from "../../../../components/ui/index.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface ReportPreviewToolbarProps {
  orderId: string;
  /** True when there is at least one result to print. */
  canPrint: boolean;
}

/**
 * The non-printable toolbar (hidden in print). "Print preview" opens the
 * browser's own print dialog on **direct user activation only** — LabFlow never
 * auto-prints, generates a PDF, downloads a file, or writes anything. It is
 * disabled when there is nothing to print.
 */
export function ReportPreviewToolbar({
  orderId,
  canPrint,
}: ReportPreviewToolbarProps) {
  return (
    <div className="report-toolbar flex flex-col gap-3 print:hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link to="/results" className={BACK_LINK}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Results
        </Link>
        <Link to={`/orders/${orderId}`} className={BACK_LINK}>
          View order
        </Link>
        <Button
          variant="secondary"
          size="sm"
          disabled={!canPrint}
          leadingIcon={<Printer className="size-4" aria-hidden="true" />}
          onClick={() => window.print()}
        >
          Print preview
        </Button>
      </div>
      <p className="flex items-start gap-1.5 text-xs text-fg-subtle">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Printing uses your browser's print dialog. LabFlow does not generate or
        store a report file.
      </p>
    </div>
  );
}
