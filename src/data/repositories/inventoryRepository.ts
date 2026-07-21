/** Read-only inventory queries. No stock adjustment — read only. */
import type {
  InventoryItem,
  ReagentLot,
  InventoryStatus,
  InventoryCategory,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import type { ListResult, PageInput } from "./types.js";
import { includesText, matchesAny, paginate, sortBy } from "./query.js";

export interface InventoryFilters {
  readonly status?: readonly InventoryStatus[];
  readonly category?: readonly InventoryCategory[];
  readonly departmentId?: string;
  readonly search?: string;
}

export const inventoryRepository = {
  listItems(
    filters: InventoryFilters = {},
    page?: PageInput,
  ): ListResult<InventoryItem> {
    const filtered = DEMO_DATASET.inventoryItems.filter(
      (i) =>
        matchesAny(i.status, filters.status) &&
        matchesAny(i.category, filters.category) &&
        (filters.departmentId === undefined ||
          i.departmentId === filters.departmentId) &&
        (includesText(i.name, filters.search) ||
          includesText(i.code, filters.search)),
    );
    return paginate(
      sortBy(filtered, (i) => i.name),
      page,
    );
  },
  getItem(id: string): InventoryItem | undefined {
    return DEMO_DATASET.inventoryItems.find((i) => i.id === id);
  },
  listByDepartment(departmentId: string): readonly InventoryItem[] {
    return sortBy(
      DEMO_DATASET.inventoryItems.filter(
        (i) => i.departmentId === departmentId,
      ),
      (i) => i.name,
    );
  },
  listByStatus(status: InventoryStatus): readonly InventoryItem[] {
    return sortBy(
      DEMO_DATASET.inventoryItems.filter((i) => i.status === status),
      (i) => i.name,
    );
  },

  listReagentLots(): readonly ReagentLot[] {
    return sortBy(DEMO_DATASET.reagentLots, (l) => l.id);
  },
  listLotsByItem(inventoryItemId: string): readonly ReagentLot[] {
    return sortBy(
      DEMO_DATASET.reagentLots.filter(
        (l) => l.inventoryItemId === inventoryItemId,
      ),
      (l) => l.id,
    );
  },
} as const;
