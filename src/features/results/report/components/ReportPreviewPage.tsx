import * as React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { ReportPreviewToolbar } from "./ReportPreviewToolbar.js";
import { ReportDocument } from "./ReportDocument.js";
import {
  buildDemoReportPreviewLookup,
  type ReportPreviewLookup,
  type ReportPreviewModel,
} from "../model/index.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function ReportPreviewFound({ model }: { model: ReportPreviewModel }) {
  useSetBreadcrumbs([
    { label: "Laboratory records" },
    { label: "Results", href: "/results" },
    { label: `Report preview · ${model.order.orderNumber}`, current: true },
  ]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3 print:hidden">
        <PageHeader
          eyebrow="Laboratory records"
          title={`Report preview · ${model.order.orderNumber}`}
          description="A print-optimized preview of fictional laboratory results, grouped by specimen. No report is generated, signed, delivered, or stored."
          status={
            <Badge tone="brand" withDot>
              {model.meta.dataContextLabel}
            </Badge>
          }
          className="pb-0"
        />
        <ReportPreviewToolbar
          orderId={model.order.orderId}
          canPrint={model.specimens.length > 0}
        />
      </div>

      <ReportDocument model={model} />
    </div>
  );
}

function ReportPreviewNotFound() {
  useSetBreadcrumbs([
    { label: "Laboratory records" },
    { label: "Results", href: "/results" },
    { label: "Report preview not found", current: true },
  ]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        eyebrow="Laboratory records"
        title="Report preview not found"
        description="No demonstration order matches this report-preview request."
      />
      <Link to="/results" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        View Results Registry
      </Link>
    </div>
  );
}

/** Catches a model-construction failure (broken relationship) — safe, stack-free. */
class ReportPreviewErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col gap-4">
          <div className="rounded-card border border-border bg-surface">
            <ErrorState
              title="Report preview is unavailable"
              description="This report preview could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/results" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            View Results Registry
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface ReportPreviewPageProps {
  /**
   * Resolves an order's report-preview lookup by id. Defaults to the Northstar
   * demo adapter — the only place that reaches demo data. Injectable for tests.
   */
  buildLookup?: (orderId: string) => ReportPreviewLookup;
}

/**
 * Order Result Report Preview route (`/results/reports/:orderId`). A read-only,
 * print-optimized preview that arranges stored fictional results in a report
 * layout. It generates, signs, authorizes, delivers, persists, and validates
 * nothing; printing uses the browser's own dialog only after a button press.
 */
export function ReportPreviewPage({
  buildLookup = buildDemoReportPreviewLookup,
}: ReportPreviewPageProps = {}) {
  return (
    <ReportPreviewErrorBoundary>
      <ReportPreviewBuilder buildLookup={buildLookup} />
    </ReportPreviewErrorBoundary>
  );
}

function ReportPreviewBuilder({
  buildLookup,
}: {
  buildLookup: (orderId: string) => ReportPreviewLookup;
}) {
  const { orderId } = useParams();
  const lookup = React.useMemo(
    () => buildLookup(orderId ?? ""),
    [buildLookup, orderId],
  );
  if (lookup.kind === "not-found") return <ReportPreviewNotFound />;
  return <ReportPreviewFound model={lookup.model} />;
}
