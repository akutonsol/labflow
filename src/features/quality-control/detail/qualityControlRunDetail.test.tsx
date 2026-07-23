/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { QualityControlRunDetailsPage } from "./components/QualityControlRunDetailsPage.js";
import { QualityControlRunsPage } from "../runs/components/QualityControlRunsPage.js";
import { QualityControlOverviewPage } from "../overview/components/QualityControlOverviewPage.js";
import { QualityControlRunDetailModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

function renderAppAt(path: string) {
  return render(
    <ThemeModeProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeModeProvider>,
  );
}
function renderDetail(runId = "QC-DEMO-003") {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[`/quality-control/runs/${runId}`]}>
        <Routes>
          <Route
            path="/quality-control/runs/:qcRunId"
            element={<QualityControlRunDetailsPage />}
          />
        </Routes>
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const h1 = () => screen.getByRole("heading", { level: 1 });

describe("QC run detail — route & collision safety", () => {
  it("renders a valid detail at the dynamic route with exactly one h1", async () => {
    renderAppAt("/quality-control/runs/QC-DEMO-003");
    expect(
      await screen.findByRole("heading", { level: 1, name: "QC-DEMO-003" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("the static registry and overview remain distinct from the detail route", async () => {
    renderAppAt("/quality-control/runs");
    expect(
      await screen.findByRole("heading", { level: 1, name: "QC runs" }),
    ).toBeInTheDocument();
  });

  it("an unknown run shows a feature-level not-found (no fabricated run)", async () => {
    renderAppAt("/quality-control/runs/QC-DEMO-999");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "QC run not found",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to QC runs/i }),
    ).toBeInTheDocument();
  });

  it("shows a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={["/quality-control/runs/QC-DEMO-003"]}>
        <QualityControlRunDetailsPage
          buildLookup={() => {
            throw new QualityControlRunDetailModelError("boom internal");
          }}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByText("QC run details are unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("QC run detail — header, notice, navigation", () => {
  it("shows eyebrow, status, notice, and both navigation links", () => {
    renderDetail("QC-DEMO-003");
    expect(screen.getByText("Quality control run")).toBeInTheDocument();
    expect(h1()).toHaveTextContent("QC-DEMO-003");
    expect(
      screen.getByText(
        /does not evaluate control rules, determine testing readiness, or control equipment/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to QC runs/i }),
    ).toHaveAttribute("href", "/quality-control/runs");
    expect(
      screen.getByRole("link", { name: /Quality Control overview/i }),
    ).toHaveAttribute("href", "/quality-control");
  });
});

describe("QC run detail — sections", () => {
  it("measurement section shows stored value/target/status + independence note", () => {
    renderDetail("QC-DEMO-001"); // passed, observed 92, target 70–99 mg/dL
    expect(screen.getByText("92", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("70–99 mg/dL")).toBeInTheDocument();
    expect(
      screen.getByText(/This template does not calculate the status/i),
    ).toBeInTheDocument();
  });

  it("shows 'Not recorded' for a run with no observed value", () => {
    renderDetail("QC-DEMO-006"); // scheduled, no observation
    expect(screen.getByText("Not recorded")).toBeInTheDocument();
  });

  it("shows optional-test empty treatment when the test is absent", () => {
    renderDetail("QC-DEMO-001");
    // Inject a run with no test via the lookup prop.
    render(
      <BreadcrumbProvider>
        <MemoryRouter initialEntries={["/quality-control/runs/QC-X"]}>
          <QualityControlRunDetailsPage
            buildLookup={() => ({
              kind: "found",
              model: {
                identity: {
                  runId: "QC-X",
                  status: "passed",
                  statusLabel: "Passed",
                  statusTone: "success",
                  isAttention: false,
                  testCode: null,
                  testName: null,
                  equipmentName: "Analyzer",
                  lotNumber: "LOT-1",
                },
                measurement: {
                  observedValue: null,
                  unit: null,
                  targetDisplay: "n/a",
                  status: "passed",
                  statusLabel: "Passed",
                  statusTone: "success",
                  warningText: null,
                },
                test: {
                  testDefinitionId: null,
                  testCode: null,
                  testName: null,
                  unit: null,
                },
                lot: {
                  lotId: "LOT-1",
                  lotNumber: "LOT-1",
                  lotName: "Lot",
                  manufacturer: "M",
                  status: "in-stock",
                  statusLabel: "In stock",
                  statusTone: "success",
                  expiresAt: "2026-11-17T00:00:00-06:00",
                },
                equipment: {
                  equipmentId: "EQ-1",
                  name: "Analyzer",
                  model: null,
                  manufacturer: null,
                  serialNumber: null,
                  status: "online",
                  statusLabel: "Online",
                  statusTone: "success",
                },
                routing: {
                  departmentName: "Chem",
                  departmentCode: "CHE",
                  facilityName: "F",
                  organizationName: "O",
                },
                review: null,
                activity: [],
                meta: {
                  organizationName: "O",
                  facilityName: "F",
                  dataContextLabel: "Fictional demonstration data",
                  timezone: "America/Chicago",
                },
              },
            })}
          />
        </MemoryRouter>
      </BreadcrumbProvider>,
    );
    expect(screen.getAllByText("Test not specified").length).toBeGreaterThan(0);
  });

  it("shows control-lot + equipment + routing context", () => {
    renderDetail("QC-DEMO-003");
    expect(screen.getByText("Test and control lot")).toBeInTheDocument();
    expect(screen.getByText("Equipment and routing")).toBeInTheDocument();
    // Stored lot expiry appears; no days-remaining derivation.
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(/days remaining|expires in|expired/i);
  });

  it("shows stored review context wording when reviewed; not-represented otherwise", () => {
    renderDetail("QC-DEMO-003"); // reviewed
    expect(screen.getByText("Helen Zhao")).toBeInTheDocument();
    // Exact match hits the review-section caveat, not the activity description.
    expect(
      screen.getByText("Stored fictional review context."),
    ).toBeInTheDocument();
    // Forbidden approver/authorizer wording is absent.
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(
      /approved by|authorized by|signed by|resolved by|unreviewed/i,
    );
  });

  it("shows the not-represented review wording for an unreviewed run", () => {
    renderDetail("QC-DEMO-001"); // no review
    expect(
      screen.getByText(
        "Review context is not represented for this fictional QC run.",
      ),
    ).toBeInTheDocument();
  });

  it("renders activity as an ordered list with the not-an-audit-log caveat", () => {
    renderDetail("QC-DEMO-003"); // 4 events
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem").length).toBe(4);
    expect(screen.getByText(/It is not an audit log/i)).toBeInTheDocument();
  });
});

describe("QC run detail — entry points from overview & registry", () => {
  it("the registry links each run id to its detail route", () => {
    render(
      <BreadcrumbProvider>
        <MemoryRouter initialEntries={["/quality-control/runs"]}>
          <QualityControlRunsPage />
        </MemoryRouter>
      </BreadcrumbProvider>,
    );
    const link = screen.getByRole("link", {
      name: /View QC run QC-DEMO-001 detail/i,
    });
    expect(link).toHaveAttribute("href", "/quality-control/runs/QC-DEMO-001");
  });

  it("the overview attention + recent panels link run ids to detail", () => {
    render(
      <BreadcrumbProvider>
        <MemoryRouter initialEntries={["/quality-control"]}>
          <QualityControlOverviewPage />
        </MemoryRouter>
      </BreadcrumbProvider>,
    );
    const links = screen
      .getAllByRole("link")
      .filter((a) =>
        a.getAttribute("href")?.startsWith("/quality-control/runs/"),
      );
    expect(links.length).toBeGreaterThan(0);
  });
});

describe("QC run detail — safety & no side effects", () => {
  it("exposes no QC/equipment actions, no patient/result fields; no network/storage", () => {
    const before = JSON.stringify(DEMO_DATASET);
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(globalThis.localStorage, "setItem");
    renderDetail("QC-DEMO-003");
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
    expect(body).not.toMatch(
      /PT-DEMO-|RES-DEMO-|SPC-DEMO-|ACC-DEMO-|ORD-DEMO-|WI-DEMO-|dateOfBirth|\bMRN\b|Westgard/i,
    );
    expect(body).not.toMatch(
      /pass rate|compliance score|quality score|chain of custody/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(JSON.stringify(DEMO_DATASET)).toBe(before);
    setItem.mockRestore();
  });
});
