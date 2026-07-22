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
import { SpecimenDetailsPage } from "./components/SpecimenDetailsPage.js";
import { SpecimensPage } from "../list/components/SpecimensPage.js";
import { AccessioningPage } from "../accessioning/components/AccessioningPage.js";
import { buildDemoSpecimenDetailLookup } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

const RICH = "SPC-DEMO-000020";
const EXPECTED = "SPC-DEMO-000001";
const model = (() => {
  const l = buildDemoSpecimenDetailLookup(RICH);
  if (l.kind !== "found") throw new Error("rich not found");
  return l.model;
})();

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function renderDetail(entry: string) {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <Breadcrumbs />
        <Routes>
          <Route
            path="/specimens/:specimenId"
            element={<SpecimenDetailsPage />}
          />
          <Route path="/specimens" element={<div>Specimen list stub</div>} />
          <Route path="/orders/:orderId" element={<div>Order stub</div>} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";

describe("specimen detail route & collision safety", () => {
  it("renders the record for a known specimen (one h1)", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={[`/specimens/${RICH}`]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: model.identity.accessionNumber,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("does not capture the static /specimens/accessioning route", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/specimens/accessioning"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Accessioning workspace",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Specimen not found")).not.toBeInTheDocument();
  });

  it("shows a feature not-found state for an unknown id", () => {
    renderDetail("/specimens/SPC-DEMO-NOPE");
    expect(
      screen.getByRole("heading", { level: 1, name: "Specimen not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to specimens/ }),
    ).toHaveAttribute("href", "/specimens");
  });

  it("renders a safe model-error state", () => {
    render(
      <MemoryRouter initialEntries={[`/specimens/${RICH}`]}>
        <Routes>
          <Route
            path="/specimens/:specimenId"
            element={
              <SpecimenDetailsPage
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
      screen.getByText("Specimen details are unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("specimen detail content", () => {
  it("shows identity badges, the order link, and the breadcrumb", async () => {
    renderDetail(`/specimens/${RICH}`);
    // Status/integrity/priority text present in the header region.
    expect(
      screen.getAllByText(/Completed|Acceptable|Routine/).length,
    ).toBeGreaterThan(0);
    const orderLinks = screen.getAllByRole("link", {
      name: `View order ${model.order.orderNumber}`,
    });
    expect(orderLinks.length).toBeGreaterThan(0);
    for (const l of orderLinks)
      expect(l).toHaveAttribute("href", `/orders/${model.order.orderId}`);
    const nav = await screen.findByRole("navigation", { name: "Breadcrumb" });
    expect(
      within(nav).getByText(model.identity.accessionNumber),
    ).toHaveAttribute("aria-current", "page");
  });

  it("switches tabs via the URL, restores, and falls back for an invalid tab", async () => {
    const user = userEvent.setup();
    const a = renderDetail(`/specimens/${RICH}`);
    // Default = overview (no ?tab).
    expect(screen.getByRole("tab", { name: /Overview/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("tab", { name: /Tests & work/ }));
    expect(loc()).toContain("tab=tests");
    a.unmount();
    // Restore from URL.
    const b = renderDetail(`/specimens/${RICH}?tab=activity`);
    expect(screen.getByRole("tab", { name: /Activity/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    b.unmount();
    // Invalid tab → overview.
    renderDetail(`/specimens/${RICH}?tab=bogus`);
    expect(screen.getByRole("tab", { name: /Overview/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("tests tab shows work/result status but never result values", async () => {
    const user = userEvent.setup();
    renderDetail(`/specimens/${RICH}?tab=tests`);
    void user;
    // A test code from the rich specimen is shown.
    expect(screen.getByText(model.tests[0]!.code)).toBeInTheDocument();
    // No stored result value string leaks into the DOM.
    const wiIds = new Set(
      DEMO_DATASET.workItems
        .filter((w) => w.specimenId === RICH)
        .map((w) => w.id),
    );
    const values = DEMO_DATASET.results
      .filter((r) => wiIds.has(r.workItemId))
      .map((r) => String(r.value))
      .filter((v) => v && v.length >= 2);
    const body = document.body.textContent ?? "";
    for (const v of values) expect(body).not.toContain(v);
  });

  it("tests tab shows an honest not-started/no-result state", () => {
    renderDetail(`/specimens/${EXPECTED}?tab=tests`);
    expect(screen.getAllByText("Not started").length).toBeGreaterThan(0);
    expect(screen.getAllByText("No result recorded").length).toBeGreaterThan(0);
  });

  it("aliquots tab shows an empty state for a specimen with none", () => {
    renderDetail(`/specimens/${RICH}?tab=aliquots`);
    expect(screen.getByText("No aliquots")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Create aliquot/i }),
    ).not.toBeInTheDocument();
  });

  it("activity tab renders a semantic ordered list of time elements with the derived-data caveat", () => {
    renderDetail(`/specimens/${RICH}?tab=activity`);
    expect(
      screen.getByText(/derived from the fictional demonstration records/),
    ).toBeInTheDocument();
    const list = document.querySelector("ol");
    expect(list).not.toBeNull();
    expect(list!.querySelector("li")).not.toBeNull();
    expect(document.querySelector("time[datetime]")).not.toBeNull();
    // Makes no audit/compliance/chain-of-custody claim. (The visible caveat
    // legitimately *negates* "audit trail", so that phrase is excluded here.)
    expect(document.body.textContent).not.toMatch(
      /chain of custody|immutable|compliance record|real-time track/i,
    );
  });

  it("shows 'Not recorded' for missing collection timestamps", () => {
    renderDetail(`/specimens/${EXPECTED}`); // expected: not collected/received
    expect(screen.getAllByText("Not recorded").length).toBeGreaterThan(0);
  });

  it("exposes no unauthorized controls or sensitive patient fields", () => {
    renderDetail(`/specimens/${RICH}`);
    for (const name of [
      /^accession$/i,
      /^accept$/i,
      /^reject$/i,
      /recollect/i,
      /print label/i,
      /scan/i,
      /create aliquot/i,
      /update status/i,
      /^edit$/i,
      /verify/i,
      /release/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(
      /Date of birth|Administrative sex|\bMRN\b|Insurance|Diagnosis/i,
    );
  });
});

describe("specimen detail entry points", () => {
  it("the specimen list Accession is a link to the detail route", () => {
    render(
      <MemoryRouter>
        <SpecimensPage />
      </MemoryRouter>,
    );
    const links = screen.getAllByRole("link", {
      name: /View specimen ACC-DEMO-/,
    });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]!.getAttribute("href")).toMatch(/^\/specimens\/SPC-DEMO-/);
  });

  it("the accessioning workspace links to the selected specimen's details", () => {
    render(
      <MemoryRouter
        initialEntries={["/specimens/accessioning?specimen=SPC-DEMO-000003"]}
      >
        <Routes>
          <Route
            path="/specimens/accessioning"
            element={<AccessioningPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("link", { name: "View specimen details" }),
    ).toHaveAttribute("href", "/specimens/SPC-DEMO-000003");
  });
});

describe("specimen detail boundaries (source scan)", () => {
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
      if (file.endsWith("specimenDetailModel.test.ts")) continue;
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
          /operations-dashboard|orders\/(detail|create|catalog)\/|specimens\/(list|accessioning)\//.test(
            spec,
          )
        )
          offenders.push(`${file}: cross-feature ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
