/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { EquipmentPage } from "./components/EquipmentPage.js";
import { EquipmentListModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}
function renderEquip(entry = "/equipment") {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <EquipmentPage />
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const table = () => screen.getByRole("table");
const bodyEquipIds = () =>
  within(table())
    .getAllByText(/EQP-DEMO-[A-Z0-9]+/)
    .map((el) => el.textContent!);

describe("equipment registry — route & shell", () => {
  it("renders at /equipment via AppRoutes with exactly one h1", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/equipment"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Equipment" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("shows the scope notice and the summary", () => {
    renderEquip();
    expect(
      screen.getByText(
        /does not connect to, monitor, control, calibrate, or determine the readiness/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("8 equipment records")).toBeInTheDocument();
  });

  it("shows a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={["/equipment"]}>
        <EquipmentPage
          buildModel={() => {
            throw new EquipmentListModelError("boom internal");
          }}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Equipment data is unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("equipment registry — table", () => {
  it("renders all 8 equipment; the name links to detail; rows are not clickable", () => {
    renderEquip();
    expect(
      screen.getByRole("table", { name: /Equipment registry/i }),
    ).toBeInTheDocument();
    expect(bodyEquipIds().length).toBe(8);
    // The equipment name is a descriptive Link to its detail route (one per row).
    const detailLinks = within(table())
      .getAllByRole("link")
      .filter((a) => a.getAttribute("href")?.startsWith("/equipment/"));
    expect(detailLinks.length).toBe(8);
    expect(detailLinks[0]).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/equipment\/EQP-DEMO-/),
    );
    // Rows themselves are not wrapped in a link (only the name cell links).
    for (const tr of within(table()).getAllByRole("row"))
      expect(tr.closest("a")).toBeNull();
  });

  it("shows stored maintenance context including a verbatim stored 'overdue' status", () => {
    renderEquip();
    // HIS1's stored maintenance record status is 'overdue' (shown verbatim).
    expect(within(table()).getByText("Overdue")).toBeInTheDocument();
    // Never a computed due/overdue phrasing.
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(/days until|due in|overdue by|days remaining/i);
  });

  it("sorts Work context numerically, not lexically (counts up to 25)", async () => {
    const user = userEvent.setup();
    renderEquip();
    // Number columns sort descending-first in the shared table.
    await user.click(
      within(table()).getByRole("button", { name: /Work context/ }),
    );
    const counts = bodyEquipIds().map(
      (id) => DEMO_DATASET.workItems.filter((w) => w.equipmentId === id).length,
    );
    const numericDesc = [...counts].sort((a, b) => b - a);
    expect(counts).toEqual(numericDesc); // e.g. 25 before 5 (lexical would put "25" before "5")
    // Guard: the order is genuinely numeric, not string-lexical.
    const lexicalDesc = [...counts]
      .map(String)
      .sort((a, b) => (a < b ? 1 : -1))
      .map(Number);
    expect(counts).not.toEqual(lexicalDesc);
  });

  it("Equipment and Status are pinned (not hideable); Facility is hideable", async () => {
    const user = userEvent.setup();
    renderEquip();
    await user.click(screen.getByRole("button", { name: /Columns/i }));
    for (const pinned of ["Equipment", "Status"])
      expect(
        screen.queryByRole("menuitemcheckbox", { name: pinned }),
      ).not.toBeInTheDocument();
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Facility" }),
    ).toBeInTheDocument();
  });

  it("does not manufacture a second page for 8 records", () => {
    renderEquip();
    const next = screen.queryByRole("button", { name: /Next page/i });
    if (next) expect(next).toBeDisabled();
    expect(bodyEquipIds().length).toBe(8);
  });
});

describe("equipment registry — filters & URL", () => {
  it("restores filters from the URL and falls back on invalid values", () => {
    const { unmount } = renderEquip("/equipment?status=offline");
    expect(screen.getByLabelText("Equipment status")).toHaveValue("offline");
    unmount();
    renderEquip("/equipment?status=NONSENSE");
    expect(screen.getByLabelText("Equipment status")).toHaveValue("all");
  });

  it("restores the QC-context filter and reflects the count", () => {
    renderEquip("/equipment?qc=not-represented");
    expect(screen.getByLabelText("QC context")).toHaveValue("not-represented");
    expect(bodyEquipIds().length).toBe(3);
  });

  it("select pushes to the URL; Clear preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderEquip("/equipment?keep=1");
    await user.selectOptions(
      screen.getByLabelText("Equipment status"),
      "online",
    );
    expect(loc()).toContain("status=online");
    expect(loc()).toContain("keep=1");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("status=");
    expect(loc()).toContain("keep=1");
  });

  it("filtered-empty state is distinct and clearable", async () => {
    const user = userEvent.setup();
    // online + no maintenance records → 0 (all equipment have records)
    renderEquip("/equipment?status=online&maintenance=no-records");
    expect(
      await screen.findByText("No equipment records match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No equipment records match these filters"),
    ).not.toBeInTheDocument();
  });

  it("source-empty state renders when there is no equipment", () => {
    render(
      <MemoryRouter initialEntries={["/equipment"]}>
        <EquipmentPage
          buildModel={() => ({
            rows: [],
            departments: [],
            facilities: [],
            manufacturers: [],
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
      screen.getByText("No equipment records available"),
    ).toBeInTheDocument();
  });
});

describe("equipment registry — safety & no side effects", () => {
  it("exposes no instrument controls, no patient/result data; no network/storage", () => {
    const before = JSON.stringify(DEMO_DATASET);
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(globalThis.localStorage, "setItem");
    renderEquip();
    for (const name of [
      /connect/i,
      /disconnect/i,
      /restart/i,
      /calibrat/i,
      /^service$/i,
      /disable/i,
      /schedule/i,
      /assign/i,
      /lockout/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(
      /PT-DEMO-|RES-DEMO-|SPC-DEMO-|ACC-DEMO-|ORD-DEMO-|dateOfBirth|\bMRN\b/i,
    );
    // (The disclaimer legitimately negates "readiness"; forbid computed metrics.)
    expect(body).not.toMatch(
      /uptime|utilization|readiness score|availability %|online rate|% online/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(JSON.stringify(DEMO_DATASET)).toBe(before);
    setItem.mockRestore();
  });
});
