import type { CatalogSummary as CatalogSummaryModel } from "../model/types.js";

export interface CatalogSummaryProps {
  summary: CatalogSummaryModel;
}

/**
 * A restrained one-line catalog summary — counts only, never a dashboard. When
 * filters are active it also states how many tests are shown, preserving the
 * overall catalog context.
 */
export function CatalogSummary({ summary }: CatalogSummaryProps) {
  const stat = (n: number, one: string, many: string) =>
    `${n} ${n === 1 ? one : many}`;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-muted">
      <span className="font-numeric tabular-nums text-fg">
        {summary.isFiltered
          ? `${summary.filteredTests} of ${summary.totalTests} tests shown`
          : stat(summary.totalTests, "test", "tests")}
      </span>
      <span aria-hidden="true" className="text-fg-subtle">
        ·
      </span>
      <span>{stat(summary.totalPanels, "panel", "panels")}</span>
      <span aria-hidden="true" className="text-fg-subtle">
        ·
      </span>
      <span>{stat(summary.departmentCount, "department", "departments")}</span>
      <span aria-hidden="true" className="text-fg-subtle">
        ·
      </span>
      <span>
        {stat(
          summary.totalReferenceRanges,
          "reference range",
          "reference ranges",
        )}
      </span>
    </p>
  );
}
