import * as React from "react";
import { readCollapsed, writeCollapsed } from "./sidebarPreference.js";
import { SidebarContext, type SidebarContextValue } from "./sidebarContext.js";

/**
 * Owns the desktop sidebar collapse state and persists it. Deliberately narrow:
 * it does not know about the mobile drawer, which the shell manages separately.
 */
export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsedState] = React.useState<boolean>(() =>
    readCollapsed(),
  );

  const setCollapsed = React.useCallback((next: boolean) => {
    setCollapsedState(next);
    writeCollapsed(next);
  }, []);

  const toggleCollapsed = React.useCallback(() => {
    setCollapsedState((prev) => {
      const next = !prev;
      writeCollapsed(next);
      return next;
    });
  }, []);

  const value = React.useMemo<SidebarContextValue>(
    () => ({ collapsed, toggleCollapsed, setCollapsed }),
    [collapsed, toggleCollapsed, setCollapsed],
  );

  return (
    <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
  );
}
