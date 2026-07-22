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
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { cn } from "../../../../lib/cn.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type { OrderActivityEvent } from "../model/types.js";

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

export interface OrderActivityTimelineProps {
  events: readonly OrderActivityEvent[];
}

/**
 * A semantic, latest-first activity timeline for one order. The events are a
 * **presentation view derived from stored timestamps**, not a persisted event
 * log — no invented events. The icon/dot is supplementary (aria-hidden); every
 * event is fully identified by its label, `<time>`, and description. No patient
 * data, no workflow actions.
 */
export function OrderActivityTimeline({ events }: OrderActivityTimelineProps) {
  if (events.length === 0) {
    return (
      <EmptyState
        title="No recorded activity"
        description="This order has no timestamped events yet."
        variant="compact"
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-fg-subtle">
        Derived from stored specimen, work-item, and result timestamps — a
        presentation view, not a persisted event log.
      </p>
      <ol className="flex flex-col">
        {events.map((event, i) => {
          const Icon = ICON[event.indicatorKey] ?? Circle;
          const last = i === events.length - 1;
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
                  <span aria-hidden="true" className="w-px flex-1 bg-divider" />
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
                  <span>{event.description}</span>
                  <EntityIdentifier value={event.relatedEntityId} size="sm" />
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
