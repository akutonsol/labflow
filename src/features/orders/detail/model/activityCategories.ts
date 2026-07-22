/**
 * Pure **presentation** helpers for the activity timeline: category mapping,
 * filtering, and counts. These do NOT change the derived activity model — they
 * only group already-derived events for scanning. Category is derived from the
 * event's stored `relatedEntityType`, never by string-matching visible labels.
 */
import type { ActivityEntityType, OrderActivityEvent } from "./types.js";

export type ActivityCategory =
  "all" | "order" | "specimens" | "work-items" | "results";

/**
 * Exhaustive map from an event's entity type to its presentation category. Being
 * a `Record<ActivityEntityType, …>`, adding a new entity type without a category
 * here fails to compile — no event type can be left unmapped.
 */
const ENTITY_CATEGORY: Record<
  ActivityEntityType,
  Exclude<ActivityCategory, "all">
> = {
  order: "order",
  specimen: "specimens",
  workItem: "work-items",
  result: "results",
};

/** The category an event belongs to (never "all"). */
export function categoryOf(
  event: OrderActivityEvent,
): Exclude<ActivityCategory, "all"> {
  return ENTITY_CATEGORY[event.relatedEntityType];
}

/** Filter events by category, preserving the model's latest-first order. */
export function filterActivityByCategory(
  events: readonly OrderActivityEvent[],
  category: ActivityCategory,
): readonly OrderActivityEvent[] {
  if (category === "all") return events;
  return events.filter(
    (e) => ENTITY_CATEGORY[e.relatedEntityType] === category,
  );
}

export type ActivityCategoryCounts = Record<ActivityCategory, number>;

/** Count events per category (`all` is the total). */
export function activityCategoryCounts(
  events: readonly OrderActivityEvent[],
): ActivityCategoryCounts {
  const counts: ActivityCategoryCounts = {
    all: events.length,
    order: 0,
    specimens: 0,
    "work-items": 0,
    results: 0,
  };
  for (const e of events) counts[ENTITY_CATEGORY[e.relatedEntityType]] += 1;
  return counts;
}

/** Categories in display order, with labels for the filter control. */
export const ACTIVITY_CATEGORIES: ReadonlyArray<{
  value: ActivityCategory;
  label: string;
}> = [
  { value: "all", label: "All" },
  { value: "order", label: "Order" },
  { value: "specimens", label: "Specimens" },
  { value: "work-items", label: "Work items" },
  { value: "results", label: "Results" },
];

/** How many events are shown before the "show all" disclosure. */
export const ACTIVITY_DEFAULT_LIMIT = 20;
