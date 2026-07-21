import * as React from "react";
import { cn } from "../../../lib/cn.js";

type Trend = "up" | "down" | "flat";
type Tone = "default" | "brand" | "success" | "warning" | "danger";

export interface MetricReadoutProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Short caption, e.g. "Turnaround time". */
  label: string;
  /** The value. Rendered with tabular numerals so digits align. */
  value: string | number;
  /** Optional unit, e.g. "hrs", "%". Rendered smaller and muted. */
  unit?: string;
  /** Optional supporting line beneath the value. */
  supportingText?: string;
  /** Optional trend indicator paired with `supportingText`. */
  trend?: Trend;
  /** Tone of the value figure. Defaults to `default`. */
  tone?: Tone;
}

const toneClass: Record<Tone, string> = {
  default: "text-fg",
  brand: "text-brand-text",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

const trendGlyph: Record<Trend, string> = {
  up: "▲",
  down: "▼",
  flat: "▬",
};

const trendClass: Record<Trend, string> = {
  up: "text-success",
  down: "text-danger",
  flat: "text-fg-subtle",
};

export const MetricReadout = React.forwardRef<
  HTMLDivElement,
  MetricReadoutProps
>(
  (
    {
      label,
      value,
      unit,
      supportingText,
      trend,
      tone = "default",
      className,
      ...props
    },
    ref,
  ) => (
    <div ref={ref} className={cn("flex flex-col gap-1", className)} {...props}>
      <span className="text-xs font-medium uppercase tracking-wide text-fg-muted">
        {label}
      </span>
      <span className="flex items-baseline gap-1">
        <span
          className={cn(
            "font-numeric text-3xl font-bold leading-none tabular-nums",
            toneClass[tone],
          )}
        >
          {value}
        </span>
        {unit ? (
          <span className="text-sm font-medium text-fg-subtle">{unit}</span>
        ) : null}
      </span>
      {supportingText ? (
        <span className="flex items-center gap-1 text-sm text-fg-muted">
          {trend ? (
            <span
              aria-hidden="true"
              className={cn("text-xs", trendClass[trend])}
            >
              {trendGlyph[trend]}
            </span>
          ) : null}
          {supportingText}
        </span>
      ) : null}
    </div>
  ),
);
MetricReadout.displayName = "MetricReadout";
