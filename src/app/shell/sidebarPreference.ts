/**
 * Sidebar collapse preference — pure, framework-free, testable. No React and no
 * side effects beyond the Storage object explicitly passed in. Persists a single
 * boolean under one key; tolerates storage being unavailable or corrupted.
 */

export const SIDEBAR_STORAGE_KEY = "labflow-sidebar-collapsed";
export const DEFAULT_COLLAPSED = false;

/**
 * Read the persisted collapsed state. Any missing, malformed, or non-boolean
 * value falls back to the default rather than throwing or breaking layout.
 */
export function readCollapsed(storage?: Storage | null): boolean {
  try {
    const store = storage ?? globalThis.localStorage;
    const raw = store?.getItem(SIDEBAR_STORAGE_KEY);
    if (raw === "true") return true;
    if (raw === "false") return false;
    return DEFAULT_COLLAPSED;
  } catch {
    return DEFAULT_COLLAPSED;
  }
}

/** Persist the collapsed state; storage errors are swallowed, never fatal. */
export function writeCollapsed(
  collapsed: boolean,
  storage?: Storage | null,
): void {
  try {
    const store = storage ?? globalThis.localStorage;
    store?.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "true" : "false");
  } catch {
    /* storage unavailable (private mode, blocked, quota) — non-fatal */
  }
}
