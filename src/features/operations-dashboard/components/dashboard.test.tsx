/// <reference types="node" />
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { OperationsDashboardPage } from "./OperationsDashboardPage.js";
import {
  buildDemoOperationsDashboardModel,
  buildOperationsDashboardModel,
} from "../model/index.js";
import type { OperationsDashboardModel } from "../model/types.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { DEMO_DATASET } from "../../../data/index.js";

function renderPage(props?: { buildModel?: () => OperationsDashboardModel }) {
  return render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <OperationsDashboardPage {...props} />
    </MemoryRouter>,
  );
}

/** The <section> whose heading matches `name`. */
function section(name: string): HTMLElement {
  const el = screen.getByRole("heading", { name }).closest("section");
  if (!el) throw new Error(`no section for heading "${name}"`);
  return el as HTMLElement;
}

/** An empty-but-structured model (real org/facility/departments, no operations). */
function emptyModel(): OperationsDashboardModel {
  return buildOperationsDashboardModel(
    {
      organization: DEMO_DATASET.organizations[0],
      facility: DEMO_DATASET.facilities[0],
      departments: DEMO_DATASET.departments,
      staffUsers: [],
      testDefinitions: [],
      orderedTests: [],
      specimens: [],
      workItems: [],
      results: [],
      equipment: [],
      qualityControlRuns: [],
    },
    { today: "2026-07-21", now: "2026-07-21T09:30:00-05:00" },
  );
}

describe("operations dashboard route", () => {
  function renderRouteAt(path: string) {
    return render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
  }

  it("1. /dashboard lazily renders the real dashboard", async () => {
    renderRouteAt("/dashboard");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Operations overview",
      }),
    ).toBeInTheDocument();
  });

  it("2. / redirects and eventually renders the dashboard", async () => {
    renderRouteAt("/");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Operations overview",
      }),
    ).toBeInTheDocument();
  });
});

