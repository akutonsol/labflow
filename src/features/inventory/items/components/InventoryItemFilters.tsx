import {
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  INVENTORY_STATUS_VALUES,
  INVENTORY_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import type {
  InventoryItemFilterOption,
  InventoryItemFilters as Filters,
} from "../model/types.js";

const STATUS_OPTIONS = INVENTORY_STATUS_VALUES.map((value) => ({
  value,
  label: INVENTORY_STATUS_METADATA[value].label,
}));
const LOTS_OPTIONS = [
  { value: "one-lot", label: "One lot" },
  { value: "multiple-lots", label: "Multiple lots" },
  { value: "no-lots", label: "No lots" },
];

export interface InventoryItemFiltersProps {
  filters: Filters;
  onChange: (next: Filters, options?: { replace?: boolean }) => void;
  onClearAll: () => void;
  categories: readonly InventoryItemFilterOption[];
  departments: readonly InventoryItemFilterOption[];
  activeCount: number;
  activeSummary: string;
  resultCount: string;
}

/**
 * The reagents & supplies filter bar. Composes the generic FilterBar / SearchField /
 * SelectFilter / ActiveFilterSummary. Search updates the URL via `replace`; the
 * selects push a history entry. Clearing filters preserves the current selection and
 * unrelated params. Search matches item identity + placement + stored lot numbers +
 * stored manufacturers only — never patient/result data.
 */
export function InventoryItemFilters({
  filters,
  onChange,
  onClearAll,
  categories,
  departments,
  activeCount,
  activeSummary,
  resultCount,
}: InventoryItemFiltersProps) {
  return (
    <FilterBar
      search={
        <SearchField
          label="Search reagents & supplies"
          placeholder="Name, code, storage, lot number or manufacturer"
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
            label="Category"
            value={filters.category}
            onChange={(category) => onChange({ ...filters, category })}
            options={categories.map((c) => ({ value: c.id, label: c.label }))}
            allOption={{ value: "all", label: "All categories" }}
          />
          <SelectFilter
            label="Inventory status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
            options={STATUS_OPTIONS}
            allOption={{ value: "all", label: "All statuses" }}
          />
          <SelectFilter
            label="Department"
            value={filters.department}
            onChange={(department) => onChange({ ...filters, department })}
            options={departments.map((d) => ({ value: d.id, label: d.label }))}
            allOption={{ value: "all", label: "All departments" }}
          />
          <SelectFilter
            label="Reagent lots"
            value={filters.lots}
            onChange={(lots) =>
              onChange({ ...filters, lots: lots as Filters["lots"] })
            }
            options={LOTS_OPTIONS}
            allOption={{ value: "all", label: "Any reagent lots" }}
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
