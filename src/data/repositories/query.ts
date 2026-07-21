/**
 * Small pure query utilities. None mutate their inputs; all return new arrays.
 * Sorting is stable with an explicit tie-break so results never reorder between
 * calls. This is deliberately not a general query language.
 */
import type { ListResult, PageInput, SortDirection } from "./types.js";

/** Case-insensitive substring match. An empty/undefined query matches everything. */
export function includesText(
  value: string | undefined,
  query: string | undefined,
): boolean {
  if (!query || query.trim() === "") return true;
  if (!value) return false;
  return value.toLowerCase().includes(query.toLowerCase());
}

/** True if `value` is in `allowed` (or `allowed` is empty/undefined → no filter). */
export function matchesAny<T>(
  value: T,
  allowed: readonly T[] | undefined,
): boolean {
  if (!allowed || allowed.length === 0) return true;
  return allowed.includes(value);
}

export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function compareNumbers(a: number, b: number): number {
  return a - b;
}

/**
 * Stable sort by a derived key, then by a tie-break key (defaults to the item's
 * `id` when present) so equal primary keys keep a deterministic order.
 */
export function sortBy<T>(
  items: readonly T[],
  key: (item: T) => string | number,
  direction: SortDirection = "asc",
  tieBreak: (item: T) => string = (item) =>
    String((item as { id?: unknown }).id ?? ""),
): readonly T[] {
  const dir = direction === "desc" ? -1 : 1;
  return [...items].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    const primary =
      typeof ka === "number" && typeof kb === "number"
        ? compareNumbers(ka, kb)
        : compareStrings(String(ka), String(kb));
    if (primary !== 0) return primary * dir;
    return compareStrings(tieBreak(a), tieBreak(b));
  });
}

/**
 * Slice a list into a page and report the total. Page/page-size are clamped to
 * the pagination schema's bounds (page ≥ 1, 1 ≤ pageSize ≤ 200); invalid values
 * fall back to defaults rather than throwing.
 */
export function paginate<T>(
  items: readonly T[],
  page?: PageInput,
): ListResult<T> {
  const rawPage = Math.floor(page?.page ?? 1);
  const rawSize = Math.floor(page?.pageSize ?? 25);
  const pageNum = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const pageSize =
    Number.isFinite(rawSize) && rawSize >= 1 ? Math.min(rawSize, 200) : 25;
  const start = (pageNum - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length };
}
