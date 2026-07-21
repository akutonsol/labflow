/** Read-only work-item queries. No assign/start/block — read only. */
import type {
  WorkItem,
  WorkItemStatus,
  OrderPriority,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import type { ListResult, PageInput } from "./types.js";
import { matchesAny, paginate, sortBy } from "./query.js";

export interface WorkItemFilters {
  readonly status?: readonly WorkItemStatus[];
  readonly priority?: readonly OrderPriority[];
  readonly departmentId?: string;
  readonly specimenId?: string;
}

export const workItemRepository = {
  list(filters: WorkItemFilters = {}, page?: PageInput): ListResult<WorkItem> {
    const filtered = DEMO_DATASET.workItems.filter(
      (w) =>
        matchesAny(w.status, filters.status) &&
        matchesAny(w.priority, filters.priority) &&
        (filters.departmentId === undefined ||
          w.departmentId === filters.departmentId) &&
        (filters.specimenId === undefined ||
          w.specimenId === filters.specimenId),
    );
    return paginate(
      sortBy(filtered, (w) => w.queuedAt, "desc"),
      page,
    );
  },
  getById(id: string): WorkItem | undefined {
    return DEMO_DATASET.workItems.find((w) => w.id === id);
  },
  listByDepartment(departmentId: string): readonly WorkItem[] {
    return sortBy(
      DEMO_DATASET.workItems.filter((w) => w.departmentId === departmentId),
      (w) => w.queuedAt,
      "desc",
    );
  },
  listBySpecimen(specimenId: string): readonly WorkItem[] {
    return sortBy(
      DEMO_DATASET.workItems.filter((w) => w.specimenId === specimenId),
      (w) => w.id,
    );
  },
  listByStatus(status: WorkItemStatus): readonly WorkItem[] {
    return sortBy(
      DEMO_DATASET.workItems.filter((w) => w.status === status),
      (w) => w.queuedAt,
      "desc",
    );
  },
  listByPriority(priority: OrderPriority): readonly WorkItem[] {
    return sortBy(
      DEMO_DATASET.workItems.filter((w) => w.priority === priority),
      (w) => w.queuedAt,
      "desc",
    );
  },
} as const;
