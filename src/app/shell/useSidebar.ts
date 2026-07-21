import { useContext } from "react";
import { SidebarContext, type SidebarContextValue } from "./sidebarContext.js";

export function useSidebar(): SidebarContextValue {
  const ctx = useContext(SidebarContext);
  if (!ctx) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return ctx;
}
