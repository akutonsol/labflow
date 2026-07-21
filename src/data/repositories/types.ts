/** Shared read-only repository result/query shapes. */
import type { PaginationQuery, SortDirection } from "../../domain/index.js";

export type { PaginationQuery, SortDirection };

/** A paginated list slice plus the total count of matching items. */
export interface ListResult<T> {
  readonly items: readonly T[];
  readonly total: number;
}

/** Optional pagination input accepted by list queries. */
export type PageInput = Partial<Pick<PaginationQuery, "page" | "pageSize">>;
