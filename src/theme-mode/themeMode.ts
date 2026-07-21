/**
 * Theme-mode: pure, framework-free logic. No React, no side effects beyond the
 * storage/DOM objects explicitly passed in — so every branch is unit-testable.
 *
 * No analytics, no cookies, no network. Persistence is a single localStorage key.
 */

export type ThemeMode = "light" | "dark" | "auto";
export type ResolvedMode = "light" | "dark";

export const THEME_NAME = "labflow";
export const STORAGE_KEY = "labflow-theme-mode";
export const DEFAULT_MODE: ThemeMode = "light";

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark" || value === "auto";
}

/** Read the persisted mode, tolerating storage being unavailable or blocked. */
export function readStoredMode(storage?: Storage | null): ThemeMode | null {
  try {
    const store = storage ?? globalThis.localStorage;
    const raw = store?.getItem(STORAGE_KEY);
    return isThemeMode(raw) ? raw : null;
  } catch {
    return null;
  }
}

/** Persist the mode; a thrown quota/security error is swallowed, never fatal. */
export function writeStoredMode(
  mode: ThemeMode,
  storage?: Storage | null,
): void {
  try {
    const store = storage ?? globalThis.localStorage;
    store?.setItem(STORAGE_KEY, mode);
  } catch {
    /* storage unavailable (private mode, blocked, quota) — non-fatal */
  }
}

/** The OS preference, when a matchMedia implementation is available. */
export function systemPrefersDark(
  matchMedia?: typeof globalThis.matchMedia | null,
): boolean {
  try {
    const mm = matchMedia ?? globalThis.matchMedia;
    return mm ? mm("(prefers-color-scheme: dark)").matches : false;
  } catch {
    return false;
  }
}

/** Collapse a mode (incl. `auto`) to the concrete light/dark it renders as. */
export function resolveMode(
  mode: ThemeMode,
  matchMedia?: typeof globalThis.matchMedia | null,
): ResolvedMode {
  if (mode === "auto") {
    return systemPrefersDark(matchMedia) ? "dark" : "light";
  }
  return mode;
}

/** Write `data-theme` / `data-mode` onto the root so the CSS layer takes over. */
export function applyMode(mode: ThemeMode, root?: HTMLElement | null): void {
  const el = root ?? globalThis.document?.documentElement;
  if (!el) return;
  el.setAttribute("data-theme", THEME_NAME);
  el.setAttribute("data-mode", mode);
}
