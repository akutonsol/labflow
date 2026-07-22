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
import { DepartmentQueuePage } from "./components/DepartmentQueuePage.js";
import { WorkQueuesPage } from "../list/components/WorkQueuesPage.js";
import { DEMO_DATASET } from "../../../data/index.js";

const CHE = "DEP-DEMO-CHE"; // Clinical Chemistry (richest, 30, has exceptions)

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function renderDept(entry: string) {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <Breadcrumbs />
        <Routes>
          <Route
            path="/work-queues/:departmentId"
            element={<DepartmentQueuePage />}
          />
          <Route path="/work-queues" element={<div>Unified stub</div>} />
          <Route path="/specimens/:specimenId" element={<div>Specimen</div>} />
          <Route path="/orders/:orderId" element={<div>Order</div>} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const table = () => screen.getByRole("table");
const bodyRows = () => within(table()).getAllByRole("row").slice(1);

describe("department queue route & collision safety", () => {
  it("renders a known department (one h1) via AppRoutes", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={[`/work-queues/${CHE}`]}>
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
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("does not resolve `/work-queues/items/example` as a department", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/work-queues/items/example"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    // The 3-segment route resolves to the work-item detail (Phase 5C), which
    // shows its own not-found state for an unknown id — never a department.
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Work item not found",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Department not found")).not.toBeInTheDocument();
  });

  it("shows a feature not-found state for an unknown department", () => {
    renderDept("/work-queues/DEP-DEMO-NOPE");
    expect(
      screen.getByRole("heading", { level: 1, name: "Department not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /View unified queue/ }),
    ).toHaveAttribute("href", "/work-queues");
  });

  it("renders a safe model-error state", () => {
    render(
      <MemoryRouter initialEntries={[`/work-queues/${CHE}`]}>
        <Routes>
          <Route
            path="/work-queues/:departmentId"
            element={
              <DepartmentQueuePage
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
      screen.getByText("Department work queue is unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("unified queue links to departments", () => {
  it("the Department cell links to the department queue", () => {
    render(
      <MemoryRouter>
        <WorkQueuesPage />
      </MemoryRouter>,
    );
    const links = within(table()).getAllByRole("link", {
      name: /work queue$/,
    });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]!.getAttribute("href")).toMatch(/^\/work-queues\/DEP-DEMO-/);
  });
});

describe("department queue content", () => {
  it("header, breadcrumb, unified-queue link, and department context", async () => {
    renderDept(`/work-queues/${CHE}`);
    const nav = await screen.findByRole("navigation", { name: "Breadcrumb" });
    expect(
      within(nav).getByRole("link", { name: "Work queues" }),
    ).toHaveAttribute("href", "/work-queues");
    expect(within(nav).getByText("Clinical Chemistry")).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: /View unified queue/ }),
    ).toHaveAttribute("href", "/work-queues");
    // Department context section (stored facts only).
    expect(
      screen.getByRole("region", { name: "Department context" }),
    ).toBeInTheDocument();
  });

  it("summary uses department-scoped stored statuses", () => {
    renderDept(`/work-queues/${CHE}`);
    const summary = screen.getByText(/with exception/).closest("p")!;
    const text = summary.textContent ?? "";
    expect(text).toMatch(/30 work items/);
    expect(text).toMatch(/9 active/);
    expect(text).toMatch(/1 blocked/);
    expect(text).toMatch(/20 completed/);
    expect(text).toMatch(/3 with exception/);
  });

  it("table caption includes the department; Department column hidden by default", () => {
    renderDept(`/work-queues/${CHE}`);
    expect(
      within(table()).getByText("Work queue — Clinical Chemistry", {
        selector: "caption",
      }),
    ).toBeTruthy();
    const headerRow = within(table()).getAllByRole("row")[0]!;
    expect(within(headerRow).queryByText("Department")).not.toBeInTheDocument();
    expect(bodyRows()).toHaveLength(10); // 30 rows → first page of 10
  });

  it("no department filter select; other filters restore from the URL", () => {
    renderDept(
      `/work-queues/${CHE}?status=in-progress&priority=urgent&q=glucose`,
    );
    expect(screen.queryByLabelText("Department")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Search work queue")).toHaveValue("glucose");
    expect(screen.getByLabelText("Work status")).toHaveValue("in-progress");
    expect(screen.getByLabelText("Priority")).toHaveValue("urgent");
  });

  it("invalid filters fall back; clear-all preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderDept(`/work-queues/${CHE}?status=NOPE&keep=1`);
    expect(screen.getByLabelText("Work status")).toHaveValue("all");
    await user.selectOptions(screen.getByLabelText("Priority"), "stat");
    expect(loc()).toContain("priority=stat");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("priority=");
    expect(loc()).toContain("keep=1");
  });

  it("filtered-empty state is distinct and clearable", async () => {
    const user = userEvent.setup();
    renderDept(`/work-queues/${CHE}`);
    await user.type(
      screen.getByLabelText("Search work queue"),
      "zzz-no-match-xyz",
    );
    expect(
      await screen.findByText("No work items match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No work items match these filters"),
    ).not.toBeInTheDocument();
  });

  it("sorting + pagination work; specimen/order links present", async () => {
    const user = userEvent.setup();
    renderDept(`/work-queues/${CHE}`);
    await user.click(within(table()).getByRole("button", { name: /Priority/ }));
    expect(within(bodyRows()[0]!).getAllByText("STAT").length).toBeGreaterThan(
      0,
    );
    expect(
      within(table())
        .getAllByRole("link", { name: /^View specimen ACC-DEMO-/ })[0]!
        .getAttribute("href"),
    ).toMatch(/^\/specimens\/SPC-DEMO-/);
    const first = within(bodyRows()[0]!).getAllByText(/WRK-DEMO-/)[0]!
      .textContent;
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(
      within(bodyRows()[0]!).getAllByText(/WRK-DEMO-/)[0]!.textContent,
    ).not.toBe(first);
  });

  it("exposes no workflow controls, no result values, no sensitive fields; no network", () => {
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    renderDept(`/work-queues/${CHE}`);
    for (const name of [
      /assign/i,
      /^start$/i,
      /^complete$/i,
      /rerun/i,
      /retry/i,
      /verify/i,
      /release/i,
      /enter result/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    const values = DEMO_DATASET.results
      .map((r) => String(r.value))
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

describe("department + shared boundaries (source scan)", () => {
  const DEPT_DIR = dirname(fileURLToPath(import.meta.url));
  const SHARED_DIR = join(DEPT_DIR, "..", "shared");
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

  it("only adapters reach data; no zod; no schema/cross-feature imports", () => {
    const offenders: string[] = [];
    for (const file of [...walk(DEPT_DIR), ...walk(SHARED_DIR)]) {
      if (file.endsWith("departmentQueueModel.test.ts")) continue;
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
