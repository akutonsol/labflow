/**
 * Derived, read-only activity timeline for ONE quality-control run.
 *
 * This is a **presentation view over stored timestamps** — NOT an audit log,
 * immutable history, compliance record, chain of custody, or real-time tracker.
 * An event is emitted **only** when its stored timestamp exists; a status, warning
 * text, or relationship with no dedicated timestamp is shown elsewhere, never
 * invented here. No devices, scanners, locations, retries, or reasons are
 * fabricated. Reviewer attribution appears **only** on the Reviewed event, and
 * only when both `reviewedById` and `reviewedAt` exist — never inferred. Latest
 * first, deterministic tie-break. No wall clock.
 */
import { toEpochMinutes } from "../../../../demo/clock.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type { QcRunActivityEvent } from "./types.js";

export interface QcRunActivityInput {
  readonly runId: string;
  readonly scheduledAt: string;
  readonly startedAt: string | null;
  readonly completedAt: string | null;
  readonly reviewedAt: string | null;
  /** Stored reviewer key — gates attribution on the Reviewed event only. */
  readonly reviewedById: string | null;
  /** Resolved reviewer display name, when the stored id resolves. */
  readonly reviewerName: string | null;
}

interface Draft {
  milestone: string;
  title: string;
  description: string;
  timestamp: string | null;
  tone: SemanticTone;
  indicatorKey: string;
  relatedEntityType: QcRunActivityEvent["relatedEntityType"];
  relatedEntityId: string;
  actor: string | null;
}

/** Build the latest-first derived activity list for a QC run. */
export function deriveQualityControlRunActivity(
  input: QcRunActivityInput,
): QcRunActivityEvent[] {
  const reviewed =
    input.reviewedAt !== null && input.reviewedById !== null
      ? input.reviewedAt
      : null;

  const drafts: Draft[] = [
    {
      milestone: "scheduled",
      title: "QC run scheduled",
      description: "The fictional QC run was scheduled.",
      timestamp: input.scheduledAt,
      tone: "neutral",
      indicatorKey: "clock",
      relatedEntityType: "qualityControlRun",
      relatedEntityId: input.runId,
      actor: null,
    },
    {
      milestone: "started",
      title: "QC run started",
      description: "The fictional QC run started.",
      timestamp: input.startedAt,
      tone: "info",
      indicatorKey: "play",
      relatedEntityType: "qualityControlRun",
      relatedEntityId: input.runId,
      actor: null,
    },
    {
      milestone: "completed",
      title: "QC run completed",
      description: "The fictional QC run recorded a measurement.",
      timestamp: input.completedAt,
      tone: "info",
      indicatorKey: "check",
      relatedEntityType: "qualityControlRun",
      relatedEntityId: input.runId,
      actor: null,
    },
    {
      milestone: "reviewed",
      title: "QC run reviewed",
      description: "Stored fictional review context was recorded.",
      timestamp: reviewed,
      tone: "info",
      indicatorKey: "review",
      relatedEntityType: "review",
      relatedEntityId: input.reviewedById ?? input.runId,
      // Attribution only when both the stored id and timestamp exist.
      actor: reviewed !== null ? input.reviewerName : null,
    },
  ];

  const events: QcRunActivityEvent[] = drafts
    .filter((d): d is Draft & { timestamp: string } => d.timestamp !== null)
    .map((d) => ({
      key: `qc:${input.runId}:${d.milestone}`,
      title: d.title,
      description: d.description,
      timestamp: d.timestamp,
      relatedEntityId: d.relatedEntityId,
      relatedEntityType: d.relatedEntityType,
      tone: d.tone,
      indicatorKey: d.indicatorKey,
      actor: d.actor,
    }));

  // Latest first; deterministic tie-break by key (never locale-dependent).
  return events.sort((a, b) => {
    const diff = toEpochMinutes(b.timestamp) - toEpochMinutes(a.timestamp);
    if (diff !== 0) return diff;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
}
