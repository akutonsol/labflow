import { describe, it, expect } from "vitest";
import {
  DEMO_DATASET,
  organizationRepository,
  peopleRepository,
  catalogRepository,
  orderRepository,
  specimenRepository,
  workItemRepository,
  resultRepository,
  qualityRepository,
  equipmentRepository,
  inventoryRepository,
} from "../index.js";

describe("get operations", () => {
  it("return the correct item or undefined", () => {
    const first = DEMO_DATASET.orders[0]!;
    expect(orderRepository.getById(first.id)?.id).toBe(first.id);
    expect(orderRepository.getById("ORD-DEMO-99999")).toBeUndefined();
    expect(peopleRepository.getStaff("USR-DEMO-001")?.displayName).toBe(
      "Dr. Maya Chen",
    );
    expect(organizationRepository.getOrganization()?.name).toBe(
      "Northstar Diagnostics",
    );
  });
});

describe("filtering", () => {
  it("filters orders by status and priority", () => {
    const completed = orderRepository.list({ status: ["completed"] });
    expect(completed.items.length).toBeGreaterThan(0);
    expect(completed.items.every((o) => o.status === "completed")).toBe(true);

    const stat = orderRepository.list({ priority: ["stat"] });
    expect(stat.items.every((o) => o.priority === "stat")).toBe(true);
  });

  it("filters work items by department", () => {
    const hem = workItemRepository.list({ departmentId: "DEP-DEMO-HEM" });
    expect(hem.items.length).toBeGreaterThan(0);
    expect(hem.items.every((w) => w.departmentId === "DEP-DEMO-HEM")).toBe(
      true,
    );
  });

  it("an empty filter returns everything", () => {
    expect(orderRepository.list({}).total).toBe(DEMO_DATASET.orders.length);
  });
});

describe("search", () => {
  it("is case-insensitive", () => {
    const lower = peopleRepository.listStaff("chen");
    const upper = peopleRepository.listStaff("CHEN");
    expect(lower.total).toBeGreaterThan(0);
    expect(lower.total).toBe(upper.total);
    expect(lower.items[0]?.displayName).toContain("Chen");
  });

  it("an empty search does not remove items", () => {
    expect(catalogRepository.listTestDefinitions("").total).toBe(
      DEMO_DATASET.testDefinitions.length,
    );
  });
});

describe("sorting", () => {
  it("is deterministic across calls", () => {
    const a = orderRepository.list().items.map((o) => o.id);
    const b = orderRepository.list().items.map((o) => o.id);
    expect(a).toEqual(b);
  });

  it("orders are returned most-recent first", () => {
    const items = orderRepository.list({}, { pageSize: 200 }).items;
    for (let i = 1; i < items.length; i++) {
      expect(items[i - 1]!.orderedAt >= items[i]!.orderedAt).toBe(true);
    }
  });
});

describe("pagination", () => {
  it("returns the requested slice and the full total", () => {
    const total = DEMO_DATASET.orders.length;
    const p1 = orderRepository.list({}, { page: 1, pageSize: 10 });
    const p2 = orderRepository.list({}, { page: 2, pageSize: 10 });
    expect(p1.total).toBe(total);
    expect(p1.items).toHaveLength(10);
    expect(p2.total).toBe(total);
    expect(p1.items[0]!.id).not.toBe(p2.items[0]!.id);
  });

  it("clamps invalid page/pageSize instead of throwing", () => {
    const r = orderRepository.list({}, { page: 0, pageSize: -5 });
    expect(r.total).toBe(DEMO_DATASET.orders.length);
    expect(r.items.length).toBeGreaterThan(0);
  });
});

describe("read-only enforcement", () => {
  it("returned items are frozen (cannot mutate the source)", () => {
    const order = orderRepository.getById(DEMO_DATASET.orders[0]!.id)!;
    expect(Object.isFrozen(order)).toBe(true);
    expect(() => {
      (order as unknown as { status: string }).status = "cancelled";
    }).toThrow();
  });

  it("mutating a returned list does not affect the source", () => {
    const list = orderRepository.list({}, { pageSize: 5 }).items as unknown[];
    const before = DEMO_DATASET.orders.length;
    list.pop();
    expect(DEMO_DATASET.orders.length).toBe(before);
  });

  it("no repository exposes mutation methods", () => {
    const forbidden = [
      "create",
      "update",
      "delete",
      "save",
      "assign",
      "release",
      "verify",
      "acknowledge",
      "transition",
      "adjust",
      "schedule",
      "remove",
      "set",
    ];
    const repos = {
      organizationRepository,
      peopleRepository,
      catalogRepository,
      orderRepository,
      specimenRepository,
      workItemRepository,
      resultRepository,
      qualityRepository,
      equipmentRepository,
      inventoryRepository,
    };
    for (const [name, repo] of Object.entries(repos)) {
      for (const method of Object.keys(repo)) {
        const lower = method.toLowerCase();
        for (const verb of forbidden) {
          expect(lower.startsWith(verb), `${name}.${method}`).toBe(false);
        }
      }
    }
  });
});
