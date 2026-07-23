import {
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import {
  EQUIPMENT_STATUS_VALUES,
  EQUIPMENT_STATUS_METADATA,
} from "../../../../domain/definitions.js";
import type {
  EquipmentFilterOption,
  EquipmentFilters,
} from "../model/types.js";

const STATUS_OPTIONS = EQUIPMENT_STATUS_VALUES.map((value) => ({
  value,
  label: EQUIPMENT_STATUS_METADATA[value].label,
}));
const MAINTENANCE_OPTIONS = [
  { value: "has-records", label: "Has maintenance records" },
  { value: "no-records", label: "No maintenance records" },
];
const QC_OPTIONS = [
  { value: "represented", label: "Represented in QC" },
  { value: "not-represented", label: "Not in QC" },
];

export interface EquipmentFilterBarProps {
  filters: EquipmentFilters;
  onChange: (next: EquipmentFilters, options?: { replace?: boolean }) => void;
  onClearAll: () => void;
  departments: readonly EquipmentFilterOption[];
  facilities: readonly EquipmentFilterOption[];
  manufacturers: readonly EquipmentFilterOption[];
  activeCount: number;
  activeSummary: string;
  resultCount: string;
}

/**
 * The Equipment Registry filter bar. Composes the generic FilterBar / SearchField /
 * SelectFilter / ActiveFilterSummary. Search updates the URL via `replace`; the
 * selects push a history entry. Search matches equipment identity + placement only
 * (id, name, manufacturer, model, serial, department/facility) — never patient or
 * result data.
 */
export function EquipmentFilterBar({
  filters,
  onChange,
  onClearAll,
  departments,
  facilities,
  manufacturers,
  activeCount,
  activeSummary,
  resultCount,
}: EquipmentFilterBarProps) {
  return (
    <FilterBar
      search={
        <SearchField
          label="Search equipment"
          placeholder="Name, id, manufacturer, model, serial or department"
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
            label="Equipment status"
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
            label="Facility"
            value={filters.facility}
            onChange={(facility) => onChange({ ...filters, facility })}
            options={facilities.map((f) => ({ value: f.id, label: f.label }))}
            allOption={{ value: "all", label: "All facilities" }}
          />
          <SelectFilter
            label="Manufacturer"
            value={filters.manufacturer}
            onChange={(manufacturer) => onChange({ ...filters, manufacturer })}
            options={manufacturers.map((m) => ({
              value: m.id,
              label: m.label,
            }))}
            allOption={{ value: "all", label: "All manufacturers" }}
          />
          <SelectFilter
            label="Maintenance"
            value={filters.maintenance}
            onChange={(maintenance) =>
              onChange({
                ...filters,
                maintenance: maintenance as EquipmentFilters["maintenance"],
              })
            }
            options={MAINTENANCE_OPTIONS}
            allOption={{ value: "all", label: "Any maintenance" }}
          />
          <SelectFilter
            label="QC context"
            value={filters.qc}
            onChange={(qc) =>
              onChange({ ...filters, qc: qc as EquipmentFilters["qc"] })
            }
            options={QC_OPTIONS}
            allOption={{ value: "all", label: "Any QC context" }}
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
