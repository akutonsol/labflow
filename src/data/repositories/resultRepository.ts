/** Read-only result & report queries. No enter/verify/release — read only. */
import type {
  Result,
  Report,
  ResultStatus,
  ResultInterpretation,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import type { ListResult, PageInput } from "./types.js";
import { matchesAny, paginate, sortBy } from "./query.js";

export interface ResultFilters {
  readonly status?: readonly ResultStatus[];
  readonly interpretation?: readonly ResultInterpretation[];
}

/** Ordered-test ids belonging to an order (for order-scoped result lookups). */
function orderedTestIdsForOrder(orderId: string): Set<string> {
  return new Set(
    DEMO_DATASET.orderedTests
      .filter((t) => t.orderId === orderId)
      .map((t) => t.id),
  );
}

export const resultRepository = {
  list(filters: ResultFilters = {}, page?: PageInput): ListResult<Result> {
    const filtered = DEMO_DATASET.results.filter(
      (r) =>
        matchesAny(r.status, filters.status) &&
        matchesAny(r.interpretation, filters.interpretation),
    );
    return paginate(
      sortBy(filtered, (r) => r.id),
      page,
    );
  },
  getById(id: string): Result | undefined {
    return DEMO_DATASET.results.find((r) => r.id === id);
  },
  listByOrder(orderId: string): readonly Result[] {
    const ids = orderedTestIdsForOrder(orderId);
    return sortBy(
      DEMO_DATASET.results.filter((r) => ids.has(r.orderedTestId)),
      (r) => r.id,
    );
  },
  listByStatus(status: ResultStatus): readonly Result[] {
    return sortBy(
      DEMO_DATASET.results.filter((r) => r.status === status),
      (r) => r.id,
    );
  },

  getReport(id: string): Report | undefined {
    return DEMO_DATASET.reports.find((r) => r.id === id);
  },
  listReportsByOrder(orderId: string): readonly Report[] {
    return sortBy(
      DEMO_DATASET.reports.filter((r) => r.orderId === orderId),
      (r) => r.id,
    );
  },
} as const;
