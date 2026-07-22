import { cn } from "../../lib/cn.js";

export interface ChartTooltipRow {
  label: string;
  value: string;
  /** Optional semantic swatch var for the row. */
  colorVar?: string;
}

export interface ChartTooltipProps {
  title: string;
  rows: readonly ChartTooltipRow[];
  className?: string;
}

/**
 * Presentational surface for a Recharts custom tooltip. Uses semantic surface /
 * border / text tokens (no raw colors), tabular numbers, and a restrained
 * shadow. It is supplemental only — the same information is always available in
 * the chart's accessible summary and legend, so nothing here is keyboard- or
 * hover-gated. It holds no interactive controls; long labels wrap.
 */
export function ChartTooltip({ title, rows, className }: ChartTooltipProps) {
  return (
    <div
      className={cn(
        "min-w-40 max-w-64 rounded-card border border-border bg-surface-raised px-3 py-2 shadow-md",
        className,
      )}
    >
      <p className="mb-1 text-xs font-semibold text-fg">{title}</p>
      <dl className="flex flex-col gap-0.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-3 text-xs"
          >
            <dt className="flex min-w-0 items-center gap-1.5 text-fg-muted">
              {row.colorVar ? (
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: row.colorVar }}
                />
              ) : null}
              <span className="break-words">{row.label}</span>
            </dt>
            <dd className="shrink-0 font-numeric font-medium tabular-nums text-fg">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
