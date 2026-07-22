import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Tabs, TabPanel, Badge } from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  PriorityBadge,
  OperationalExceptionBadge,
} from "../../../../components/status/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { WorkItemOverview } from "./WorkItemOverview.js";
import { WorkItemRelationships } from "./WorkItemRelationships.js";
import { WorkItemResultContext } from "./WorkItemResultContext.js";
import { WorkItemActivityTimeline } from "./WorkItemActivityTimeline.js";
import {
  buildDemoWorkItemDetailLookup,
  WORK_ITEM_DETAIL_TABS,
} from "../model/index.js";
import type {
  WorkItemDetailLookup,
  WorkItemDetailModel,
  WorkItemDetailTab,
} from "../model/types.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const TAB_SET = new Set<string>(WORK_ITEM_DETAIL_TABS);

function WorkItemDetailFound({ model }: { model: WorkItemDetailModel }) {
  const { identity } = model;
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Work queues", href: "/work-queues" },
    {
      label: identity.departmentName,
      href: `/work-queues/${identity.departmentId}`,
    },
    { label: identity.workItemId, current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: WorkItemDetailTab =
    rawTab && TAB_SET.has(rawTab) ? (rawTab as WorkItemDetailTab) : "overview";

  const setTab = React.useCallback(
    (tab: WorkItemDetailTab) => {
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
    { value: "relationships" as const, label: "Relationships" },
    { value: "result" as const, label: "Result context" },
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
          <Link to="/work-queues" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            View unified queue
          </Link>
          <Link
            to={`/work-queues/${identity.departmentId}`}
            className={BACK_LINK}
          >
            View department queue
          </Link>
        </div>

        <PageHeader
          eyebrow="Work item"
          title={identity.workItemId}
          description={`${identity.testCode} · ${identity.testName}`}
          status={
            <div className="flex flex-wrap items-center gap-2">
              <WorkflowStatusBadge
                workflow="workItem"
                status={identity.status}
              />
              <PriorityBadge priority={identity.priority} />
              <OperationalExceptionBadge
                exception={identity.operationalException}
              />
              <Badge tone="brand" withDot>
                {model.meta.dataContextLabel}
              </Badge>
            </div>
          }
          className="pb-0"
        />
      </div>

      <Tabs
        idBase="work-item-detail"
        label="Work item detail sections"
        tabs={tabs}
        value={activeTab}
        onValueChange={setTab}
      />

      <TabPanel
        idBase="work-item-detail"
        value="overview"
        active={activeTab === "overview"}
      >
        <WorkItemOverview model={model} />
      </TabPanel>
      <TabPanel
        idBase="work-item-detail"
        value="relationships"
        active={activeTab === "relationships"}
      >
        <WorkItemRelationships model={model} />
      </TabPanel>
      <TabPanel
        idBase="work-item-detail"
        value="result"
        active={activeTab === "result"}
      >
        <WorkItemResultContext
          result={model.result}
          workItemId={identity.workItemId}
        />
      </TabPanel>
      <TabPanel
        idBase="work-item-detail"
        value="activity"
        active={activeTab === "activity"}
      >
        <WorkItemActivityTimeline events={model.activity} />
      </TabPanel>
    </div>
  );
}

function WorkItemNotFound() {
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Work queues", href: "/work-queues" },
    { label: "Work item not found", current: true },
  ]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        eyebrow="Work item"
        title="Work item not found"
        description="The requested fictional work item is not available."
      />
      <Link to="/work-queues" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        View unified queue
      </Link>
    </div>
  );
}

/** Catches a model-construction failure (broken relationship) — safe, stack-free. */
class WorkItemDetailErrorBoundary extends React.Component<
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
              title="Work item details are unavailable"
              description="This work item could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/work-queues" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            View unified queue
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface WorkItemDetailsPageProps {
  /**
   * Resolves a work item's detail lookup by id. Defaults to the Northstar demo
   * adapter — the only place that reaches demo data. Injectable for tests.
   */
  buildLookup?: (workItemId: string) => WorkItemDetailLookup;
}

/**
 * Work-item details route (`/work-queues/items/:workItemId`). Read-only: a
 * not-found result renders a safe not-found state; a broken required relationship
 * throws and is caught by the error boundary; a found work item renders the
 * identity header + tabbed body. No status transitions, assignment, result entry,
 * instrument controls, or mutation.
 */
export function WorkItemDetailsPage({
  buildLookup = buildDemoWorkItemDetailLookup,
}: WorkItemDetailsPageProps = {}) {
  return (
    <WorkItemDetailErrorBoundary>
      <WorkItemDetailBuilder buildLookup={buildLookup} />
    </WorkItemDetailErrorBoundary>
  );
}

function WorkItemDetailBuilder({
  buildLookup,
}: {
  buildLookup: (workItemId: string) => WorkItemDetailLookup;
}) {
  const { workItemId } = useParams();
  const lookup = React.useMemo(
    () => buildLookup(workItemId ?? ""),
    [buildLookup, workItemId],
  );
  if (lookup.kind === "not-found") return <WorkItemNotFound />;
  return <WorkItemDetailFound model={lookup.model} />;
}
