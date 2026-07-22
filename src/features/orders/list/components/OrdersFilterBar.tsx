import {
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  ORDER_STATUS_VALUES,
  ORDER_STATUS_METADATA,
  ORDER_PRIORITY_VALUES,
  ORDER_PRIORITY_METADATA,
} from "../../../../domain/definitions.js";
import type {
  OrderStatus,
  OrderPriority,
} from "../../../../domain/definitions.js";
import type { CollectionSiteOption, OrderListFilters } from "../model/types.js";

const STATUS_OPTIONS = ORDER_STATUS_VALUES.map((value) => ({
  value,
  label: ORDER_STATUS_METADATA[value].label,
}));
const PRIORITY_OPTIONS = ORDER_PRIORITY_VALUES.map((value) => ({
  value,
  label: ORDER_PRIORITY_METADATA[value].label,
}));

export interface OrdersFilterBarProps {
  filters: OrderListFilters;
  onChange: (next: OrderListFilters, options?: { replace?: boolean }) => void;
  onClearAll: () => void;
  collectionSites: readonly CollectionSiteOption[];
  activeCount: number;
  activeSummary: string;
  /** Live result count for the search field, e.g. "12 results". */
  resultCount: string;
}

/**
 * Orders filter bar: composes the generic FilterBar / SearchField / SelectFilter
 * / ActiveFilterSummary. Search updates the URL via `replace` (no history spam);
 * the selects push a new history entry. Knows the order domain; owns no generic
 * component behavior.
 */
export function OrdersFilterBar({
  filters,
  onChange,
  onClearAll,
  collectionSites,
  activeCount,
  activeSummary,
  resultCount,
}: OrdersFilterBarProps) {
  const siteOptions = collectionSites.map((s) => ({
    value: s.id,
    label: s.name,
  }));

  return (
    <FilterBar
      search={
        <SearchField
          label="Search orders"
          placeholder="Order, patient, client, provider or test"
          value={filters.search}
          onChange={(search) =>
            onChange({ ...filters, search }, { replace: true })
          }
          resultCount={resultCount}
        />
      }
      filters={
        <>
          <SelectFilter<OrderStatus | "all">
            label="Status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
            options={STATUS_OPTIONS}
            allOption={{ value: "all", label: "All statuses" }}
          />
          <SelectFilter<OrderPriority | "all">
            label="Priority"
            value={filters.priority}
            onChange={(priority) => onChange({ ...filters, priority })}
            options={PRIORITY_OPTIONS}
            allOption={{ value: "all", label: "All priorities" }}
          />
          <SelectFilter
            label="Collection site"
            value={filters.site}
            onChange={(site) => onChange({ ...filters, site })}
            options={siteOptions}
            allOption={{ value: "all", label: "All sites" }}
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
