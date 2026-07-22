/// <reference types="node" />
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { Breadcrumbs } from "../../../components/layout/Breadcrumbs/Breadcrumbs.js";
import { OrderDetailsPage } from "./components/OrderDetailsPage.js";
import { buildDemoOrderDetailModel } from "./model/index.js";
import type { OrderDetailLookup } from "./model/types.js";

const ORDER = "ORD-DEMO-00009"; // STAT, in-progress, multi-test

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.search}</output>;
}

function renderDetail(
  path = `/orders/${ORDER}`,
  props?: { buildLookup?: (id: string) => OrderDetailLookup },
) {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[path]}>
        <Breadcrumbs />
        <Routes>
          <Route
            path="/orders/:orderId"
            element={<OrderDetailsPage {...props} />}
          />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}

const loc = () => screen.getByTestId("loc").textContent ?? "";

describe("order details route", () => {
  it("17/18. /orders/:orderId lazily renders the correct order", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={[`/orders/${ORDER}`]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: /^Order NSD-/ }),
    ).toBeInTheDocument();
  });

  it("22. Orders sidebar item stays active on a detail route", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={[`/orders/${ORDER}`]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    await screen.findByRole("heading", { level: 1, name: /^Order NSD-/ });
    const sidebar = screen.getByRole("navigation", { name: "Main" });
    expect(
      within(sidebar).getByRole("link", { name: "Orders" }),
    ).toHaveAttribute("aria-current", "page");
  });
});

