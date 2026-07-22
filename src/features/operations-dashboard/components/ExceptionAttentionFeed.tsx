import { Link } from "react-router-dom";
import {
  CircleAlert,
  Info,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { EmptyState } from "../../../components/data/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../components/display/index.js";
import { cn } from "../../../lib/cn.js";
import type { SemanticTone } from "../../../domain/definitions.js";
import type { AttentionList, ExceptionFeedItem } from "../model/types.js";

const TONE_ICON: Record<SemanticTone, LucideIcon> = {
  neutral: Info,
  info: Info,
  brand: Info,
  success: Info,
  warning: CircleAlert,
  danger: TriangleAlert,
  critical: TriangleAlert,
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

const ENTITY_ROUTE: Record<ExceptionFeedItem["relatedEntityType"], string> = {
  result: "/results",
  workItem: "/work-queues",
  specimen: "/specimens",
  qcRun: "/quality-control",
};

const ENTITY_LABEL: Record<ExceptionFeedItem["relatedEntityType"], string> = {
  result: "results",
  workItem: "work queues",
  specimen: "specimens",
  qcRun: "quality control",
};

const LINK_CLASS =
  "rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface ExceptionAttentionFeedProps {
  list: AttentionList<ExceptionFeedItem>;
}

/**
 * Combined attention feed: critical stored results, active operational
 * exceptions, rejected specimens, and QC attention — most-severe first. Each
 * item pairs an icon and a severity word with its tone (never color-only).
 * No acknowledge/resolve controls; critical results use stored interpretation
 * only; no patient information.
 */
export function ExceptionAttentionFeed({ list }: ExceptionAttentionFeedProps) {
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 text-fg shadow-sm">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-sm font-semibold text-fg">Requires attention</h2>
        <p className="text-xs text-fg-subtle">
          {list.items.length} of {list.totalAvailable} items
        </p>
      </div>

      {list.items.length === 0 ? (
        <EmptyState
          title={list.emptyLabel}
          description="No critical or operational exceptions right now."
          variant="compact"
        />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {list.items.map((item) => {
            const Icon = TONE_ICON[item.tone];
            const route = ENTITY_ROUTE[item.relatedEntityType];
            return (
              <li
                key={item.key}
                className="flex gap-3 rounded-control border border-border bg-surface-sunken px-3 py-2.5"
              >
                <Icon
                  className={cn("mt-0.5 size-4 shrink-0", TONE_TEXT[item.tone])}
                  aria-hidden="true"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="text-sm font-medium text-fg">
                      {item.label}
                    </span>
                    <span
                      className={cn(
                        "text-[0.65rem] font-semibold uppercase tracking-wide",
                        TONE_TEXT[item.tone],
                      )}
                    >
                      {item.severityLabel}
                    </span>
                  </div>
                  <p className="text-xs text-fg-muted">{item.description}</p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-subtle">
                    <Link
                      to={route}
                      className={LINK_CLASS}
                      aria-label={`${item.relatedEntityId} — open ${ENTITY_LABEL[item.relatedEntityType]}`}
                    >
                      <EntityIdentifier
                        value={item.relatedEntityId}
                        size="sm"
                      />
                    </Link>
                    {item.timestamp ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <DateTimeText
                          value={item.timestamp}
                          mode="datetime"
                          size="sm"
                          className="text-fg-subtle"
                        />
                      </>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
