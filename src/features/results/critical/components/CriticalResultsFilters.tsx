import {
  FilterBar,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  RESULT_STATUS_VALUES,
  RESULT_STATUS_METADATA,
  RESULT_INTERPRETATION_METADATA,
} from "../../../../domain/definitions.js";
import {
  CRITICAL_INTERPRETATIONS,
  type CriticalDepartmentOption,
  type CriticalResultsFilters as Filters,
} from "../model/types.js";

const INTERPRETATION_OPTIONS = CRITICAL_INTERPRETATIONS.map((value) => ({
  value,
  label: RESULT_INTERPRETATION_METADATA[value].label,
}));
const STATUS_OPTIONS = RESULT_STATUS_VALUES.map((value) => ({
  value,
  label: RESULT_STATUS_METADATA[value].label,
}));

export interface CriticalResultsFiltersProps {
  filters: Filters;
  onChange: (next: Filters) => void;
  onClearAll: () => void;
  departments: readonly CriticalDepartmentOption[];
  activeCount: number;
  activeSummary: string;
}

/**
 * Restrained filter bar for the critical workspace: Interpretation / Department /
 * Status only. **No search** — a two-record dataset does not benefit from one, and
 * every identifier is already visible in the queue. Selects push a history entry.
 */
export function CriticalResultsFilters({
  filters,
  onChange,
  onClearAll,
  departments,
  activeCount,
  activeSummary,
}: CriticalResultsFiltersProps) {
  return (
    <FilterBar
      filters={
        <>
          <SelectFilter
            label="Interpretation"
            value={filters.interpretation}
            onChange={(interpretation) =>
              onChange({ ...filters, interpretation })
            }
            options={INTERPRETATION_OPTIONS}
            allOption={{ value: "all", label: "All critical" }}
          />
          <SelectFilter
            label="Department"
            value={filters.department}
            onChange={(department) => onChange({ ...filters, department })}
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
            allOption={{ value: "all", label: "All departments" }}
          />
          <SelectFilter
            label="Workflow status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
            options={STATUS_OPTIONS}
            allOption={{ value: "all", label: "All statuses" }}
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
