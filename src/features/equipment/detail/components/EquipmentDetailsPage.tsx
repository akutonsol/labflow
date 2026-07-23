import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge, Tabs, TabPanel } from "../../../../components/ui/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { EquipmentOverview } from "./EquipmentOverview.js";
import { EquipmentMaintenance } from "./EquipmentMaintenance.js";
import {
  buildDemoEquipmentDetailLookup,
  EQUIPMENT_DETAIL_TABS,
} from "../model/index.js";
import type {
  EquipmentDetailLookup,
  EquipmentDetailModel,
  EquipmentDetailTab,
} from "../model/types.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const TAB_SET = new Set<string>(EQUIPMENT_DETAIL_TABS);

function EquipmentDetailFound({ model }: { model: EquipmentDetailModel }) {
  const { identity } = model;
  useSetBreadcrumbs([
    { label: "Laboratory operations" },
    { label: "Equipment", href: "/equipment" },
    { label: identity.name, current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const activeTab: EquipmentDetailTab =
    rawTab && TAB_SET.has(rawTab) ? (rawTab as EquipmentDetailTab) : "overview";

  const setTab = React.useCallback(
    (tab: EquipmentDetailTab) => {
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (tab === "overview")
            p.delete("tab"); // default omitted
          else p.set("tab", tab);
          return p;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );

  const tabs = [
    { value: "overview" as const, label: "Overview" },
    {
      value: "maintenance" as const,
      label: "Maintenance",
      badge: String(model.maintenanceRecords.length),
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <Link to="/equipment" className={BACK_LINK}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Equipment
        </Link>
        <PageHeader
          eyebrow="Laboratory equipment"
          title={identity.name}
          description={`${identity.equipmentId} · ${identity.manufacturer} ${identity.model} · SN ${identity.serialNumber}`}
          status={
            <div className="flex flex-wrap items-center gap-2">
              <WorkflowStatusBadge
                workflow="equipment"
                status={identity.status}
              />
              <Badge tone="brand" withDot>
                {model.meta.dataContextLabel}
              </Badge>
            </div>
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
          This page displays stored fictional equipment and maintenance records.
          LabFlow does not connect to instruments, monitor live telemetry,
          calculate readiness, or perform maintenance actions.
        </p>
      </div>

      <Tabs
        idBase="equipment-detail"
        label="Equipment detail sections"
        tabs={tabs}
        value={activeTab}
        onValueChange={setTab}
      />

      <TabPanel
        idBase="equipment-detail"
        value="overview"
        active={activeTab === "overview"}
      >
        <EquipmentOverview
          identity={model.identity}
          placement={model.placement}
          dates={model.dates}
          maintenanceSummary={model.maintenanceSummary}
          qc={model.qc}
          work={model.work}
          onViewMaintenance={() => setTab("maintenance")}
        />
      </TabPanel>
      <TabPanel
        idBase="equipment-detail"
        value="maintenance"
        active={activeTab === "maintenance"}
      >
        <EquipmentMaintenance
          records={model.maintenanceRecords}
          activity={model.maintenanceActivity}
          equipmentName={identity.name}
        />
      </TabPanel>
    </div>
  );
}

function EquipmentNotFound({ equipmentId }: { equipmentId: string }) {
  useSetBreadcrumbs([
    { label: "Laboratory operations" },
    { label: "Equipment", href: "/equipment" },
    { label: "Equipment not found", current: true },
  ]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        eyebrow="Laboratory equipment"
        title="Equipment not found"
        description={
          equipmentId
            ? `No fictional equipment matches the identifier ${equipmentId}.`
            : "The requested fictional equipment is not available."
        }
      />
      <Link to="/equipment" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Equipment
      </Link>
    </div>
  );
}

/** Catches a model-construction failure (broken relationship) — safe, stack-free. */
class EquipmentDetailErrorBoundary extends React.Component<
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
              title="Equipment details are unavailable"
              description="This equipment could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/equipment" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Equipment
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface EquipmentDetailsPageProps {
  /**
   * Resolves an equipment detail lookup by id. Defaults to the Northstar demo
   * adapter — the only place that reaches demo data. Injectable for tests.
   */
  buildLookup?: (equipmentId: string) => EquipmentDetailLookup;
}

/**
 * Equipment Detail route (`/equipment/:equipmentId`). Read-only: a not-found result
 * renders a safe not-found state (never a fabricated item); a broken required
 * relationship throws and is caught by the error boundary; a found item renders the
 * identity header + URL-driven Overview / Maintenance tabs. No instrument control,
 * maintenance scheduling, calibration, status change, or mutation.
 */
export function EquipmentDetailsPage({
  buildLookup = buildDemoEquipmentDetailLookup,
}: EquipmentDetailsPageProps = {}) {
  return (
    <EquipmentDetailErrorBoundary>
      <EquipmentDetailBuilder buildLookup={buildLookup} />
    </EquipmentDetailErrorBoundary>
  );
}

function EquipmentDetailBuilder({
  buildLookup,
}: {
  buildLookup: (equipmentId: string) => EquipmentDetailLookup;
}) {
  const { equipmentId } = useParams();
  const lookup = React.useMemo(
    () => buildLookup(equipmentId ?? ""),
    [buildLookup, equipmentId],
  );
  if (lookup.kind === "not-found")
    return <EquipmentNotFound equipmentId={lookup.equipmentId} />;
  return <EquipmentDetailFound model={lookup.model} />;
}
