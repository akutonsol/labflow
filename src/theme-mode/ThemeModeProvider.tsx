import * as React from "react";
import {
  DEFAULT_MODE,
  applyMode,
  readStoredMode,
  resolveMode,
  writeStoredMode,
  type ResolvedMode,
  type ThemeMode,
} from "./themeMode.js";
import {
  ThemeModeContext,
  type ThemeModeContextValue,
} from "./themeModeContext.js";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function ThemeModeProvider({ children }: { children: React.ReactNode }) {
  // Initialise from persisted preference; fall back to the flagship light mode
  // (which the static HTML already established with no JS — so no flash).
  const [mode, setMode] = React.useState<ThemeMode>(
    () => readStoredMode() ?? DEFAULT_MODE,
  );
  const [systemDark, setSystemDark] = React.useState<boolean>(
    () => resolveMode("auto") === "dark",
  );

  // Reflect the chosen mode onto the DOM and persist it.
  React.useEffect(() => {
    applyMode(mode);
    writeStoredMode(mode);
  }, [mode]);

  // While in auto, track OS changes so `resolvedMode` stays accurate. (The CSS
  // itself already re-skins via prefers-color-scheme; this keeps UI state in sync.)
  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia(DARK_QUERY);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const resolvedMode: ResolvedMode =
    mode === "auto" ? (systemDark ? "dark" : "light") : mode;

  const value = React.useMemo<ThemeModeContextValue>(
    () => ({ mode, resolvedMode, setMode }),
    [mode, resolvedMode],
  );

  return (
    <ThemeModeContext.Provider value={value}>
      {children}
    </ThemeModeContext.Provider>
  );
}
