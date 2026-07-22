import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { TriangleAlert } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { ResultDemoNotice } from "./ResultDemoNotice.js";
import { ResultsSummary } from "./ResultsSummary.js";
import { ResultsFilterBar } from "./ResultsFilterBar.js";
import { ResultsTable } from "./ResultsTable.js";
import {
  buildDemoResultsListModel,
  applyResultsFilters,
  countActiveResultsFilters,
  parseResultsFilters,
  serializeResultsFilters,
  summarizeActiveResultsFilters,
  summarizeResults,
} from "../model/index.js";
import type { ResultsFilters, ResultsListModel } from "../model/index.js";

/** The filter params this screen owns in the URL. */
const FILTER_PARAM_KEYS = [
  "q",
  "status",
  "interpretation",
  "department",
  "priority",
  "kind",
] as const;

function ResultsContent({ model }: { model: ResultsListModel }) {
  useSetBreadcrumbs([
    { label: "Laboratory records" },
    { label: "Results", current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();

  const validDepartmentIds = React.useMemo(
    () => new Set(model.departments.map((d) => d.id)),
    [model.departments],
  );

  // The URL is the single source of truth for filter state.
  const filters = React.useMemo(
    () => parseResultsFilters(searchParams, validDepartmentIds),
    [searchParams, validDepartmentIds],
  );

  const setFilters = React.useCallback(
    (next: ResultsFilters, opts?: { replace?: boolean }) => {
      const serialized = serializeResultsFilters(next);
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

  const clearAll = React.useCallback(
    () =>
      setFilters({
        search: "",
        status: "all",
        interpretation: "all",
        department: "all",
        priority: "all",
        kind: "all",
      }),
    [setFilters],
  );

  const filteredRows = React.useMemo(
    () => applyResultsFilters(model.rows, filters),
    [model.rows, filters],
  );
  const activeCount = countActiveResultsFilters(filters);
  const summary = summarizeResults(model, filteredRows, activeCount > 0);
  const departmentName = model.departments.find(
    (d) => d.id === filters.department,
  )?.name;
  const resetSignal = JSON.stringify(serializeResultsFilters(filters));

  return (
    <>
      <PageHeader
        eyebrow="Laboratory records"
        title="Results"
        description="Review structured fictional result records, workflow states, and related laboratory context."
        status={
          <Badge tone="brand" withDot>
            {model.meta.dataContextLabel}
          </Badge>
        }
        secondaryActions={
          <Link
            to="/results/critical"
            className="inline-flex items-center gap-1.5 rounded-control border border-border bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <TriangleAlert className="size-4" aria-hidden="true" />
            View critical results
          </Link>
        }
      />

      <ResultDemoNotice />

      <ResultsSummary summary={summary} />

      <ResultsFilterBar
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        departments={model.departments}
        activeCount={activeCount}
        activeSummary={summarizeActiveResultsFilters(filters, departmentName)}
        resultCount={`${filteredRows.length} of ${model.rows.length} results`}
      />

      <ResultsTable
        rows={filteredRows}
        isFiltered={activeCount > 0}
        resetSignal={resetSignal}
        onClearFilters={clearAll}
      />
    </>
  );
}

/** Catches a model-construction failure and shows a safe, stack-free state. */
class ResultsErrorBoundary extends React.Component<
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
            title="Results are unavailable"
            description="The results registry could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export interface ResultsPageProps {
  /**
   * Builds the results model. Defaults to the Northstar demo adapter — the only
   * place that reaches demo data. Injectable for tests.
   */
  buildModel?: () => ResultsListModel;
}

/**
 * Results Registry route (`/results`). The first LabFlow surface authorized to
 * display fictional result payloads. Builds the model once at this boundary and
 * passes narrow view-model slices to presentational children. Filter state lives
 * in the URL. Read-only — no entry, verification, release, amendment, or mutation.
 */
export function ResultsPage({
  buildModel = buildDemoResultsListModel,
}: ResultsPageProps = {}) {
  return (
    <ResultsErrorBoundary>
      <ResultsBuilder buildModel={buildModel} />
    </ResultsErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function ResultsBuilder({
  buildModel,
}: {
  buildModel: () => ResultsListModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <ResultsContent model={model} />;
}
