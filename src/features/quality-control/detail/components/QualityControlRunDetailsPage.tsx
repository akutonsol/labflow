import * as React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { QualityControlRunOverview } from "./QualityControlRunOverview.js";
import { QualityControlRunRelationships } from "./QualityControlRunRelationships.js";
import { QualityControlRunActivity } from "./QualityControlRunActivity.js";
import { buildDemoQualityControlRunDetailLookup } from "../model/index.js";
import type {
  QualityControlRunDetailLookup,
  QualityControlRunDetailModel,
} from "../model/types.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function DetailNav() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <Link to="/quality-control/runs" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to QC runs
      </Link>
      <Link to="/quality-control" className={BACK_LINK}>
        Quality Control overview
      </Link>
    </div>
  );
}

function QualityControlRunDetailFound({
  model,
}: {
  model: QualityControlRunDetailModel;
}) {
  const { identity } = model;
  useSetBreadcrumbs([
    { label: "Laboratory operations" },
    { label: "Quality control", href: "/quality-control" },
    { label: "QC runs", href: "/quality-control/runs" },
    { label: identity.runId, current: true },
  ]);

  const testLabel =
    identity.testCode || identity.testName
      ? `${identity.testCode ?? ""}${identity.testCode && identity.testName ? " · " : ""}${identity.testName ?? ""}`
      : "Test not specified";

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <DetailNav />
        <PageHeader
          eyebrow="Quality control run"
          title={identity.runId}
          description={`${testLabel} · ${identity.equipmentName} · ${identity.lotNumber}`}
          status={
            <div className="flex flex-wrap items-center gap-2">
              <WorkflowStatusBadge
                workflow="qualityControl"
                status={identity.status}
              />
              <Badge tone="brand" withDot>
                {model.meta.dataContextLabel}
              </Badge>
            </div>
          }
          className="pb-0"
        />
      </div>

      <div
        role="note"
        className="flex items-start gap-3 rounded-card border border-border bg-surface-raised p-4"
      >
        <Info
          className="mt-0.5 size-4 shrink-0 text-fg-subtle"
          aria-hidden="true"
        />
        <p className="text-sm text-fg-muted">
          This page displays stored fictional QC measurements and workflow
          context. LabFlow does not evaluate control rules, determine testing
          readiness, or control equipment.
        </p>
      </div>

      <QualityControlRunOverview
        measurement={model.measurement}
        review={model.review}
      />
      <QualityControlRunRelationships
        test={model.test}
        lot={model.lot}
        equipment={model.equipment}
        routing={model.routing}
      />
      <QualityControlRunActivity events={model.activity} />
    </div>
  );
}

function QualityControlRunNotFound({ runId }: { runId: string }) {
  useSetBreadcrumbs([
    { label: "Laboratory operations" },
    { label: "Quality control", href: "/quality-control" },
    { label: "QC runs", href: "/quality-control/runs" },
    { label: "QC run not found", current: true },
  ]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        eyebrow="Quality control run"
        title="QC run not found"
        description={
          runId
            ? `No fictional QC run matches the identifier ${runId}.`
            : "The requested fictional QC run is not available."
        }
      />
      <Link to="/quality-control/runs" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to QC runs
      </Link>
    </div>
  );
}

/** Catches a model-construction failure (broken relationship) — safe, stack-free. */
class QualityControlRunDetailErrorBoundary extends React.Component<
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
              title="QC run details are unavailable"
              description="This QC run could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/quality-control/runs" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to QC runs
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface QualityControlRunDetailsPageProps {
  /**
   * Resolves a QC run's detail lookup by id. Defaults to the Northstar demo
   * adapter — the only place that reaches demo data. Injectable for tests.
   */
  buildLookup?: (runId: string) => QualityControlRunDetailLookup;
}

/**
 * QC Run Detail route (`/quality-control/runs/:qcRunId`). Read-only: a not-found
 * result renders a safe not-found state (never a fabricated run); a broken required
 * relationship throws and is caught by the error boundary; a found run renders the
 * identity header + stored-only sections + a stored-timestamp activity list. No QC
 * evaluation, approval, review acknowledgment, rerun, equipment/lot control, or
 * mutation.
 */
export function QualityControlRunDetailsPage({
  buildLookup = buildDemoQualityControlRunDetailLookup,
}: QualityControlRunDetailsPageProps = {}) {
  return (
    <QualityControlRunDetailErrorBoundary>
      <QualityControlRunDetailBuilder buildLookup={buildLookup} />
    </QualityControlRunDetailErrorBoundary>
  );
}

function QualityControlRunDetailBuilder({
  buildLookup,
}: {
  buildLookup: (runId: string) => QualityControlRunDetailLookup;
}) {
  const { qcRunId } = useParams();
  const lookup = React.useMemo(
    () => buildLookup(qcRunId ?? ""),
    [buildLookup, qcRunId],
  );
  if (lookup.kind === "not-found")
    return <QualityControlRunNotFound runId={lookup.runId} />;
  return <QualityControlRunDetailFound model={lookup.model} />;
}
