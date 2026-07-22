import * as React from "react";
import { cn } from "../../../lib/cn.js";

export interface FilterBarProps {
  /** A SearchField (grows to fill space on desktop). */
  search?: React.ReactNode;
  /** One or more SelectFilters. */
  filters?: React.ReactNode;
  /** Trailing actions, e.g. column visibility / clear-all. */
  actions?: React.ReactNode;
  /** An ActiveFilterSummary rendered on its own row beneath the controls. */
  activeSummary?: React.ReactNode;
  className?: string;
}

/**
 * A domain-agnostic, compositional toolbar for a list/table. It only lays out
 * the slots you pass — it knows nothing about entities or filter semantics.
 * Wraps responsively: search grows, filters/actions wrap; everything stacks on
 * the smallest screens.
 */
export function FilterBar({
  search,
  filters,
  actions,
  activeSummary,
  className,
}: FilterBarProps) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        {search ? <div className="sm:min-w-56 sm:flex-1">{search}</div> : null}
        {filters ? (
          <div className="flex flex-wrap items-end gap-3">{filters}</div>
        ) : null}
        {actions ? (
          <div className="flex flex-wrap items-end gap-2 sm:ml-auto">
            {actions}
          </div>
        ) : null}
      </div>
      {activeSummary}
    </div>
  );
}
