import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { QualityControlRunsSummary } from "./QualityControlRunsSummary.js";
import { QualityControlRunsFilterBar } from "./QualityControlRunsFilterBar.js";
import { QualityControlRunsTable } from "./QualityControlRunsTable.js";
import {
  buildDemoQualityControlRunsModel,
  applyQcRunsFilters,
  countActiveQcRunsFilters,
  parseQcRunsFilters,
  serializeQcRunsFilters,
  summarizeActiveQcRunsFilters,
  summarizeQcRuns,
  type QcRunsFilters,
  type QualityControlRunsModel,
} from "../model/index.js";

/** The filter params this screen owns in the URL. */
const FILTER_PARAM_KEYS = [
  "q",
  "status",
  "department",
  "test",
  "equipment",
  "lot",
  "attention",
] as const;

const EMPTY: QcRunsFilters = {
  search: "",
  status: "all",
  department: "all",
  test: "all",
  equipment: "all",
  lot: "all",
  attention: "all",
};

function QualityControlRunsContent({
  model,
}: {
  model: QualityControlRunsModel;
}) {
  useSetBreadcrumbs([
    { label: "Laboratory operations" },
    { label: "Quality control", href: "/quality-control" },
    { label: "QC runs", current: true },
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

  // The URL is the single source of truth for filter state.
  const filters = React.useMemo(
    () => parseQcRunsFilters(searchParams, valid),
    [searchParams, valid],
  );

  const setFilters = React.useCallback(
    (next: QcRunsFilters, opts?: { replace?: boolean }) => {
      const serialized = serializeQcRunsFilters(next);
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          for (const key of FILTER_PARAM_KEYS) p.delete(key); // preserve others
          for (const [k, v] of Object.entries(serialized)) p.set(k, v);
          return p;
        },
        { replace: opts?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  const clearAll = React.useCallback(() => setFilters(EMPTY), [setFilters]);

  const filteredRows = React.useMemo(
    () => applyQcRunsFilters(model.rows, filters),
    [model.rows, filters],
  );
  const activeCount = countActiveQcRunsFilters(filters);
  const summary = summarizeQcRuns(model, filteredRows, activeCount > 0);
  const resetSignal = JSON.stringify(serializeQcRunsFilters(filters));

  const labelFor = (
    options: readonly { id: string; label: string }[],
    id: string,
  ) => options.find((o) => o.id === id)?.label;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        eyebrow="Quality control"
        title="QC runs"
        description="Browse fictional quality-control runs and their stored workflow context."
        status={
          <Badge tone="brand" withDot>
            {model.meta.dataContextLabel}
          </Badge>
        }
        secondaryActions={
          <Link
            to="/quality-control"
            className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Quality Control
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
          QC statuses and measurements shown here are stored fictional values.
          LabFlow does not calculate control limits, evaluate QC rules, or
          authorize patient testing.
        </p>
      </div>

      <QualityControlRunsSummary summary={summary} />

      <QualityControlRunsFilterBar
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        departments={model.departments}
        tests={model.tests}
        equipment={model.equipment}
        controlLots={model.controlLots}
        activeCount={activeCount}
        activeSummary={summarizeActiveQcRunsFilters(filters, {
          department: labelFor(model.departments, filters.department),
          test: labelFor(model.tests, filters.test),
          equipment: labelFor(model.equipment, filters.equipment),
          lot: labelFor(model.controlLots, filters.lot),
        })}
        resultCount={`${filteredRows.length} of ${model.rows.length} QC runs`}
      />

      <QualityControlRunsTable
        rows={filteredRows}
        isFiltered={activeCount > 0}
        resetSignal={resetSignal}
        onClearFilters={clearAll}
      />
    </div>
  );
}

/** Catches a model-construction failure and shows a safe, stack-free state. */
class QualityControlRunsErrorBoundary extends React.Component<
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
            title="QC runs are unavailable"
            description="The quality-control runs registry could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export interface QualityControlRunsPageProps {
  /**
   * Builds the QC runs model. Defaults to the Northstar demo adapter — the only
   * place that reaches demo data. Injectable for tests.
   */
  buildModel?: () => QualityControlRunsModel;
}

/**
 * QC Runs Registry route (`/quality-control/runs`). A read-only projection of all
 * stored fictional QC runs and their stored workflow context. Builds the model
 * once at this boundary and passes narrow view-model slices to presentational
 * children. Filter state lives in the URL. Read-only — no QC evaluation, approval,
 * rerun, review acknowledgment, equipment/lot control, or mutation.
 */
export function QualityControlRunsPage({
  buildModel = buildDemoQualityControlRunsModel,
}: QualityControlRunsPageProps = {}) {
  return (
    <QualityControlRunsErrorBoundary>
      <QualityControlRunsBuilder buildModel={buildModel} />
    </QualityControlRunsErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function QualityControlRunsBuilder({
  buildModel,
}: {
  buildModel: () => QualityControlRunsModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <QualityControlRunsContent model={model} />;
}
