import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  AccessibleChartSummary,
  ChartEmptyState,
  ChartLegend,
  ChartPanel,
  ChartTooltip,
  CHART_VAR,
} from "../../../components/charts/index.js";
import type { WorkItemStatus } from "../../../domain/definitions.js";
import type { WorkItemStatusSeries } from "../model/types.js";
import { formatPercent } from "./format.js";

/** Distinct colors per open status, mirroring the status badges. */
const STATUS_COLOR: Record<WorkItemStatus, string> = {
  queued: CHART_VAR.statusPending,
  assigned: CHART_VAR.info,
  "in-progress": CHART_VAR.statusInProgress,
  "awaiting-review": CHART_VAR.warning,
  blocked: CHART_VAR.danger,
  completed: CHART_VAR.success, // excluded from this chart
};

interface StatusDatum {
  status: WorkItemStatus;
  label: string;
  count: number;
  percentage: number | null;
}

function StatusTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: StatusDatum }[];
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0]!.payload;
  return (
    <ChartTooltip
      title={p.label}
      rows={[
        { label: "Count", value: String(p.count) },
        { label: "Share", value: formatPercent(p.percentage) },
      ]}
    />
  );
}

export interface WorkStatusChartProps {
  series: WorkItemStatusSeries;
}

/**
 * Donut of the open work-item workload (completed excluded; blocked included).
 * The adjacent text legend is the primary exact reading surface; the donut
 * center shows the total active count. No tiny labels around the ring.
 */
export function WorkStatusChart({ series }: WorkStatusChartProps) {
  const data = series.categories.filter((c) => c.count > 0);
  const isEmpty = series.total === 0;

  return (
    <ChartPanel
      title="Active work distribution"
      context="Completed items excluded"
      empty={isEmpty}
      emptyState={<ChartEmptyState message="No active work items." />}
      summary={
        <AccessibleChartSummary
          caption={`Open work items by status (total ${series.total}); completed items excluded.`}
          columns={["Status", "Count", "Share"]}
          rows={series.categories.map((c) => [
            c.label,
            c.count,
            formatPercent(c.percentage),
          ])}
        />
      }
      legend={
        <ChartLegend
          items={series.categories.map((c) => ({
            label: c.label,
            colorVar: STATUS_COLOR[c.status],
            count: c.count,
            percent: formatPercent(c.percentage),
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
            {series.total}
          </span>
          <span className="text-xs text-fg-subtle">active</span>
        </div>
      </div>
    </ChartPanel>
  );
}
