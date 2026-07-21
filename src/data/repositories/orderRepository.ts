/** Read-only order queries. No create/update/cancel — read only. */
import type {
  Order,
  OrderedTest,
  OrderStatus,
  OrderPriority,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import type { ListResult, PageInput } from "./types.js";
import { includesText, matchesAny, paginate, sortBy } from "./query.js";

export interface OrderFilters {
  readonly status?: readonly OrderStatus[];
  readonly priority?: readonly OrderPriority[];
  readonly clientId?: string;
  readonly patientId?: string;
  readonly search?: string;
}

export const orderRepository = {
  list(filters: OrderFilters = {}, page?: PageInput): ListResult<Order> {
    const filtered = DEMO_DATASET.orders.filter(
      (o) =>
        matchesAny(o.status, filters.status) &&
        matchesAny(o.priority, filters.priority) &&
        (filters.clientId === undefined || o.clientId === filters.clientId) &&
        (filters.patientId === undefined ||
          o.patientId === filters.patientId) &&
        includesText(o.orderNumber, filters.search),
    );
    // Most recent first; id tie-break keeps it deterministic.
    return paginate(
      sortBy(filtered, (o) => o.orderedAt, "desc"),
      page,
    );
  },
  getById(id: string): Order | undefined {
    return DEMO_DATASET.orders.find((o) => o.id === id);
  },
  getOrderedTests(orderId: string): readonly OrderedTest[] {
    return sortBy(
      DEMO_DATASET.orderedTests.filter((t) => t.orderId === orderId),
      (t) => t.id,
    );
  },
  listByPatient(patientId: string): readonly Order[] {
    return sortBy(
      DEMO_DATASET.orders.filter((o) => o.patientId === patientId),
      (o) => o.orderedAt,
      "desc",
    );
  },
  listByClient(clientId: string): readonly Order[] {
    return sortBy(
      DEMO_DATASET.orders.filter((o) => o.clientId === clientId),
      (o) => o.orderedAt,
      "desc",
    );
  },
} as const;
