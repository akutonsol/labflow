import {
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  ORDER_PRIORITY_VALUES,
  ORDER_PRIORITY_METADATA,
} from "../../../../domain/definitions.js";
import {
  ACCESSIONING_QUEUE_VALUES,
  QUEUE_GROUP_LABELS,
  type AccessioningDepartmentOption,
  type AccessioningFilters as Filters,
} from "../model/index.js";

const QUEUE_OPTIONS = ACCESSIONING_QUEUE_VALUES.map((value) => ({
  value,
  label: QUEUE_GROUP_LABELS[value],
}));
const PRIORITY_OPTIONS = ORDER_PRIORITY_VALUES.map((value) => ({
  value,
  label: ORDER_PRIORITY_METADATA[value].label,
}));

export interface AccessioningFiltersProps {
  filters: Filters;
  onChange: (next: Filters, options?: { replace?: boolean }) => void;
  onClearAll: () => void;
  departments: readonly AccessioningDepartmentOption[];
  activeCount: number;
  activeSummary: string;
  resultCount: string;
}

/**
 * Accessioning queue filters: composes the generic FilterBar / SearchField /
 * SelectFilter / ActiveFilterSummary. Search updates the URL via `replace`; the
 * selects push a history entry. Knows the accessioning domain; owns no generic
 * component behavior.
 */
export function AccessioningFilters({
  filters,
  onChange,
  onClearAll,
  departments,
  activeCount,
  activeSummary,
  resultCount,
}: AccessioningFiltersProps) {
  const departmentOptions = departments.map((d) => ({
    value: d.id,
    label: d.name,
  }));
  return (
    <FilterBar
      search={
        <SearchField
          label="Search queue"
          placeholder="Accession, order, patient, test or site"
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
            label="Queue"
            value={filters.queue}
            onChange={(queue) => onChange({ ...filters, queue })}
            options={QUEUE_OPTIONS}
            allOption={{ value: "all", label: "All groups" }}
          />
          <SelectFilter
            label="Priority"
            value={filters.priority}
            onChange={(priority) => onChange({ ...filters, priority })}
            options={PRIORITY_OPTIONS}
            allOption={{ value: "all", label: "All priorities" }}
          />
          <SelectFilter
            label="Department"
            value={filters.department}
            onChange={(department) => onChange({ ...filters, department })}
            options={departmentOptions}
            allOption={{ value: "all", label: "All departments" }}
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
