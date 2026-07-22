/// <reference types="node" />
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { OrdersPage } from "./components/OrdersPage.js";
import { buildOrderListModel, orderListSource } from "./model/index.js";
import type { OrderListModel } from "./model/types.js";

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.search}</output>;
}

function renderOrders(
  path = "/orders",
  props?: { buildModel?: () => OrderListModel },
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <OrdersPage {...props} />
      <LocationProbe />
    </MemoryRouter>,
  );
}

function ordersTable(): HTMLElement {
  return screen.getByRole("table", { name: "Orders" });
}
const loc = () => screen.getByTestId("loc").textContent ?? "";

function emptyModel(): OrderListModel {
  const src = orderListSource();
  return buildOrderListModel({
    ...src,
    orders: [],
    orderedTests: [],
    specimens: [],
  });
}

describe("orders route", () => {
  it("16. /orders lazily renders the real orders screen", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/orders"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Orders" }),
    ).toBeInTheDocument();
  });
});

describe("orders page", () => {
  it("17/18. one h1 and a visible fictional-data context", () => {
    renderOrders();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByText("Fictional demonstration data"),
    ).toBeInTheDocument();
  });

  it("19. all four filter controls are labeled", () => {
    renderOrders();
    expect(screen.getByLabelText("Search orders")).toBeInTheDocument();
    expect(screen.getByLabelText("Status")).toBeInTheDocument();
    expect(screen.getByLabelText("Priority")).toBeInTheDocument();
    expect(screen.getByLabelText("Collection site")).toBeInTheDocument();
  });

  it("20. URL filters restore control values", () => {
    renderOrders("/orders?status=completed&priority=stat");
    expect((screen.getByLabelText("Status") as HTMLSelectElement).value).toBe(
      "completed",
    );
    expect((screen.getByLabelText("Priority") as HTMLSelectElement).value).toBe(
      "stat",
    );
  });

  it("21. invalid URL filter values fall back safely", () => {
    renderOrders("/orders?status=bogus&priority=SUPER");
    expect((screen.getByLabelText("Status") as HTMLSelectElement).value).toBe(
      "all",
    );
    expect((screen.getByLabelText("Priority") as HTMLSelectElement).value).toBe(
      "all",
    );
  });

  it("22/24. changing a filter updates the URL (single source of truth)", async () => {
    const user = userEvent.setup();
    renderOrders();
    await user.selectOptions(screen.getByLabelText("Status"), "completed");
    expect(loc()).toContain("status=completed");
    // The control reflects the URL it just wrote (round-trip).
    expect((screen.getByLabelText("Status") as HTMLSelectElement).value).toBe(
      "completed",
    );
  });

  it("23. clear-all removes filter parameters from the URL", async () => {
    const user = userEvent.setup();
    renderOrders("/orders?status=completed&priority=urgent");
    await user.click(screen.getByRole("button", { name: "Clear all filters" }));
    expect(loc()).toBe("");
  });

  it("25. renders the expected columns and a first page of ten", () => {
    renderOrders();
    const table = ordersTable();
    for (const col of [
      "Order",
      "Patient",
      "Client",
      "Tests",
      "Collection site",
      "Priority",
      "Status",
      "Ordered",
      "Specimens",
    ])
      expect(within(table).getByText(col)).toBeInTheDocument();
    const bodyRows = within(table).getAllByRole("row").slice(1);
    expect(bodyRows).toHaveLength(10); // default page size
  });

  it("26/27. priority/status badges and <time> cells render", () => {
    renderOrders();
    const table = ordersTable();
    expect(within(table).getAllByText("STAT").length).toBeGreaterThan(0);
    expect(
      within(table).getAllByText(/In progress|Completed|Draft/).length,
    ).toBeGreaterThan(0);
    expect(table.querySelector("time[datetime]")).not.toBeNull();
  });

  it("28/34. order number links to the detail route; rows stay non-clickable", () => {
    renderOrders();
    const table = ordersTable();
    const links = within(table).getAllByRole("link");
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.getAttribute("href")).toMatch(/^\/orders\/ORD-DEMO-/);
      expect(link.getAttribute("aria-label")).toMatch(/^View order /);
    }
    // Patient names are not links; only the order number is.
    expect(
      within(table).queryByRole("link", { name: /Fatima|Sunita/ }),
    ).toBeNull();
    // Rows themselves are not clickable.
    for (const r of within(table).getAllByRole("row"))
      expect(r.getAttribute("role")).not.toBe("button");
  });

  it("30. priority sorting uses business order (STAT→urgent→routine)", async () => {
    const user = userEvent.setup();
    renderOrders();
    const table = ordersTable();
    const header = within(table).getByRole("button", { name: /Priority/ });
    await user.click(header); // asc — business order puts STAT first
    let first = within(table).getAllByRole("row")[1]!;
    expect(within(first).getByText("STAT")).toBeInTheDocument();
    await user.click(header); // desc — routine first (not "urgent" as alphabetical)
    first = within(table).getAllByRole("row")[1]!;
    expect(within(first).getByText("Routine")).toBeInTheDocument();
  });

  it("31. date sorting uses stored timestamps (chronological)", async () => {
    const user = userEvent.setup();
    renderOrders();
    const table = ordersTable();
    await user.click(within(table).getByRole("button", { name: /Ordered/ }));
    const times = [...table.querySelectorAll("time[datetime]")].map((t) =>
      t.getAttribute("datetime"),
    );
    const sorted = [...times].sort();
    expect(times).toEqual(sorted); // ascending by real timestamp
  });

  it("32. pagination advances to the next page", async () => {
    const user = userEvent.setup();
    renderOrders();
    const firstBefore =
      within(ordersTable()).getAllByRole("row")[1]!.textContent;
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByText(/Page/)).toHaveTextContent("Page 2 of 3");
    const firstAfter =
      within(ordersTable()).getAllByRole("row")[1]!.textContent;
    expect(firstAfter).not.toBe(firstBefore);
  });

  it("33. column visibility hides a hideable column", async () => {
    const user = userEvent.setup();
    renderOrders();
    expect(within(ordersTable()).getByText("Client")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Toggle columns" }));
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Client" }));
    expect(within(ordersTable()).queryByText("Client")).not.toBeInTheDocument();
  });

  it("34. source-empty state renders", () => {
    renderOrders("/orders", { buildModel: emptyModel });
    expect(screen.getByText("No orders available")).toBeInTheDocument();
  });

  it("35/36. filtered-empty is distinct and its clear action works", async () => {
    const user = userEvent.setup();
    renderOrders("/orders?q=zzzznomatch");
    expect(
      screen.getByText("No orders match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(loc()).toBe("");
    expect(
      screen.queryByText("No orders match these filters"),
    ).not.toBeInTheDocument();
  });

  it("37/38. no sensitive fields and no create/edit/cancel/transition controls", () => {
    renderOrders();
    expect(document.body.textContent).not.toMatch(
      /MRN-DEMO|Date of birth|Diagnosis|Insurance/i,
    );
    for (const name of [
      /create/i,
      /new order/i,
      /edit/i,
      /cancel order/i,
      /verify/i,
      /release/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });

  it("27b. a construction failure renders a safe error state", () => {
    renderOrders("/orders", {
      buildModel: () => {
        throw new Error("boom internal");
      },
    });
    expect(screen.getByText("Orders are unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("orders boundaries (source scan)", () => {
  const LIST_DIR = dirname(fileURLToPath(import.meta.url));

  function walk(dir: string): string[] {
    const out: string[] = [];
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, name.name);
      if (name.isDirectory()) out.push(...walk(p));
      else if (/\.tsx?$/.test(name.name) && !name.name.endsWith(".test.tsx"))
        out.push(p);
    }
    return out;
  }

  it("39. only demoAdapter reaches data; UI imports no repositories/fixtures/schemas/zod", () => {
    const offenders: string[] = [];
    for (const file of walk(LIST_DIR)) {
      if (file.endsWith("orderListModel.test.ts")) continue;
      // The demoAdapter is the data boundary; the page + model barrel may import
      // it. Everything else (columns, presentational children) may not — nor may
      // anything reach repositories/fixtures/dataset directly.
      const boundary =
        file.endsWith("demoAdapter.ts") ||
        file.endsWith("OrdersPage.tsx") ||
        file.endsWith("model/index.ts");
      const src = readFileSync(file, "utf8");
      for (const spec of [...src.matchAll(/from ["']([^"']+)["']/g)].map(
        (m) => m[1]!,
      )) {
        const componentData = spec.includes("components/data");
        const reachesData =
          /(\/data\/(index|dataset)|\/repositories\/|\/fixtures\/|demoAdapter)/.test(
            spec,
          );
        if (!componentData && reachesData && !boundary)
          offenders.push(`${file}: ${spec}`);
        if (
          spec === "zod" ||
          /\/(schemas|classificationSchemas)(\.js)?$/.test(spec)
        )
          offenders.push(`${file}: schema ${spec}`);
        if (/operations-dashboard/.test(spec))
          offenders.push(`${file}: dashboard ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
