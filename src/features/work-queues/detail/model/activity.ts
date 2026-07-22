/**
 * Derived, read-only activity timeline for ONE work item.
 *
 * This is a **presentation view over stored timestamps** — not an audit trail,
 * immutable history, compliance record, chain of custody, or real-time tracker.
 * An event is emitted **only** when its stored timestamp exists; a status with no
 * timestamp (an assignment, an equipment link, an operational exception with no
 * dedicated timestamp) is shown via a badge elsewhere, never invented here. No
 * users, devices, scanners, locations, retries, or reasons are fabricated. Result
 * **workflow** milestones only — never a value/unit/range/interpretation. Latest
 * first, deterministic tie-break. No wall clock.
 */
import { toEpochMinutes } from "../../../../demo/clock.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type { WorkItem, Specimen, Result } from "../../../../domain/index.js";
import type {
  WorkItemActivityCategory,
  WorkItemActivityEvent,
} from "./types.js";

interface Draft {
  category: WorkItemActivityCategory;
  entityId: string;
  milestone: string;
  title: string;
  description: string;
  timestamp: string | undefined;
  tone: SemanticTone;
  indicatorKey: string;
}

export interface WorkItemActivityInput {
  readonly workItem: WorkItem;
  readonly specimen: Specimen;
  readonly result: Result | null;
  /** Test label (code · name) for the work item / result, when resolvable. */
  readonly testLabel: string | undefined;
}

/** Build the latest-first derived activity list for a work item. */
export function deriveWorkItemActivity(
  input: WorkItemActivityInput,
): WorkItemActivityEvent[] {
  const { workItem, specimen, result } = input;
  const forTest = input.testLabel ? ` for ${input.testLabel}` : "";
  const acc = specimen.accessionNumber;
  const drafts: Draft[] = [];

  // Work-item lifecycle (stored timestamps only).
  drafts.push(
    {
      category: "work",
      entityId: workItem.id,
      milestone: "queued",
      title: "Work item queued",
      description: `Work item queued${forTest}.`,
      timestamp: workItem.queuedAt,
      tone: "neutral",
      indicatorKey: "list",
    },
    {
      category: "work",
      entityId: workItem.id,
      milestone: "started",
      title: "Work item started",
      description: `Work item started${forTest}.`,
      timestamp: workItem.startedAt,
      tone: "info",
      indicatorKey: "play",
    },
    {
      category: "work",
      entityId: workItem.id,
      milestone: "completed",
      title: "Work item completed",
      description: `Work item completed${forTest}.`,
      timestamp: workItem.completedAt,
      tone: "success",
      indicatorKey: "check",
    },
  );

  // Specimen milestones that give the work item its upstream context.
  drafts.push(
    {
      category: "specimen",
      entityId: specimen.id,
      milestone: "collected",
      title: "Specimen collected",
      description: `Specimen ${acc} collected at the collection site.`,
      timestamp: specimen.collectedAt,
      tone: "info",
      indicatorKey: "droplet",
    },
    {
      category: "specimen",
      entityId: specimen.id,
      milestone: "received",
      title: "Specimen received",
      description: `Specimen ${acc} received at the laboratory.`,
      timestamp: specimen.receivedAt,
      tone: "info",
      indicatorKey: "inbox",
    },
    {
      category: "specimen",
      entityId: specimen.id,
      milestone: "accessioned",
      title: "Specimen accessioned",
      description: `Specimen ${acc} accessioned.`,
      timestamp: specimen.accessionedAt,
      tone: "brand",
      indicatorKey: "tag",
    },
  );

  // Result **workflow** milestones only — never a value/unit/range/interpretation.
  if (result) {
    drafts.push(
      {
        category: "result",
        entityId: result.id,
        milestone: "entered",
        title: "Result entered",
        description: `A result was entered${forTest}.`,
        timestamp: result.enteredAt,
        tone: "info",
        indicatorKey: "edit",
      },
      {
        category: "result",
        entityId: result.id,
        milestone: "verified",
        title: "Result verified",
        description: `A result was verified${forTest} (presentation-only).`,
        timestamp: result.verifiedAt,
        tone: "success",
        indicatorKey: "check",
      },
      {
        category: "result",
        entityId: result.id,
        milestone: "released",
        title: "Result released",
        description: `A result was released${forTest} (presentation-only).`,
        timestamp: result.releasedAt,
        tone: "brand",
        indicatorKey: "send",
      },
    );
  }

  const events: WorkItemActivityEvent[] = drafts
    .filter(
      (d): d is Draft & { timestamp: string } => d.timestamp !== undefined,
    )
    .map((d) => ({
      key: `${d.category}:${d.entityId}:${d.milestone}`,
      category: d.category,
      title: d.title,
      description: d.description,
      timestamp: d.timestamp,
      relatedEntityType: d.category,
      relatedEntityId: d.entityId,
      tone: d.tone,
      indicatorKey: d.indicatorKey,
    }));

  // Latest first; deterministic tie-break by key (never locale-dependent).
  return events.sort((a, b) => {
    const diff = toEpochMinutes(b.timestamp) - toEpochMinutes(a.timestamp);
    if (diff !== 0) return diff;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
}
