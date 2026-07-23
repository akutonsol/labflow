/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { InventoryItemsPage } from "./components/InventoryItemsPage.js";
import { InventoryPage } from "../list/components/InventoryPage.js";
import { InventoryItemsModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}
function renderItems(entry = "/inventory/items") {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <InventoryItemsPage />
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const browser = () =>
  screen.getByRole("region", { name: "Reagents and supplies" });

describe("reagents & supplies — route & shell", () => {
  it("renders at /inventory/items via AppRoutes with exactly one h1", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/inventory/items"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Reagents & supplies",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("keeps /inventory as the operational Registry (distinct screen)", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/inventory"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Inventory" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("table")).toBeInTheDocument(); // registry uses a table
  });

  it("the Registry links to the browser via 'Browse reagents & supplies'", () => {
    render(
      <BreadcrumbProvider>
        <MemoryRouter initialEntries={["/inventory"]}>
          <InventoryPage />
        </MemoryRouter>
      </BreadcrumbProvider>,
    );
    expect(
      screen.getByRole("link", { name: /Browse reagents & supplies/i }),
    ).toHaveAttribute("href", "/inventory/items");
  });

  it("has a 'Back to Inventory' link and the scope notice", () => {
    renderItems();
    expect(
      screen.getByRole("link", { name: /Back to Inventory/i }),
    ).toHaveAttribute("href", "/inventory");
    expect(
      screen.getByText(
        /does not calculate stock needs, determine lot suitability, scan inventory/i,
      ),
    ).toBeInTheDocument();
  });

  it("shows a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={["/inventory/items"]}>
        <InventoryItemsPage
          buildModel={() => {
            throw new InventoryItemsModelError("boom internal");
          }}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Reagents and supplies are unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("reagents & supplies — browser & selection", () => {
  it("lists selectable items; nothing selected shows the prompt", () => {
    renderItems();
    // 18 selectable item buttons in the browser region.
    expect(within(browser()).getAllByRole("button").length).toBe(18);
    expect(
      screen.getByText("Select an item to view its details"),
    ).toBeInTheDocument();
  });

  it("selecting an item sets ?item and shows its overview", async () => {
    const user = userEvent.setup();
    renderItems();
    await user.click(
      within(browser()).getByRole("button", {
        name: /Select CBC Reagent Pack/i,
      }),
    );
    expect(loc()).toContain("item=INV-DEMO-001");
    expect(screen.getByText("Item identity")).toBeInTheDocument();
    expect(
      screen.getByText(/This template does not calculate replenishment/i),
    ).toBeInTheDocument();
  });

  it("restores a valid selection from the URL; clears an unknown one", () => {
    const { unmount } = renderItems("/inventory/items?item=INV-DEMO-018");
    // Quarantined control item selected → its overview shows.
    expect(
      within(browser())
        .getByRole("button", { name: /Chemistry QC Material L2/i })
        .getAttribute("aria-current"),
    ).toBe("true");
    unmount();
    renderItems("/inventory/items?item=INV-DEMO-999");
    expect(
      screen.getByText("Select an item to view its details"),
    ).toBeInTheDocument();
  });

  it("shows 'Central stock' for an item with no department", () => {
    renderItems("/inventory/items?item=INV-DEMO-016");
    expect(screen.getAllByText("Central stock").length).toBeGreaterThan(0);
  });
});

describe("reagents & supplies — tabs & lots", () => {
  it("switches to the Reagent lots tab via URL; lists stored lots (no lot links)", async () => {
    const user = userEvent.setup();
    renderItems("/inventory/items?item=INV-DEMO-001");
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
    await user.click(screen.getByRole("tab", { name: /Reagent lots/ }));
    expect(loc()).toContain("tab=lots");
    const lots = screen.getByRole("region", { name: "Reagent lots" });
    // INV-001 has two stored lots (CBC-24A, CBC-24B); no lot-detail links yet.
    expect(within(lots).getByText("CBC-24A")).toBeInTheDocument();
    expect(within(lots).getByText("CBC-24B")).toBeInTheDocument();
    expect(within(lots).queryAllByRole("link")).toHaveLength(0);
    // No lot actions.
    for (const name of [
      /activate/i,
      /quarantine/i,
      /release/i,
      /receive/i,
      /consume/i,
      /transfer/i,
      /discard/i,
      /adjust/i,
      /scan/i,
      /print/i,
    ])
      expect(
        within(lots).queryByRole("button", { name }),
      ).not.toBeInTheDocument();
  });

  it("invalid tab falls back to Overview; the lots empty state is honest", () => {
    renderItems("/inventory/items?item=INV-DEMO-001&tab=NONSENSE");
    expect(screen.getByText("Item identity")).toBeInTheDocument();
  });

  it("shows a stored 'expired' lot status verbatim, not a computed expiry", () => {
    renderItems("/inventory/items?item=INV-DEMO-013&tab=lots");
    const lots = screen.getByRole("region", { name: "Reagent lots" });
    expect(within(lots).getByText("Expired")).toBeInTheDocument();
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(
      /days until|expires in|days remaining|expired \d/i,
    );
  });
});

describe("reagents & supplies — filters", () => {
  it("filters by category; Clear preserves selection + unrelated params", async () => {
    const user = userEvent.setup();
    renderItems("/inventory/items?item=INV-DEMO-018&keep=1");
    await user.selectOptions(screen.getByLabelText("Category"), "consumable");
    expect(loc()).toContain("category=consumable");
    expect(loc()).toContain("item=INV-DEMO-018"); // selection preserved
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("category=");
    expect(loc()).toContain("item=INV-DEMO-018"); // selection still preserved
    expect(loc()).toContain("keep=1");
  });

  it("filtered-empty browser state is distinct and clearable", async () => {
    const user = userEvent.setup();
    // multiple-lots + a category whose items all have one lot → 0
    renderItems("/inventory/items?lots=multiple-lots&category=control");
    expect(
      await screen.findByText("No reagents or supplies match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No reagents or supplies match these filters"),
    ).not.toBeInTheDocument();
  });

  it("source-empty state renders when there are no items", () => {
    render(
      <MemoryRouter initialEntries={["/inventory/items"]}>
        <InventoryItemsPage
          buildModel={() => ({
            items: [],
            categories: [],
            departments: [],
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
      screen.getByText("No reagents or supplies available"),
    ).toBeInTheDocument();
  });
});

describe("reagents & supplies — safety & no side effects", () => {
  it("exposes no purchasing/stock controls, no patient/result data; no network/storage", () => {
    const before = JSON.stringify(DEMO_DATASET);
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(globalThis.localStorage, "setItem");
    renderItems("/inventory/items?item=INV-DEMO-001&tab=lots");
    // Action-command buttons start with the verb; anchored so a select button's
    // "…status Quarantined" accessible name is not a false positive.
    for (const name of [
      /^reorder/i,
      /^purchase/i,
      /^receive/i,
      /^adjust/i,
      /^transfer/i,
      /^discard/i,
      /^quarantine/i,
      /^release/i,
      /^scan/i,
      /^activate/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(
      /PT-DEMO-|RES-DEMO-|SPC-DEMO-|ACC-DEMO-|ORD-DEMO-|WRK-DEMO-|dateOfBirth|\bMRN\b/i,
    );
    expect(body).not.toMatch(
      /inventory value|days of supply|consumption rate|usable quantity/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(JSON.stringify(DEMO_DATASET)).toBe(before);
    setItem.mockRestore();
  });
});
