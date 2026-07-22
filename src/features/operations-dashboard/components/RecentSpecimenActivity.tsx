import { Link } from "react-router-dom";
import { EmptyState } from "../../../components/data/index.js";
import {
  WorkflowStatusBadge,
  SpecimenIntegrityBadge,
} from "../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../components/display/index.js";
import { AttentionPanel } from "./AttentionPanel.js";
import type { AttentionList, SpecimenActivityRow } from "../model/types.js";

const LINK_CLASS =
  "rounded-sm text-xs font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export interface RecentSpecimenActivityProps {
  list: AttentionList<SpecimenActivityRow>;
}

/**
 * Compact, latest-first activity feed derived from stored specimen timestamps
 * (no invented rejection event). The leading dot is decorative — every item is
 * fully identified by its event label + text, never by the timeline alone.
 * No patient information.
 */
export function RecentSpecimenActivity({ list }: RecentSpecimenActivityProps) {
  return (
    <AttentionPanel
      title="Recent specimen activity"
      context="Derived from stored specimen timestamps"
      actions={
        <Link to="/specimens" className={LINK_CLASS}>
          View all
        </Link>
      }
    >
      {list.items.length === 0 ? (
        <EmptyState
          title={list.emptyLabel}
          description="No recent specimen events to show."
          variant="compact"
        />
      ) : (
        <ol className="flex flex-col gap-3">
          {list.items.map((event) => (
            <li key={event.key} className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-1.5 size-2 shrink-0 rounded-full bg-border-strong"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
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
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-muted">
                  <Link
                    to="/specimens"
                    className="rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`Accession ${event.accessionNumber ?? event.specimenId} — open specimens`}
                  >
                    <EntityIdentifier
                      value={event.accessionNumber ?? event.specimenId}
                      size="sm"
                    />
                  </Link>
                  {event.departmentName ? (
                    <span aria-hidden="true">·</span>
                  ) : null}
                  {event.departmentName ? (
                    <span>{event.departmentName}</span>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <WorkflowStatusBadge
                    workflow="specimen"
                    status={event.specimenStatus}
                    size="sm"
                  />
                  {event.integrity !== "acceptable" ? (
                    <SpecimenIntegrityBadge
                      integrity={event.integrity}
                      size="sm"
                    />
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </AttentionPanel>
  );
}
