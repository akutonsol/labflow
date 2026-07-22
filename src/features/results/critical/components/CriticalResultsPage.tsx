import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { CriticalResultsFilters } from "./CriticalResultsFilters.js";
import { CriticalResultsQueue } from "./CriticalResultsQueue.js";
import { CriticalResultPanel } from "./CriticalResultPanel.js";
import {
  buildDemoCriticalResultsModel,
  applyCriticalFilters,
  countActiveCriticalFilters,
  parseCriticalFilters,
  parseSelectedCriticalResult,
  serializeCriticalFilters,
  summarizeActiveCriticalFilters,
  type CriticalResultsFilters as Filters,
  type CriticalResultsModel,
} from "../model/index.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The filter params this screen owns (selection `result` is separate). */
const FILTER_PARAM_KEYS = ["interpretation", "department", "status"] as const;

function CriticalResultsContent({ model }: { model: CriticalResultsModel }) {
  useSetBreadcrumbs([
    { label: "Laboratory records" },
    { label: "Results", href: "/results" },
    { label: "Critical results", current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();

  const validDepartmentIds = React.useMemo(
    () => new Set(model.departments.map((d) => d.id)),
    [model.departments],
  );
  const validResultIds = React.useMemo(
    () => new Set(model.rows.map((r) => r.resultId)),
    [model.rows],
  );

  const filters = React.useMemo(
    () => parseCriticalFilters(searchParams, validDepartmentIds),
    [searchParams, validDepartmentIds],
  );
  const selectedId = parseSelectedCriticalResult(
    searchParams.get("result"),
    validResultIds,
  );

  const setFilters = React.useCallback(
    (next: Filters) => {
      const serialized = serializeCriticalFilters(next);
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        for (const key of FILTER_PARAM_KEYS) p.delete(key); // preserve result/others
        for (const [k, v] of Object.entries(serialized)) p.set(k, v);
        return p;
      });
    },
    [setSearchParams],
  );

  const clearAll = React.useCallback(
    () =>
      setFilters({ interpretation: "all", department: "all", status: "all" }),
    [setFilters],
  );

  const selectResult = React.useCallback(
    (resultId: string) => {
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        p.set("result", resultId);
        return p;
      });
    },
    [setSearchParams],
  );

  const filteredRows = React.useMemo(
    () => applyCriticalFilters(model.rows, filters),
    [model.rows, filters],
  );
  const activeCount = countActiveCriticalFilters(filters);
  // Selection is resolved against the full model, so it survives filter changes.
  const selectedRow = model.rows.find((r) => r.resultId === selectedId) ?? null;
  const departmentName = model.departments.find(
    (d) => d.id === filters.department,
  )?.name;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <Link to="/results" className={BACK_LINK}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Results
        </Link>
        <PageHeader
          eyebrow="Laboratory records"
          title="Critical results"
          description="Review fictional result records carrying stored critical-low or critical-high interpretation labels."
          status={
            <Badge tone="brand" withDot>
              {model.meta.dataContextLabel}
            </Badge>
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
          These records are fictional interface examples. LabFlow does not
          monitor critical results, notify recipients, record acknowledgments,
          or provide clinical decision support.
        </p>
      </div>

      <CriticalResultsFilters
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        departments={model.departments}
        activeCount={activeCount}
        activeSummary={summarizeActiveCriticalFilters(filters, departmentName)}
      />

      <p className="text-sm text-fg-muted" aria-live="polite">
        <span className="font-numeric tabular-nums text-fg">
          {filteredRows.length}
        </span>{" "}
        of {model.rows.length} critical results
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <h2 className="sr-only">Critical results list</h2>
          <CriticalResultsQueue
            rows={filteredRows}
            selectedId={selectedId}
            onSelect={selectResult}
            isSourceEmpty={model.rows.length === 0}
            isFiltered={activeCount > 0}
            onClearFilters={clearAll}
          />
        </div>
        <div className="min-w-0">
          <CriticalResultPanel
            key={selectedRow?.resultId ?? "none"}
            row={selectedRow}
          />
        </div>
      </div>
    </div>
  );
}

/** Catches a model-construction failure — safe, stack-free. */
class CriticalResultsErrorBoundary extends React.Component<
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
              title="Critical results are unavailable"
              description="The critical results could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/results" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Results
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface CriticalResultsPageProps {
  /** Builds the critical-results model. Defaults to the demo adapter. Injectable for tests. */
  buildModel?: () => CriticalResultsModel;
}

/**
 * Critical Results workspace route (`/results/critical`). A read-only master-detail
 * view of the fictional results with a stored critical-low/high interpretation,
 * plus a presentation-only acknowledgment demonstration. It acknowledges, notifies,
 * records, and persists nothing. Filter + selection state live in the URL.
 */
export function CriticalResultsPage({
  buildModel = buildDemoCriticalResultsModel,
}: CriticalResultsPageProps = {}) {
  return (
    <CriticalResultsErrorBoundary>
      <CriticalResultsBuilder buildModel={buildModel} />
    </CriticalResultsErrorBoundary>
  );
}

function CriticalResultsBuilder({
  buildModel,
}: {
  buildModel: () => CriticalResultsModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <CriticalResultsContent model={model} />;
}