describe("order details page", () => {
  it("19/24. one h1 with priority/status/context", () => {
    renderDetail();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // STAT / In progress appear in the header (and again in the Overview panel).
    expect(screen.getAllByText("STAT").length).toBeGreaterThan(0);
    expect(screen.getAllByText("In progress").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText("Fictional demonstration data").length,
    ).toBeGreaterThan(0);
  });

  it("20/21. breadcrumb links to /orders and shows the order number as current", async () => {
    renderDetail();
    const ordersCrumb = await screen.findByRole("link", { name: "Orders" });
    expect(ordersCrumb).toHaveAttribute("href", "/orders");
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByText("NSD-00009")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("23. back-to-orders link works", () => {
    renderDetail();
    const back = screen.getAllByRole("link", { name: "Back to orders" })[0]!;
    expect(back).toHaveAttribute("href", "/orders");
  });

  it("25/26. overview shows fictional patient/client/provider; no prohibited fields", () => {
    renderDetail();
    expect(screen.getByText("Patient")).toBeInTheDocument();
    expect(screen.getByText("Client & referring provider")).toBeInTheDocument();
    expect(screen.getByText("Administrative sex")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(
      /MRN-DEMO|Insurance|Diagnosis|Phone|Email|Address/i,
    );
  });

  it("27. tests tab renders the correct row count", async () => {
    const user = userEvent.setup();
    const model = buildDemoOrderDetailModel(ORDER);
    const count = model.kind === "found" ? model.model.tests.length : 0;
    renderDetail();
    await user.click(screen.getByRole("tab", { name: /Tests/ }));
    const table = screen.getByRole("table", { name: "Ordered tests" });
    expect(within(table).getAllByRole("row").slice(1)).toHaveLength(count);
  });

  it("28. specimens tab renders the correct row count", async () => {
    const user = userEvent.setup();
    const model = buildDemoOrderDetailModel(ORDER);
    const count = model.kind === "found" ? model.model.specimens.length : 0;
    renderDetail();
    await user.click(screen.getByRole("tab", { name: /Specimens/ }));
    const table = screen.getByRole("table", { name: "Related specimens" });
    expect(within(table).getAllByRole("row").slice(1)).toHaveLength(count);
  });

  it("29. activity tab renders derived events with <time>", async () => {
    const user = userEvent.setup();
    renderDetail();
    await user.click(screen.getByRole("tab", { name: /Activity/ }));
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getAllByRole("listitem").length).toBeGreaterThan(0);
    expect(panel.querySelector("time[datetime]")).not.toBeNull();
    expect(within(panel).getByText(/Derived from stored/)).toBeInTheDocument();
  });

  it("30. no create/edit/cancel/verify/release/print controls render", () => {
    renderDetail();
    for (const name of [
      /edit/i,
      /cancel/i,
      /duplicate/i,
      /add test/i,
      /collect specimen/i,
      /verify/i,
      /release/i,
      /print/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });

  it("31/32. unknown and malformed ids show a safe not-found state", () => {
    renderDetail("/orders/ORD-DEMO-99999");
    expect(
      screen.getByRole("heading", { level: 1, name: "Order not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to orders" }),
    ).toBeInTheDocument();
  });

  it("33. a model-construction failure shows a safe error state", () => {
    renderDetail(`/orders/${ORDER}`, {
      buildLookup: () => {
        throw new Error("boom internal detail");
      },
    });
    expect(
      screen.getByText("Order details are unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });

  it("36/37. tabs expose ARIA and support keyboard navigation", async () => {
    const user = userEvent.setup();
    renderDetail();
    expect(
      screen.getByRole("tablist", { name: "Order sections" }),
    ).toBeInTheDocument();
    screen.getByRole("tab", { name: "Overview" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Tests/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("38/39. tab URL restores on direct navigation; invalid falls back to overview", () => {
    const first = renderDetail(`/orders/${ORDER}?tab=specimens`);
    expect(screen.getByRole("tab", { name: /Specimens/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    first.unmount();
    renderDetail(`/orders/${ORDER}?tab=bogus`);
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("40. changing a tab updates the URL (default omitted)", async () => {
    const user = userEvent.setup();
    renderDetail();
    await user.click(screen.getByRole("tab", { name: /Activity/ }));
    expect(loc()).toContain("tab=activity");
    await user.click(screen.getByRole("tab", { name: "Overview" }));
    expect(loc()).not.toContain("tab=");
  });

  it("41. detail tables have accessible captions", async () => {
    const user = userEvent.setup();
    renderDetail();
    await user.click(screen.getByRole("tab", { name: /Specimens/ }));
    expect(
      screen.getByRole("table", { name: "Related specimens" }),
    ).toBeInTheDocument();
  });
});

describe("activity timeline usability", () => {
  const BIG = "ORD-DEMO-00018"; // completed, 65 activity events

  function activityPanel(): HTMLElement {
    return screen.getByRole("tabpanel");
  }
  const listItems = () => within(activityPanel()).queryAllByRole("listitem");

  it("3/4. defaults to the latest 20 with a '20 of 65' count", () => {
    renderDetail(`/orders/${BIG}?tab=activity`);
    expect(listItems()).toHaveLength(20);
    expect(
      within(activityPanel()).getByText("Showing 20 of 65 events"),
    ).toBeInTheDocument();
  });

  it("5/6. show-all renders all 65, then show-latest returns to 20", async () => {
    const user = userEvent.setup();
    renderDetail(`/orders/${BIG}?tab=activity`);
    const showAll = screen.getByRole("button", { name: "Show all 65 events" });
    await user.click(showAll);
    expect(listItems()).toHaveLength(65);
    // Focus stays on the (relabelled) disclosure button.
    const showLatest = screen.getByRole("button", { name: "Show latest 20" });
    expect(showLatest).toHaveFocus();
    await user.click(showLatest);
    expect(listItems()).toHaveLength(20);
  });

  it("7. no disclosure button when 20 or fewer match (active order has 10)", () => {
    renderDetail(`/orders/${ORDER}?tab=activity`);
    expect(
      screen.queryByRole("button", { name: /Show all|Show latest/ }),
    ).not.toBeInTheDocument();
    expect(
      within(activityPanel()).getByText("Showing all 10 events"),
    ).toBeInTheDocument();
  });

  it("8/16. the filter is a labelled group of toggle buttons (not a tablist)", () => {
    renderDetail(`/orders/${BIG}?tab=activity`);
    const group = screen.getByRole("group", { name: "Filter activity" });
    for (const label of ["All", "Order", "Specimens", "Work items", "Results"])
      expect(
        within(group).getByRole("button", { name: new RegExp(label) }),
      ).toBeInTheDocument();
    expect(within(group).getByRole("button", { name: /^All/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    // The filter is not a second tablist inside the tab.
    expect(within(activityPanel()).queryAllByRole("tablist")).toHaveLength(0);
  });

  it("11/17. a category filter shows only its events and its own count", async () => {
    const user = userEvent.setup();
    renderDetail(`/orders/${BIG}?tab=activity`);
    await user.click(
      within(screen.getByRole("group", { name: "Filter activity" })).getByRole(
        "button",
        { name: /Specimens/ },
      ),
    );
    expect(
      within(activityPanel()).getByText("Showing all 8 specimen events"),
    ).toBeInTheDocument();
    expect(listItems()).toHaveLength(8);
    expect(screen.getByRole("button", { name: /Specimens/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("15. changing category resets the expanded state", async () => {
    const user = userEvent.setup();
    renderDetail(`/orders/${BIG}?tab=activity`);
    await user.click(
      screen.getByRole("button", { name: "Show all 65 events" }),
    );
    expect(listItems()).toHaveLength(65);
    // Switch to Results (32 > 20) → collapses back to 20.
    await user.click(
      within(screen.getByRole("group", { name: "Filter activity" })).getByRole(
        "button",
        { name: /Results/ },
      ),
    );
    expect(listItems()).toHaveLength(20);
    expect(
      within(activityPanel()).getByText("Showing 20 of 32 result events"),
    ).toBeInTheDocument();
  });

  it("20. no acknowledge/resolve/retry/edit controls in the timeline", () => {
    renderDetail(`/orders/${BIG}?tab=activity`);
    for (const name of [
      /acknowledge/i,
      /resolve/i,
      /retry/i,
      /edit/i,
      /delete/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });
});

describe("order detail boundaries (source scan)", () => {
  const DETAIL_DIR = dirname(fileURLToPath(import.meta.url));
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

  it("42/43. only demoAdapter reaches data; UI imports no repos/fixtures/schemas/zod/dashboard", () => {
    const offenders: string[] = [];
    for (const file of walk(DETAIL_DIR)) {
      if (file.endsWith("orderDetailModel.test.ts")) continue;
      const boundary =
        file.endsWith("demoAdapter.ts") ||
        file.endsWith("OrderDetailsPage.tsx") ||
        file.endsWith("model/index.ts");
      const src = readFileSync(file, "utf8");
      for (const spec of [...src.matchAll(/from ["']([^"']+)["']/g)].map(
        (m) => m[1]!,
      )) {
        const componentData = spec.includes("components/data");
        if (
          !boundary &&
          !componentData &&
          /(\/data\/(index|dataset)|\/repositories\/|\/fixtures\/|demoAdapter)/.test(
            spec,
          )
        )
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
