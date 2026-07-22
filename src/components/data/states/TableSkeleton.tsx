import { cn } from "../../../lib/cn.js";

export interface TableSkeletonProps {
  /** Row count (clamped 1–20). */
  rows?: number;
  /** Column count (clamped 1–12). */
  columns?: number;
  className?: string;
}

const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Math.floor(n)));

/** Deterministic per-column bar widths (no randomness). */
const WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-5/6", "w-2/5", "w-4/5"] as const;

/**
 * Visual table placeholder that approximates the real table. Purely decorative
 * (`aria-hidden`) — a textual loading status is provided alongside it (see
 * DataTable's loading state / LoadingState). Restrained pulse that stops under
 * `prefers-reduced-motion`. Widths are deterministic, never random.
 */
export function TableSkeleton({
  rows = 5,
  columns = 4,
  className,
}: TableSkeletonProps) {
  const rowCount = clamp(rows, 1, 20);
  const colCount = clamp(columns, 1, 12);
  return (
    <div aria-hidden="true" className={cn("w-full", className)}>
      {/* Header row */}
      <div className="flex gap-4 border-b border-border px-3 py-2.5">
        {Array.from({ length: colCount }, (_, c) => (
          <div
            key={c}
            className="h-3 flex-1 rounded-pill bg-surface-sunken opacity-80"
          />
        ))}
      </div>
      {/* Body rows */}
      {Array.from({ length: rowCount }, (_, r) => (
        <div
          key={r}
          className="flex items-center gap-4 border-b border-divider px-3 py-3"
        >
          {Array.from({ length: colCount }, (_, c) => (
            <div key={c} className="flex-1">
              <div
                className={cn(
                  "h-3.5 rounded-pill bg-surface-sunken animate-pulse motion-reduce:animate-none",
                  WIDTHS[(r + c) % WIDTHS.length],
                )}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
