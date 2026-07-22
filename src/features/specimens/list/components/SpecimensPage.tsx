import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ClipboardCheck } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { SpecimenSummary } from "./SpecimenSummary.js";
import { SpecimenFilterBar } from "./SpecimenFilterBar.js";
import { SpecimenTable } from "./SpecimenTable.js";
import {
  buildDemoSpecimenListModel,
  applySpecimenFilters,
  countActiveSpecimenFilters,
  parseSpecimenFilters,
  serializeSpecimenFilters,
  summarizeActiveSpecimenFilters,
  summarizeSpecimens,
} from "../model/index.js";
import type { SpecimenListFilters, SpecimenListModel } from "../model/types.js";

/** The five filter params this screen owns in the URL. */
const FILTER_PARAM_KEYS = [
  "q",
  "status",
  "department",
  "integrity",
  "priority",
] as const;

function SpecimensContent({ model }: { model: SpecimenListModel }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const validDepartmentIds = React.useMemo(
    () => new Set(model.departments.map((d) => d.id)),
    [model.departments],
  );

  // The URL is the single source of truth for filter state.
  const filters = React.useMemo(
    () => parseSpecimenFilters(searchParams, validDepartmentIds),
    [searchParams, validDepartmentIds],
  );

  const setFilters = React.useCallback(
    (next: SpecimenListFilters, opts?: { replace?: boolean }) => {
      const serialized = serializeSpecimenFilters(next);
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
        integrity: "all",
        priority: "all",
      }),
    [setFilters],
  );

  const filteredRows = React.useMemo(
    () => applySpecimenFilters(model.rows, filters),
    [model.rows, filters],
  );
  const activeCount = countActiveSpecimenFilters(filters);
  const summary = summarizeSpecimens(model, filteredRows, activeCount > 0);
  const departmentName = model.departments.find(
    (d) => d.id === filters.department,
  )?.name;
  const resetSignal = JSON.stringify(serializeSpecimenFilters(filters));

  return (
    <>
      <PageHeader
        eyebrow="Laboratory operations"
        title="Specimens"
        description="This screen tracks fictional specimens from collection through accessioning, processing and completion across departments and collection sites."
        status={
          <Badge tone="brand" withDot>
            {model.meta.dataContextLabel}
          </Badge>
        }
        primaryAction={
          <Link
            to="/specimens/accessioning"
            className="inline-flex h-10 items-center gap-1.5 rounded-control bg-brand px-4 text-sm font-medium text-fg-on-brand transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
          >
            <ClipboardCheck className="size-4" aria-hidden="true" />
            Open accessioning workspace
          </Link>
        }
      />

      <SpecimenSummary summary={summary} />

      <SpecimenFilterBar
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        departments={model.departments}
        activeCount={activeCount}
        activeSummary={summarizeActiveSpecimenFilters(filters, departmentName)}
        resultCount={`${filteredRows.length} of ${model.rows.length} specimens`}
      />

      <SpecimenTable
        rows={filteredRows}
        isFiltered={activeCount > 0}
        resetSignal={resetSignal}
        onClearFilters={clearAll}
      />
    </>
  );
}

/** Catches a model-construction failure and shows a safe, stack-free state. */
class SpecimensErrorBoundary extends React.Component<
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
            title="Specimens are unavailable"
            description="The specimen list could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export interface SpecimensPageProps {
  /**
   * Builds the specimen-list model. Defaults to the Northstar demo adapter — the
   * only place that reaches demo data. Injectable for tests.
   */
  buildModel?: () => SpecimenListModel;
}

/**
 * Specimen list route (`/specimens`). Builds the model once at this boundary and
 * passes narrow view-model slices to presentational children. Filter state lives
 * in the URL. Read-only — no accessioning, transitions, or mutation.
 */
export function SpecimensPage({
  buildModel = buildDemoSpecimenListModel,
}: SpecimensPageProps = {}) {
  return (
    <SpecimensErrorBoundary>
      <SpecimensBuilder buildModel={buildModel} />
    </SpecimensErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function SpecimensBuilder({
  buildModel,
}: {
  buildModel: () => SpecimenListModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <SpecimensContent model={model} />;
}
