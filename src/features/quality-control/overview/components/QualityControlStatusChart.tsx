import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  AccessibleChartSummary,
  ChartEmptyState,
  ChartLegend,
  ChartPanel,
  ChartTooltip,
  CHART_VAR,
} from "../../../../components/charts/index.js";
import type { QualityControlStatus } from "../../../../domain/definitions.js";
import type { QcStatusCategory } from "../model/types.js";

/** Distinct colors per stored QC status, mirroring the status badges. */
const STATUS_COLOR: Record<QualityControlStatus, string> = {
  scheduled: CHART_VAR.statusPending,
  "in-progress": CHART_VAR.statusInProgress,
  passed: CHART_VAR.success,
  warning: CHART_VAR.warning,
  failed: CHART_VAR.danger,
  "under-review": CHART_VAR.info,
};

function pct(v: number | null): string {
  return v === null ? "—" : `${Math.round(v * 100)}%`;
}

function StatusTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: QcStatusCategory }[];
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0]!.payload;
  return (
    <ChartTooltip
      title={p.label}
      rows={[
        { label: "Runs", value: String(p.count) },
        { label: "Share", value: pct(p.percentage) },
      ]}
    />
  );
}

export interface QualityControlStatusChartProps {
  categories: readonly QcStatusCategory[];
  total: number;
}

/**
 * A distribution of stored QC-run **statuses** (not a measurement trend — the
 * fictional dataset stores no coherent multi-point measurement series, so a
 * Levey-Jennings trend would be fabricated). It plots stored status *counts* only;
 * it calculates no control limits, mean/SD, pass rate, or QC-rule evaluation. The
 * adjacent legend + accessible table are the exact reading surface; the donut is
 * supplemental. Animation is disabled (reduced-motion-safe).
 */
export function QualityControlStatusChart({
  categories,
  total,
}: QualityControlStatusChartProps) {
  const data = categories.filter((c) => c.count > 0);
  const isEmpty = total === 0;

  return (
    <ChartPanel
      title="QC runs by stored status"
      context="Distribution of stored statuses — not a control-rule evaluation"
      empty={isEmpty}
      emptyState={
        <ChartEmptyState message="No quality-control runs to chart." />
      }
      summary={
        <AccessibleChartSummary
          caption={`Quality-control runs by stored status (total ${total}).`}
          columns={["Status", "Runs", "Share"]}
          rows={categories.map((c) => [c.label, c.count, pct(c.percentage)])}
        />
      }
      legend={
        <ChartLegend
          items={categories.map((c) => ({
            label: c.label,
            colorVar: STATUS_COLOR[c.status],
            count: c.count,
            percent: pct(c.percentage),
          }))}
        />
      }
    >
      <div className="relative">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Tooltip content={<StatusTooltip />} />
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={1}
              stroke={CHART_VAR.track}
              isAnimationActive={false}
            >
              {data.map((c) => (
                <Cell key={c.status} fill={STATUS_COLOR[c.status]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-numeric text-2xl font-bold tabular-nums text-fg">
            {total}
          </span>
          <span className="text-xs text-fg-subtle">QC runs</span>
        </div>
      </div>
      <p className="mt-3 text-xs text-fg-subtle">
        The chart shows the distribution of stored fictional QC statuses. It
        does not calculate control limits, evaluate QC rules, or plot a
        measurement trend.
      </p>
    </ChartPanel>
  );
}
