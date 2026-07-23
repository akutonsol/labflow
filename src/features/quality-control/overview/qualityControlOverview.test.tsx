/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { QualityControlOverviewPage } from "./components/QualityControlOverviewPage.js";
import { QualityControlOverviewModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}
function renderQc(entry = "/quality-control") {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <QualityControlOverviewPage />
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";

describe("QC overview — route & shell", () => {
  it("renders at /quality-control via AppRoutes with exactly one h1", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/quality-control"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Quality control" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("shows the scope notice and the summary", () => {
    renderQc();
    expect(
      screen.getByText(
        /does not evaluate control rules, authorize patient testing/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("8 QC runs")).toBeInTheDocument();
  });

  it("shows a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={["/quality-control"]}>
        <QualityControlOverviewPage
          buildModel={() => {
            throw new QualityControlOverviewModelError("boom internal");
          }}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Quality-control data is unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("QC overview — chart, attention, recent runs, lots", () => {
  it("renders the status chart with an accessible table fallback + honest note", () => {
    renderQc();
    // AccessibleChartSummary is a table with the status distribution.
    const chartTable = screen.getByRole("table", {
      name: /Quality-control runs by stored status/i,
    });
    expect(within(chartTable).getByText("Passed")).toBeInTheDocument();
    expect(
      screen.getByText(/does not calculate control limits, evaluate QC rules/i),
    ).toBeInTheDocument();
  });

  it("lists attention runs (stored warning/failed/under-review) — no actions", () => {
    renderQc();
    const panel = screen.getByRole("region", {
      name: "QC runs needing attention",
    });
    // 3 attention runs in the dataset (warning + failed + under-review).
    expect(within(panel).getAllByRole("listitem").length).toBe(3);
    for (const name of [
      /resolve/i,
      /approve/i,
      /reject/i,
      /rerun/i,
      /acknowledge/i,
      /disable/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });

  it("shows the recent-runs table with stored measurement/status; run id links to detail", () => {
    renderQc();
    const table = screen.getByRole("table", { name: /Recent QC runs/i });
    // A stored measurement is shown (QC-DEMO-001 observed 92).
    expect(within(table).getByText("92", { exact: false })).toBeInTheDocument();
    // The run id is a descriptive link to its detail route; rows are not clickable.
    const detailLinks = within(table)
      .getAllByRole("link")
      .filter((a) =>
        a.getAttribute("href")?.startsWith("/quality-control/runs/"),
      );
    expect(detailLinks.length).toBeGreaterThan(0);
    for (const tr of within(table).getAllByRole("row"))
      expect(tr.closest("a")).toBeNull();
  });

  it("shows control-lot context with stored status + expiry (no days-remaining)", () => {
    renderQc();
    const lots = screen.getByRole("region", {
      name: "Control lots represented",
    });
    expect(within(lots).getAllByRole("listitem").length).toBe(3);
    const body = lots.textContent ?? "";
    expect(body).not.toMatch(/days remaining|expires in|expired/i);
  });
});

describe("QC overview — filters & URL", () => {
  it("restores filters from the URL and falls back on invalid values", () => {
    const { unmount } = renderQc("/quality-control?status=failed");
    expect(screen.getByLabelText("QC status")).toHaveValue("failed");
    unmount();
    renderQc("/quality-control?status=NONSENSE");
    expect(screen.getByLabelText("QC status")).toHaveValue("all");
  });

  it("select pushes to the URL; Clear preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderQc("/quality-control?keep=1");
    await user.selectOptions(screen.getByLabelText("QC status"), "passed");
    expect(loc()).toContain("status=passed");
    expect(loc()).toContain("keep=1");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("status=");
    expect(loc()).toContain("keep=1");
  });

  it("filtered-empty state is distinct and clearable", async () => {
    const user = userEvent.setup();
    // failed status + a lot that has no failed run → 0
    renderQc("/quality-control?status=failed&lot=CTL-DEMO-003");
    expect(
      await screen.findByText("No quality-control runs match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No quality-control runs match these filters"),
    ).not.toBeInTheDocument();
  });

  it("source-empty state renders when there are no runs", () => {
    render(
      <MemoryRouter initialEntries={["/quality-control"]}>
        <QualityControlOverviewPage
          buildModel={() => ({
            runs: [],
            lots: [],
            departments: [],
            tests: [],
            equipment: [],
            controlLots: [],
            meta: {
              organizationName: "O",
              facilityName: "F",
              dataContextLabel: "Fictional demonstration data",
              timezone: "America/Chicago",
            },
          })}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByText("No quality-control runs available"),
    ).toBeInTheDocument();
  });
});

describe("QC overview — safety & no side effects", () => {
  it("exposes no QC/equipment actions, no patient/result fields; no network/storage", () => {
    const before = JSON.stringify(DEMO_DATASET);
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(globalThis.localStorage, "setItem");
    renderQc();
    for (const name of [
      /approve/i,
      /reject/i,
      /rerun/i,
      /acknowledge/i,
      /disable equipment/i,
      /hold patient/i,
      /authorize/i,
      /calibrat/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    const body = document.body.textContent ?? "";
    // No patient/result data (the notice legitimately says "authorize patient testing").
    expect(body).not.toMatch(
      /PT-DEMO-|RES-DEMO-|SPC-DEMO-|ACC-DEMO-|ORD-DEMO-|dateOfBirth|\bMRN\b|Westgard/i,
    );
    expect(body).not.toMatch(/pass rate|compliance score|quality score/i);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(JSON.stringify(DEMO_DATASET)).toBe(before);
    setItem.mockRestore();
  });
});
