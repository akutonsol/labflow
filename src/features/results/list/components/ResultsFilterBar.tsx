import {
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  RESULT_STATUS_VALUES,
  RESULT_STATUS_METADATA,
  RESULT_INTERPRETATION_VALUES,
  RESULT_INTERPRETATION_METADATA,
  ORDER_PRIORITY_VALUES,
  ORDER_PRIORITY_METADATA,
} from "../../../../domain/definitions.js";
import type {
  ResultsDepartmentOption,
  ResultsFilters,
} from "../model/types.js";

const STATUS_OPTIONS = RESULT_STATUS_VALUES.map((value) => ({
  value,
  label: RESULT_STATUS_METADATA[value].label,
}));
const INTERPRETATION_OPTIONS = RESULT_INTERPRETATION_VALUES.map((value) => ({
  value,
  label: RESULT_INTERPRETATION_METADATA[value].label,
}));
const PRIORITY_OPTIONS = ORDER_PRIORITY_VALUES.map((value) => ({
  value,
  label: ORDER_PRIORITY_METADATA[value].label,
}));
const KIND_OPTIONS = [
  { value: "numeric", label: "Numeric" },
  { value: "textual", label: "Textual" },
  { value: "qualitative", label: "Qualitative" },
];

export interface ResultsFilterBarProps {
  filters: ResultsFilters;
  onChange: (next: ResultsFilters, options?: { replace?: boolean }) => void;
  onClearAll: () => void;
  departments: readonly ResultsDepartmentOption[];
  activeCount: number;
  activeSummary: string;
  resultCount: string;
}

/**
 * The Results Registry filter bar. Composes the generic FilterBar / SearchField /
 * SelectFilter / ActiveFilterSummary. Search updates the URL via `replace`; the
 * selects push a history entry. Search matches identifiers + relationship context
 * only — never the fictional result payload.
 */
export function ResultsFilterBar({
  filters,
  onChange,
  onClearAll,
  departments,
  activeCount,
  activeSummary,
  resultCount,
}: ResultsFilterBarProps) {
  return (
    <FilterBar
      search={
        <SearchField
          label="Search results"
          placeholder="Result, test, accession, order, patient or department"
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
            label="Result status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
            options={STATUS_OPTIONS}
            allOption={{ value: "all", label: "All statuses" }}
          />
          <SelectFilter
            label="Interpretation"
            value={filters.interpretation}
            onChange={(interpretation) =>
              onChange({ ...filters, interpretation })
            }
            options={INTERPRETATION_OPTIONS}
            allOption={{ value: "all", label: "All interpretations" }}
          />
          <SelectFilter
            label="Department"
            value={filters.department}
            onChange={(department) => onChange({ ...filters, department })}
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
            allOption={{ value: "all", label: "All departments" }}
          />
          <SelectFilter
            label="Priority"
            value={filters.priority}
            onChange={(priority) => onChange({ ...filters, priority })}
            options={PRIORITY_OPTIONS}
            allOption={{ value: "all", label: "All priorities" }}
          />
          <SelectFilter
            label="Value kind"
            value={filters.kind}
            onChange={(kind) => onChange({ ...filters, kind })}
            options={KIND_OPTIONS}
            allOption={{ value: "all", label: "All value kinds" }}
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
