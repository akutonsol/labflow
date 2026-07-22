import {
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  SPECIMEN_STATUS_VALUES,
  SPECIMEN_STATUS_METADATA,
  SPECIMEN_INTEGRITY_VALUES,
  SPECIMEN_INTEGRITY_METADATA,
  ORDER_PRIORITY_VALUES,
  ORDER_PRIORITY_METADATA,
} from "../../../../domain/definitions.js";
import type {
  SpecimenDepartmentOption,
  SpecimenListFilters,
} from "../model/types.js";

const STATUS_OPTIONS = SPECIMEN_STATUS_VALUES.map((value) => ({
  value,
  label: SPECIMEN_STATUS_METADATA[value].label,
}));
const INTEGRITY_OPTIONS = SPECIMEN_INTEGRITY_VALUES.map((value) => ({
  value,
  label: SPECIMEN_INTEGRITY_METADATA[value].label,
}));
const PRIORITY_OPTIONS = ORDER_PRIORITY_VALUES.map((value) => ({
  value,
  label: ORDER_PRIORITY_METADATA[value].label,
}));

export interface SpecimenFilterBarProps {
  filters: SpecimenListFilters;
  onChange: (
    next: SpecimenListFilters,
    options?: { replace?: boolean },
  ) => void;
  onClearAll: () => void;
  departments: readonly SpecimenDepartmentOption[];
  activeCount: number;
  activeSummary: string;
  /** Live result count for the search field, e.g. "12 of 36 specimens". */
  resultCount: string;
}

/**
 * Specimen filter bar: composes the generic FilterBar / SearchField /
 * SelectFilter / ActiveFilterSummary. Search updates the URL via `replace` (no
 * history spam); the selects push a history entry. Knows the specimen domain;
 * owns no generic component behavior.
 */
export function SpecimenFilterBar({
  filters,
  onChange,
  onClearAll,
  departments,
  activeCount,
  activeSummary,
  resultCount,
}: SpecimenFilterBarProps) {
  const departmentOptions = departments.map((d) => ({
    value: d.id,
    label: d.name,
  }));

  return (
    <FilterBar
      search={
        <SearchField
          label="Search specimens"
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
            label="Status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
            options={STATUS_OPTIONS}
            allOption={{ value: "all", label: "All statuses" }}
          />
          <SelectFilter
            label="Department"
            value={filters.department}
            onChange={(department) => onChange({ ...filters, department })}
            options={departmentOptions}
            allOption={{ value: "all", label: "All departments" }}
          />
          <SelectFilter
            label="Integrity"
            value={filters.integrity}
            onChange={(integrity) => onChange({ ...filters, integrity })}
            options={INTEGRITY_OPTIONS}
            allOption={{ value: "all", label: "All integrity" }}
          />
          <SelectFilter
            label="Priority"
            value={filters.priority}
            onChange={(priority) => onChange({ ...filters, priority })}
            options={PRIORITY_OPTIONS}
            allOption={{ value: "all", label: "All priorities" }}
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
