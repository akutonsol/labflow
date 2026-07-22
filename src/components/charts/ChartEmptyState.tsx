import { cn } from "../../lib/cn.js";

export interface ChartEmptyStateProps {
  /** Restrained message, e.g. "No data for this range." */
  message?: string;
  className?: string;
}

/**
 * Quiet, centered empty state for a chart panel. Not an alert — an expected
 * "nothing to plot" condition. Fills the chart area so panels keep their height.
 */
export function ChartEmptyState({
  message = "No data for this range.",
  className,
}: ChartEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex h-full min-h-32 items-center justify-center px-4 text-center text-sm text-fg-subtle",
        className,
      )}
    >
      {message}
    </div>
  );
}
