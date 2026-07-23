/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { QualityControlRunsPage } from "./components/QualityControlRunsPage.js";
import { QualityControlOverviewPage } from "../overview/components/QualityControlOverviewPage.js";
import { QualityControlRunsModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}
function renderRuns(entry = "/quality-control/runs") {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <QualityControlRunsPage />
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const table = () => screen.getByRole("table");
const bodyRunIds = () =>
  within(table())
    .getAllByText(/QC-DEMO-\d+/)
    .map((el) => el.textContent!);

describe("QC runs registry — route & shell", () => {
  it("renders at /quality-control/runs via AppRoutes with exactly one h1", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/quality-control/runs"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "QC runs" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("the overview links to the registry via a 'View QC runs' action", () => {
    render(
      <BreadcrumbProvider>
        <MemoryRouter initialEntries={["/quality-control"]}>
          <QualityControlOverviewPage />
        </MemoryRouter>
      </BreadcrumbProvider>,
    );
    const link = screen.getByRole("link", { name: /View QC runs/i });
    expect(link).toHaveAttribute("href", "/quality-control/runs");
  });

  it("has a 'Back to Quality Control' link to the overview", () => {
    renderRuns();
    const link = screen.getByRole("link", { name: /Back to Quality Control/i });
    expect(link).toHaveAttribute("href", "/quality-control");
  });

  it("shows the scope notice and the summary", () => {
    renderRuns();
    expect(
      screen.getByText(
        /does not calculate control limits, evaluate QC rules, or authorize patient testing/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("8 QC runs")).toBeInTheDocument();
  });

  it("shows a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={["/quality-control/runs"]}>
        <QualityControlRunsPage
          buildModel={() => {
            throw new QualityControlRunsModelError("boom internal");
          }}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText("QC runs are unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("QC runs registry — table", () => {
  it("renders all 8 stored runs; the run id links to detail; rows are not clickable", () => {
    renderRuns();
    expect(
      screen.getByRole("table", { name: /Quality-control runs registry/i }),
    ).toBeInTheDocument();
    expect(bodyRunIds().length).toBe(8);
    // The QC run id is a descriptive Link to its detail route (one per row).
    const detailLinks = within(table())
      .getAllByRole("link")
      .filter((a) =>
        a.getAttribute("href")?.startsWith("/quality-control/runs/"),
      );
    expect(detailLinks.length).toBe(8);
    expect(detailLinks[0]).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/quality-control\/runs\/QC-DEMO-\d+$/),
    );
    // Rows themselves are not wrapped in a link (only the id cell links).
    for (const tr of within(table()).getAllByRole("row"))
      expect(tr.closest("a")).toBeNull();
  });

  it("shows a stored measurement + verbatim target; an optional-test row is safe", () => {
    renderRuns();
    // QC-DEMO-001 observed 92, target "70–99 mg/dL" (verbatim).
    expect(within(table()).getByText("70–99 mg/dL")).toBeInTheDocument();
    // Every run in the demo set references a test, so none reads "Test not
    // specified"; the model still handles absence (covered in the model test).
    expect(
      within(table()).queryByText("Test not specified"),
    ).not.toBeInTheDocument();
  });

  it("sorts observed values numerically (not lexically)", async () => {
    const user = userEvent.setup();
    renderRuns();
    await user.click(
      within(table()).getByRole("button", { name: /Observed value/ }),
    );
    const numbers = bodyRunIds()
      .map(
        (id) =>
          DEMO_DATASET.qualityControlRuns.find((r) => r.id === id)!
            .observedValue,
      )
      .filter((v): v is number => typeof v === "number");
    const asc = [...numbers].sort((a, b) => a - b);
    expect(numbers).toEqual(asc); // e.g. 1.42 before 5.3 before 14.2 before 92
  });

  it("QC run and Status are pinned (not hideable); Department is hideable", async () => {
    const user = userEvent.setup();
    renderRuns();
    await user.click(screen.getByRole("button", { name: /Columns/i }));
    for (const pinned of ["QC run", "Status"])
      expect(
        screen.queryByRole("menuitemcheckbox", { name: pinned }),
      ).not.toBeInTheDocument();
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Department" }),
    ).toBeInTheDocument();
  });

  it("does not manufacture a second page for 8 runs", () => {
    renderRuns();
    // One page: a 'Next page' control, if present, is disabled.
    const next = screen.queryByRole("button", { name: /Next page/i });
    if (next) expect(next).toBeDisabled();
    expect(bodyRunIds().length).toBe(8);
  });
});

describe("QC runs registry — filters & URL", () => {
  it("restores filters from the URL and falls back on invalid values", () => {
    const { unmount } = renderRuns("/quality-control/runs?status=failed");
    expect(screen.getByLabelText("QC status")).toHaveValue("failed");
    unmount();
    renderRuns("/quality-control/runs?status=NONSENSE");
    expect(screen.getByLabelText("QC status")).toHaveValue("all");
  });

  it("restores the attention filter from the URL", () => {
    renderRuns("/quality-control/runs?attention=needs-attention");
    expect(screen.getByLabelText("Attention")).toHaveValue("needs-attention");
    // 3 attention runs remain.
    expect(bodyRunIds().length).toBe(3);
  });

  it("select pushes to the URL; Clear preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderRuns("/quality-control/runs?keep=1");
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
    renderRuns("/quality-control/runs?status=failed&lot=CTL-DEMO-003");
    expect(
      await screen.findByText("No QC runs match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No QC runs match these filters"),
    ).not.toBeInTheDocument();
  });

  it("source-empty state renders when there are no runs", () => {
    render(
      <MemoryRouter initialEntries={["/quality-control/runs"]}>
        <QualityControlRunsPage
          buildModel={() => ({
            rows: [],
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
    expect(screen.getByText("No QC runs available")).toBeInTheDocument();
  });
});

describe("QC runs registry — safety & no side effects", () => {
  it("exposes no QC/equipment actions, no patient/result fields; no network/storage", () => {
    const before = JSON.stringify(DEMO_DATASET);
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(globalThis.localStorage, "setItem");
    renderRuns();
    for (const name of [
      /approve/i,
      /reject/i,
      /rerun/i,
      /acknowledge/i,
      /disable equipment/i,
      /authorize/i,
      /calibrat/i,
      /activate lot/i,
      /^edit$/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    const body = document.body.textContent ?? "";
    // No patient/order/specimen/result/work-item data, no derived scores.
    expect(body).not.toMatch(
      /PT-DEMO-|RES-DEMO-|SPC-DEMO-|ACC-DEMO-|ORD-DEMO-|WI-DEMO-|dateOfBirth|\bMRN\b|Westgard/i,
    );
    expect(body).not.toMatch(/pass rate|compliance score|quality score/i);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(JSON.stringify(DEMO_DATASET)).toBe(before);
    setItem.mockRestore();
  });
});
