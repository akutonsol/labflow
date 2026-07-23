import {
  Clock,
  Play,
  Check,
  ClipboardCheck,
  Circle,
  type LucideIcon,
} from "lucide-react";
import { EmptyState } from "../../../../components/data/index.js";
import { DateTimeText } from "../../../../components/display/index.js";
import { cn } from "../../../../lib/cn.js";
import type { SemanticTone } from "../../../../domain/definitions.js";
import type { QcRunActivityEvent } from "../model/types.js";

const ICON: Record<string, LucideIcon> = {
  clock: Clock,
  play: Play,
  check: Check,
  review: ClipboardCheck,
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

export interface QualityControlRunActivityProps {
  events: readonly QcRunActivityEvent[];
}

/**
 * A deterministic, read-only activity presentation **derived from stored
 * timestamps**. It is NOT an audit log, immutable history, compliance record,
 * chain of custody, or real-time tracker. A QC run resolves to at most four
 * milestones (scheduled / started / completed / reviewed), so filters and
 * progressive disclosure are intentionally omitted. Semantic `<ol>` with `<time>`
 * elements; icons are supplemental to the text; reviewer attribution appears only
 * on the Reviewed event.
 */
export function QualityControlRunActivity({
  events,
}: QualityControlRunActivityProps) {
  return (
    <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-fg">Activity</h2>
      {events.length === 0 ? (
        <EmptyState
          title="No activity"
          description="No timestamped activity is recorded for this fictional QC run."
        />
      ) : (
        <>
          <p className="text-xs text-fg-subtle">
            Activity is derived from stored timestamps in the fictional dataset.
            It is not an audit log.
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
                      <span
                        className="w-px flex-1 bg-divider"
                        aria-hidden="true"
                      />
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
                        Reviewer: {event.actor}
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
        </>
      )}
    </section>
  );
}
