import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { WorkQueueSummary } from "./WorkQueueSummary.js";
import { WorkQueueFilterBar } from "./WorkQueueFilterBar.js";
import { WorkQueueTable } from "./WorkQueueTable.js";
import {
  buildDemoWorkQueueModel,
  applyWorkQueueFilters,
  countActiveWorkQueueFilters,
  parseWorkQueueFilters,
  serializeWorkQueueFilters,
  summarizeActiveWorkQueueFilters,
  summarizeWorkQueue,
} from "../model/index.js";
import type { WorkQueueFilters, WorkQueueModel } from "../model/types.js";

/** The filter params this screen owns in the URL. */
const FILTER_PARAM_KEYS = [
  "q",
  "status",
  "department",
  "priority",
  "exception",
  "equipment",
  "result",
] as const;

function WorkQueuesContent({ model }: { model: WorkQueueModel }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const validDepartmentIds = React.useMemo(
    () => new Set(model.departments.map((d) => d.id)),
    [model.departments],
  );

  // The URL is the single source of truth for filter state.
  const filters = React.useMemo(
    () => parseWorkQueueFilters(searchParams, validDepartmentIds),
    [searchParams, validDepartmentIds],
  );

  const setFilters = React.useCallback(
    (next: WorkQueueFilters, opts?: { replace?: boolean }) => {
      const serialized = serializeWorkQueueFilters(next);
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
        department: "all",
        priority: "all",
        exception: "all",
        equipment: "all",
        result: "all",
      }),
    [setFilters],
  );

  const filteredRows = React.useMemo(
    () => applyWorkQueueFilters(model.rows, filters),
    [model.rows, filters],
  );
  const activeCount = countActiveWorkQueueFilters(filters);
  const summary = summarizeWorkQueue(model, filteredRows, activeCount > 0);
  const departmentName = model.departments.find(
    (d) => d.id === filters.department,
  )?.name;
  const resetSignal = JSON.stringify(serializeWorkQueueFilters(filters));

  return (
    <>
      <PageHeader
        eyebrow="Laboratory operations"
        title="Work queues"
        description="Review fictional laboratory work items across departments, priorities, and stored workflow states."
        status={
          <Badge tone="brand" withDot>
            {model.meta.dataContextLabel}
          </Badge>
        }
      />

      <WorkQueueSummary summary={summary} />

      <WorkQueueFilterBar
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        departments={model.departments}
        activeCount={activeCount}
        activeSummary={summarizeActiveWorkQueueFilters(filters, departmentName)}
        resultCount={`${filteredRows.length} of ${model.rows.length} work items`}
      />

      <WorkQueueTable
        rows={filteredRows}
        isFiltered={activeCount > 0}
        resetSignal={resetSignal}
        onClearFilters={clearAll}
      />
    </>
  );
}

/** Catches a model-construction failure and shows a safe, stack-free state. */
class WorkQueuesErrorBoundary extends React.Component<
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
            title="Work queues are unavailable"
            description="The work queue could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export interface WorkQueuesPageProps {
  /**
   * Builds the work-queue model. Defaults to the Northstar demo adapter — the
   * only place that reaches demo data. Injectable for tests.
   */
  buildModel?: () => WorkQueueModel;
}

/**
 * Unified work queue route (`/work-queues`). Builds the model once at this
 * boundary and passes narrow view-model slices to presentational children.
 * Filter state lives in the URL. Read-only — no transitions, assignment, or
 * mutation.
 */
export function WorkQueuesPage({
  buildModel = buildDemoWorkQueueModel,
}: WorkQueuesPageProps = {}) {
  return (
    <WorkQueuesErrorBoundary>
      <WorkQueuesBuilder buildModel={buildModel} />
    </WorkQueuesErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function WorkQueuesBuilder({
  buildModel,
}: {
  buildModel: () => WorkQueueModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <WorkQueuesContent model={model} />;
}
