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
import { TestCatalogPage } from "./components/TestCatalogPage.js";
import { OrdersPage } from "../list/components/OrdersPage.js";
import { buildDemoCatalogModel } from "./model/index.js";
import type { CatalogModel } from "./model/types.js";

const MODEL = buildDemoCatalogModel();
const GLU = MODEL.tests.find((t) => t.code === "GLU")!; // numeric, has ranges + critical
const HEM = MODEL.departments.find((d) => d.name === "Hematology")!;

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function renderCatalog(entry = "/orders/test-catalog", model?: CatalogModel) {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <Breadcrumbs />
        <Routes>
          <Route
            path="/orders/test-catalog"
            element={
              <TestCatalogPage buildModel={model ? () => model : undefined} />
            }
          />
          <Route path="/orders" element={<div>Orders list page</div>} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";

describe("test catalog route", () => {
  it("18/19. /orders/test-catalog lazily renders the catalog, not Order not found", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/orders/test-catalog"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Test catalog" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Order not found")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/No demonstration order matches/),
    ).not.toBeInTheDocument();
  });
});

describe("test catalog page", () => {
  it("20/21. exactly one h1 and the fictional/not-clinical disclaimer", () => {
    renderCatalog();
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Test catalog");
    expect(
      screen.getByText("Not clinical reference data."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Fictional demonstration catalog/),
    ).toBeInTheDocument();
  });

  it("22. Tests tab is the default view", () => {
    renderCatalog();
    const testsTab = screen.getByRole("tab", { name: /Tests/ });
    expect(testsTab).toHaveAttribute("aria-selected", "true");
    // The table caption identifies the tests table.
    expect(
      screen.getByText("Test catalog", { selector: "caption" }),
    ).toBeTruthy();
  });

  it("23. Panels view restores through the URL", () => {
    renderCatalog("/orders/test-catalog?view=panels");
    expect(screen.getByRole("tab", { name: /Panels/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // All four panels render (each a native <details> = role "group").
    expect(screen.getAllByRole("group")).toHaveLength(4);
    expect(screen.getByText("Complete Blood Count")).toBeInTheDocument();
  });

  it("24. an invalid view falls back to Tests", () => {
    renderCatalog("/orders/test-catalog?view=bogus");
    expect(screen.getByRole("tab", { name: /Tests/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("25. search + filter URLs restore state", () => {
    renderCatalog(
      `/orders/test-catalog?q=glucose&department=${HEM.id}&resultKind=numeric`,
    );
    expect(screen.getByLabelText("Search catalog")).toHaveValue("glucose");
    // resultKind select reflects numeric
    expect(screen.getByLabelText("Result type")).toHaveValue("numeric");
    expect(screen.getByLabelText("Department")).toHaveValue(HEM.id);
  });

  it("26. invalid filter values fall back safely", () => {
    renderCatalog("/orders/test-catalog?department=NOPE&resultKind=magic");
    expect(screen.getByLabelText("Department")).toHaveValue("all");
    expect(screen.getByLabelText("Result type")).toHaveValue("all");
  });

  it("27. clear filters preserves the view", async () => {
    const user = userEvent.setup();
    renderCatalog("/orders/test-catalog?view=panels"); // switch to tests, filter, then clear
    await user.click(screen.getByRole("tab", { name: /Tests/ }));
    await user.selectOptions(screen.getByLabelText("Result type"), "numeric");
    expect(loc()).toContain("resultKind=numeric");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("resultKind");
  });

  it("28. summary shows catalog counts", () => {
    renderCatalog();
    // 18 tests · 4 panels · 6 departments · 15 reference ranges
    const summary = screen.getByText(/reference ranges/).closest("p")!;
    const text = summary.textContent ?? "";
    expect(text).toMatch(/18 tests/);
    expect(text).toMatch(/4 panels/);
    expect(text).toMatch(/6 departments/);
    expect(text).toMatch(/15 reference ranges/);
  });

  it("29/30. table renders first page of 10 and rows are not clickable", () => {
    renderCatalog();
    const rows = screen.getAllByRole("row");
    // header row + 10 body rows
    expect(rows.length).toBe(11);
    for (const r of rows) expect(r).not.toHaveAttribute("role", "button");
    for (const r of rows) expect(r.onclick).toBeNull();
  });

  it("31/32/34/35. detail button opens the panel, syncs ?test, shows stored fields", async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.click(
      screen.getByRole("button", { name: `View details for ${GLU.name}` }),
    );
    expect(loc()).toContain(`test=${GLU.testDefinitionId}`);
    const detail = screen.getByRole("region", {
      name: `Catalog details for ${GLU.name}`,
    });
    expect(
      within(detail).getByText(GLU.departmentName, { exact: false }),
    ).toBeInTheDocument();
    expect(within(detail).getByText("Numeric")).toBeInTheDocument();
    // Reference-range stored display text is shown.
    expect(
      within(detail).getByText(GLU.referenceRanges[0]!.displayText),
    ).toBeInTheDocument();
    // The detail explicitly disclaims clinical use (point 36 verifies the code
    // itself performs no interpretation via the boundary source scan).
    expect(
      within(detail).getByText(/not clinical reference data/i),
    ).toBeInTheDocument();
  });

  it("32b. a valid ?test restores the detail panel on load", () => {
    renderCatalog(`/orders/test-catalog?test=${GLU.testDefinitionId}`);
    expect(
      screen.getByRole("region", { name: `Catalog details for ${GLU.name}` }),
    ).toBeInTheDocument();
  });

  it("33. an invalid ?test falls back to the empty detail state", () => {
    renderCatalog("/orders/test-catalog?test=TST-DEMO-NOPE");
    expect(
      screen.getByText("Select a test to view catalog details."),
    ).toBeInTheDocument();
  });

  it("33b. ?test is ignored in the Panels view", () => {
    renderCatalog(
      `/orders/test-catalog?view=panels&test=${GLU.testDefinitionId}`,
    );
    expect(
      screen.queryByRole("region", { name: `Catalog details for ${GLU.name}` }),
    ).not.toBeInTheDocument();
  });

  it("37. clearing the detail removes ?test", async () => {
    const user = userEvent.setup();
    renderCatalog(`/orders/test-catalog?test=${GLU.testDefinitionId}`);
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(loc()).not.toContain("test=");
    expect(
      screen.getByText("Select a test to view catalog details."),
    ).toBeInTheDocument();
  });

  it("38/39/40. panel browser renders 4 panels; disclosure reveals members", async () => {
    const user = userEvent.setup();
    renderCatalog("/orders/test-catalog?view=panels");
    const groups = screen.getAllByRole("group");
    expect(groups.length).toBe(4);
    const cbc = MODEL.panels.find((p) => p.code === "CBC")!;
    const summary = screen.getByText(cbc.name);
    await user.click(summary);
    // Member codes visible after expansion.
    for (const m of cbc.members)
      expect(screen.getByText(m.name)).toBeInTheDocument();
  });

  it("41. no Add-to-order / Edit / Delete / Configure actions render", () => {
    renderCatalog();
    for (const name of [
      /add to order/i,
      /edit/i,
      /delete/i,
      /duplicate/i,
      /configure/i,
      /deactivate/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });

  it("44. breadcrumb trail is Lab Operations › Orders (link) › Test catalog", async () => {
    renderCatalog();
    const nav = await screen.findByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Orders" })).toHaveAttribute(
      "href",
      "/orders",
    );
    expect(within(nav).getByText("Test catalog")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("45. source-empty state renders without crashing", () => {
    const empty: CatalogModel = {
      meta: {
        organizationName: "Northstar",
        facilityName: "NCL",
        dataContextLabel: "Fictional demonstration catalog",
        timezone: "America/Chicago",
        totalTests: 0,
        totalPanels: 0,
        totalReferenceRanges: 0,
        departmentCount: 0,
      },
      departments: [],
      tests: [],
      panels: [],
    };
    renderCatalog("/orders/test-catalog", empty);
    expect(screen.getByText("No tests available")).toBeInTheDocument();
  });

  it("46. filtered-empty state is distinct and clearable", async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.type(
      screen.getByLabelText("Search catalog"),
      "zzz-no-such-test-xyz",
    );
    expect(
      await screen.findByText("No tests match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No tests match these filters"),
    ).not.toBeInTheDocument();
  });
});

describe("orders list integration", () => {
  it("42/43. Orders header has a secondary Test catalog link and keeps Create order primary", () => {
    render(
      <MemoryRouter>
        <OrdersPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: /Test catalog/ })).toHaveAttribute(
      "href",
      "/orders/test-catalog",
    );
    expect(screen.getByRole("link", { name: /Create order/ })).toHaveAttribute(
      "href",
      "/orders/new",
    );
  });
});

describe("catalog boundaries (source scan)", () => {
  const DIR = dirname(fileURLToPath(import.meta.url));
  function walk(dir: string): string[] {
    const out: string[] = [];
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) out.push(...walk(p));
      else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".test.tsx"))
        out.push(p);
    }
    return out;
  }

  it("47/48/49/36. only adapter reaches data; no zod; no schema imports; no interpretation", () => {
    const offenders: string[] = [];
    for (const file of walk(DIR)) {
      if (file.endsWith("catalogModel.test.ts")) continue;
      const src = readFileSync(file, "utf8");
      const isAdapter = file.endsWith("demoAdapter.ts");
      for (const m of src.matchAll(
        /import\s+(type\s+)?[^;]*?from\s+["']([^"']+)["']/g,
      )) {
        const typeOnly = Boolean(m[1]);
        const spec = m[2]!;
        const componentData = spec.includes("components/data");
        if (
          !isAdapter &&
          !componentData &&
          !typeOnly &&
          /(\/data\/(index|dataset)|\/repositories\/|\/fixtures\/)/.test(spec)
        )
          offenders.push(`${file}: data ${spec}`);
        if (spec === "zod") offenders.push(`${file}: zod`);
        if (
          !typeOnly &&
          (/\/(schemas|classificationSchemas)(\.js)?$/.test(spec) ||
            /domain\/index/.test(spec))
        )
          offenders.push(`${file}: domain schema ${spec}`);
        if (/operations-dashboard|orders\/(detail|create)\//.test(spec))
          offenders.push(`${file}: cross-feature ${spec}`);
      }
      // No interpretation/criticality calculation in executable code.
      const code = src
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/.*$/gm, "");
      if (/isNormal|isAbnormal|isCritical|interpretResult/i.test(code))
        offenders.push(`${file}: interpretation logic`);
    }
    expect(offenders).toEqual([]);
  });
});
