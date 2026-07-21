import { FlaskConical, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NavLink } from "react-router-dom";
import {
  NAV_GROUPS,
  SYSTEM_GROUP_ID,
  type NavItem,
} from "../../../app/navigation/navigation.js";
import { useSidebar } from "../../../app/shell/useSidebar.js";
import { cn } from "../../../lib/cn.js";

function SidebarLink({
  item,
  collapsed,
}: {
  item: NavItem;
  collapsed: boolean;
}) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          "group relative flex items-center rounded-control text-sm font-medium",
          "transition-colors duration-fast ease-standard motion-reduce:transition-none",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
          collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2",
          isActive
            ? "bg-brand-subtle text-brand-text"
            : "text-fg-muted hover:bg-hover hover:text-fg",
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* Non-color active indicator: a solid left bar (plus aria-current). */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full",
              isActive ? "bg-brand" : "bg-transparent",
            )}
          />
          <Icon className="size-5 shrink-0" aria-hidden="true" />
          <span className={cn(collapsed && "sr-only")}>{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

/**
 * Premium, restrained desktop sidebar. Hidden below `lg`; the mobile drawer
 * takes over there. The System group (Settings) is pinned to the bottom, above
 * the collapse control.
 */
export function Sidebar() {
  const { collapsed, toggleCollapsed } = useSidebar();
  const primaryGroups = NAV_GROUPS.filter((g) => g.id !== SYSTEM_GROUP_ID);
  const systemGroup = NAV_GROUPS.find((g) => g.id === SYSTEM_GROUP_ID);

  return (
    <aside
      aria-label="Primary"
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-surface lg:flex",
        "transition-[width] duration-base ease-standard motion-reduce:transition-none",
        collapsed ? "w-[76px]" : "w-[264px]",
      )}
    >
      {/* Brand */}
      <div
        className={cn(
          "flex h-16 items-center border-b border-border",
          collapsed ? "justify-center px-0" : "gap-2.5 px-4",
        )}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-brand text-fg-on-brand">
          <FlaskConical className="size-5" aria-hidden="true" />
        </span>
        {!collapsed ? (
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-sm font-semibold text-fg">
              LabFlow
            </span>
            <span className="truncate text-xs text-fg-subtle">
              Diagnostic Suite
            </span>
          </span>
        ) : null}
      </div>

      {/* Primary navigation */}
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="flex flex-col gap-6">
          {primaryGroups.map((group) => (
            <li key={group.id}>
              {!collapsed ? (
                <p className="px-3 pb-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-fg-subtle">
                  {group.label}
                </p>
              ) : (
                <div
                  aria-hidden="true"
                  className="mx-auto mb-2 h-px w-6 bg-divider first:hidden"
                />
              )}
              <ul className="flex flex-col gap-1">
                {group.items.map((item) => (
                  <li key={item.path}>
                    <SidebarLink item={item} collapsed={collapsed} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </nav>

      {/* System group + collapse control */}
      <div className="border-t border-border px-3 py-3">
        {systemGroup ? (
          <ul className="mb-2 flex flex-col gap-1">
            {systemGroup.items.map((item) => (
              <li key={item.path}>
                <SidebarLink item={item} collapsed={collapsed} />
              </li>
            ))}
          </ul>
        ) : null}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-pressed={collapsed}
          className={cn(
            "flex w-full items-center rounded-control py-2 text-sm font-medium text-fg-muted",
            "transition-colors duration-fast ease-standard motion-reduce:transition-none",
            "hover:bg-hover hover:text-fg",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
            collapsed ? "justify-center px-0" : "gap-3 px-3",
          )}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-5 shrink-0" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-5 shrink-0" aria-hidden="true" />
          )}
          <span className={cn(collapsed && "sr-only")}>Collapse</span>
        </button>
      </div>
    </aside>
  );
}
