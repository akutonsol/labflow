/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { EquipmentDetailsPage } from "./components/EquipmentDetailsPage.js";
import { EquipmentPage } from "../list/components/EquipmentPage.js";
import { EquipmentDetailModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}
function renderAppAt(path: string) {
  return render(
    <ThemeModeProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeModeProvider>,
  );
}
function renderDetail(id = "EQP-DEMO-HEM1", search = "") {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[`/equipment/${id}${search}`]}>
        <Routes>
          <Route
            path="/equipment/:equipmentId"
            element={<EquipmentDetailsPage />}
          />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const h1 = () => screen.getByRole("heading", { level: 1 });

describe("equipment detail — route & collision safety", () => {
  it("renders a valid detail at the dynamic route with exactly one h1", async () => {
    renderAppAt("/equipment/EQP-DEMO-HEM1");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Hematology Analyzer A",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("the static registry stays distinct from the detail route", async () => {
    renderAppAt("/equipment");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Equipment" }),
    ).toBeInTheDocument();
  });

  it("an unknown id shows a feature-level not-found (no fabricated item)", async () => {
    renderAppAt("/equipment/EQP-DEMO-ZZ9");
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Equipment not found",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to Equipment/i }),
    ).toBeInTheDocument();
  });

  it("shows a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={["/equipment/EQP-DEMO-HEM1"]}>
        <EquipmentDetailsPage
          buildLookup={() => {
            throw new EquipmentDetailModelError("boom internal");
          }}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Equipment details are unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("equipment detail — header, notice, navigation", () => {
  it("shows eyebrow, status, notice, and Back link", () => {
    renderDetail("EQP-DEMO-HIS1"); // offline
    expect(screen.getByText("Laboratory equipment")).toBeInTheDocument();
    expect(h1()).toHaveTextContent("Tissue Processor");
    expect(
      screen.getByText(
        /does not connect to instruments, monitor live telemetry, calculate readiness/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to Equipment/i }),
    ).toHaveAttribute("href", "/equipment");
  });

  it("does not surface a lastCommunicationAt live indicator", () => {
    renderDetail("EQP-DEMO-HEM1");
    const body = document.body.textContent ?? "";
    // (The disclaimer legitimately negates "live telemetry".)
    expect(body).not.toMatch(
      /last communication|last seen|reporting to the network|connected now/i,
    );
  });
});

describe("equipment detail — tabs & URL", () => {
  it("defaults to Overview and switches to Maintenance via the tab", async () => {
    const user = userEvent.setup();
    renderDetail("EQP-DEMO-HEM1");
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
    expect(screen.getByText("Equipment identity")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Maintenance/ }));
    expect(loc()).toContain("tab=maintenance");
    expect(screen.getByText("Maintenance records")).toBeInTheDocument();
  });

  it("restores the maintenance tab from the URL; invalid tab → Overview", () => {
    const { unmount } = renderDetail("EQP-DEMO-HEM1", "?tab=maintenance");
    expect(screen.getByText("Maintenance records")).toBeInTheDocument();
    unmount();
    renderDetail("EQP-DEMO-HEM1", "?tab=NONSENSE");
    expect(screen.getByText("Equipment identity")).toBeInTheDocument();
  });

  it("preserves unrelated query params when switching tabs", async () => {
    const user = userEvent.setup();
    renderDetail("EQP-DEMO-HEM1", "?keep=1");
    await user.click(screen.getByRole("tab", { name: /Maintenance/ }));
    expect(loc()).toContain("tab=maintenance");
    expect(loc()).toContain("keep=1");
  });
});

describe("equipment detail — overview sections", () => {
  it("shows identity, placement, and stored maintenance/QC/work context", () => {
    renderDetail("EQP-DEMO-CHE1"); // online, 3 QC runs, work items
    expect(screen.getByText("Equipment identity")).toBeInTheDocument();
    expect(screen.getByText("Placement")).toBeInTheDocument();
    expect(screen.getByText("Maintenance context")).toBeInTheDocument();
    expect(screen.getByText("QC context")).toBeInTheDocument();
    expect(screen.getByText("Work context")).toBeInTheDocument();
    expect(screen.getByText("VCX9-02201")).toBeInTheDocument(); // serial
    // No derived readiness/uptime phrasing.
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(
      /uptime|utilization|readiness score|availability %|% online/i,
    );
  });

  it("shows honest empty QC/work context for sparse equipment", () => {
    renderDetail("EQP-DEMO-HIS1"); // offline, 0 QC runs
    expect(
      screen.getByText(/not represented in any stored QC run/i),
    ).toBeInTheDocument();
  });
});

