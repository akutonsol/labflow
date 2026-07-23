/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { InventoryPage } from "./components/InventoryPage.js";
import { InventoryListModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}
function renderInv(entry = "/inventory") {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <InventoryPage />
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const table = () => screen.getByRole("table");
const bodyItemIds = () =>
  within(table())
    .getAllByText(/INV-DEMO-\d+/)
    .map((el) => el.textContent!);

describe("inventory registry — route & shell", () => {
  it("renders at /inventory via AppRoutes with exactly one h1", async () => {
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
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("shows the scope notice and the summary", () => {
    renderInv();
    expect(
      screen.getByText(
        /does not calculate replenishment, determine lot suitability, monitor stock in real time/i,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("18 inventory items")).toBeInTheDocument();
  });

  it("shows a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={["/inventory"]}>
        <InventoryPage
          buildModel={() => {
            throw new InventoryListModelError("boom internal");
          }}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Inventory data is unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("inventory registry — table", () => {
  it("renders all 18 items with an accessible caption; no detail links yet", () => {
    renderInv();
    expect(
      screen.getByRole("table", { name: /Inventory registry/i }),
    ).toBeInTheDocument();
    // Page size 10, so 10 rows visible on page one.
    expect(bodyItemIds().length).toBe(10);
    // Inventory Item Detail route is not built yet — the table exposes no links.
    expect(within(table()).queryAllByRole("link")).toHaveLength(0);
  });

  it("shows a stored 'expired' status verbatim, never a computed expiry label", () => {
    renderInv("/inventory?status=expired");
    // "Expired" appears on the item status badge and its expired lot badge.
    expect(within(table()).getAllByText("Expired").length).toBeGreaterThan(0);
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(
      /days until|expires in|days remaining|days of supply/i,
    );
  });

  it("shows quantity and reorder level independently (no computed reorder flag)", () => {
    renderInv("/inventory?status=low-stock"); // INV-005 qty 3, reorder 5
    expect(within(table()).getByText(/Reorder level 5/)).toBeInTheDocument();
    // The stored status's canonical description may say "below reorder point"; the
    // registry never computes a per-item reorder amount or action.
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(
      /reorder now|reorder amount|order \d+ (unit|more)/i,
    );
  });

  it("sorts quantity numerically, not lexically (0..500)", async () => {
    const user = userEvent.setup();
    renderInv("/inventory?category=consumable"); // 7 items → single page
    // Number columns sort descending-first in the shared table.
    await user.click(within(table()).getByRole("button", { name: /Quantity/ }));
    const qtys = bodyItemIds().map(
      (id) =>
        DEMO_DATASET.inventoryItems.find((i) => i.id === id)!.quantityOnHand,
    );
    const numericDesc = [...qtys].sort((a, b) => b - a);
    expect(qtys).toEqual(numericDesc); // e.g. 500 before 120 before 6 (not lexical "500","120","6")
    const lexicalDesc = [...qtys]
      .map(String)
      .sort((a, b) => (a < b ? 1 : -1))
      .map(Number);
    expect(qtys).not.toEqual(lexicalDesc);
  });

  it("Inventory item and Status are pinned (not hideable); Category is hideable", async () => {
    const user = userEvent.setup();
    renderInv();
    await user.click(screen.getByRole("button", { name: /Columns/i }));
    for (const pinned of ["Inventory item", "Status"])
      expect(
        screen.queryByRole("menuitemcheckbox", { name: pinned }),
      ).not.toBeInTheDocument();
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Category" }),
    ).toBeInTheDocument();
  });
});

describe("inventory registry — filters & URL", () => {
  it("restores filters from the URL and falls back on invalid values", () => {
    const { unmount } = renderInv("/inventory?status=quarantined");
    expect(screen.getByLabelText("Inventory status")).toHaveValue(
      "quarantined",
    );
    unmount();
    renderInv("/inventory?status=NONSENSE");
    expect(screen.getByLabelText("Inventory status")).toHaveValue("all");
  });

  it("restores the lots filter and reflects the count", () => {
    renderInv("/inventory?category=control");
    expect(screen.getByLabelText("Category")).toHaveValue("control");
    expect(bodyItemIds().length).toBe(1); // one control item
  });

  it("select pushes to the URL; Clear preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderInv("/inventory?keep=1");
    await user.selectOptions(
      screen.getByLabelText("Inventory status"),
      "in-stock",
    );
    expect(loc()).toContain("status=in-stock");
    expect(loc()).toContain("keep=1");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("status=");
    expect(loc()).toContain("keep=1");
  });

  it("filtered-empty state is distinct and clearable", async () => {
    const user = userEvent.setup();
    // out-of-stock + a category that has no out-of-stock item → 0
    renderInv("/inventory?status=out-of-stock&category=reagent");
    expect(
      await screen.findByText("No inventory items match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No inventory items match these filters"),
    ).not.toBeInTheDocument();
  });

  it("source-empty state renders when there are no items", () => {
    render(
      <MemoryRouter initialEntries={["/inventory"]}>
        <InventoryPage
          buildModel={() => ({
            rows: [],
            categories: [],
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
      screen.getByText("No inventory items available"),
    ).toBeInTheDocument();
  });
});

describe("inventory registry — safety & no side effects", () => {
  it("exposes no purchasing/stock controls, no patient/result data; no network/storage", () => {
    const before = JSON.stringify(DEMO_DATASET);
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(globalThis.localStorage, "setItem");
    renderInv();
    for (const name of [
      /reorder/i,
      /purchase/i,
      /receive/i,
      /adjust/i,
      /transfer/i,
      /discard/i,
      /quarantine/i,
      /^scan$/i,
      /activate/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(
      /PT-DEMO-|RES-DEMO-|SPC-DEMO-|ACC-DEMO-|ORD-DEMO-|WRK-DEMO-|dateOfBirth|\bMRN\b/i,
    );
    expect(body).not.toMatch(
      /inventory value|low-stock %|days of supply|consumption rate/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(JSON.stringify(DEMO_DATASET)).toBe(before);
    setItem.mockRestore();
  });
});
