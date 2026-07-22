import {
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  WORK_ITEM_STATUS_VALUES,
  WORK_ITEM_STATUS_METADATA,
  ORDER_PRIORITY_VALUES,
  ORDER_PRIORITY_METADATA,
  OPERATIONAL_EXCEPTION_VALUES,
  OPERATIONAL_EXCEPTION_METADATA,
} from "../../../../domain/definitions.js";
import type {
  WorkQueueDepartmentOption,
  WorkQueueFilters,
} from "../model/types.js";

const STATUS_OPTIONS = WORK_ITEM_STATUS_VALUES.map((value) => ({
  value,
  label: WORK_ITEM_STATUS_METADATA[value].label,
}));
const PRIORITY_OPTIONS = ORDER_PRIORITY_VALUES.map((value) => ({
  value,
  label: ORDER_PRIORITY_METADATA[value].label,
}));
const EXCEPTION_OPTIONS = [
  { value: "any-exception", label: "Any exception" },
  { value: "no-exception", label: "No exception" },
  ...OPERATIONAL_EXCEPTION_VALUES.map((value) => ({
    value,
    label: OPERATIONAL_EXCEPTION_METADATA[value].label,
  })),
];
const EQUIPMENT_OPTIONS = [
  { value: "assigned", label: "Equipment assigned" },
  { value: "unassigned", label: "No equipment" },
];
const RESULT_OPTIONS = [
  { value: "recorded", label: "Result recorded" },
  { value: "not-recorded", label: "No result" },
];

export interface WorkQueueFilterBarProps {
  filters: WorkQueueFilters;
  onChange: (next: WorkQueueFilters, options?: { replace?: boolean }) => void;
  onClearAll: () => void;
  /**
   * When provided, the Department select is rendered (unified queue). When
   * omitted, it is not — the department queue fixes the department by its route.
   */
  departments?: readonly WorkQueueDepartmentOption[];
  activeCount: number;
  activeSummary: string;
  resultCount: string;
}

/**
 * The reusable work-queue filter bar (shared by the unified and department
 * queues). Composes the generic FilterBar / SearchField / SelectFilter /
 * ActiveFilterSummary. Search updates the URL via `replace`; the selects push a
 * history entry. The Department select renders only when `departments` is given.
 */
export function WorkQueueFilterBar({
  filters,
  onChange,
  onClearAll,
  departments,
  activeCount,
  activeSummary,
  resultCount,
}: WorkQueueFilterBarProps) {
  return (
    <FilterBar
      search={
        <SearchField
          label="Search work queue"
          placeholder="Work item, accession, order, patient, test or equipment"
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
            label="Work status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status })}
            options={STATUS_OPTIONS}
            allOption={{ value: "all", label: "All statuses" }}
          />
          {departments ? (
            <SelectFilter
              label="Department"
              value={filters.department}
              onChange={(department) => onChange({ ...filters, department })}
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
              allOption={{ value: "all", label: "All departments" }}
            />
          ) : null}
          <SelectFilter
            label="Priority"
            value={filters.priority}
            onChange={(priority) => onChange({ ...filters, priority })}
            options={PRIORITY_OPTIONS}
            allOption={{ value: "all", label: "All priorities" }}
          />
          <SelectFilter
            label="Exception"
            value={filters.exception}
            onChange={(exception) => onChange({ ...filters, exception })}
            options={EXCEPTION_OPTIONS}
            allOption={{ value: "all", label: "All exceptions" }}
          />
          <SelectFilter
            label="Equipment"
            value={filters.equipment}
            onChange={(equipment) => onChange({ ...filters, equipment })}
            options={EQUIPMENT_OPTIONS}
            allOption={{ value: "all", label: "Any equipment" }}
          />
          <SelectFilter
            label="Result"
            value={filters.result}
            onChange={(result) => onChange({ ...filters, result })}
            options={RESULT_OPTIONS}
            allOption={{ value: "all", label: "Any result" }}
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
