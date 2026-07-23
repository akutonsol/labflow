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
  InventoryFilterOption,
  InventoryFilters,
} from "../model/types.js";

const STATUS_OPTIONS = INVENTORY_STATUS_VALUES.map((value) => ({
  value,
  label: INVENTORY_STATUS_METADATA[value].label,
}));
const LOTS_OPTIONS = [
  { value: "has-lots", label: "Has reagent lots" },
  { value: "no-lots", label: "No reagent lots" },
];

export interface InventoryFilterBarProps {
  filters: InventoryFilters;
  onChange: (next: InventoryFilters, options?: { replace?: boolean }) => void;
  onClearAll: () => void;
  categories: readonly InventoryFilterOption[];
  departments: readonly InventoryFilterOption[];
  facilities: readonly InventoryFilterOption[];
  manufacturers: readonly InventoryFilterOption[];
  activeCount: number;
  activeSummary: string;
  resultCount: string;
}

/**
 * The Inventory Registry filter bar. Composes the generic FilterBar / SearchField /
 * SelectFilter / ActiveFilterSummary. Search updates the URL via `replace`; the
 * selects push a history entry. Search matches item identity + placement + the
 * item's stored lot manufacturers only — never patient/result data.
 */
export function InventoryFilterBar({
  filters,
  onChange,
  onClearAll,
  categories,
  departments,
  facilities,
  manufacturers,
  activeCount,
  activeSummary,
  resultCount,
}: InventoryFilterBarProps) {
  return (
    <FilterBar
      search={
        <SearchField
          label="Search inventory"
          placeholder="Name, code, category, storage or manufacturer"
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
            label="Inventory status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
            options={STATUS_OPTIONS}
            allOption={{ value: "all", label: "All statuses" }}
          />
          <SelectFilter
            label="Category"
            value={filters.category}
            onChange={(category) => onChange({ ...filters, category })}
            options={categories.map((c) => ({ value: c.id, label: c.label }))}
            allOption={{ value: "all", label: "All categories" }}
          />
          <SelectFilter
            label="Department"
            value={filters.department}
            onChange={(department) => onChange({ ...filters, department })}
            options={departments.map((d) => ({ value: d.id, label: d.label }))}
            allOption={{ value: "all", label: "All departments" }}
          />
          <SelectFilter
            label="Facility"
            value={filters.facility}
            onChange={(facility) => onChange({ ...filters, facility })}
            options={facilities.map((f) => ({ value: f.id, label: f.label }))}
            allOption={{ value: "all", label: "All facilities" }}
          />
          <SelectFilter
            label="Manufacturer"
            value={filters.supplier}
            onChange={(supplier) => onChange({ ...filters, supplier })}
            options={manufacturers.map((m) => ({
              value: m.id,
              label: m.label,
            }))}
            allOption={{ value: "all", label: "All manufacturers" }}
          />
          <SelectFilter
            label="Reagent lots"
            value={filters.lots}
            onChange={(lots) =>
              onChange({ ...filters, lots: lots as InventoryFilters["lots"] })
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
