import { describe, it, expect } from "vitest";
import {
  NAV_GROUPS,
  NAV_ITEMS,
  breadcrumbsFor,
  findNavItem,
  DEFAULT_PATH,
} from "./navigation.js";

describe("navigation configuration", () => {
  it("exposes a working, unique path for every item", () => {
    const paths = NAV_ITEMS.map((i) => i.path);
    expect(paths.length).toBeGreaterThan(0);
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of paths) expect(p.startsWith("/")).toBe(true);
  });

  it("includes the expected module destinations", () => {
    const paths = NAV_ITEMS.map((i) => i.path);
    for (const p of [
      "/dashboard",
      "/orders",
      "/specimens",
      "/work-queues",
      "/results",
      "/quality-control",
      "/equipment",
      "/inventory",
      "/clients",
      "/analytics",
      "/settings",
    ]) {
      expect(paths).toContain(p);
    }
  });

  it("has the default path point at an existing item", () => {
    expect(findNavItem(DEFAULT_PATH)).toBeDefined();
  });

  it("orders the System group last (rendered at the sidebar bottom)", () => {
    expect(NAV_GROUPS[NAV_GROUPS.length - 1]?.id).toBe("system");
  });

  it("builds a single-level breadcrumb for overview items", () => {
    expect(breadcrumbsFor("/dashboard")).toEqual([
      { label: "Dashboard", current: true },
    ]);
  });

  it("builds group › page breadcrumbs for grouped items", () => {
    expect(breadcrumbsFor("/quality-control")).toEqual([
      { label: "Quality", current: false },
      { label: "Quality Control", current: true },
    ]);
    expect(breadcrumbsFor("/settings")).toEqual([
      { label: "System", current: false },
      { label: "Settings", current: true },
    ]);
  });

  it("returns no breadcrumbs for an unknown path", () => {
    expect(breadcrumbsFor("/nope")).toEqual([]);
  });
});
