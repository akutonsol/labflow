import * as React from "react";
import {
  Check,
  Droplet,
  Inbox,
  Layers,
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
import { DateTimeText } from "../../../../components/display/index.js";
import { cn } from "../../../../lib/cn.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type { SpecimenActivityEvent } from "../model/types.js";

/** How many events to show before "Show all". */
const DEFAULT_LIMIT = 12;

const ICON: Record<string, LucideIcon> = {
  droplet: Droplet,
  inbox: Inbox,
  tag: Tag,
  check: Check,
  layers: Layers,
  list: ListChecks,
  play: Play,
  edit: PenLine,
  send: Send,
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

export interface SpecimenActivityTimelineProps {
  events: readonly SpecimenActivityEvent[];
}

/**
 * Activity tab — a deterministic, read-only timeline **derived from stored
 * timestamps**. It is not an audit trail, immutable history, compliance record,
 * chain of custody, or real-time tracker. Progressive disclosure (latest 12,
 * "show all") keeps rich specimens compact; a category filter is intentionally
 * omitted (a single specimen has too few categories to warrant one). Semantic
 * `<ol>` with `<time>` elements; icons are supplemental to the text.
 */
export function SpecimenActivityTimeline({
  events,
}: SpecimenActivityTimelineProps) {
  const [showAll, setShowAll] = React.useState(false);

  if (events.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No activity"
          description="No timestamped activity is recorded for this fictional specimen."
        />
      </div>
    );

  const shown = showAll ? events : events.slice(0, DEFAULT_LIMIT);
  const hasMore = events.length > DEFAULT_LIMIT;

  return (
    <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6">
      <p className="text-xs text-fg-subtle">
        Activity is derived from the fictional demonstration records shown in
        this template — it is not an audit trail or history log.
      </p>

      <ol className="flex flex-col">
        {shown.map((event, i) => {
          const Icon = ICON[event.indicatorKey] ?? Circle;
          const last = i === shown.length - 1;
          return (
            <li key={event.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface",
                    TONE_TEXT[event.tone],
                  )}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                {!last ? (
                  <span className="w-px flex-1 bg-divider" aria-hidden="true" />
                ) : null}
              </div>
              <div
                className={cn(
                  "flex min-w-0 flex-col gap-0.5",
                  last ? "" : "pb-4",
                )}
              >
                <span className="text-sm font-medium text-fg">
                  {event.title}
                </span>
                <span className="text-sm text-fg-muted">
                  {event.description}
                </span>
                <DateTimeText
                  value={event.timestamp}
                  mode="datetime"
                  size="sm"
                  className="text-fg-subtle"
                />
              </div>
            </li>
          );
        })}
      </ol>

      {hasMore ? (
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAll((v) => !v)}
            aria-expanded={showAll}
          >
            {showAll
              ? `Show latest ${DEFAULT_LIMIT}`
              : `Show all ${events.length} events`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
