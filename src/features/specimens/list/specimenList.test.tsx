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
import { SpecimensPage } from "./components/SpecimensPage.js";
import { buildDemoSpecimenListModel } from "./model/index.js";
import type { SpecimenListModel } from "./model/types.js";

const MODEL = buildDemoSpecimenListModel();
const DEPT = MODEL.departments[0]!;

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function renderSpecimens(entry = "/specimens", model?: SpecimenListModel) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route
          path="/specimens"
          element={
            <SpecimensPage buildModel={model ? () => model : undefined} />
          }
        />
        <Route path="/orders/:orderId" element={<div>Order detail stub</div>} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const table = () => screen.getByRole("table");
const bodyRows = () => within(table()).getAllByRole("row").slice(1);

describe("specimens route", () => {
  it("24/48. /specimens lazily renders the real screen (code-split)", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/specimens"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Specimens" }),
    ).toBeInTheDocument();
  });
});

describe("specimens page", () => {
  it("25/26. exactly one h1 and the fictional-data context", () => {
    renderSpecimens();
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent("Specimens");
    expect(
      screen.getByText("Fictional demonstration data"),
    ).toBeInTheDocument();
  });

  it("27. all filters are labeled", () => {
    renderSpecimens();
    expect(screen.getByLabelText("Search specimens")).toBeInTheDocument();
    expect(screen.getByLabelText("Status")).toBeInTheDocument();
    expect(screen.getByLabelText("Department")).toBeInTheDocument();
    expect(screen.getByLabelText("Integrity")).toBeInTheDocument();
    expect(screen.getByLabelText("Priority")).toBeInTheDocument();
  });

  it("28. URL values restore the filter controls", () => {
    renderSpecimens(
      `/specimens?q=serum&status=received&department=${DEPT.id}&integrity=hemolyzed&priority=stat`,
    );
    expect(screen.getByLabelText("Search specimens")).toHaveValue("serum");
    expect(screen.getByLabelText("Status")).toHaveValue("received");
    expect(screen.getByLabelText("Department")).toHaveValue(DEPT.id);
    expect(screen.getByLabelText("Integrity")).toHaveValue("hemolyzed");
    expect(screen.getByLabelText("Priority")).toHaveValue("stat");
  });

  it("29. invalid URL values fall back safely", () => {
    renderSpecimens("/specimens?status=NOPE&integrity=magic&priority=bogus");
    expect(screen.getByLabelText("Status")).toHaveValue("all");
    expect(screen.getByLabelText("Integrity")).toHaveValue("all");
    expect(screen.getByLabelText("Priority")).toHaveValue("all");
  });

  it("30/31. changing a filter updates the URL; clear-all removes the params", async () => {
    const user = userEvent.setup();
    renderSpecimens();
    await user.selectOptions(screen.getByLabelText("Status"), "received");
    expect(loc()).toContain("status=received");
    await user.selectOptions(screen.getByLabelText("Priority"), "stat");
    expect(loc()).toContain("priority=stat");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("status=");
    expect(loc()).not.toContain("priority=");
  });

  it("31b. clear-all preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderSpecimens("/specimens?tab=x&status=received");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).toContain("tab=x");
    expect(loc()).not.toContain("status=");
  });

  it("32. table renders the expected columns and a first page of ten", () => {
    renderSpecimens();
    const headerRow = within(table()).getAllByRole("row")[0]!;
    for (const col of [
      "Accession",
      "Order",
      "Patient",
      "Specimen",
      "Department",
      "Priority",
      "Integrity",
      "Status",
      "Received",
      "Tests",
    ])
      expect(within(headerRow).getByText(col)).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(10);
  });

  it("33/34/35. accession links to specimen detail; order links to detail; rows not clickable", () => {
    renderSpecimens();
    const links = within(table()).getAllByRole("link");
    expect(links.length).toBeGreaterThan(0);
    // Every link is an accession → /specimens/:id or an order → /orders/:id.
    for (const link of links) {
      const href = link.getAttribute("href") ?? "";
      const label = link.getAttribute("aria-label") ?? "";
      expect(href).toMatch(/^\/(specimens\/SPC-DEMO-|orders\/ORD-DEMO-)/);
      expect(label).toMatch(/^View (specimen|order) /);
    }
    // The Accession is now a link to the specimen detail route (Phase 4C).
    const acc = within(table()).getAllByRole("link", {
      name: /^View specimen ACC-DEMO-/,
    });
    expect(acc.length).toBeGreaterThan(0);
    expect(acc[0]!.getAttribute("href")).toMatch(/^\/specimens\/SPC-DEMO-/);
    for (const r of within(table()).getAllByRole("row"))
      expect(r.getAttribute("role")).not.toBe("button");
  });

  it("36/37. priority/integrity/status badges and <time> cells render", () => {
    renderSpecimens();
    const t = table();
    expect(
      within(t).getAllByText(/STAT|Urgent|Routine/).length,
    ).toBeGreaterThan(0);
    expect(
      within(t).getAllByText(/Acceptable|Hemolyzed|Insufficient/).length,
    ).toBeGreaterThan(0);
    expect(
      within(t).getAllByText(/Received|Completed|Accessioned|Expected/).length,
    ).toBeGreaterThan(0);
    expect(t.querySelector("time[datetime]")).not.toBeNull();
  });

  it("38a. priority sorting uses business order (STAT→urgent→routine)", async () => {
    const user = userEvent.setup();
    renderSpecimens();
    const header = within(table()).getByRole("button", { name: /Priority/ });
    await user.click(header); // asc
    expect(within(bodyRows()[0]!).getByText("STAT")).toBeInTheDocument();
    await user.click(header); // desc → routine first (not alphabetical "urgent")
    expect(within(bodyRows()[0]!).getByText("Routine")).toBeInTheDocument();
  });

  it("38b. status sorting uses documented lifecycle order (not alphabetical)", async () => {
    const user = userEvent.setup();
    renderSpecimens();
    await user.click(within(table()).getByRole("button", { name: /Status/ }));
    // Documented order starts at "Expected"; alphabetical would start "Accessioned".
    expect(within(bodyRows()[0]!).getByText("Expected")).toBeInTheDocument();
  });

  it("39. pagination advances to the next page", async () => {
    const user = userEvent.setup();
    renderSpecimens();
    const firstAccession = within(bodyRows()[0]!).getByText(
      /ACC-DEMO-/,
    ).textContent;
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(within(bodyRows()[0]!).getByText(/ACC-DEMO-/).textContent).not.toBe(
      firstAccession,
    );
  });

  it("40. column visibility hides a column", async () => {
    const user = userEvent.setup();
    renderSpecimens();
    expect(within(table()).getByText("Department")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Toggle columns" }));
    await user.click(
      screen.getByRole("menuitemcheckbox", { name: "Department" }),
    );
    expect(within(table()).queryByText("Department")).not.toBeInTheDocument();
  });

  it("41. source-empty state renders", () => {
    const empty: SpecimenListModel = {
      rows: [],
      departments: [],
      meta: {
        organizationName: "Northstar",
        facilityName: "NCL",
        dataContextLabel: "Fictional demonstration data",
        timezone: "America/Chicago",
      },
    };
    renderSpecimens("/specimens", empty);
    expect(screen.getByText("No specimens available")).toBeInTheDocument();
  });

  it("42. filtered-empty state is distinct and clearable", async () => {
    const user = userEvent.setup();
    renderSpecimens();
    await user.type(
      screen.getByLabelText("Search specimens"),
      "zzz-no-such-specimen",
    );
    expect(
      await screen.findByText("No specimens match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No specimens match these filters"),
    ).not.toBeInTheDocument();
  });

  it("43. a safe model error renders without a stack trace", () => {
    renderSpecimens("/specimens", undefined);
    // Force the boundary by throwing from buildModel.
    render(
      <MemoryRouter initialEntries={["/specimens"]}>
        <Routes>
          <Route
            path="/specimens"
            element={
              <SpecimensPage
                buildModel={() => {
                  throw new Error("boom internal");
                }}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("Specimens are unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });

  it("44/45. no prohibited patient fields; no accession/reject/barcode/aliquot actions", () => {
    renderSpecimens();
    expect(document.body.textContent).not.toMatch(
      /Date of birth|Administrative sex|\bMRN\b|Insurance|Diagnosis/i,
    );
    for (const name of [
      /accession specimen/i,
      /reject/i,
      /recollect/i,
      /print label/i,
      /scan/i,
      /create aliquot/i,
      /barcode/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });
});

describe("specimen boundaries (source scan)", () => {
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

  it("46/47/49. only adapter reaches data; no zod; no schema/cross-feature imports", () => {
    const offenders: string[] = [];
    for (const file of walk(DIR)) {
      if (file.endsWith("specimenListModel.test.ts")) continue;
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
        if (/operations-dashboard|orders\/(detail|create|catalog)\//.test(spec))
          offenders.push(`${file}: cross-feature ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
