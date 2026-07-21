/**
 * Navigation information architecture — the single typed source of truth for
 * LabFlow's routes. The sidebar, mobile drawer, breadcrumbs, page metadata, and
 * router all derive from this file, so labels and paths are never duplicated.
 *
 * All destinations here have a working route (no locked / disabled / "coming
 * soon" items).
 */
import {
  LayoutDashboard,
  ClipboardList,
  TestTubes,
  ListChecks,
  FileText,
  ShieldCheck,
  Microscope,
  Boxes,
  Building2,
  BarChart3,
  Settings,
  type LucideIcon,
} from "lucide-react";

/** Stable group identifiers. `overview` renders a single-level breadcrumb. */
export type NavGroupId =
  | "overview"
  | "lab-operations"
  | "quality"
  | "resources"
  | "insights"
  | "system";

export interface NavItem {
  /** Absolute route path, e.g. "/dashboard". */
  path: string;
  /** Human label used in nav, breadcrumbs, and the page <h1>. */
  label: string;
  /** Concise module description (also used on the placeholder page). */
  description: string;
  /** lucide-react icon component. */
  icon: LucideIcon;
  /** The group this item belongs to. */
  group: NavGroupId;
}

export interface NavGroup {
  id: NavGroupId;
  /** Title-case label; the sidebar renders it uppercased via CSS. */
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    items: [
      {
        path: "/dashboard",
        label: "Dashboard",
        description:
          "At-a-glance overview of laboratory operations and activity.",
        icon: LayoutDashboard,
        group: "overview",
      },
    ],
  },
  {
    id: "lab-operations",
    label: "Lab Operations",
    items: [
      {
        path: "/orders",
        label: "Orders",
        description: "Incoming test orders and requisition intake.",
        icon: ClipboardList,
        group: "lab-operations",
      },
      {
        path: "/specimens",
        label: "Specimens",
        description: "Specimen accessioning, tracking, and chain of custody.",
        icon: TestTubes,
        group: "lab-operations",
      },
      {
        path: "/work-queues",
        label: "Work Queues",
        description: "Bench worklists and processing queues by department.",
        icon: ListChecks,
        group: "lab-operations",
      },
      {
        path: "/results",
        label: "Results",
        description: "Result entry, verification, and release workflows.",
        icon: FileText,
        group: "lab-operations",
      },
    ],
  },
  {
    id: "quality",
    label: "Quality",
    items: [
      {
        path: "/quality-control",
        label: "Quality Control",
        description: "QC runs, control monitoring, and review.",
        icon: ShieldCheck,
        group: "quality",
      },
      {
        path: "/equipment",
        label: "Equipment",
        description: "Analyzers and instruments, calibration, and maintenance.",
        icon: Microscope,
        group: "quality",
      },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    items: [
      {
        path: "/inventory",
        label: "Inventory",
        description: "Reagents and consumables stock and reorder tracking.",
        icon: Boxes,
        group: "resources",
      },
      {
        path: "/clients",
        label: "Clients",
        description: "Referring clients, facilities, and provider directory.",
        icon: Building2,
        group: "resources",
      },
    ],
  },
  {
    id: "insights",
    label: "Insights",
    items: [
      {
        path: "/analytics",
        label: "Analytics",
        description: "Operational metrics, turnaround, and trend analysis.",
        icon: BarChart3,
        group: "insights",
      },
    ],
  },
  {
    id: "system",
    label: "System",
    items: [
      {
        path: "/settings",
        label: "Settings",
        description: "Workspace configuration and preferences.",
        icon: Settings,
        group: "system",
      },
    ],
  },
] as const;

/** The system group is rendered separately at the bottom of the sidebar. */
export const SYSTEM_GROUP_ID: NavGroupId = "system";

/** Flat list of every navigable item, in group order. */
export const NAV_ITEMS: readonly NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** The route users land on from "/". */
export const DEFAULT_PATH = "/dashboard";

export function findNavItem(pathname: string): NavItem | undefined {
  return NAV_ITEMS.find((item) => item.path === pathname);
}

export function findNavGroup(id: NavGroupId): NavGroup | undefined {
  return NAV_GROUPS.find((g) => g.id === id);
}

export interface Crumb {
  label: string;
  /** Present only for the current page (the final crumb). */
  current: boolean;
}

/**
 * Breadcrumb trail for a path, derived from route metadata.
 * - overview items → single crumb (e.g. "Dashboard")
 * - all others     → [group label, item label] (e.g. "Quality" › "Quality Control")
 * Group crumbs are labels only (groups are not routes), so nothing links to a
 * non-navigable target and the current page never links to itself.
 */
export function breadcrumbsFor(pathname: string): Crumb[] {
  const item = findNavItem(pathname);
  if (!item) return [];
  if (item.group === "overview") {
    return [{ label: item.label, current: true }];
  }
  const group = findNavGroup(item.group);
  const crumbs: Crumb[] = [];
  if (group) crumbs.push({ label: group.label, current: false });
  crumbs.push({ label: item.label, current: true });
  return crumbs;
}
