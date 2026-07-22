import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge, DescriptionList } from "../../../../components/ui/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import {
  WorkQueueFilterBar,
  WorkQueueTable,
  applyWorkQueueFilters,
  countActiveWorkQueueFilters,
  parseWorkQueueFilters,
  serializeWorkQueueFilters,
  summarizeActiveWorkQueueFilters,
  type WorkQueueFilters,
} from "../../shared/index.js";
import { DepartmentQueueSummary } from "./DepartmentQueueSummary.js";
import {
  buildDemoDepartmentQueueLookup,
  summarizeDepartmentQueue,
} from "../model/index.js";
import type {
  DepartmentQueueLookup,
  DepartmentQueueModel,
} from "../model/types.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Department queues never filter by department (the route fixes it). */
const FILTER_PARAM_KEYS = [
  "q",
  "status",
  "priority",
  "exception",
  "equipment",
  "result",
] as const;

/** No selectable department here → parse with an empty valid-department set. */
const NO_DEPARTMENTS: ReadonlySet<string> = new Set();

function DepartmentQueueFound({ model }: { model: DepartmentQueueModel }) {
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Work queues", href: "/work-queues" },
    { label: model.departmentName, current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();

  const filters = React.useMemo(
    () => parseWorkQueueFilters(searchParams, NO_DEPARTMENTS),
    [searchParams],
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
  const summary = summarizeDepartmentQueue(
    model.rows,
    filteredRows.length,
    activeCount > 0,
  );
  const resetSignal = JSON.stringify(serializeWorkQueueFilters(filters));

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <Link to="/work-queues" className={BACK_LINK}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          View unified queue
        </Link>
        <PageHeader
          eyebrow="Department work queue"
          title={model.departmentName}
          description={`Fictional work items for ${model.departmentName} (${model.departmentCode}) at ${model.facilityName}.`}
          status={
            <Badge tone="brand" withDot>
              {model.meta.dataContextLabel}
            </Badge>
          }
        />
      </div>

      {/* Restrained department context (stored/counted facts only). */}
      <section
        aria-label="Department context"
        className="rounded-card border border-border bg-surface p-5 sm:p-6"
      >
        <h2 className="mb-3 text-sm font-semibold text-fg">
          Department context
        </h2>
        <DescriptionList
          columns={3}
          items={[
            { term: "Facility", children: model.facilityName },
            { term: "Department code", children: model.departmentCode },
            {
              term: "Tests represented",
              children: String(model.context.representedTestCount),
            },
            {
              term: "Equipment",
              children:
                model.context.equipment.length === 0 ? (
                  "None referenced"
                ) : (
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {model.context.equipment.map((e) => (
                      <span key={e.id} className="flex items-center gap-1.5">
                        <span>{e.name}</span>
                        <WorkflowStatusBadge
                          workflow="equipment"
                          status={e.status}
                        />
                      </span>
                    ))}
                  </span>
                ),
            },
            {
              term: "Unassigned equipment",
              children: String(model.context.unassignedEquipmentCount),
            },
          ]}
        />
      </section>

      <DepartmentQueueSummary summary={summary} />

      <WorkQueueFilterBar
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        activeCount={activeCount}
        activeSummary={summarizeActiveWorkQueueFilters(filters)}
        resultCount={`${filteredRows.length} of ${model.rows.length} work items`}
      />

      <WorkQueueTable
        rows={filteredRows}
        isFiltered={activeCount > 0}
        resetSignal={resetSignal}
        onClearFilters={clearAll}
        caption={`Work queue — ${model.departmentName}`}
        initialColumnVisibility={{ departmentName: false }}
        emptyTitle="No work items are available for this department"
        emptyDescription="This fictional department has no work items to display."
      />
    </div>
  );
}

function DepartmentNotFound({ departmentId }: { departmentId: string }) {
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Work queues", href: "/work-queues" },
    { label: "Department not found", current: true },
  ]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        eyebrow="Department work queue"
        title="Department not found"
        description={`No demonstration department matches "${departmentId}". It may have been mistyped.`}
      />
      <Link to="/work-queues" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        View unified queue
      </Link>
    </div>
  );
}

/** Catches a model-construction failure (broken relationship) — safe, stack-free. */
class DepartmentQueueErrorBoundary extends React.Component<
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
              title="Department work queue is unavailable"
              description="This department queue could not be prepared from the demonstration data. Please try again later."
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

export interface DepartmentQueuePageProps {
  /**
   * Resolves a department queue lookup by id. Defaults to the Northstar demo
   * adapter — the only place that reaches demo data. Injectable for tests.
   */
  buildLookup?: (departmentId: string) => DepartmentQueueLookup;
}

/**
 * Department work queue route (`/work-queues/:departmentId`). Read-only: an
 * unknown id renders a safe not-found state; a broken required relationship
 * throws and is caught by the error boundary; a known department renders its
 * scoped queue. No transitions, assignment, or mutation.
 */
export function DepartmentQueuePage({
  buildLookup = buildDemoDepartmentQueueLookup,
}: DepartmentQueuePageProps = {}) {
  return (
    <DepartmentQueueErrorBoundary>
      <DepartmentQueueBuilder buildLookup={buildLookup} />
    </DepartmentQueueErrorBoundary>
  );
}

function DepartmentQueueBuilder({
  buildLookup,
}: {
  buildLookup: (departmentId: string) => DepartmentQueueLookup;
}) {
  const { departmentId } = useParams();
  const lookup = React.useMemo(
    () => buildLookup(departmentId ?? ""),
    [buildLookup, departmentId],
  );
  if (lookup.kind === "not-found")
    return <DepartmentNotFound departmentId={lookup.departmentId} />;
  return <DepartmentQueueFound model={lookup.model} />;
}
