/**
 * Derived activity timeline for one order.
 *
 * This is a **presentation view over stored timestamps** — not a persisted event
 * history. An event is emitted only when its timestamp exists; a status with no
 * stored timestamp (e.g. a rejection or cancellation) is shown via the entity's
 * status badge elsewhere, never invented here. Latest first, stable tie-break.
 */
import { toEpochMinutes } from "../../../../demo/clock.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type {
  Order,
  Specimen,
  WorkItem,
  Result,
} from "../../../../domain/index.js";
import type { ActivityEntityType, OrderActivityEvent } from "./types.js";

interface Draft {
  entityType: ActivityEntityType;
  entityId: string;
  milestone: string;
  label: string;
  description: string;
  timestamp: string | undefined;
  tone: SemanticTone;
  indicatorKey: string;
  presentationOnly?: boolean;
}

export interface OrderActivityInput {
  readonly order: Order;
  readonly specimens: readonly Specimen[];
  readonly workItems: readonly WorkItem[];
  readonly results: readonly Result[];
}

/** Build the latest-first derived activity list for an order. */
export function deriveOrderActivity(
  input: OrderActivityInput,
): OrderActivityEvent[] {
  const { order, specimens, workItems, results } = input;
  const drafts: Draft[] = [];

  drafts.push({
    entityType: "order",
    entityId: order.id,
    milestone: "ordered",
    label: "Order placed",
    description: "The order was placed.",
    timestamp: order.orderedAt,
    tone: "info",
    indicatorKey: "clipboard",
  });

  for (const s of specimens) {
    const acc = s.accessionNumber;
    drafts.push(
      {
        entityType: "specimen",
        entityId: s.id,
        milestone: "collected",
        label: "Specimen collected",
        description: `Specimen ${acc} collected.`,
        timestamp: s.collectedAt,
        tone: "info",
        indicatorKey: "droplet",
      },
      {
        entityType: "specimen",
        entityId: s.id,
        milestone: "received",
        label: "Specimen received",
        description: `Specimen ${acc} received at the laboratory.`,
        timestamp: s.receivedAt,
        tone: "info",
        indicatorKey: "inbox",
      },
      {
        entityType: "specimen",
        entityId: s.id,
        milestone: "accessioned",
        label: "Specimen accessioned",
        description: `Specimen ${acc} accessioned.`,
        timestamp: s.accessionedAt,
        tone: "brand",
        indicatorKey: "tag",
      },
      {
        entityType: "specimen",
        entityId: s.id,
        milestone: "completed",
        label: "Specimen completed",
        description: `Specimen ${acc} completed.`,
        timestamp: s.completedAt,
        tone: "success",
        indicatorKey: "check",
      },
    );
  }

  for (const w of workItems) {
    drafts.push(
      {
        entityType: "workItem",
        entityId: w.id,
        milestone: "queued",
        label: "Work queued",
        description: `Work item ${w.id} queued.`,
        timestamp: w.queuedAt,
        tone: "neutral",
        indicatorKey: "list",
      },
      {
        entityType: "workItem",
        entityId: w.id,
        milestone: "started",
        label: "Work started",
        description: `Work item ${w.id} started.`,
        timestamp: w.startedAt,
        tone: "info",
        indicatorKey: "play",
      },
      {
        entityType: "workItem",
        entityId: w.id,
        milestone: "completed",
        label: "Work completed",
        description: `Work item ${w.id} completed.`,
        timestamp: w.completedAt,
        tone: "success",
        indicatorKey: "check",
      },
    );
  }

  for (const r of results) {
    drafts.push(
      {
        entityType: "result",
        entityId: r.id,
        milestone: "entered",
        label: "Result entered",
        description: `Result ${r.id} entered.`,
        timestamp: r.enteredAt,
        tone: "info",
        indicatorKey: "edit",
      },
      {
        entityType: "result",
        entityId: r.id,
        milestone: "reviewed",
        label: "Result reviewed",
        description: `Result ${r.id} reviewed.`,
        timestamp: r.reviewedAt,
        tone: "info",
        indicatorKey: "eye",
      },
      {
        entityType: "result",
        entityId: r.id,
        milestone: "verified",
        label: "Result verified",
        description: `Result ${r.id} verified (presentation-only).`,
        timestamp: r.verifiedAt,
        tone: "success",
        indicatorKey: "check",
        presentationOnly: true,
      },
      {
        entityType: "result",
        entityId: r.id,
        milestone: "released",
        label: "Result released",
        description: `Result ${r.id} released (presentation-only).`,
        timestamp: r.releasedAt,
        tone: "brand",
        indicatorKey: "send",
        presentationOnly: true,
      },
      {
        entityType: "result",
        entityId: r.id,
        milestone: "amended",
        label: "Result amended",
        description: `Result ${r.id} amended (presentation-only).`,
        timestamp: r.amendedAt,
        tone: "warning",
        indicatorKey: "flag",
        presentationOnly: true,
      },
    );
  }

  const events: OrderActivityEvent[] = drafts
    .filter(
      (d): d is Draft & { timestamp: string } => d.timestamp !== undefined,
    )
    .map((d) => ({
      key: `${d.entityType}:${d.entityId}:${d.milestone}`,
      eventType: d.milestone,
      eventLabel: d.label,
      description: d.description,
      timestamp: d.timestamp,
      relatedEntityType: d.entityType,
      relatedEntityId: d.entityId,
      tone: d.tone,
      indicatorKey: d.indicatorKey,
      presentationOnly: d.presentationOnly ?? false,
    }));

  // Latest first; stable tie-break by key.
  return events.sort((a, b) => {
    const diff = toEpochMinutes(b.timestamp) - toEpochMinutes(a.timestamp);
    if (diff !== 0) return diff;
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
}
