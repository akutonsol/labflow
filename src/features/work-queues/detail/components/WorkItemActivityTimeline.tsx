import {
  Check,
  Droplet,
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
import { DateTimeText } from "../../../../components/display/index.js";
import { cn } from "../../../../lib/cn.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type { WorkItemActivityEvent } from "../model/types.js";

const ICON: Record<string, LucideIcon> = {
  droplet: Droplet,
  inbox: Inbox,
  tag: Tag,
  check: Check,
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

export interface WorkItemActivityTimelineProps {
  events: readonly WorkItemActivityEvent[];
}

/**
 * Activity tab — a deterministic, read-only timeline **derived from stored
 * timestamps**. It is NOT an audit log, immutable history, compliance record,
 * chain of custody, or real-time tracker. A single work item resolves to a small,
 * bounded set of milestones (≤ 3 work + 3 specimen + 3 result), so progressive
 * disclosure is intentionally omitted — the full list is always short. Semantic
 * `<ol>` with `<time>` elements; icons are supplemental to the text.
 */
export function WorkItemActivityTimeline({
  events,
}: WorkItemActivityTimelineProps) {
  if (events.length === 0)
    return (
      <div className="rounded-card border border-border bg-surface">
        <EmptyState
          title="No activity"
          description="No timestamped activity is recorded for this fictional work item."
        />
      </div>
    );

  return (
    <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6">
      <p className="text-xs text-fg-subtle">
        Activity is derived from stored timestamps in the fictional
        demonstration dataset. It is not an audit log.
      </p>

      <ol className="flex flex-col">
        {events.map((event, i) => {
          const Icon = ICON[event.indicatorKey] ?? Circle;
          const last = i === events.length - 1;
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
    </div>
  );
}
