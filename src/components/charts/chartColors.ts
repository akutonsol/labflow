/**
 * Chart color references — **semantic CSS variables only** (never raw
 * hex/rgb/hsl). Recharts and inline swatches resolve `var(--lf-*)` at paint, so
 * charts re-skin with the theme and switch correctly between light and dark.
 *
 * Category identity in a chart never relies on color alone — every series is
 * also carried by axis labels, a text legend, and an accessible summary.
 */
import type { SemanticTone } from "../../domain/definitions.js";

/** The semantic vars charts may paint with. */
export const CHART_VAR = {
  brand: "var(--lf-brand)",
  brandSubtle: "var(--lf-brand-subtle)",
  info: "var(--lf-info)",
  success: "var(--lf-success)",
  warning: "var(--lf-warning)",
  danger: "var(--lf-danger)",
  critical: "var(--lf-result-critical)",
  statusPending: "var(--lf-status-pending)",
  statusInProgress: "var(--lf-status-in-progress)",
  neutral: "var(--lf-text-subtle)",
  axis: "var(--lf-text-muted)",
  grid: "var(--lf-divider)",
  track: "var(--lf-surface-sunken)",
} as const;

const TONE_TO_VAR: Record<SemanticTone, string> = {
  neutral: CHART_VAR.neutral,
  info: CHART_VAR.info,
  brand: CHART_VAR.brand,
  success: CHART_VAR.success,
  warning: CHART_VAR.warning,
  danger: CHART_VAR.danger,
  critical: CHART_VAR.critical,
};

/** Resolve a domain semantic tone to its chart CSS variable. */
export function toneChartColor(tone: SemanticTone): string {
  return TONE_TO_VAR[tone];
}
