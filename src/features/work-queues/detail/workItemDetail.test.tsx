/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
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
import { WorkItemDetailsPage } from "./components/WorkItemDetailsPage.js";
import { WorkQueuesPage } from "../list/components/WorkQueuesPage.js";
import { DepartmentQueuePage } from "../department/components/DepartmentQueuePage.js";
import { DEMO_DATASET } from "../../../data/index.js";

const WI = "WRK-DEMO-000023"; // richest completed (staff + equipment + result)
const NO_RESULT = DEMO_DATASET.workItems.find(
  (w) => !DEMO_DATASET.results.some((r) => r.workItemId === w.id),
)!.id;
const NO_EQUIP = DEMO_DATASET.workItems.find((w) => !w.equipmentId)!.id;

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function renderWI(entry: string) {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <Breadcrumbs />
        <Routes>
          <Route
            path="/work-queues/items/:workItemId"
            element={<WorkItemDetailsPage />}
          />
          <Route path="/work-queues" element={<div>Unified stub</div>} />
          <Route
            path="/work-queues/:departmentId"
            element={<div>Dept stub</div>}
          />
          <Route path="/specimens/:specimenId" element={<div>Specimen</div>} />
          <Route path="/orders/:orderId" element={<div>Order</div>} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const tab = (name: RegExp) => screen.getByRole("tab", { name });

describe("work-item detail route & collision safety", () => {
  it("renders a known work item (one h1) via AppRoutes", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={[`/work-queues/items/${WI}`]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: WI }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("`/work-queues/items/example` resolves to work-item not-found, not a department", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/work-queues/items/example"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Work item not found",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Department not found")).not.toBeInTheDocument();
  });

  it("`/work-queues/:departmentId` still renders the department queue", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/work-queues/DEP-DEMO-CHE"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Clinical Chemistry",
      }),
    ).toBeInTheDocument();
  });

  it("shows a feature not-found state for an unknown work item", () => {
    renderWI("/work-queues/items/WRK-DEMO-999999");
    expect(
      screen.getByRole("heading", { level: 1, name: "Work item not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /View unified queue/ }),
    ).toHaveAttribute("href", "/work-queues");
  });

  it("renders a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={[`/work-queues/items/${WI}`]}>
        <Routes>
          <Route
            path="/work-queues/items/:workItemId"
            element={
              <WorkItemDetailsPage
                buildLookup={() => {
                  throw new Error("boom internal");
                }}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Work item details are unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("queue tables link to the work item", () => {
  it("the unified queue Work-item cell links to the detail route", () => {
    const { unmount } = render(
      <MemoryRouter>
        <WorkQueuesPage />
      </MemoryRouter>,
    );
    const links = within(screen.getByRole("table")).getAllByRole("link", {
      name: /^View work item WRK-DEMO-/,
    });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]!.getAttribute("href")).toMatch(
      /^\/work-queues\/items\/WRK-DEMO-/,
    );
    unmount();
  });

  it("the department queue Work-item cell links to the detail route", () => {
    render(
      <MemoryRouter initialEntries={["/work-queues/DEP-DEMO-CHE"]}>
        <Routes>
          <Route
            path="/work-queues/:departmentId"
            element={<DepartmentQueuePage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    const links = within(screen.getByRole("table")).getAllByRole("link", {
      name: /^View work item WRK-DEMO-/,
    });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]!.getAttribute("href")).toMatch(
      /^\/work-queues\/items\/WRK-DEMO-/,
    );
  });
});

describe("work-item detail content", () => {
  it("header, breadcrumb (with department), and navigation links", async () => {
    renderWI(`/work-queues/items/${WI}`);
    const nav = await screen.findByRole("navigation", { name: "Breadcrumb" });
    expect(
      within(nav).getByRole("link", { name: "Work queues" }),
    ).toHaveAttribute("href", "/work-queues");
    // Department crumb links to the department queue.
    const deptCrumb = within(nav)
      .getAllByRole("link")
      .find((a) => a.getAttribute("href")?.startsWith("/work-queues/DEP-"));
    expect(deptCrumb).toBeTruthy();
    expect(within(nav).getByText(WI)).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: /View unified queue/ }),
    ).toHaveAttribute("href", "/work-queues");
    expect(
      screen.getByRole("link", { name: /View department queue/ }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/work-queues\/DEP-/));
  });

  it("exposes exactly four tabs, defaulting to Overview", () => {
    renderWI(`/work-queues/items/${WI}`);
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
    for (const name of [
      /Overview/,
      /Relationships/,
      /Result context/,
      /Activity/,
    ])
      expect(tab(name)).toBeInTheDocument();
    expect(tab(/Overview/)).toHaveAttribute("aria-selected", "true");
  });

  it("restores the active tab from the URL and normalizes an invalid tab", () => {
    const { unmount } = renderWI(`/work-queues/items/${WI}?tab=activity`);
    expect(tab(/Activity/)).toHaveAttribute("aria-selected", "true");
    unmount();
    renderWI(`/work-queues/items/${WI}?tab=nonsense`);
    expect(tab(/Overview/)).toHaveAttribute("aria-selected", "true");
  });

  it("switching tabs updates the URL; Overview is omitted from the query", async () => {
    const user = userEvent.setup();
    renderWI(`/work-queues/items/${WI}?keep=1`);
    await user.click(tab(/Relationships/));
    expect(loc()).toContain("tab=relationships");
    expect(loc()).toContain("keep=1"); // unrelated params preserved
    await user.click(tab(/Overview/));
    expect(loc()).not.toContain("tab=");
    expect(loc()).toContain("keep=1");
  });

  it("Overview shows stored badges + assigned-staff wording, not a performer claim", () => {
    renderWI(`/work-queues/items/${WI}`);
    expect(
      screen.getByText("Assigned staff in the fictional dataset"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Performed by|Responsible scientist/i),
    ).toBeNull();
  });

  it("Overview shows Unassigned for a work item with no equipment", () => {
    renderWI(`/work-queues/items/${NO_EQUIP}`);
    expect(screen.getAllByText("Unassigned").length).toBeGreaterThan(0);
  });

  it("Relationships tab links to order and specimen", async () => {
    const user = userEvent.setup();
    renderWI(`/work-queues/items/${WI}?tab=relationships`);
    const links = screen.getAllByRole("link");
    expect(
      links.some((a) => a.getAttribute("href")?.startsWith("/orders/")),
    ).toBe(true);
    expect(
      links.some((a) => a.getAttribute("href")?.startsWith("/specimens/")),
    ).toBe(true);
    // navigate to specimen works
    const spec = links.find((a) =>
      a.getAttribute("href")?.startsWith("/specimens/"),
    )!;
    await user.click(spec);
    expect(screen.getByText("Specimen")).toBeInTheDocument();
  });

  it("Result context withholds values and shows the reserved-to-Results notice", () => {
    renderWI(`/work-queues/items/${WI}?tab=result`);
    expect(
      screen.getByText(
        /Result values and clinical interpretation are intentionally reserved/i,
      ),
    ).toBeInTheDocument();
  });

  it("Result context shows an empty state when no result is stored", () => {
    renderWI(`/work-queues/items/${NO_RESULT}?tab=result`);
    expect(
      screen.getByText("No result is recorded for this fictional work item."),
    ).toBeInTheDocument();
  });

  it("Activity is an ordered list with the not-an-audit-log caveat", () => {
    renderWI(`/work-queues/items/${WI}?tab=activity`);
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByRole("list").tagName).toBe("OL");
    expect(
      within(panel).getByText(/It is not an audit log\./i),
    ).toBeInTheDocument();
    expect(within(panel).getAllByRole("listitem").length).toBeGreaterThan(0);
  });

  it("exposes no workflow controls, no result values, no sensitive fields; no network/storage", () => {
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    renderWI(`/work-queues/items/${WI}?tab=result`);
    for (const name of [
      /assign/i,
      /^start$/i,
      /^complete$/i,
      /rerun/i,
      /retry/i,
      /verify/i,
      /release/i,
      /amend/i,
      /enter result/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    const values = DEMO_DATASET.results
      .map((r) => String((r.value as { value?: unknown }).value))
      .filter((v) => v && v.length >= 3);
    const body = document.body.textContent ?? "";
    for (const v of values.slice(0, 40)) expect(body).not.toContain(v);
    expect(body).not.toMatch(
      /Date of birth|Administrative sex|\bMRN\b|Diagnosis/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});

describe("work-item detail source boundary (scan)", () => {
  const DETAIL_DIR = dirname(fileURLToPath(import.meta.url));
  function walk(dir: string): string[] {
    const out: string[] = [];
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) out.push(...walk(p));
      else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name))
        out.push(p);
    }
    return out;
  }

  it("only the adapter reaches data; no zod; no schema/cross-feature imports", () => {
    const offenders: string[] = [];
    for (const file of walk(DETAIL_DIR)) {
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
        if (
          /operations-dashboard|specimens\/|orders\/(detail|create|catalog|list)\//.test(
            spec,
          )
        )
          offenders.push(`${file}: cross-feature ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
