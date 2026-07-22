import * as React from "react";
import { cn } from "../../../lib/cn.js";

export interface DescriptionListItem {
  term: string;
  /** The value node. Skipped entirely when `null`/`undefined`. */
  children?: React.ReactNode;
}

export interface DescriptionListProps {
  items: readonly DescriptionListItem[];
  /** Columns at the widest breakpoint. Defaults to 2. */
  columns?: 1 | 2 | 3;
  className?: string;
}

const COLS: Record<1 | 2 | 3, string> = {
  1: "sm:grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
};

/**
 * A semantic `<dl>` metadata grid. Domain-agnostic: it lays out term/value pairs
 * only. Items whose value is `null`/`undefined` are omitted (so optional facts
 * never render an empty row). Values wrap safely.
 */
export function DescriptionList({
  items,
  columns = 2,
  className,
}: DescriptionListProps) {
  const shown = items.filter(
    (item) => item.children !== null && item.children !== undefined,
  );
  return (
    <dl
      className={cn(
        "grid grid-cols-1 gap-x-6 gap-y-4",
        COLS[columns],
        className,
      )}
    >
      {shown.map((item) => (
        <div key={item.term} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-xs font-medium uppercase tracking-wide text-fg-subtle">
            {item.term}
          </dt>
          <dd className="min-w-0 break-words text-sm text-fg">
            {item.children}
          </dd>
        </div>
      ))}
    </dl>
  );
}