describe("operations dashboard page", () => {
  it("3. renders exactly one h1", () => {
    renderPage();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("4/5. shows fictional-data context and the frozen date/time", () => {
    renderPage();
    expect(
      screen.getByText("Fictional demonstration data"),
    ).toBeInTheDocument();
    expect(screen.getByText("Central Time")).toBeInTheDocument();
    // The as-of time is a machine-readable <time> anchored to DEMO_NOW.
    const time = document.querySelector(
      'time[datetime="2026-07-21T09:30:00-05:00"]',
    );
    expect(time).not.toBeNull();
  });

  it("6/7. renders all five KPI labels and model-derived values", () => {
    renderPage();
    for (const label of [
      "Specimens received today",
      "Pending accessioning",
      "Active work items",
      "Awaiting result review",
      "Turnaround-time compliance",
    ])
      expect(screen.getByText(label)).toBeInTheDocument();

    expect(screen.getByText("16")).toBeInTheDocument();
    expect(
      screen.getByText("+45.5% vs. previous day (11)"),
    ).toBeInTheDocument();
    expect(screen.getByText("Oldest waiting 45m")).toBeInTheDocument();
    expect(screen.getByText("4 overdue · 2 blocked")).toBeInTheDocument();
    expect(screen.getByText("2 urgent or STAT")).toBeInTheDocument();
    expect(
      screen.getByText("36 of 40 within target · Trailing 14 days"),
    ).toBeInTheDocument();
  });

  it("8. KPI values come from the model, not hard-coded constants", () => {
    const base = buildDemoOperationsDashboardModel();
    const custom: OperationsDashboardModel = {
      ...base,
      kpis: {
        ...base.kpis,
        specimensReceivedToday: {
          ...base.kpis.specimensReceivedToday,
          value: 99,
          comparison: null,
        },
      },
    };
    renderPage({ buildModel: () => custom });
    expect(screen.getByText("99")).toBeInTheDocument();
    expect(screen.queryByText("16")).not.toBeInTheDocument();
  });

  it("9. renders all three chart panels as h2 sections", () => {
    renderPage();
    for (const name of [
      "Turnaround performance",
      "Specimens by department",
      "Active work distribution",
    ])
      expect(
        screen.getByRole("heading", { level: 2, name }),
      ).toBeInTheDocument();
  });

  it("10/11. turnaround summary has every date, showing zero/null days honestly", () => {
    renderPage();
    const table = screen.getByRole("table", {
      name: /Turnaround performance by day/,
    });
    // 14 data rows + 1 header row.
    expect(within(table).getAllByRole("row")).toHaveLength(15);
    // Null-compliance (zero-activity) days are shown as N/A, never interpolated.
    expect(within(table).getAllByText("N/A").length).toBeGreaterThan(0);
  });

  it("12/13. department summary lists all six, Histopathology at zero", () => {
    renderPage();
    const table = screen.getByRole("table", { name: /by department/ });
    for (const dept of [
      "Hematology",
      "Clinical Chemistry",
      "Microbiology",
      "Molecular Diagnostics",
      "Immunology",
      "Histopathology",
    ])
      expect(within(table).getByText(dept)).toBeInTheDocument();
    const hisRow = within(table).getByText("Histopathology").closest("tr")!;
    expect(within(hisRow).getByText("0")).toBeInTheDocument();
  });

  it("14/15. work-status summary excludes completed and totals the active KPI", () => {
    const model = buildDemoOperationsDashboardModel();
    renderPage();
    const table = screen.getByRole("table", {
      name: /open work items by status/i,
    });
    expect(within(table).queryByText("Completed")).not.toBeInTheDocument();
    expect(within(table).getByText("Blocked")).toBeInTheDocument();
    // Caption states the total, which equals the active-work KPI.
    expect(model.visualizations.workItemStatusDistribution.total).toBe(
      model.kpis.activeWorkItems.value,
    );
    expect(
      screen.getByRole("table", {
        name: new RegExp(`total ${model.kpis.activeWorkItems.value}`),
      }),
    ).toBeInTheDocument();
  });

  it("16/17. priority queue renders six rows in the model's order", () => {
    const model = buildDemoOperationsDashboardModel();
    renderPage();
    const table = screen.getByRole("table", {
      name: /Priority work queue/,
    });
    const bodyRows = within(table).getAllByRole("row").slice(1); // drop header
    expect(bodyRows).toHaveLength(6);
    const rendered = within(table)
      .getAllByText(/^WRK-DEMO-/)
      .map((n) => n.textContent);
    expect(rendered).toEqual(
      model.attention.priorityWorkQueue.items.map((i) => i.workItemId),
    );
  });

  it("18. no demo patient names appear anywhere on the dashboard", () => {
    renderPage();
    for (const p of DEMO_DATASET.demoPatients)
      expect(screen.queryByText(p.displayName)).not.toBeInTheDocument();
  });

  it("19/20. recent activity shows six stored-timestamp events, no rejected event", () => {
    const model = buildDemoOperationsDashboardModel();
    renderPage();
    const panel = section("Recent specimen activity");
    const items = within(panel).getAllByRole("listitem");
    expect(items).toHaveLength(
      model.attention.recentSpecimenActivity.items.length,
    );
    expect(items).toHaveLength(6);
    // Event labels are only the four stored specimen timestamps.
    const allowed = new Set([
      "Collected",
      "Received",
      "Accessioned",
      "Completed",
    ]);
    for (const item of model.attention.recentSpecimenActivity.items)
      expect(allowed.has(item.eventLabel)).toBe(true);
  });

  it("21. equipment attention renders the three flagged instruments", () => {
    const model = buildDemoOperationsDashboardModel();
    renderPage();
    const panel = section("Equipment attention");
    expect(within(panel).getAllByRole("listitem")).toHaveLength(
      model.attention.equipmentAttention.items.length,
    );
    expect(model.attention.equipmentAttention.items).toHaveLength(3);
  });

  it("22/23/24. exception feed shows 8 of 13 with every variant, stored critical only", () => {
    const model = buildDemoOperationsDashboardModel();
    renderPage();
    const panel = section("Requires attention");
    expect(within(panel).getByText("8 of 13 items")).toBeInTheDocument();
    expect(within(panel).getAllByRole("listitem")).toHaveLength(8);
    // Every variant is representable; the demo shows all four kinds.
    const kinds = new Set(
      model.attention.criticalExceptions.items.map((i) => i.kind),
    );
    for (const k of [
      "critical-result",
      "work-item-exception",
      "rejected-specimen",
      "qc-run",
    ])
      expect(kinds.has(k as never)).toBe(true);
    // Critical labels come from stored interpretation metadata.
    expect(within(panel).getAllByText(/Critical/).length).toBeGreaterThan(0);
  });

  it("25. no acknowledge/resolve/verify controls render", () => {
    renderPage();
    for (const name of [
      /acknowledge/i,
      /resolve/i,
      /verify/i,
      /release/i,
      /dismiss/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });

  it("26. empty model shows restrained empty states, not errors", () => {
    renderPage({ buildModel: emptyModel });
    expect(
      screen.getByText("No specimens received today."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No completed work in this range."),
    ).toBeInTheDocument();
    expect(screen.getByText("No active work items.")).toBeInTheDocument();
    // Charts still list all six departments in their summary.
    expect(
      screen.getByRole("table", { name: /by department/ }),
    ).toBeInTheDocument();
  });

  it("27. a model-construction failure renders a safe error state (no stack)", () => {
    renderPage({
      buildModel: () => {
        throw new Error("boom: internal detail that must not surface");
      },
    });
    expect(
      screen.getByText("Dashboard data is unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("dashboard component boundaries (source scan)", () => {
  const COMPONENTS_DIR = dirname(fileURLToPath(import.meta.url));
  const childFiles = readdirSync(COMPONENTS_DIR).filter(
    (f) =>
      /\.tsx?$/.test(f) &&
      !f.endsWith(".test.tsx") &&
      f !== "OperationsDashboardPage.tsx" && // the only data boundary
      f !== "DashboardDataContext.tsx",
  );

  it("28/29/30. child components import no repositories, fixtures, dataset, adapter, or aggregations", () => {
    const offenders: string[] = [];
    for (const file of childFiles) {
      const src = readFileSync(join(COMPONENTS_DIR, file), "utf8");
      const specs = [...src.matchAll(/from ["']([^"']+)["']/g)].map(
        (m) => m[1]!,
      );
      for (const spec of specs) {
        // The generic UI component barrel `components/data` is allowed; the
        // repository/dataset **data layer** (`src/data`) is not.
        const isComponentData = spec.includes("components/data");
        if (
          !isComponentData &&
          /(\/data\/(index|dataset)|\/repositories\/|demoAdapter|\/fixtures\/)/.test(
            spec,
          )
        )
          offenders.push(`${file}: reaches demo data (${spec})`);
        if (/\/(aggregations|buildDashboardModel)(\.js)?$/.test(spec))
          offenders.push(`${file}: recomputes model (${spec})`);
        if (spec === "zod") offenders.push(`${file}: zod`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("only the page reaches the demo adapter", () => {
    const page = readFileSync(
      join(COMPONENTS_DIR, "OperationsDashboardPage.tsx"),
      "utf8",
    );
    expect(page).toMatch(/demoAdapter/);
  });
});
