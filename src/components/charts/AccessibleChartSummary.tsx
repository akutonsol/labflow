import { cn } from "../../lib/cn.js";

export interface AccessibleChartSummaryProps {
  /** Describes the chart, e.g. "Turnaround performance, trailing 14 days". */
  caption: string;
  columns: readonly string[];
  rows: ReadonlyArray<readonly (string | number)[]>;
  /** Visually hidden by default; set false to render it visibly. */
  visuallyHidden?: boolean;
  className?: string;
}

/**
 * A compact, semantic `<table>` that mirrors a chart's data for screen readers
 * (and as a no-JS/print fallback). It is the authoritative text reading surface
 * — chart tooltips are only supplemental.
 *
 * When hidden it is wrapped in a `sr-only` **div**, not applied to the `<table>`
 * directly: a table box ignores `sr-only`'s `width:1px` (table layout sizes to
 * content), so an absolutely-positioned sr-only table would escape and cause
 * viewport overflow. The div clips it correctly.
 */
export function AccessibleChartSummary({
  caption,
  columns,
  rows,
  visuallyHidden = true,
  className,
}: AccessibleChartSummaryProps) {
  const table = (
    <table
      className={cn(
        visuallyHidden ? undefined : "w-full border-collapse text-sm",
        className,
      )}
    >
      <caption className={visuallyHidden ? undefined : "sr-only"}>
        {caption}
      </caption>
      <thead>
        <tr>
          {columns.map((c) => (
            <th
              key={c}
              scope="col"
              className={visuallyHidden ? undefined : "px-2 py-1 text-left"}
            >
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (
              <td key={j} className={visuallyHidden ? undefined : "px-2 py-1"}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return visuallyHidden ? <div className="sr-only">{table}</div> : table;
}
