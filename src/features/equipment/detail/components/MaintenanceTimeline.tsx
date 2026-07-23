import { CalendarClock, Check, Circle, type LucideIcon } from "lucide-react";
import { DateTimeText } from "../../../../components/display/index.js";
import { cn } from "../../../../lib/cn.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type { MaintenanceActivityEvent } from "../model/types.js";

const ICON: Record<string, LucideIcon> = {
  calendar: CalendarClock,
  check: Check,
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

export interface MaintenanceTimelineProps {
  events: readonly MaintenanceActivityEvent[];
}

/**
 * A deterministic, read-only maintenance activity list **derived from stored
 * maintenance dates** (Scheduled + Completed only — the schema stores no start
 * timestamp, so no "Started" event is invented). It is NOT an audit log, live
 * service record, immutable history, or compliance record. Semantic `<ol>` with
 * `<time>` elements; icons supplemental; performer attribution appears only when the
 * stored record names one. No "overdue" event is derived from dates.
 */
export function MaintenanceTimeline({ events }: MaintenanceTimelineProps) {
  if (events.length === 0) return null;
  return (
    <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
      <h3 className="text-sm font-semibold text-fg">Maintenance activity</h3>
      <p className="text-xs text-fg-subtle">
        Maintenance activity is derived from stored fictional timestamps. It is
        not an audit log or live service record.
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
                {event.actor ? (
                  <span className="text-xs text-fg-subtle">
                    Performed by {event.actor}
                  </span>
                ) : null}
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
    </section>
  );
}
