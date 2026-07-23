/**
 * Derived, read-only maintenance activity for ONE equipment item.
 *
 * This is a **presentation view over stored maintenance timestamps** — NOT an audit
 * log, live service record, immutable history, or compliance record. Events are
 * emitted **only** when their stored date exists. The `MaintenanceRecord` schema
 * stores a `scheduledAt` and an optional `completedAt` (there is **no** `startedAt`
 * field), so only **Scheduled** and **Completed** events are derived — a "Started"
 * event is never invented (no inferred missing steps). Performer attribution appears
 * only when the stored record names a performer; no `overdue` event is derived from
 * dates, and no status is calculated. Latest first, deterministic tie-break. No wall
 * clock.
 */
import { toEpochMinutes } from "../../../../demo/clock.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type {
  EquipmentMaintenanceRecordView,
  MaintenanceActivityEvent,
} from "./types.js";

interface Draft {
  milestone: string;
  title: string;
  description: string;
  timestamp: string | null;
  tone: SemanticTone;
  indicatorKey: string;
  actor: string | null;
}

/**
 * Build the latest-first maintenance activity list across an equipment's stored
 * maintenance records. Each record contributes a Scheduled event and (when stored) a
 * Completed event.
 */
export function deriveMaintenanceActivity(
  records: readonly EquipmentMaintenanceRecordView[],
): MaintenanceActivityEvent[] {
  const events: MaintenanceActivityEvent[] = [];

  for (const rec of records) {
    const drafts: Draft[] = [
      {
        milestone: "scheduled",
        title: "Maintenance scheduled",
        description: `${rec.typeLabel} maintenance scheduled.`,
        timestamp: rec.scheduledAt,
        tone: "neutral",
        indicatorKey: "calendar",
        actor: null,
      },
      {
        milestone: "completed",
        title: "Maintenance completed",
        description: `${rec.typeLabel} maintenance recorded as completed.`,
        timestamp: rec.completedAt,
        tone: "success",
        indicatorKey: "check",
        // Attribution only from a stored performer on the record.
        actor: rec.performerName,
      },
    ];
    for (const d of drafts) {
      if (d.timestamp === null) continue;
      events.push({
        key: `mnt:${rec.recordId}:${d.milestone}`,
        title: d.title,
        description: d.description,
        timestamp: d.timestamp,
        recordId: rec.recordId,
        type: rec.type,
        statusLabel: rec.statusLabel,
        tone: d.tone,
        indicatorKey: d.indicatorKey,
        actor: d.actor,
      });
    }
  }

  // Latest first; deterministic tie-break by key (never locale-dependent).
  return events.sort((a, b) => {
    const diff = toEpochMinutes(b.timestamp) - toEpochMinutes(a.timestamp);
    if (diff !== 0) return diff;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
}
