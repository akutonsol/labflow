import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Tabs, TabPanel } from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  SpecimenIntegrityBadge,
  PriorityBadge,
} from "../../../../components/status/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { SpecimenOverview } from "./SpecimenOverview.js";
import { SpecimenTestsWork } from "./SpecimenTestsWork.js";
import { SpecimenAliquots } from "./SpecimenAliquots.js";
import { SpecimenActivityTimeline } from "./SpecimenActivityTimeline.js";
import {
  buildDemoSpecimenDetailLookup,
  SPECIMEN_DETAIL_TABS,
} from "../model/index.js";
import type {
  SpecimenDetailLookup,
  SpecimenDetailModel,
  SpecimenDetailTab,
} from "../model/types.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const TAB_SET = new Set<string>(SPECIMEN_DETAIL_TABS);

function SpecimenDetailFound({ model }: { model: SpecimenDetailModel }) {
  const { identity } = model;
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Specimens", href: "/specimens" },
    { label: identity.accessionNumber, current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: SpecimenDetailTab =
    rawTab && TAB_SET.has(rawTab) ? (rawTab as SpecimenDetailTab) : "overview";

  const setTab = React.useCallback(
    (tab: SpecimenDetailTab) => {
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (tab === "overview")
            p.delete("tab"); // default omitted
          else p.set("tab", tab);
          return p;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  const tabs = [
    { value: "overview" as const, label: "Overview" },
    {
      value: "tests" as const,
      label: "Tests & work",
      badge: String(model.tests.length),
    },
    {
      value: "aliquots" as const,
      label: "Aliquots",
      badge: String(model.aliquots.length),
    },
    {
      value: "activity" as const,
      label: "Activity",
      badge: String(model.activity.length),
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link to="/specimens" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to specimens
          </Link>
          <Link to={`/orders/${model.order.orderId}`} className={BACK_LINK}>
            View order {model.order.orderNumber}
          </Link>
        </div>

        <PageHeader
          eyebrow="Specimen record"
          title={identity.accessionNumber}
          description={`${identity.specimenTypeLabel} · ${identity.containerTypeLabel}`}
          status={
            <div className="flex flex-wrap items-center gap-2">
              <WorkflowStatusBadge
                workflow="specimen"
                status={identity.status}
              />
              <SpecimenIntegrityBadge integrity={identity.integrity} />
              <PriorityBadge priority={identity.priority} />
            </div>
          }
          className="pb-0"
        />
        <p className="flex items-center gap-1.5 text-sm text-fg-muted">
          <span className="uppercase tracking-wide text-fg-subtle">
            Specimen
          </span>
          <EntityIdentifier value={identity.specimenId} size="sm" />
        </p>
      </div>

      <Tabs
        idBase="specimen-detail"
        label="Specimen detail sections"
        tabs={tabs}
        value={activeTab}
        onValueChange={setTab}
      />

      <TabPanel
        idBase="specimen-detail"
        value="overview"
        active={activeTab === "overview"}
      >
        <SpecimenOverview model={model} />
      </TabPanel>
      <TabPanel
        idBase="specimen-detail"
        value="tests"
        active={activeTab === "tests"}
      >
        <SpecimenTestsWork tests={model.tests} />
      </TabPanel>
      <TabPanel
        idBase="specimen-detail"
        value="aliquots"
        active={activeTab === "aliquots"}
      >
        <SpecimenAliquots aliquots={model.aliquots} />
      </TabPanel>
      <TabPanel
        idBase="specimen-detail"
        value="activity"
        active={activeTab === "activity"}
      >
        <SpecimenActivityTimeline events={model.activity} />
      </TabPanel>
    </div>
  );
}

function SpecimenNotFound({ specimenId }: { specimenId: string }) {
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Specimens", href: "/specimens" },
    { label: "Specimen not found", current: true },
  ]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        eyebrow="Specimen record"
        title="Specimen not found"
        description={`No demonstration specimen matches "${specimenId}". It may have been mistyped.`}
      />
      <Link to="/specimens" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to specimens
      </Link>
    </div>
  );
}

/** Catches a model-construction failure (broken relationship) — safe, stack-free. */
class SpecimenDetailErrorBoundary extends React.Component<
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
              title="Specimen details are unavailable"
              description="This specimen could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/specimens" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to specimens
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface SpecimenDetailsPageProps {
  /**
   * Resolves a specimen's detail lookup by id. Defaults to the Northstar demo
   * adapter — the only place that reaches demo data. Injectable for tests.
   */
  buildLookup?: (specimenId: string) => SpecimenDetailLookup;
}

/**
 * Specimen details route (`/specimens/:specimenId`). Read-only: a not-found
 * result renders a safe not-found state; a broken required relationship throws
 * and is caught by the error boundary; a found specimen renders the identity
 * header + tabbed body. No status transitions, accessioning, or mutation.
 */
export function SpecimenDetailsPage({
  buildLookup = buildDemoSpecimenDetailLookup,
}: SpecimenDetailsPageProps = {}) {
  return (
    <SpecimenDetailErrorBoundary>
      <SpecimenDetailBuilder buildLookup={buildLookup} />
    </SpecimenDetailErrorBoundary>
  );
}

function SpecimenDetailBuilder({
  buildLookup,
}: {
  buildLookup: (specimenId: string) => SpecimenDetailLookup;
}) {
  const { specimenId } = useParams();
  const lookup = React.useMemo(
    () => buildLookup(specimenId ?? ""),
    [buildLookup, specimenId],
  );
  if (lookup.kind === "not-found")
    return <SpecimenNotFound specimenId={lookup.specimenId} />;
  return <SpecimenDetailFound model={lookup.model} />;
}
