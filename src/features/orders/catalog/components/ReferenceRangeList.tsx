import { Badge } from "../../../../components/ui/index.js";
import type { CatalogReferenceRange } from "../model/types.js";

const SEX_LABEL: Record<string, string> = {
  any: "All patients",
  female: "Female",
  male: "Male",
};

export interface ReferenceRangeListProps {
  ranges: readonly CatalogReferenceRange[];
}

function applicabilityText(range: CatalogReferenceRange): string {
  const sex = SEX_LABEL[range.applicabilitySex] ?? range.applicabilitySex;
  if (range.ageMinYears !== null && range.ageMaxYears !== null)
    return `${sex} · Ages ${range.ageMinYears}–${range.ageMaxYears}`;
  if (range.ageMinYears !== null) return `${sex} · Ages ${range.ageMinYears}+`;
  if (range.ageMaxYears !== null)
    return `${sex} · Up to age ${range.ageMaxYears}`;
  return sex;
}

/**
 * Reference-range presentation — stored fictional demonstration values, shown
 * without any interpretation, comparison, or normal/abnormal evaluation. Each
 * range lists its applicability, display text, stored numeric bounds, and stored
 * critical bounds when present. Semantic list markup.
 */
export function ReferenceRangeList({ ranges }: ReferenceRangeListProps) {
  if (ranges.length === 0)
    return (
      <p className="text-sm text-fg-subtle">None configured for this test.</p>
    );

  return (
    <ul className="flex flex-col gap-2">
      {ranges.map((range) => {
        const hasBounds =
          range.lowerBound !== null || range.upperBound !== null;
        const hasCritical =
          range.criticalLowerBound !== null ||
          range.criticalUpperBound !== null;
        return (
          <li
            key={range.id}
            className="flex flex-col gap-1.5 rounded-control border border-border bg-surface-sunken px-3 py-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-fg">
                {applicabilityText(range)}
              </span>
              <Badge tone={range.active ? "neutral" : "warning"}>
                {range.active ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="text-sm text-fg">
              {range.displayText}
              {range.unit && !range.displayText.includes(range.unit) ? (
                <span className="text-fg-muted"> {range.unit}</span>
              ) : null}
            </p>
            {hasBounds ? (
              <p className="text-xs tabular-nums text-fg-muted">
                Stored bounds:{" "}
                {range.lowerBound !== null ? `lower ${range.lowerBound}` : "—"}{" "}
                /{" "}
                {range.upperBound !== null ? `upper ${range.upperBound}` : "—"}
                {range.unit ? ` ${range.unit}` : ""}
              </p>
            ) : null}
            {hasCritical ? (
              <p className="text-xs tabular-nums text-fg-muted">
                Stored critical bounds:{" "}
                {range.criticalLowerBound !== null
                  ? `below ${range.criticalLowerBound}`
                  : "—"}{" "}
                /{" "}
                {range.criticalUpperBound !== null
                  ? `above ${range.criticalUpperBound}`
                  : "—"}
                {range.unit ? ` ${range.unit}` : ""}
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
