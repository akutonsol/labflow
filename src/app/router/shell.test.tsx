import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ThemeModeProvider } from "../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "./AppRoutes.js";
import { NAV_ITEMS } from "../navigation/navigation.js";
import { SIDEBAR_STORAGE_KEY } from "../shell/sidebarPreference.js";

function renderAt(path: string) {
  return render(
    <ThemeModeProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </ThemeModeProvider>,
  );
}

function h1() {
  return screen.getByRole("heading", { level: 1 });
}

beforeEach(() => {
  localStorage.clear();
});

describe("routing", () => {
  it("redirects the root path to /dashboard (the real dashboard)", async () => {
    renderAt("/");
    // /dashboard is a lazy feature route; its <h1> resolves behind Suspense.
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent(
      "Operations overview",
    );
  });

  it("renders every configured navigation destination", async () => {
    // Lazy feature routes render their own title behind Suspense.
    const LAZY_TITLES: Record<string, string> = {
      "/dashboard": "Operations overview",
      "/orders": "Orders",
      "/specimens": "Specimens",
      "/work-queues": "Work queues",
      "/results": "Results",
      "/quality-control": "Quality control",
      "/equipment": "Equipment",
      "/inventory": "Inventory",
    };
    for (const item of NAV_ITEMS) {
      const { unmount } = renderAt(item.path);
      const lazyTitle = LAZY_TITLES[item.path];
      if (lazyTitle) {
        expect(
          await screen.findByRole("heading", { level: 1 }),
        ).toHaveTextContent(lazyTitle);
      } else {
        expect(h1()).toHaveTextContent(item.label);
      }
      unmount();
    }
  });

  it("renders the not-found page for unknown paths", () => {
    renderAt("/does-not-exist");
    expect(h1()).toHaveTextContent("Page not found");
    // Shell navigation remains available on the not-found page.
    expect(
      screen.getByRole("navigation", { name: "Main" }),
    ).toBeInTheDocument();
  });

  it("exposes exactly one h1 per route", async () => {
    renderAt("/specimens");
    // /specimens is a lazy feature route; its <h1> resolves behind Suspense.
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});

describe("active navigation", () => {
  it("marks the current route with aria-current=page", () => {
    renderAt("/specimens");
    const link = screen.getByRole("link", { name: "Specimens" });
    expect(link).toHaveAttribute("aria-current", "page");
  });
});

describe("breadcrumbs", () => {
  it("marks the current page and does not link it", () => {
    // Use a route that still renders the metadata-driven placeholder (its
    // breadcrumb comes from the nav label). /inventory is now a real feature.
    renderAt("/clients");
    const bc = screen.getByRole("navigation", { name: "Breadcrumb" });
    const current = within(bc).getByText("Clients");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current.tagName).not.toBe("A");
    expect(within(bc).getByText("Resources")).not.toHaveAttribute(
      "aria-current",
    );
  });
});

describe("desktop sidebar persistence", () => {
  it("persists the collapse preference and updates the control's label", async () => {
    const user = userEvent.setup();
    renderAt("/orders");
    const collapseBtn = screen.getByRole("button", {
      name: "Collapse sidebar",
    });
    await user.click(collapseBtn);
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("true");
    expect(
      screen.getByRole("button", { name: "Expand sidebar" }),
    ).toBeInTheDocument();
  });

  it("falls back to expanded when the stored value is invalid", () => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, "garbage");
    renderAt("/orders");
    expect(
      screen.getByRole("button", { name: "Collapse sidebar" }),
    ).toBeInTheDocument();
  });
});

describe("mobile navigation drawer", () => {
  it("opens from the header trigger and closes via the close control", async () => {
    const user = userEvent.setup();
    renderAt("/orders");
    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const dialog = screen.getByRole("dialog", { name: "Navigation" });
    expect(dialog).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole("button", { name: "Close navigation" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    const user = userEvent.setup();
    renderAt("/orders");
    const trigger = screen.getByRole("button", { name: "Open navigation" });
    await user.click(trigger);
    expect(
      screen.getByRole("dialog", { name: "Navigation" }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("closes when a route is selected from the drawer", async () => {
    const user = userEvent.setup();
    renderAt("/specimens");
    await user.click(screen.getByRole("button", { name: "Open navigation" }));
    const dialog = screen.getByRole("dialog", { name: "Navigation" });
    await user.click(within(dialog).getByRole("link", { name: "Orders" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // /orders is a lazy route; its <h1> resolves behind Suspense — await it so the
    // assertion is order-independent under a shuffled suite.
    expect(
      await screen.findByRole("heading", { level: 1, name: "Orders" }),
    ).toBeInTheDocument();
  });
});

describe("lazy /foundation route", () => {
  it("renders the code-split design foundation preview", async () => {
    renderAt("/foundation");
    // Lazy chunk resolves asynchronously behind Suspense.
    expect(
      await screen.findByText("Design foundation preview"),
    ).toBeInTheDocument();
  });
});
