import {
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  QUALITY_CONTROL_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import type { QcRunFilterOption, QcRunsFilters } from "../model/types.js";

const STATUS_OPTIONS = QUALITY_CONTROL_STATUS_VALUES.map((value) => ({
  value,
  label: QUALITY_CONTROL_STATUS_METADATA[value].label,
}));
const ATTENTION_OPTIONS = [
  { value: "needs-attention", label: "Needs attention" },
  { value: "no-attention", label: "No attention" },
];

export interface QualityControlRunsFilterBarProps {
  filters: QcRunsFilters;
  onChange: (next: QcRunsFilters, options?: { replace?: boolean }) => void;
  onClearAll: () => void;
  departments: readonly QcRunFilterOption[];
  tests: readonly QcRunFilterOption[];
  equipment: readonly QcRunFilterOption[];
  controlLots: readonly QcRunFilterOption[];
  activeCount: number;
  activeSummary: string;
  resultCount: string;
}

/**
 * The QC Runs Registry filter bar. Composes the generic FilterBar / SearchField /
 * SelectFilter / ActiveFilterSummary. Search updates the URL via `replace`; the
 * selects push a history entry. Search matches identifiers + relationship context
 * (and stored presentation-safe warning text) only — never patient/result/order/
 * specimen data.
 */
export function QualityControlRunsFilterBar({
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
}: QualityControlRunsFilterBarProps) {
  return (
    <FilterBar
      search={
        <SearchField
          label="Search QC runs"
          placeholder="Run, test, control lot, equipment or department"
          value={filters.search}
          onChange={(search) =>
            onChange({ ...filters, search }, { replace: true })
          }
          resultCount={resultCount}
        />
      }
      filters={
        <>
          <SelectFilter
            label="QC status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
            options={STATUS_OPTIONS}
            allOption={{ value: "all", label: "All statuses" }}
          />
          <SelectFilter
            label="Attention"
            value={filters.attention}
            onChange={(attention) =>
              onChange({
                ...filters,
                attention: attention as QcRunsFilters["attention"],
              })
            }
            options={ATTENTION_OPTIONS}
            allOption={{ value: "all", label: "All runs" }}
          />
          <SelectFilter
            label="Department"
            value={filters.department}
            onChange={(department) => onChange({ ...filters, department })}
            options={departments.map((d) => ({ value: d.id, label: d.label }))}
            allOption={{ value: "all", label: "All departments" }}
          />
          <SelectFilter
            label="Test"
            value={filters.test}
            onChange={(test) => onChange({ ...filters, test })}
            options={tests.map((t) => ({ value: t.id, label: t.label }))}
            allOption={{ value: "all", label: "All tests" }}
          />
          <SelectFilter
            label="Equipment"
            value={filters.equipment}
            onChange={(equipment) => onChange({ ...filters, equipment })}
            options={equipment.map((e) => ({ value: e.id, label: e.label }))}
            allOption={{ value: "all", label: "All equipment" }}
          />
          <SelectFilter
            label="Control lot"
            value={filters.lot}
            onChange={(lot) => onChange({ ...filters, lot })}
            options={controlLots.map((l) => ({ value: l.id, label: l.label }))}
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
        <ActiveFilterSummary
          count={activeCount}
          summary={activeSummary}
          onClearAll={onClearAll}
        />
      }
    />
  );
}
