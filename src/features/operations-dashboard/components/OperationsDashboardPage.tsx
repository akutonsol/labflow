import * as React from "react";
import { PageHeader } from "../../../components/layout/index.js";
import { Badge } from "../../../components/ui/index.js";
import { DateTimeText } from "../../../components/display/index.js";
import { DashboardErrorBoundary } from "./DashboardDataContext.js";
import { DashboardKpiCard } from "./DashboardKpiCard.js";
import { TurnaroundTrendChart } from "./TurnaroundTrendChart.js";
import { SpecimensByDepartmentChart } from "./SpecimensByDepartmentChart.js";
import { WorkStatusChart } from "./WorkStatusChart.js";
import { PriorityWorkQueue } from "./PriorityWorkQueue.js";
import { RecentSpecimenActivity } from "./RecentSpecimenActivity.js";
import { EquipmentAttention } from "./EquipmentAttention.js";
import { ExceptionAttentionFeed } from "./ExceptionAttentionFeed.js";
import { buildDemoOperationsDashboardModel } from "../model/demoAdapter.js";
import type { OperationsDashboardModel } from "../model/types.js";
import { formatCount, formatDuration, formatSignedPercent } from "./format.js";

/** Map the KPI model to restrained card props (formatting only, no aggregation). */
function kpiCards(model: OperationsDashboardModel) {
  const k = model.kpis;
  const received = k.specimensReceivedToday;
  const pending = k.pendingAccessioning;
  const active = k.activeWorkItems;
  const review = k.awaitingResultReview;
  const tat = k.turnaroundCompliance;

  return [
    {
      label: received.label,
      value: formatCount(received.value),
      unit: received.unit ?? undefined,
      tone: received.tone,
      trend: received.comparison?.direction,
      trendLabel: received.comparison
        ? `${formatSignedPercent(received.comparison.changePercent)} vs. previous day (${received.comparison.previousValue})`
        : undefined,
    },
    {
      label: pending.label,
      value: formatCount(pending.value),
      unit: pending.unit ?? undefined,
      tone: pending.tone,
      context:
        pending.oldestWaitingMinutes !== null
          ? `Oldest waiting ${formatDuration(pending.oldestWaitingMinutes)}`
          : undefined,
    },
    {
      label: active.label,
      value: formatCount(active.value),
      unit: active.unit ?? undefined,
      tone: active.tone,
      attentionLabel: `${active.overdueCount} overdue · ${active.blockedCount} blocked`,
      attentionTone: active.tone,
    },
    {
      label: review.label,
      value: formatCount(review.value),
      unit: review.unit ?? undefined,
      tone: review.tone,
      context:
        review.urgentCount > 0
          ? `${review.urgentCount} urgent or STAT`
          : undefined,
    },
    {
      label: tat.label,
      value: formatCount(tat.value),
      unit: tat.unit ?? undefined,
      tone: tat.tone,
      context: `${tat.numerator} of ${tat.denominator} within target · Trailing ${model.meta.window.days} days`,
    },
  ];
}

function DashboardContent({ model }: { model: OperationsDashboardModel }) {
  const cards = kpiCards(model);
  const { meta, attention, visualizations } = model;

  return (
    <>
      <PageHeader
        eyebrow={meta.facilityName}
        title="Operations overview"
        description="A concise view of current laboratory activity, turnaround performance, and operational attention across Northstar Diagnostics."
        status={
          <Badge tone="brand" withDot>
            {meta.dataContextLabel}
          </Badge>
        }
      />

      <p className="-mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-subtle">
        <span>As of</span>
        {/* Use the fully-offset `now` instant (not the date-only `today`) so the
            timezone-explicit formatter shows the demo date without shifting. */}
        <DateTimeText
          value={meta.now}
          mode="date"
          size="sm"
          className="text-fg-muted"
        />
        <span aria-hidden="true">·</span>
        <DateTimeText
          value={meta.now}
          mode="time"
          size="sm"
          className="text-fg-muted"
        />
        <span aria-hidden="true">·</span>
        <span>Central Time</span>
      </p>

      {/* KPI grid: 1 → 2 → 3 → 5 columns as width allows. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((card) => (
          <DashboardKpiCard key={card.label} {...card} />
        ))}
      </div>

      {/* 12-column operational grid. DOM order matches the mobile reading
          priority (attention → queue → charts → context); desktop pairs them
          via column spans, so DOM and visual order stay in sync. */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="grid min-w-0 lg:col-span-5">
          <ExceptionAttentionFeed list={attention.criticalExceptions} />
        </div>
        <div className="grid min-w-0 lg:col-span-7">
          <PriorityWorkQueue
            list={attention.priorityWorkQueue}
            activeTotal={model.kpis.activeWorkItems.value}
          />
        </div>
        <div className="grid min-w-0 lg:col-span-8">
          <TurnaroundTrendChart series={visualizations.turnaroundTrend} />
        </div>
        <div className="grid min-w-0 lg:col-span-4">
          <WorkStatusChart series={visualizations.workItemStatusDistribution} />
        </div>
        <div className="grid min-w-0 lg:col-span-7">
          <SpecimensByDepartmentChart
            series={visualizations.specimensByDepartment}
          />
        </div>
        <div className="grid min-w-0 lg:col-span-5">
          <EquipmentAttention list={attention.equipmentAttention} />
        </div>
        <div className="grid min-w-0 lg:col-span-12">
          <RecentSpecimenActivity list={attention.recentSpecimenActivity} />
        </div>
      </div>
    </>
  );
}

export interface OperationsDashboardPageProps {
  /**
   * Builds the dashboard model. Defaults to the Northstar demo adapter — the
   * single boundary that reaches the demo data. Injectable for tests (e.g. an
   * empty model, or one that throws to exercise the safe error state).
   */
  buildModel?: () => OperationsDashboardModel;
}

/**
 * Operations Overview dashboard route. Builds the Phase 2A model once at this
 * boundary and passes narrow view-model slices to restrained, presentational
 * children. A construction failure is caught by the error boundary and shown as
 * a safe error state (never a stack trace).
 */
export function OperationsDashboardPage({
  buildModel = buildDemoOperationsDashboardModel,
}: OperationsDashboardPageProps = {}) {
  return (
    <DashboardErrorBoundary>
      <DashboardBuilder buildModel={buildModel} />
    </DashboardErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function DashboardBuilder({
  buildModel,
}: {
  buildModel: () => OperationsDashboardModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <DashboardContent model={model} />;
}
