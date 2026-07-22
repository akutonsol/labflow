import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AccessibleChartSummary,
  ChartEmptyState,
  ChartLegend,
  ChartPanel,
  ChartTooltip,
  CHART_VAR,
} from "../../../components/charts/index.js";
import type { TurnaroundTrendSeries } from "../model/types.js";
import { formatPercent, shortDate } from "./format.js";

interface TooltipPayloadItem {
  payload: {
    date: string;
    completedCount: number;
    compliantCount: number;
    noncompliantCount: number;
    compliancePercent: number | null;
  };
}

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0]!.payload;
  return (
    <ChartTooltip
      title={shortDate(p.date)}
      rows={[
        { label: "Completed", value: String(p.completedCount) },
        { label: "Within target", value: String(p.compliantCount) },
        { label: "Missed target", value: String(p.noncompliantCount) },
        { label: "Compliance", value: formatPercent(p.compliancePercent) },
      ]}
    />
  );
}

export interface TurnaroundTrendChartProps {
  series: TurnaroundTrendSeries;
}

/**
 * Daily completed volume (bars) and turnaround compliance (line) across the
 * trailing 14-day window. Zero-activity days show honestly (no bar); null
 * compliance days are gaps in the line (never interpolated).
 */
export function TurnaroundTrendChart({ series }: TurnaroundTrendChartProps) {
  const data = series.points.map((p) => ({
    ...p,
    dateLabel: shortDate(p.date),
  }));
  const isEmpty = series.points.every((p) => p.completedCount === 0);

  return (
    <ChartPanel
      title="Turnaround performance"
      context="Trailing 14 days · Fictional operational targets"
      empty={isEmpty}
      emptyState={
        <ChartEmptyState message="No completed work in this range." />
      }
      summary={
        <AccessibleChartSummary
          caption="Turnaround performance by day: completed, within target, missed target, and compliance percentage."
          columns={[
            "Date",
            "Completed",
            "Within target",
            "Missed",
            "Compliance",
          ]}
          rows={series.points.map((p) => [
            shortDate(p.date),
            p.completedCount,
            p.compliantCount,
            p.noncompliantCount,
            formatPercent(p.compliancePercent),
          ])}
        />
      }
      legend={
        <ChartLegend
          items={[
            { label: "Completed volume", colorVar: CHART_VAR.brandSubtle },
            { label: "Compliance %", colorVar: CHART_VAR.brand },
          ]}
        />
      }
    >
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 4, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke={CHART_VAR.grid} />
          <XAxis
            dataKey="dateLabel"
            tick={{ fill: CHART_VAR.axis, fontSize: 11 }}
            stroke={CHART_VAR.grid}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            yAxisId="pct"
            domain={[0, 100]}
            width={44}
            tick={{ fill: CHART_VAR.axis, fontSize: 11 }}
            stroke={CHART_VAR.grid}
            tickFormatter={(v) => `${v}%`}
          />
          <YAxis
            yAxisId="count"
            orientation="right"
            width={28}
            allowDecimals={false}
            tick={{ fill: CHART_VAR.axis, fontSize: 11 }}
            stroke={CHART_VAR.grid}
          />
          <Tooltip
            content={<TrendTooltip />}
            cursor={{ fill: CHART_VAR.track, opacity: 0.4 }}
          />
          <Bar
            yAxisId="count"
            dataKey="completedCount"
            fill={CHART_VAR.brandSubtle}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
            maxBarSize={22}
          />
          <Line
            yAxisId="pct"
            type="monotone"
            dataKey="compliancePercent"
            stroke={CHART_VAR.brand}
            strokeWidth={2}
            dot={{ r: 2, fill: CHART_VAR.brand }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </ChartPanel>
  );
}
