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
import { WorkQueuesPage } from "./components/WorkQueuesPage.js";
import { buildDemoWorkQueueModel } from "./model/index.js";
import type { WorkQueueModel } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

const MODEL = buildDemoWorkQueueModel();
const DEPT = MODEL.departments[0]!;

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function renderWQ(entry = "/work-queues", model?: WorkQueueModel) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route
          path="/work-queues"
          element={
            <WorkQueuesPage buildModel={model ? () => model : undefined} />
          }
        />
        <Route
          path="/specimens/:specimenId"
          element={<div>Specimen stub</div>}
        />
        <Route path="/orders/:orderId" element={<div>Order stub</div>} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const table = () => screen.getByRole("table");
const bodyRows = () => within(table()).getAllByRole("row").slice(1);

describe("work queues route", () => {
  it("lazily renders one h1 at /work-queues", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/work-queues"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Work queues" }),
    ).toBeInTheDocument();
  });
});

describe("work queues page", () => {
  it("one h1, fictional-data context, and summary counts", () => {
    renderWQ();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByText("Fictional demonstration data"),
    ).toBeInTheDocument();
    const summary = screen.getByText(/with exception/).closest("p")!;
    const text = summary.textContent ?? "";
    expect(text).toMatch(/62 work items/);
    expect(text).toMatch(/7 queued/);
    expect(text).toMatch(/15 in progress/);
    expect(text).toMatch(/40 completed/);
    expect(text).toMatch(/5 with exception/);
  });

  it("renders the table with a caption and a first page of ten", () => {
    renderWQ();
    expect(
      within(table()).getByText("Work queue", { selector: "caption" }),
    ).toBeTruthy();
    expect(bodyRows()).toHaveLength(10);
  });

  it("specimen and order links route to their detail pages; rows not clickable", () => {
    renderWQ();
    const specimenLinks = within(table()).getAllByRole("link", {
      name: /^View specimen ACC-DEMO-/,
    });
    expect(specimenLinks[0]!.getAttribute("href")).toMatch(
      /^\/specimens\/SPC-DEMO-/,
    );
    const orderLinks = within(table()).getAllByRole("link", {
      name: /^View order NSD-/,
    });
    expect(orderLinks[0]!.getAttribute("href")).toMatch(/^\/orders\/ORD-DEMO-/);
    for (const r of within(table()).getAllByRole("row"))
      expect(r.getAttribute("role")).not.toBe("button");
  });

  it("restores filters from the URL; invalid values fall back", () => {
    const a = renderWQ(
      `/work-queues?status=in-progress&department=${DEPT.id}&priority=stat&exception=any-exception&equipment=unassigned&result=not-recorded&q=glucose`,
    );
    expect(screen.getByLabelText("Search work queue")).toHaveValue("glucose");
    expect(screen.getByLabelText("Work status")).toHaveValue("in-progress");
    expect(screen.getByLabelText("Department")).toHaveValue(DEPT.id);
    expect(screen.getByLabelText("Priority")).toHaveValue("stat");
    expect(screen.getByLabelText("Exception")).toHaveValue("any-exception");
    expect(screen.getByLabelText("Equipment")).toHaveValue("unassigned");
    expect(screen.getByLabelText("Result")).toHaveValue("not-recorded");
    a.unmount();
    // Invalid fall back.
    renderWQ("/work-queues?status=NOPE&priority=x");
    expect(screen.getByLabelText("Work status")).toHaveValue("all");
    expect(screen.getByLabelText("Priority")).toHaveValue("all");
  });

  it("changing a filter updates the URL; clear-all preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderWQ("/work-queues?keep=1");
    await user.selectOptions(screen.getByLabelText("Work status"), "blocked");
    expect(loc()).toContain("status=blocked");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("status=");
    expect(loc()).toContain("keep=1");
  });

  it("filtering resets pagination to page one", async () => {
    const user = userEvent.setup();
    renderWQ();
    await user.click(screen.getByRole("button", { name: "Next page" }));
    const page2First = within(bodyRows()[0]!).getAllByText(/WRK-DEMO-/)[0]!
      .textContent;
    await user.selectOptions(screen.getByLabelText("Priority"), "routine");
    // Back on page one: the first row is the top of the filtered set.
    const afterFirst = within(bodyRows()[0]!).getAllByText(/WRK-DEMO-/)[0]!
      .textContent;
    expect(afterFirst).not.toBe(page2First);
  });

  it("priority sorting uses business order; status sorting uses lifecycle order", async () => {
    const user = userEvent.setup();
    renderWQ();
    const t = table();
    await user.click(within(t).getByRole("button", { name: /Priority/ }));
    expect(within(bodyRows()[0]!).getAllByText("STAT").length).toBeGreaterThan(
      0,
    );
    // Status ascending starts at lifecycle-first "queued" (not alphabetical).
    await user.click(within(t).getByRole("button", { name: /Work status/ }));
    // "Queued" appears in the status badge (and the timing prefix) → ≥1.
    expect(
      within(bodyRows()[0]!).getAllByText(/Queued/).length,
    ).toBeGreaterThan(0);
  });

  it("column visibility hides a column but not the pinned Work item / Work status", async () => {
    const user = userEvent.setup();
    renderWQ();
    await user.click(screen.getByRole("button", { name: "Toggle columns" }));
    // Pinned columns are not offered.
    expect(
      screen.queryByRole("menuitemcheckbox", { name: "Work item" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("menuitemcheckbox", { name: "Work status" }),
    ).not.toBeInTheDocument();
    // A hideable column can be hidden.
    await user.click(
      screen.getByRole("menuitemcheckbox", { name: "Department" }),
    );
    const headerRow = within(table()).getAllByRole("row")[0]!;
    expect(within(headerRow).queryByText("Department")).not.toBeInTheDocument();
  });

  it("uses <time> cells and shows exception/result/equipment context", () => {
    renderWQ();
    expect(table().querySelector("time[datetime]")).not.toBeNull();
    expect(
      within(table()).getAllByText(
        /None recorded|No result recorded|Unassigned/,
      ).length,
    ).toBeGreaterThan(0);
  });

  it("source-empty and filtered-empty states render", async () => {
    const empty: WorkQueueModel = {
      rows: [],
      departments: [],
      meta: {
        organizationName: "Northstar",
        facilityName: "NCL",
        dataContextLabel: "Fictional demonstration data",
        timezone: "America/Chicago",
      },
    };
    const e = renderWQ("/work-queues", empty);
    expect(screen.getByText("No work items available")).toBeInTheDocument();
    e.unmount();

    const user = userEvent.setup();
    renderWQ();
    await user.type(
      screen.getByLabelText("Search work queue"),
      "zzz-no-such-work-item",
    );
    expect(
      await screen.findByText("No work items match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No work items match these filters"),
    ).not.toBeInTheDocument();
  });

  it("renders a safe model-error state", () => {
    render(
      <MemoryRouter initialEntries={["/work-queues"]}>
        <Routes>
          <Route
            path="/work-queues"
            element={
              <WorkQueuesPage
                buildModel={() => {
                  throw new Error("boom internal");
                }}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("Work queues are unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });

  it("exposes no workflow controls, no result values, and no sensitive fields; no network", () => {
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    renderWQ();
    for (const name of [
      /assign/i,
      /start/i,
      /complete/i,
      /rerun/i,
      /retry/i,
      /cancel/i,
      /verify/i,
      /release/i,
      /enter result/i,
      /reject/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    // No stored result value leaks into the DOM.
    const values = DEMO_DATASET.results
      .map((r) => String(r.value))
      .filter((v) => v && v.length >= 3);
    const body = document.body.textContent ?? "";
    for (const v of values.slice(0, 40)) expect(body).not.toContain(v);
    expect(body).not.toMatch(
      /Date of birth|Administrative sex|\bMRN\b|Insurance|Diagnosis/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});

describe("work queue boundaries (source scan)", () => {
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

  it("only adapter reaches data; no zod; no schema/cross-feature imports", () => {
    const offenders: string[] = [];
    for (const file of walk(DIR)) {
      if (file.endsWith("workQueueModel.test.ts")) continue;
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
          /operations-dashboard|orders\/(detail|create|catalog)\/|specimens\/(list|accessioning|detail)\//.test(
            spec,
          )
        )
          offenders.push(`${file}: cross-feature ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
