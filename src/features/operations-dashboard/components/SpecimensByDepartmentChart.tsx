import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AccessibleChartSummary,
  ChartEmptyState,
  ChartPanel,
  ChartTooltip,
  CHART_VAR,
} from "../../../components/charts/index.js";
import type { DepartmentVolumeSeries } from "../model/types.js";
import { formatPercent } from "./format.js";

interface DeptDatum {
  code: string;
  label: string;
  count: number;
  percentage: number | null;
}

function DeptTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: DeptDatum }[];
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0]!.payload;
  return (
    <ChartTooltip
      title={p.label}
      rows={[
        { label: "Received today", value: String(p.count) },
        { label: "Share", value: formatPercent(p.percentage) },
      ]}
    />
  );
}

export interface SpecimensByDepartmentChartProps {
  series: DepartmentVolumeSeries;
}

/**
 * Horizontal bar chart of today's received specimens by department. All six
 * departments appear in canonical order (never reordered by count); a zero
 * department keeps its labeled axis row. A single brand series is used —
 * department identity comes from the labels, not from six decorative colors.
 */
export function SpecimensByDepartmentChart({
  series,
}: SpecimensByDepartmentChartProps) {
  const data: DeptDatum[] = series.categories.map((c) => ({
    code: c.code,
    label: c.label,
    count: c.count,
    percentage: c.percentage,
  }));
  const isEmpty = series.total === 0;

  return (
    <ChartPanel
      title="Specimens by department"
      context="Received today"
      empty={isEmpty}
      emptyState={<ChartEmptyState message="No specimens received today." />}
      summary={
        <AccessibleChartSummary
          caption="Specimens received today by department, with count and share of today's total."
          columns={["Department", "Received", "Share"]}
          rows={series.categories.map((c) => [
            c.label,
            c.count,
            formatPercent(c.percentage),
          ])}
        />
      }
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 12, bottom: 4, left: 4 }}
        >
          <CartesianGrid horizontal={false} stroke={CHART_VAR.grid} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fill: CHART_VAR.axis, fontSize: 11 }}
            stroke={CHART_VAR.grid}
          />
          <YAxis
            type="category"
            dataKey="code"
            width={44}
            tick={{ fill: CHART_VAR.axis, fontSize: 11 }}
            stroke={CHART_VAR.grid}
          />
          <Tooltip
            content={<DeptTooltip />}
            cursor={{ fill: CHART_VAR.track, opacity: 0.4 }}
          />
          <Bar
            dataKey="count"
            fill={CHART_VAR.brand}
            radius={[0, 3, 3, 0]}
            isAnimationActive={false}
            maxBarSize={20}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartPanel>
  );
}
