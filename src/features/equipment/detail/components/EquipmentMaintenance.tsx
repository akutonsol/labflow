import { Badge } from "../../../../components/ui/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { EmptyState } from "../../../../components/data/index.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import { MaintenanceTimeline } from "./MaintenanceTimeline.js";
import type {
  EquipmentMaintenanceRecordView,
  MaintenanceActivityEvent,
} from "../model/types.js";

/** Maintenance status tones are never `critical`; narrow for the generic Badge. */
type BadgeTone = Exclude<SemanticTone, "critical">;

export interface EquipmentMaintenanceProps {
  records: readonly EquipmentMaintenanceRecordView[];
  activity: readonly MaintenanceActivityEvent[];
  equipmentName: string;
}

/**
 * The Maintenance tab: every stored maintenance record for the equipment (newest
 * first), plus a derived stored-timestamp activity list. Stored fields only — the
 * record's status is shown verbatim (labelled "Stored status", a stored `overdue`
 * shown as-is), dates are stored values, and the performer is projected only from a
 * stored reference. There are **no** schedule/start/complete/cancel/reschedule/
 * assign/calibrate/upload/edit actions.
 */
export function EquipmentMaintenance({
  records,
  activity,
  equipmentName,
}: EquipmentMaintenanceProps) {
  if (records.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No maintenance records"
          description={`No maintenance records are included for this fictional equipment item (${equipmentName}).`}
        />
      </div>
    );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
        <h3 className="text-sm font-semibold text-fg">
          Maintenance records
          <span className="ml-2 rounded-pill bg-surface-sunken px-1.5 font-numeric tabular-nums text-xs text-fg-muted">
            {records.length}
          </span>
        </h3>
        <ul className="flex flex-col gap-3">
          {records.map((r) => (
            <li
              key={r.recordId}
              className="flex flex-col gap-2 rounded-control border border-border bg-surface-raised p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="text-sm font-medium text-fg">
                    {r.typeLabel}
                  </span>
                  <EntityIdentifier value={r.recordId} size="sm" />
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="text-xs text-fg-subtle">Stored status:</span>
                  <Badge tone={r.statusTone as BadgeTone} withDot>
                    {r.statusLabel}
                  </Badge>
                </span>
              </div>

              <dl className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
                <div className="flex flex-col">
                  <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                    Scheduled
                  </dt>
                  <dd className="text-fg">
                    <DateTimeText value={r.scheduledAt} mode="date" size="sm" />
                  </dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                    Completed
                  </dt>
                  <dd className="text-fg">
                    {r.completedAt ? (
                      <DateTimeText
                        value={r.completedAt}
                        mode="date"
                        size="sm"
                      />
                    ) : (
                      <span className="text-fg-subtle">Not recorded</span>
                    )}
                  </dd>
                </div>
                <div className="flex flex-col">
                  <dt className="text-xs uppercase tracking-wide text-fg-subtle">
                    Next due (stored)
                  </dt>
                  <dd className="text-fg">
                    {r.nextDueAt ? (
                      <DateTimeText value={r.nextDueAt} mode="date" size="sm" />
                    ) : (
                      <span className="text-fg-subtle">Not recorded</span>
                    )}
                  </dd>
                </div>
              </dl>

              {r.notes ? (
                <p className="text-sm text-fg-muted">{r.notes}</p>
              ) : null}

              {r.performerName ? (
                <p className="text-xs text-fg-subtle">
                  Performed by {r.performerName}
                  {r.performerRole ? ` (${r.performerRole})` : ""} · stored
                  maintenance context
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <MaintenanceTimeline events={activity} />
    </div>
  );
}
