/** Read-only equipment & maintenance queries. No maintenance actions. */
import type {
  Equipment,
  MaintenanceRecord,
  EquipmentStatus,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import type { ListResult, PageInput } from "./types.js";
import { includesText, matchesAny, paginate, sortBy } from "./query.js";

export interface EquipmentFilters {
  readonly status?: readonly EquipmentStatus[];
  readonly departmentId?: string;
  readonly search?: string;
}

export const equipmentRepository = {
  list(
    filters: EquipmentFilters = {},
    page?: PageInput,
  ): ListResult<Equipment> {
    const filtered = DEMO_DATASET.equipment.filter(
      (e) =>
        matchesAny(e.status, filters.status) &&
        (filters.departmentId === undefined ||
          e.departmentId === filters.departmentId) &&
        includesText(e.name, filters.search),
    );
    return paginate(
      sortBy(filtered, (e) => e.name),
      page,
    );
  },
  getById(id: string): Equipment | undefined {
    return DEMO_DATASET.equipment.find((e) => e.id === id);
  },
  listByDepartment(departmentId: string): readonly Equipment[] {
    return sortBy(
      DEMO_DATASET.equipment.filter((e) => e.departmentId === departmentId),
      (e) => e.name,
    );
  },
  listByStatus(status: EquipmentStatus): readonly Equipment[] {
    return sortBy(
      DEMO_DATASET.equipment.filter((e) => e.status === status),
      (e) => e.name,
    );
  },

  listMaintenance(): readonly MaintenanceRecord[] {
    return sortBy(
      DEMO_DATASET.maintenanceRecords,
      (m) => m.scheduledAt,
      "desc",
    );
  },
  listMaintenanceByEquipment(
    equipmentId: string,
  ): readonly MaintenanceRecord[] {
    return sortBy(
      DEMO_DATASET.maintenanceRecords.filter(
        (m) => m.equipmentId === equipmentId,
      ),
      (m) => m.scheduledAt,
      "desc",
    );
  },
} as const;
