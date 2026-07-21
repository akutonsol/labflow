import { createContext } from "react";
import type { ResolvedMode, ThemeMode } from "./themeMode.js";

export interface ThemeModeContextValue {
  /** The chosen mode: light, dark, or auto. */
  mode: ThemeMode;
  /** What `auto` currently resolves to — useful for reflecting active state. */
  resolvedMode: ResolvedMode;
  setMode: (mode: ThemeMode) => void;
}

export const ThemeModeContext = createContext<ThemeModeContextValue | null>(
  null,
);
