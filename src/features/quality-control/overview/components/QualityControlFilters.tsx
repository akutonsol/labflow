import {
  FilterBar,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  QUALITY_CONTROL_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import type { QcFilterOption, QcFilters } from "../model/types.js";

const STATUS_OPTIONS = QUALITY_CONTROL_STATUS_VALUES.map((value) => ({
  value,
  label: QUALITY_CONTROL_STATUS_METADATA[value].label,
}));

export interface QualityControlFiltersProps {
  filters: QcFilters;
  onChange: (next: QcFilters) => void;
  onClearAll: () => void;
  departments: readonly QcFilterOption[];
  tests: readonly QcFilterOption[];
  equipment: readonly QcFilterOption[];
  controlLots: readonly QcFilterOption[];
  activeCount: number;
  activeSummary: string;
  resultCount: string;
}

/**
 * The QC overview filter bar: Department / QC status / Test / Equipment / Control
 * lot — each justified by the dataset. No free-text/patient-like search. Selects
 * push a history entry; Clear-all removes only QC keys.
 */
export function QualityControlFilters({
  filters,
  onChange,
  onClearAll,
  departments,
  tests,
  equipment,
  controlLots,
  activeCount,
  activeSummary,
  resultCount,
}: QualityControlFiltersProps) {
  const opts = (items: readonly QcFilterOption[]) =>
    items.map((o) => ({ value: o.id, label: o.label }));
  return (
    <FilterBar
      filters={
        <>
          <SelectFilter
            label="Department"
            value={filters.department}
            onChange={(department) => onChange({ ...filters, department })}
            options={opts(departments)}
            allOption={{ value: "all", label: "All departments" }}
          />
          <SelectFilter
            label="QC status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
            options={STATUS_OPTIONS}
            allOption={{ value: "all", label: "All statuses" }}
          />
          <SelectFilter
            label="Test"
            value={filters.test}
            onChange={(test) => onChange({ ...filters, test })}
            options={opts(tests)}
            allOption={{ value: "all", label: "All tests" }}
          />
          <SelectFilter
            label="Equipment"
            value={filters.equipment}
            onChange={(equipment) => onChange({ ...filters, equipment })}
            options={opts(equipment)}
            allOption={{ value: "all", label: "All equipment" }}
          />
          <SelectFilter
            label="Control lot"
            value={filters.lot}
            onChange={(lot) => onChange({ ...filters, lot })}
            options={opts(controlLots)}
            allOption={{ value: "all", label: "All control lots" }}
          />
        </>
      }
      actions={
        activeCount > 0 ? (
          <Button variant="secondary" size="sm" onClick={onClearAll}>
            Clear all filters
          </Button>
        ) : undefined
      }
      activeSummary={
        <>
          <p className="text-sm text-fg-muted" aria-live="polite">
            {resultCount}
          </p>
          <ActiveFilterSummary
            count={activeCount}
            summary={activeSummary}
            onClearAll={onClearAll}
          />
        </>
      }
    />
  );
}
