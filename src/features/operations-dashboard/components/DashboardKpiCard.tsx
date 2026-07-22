import { ArrowDown, ArrowRight, ArrowUp, type LucideIcon } from "lucide-react";
import { Card } from "../../../components/ui/index.js";
import { cn } from "../../../lib/cn.js";
import type { SemanticTone } from "../../../domain/definitions.js";

export type KpiTrend = "up" | "down" | "flat";

export interface DashboardKpiCardProps {
  label: string;
  /** Pre-formatted value string (tabular numerals applied here). */
  value: string;
  unit?: string;
  /** Concise supporting context beneath the value. */
  context?: string;
  /** Overall tone (drives only a restrained accent, never the whole card). */
  tone?: SemanticTone;
  /** Optional trend, shown as a directional icon + text (not color-only). */
  trend?: KpiTrend;
  trendLabel?: string;
  /** Optional small attention cue, e.g. "4 overdue". */
  attentionLabel?: string;
  attentionTone?: SemanticTone;
  /** Optional screen-reader-only elaboration. */
  srDescription?: string;
}

const TONE_TEXT: Record<SemanticTone, string> = {
  neutral: "text-fg-muted",
  info: "text-info",
  brand: "text-brand-text",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  critical: "text-result-critical",
};

const TREND_ICON: Record<KpiTrend, LucideIcon> = {
  up: ArrowUp,
  down: ArrowDown,
  flat: ArrowRight,
};

/**
 * One dashboard KPI. Restrained by design: the figure stays in the default text
 * color (calm), tone/trend/attention are small secondary cues that always pair
 * with text, and values use tabular numerals. No mini-charts, no giant type.
 */
export function DashboardKpiCard({
  label,
  value,
  unit,
  context,
  trend,
  trendLabel,
  attentionLabel,
  attentionTone = "warning",
  srDescription,
}: DashboardKpiCardProps) {
  const TrendIcon = trend ? TREND_ICON[trend] : null;
  return (
    <Card
      variant="default"
      padding="md"
      className="flex min-w-0 flex-col gap-2"
    >
      <p className="text-xs font-medium uppercase tracking-wide text-fg-muted">
        {label}
      </p>
      <p className="flex items-baseline gap-1">
        <span className="font-numeric text-3xl font-bold leading-none tabular-nums text-fg">
          {value}
        </span>
        {unit ? (
          <span className="text-sm font-medium text-fg-subtle">{unit}</span>
        ) : null}
        {srDescription ? (
          <span className="sr-only">{srDescription}</span>
        ) : null}
      </p>

      {trend && trendLabel ? (
        <p className="flex items-center gap-1 text-sm text-fg-muted">
          {TrendIcon ? (
            <TrendIcon
              className="size-3.5 shrink-0 text-fg-subtle"
              aria-hidden="true"
            />
          ) : null}
          <span>{trendLabel}</span>
        </p>
      ) : null}

      {context ? <p className="text-sm text-fg-muted">{context}</p> : null}

      {attentionLabel ? (
        <p
          className={cn(
            "mt-auto flex items-center gap-1.5 pt-1 text-xs font-medium",
            TONE_TEXT[attentionTone],
          )}
        >
          <span
            aria-hidden="true"
            className="size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: "currentColor" }}
          />
          {attentionLabel}
        </p>
      ) : null}
    </Card>
  );
}
