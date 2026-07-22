import { cn } from "../../../../lib/cn.js";
import {
  ACTIVITY_CATEGORIES,
  type ActivityCategory,
  type ActivityCategoryCounts,
} from "../model/index.js";

export interface ActivityFilterProps {
  value: ActivityCategory;
  onChange: (category: ActivityCategory) => void;
  counts: ActivityCategoryCounts;
}

/**
 * Compact category filter for the activity timeline. A labelled `role="group"`
 * of real toggle buttons — **not** a tablist (it filters one list, it does not
 * navigate independent panels). The selected category is conveyed by
 * `aria-pressed` plus a filled treatment and heavier text (never color alone),
 * and each button shows its event count. Buttons wrap; no overflow at 360px.
 */
export function ActivityFilter({
  value,
  onChange,
  counts,
}: ActivityFilterProps) {
  return (
    <div
      role="group"
      aria-label="Filter activity"
      className="flex flex-wrap items-center gap-2"
    >
      <span className="text-xs font-medium text-fg-subtle">
        Filter activity
      </span>
      {ACTIVITY_CATEGORIES.map((cat) => {
        const selected = cat.value === value;
        return (
          <button
            key={cat.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(cat.value)}
            className={cn(
              "flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "border-brand bg-brand-subtle text-brand-text"
                : "border-border bg-surface text-fg-muted hover:text-fg",
            )}
          >
            {cat.label}
            <span
              className={cn(
                "font-numeric tabular-nums",
                selected ? "text-brand-text" : "text-fg-subtle",
              )}
            >
              {counts[cat.value]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