describe("equipment detail — maintenance tab", () => {
  it("lists stored records with a verbatim stored 'overdue' status + activity caveat", async () => {
    const user = userEvent.setup();
    renderDetail("EQP-DEMO-HIS1", "?tab=maintenance");
    // HIS1's stored maintenance status is 'overdue' (shown verbatim, labelled).
    expect(screen.getByText("Overdue")).toBeInTheDocument();
    expect(screen.getAllByText(/Stored status/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/It is not an audit log or live service record/i),
    ).toBeInTheDocument();
    // Never a computed overdue/due phrasing.
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(/days until|due in|overdue by|days remaining/i);
    void user;
  });

  it("shows the performer only when a stored reference exists", () => {
    renderDetail("EQP-DEMO-HEM1", "?tab=maintenance");
    // Appears in the record list and the derived activity timeline.
    expect(
      screen.getAllByText(/Performed by Helen Zhao/i).length,
    ).toBeGreaterThan(0);
  });

  it("shows an honest empty state when no maintenance records exist", () => {
    render(
      <MemoryRouter initialEntries={["/equipment/EQP-X?tab=maintenance"]}>
        <Routes>
          <Route
            path="/equipment/:equipmentId"
            element={
              <EquipmentDetailsPage
                buildLookup={() => ({
                  kind: "found",
                  model: {
                    identity: {
                      equipmentId: "EQP-X",
                      name: "Analyzer X",
                      manufacturer: "M",
                      model: "MX",
                      serialNumber: "SN-X",
                      status: "online",
                      statusLabel: "Online",
                      statusTone: "success",
                      isAttention: false,
                    },
                    placement: {
                      organizationName: "O",
                      facilityName: "F",
                      facilityCode: "FC",
                      departmentName: "D",
                      departmentCode: "DC",
                    },
                    dates: {
                      lastMaintenanceAt: null,
                      nextMaintenanceAt: null,
                    },
                    maintenanceSummary: {
                      recordCount: 0,
                      latestType: null,
                      latestTypeLabel: null,
                      latestStatus: null,
                      latestStatusLabel: null,
                      latestStatusTone: null,
                      latestDate: null,
                    },
                    maintenanceRecords: [],
                    maintenanceActivity: [],
                    qc: {
                      runCount: 0,
                      distribution: [],
                      attentionCount: 0,
                      latestRunAt: null,
                    },
                    work: {
                      workItemCount: 0,
                      distribution: [],
                      activeCount: 0,
                    },
                    meta: {
                      organizationName: "O",
                      facilityName: "F",
                      dataContextLabel: "Fictional demonstration data",
                      timezone: "America/Chicago",
                    },
                  },
                })}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("No maintenance records")).toBeInTheDocument();
  });
});

describe("equipment detail — entry points", () => {
  it("the registry links each equipment name to its detail route", () => {
    render(
      <BreadcrumbProvider>
        <MemoryRouter initialEntries={["/equipment"]}>
          <EquipmentPage />
        </MemoryRouter>
      </BreadcrumbProvider>,
    );
    const link = screen.getByRole("link", {
      name: /View Chemistry Analyzer A detail/i,
    });
    expect(link).toHaveAttribute("href", "/equipment/EQP-DEMO-CHE1");
  });
});

describe("equipment detail — safety & no side effects", () => {
  it("exposes no equipment/maintenance actions, no patient/result data; no network/storage", () => {
    const before = JSON.stringify(DEMO_DATASET);
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(globalThis.localStorage, "setItem");
    renderDetail("EQP-DEMO-HEM1", "?tab=maintenance");
    for (const name of [
      /connect/i,
      /restart/i,
      /calibrat/i,
      /schedule maintenance/i,
      /start/i,
      /^complete$/i,
      /cancel/i,
      /reschedule/i,
      /assign technician/i,
      /lockout/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(
      /PT-DEMO-|RES-DEMO-|SPC-DEMO-|ACC-DEMO-|ORD-DEMO-|dateOfBirth|\bMRN\b/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(JSON.stringify(DEMO_DATASET)).toBe(before);
    setItem.mockRestore();
  });
});
