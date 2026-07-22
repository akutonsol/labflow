import { X } from "lucide-react";
import { cn } from "../../../lib/cn.js";

export interface ActiveFilterSummaryProps {
  /** Number of active filters. When 0, nothing renders. */
  count: number;
  /** Optional human-readable summary, e.g. "Status: Completed · Priority: STAT". */
  summary?: string;
  onClearAll?: () => void;
  className?: string;
}

/**
 * Communicates active filtering as text (not by control values alone). Renders
 * nothing when no filters are active. A concise summary is sufficient for V1.
 */
export function ActiveFilterSummary({
  count,
  summary,
  onClearAll,
  className,
}: ActiveFilterSummaryProps) {
  if (count <= 0) return null;
  const noun = count === 1 ? "filter" : "filters";
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted",
        className,
      )}
    >
      <span className="font-medium text-fg">
        {count} {noun} active
      </span>
      {summary ? <span className="text-fg-subtle">· {summary}</span> : null}
      {onClearAll ? (
        <button
          type="button"
          onClick={onClearAll}
          className={cn(
            "inline-flex items-center gap-1 rounded-control px-1.5 py-0.5 text-sm font-medium text-brand-text",
            "transition-colors duration-fast ease-standard motion-reduce:transition-none hover:bg-hover",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
          aria-label={`Clear all ${count} ${noun}`}
        >
          <X className="size-3.5" aria-hidden="true" />
          Clear all
        </button>
      ) : null}
    </div>
  );
}
