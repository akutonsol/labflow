/**
 * Pagination & sort query shapes used by list screens (Phase 1+). Pure
 * contracts — no data access, no side effects.
 */
import { z } from "zod";

export const SortDirectionSchema = z.enum(["asc", "desc"]);
export type SortDirection = z.infer<typeof SortDirectionSchema>;

export const PaginationQuerySchema = z.object({
  /** 1-based page index. */
  page: z.number().int().min(1).default(1),
  /** Rows per page. */
  pageSize: z.number().int().min(1).max(200).default(25),
  /** Optional sort field key (validated by each list against its columns). */
  sort: z.string().min(1).optional(),
  direction: SortDirectionSchema.default("asc"),
});
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
