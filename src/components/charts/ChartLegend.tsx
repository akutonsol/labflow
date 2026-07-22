import { cn } from "../../lib/cn.js";

export interface ChartLegendItem {
  /** Category label — the primary identity (never color alone). */
  label: string;
  /** A semantic CSS variable, e.g. "var(--lf-brand)". */
  colorVar: string;
  count?: number;
  /** Formatted percentage string, e.g. "34.5%" or "N/A". */
  percent?: string;
}

export interface ChartLegendProps {
  items: readonly ChartLegendItem[];
  className?: string;
}

/**
 * Text legend for a chart, rendered as a semantic list. The swatch is decorative
 * (aria-hidden); meaning is carried by the label plus the optional count and
 * percentage, so the legend reads correctly without color perception.
 */
export function ChartLegend({ items, className }: ChartLegendProps) {
  return (
    <ul className={cn("flex flex-col gap-1.5", className)}>
      {items.map((item) => (
        <li
          key={item.label}
          className="flex items-center justify-between gap-3 text-sm"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: item.colorVar }}
            />
            <span className="truncate text-fg-muted">{item.label}</span>
          </span>
          {item.count !== undefined || item.percent !== undefined ? (
            <span className="flex shrink-0 items-baseline gap-1.5 font-numeric tabular-nums">
              {item.count !== undefined ? (
                <span className="font-medium text-fg">{item.count}</span>
              ) : null}
              {item.percent !== undefined ? (
                <span className="text-xs text-fg-subtle">{item.percent}</span>
              ) : null}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
