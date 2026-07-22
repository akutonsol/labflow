/**
 * Derived, read-only activity timeline for ONE specimen.
 *
 * This is a **presentation view over stored timestamps** — not an audit trail,
 * immutable history, compliance record, chain of custody, or real-time tracker.
 * An event is emitted **only** when its stored timestamp exists; a status with
 * no timestamp (e.g. a rejection with no `rejectedAt`, or an operational
 * exception with no dedicated timestamp) is shown via a badge elsewhere, never
 * invented here. No users, devices, scanners, locations, or reasons are
 * fabricated. Latest first, deterministic tie-break. No wall clock.
 */
import { toEpochMinutes } from "../../../../demo/clock.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type {
  Specimen,
  Aliquot,
  WorkItem,
  Result,
} from "../../../../domain/index.js";
import type {
  SpecimenActivityCategory,
  SpecimenActivityEvent,
} from "./types.js";

interface Draft {
  category: SpecimenActivityCategory;
  entityId: string;
  milestone: string;
  title: string;
  description: string;
  timestamp: string | undefined;
  tone: SemanticTone;
  indicatorKey: string;
}

export interface SpecimenActivityInput {
  readonly specimen: Specimen;
  readonly aliquots: readonly Aliquot[];
  readonly workItems: readonly WorkItem[];
  readonly results: readonly Result[];
  /** Test label (code · name) for a work item, when resolvable. */
  readonly testLabelByWorkItem: ReadonlyMap<string, string>;
  /** Test label (code · name) for a result, when resolvable. */
  readonly testLabelByResult: ReadonlyMap<string, string>;
}

/** Build the latest-first derived activity list for a specimen. */
export function deriveSpecimenActivity(
  input: SpecimenActivityInput,
): SpecimenActivityEvent[] {
  const { specimen, aliquots, workItems, results } = input;
  const acc = specimen.accessionNumber;
  const drafts: Draft[] = [];

  // Specimen lifecycle (stored timestamps only).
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
    {
      category: "specimen",
      entityId: specimen.id,
      milestone: "completed",
      title: "Specimen completed",
      description: `Specimen ${acc} marked completed.`,
      timestamp: specimen.completedAt,
      tone: "success",
      indicatorKey: "check",
    },
  );

  for (const a of aliquots) {
    drafts.push({
      category: "aliquot",
      entityId: a.id,
      milestone: "created",
      title: "Aliquot created",
      description: `Aliquot ${a.label} created from this specimen.`,
      timestamp: a.createdAt,
      tone: "neutral",
      indicatorKey: "layers",
    });
  }

  for (const w of workItems) {
    const label = input.testLabelByWorkItem.get(w.id);
    const forTest = label ? ` for ${label}` : "";
    drafts.push(
      {
        category: "work",
        entityId: w.id,
        milestone: "queued",
        title: "Work queued",
        description: `Work item queued${forTest}.`,
        timestamp: w.queuedAt,
        tone: "neutral",
        indicatorKey: "list",
      },
      {
        category: "work",
        entityId: w.id,
        milestone: "started",
        title: "Work started",
        description: `Work item started${forTest}.`,
        timestamp: w.startedAt,
        tone: "info",
        indicatorKey: "play",
      },
      {
        category: "work",
        entityId: w.id,
        milestone: "completed",
        title: "Work completed",
        description: `Work item completed${forTest}.`,
        timestamp: w.completedAt,
        tone: "success",
        indicatorKey: "check",
      },
    );
  }

  for (const r of results) {
    const label = input.testLabelByResult.get(r.id);
    const forTest = label ? ` for ${label}` : "";
    // Result **workflow** milestones only — never a value, unit, range, or
    // interpretation (those belong to the Results module).
    drafts.push(
      {
        category: "result",
        entityId: r.id,
        milestone: "entered",
        title: "Result entered",
        description: `A result was entered${forTest}.`,
        timestamp: r.enteredAt,
        tone: "info",
        indicatorKey: "edit",
      },
      {
        category: "result",
        entityId: r.id,
        milestone: "verified",
        title: "Result verified",
        description: `A result was verified${forTest} (presentation-only).`,
        timestamp: r.verifiedAt,
        tone: "success",
        indicatorKey: "check",
      },
      {
        category: "result",
        entityId: r.id,
        milestone: "released",
        title: "Result released",
        description: `A result was released${forTest} (presentation-only).`,
        timestamp: r.releasedAt,
        tone: "brand",
        indicatorKey: "send",
      },
    );
  }

  const events: SpecimenActivityEvent[] = drafts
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
