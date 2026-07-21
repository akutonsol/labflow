/** Read-only quality-control queries. No run/review — read only. */
import type {
  QualityControlRun,
  ControlLot,
  QualityControlStatus,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import type { ListResult, PageInput } from "./types.js";
import { matchesAny, paginate, sortBy } from "./query.js";

export interface QcRunFilters {
  readonly status?: readonly QualityControlStatus[];
  readonly departmentId?: string;
  readonly equipmentId?: string;
}

export const qualityRepository = {
  listRuns(
    filters: QcRunFilters = {},
    page?: PageInput,
  ): ListResult<QualityControlRun> {
    const filtered = DEMO_DATASET.qualityControlRuns.filter(
      (q) =>
        matchesAny(q.status, filters.status) &&
        (filters.departmentId === undefined ||
          q.departmentId === filters.departmentId) &&
        (filters.equipmentId === undefined ||
          q.equipmentId === filters.equipmentId),
    );
    return paginate(
      sortBy(filtered, (q) => q.scheduledAt, "desc"),
      page,
    );
  },
  getRun(id: string): QualityControlRun | undefined {
    return DEMO_DATASET.qualityControlRuns.find((q) => q.id === id);
  },
  listRunsByEquipment(equipmentId: string): readonly QualityControlRun[] {
    return sortBy(
      DEMO_DATASET.qualityControlRuns.filter(
        (q) => q.equipmentId === equipmentId,
      ),
      (q) => q.scheduledAt,
      "desc",
    );
  },

  listControlLots(): readonly ControlLot[] {
    return sortBy(DEMO_DATASET.controlLots, (c) => c.name);
  },
  getControlLot(id: string): ControlLot | undefined {
    return DEMO_DATASET.controlLots.find((c) => c.id === id);
  },
} as const;
