import type { ReactNode } from "react";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import { DateTimeText } from "../../../../components/display/index.js";
import { DescriptionList, Button } from "../../../../components/ui/index.js";
import type {
  EquipmentDetailIdentity,
  EquipmentDetailPlacement,
  EquipmentDetailDates,
  EquipmentMaintenanceSummary,
  EquipmentQcContext,
  EquipmentWorkContext,
} from "../model/types.js";

function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-fg">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

const dash = <span className="text-fg-subtle">Not recorded</span>;

export interface EquipmentOverviewProps {
  identity: EquipmentDetailIdentity;
  placement: EquipmentDetailPlacement;
  dates: EquipmentDetailDates;
  maintenanceSummary: EquipmentMaintenanceSummary;
  qc: EquipmentQcContext;
  work: EquipmentWorkContext;
  onViewMaintenance: () => void;
}

/**
 * The Overview tab: equipment identity, placement, stored maintenance context, and
 * **stored** QC / work context. Every value is stored data — dates are shown
 * verbatim (never a due/overdue conclusion), and the QC/work sections show stored
 * counts + stored-status distributions with **no** pass-rate/readiness/utilization
 * statement. `lastCommunicationAt` is intentionally not surfaced (no live telemetry).
 */
export function EquipmentOverview({
  identity,
  placement,
  dates,
  maintenanceSummary,
  qc,
  work,
  onViewMaintenance,
}: EquipmentOverviewProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Section title="Equipment identity">
        <DescriptionList
          columns={2}
          items={[
            { term: "Name", children: identity.name },
            { term: "Equipment id", children: identity.equipmentId },
            { term: "Manufacturer", children: identity.manufacturer },
            { term: "Model", children: identity.model },
            { term: "Serial number", children: identity.serialNumber },
            {
              term: "Stored status",
              children: (
                <WorkflowStatusBadge
                  workflow="equipment"
                  status={identity.status}
                />
              ),
            },
          ]}
        />
      </Section>

      <Section title="Placement">
        <DescriptionList
          columns={2}
          items={[
            { term: "Organization", children: placement.organizationName },
            {
              term: "Facility",
              children: `${placement.facilityName} (${placement.facilityCode})`,
            },
            {
              term: "Department",
              children: `${placement.departmentName} (${placement.departmentCode})`,
            },
          ]}
        />
      </Section>

      <Section
        title="Maintenance context"
        action={
          <Button variant="secondary" size="sm" onClick={onViewMaintenance}>
            View maintenance
          </Button>
        }
      >
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Maintenance records",
              children: String(maintenanceSummary.recordCount),
            },
            {
              term: "Last serviced (stored)",
              children: dates.lastMaintenanceAt ? (
                <DateTimeText
                  value={dates.lastMaintenanceAt}
                  mode="date"
                  size="sm"
                />
              ) : (
                dash
              ),
            },
            {
              term: "Next scheduled (stored)",
              children: dates.nextMaintenanceAt ? (
                <DateTimeText
                  value={dates.nextMaintenanceAt}
                  mode="date"
                  size="sm"
                />
              ) : (
                dash
              ),
            },
            {
              term: "Latest record",
              children: maintenanceSummary.latestTypeLabel ? (
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-fg">
                    {maintenanceSummary.latestTypeLabel}
                  </span>
                  <span className="text-fg-subtle">·</span>
                  <span className="text-fg-subtle">
                    Stored status: {maintenanceSummary.latestStatusLabel}
                  </span>
                </span>
              ) : (
                <span className="text-fg-subtle">No maintenance records</span>
              ),
            },
          ]}
        />
      </Section>

      <Section title="QC context">
        {qc.runCount === 0 ? (
          <p className="text-sm text-fg-muted">
            This fictional equipment is not represented in any stored QC run.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <DescriptionList
              columns={2}
              items={[
                { term: "Related QC runs", children: String(qc.runCount) },
                {
                  term: "Attention runs (stored status)",
                  children: String(qc.attentionCount),
                },
                {
                  term: "Latest run (stored)",
                  children: qc.latestRunAt ? (
                    <DateTimeText
                      value={qc.latestRunAt}
                      mode="datetime"
                      size="sm"
                    />
                  ) : (
                    dash
                  ),
                },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              {qc.distribution.map((d) => (
                <span key={d.status} className="flex items-center gap-1.5">
                  <WorkflowStatusBadge
                    workflow="qualityControl"
                    status={d.status}
                    size="sm"
                  />
                  <span className="font-numeric tabular-nums text-xs text-fg-subtle">
                    ×{d.count}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
      </Section>

      <Section title="Work context">
        {work.workItemCount === 0 ? (
          <p className="text-sm text-fg-muted">
            No stored work items reference this fictional equipment.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <DescriptionList
              columns={2}
              items={[
                {
                  term: "Related work items",
                  children: String(work.workItemCount),
                },
                {
                  term: "Active (stored status)",
                  children: String(work.activeCount),
                },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              {work.distribution.map((d) => (
                <span key={d.status} className="flex items-center gap-1.5">
                  <WorkflowStatusBadge
                    workflow="workItem"
                    status={d.status}
                    size="sm"
                  />
                  <span className="font-numeric tabular-nums text-xs text-fg-subtle">
                    ×{d.count}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}
