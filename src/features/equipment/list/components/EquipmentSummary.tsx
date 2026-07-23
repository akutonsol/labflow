import type { EquipmentSummary as EquipmentSummaryModel } from "../model/types.js";

export interface EquipmentSummaryProps {
  summary: EquipmentSummaryModel;
}

/**
 * A restrained one-line equipment summary — stored-status counts only, never a
 * dashboard. The five status counts map 1:1 to canonical `EquipmentStatus` and sum
 * to the total; "need attention" (offline + warning + maintenance) is an
 * **overlapping** subset, as are the maintenance/QC context counts. No online
 * percentage, uptime, availability, utilization, readiness, maintenance-compliance,
 * failure-rate, or downtime figure is calculated.
 */
export function EquipmentSummary({ summary }: EquipmentSummaryProps) {
  const dot = (
    <span aria-hidden="true" className="text-fg-subtle">
      ·
    </span>
  );
  const stat = (n: number, label: string) => (
    <span>
      <span className="tabular-nums text-fg">{n}</span> {label}
    </span>
  );
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted">
      <span className="font-numeric tabular-nums text-fg">
        {summary.isFiltered
          ? `${summary.filtered} of ${summary.total} equipment records shown`
          : `${summary.total} equipment records`}
      </span>
      {dot}
      {stat(summary.online, "online")}
      {dot}
      {stat(summary.busy, "busy")}
      {dot}
      {stat(summary.maintenance, "maintenance")}
      {dot}
      {stat(summary.warning, "warning")}
      {dot}
      {stat(summary.offline, "offline")}
      {dot}
      <span className="text-fg-muted">
        {stat(summary.attention, "need attention")}
        <span className="text-fg-subtle"> (overlaps status)</span>
      </span>
      {dot}
      {stat(summary.withMaintenance, "with maintenance records")}
      {dot}
      {stat(summary.inQc, "in QC")}
    </p>
  );
}
