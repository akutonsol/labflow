import * as React from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { AccessioningFilters } from "./AccessioningFilters.js";
import { AccessioningQueue } from "./AccessioningQueue.js";
import { SelectedSpecimenPanel } from "./SelectedSpecimenPanel.js";
import {
  buildDemoAccessioningModel,
  applyAccessioningFilters,
  countActiveAccessioningFilters,
  parseAccessioningFilters,
  parseSelectedSpecimen,
  serializeAccessioningFilters,
  summarizeActiveAccessioningFilters,
  type AccessioningFilters as Filters,
  type AccessioningModel,
} from "../model/index.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The four filter params this screen owns (selection is a separate param). */
const FILTER_PARAM_KEYS = ["q", "queue", "priority", "department"] as const;

function AccessioningContent({ model }: { model: AccessioningModel }) {
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Specimens", href: "/specimens" },
    { label: "Accessioning", current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const validDepartmentIds = React.useMemo(
    () => new Set(model.departments.map((d) => d.id)),
    [model.departments],
  );
  const validSpecimenIds = React.useMemo(
    () => new Set(model.rows.map((r) => r.specimenId)),
    [model.rows],
  );

  // The URL is the single source of truth for filters + selection.
  const filters = React.useMemo(
    () => parseAccessioningFilters(searchParams, validDepartmentIds),
    [searchParams, validDepartmentIds],
  );
  const selectedId = parseSelectedSpecimen(
    searchParams.get("specimen"),
    validSpecimenIds,
  );

  const setFilters = React.useCallback(
    (next: Filters, opts?: { replace?: boolean }) => {
      const serialized = serializeAccessioningFilters(next);
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          for (const key of FILTER_PARAM_KEYS) p.delete(key); // preserve specimen/others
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
        queue: "all",
        priority: "all",
        department: "all",
      }),
    [setFilters],
  );

  const selectSpecimen = React.useCallback(
    (specimenId: string) => {
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        p.set("specimen", specimenId);
        return p;
      });
    },
    [setSearchParams],
  );

  const filteredRows = React.useMemo(
    () => applyAccessioningFilters(model.rows, filters),
    [model.rows, filters],
  );
  const activeCount = countActiveAccessioningFilters(filters);
  // Selection is resolved against the full model, so it survives filter changes.
  const selectedRow =
    model.rows.find((r) => r.specimenId === selectedId) ?? null;
  const departmentName = model.departments.find(
    (d) => d.id === filters.department,
  )?.name;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <Link to="/specimens" className={BACK_LINK}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to specimens
        </Link>
        <PageHeader
          eyebrow="Specimen operations"
          title="Accessioning workspace"
          description="Find an incoming fictional specimen, review its stored order and specimen information, and step through a presentation-only accessioning demonstration."
          status={
            <Badge tone="brand" withDot>
              {model.meta.dataContextLabel}
            </Badge>
          }
          className="pb-0"
        />
      </div>

      <div className="flex items-start gap-2 rounded-card border border-info-subtle bg-info-subtle px-4 py-3 text-sm text-info">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          This frontend demonstration does not update specimen records, create
          accession numbers, print labels, or send data.
        </p>
      </div>

      <AccessioningFilters
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        departments={model.departments}
        activeCount={activeCount}
        activeSummary={summarizeActiveAccessioningFilters(
          filters,
          departmentName,
        )}
        resultCount={`${filteredRows.length} of ${model.rows.length} in queue`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <h2 className="sr-only">Specimen queue</h2>
          <AccessioningQueue
            rows={filteredRows}
            selectedId={selectedId}
            onSelect={selectSpecimen}
            isSourceEmpty={model.rows.length === 0}
            isFiltered={activeCount > 0}
            onClearFilters={clearAll}
          />
        </div>
        <div className="min-w-0">
          <SelectedSpecimenPanel
            key={selectedRow?.specimenId ?? "none"}
            row={selectedRow}
            departments={model.departments}
            onViewList={() => navigate("/specimens")}
          />
        </div>
      </div>
    </div>
  );
}

/** Catches a model-construction failure — safe, stack-free. */
class AccessioningErrorBoundary extends React.Component<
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
              title="Accessioning workspace is unavailable"
              description="The queue could not be prepared from the demonstration data. Please try again later."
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

export interface AccessioningPageProps {
  /** Builds the accessioning model. Defaults to the demo adapter. Injectable for tests. */
  buildModel?: () => AccessioningModel;
}

/**
 * Accessioning workspace route (`/specimens/accessioning`). A frontend-only
 * demonstration: a queue + a selected-specimen workspace with a local,
 * non-persistent form. The model is built once at this boundary; filter and
 * selection state live in the URL. Nothing is accessioned, transitioned, or
 * persisted.
 */
export function AccessioningPage({
  buildModel = buildDemoAccessioningModel,
}: AccessioningPageProps = {}) {
  return (
    <AccessioningErrorBoundary>
      <AccessioningBuilder buildModel={buildModel} />
    </AccessioningErrorBoundary>
  );
}

function AccessioningBuilder({
  buildModel,
}: {
  buildModel: () => AccessioningModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <AccessioningContent model={model} />;
}
