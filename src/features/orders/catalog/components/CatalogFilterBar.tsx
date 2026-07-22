import {
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  CATALOG_RESULT_KIND_VALUES,
  RESULT_KIND_LABELS,
  type CatalogDepartment,
  type CatalogFilters,
} from "../model/types.js";

const RESULT_KIND_OPTIONS = CATALOG_RESULT_KIND_VALUES.map((value) => ({
  value,
  label: RESULT_KIND_LABELS[value],
}));

export interface CatalogFilterBarProps {
  filters: CatalogFilters;
  onChange: (next: CatalogFilters, options?: { replace?: boolean }) => void;
  onClearAll: () => void;
  departments: readonly CatalogDepartment[];
  activeCount: number;
  activeSummary: string;
  /** Live result count for the search field, e.g. "12 of 18 tests". */
  resultCount: string;
}

/**
 * Test Catalog filter bar: composes the generic FilterBar / SearchField /
 * SelectFilter / ActiveFilterSummary. Search updates the URL via `replace` (no
 * history spam); the selects push a history entry. Knows the catalog domain;
 * owns no generic component behavior.
 */
export function CatalogFilterBar({
  filters,
  onChange,
  onClearAll,
  departments,
  activeCount,
  activeSummary,
  resultCount,
}: CatalogFilterBarProps) {
  const departmentOptions = departments.map((d) => ({
    value: d.id,
    label: d.name,
  }));

  return (
    <FilterBar
      search={
        <SearchField
          label="Search catalog"
          placeholder="Test, code, department, specimen or panel"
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
            label="Department"
            value={filters.department}
            onChange={(department) => onChange({ ...filters, department })}
            options={departmentOptions}
            allOption={{ value: "all", label: "All departments" }}
          />
          <SelectFilter
            label="Result type"
            value={filters.resultKind}
            onChange={(resultKind) => onChange({ ...filters, resultKind })}
            options={RESULT_KIND_OPTIONS}
            allOption={{ value: "all", label: "All result types" }}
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
