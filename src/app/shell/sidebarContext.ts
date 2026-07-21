import { createContext } from "react";

export interface SidebarContextValue {
  /** Desktop sidebar collapsed (icon-only) state. Independent of the mobile drawer. */
  collapsed: boolean;
  toggleCollapsed: () => void;
  setCollapsed: (collapsed: boolean) => void;
}

export const SidebarContext = createContext<SidebarContextValue | null>(null);
