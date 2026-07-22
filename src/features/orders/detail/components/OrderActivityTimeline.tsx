import * as React from "react";
import {
  Check,
  ClipboardList,
  Droplet,
  Eye,
  Flag,
  Inbox,
  ListChecks,
  PenLine,
  Play,
  Send,
  Tag,
  Circle,
  type LucideIcon,
} from "lucide-react";
import { EmptyState } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { cn } from "../../../../lib/cn.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type { OrderActivityEvent } from "../model/types.js";
import {
  activityCategoryCounts,
  filterActivityByCategory,
  ACTIVITY_DEFAULT_LIMIT,
  type ActivityCategory,
} from "../model/index.js";
import { ActivityFilter } from "./ActivityFilter.js";

const ICON: Record<string, LucideIcon> = {
  clipboard: ClipboardList,
  droplet: Droplet,
  inbox: Inbox,
  tag: Tag,
  check: Check,
  list: ListChecks,
  play: Play,
  edit: PenLine,
  eye: Eye,
  send: Send,
  flag: Flag,
};

const TONE_TEXT: Record<SemanticTone, string> = {
  neutral: "text-fg-subtle",
  info: "text-info",
  brand: "text-brand-text",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  critical: "text-result-critical",
};

const CATEGORY_NOUN: Record<ActivityCategory, string> = {
  all: "events",
  order: "order events",
  specimens: "specimen events",
  "work-items": "work-item events",
  results: "result events",
};

export interface OrderActivityTimelineProps {
  events: readonly OrderActivityEvent[];
}

/**
 * The order activity timeline with accessible category filtering and progressive
 * disclosure. It never changes the derived activity model — it filters and, by
 * default, shows the latest {@link ACTIVITY_DEFAULT_LIMIT} matching events, with
 * a real "show all / show latest" button when more exist. Latest-first order is
 * preserved; the icon is supplementary; no workflow actions.
 *
 * All current demo orders' events fall on a single calendar date, so date
 * grouping is intentionally omitted (it would add no scannability here).
 */
export function OrderActivityTimeline({ events }: OrderActivityTimelineProps) {
  const [category, setCategory] = React.useState<ActivityCategory>("all");
  const [expanded, setExpanded] = React.useState(false);

  const counts = React.useMemo(() => activityCategoryCounts(events), [events]);
  const filtered = React.useMemo(
    () => filterActivityByCategory(events, category),
    [events, category],
  );

  const changeCategory = (next: ActivityCategory) => {
    setCategory(next);
    setExpanded(false); // changing category returns to the collapsed state
  };

  if (events.length === 0) {
    return (
      <EmptyState
        title="No recorded activity"
        description="This order has no timestamped events yet."
        variant="compact"
      />
    );
  }

  const hasMore = filtered.length > ACTIVITY_DEFAULT_LIMIT;
  const visible =
    hasMore && !expanded ? filtered.slice(0, ACTIVITY_DEFAULT_LIMIT) : filtered;
  const noun = CATEGORY_NOUN[category];
  const countText =
    hasMore && !expanded
      ? `Showing ${ACTIVITY_DEFAULT_LIMIT} of ${filtered.length} ${noun}`
      : `Showing all ${filtered.length} ${noun}`;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-xs text-fg-subtle">
        Derived from stored specimen, work-item, and result timestamps — a
        presentation view, not a persisted event log.
      </p>

      <ActivityFilter
        value={category}
        onChange={changeCategory}
        counts={counts}
      />

      <p className="text-sm text-fg-muted" aria-live="polite">
        {countText}
      </p>

      {filtered.length === 0 ? (
        <p className="text-sm text-fg-subtle">
          No {noun} to show for this order.
        </p>
      ) : (
        <ol className="flex flex-col">
          {visible.map((event, i) => {
            const Icon = ICON[event.indicatorKey] ?? Circle;
            const last = i === visible.length - 1;
            return (
              <li key={event.key} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-sunken",
                      TONE_TEXT[event.tone],
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  {!last ? (
                    <span
                      aria-hidden="true"
                      className="w-px flex-1 bg-divider"
                    />
                  ) : null}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 pb-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="text-sm font-medium text-fg">
                      {event.eventLabel}
                    </span>
                    <DateTimeText
                      value={event.timestamp}
                      mode="datetime"
                      size="sm"
                      className="text-fg-subtle"
                    />
                  </div>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-fg-muted">
                    <span className="break-words">{event.description}</span>
                    <EntityIdentifier value={event.relatedEntityId} size="sm" />
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {hasMore ? (
        <Button
          variant="secondary"
          size="sm"
          className="w-fit"
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded
            ? `Show latest ${ACTIVITY_DEFAULT_LIMIT}`
            : `Show all ${filtered.length} events`}
        </Button>
      ) : null}
    </div>
  );
}
