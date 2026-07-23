import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Info, TableProperties } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { QualityControlSummary } from "./QualityControlSummary.js";
import { QualityControlFilters } from "./QualityControlFilters.js";
import { QualityControlStatusChart } from "./QualityControlStatusChart.js";
import { QualityControlAttention } from "./QualityControlAttention.js";
import { QualityControlLots } from "./QualityControlLots.js";
import { RecentQualityControlRuns } from "./RecentQualityControlRuns.js";
import {
  buildDemoQualityControlOverviewModel,
  qcStatusCategories,
  applyQcFilters,
  countActiveQcFilters,
  parseQcFilters,
  serializeQcFilters,
  summarizeActiveQcFilters,
  summarizeQc,
  type QcFilters,
  type QualityControlOverviewModel,
} from "../model/index.js";

/** The filter params this screen owns in the URL. */
const FILTER_PARAM_KEYS = [
  "department",
  "status",
  "test",
  "equipment",
  "lot",
] as const;

function QualityControlContent({
  model,
}: {
  model: QualityControlOverviewModel;
}) {
  useSetBreadcrumbs([
    { label: "Laboratory operations" },
    { label: "Quality control", current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();

  const valid = React.useMemo(
    () => ({
      departments: new Set(model.departments.map((d) => d.id)),
      tests: new Set(model.tests.map((t) => t.id)),
      equipment: new Set(model.equipment.map((e) => e.id)),
      lots: new Set(model.controlLots.map((l) => l.id)),
    }),
    [model],
  );

  const filters = React.useMemo(
    () => parseQcFilters(searchParams, valid),
    [searchParams, valid],
  );

  const setFilters = React.useCallback(
    (next: QcFilters) => {
      const serialized = serializeQcFilters(next);
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        for (const key of FILTER_PARAM_KEYS) p.delete(key); // preserve others
        for (const [k, v] of Object.entries(serialized)) p.set(k, v);
        return p;
      });
    },
    [setSearchParams],
  );

  const clearAll = React.useCallback(
    () =>
      setFilters({
        department: "all",
        status: "all",
        test: "all",
        equipment: "all",
        lot: "all",
      }),
    [setFilters],
  );

  const filteredRuns = React.useMemo(
    () => applyQcFilters(model.runs, filters),
    [model.runs, filters],
  );
  const activeCount = countActiveQcFilters(filters);
  const summary = summarizeQc(model, filteredRuns, activeCount > 0);
  const categories = React.useMemo(
    () => qcStatusCategories(filteredRuns),
    [filteredRuns],
  );
  const labelFor = (
    options: readonly { id: string; label: string }[],
    id: string,
  ) => options.find((o) => o.id === id)?.label;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        eyebrow="Laboratory operations"
        title="Quality control"
        description="Review fictional quality-control runs, control lots, equipment context, and stored workflow states."
        status={
          <Badge tone="brand" withDot>
            {model.meta.dataContextLabel}
          </Badge>
        }
        secondaryActions={
          <Link
            to="/quality-control/runs"
            className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <TableProperties className="size-4" aria-hidden="true" />
            View QC runs
          </Link>
        }
      />

      <div
        role="note"
        className="flex items-start gap-3 rounded-card border border-border bg-surface-raised p-4"
      >
        <Info
          className="mt-0.5 size-4 shrink-0 text-fg-subtle"
          aria-hidden="true"
        />
        <p className="text-sm text-fg-muted">
          Quality-control records on this page are fictional interface examples.
          LabFlow does not evaluate control rules, authorize patient testing, or
          control laboratory equipment.
        </p>
      </div>

      <QualityControlSummary summary={summary} />

      <QualityControlFilters
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        departments={model.departments}
        tests={model.tests}
        equipment={model.equipment}
        controlLots={model.controlLots}
        activeCount={activeCount}
        activeSummary={summarizeActiveQcFilters(filters, {
          department: labelFor(model.departments, filters.department),
          test: labelFor(model.tests, filters.test),
          equipment: labelFor(model.equipment, filters.equipment),
          lot: labelFor(model.controlLots, filters.lot),
        })}
        resultCount={`${filteredRuns.length} of ${model.runs.length} QC runs`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <QualityControlStatusChart
          categories={categories}
          total={filteredRuns.length}
        />
        <QualityControlAttention runs={filteredRuns} />
      </div>

      <QualityControlLots lots={model.lots} />

      <RecentQualityControlRuns
        runs={filteredRuns}
        isFiltered={activeCount > 0}
        onClearFilters={clearAll}
      />
    </div>
  );
}

/** Catches a model-construction failure — safe, stack-free. */
class QualityControlErrorBoundary extends React.Component<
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
        <div className="rounded-card border border-border bg-surface">
          <ErrorState
            title="Quality-control data is unavailable"
            description="The quality-control overview could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export interface QualityControlOverviewPageProps {
  /**
   * Builds the QC overview model. Defaults to the Northstar demo adapter — the
   * only place that reaches demo data. Injectable for tests.
   */
  buildModel?: () => QualityControlOverviewModel;
}

/**
 * Quality Control overview route (`/quality-control`). A read-only projection of
 * stored fictional QC runs + control lots. Builds the model once at this boundary
 * and passes narrow view-model slices to presentational children. Filter state
 * lives in the URL. No QC evaluation, approval, equipment control, or mutation.
 */
export function QualityControlOverviewPage({
  buildModel = buildDemoQualityControlOverviewModel,
}: QualityControlOverviewPageProps = {}) {
  return (
    <QualityControlErrorBoundary>
      <QualityControlBuilder buildModel={buildModel} />
    </QualityControlErrorBoundary>
  );
}

function QualityControlBuilder({
  buildModel,
}: {
  buildModel: () => QualityControlOverviewModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <QualityControlContent model={model} />;
}
