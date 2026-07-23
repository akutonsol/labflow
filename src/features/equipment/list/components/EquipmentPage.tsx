import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { Info } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { EquipmentSummary } from "./EquipmentSummary.js";
import { EquipmentFilterBar } from "./EquipmentFilterBar.js";
import { EquipmentTable } from "./EquipmentTable.js";
import {
  buildDemoEquipmentListModel,
  applyEquipmentFilters,
  countActiveEquipmentFilters,
  parseEquipmentFilters,
  serializeEquipmentFilters,
  summarizeActiveEquipmentFilters,
  summarizeEquipment,
  EMPTY_EQUIPMENT_FILTERS,
  type EquipmentFilters,
  type EquipmentListModel,
} from "../model/index.js";

/** The filter params this screen owns in the URL. */
const FILTER_PARAM_KEYS = [
  "q",
  "status",
  "department",
  "facility",
  "manufacturer",
  "maintenance",
  "qc",
] as const;

function EquipmentContent({ model }: { model: EquipmentListModel }) {
  useSetBreadcrumbs([
    { label: "Laboratory operations" },
    { label: "Equipment", current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();

  const valid = React.useMemo(
    () => ({
      departments: new Set(model.departments.map((d) => d.id)),
      facilities: new Set(model.facilities.map((f) => f.id)),
      manufacturers: new Set(model.manufacturers.map((m) => m.id)),
    }),
    [model],
  );

  const filters = React.useMemo(
    () => parseEquipmentFilters(searchParams, valid),
    [searchParams, valid],
  );

  const setFilters = React.useCallback(
    (next: EquipmentFilters, opts?: { replace?: boolean }) => {
      const serialized = serializeEquipmentFilters(next);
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
    () => setFilters(EMPTY_EQUIPMENT_FILTERS),
    [setFilters],
  );

  const filteredRows = React.useMemo(
    () => applyEquipmentFilters(model.rows, filters),
    [model.rows, filters],
  );
  const activeCount = countActiveEquipmentFilters(filters);
  const summary = summarizeEquipment(model, filteredRows, activeCount > 0);
  const resetSignal = JSON.stringify(serializeEquipmentFilters(filters));

  const labelFor = (
    options: readonly { id: string; label: string }[],
    id: string,
  ) => options.find((o) => o.id === id)?.label;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        eyebrow="Laboratory operations"
        title="Equipment"
        description="Browse fictional laboratory equipment, placement, stored statuses, and maintenance context."
        status={
          <Badge tone="brand" withDot>
            {model.meta.dataContextLabel}
          </Badge>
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
          Equipment records on this page are fictional interface examples.
          LabFlow does not connect to, monitor, control, calibrate, or determine
          the readiness of laboratory instruments.
        </p>
      </div>

      <EquipmentSummary summary={summary} />

      <EquipmentFilterBar
        filters={filters}
        onChange={setFilters}
        onClearAll={clearAll}
        departments={model.departments}
        facilities={model.facilities}
        manufacturers={model.manufacturers}
        activeCount={activeCount}
        activeSummary={summarizeActiveEquipmentFilters(filters, {
          department: labelFor(model.departments, filters.department),
          facility: labelFor(model.facilities, filters.facility),
        })}
        resultCount={`${filteredRows.length} of ${model.rows.length} equipment records`}
      />

      <EquipmentTable
        rows={filteredRows}
        isFiltered={activeCount > 0}
        resetSignal={resetSignal}
        onClearFilters={clearAll}
      />
    </div>
  );
}

/** Catches a model-construction failure and shows a safe, stack-free state. */
class EquipmentErrorBoundary extends React.Component<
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
            title="Equipment data is unavailable"
            description="The equipment registry could not be prepared from the demonstration data. Please try again later."
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export interface EquipmentPageProps {
  /**
   * Builds the equipment model. Defaults to the Northstar demo adapter — the only
   * place that reaches demo data. Injectable for tests.
   */
  buildModel?: () => EquipmentListModel;
}

/**
 * Equipment Registry route (`/equipment`). A read-only projection of the stored
 * fictional laboratory equipment. Builds the model once at this boundary and
 * passes narrow view-model slices to presentational children. Filter state lives
 * in the URL. Read-only — no instrument control, maintenance scheduling,
 * calibration, status change, or mutation.
 */
export function EquipmentPage({
  buildModel = buildDemoEquipmentListModel,
}: EquipmentPageProps = {}) {
  return (
    <EquipmentErrorBoundary>
      <EquipmentBuilder buildModel={buildModel} />
    </EquipmentErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function EquipmentBuilder({
  buildModel,
}: {
  buildModel: () => EquipmentListModel;
}) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <EquipmentContent model={model} />;
}
