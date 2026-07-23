/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { Breadcrumbs } from "../../../components/layout/Breadcrumbs/Breadcrumbs.js";
import { ResultWorkbenchPage } from "./components/ResultWorkbenchPage.js";
import { WorkItemDetailsPage } from "../../work-queues/detail/components/WorkItemDetailsPage.js";
import { ResultsPage } from "../list/components/ResultsPage.js";
import { ResultWorkbenchModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

const NUMERIC = "WRK-DEMO-000005"; // existing numeric result + neutral range
const NO_RESULT = "WRK-DEMO-000001";
const CRITICAL_LOW = "WRK-DEMO-000058";

function renderWB(entry: string) {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <Breadcrumbs />
        <Routes>
          <Route
            path="/results/items/:workItemId"
            element={<ResultWorkbenchPage />}
          />
          <Route path="/results" element={<div>Registry stub</div>} />
          <Route path="/specimens/:specimenId" element={<div>Specimen</div>} />
          <Route path="/orders/:orderId" element={<div>Order</div>} />
          <Route
            path="/work-queues/items/:workItemId"
            element={<div>Work item</div>}
          />
        </Routes>
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const table = () => screen.getByRole("table");

describe("workbench — route & collision safety", () => {
  it("renders the workbench at /results/items/:workItemId with one h1", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={[`/results/items/${NUMERIC}`]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toMatch(/·/); // "CODE · Name"
  });

  it("does not capture /results/critical or /results/reports as a workbench", async () => {
    // /results/critical is the Critical Results workspace (Phase 6C) — NOT the
    // workbench. Its h1 is "Critical results", never a "CODE · Name" test title.
    const crit = render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/results/critical"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await crit.findByRole("heading", { level: 1, name: "Critical results" }),
    ).toBeInTheDocument();
    crit.unmount();
    // /results/reports/:orderId is the Report Preview (Phase 6D) — NOT the
    // workbench. For an unknown order id it shows its own feature not-found.
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/results/reports/ORD-DEMO-0001"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Report preview not found",
      }),
    ).toBeInTheDocument();
  });

  it("/results still renders the Registry", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/results"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Results" }),
    ).toBeInTheDocument();
  });

  it("shows a not-found state for an unknown work item", () => {
    renderWB("/results/items/WRK-DEMO-999999");
    expect(
      screen.getByRole("heading", { level: 1, name: "Work item not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /View Results Registry/ }),
    ).toHaveAttribute("href", "/results");
  });

  it("renders a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={[`/results/items/${NUMERIC}`]}>
        <Routes>
          <Route
            path="/results/items/:workItemId"
            element={
              <ResultWorkbenchPage
                buildLookup={() => {
                  throw new ResultWorkbenchModelError("boom internal");
                }}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Result workbench is unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("workbench — context, notice & baseline", () => {
  it("shows the presentation notice, breadcrumb, and context links", () => {
    renderWB(`/results/items/${NUMERIC}`);
    expect(
      screen.getByText(/does not create or modify a result/i),
    ).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Results" })).toHaveAttribute(
      "href",
      "/results",
    );
    expect(screen.getByRole("link", { name: /View specimen/ })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/specimens\//),
    );
    expect(
      screen.getByRole("link", { name: /View order/ }),
    ).toBeInTheDocument();
  });

  it("shows the stored fictional result baseline for a work item with a result", () => {
    renderWB(`/results/items/${NUMERIC}`);
    const baseline = screen.getByRole("region", {
      name: "Stored fictional result",
    });
    const raw = DEMO_DATASET.results.find((r) => r.workItemId === NUMERIC)!;
    expect(within(baseline).getByText(raw.id)).toBeInTheDocument();
    expect(
      within(baseline).getByText(/do not modify this stored/i),
    ).toBeInTheDocument();
  });

  it("shows a no-result state for a work item without a result", () => {
    renderWB(`/results/items/${NO_RESULT}`);
    expect(
      screen.getByText(
        "No result is currently included for this fictional work item.",
      ),
    ).toBeInTheDocument();
  });

  it("initializes the draft from an existing result", () => {
    renderWB(`/results/items/${NUMERIC}`);
    const raw = DEMO_DATASET.results.find((r) => r.workItemId === NUMERIC)!;
    // Numeric kind is pre-selected; value pre-filled from the stored result.
    expect(screen.getByRole("radio", { name: "Numeric" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByLabelText("Numeric value")).toHaveValue(
      String(raw.value.value),
    );
    expect(screen.getByLabelText("Interpretation")).toHaveValue(
      raw.interpretation,
    );
  });
});

describe("workbench — draft, validation, review, completion", () => {
  it("blocks review with a focused error summary when required fields are missing", async () => {
    const user = userEvent.setup();
    renderWB(`/results/items/${NO_RESULT}`); // empty draft
    await user.click(
      screen.getByRole("button", { name: "Review demonstration" }),
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    // First invalid field (value kind) receives focus.
    expect(screen.getAllByText(/Select a value kind/).length).toBeGreaterThan(
      0,
    );
    expect(
      screen.queryByText("Review demonstration draft"),
    ).not.toBeInTheDocument();
  });

  it("supports all three value kinds and switching clears the value", async () => {
    const user = userEvent.setup();
    renderWB(`/results/items/${NO_RESULT}`);
    await user.click(screen.getByRole("radio", { name: "Numeric" }));
    await user.type(screen.getByLabelText("Numeric value"), "5.4");
    await user.click(screen.getByRole("radio", { name: "Textual" }));
    // switching kind clears the incompatible value
    expect(screen.getByLabelText("Textual value")).toHaveValue("");
    await user.click(screen.getByRole("radio", { name: "Qualitative" }));
    expect(screen.getByLabelText("Qualitative value")).toHaveValue("");
  });

  it("completes the demonstration and shows the no-persistence message", async () => {
    const user = userEvent.setup();
    renderWB(`/results/items/${NUMERIC}`);
    // Existing result draft only needs the confirmation checked.
    await user.click(
      screen.getByLabelText(
        /I understand this draft is a frontend demonstration/,
      ),
    );
    await user.click(
      screen.getByRole("button", { name: "Review demonstration" }),
    );
    expect(screen.getByText("Review demonstration draft")).toBeInTheDocument();
    expect(
      screen.getByText(/Nothing will be saved or submitted/i),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Complete demonstration" }),
    );
    expect(
      screen.getByRole("heading", { name: "Demonstration complete" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /No result was created or changed, no workflow status was updated/i,
      ),
    ).toBeInTheDocument();
  });

  it("returning to the workbench resets to the stored baseline", async () => {
    const user = userEvent.setup();
    renderWB(`/results/items/${NUMERIC}`);
    await user.click(
      screen.getByLabelText(
        /I understand this draft is a frontend demonstration/,
      ),
    );
    await user.click(
      screen.getByRole("button", { name: "Review demonstration" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Complete demonstration" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Return to workbench" }),
    );
    // Back to the draft with the confirmation reset.
    expect(
      screen.getByLabelText(
        /I understand this draft is a frontend demonstration/,
      ),
    ).not.toBeChecked();
  });

  it("shows a restrained fictional reminder for a critical draft (no alarm workflow)", async () => {
    const user = userEvent.setup();
    renderWB(`/results/items/${CRITICAL_LOW}`);
    await user.click(
      screen.getByLabelText(
        /I understand this draft is a frontend demonstration/,
      ),
    );
    await user.click(
      screen.getByRole("button", { name: "Review demonstration" }),
    );
    expect(
      screen.getByText(
        /critical interpretation.*fictional demonstration content/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /acknowledge/i }),
    ).not.toBeInTheDocument();
  });

  it("exposes no verify/release/amend/acknowledge/save/submit controls", () => {
    renderWB(`/results/items/${NUMERIC}`);
    for (const name of [
      /verify/i,
      /release/i,
      /amend/i,
      /acknowledge/i,
      /^save$/i,
      /^submit/i,
      /authorize/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });
});

describe("workbench — entry points from Registry & Work-item Detail", () => {
  it("the Results Registry Result cell links to the workbench", () => {
    render(
      <MemoryRouter>
        <ResultsPage />
      </MemoryRouter>,
    );
    const links = within(table()).getAllByRole("link", {
      name: /^Open result workbench for /,
    });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0]!.getAttribute("href")).toMatch(
      /^\/results\/items\/WRK-DEMO-/,
    );
  });

  it("Work-item Detail Result Context links to the workbench (nav-only, no mutation)", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter
        initialEntries={[`/work-queues/items/${NUMERIC}?tab=result`]}
      >
        <Routes>
          <Route
            path="/work-queues/items/:workItemId"
            element={<WorkItemDetailsPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    const link = screen.getByRole("link", { name: /Open result workbench/ });
    expect(link).toHaveAttribute("href", `/results/items/${NUMERIC}`);
    // The tab exposes no mutation control.
    for (const name of [/verify/i, /release/i, /amend/i, /enter result/i])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    void user;
  });
});

describe("workbench — data integrity (drives the full completion path)", () => {
  it("leaves DEMO_DATASET byte-identical and invokes no side effect after a complete interaction", async () => {
    const user = userEvent.setup();
    const before = JSON.stringify(DEMO_DATASET);
    const rawResultBefore = JSON.stringify(
      DEMO_DATASET.results.find((r) => r.workItemId === NUMERIC),
    );
    const resultsCountBefore = DEMO_DATASET.results.length;
    const workItemsCountBefore = DEMO_DATASET.workItems.length;
    const noResultStatusBefore = DEMO_DATASET.workItems.find(
      (w) => w.id === NO_RESULT,
    )!.status;
    const numericStatusBefore = DEMO_DATASET.results.find(
      (r) => r.workItemId === NUMERIC,
    )!.status;

    // Safe, reversible spies for every prohibited egress channel. jsdom exposes
    // localStorage/sessionStorage (via the shared setup + its own impl) but not
    // Notification or navigator.sendBeacon, so those are installed as test-local
    // spyable stubs and torn down again — nothing leaks past this test.
    const restores: Array<() => void> = [];

    const priorFetch = (globalThis as { fetch?: unknown }).fetch;
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    restores.push(() => {
      (globalThis as { fetch?: unknown }).fetch = priorFetch;
    });

    // Instance-level storage spies (the shared MemoryStorage is not
    // `instanceof Storage`, so a Storage.prototype-only spy would miss its
    // writes — spy the actual instances, and keep the prototype spy too).
    const localSet = vi.spyOn(globalThis.localStorage, "setItem");
    restores.push(() => localSet.mockRestore());
    const sessionSet = vi.spyOn(globalThis.sessionStorage, "setItem");
    restores.push(() => sessionSet.mockRestore());
    const protoSet = vi.spyOn(Storage.prototype, "setItem");
    restores.push(() => protoSet.mockRestore());

    // Notification (absent in jsdom): install a spyable stub with a constructor
    // spy + a requestPermission spy, then remove it again.
    const notificationCtor = vi.fn();
    const requestPermission = vi.fn(() => Promise.resolve("default"));
    const g = globalThis as Record<string, unknown>;
    const hadNotification = "Notification" in globalThis;
    const priorNotification = g.Notification;
    class NotificationStub {
      static requestPermission = requestPermission;
      constructor(...args: unknown[]) {
        notificationCtor(...args);
      }
    }
    g.Notification = NotificationStub;
    restores.push(() => {
      if (hadNotification) g.Notification = priorNotification;
      else delete g.Notification;
    });

    // navigator.sendBeacon (absent in jsdom): install a spyable stub, then remove.
    const sendBeacon = vi.fn(() => true);
    const hadSendBeacon = "sendBeacon" in navigator;
    const priorSendBeacon = (navigator as { sendBeacon?: unknown }).sendBeacon;
    Object.defineProperty(navigator, "sendBeacon", {
      value: sendBeacon,
      configurable: true,
      writable: true,
    });
    restores.push(() => {
      if (hadSendBeacon)
        Object.defineProperty(navigator, "sendBeacon", {
          value: priorSendBeacon,
          configurable: true,
          writable: true,
        });
      else delete (navigator as { sendBeacon?: unknown }).sendBeacon;
    });

    try {
      // Drive the full no-result completion path (the one that would "create").
      renderWB(`/results/items/${NO_RESULT}`);
      await user.click(screen.getByRole("radio", { name: "Numeric" }));
      await user.type(screen.getByLabelText("Numeric value"), "7.2");
      await user.selectOptions(
        screen.getByLabelText("Interpretation"),
        "normal",
      );
      await user.click(
        screen.getByLabelText(
          /I understand this draft is a frontend demonstration/,
        ),
      );
      await user.click(
        screen.getByRole("button", { name: "Review demonstration" }),
      );
      await user.click(
        screen.getByRole("button", { name: "Complete demonstration" }),
      );
      expect(
        screen.getByRole("heading", { name: "Demonstration complete" }),
      ).toBeInTheDocument();

      // No egress on any channel — attached to the real completed interaction.
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(localSet).not.toHaveBeenCalled();
      expect(sessionSet).not.toHaveBeenCalled();
      expect(protoSet).not.toHaveBeenCalled();
      expect(notificationCtor).not.toHaveBeenCalled();
      expect(requestPermission).not.toHaveBeenCalled();
      expect(sendBeacon).not.toHaveBeenCalled();

      // Dataset + counts untouched.
      expect(JSON.stringify(DEMO_DATASET)).toBe(before);
      expect(DEMO_DATASET.results.length).toBe(resultsCountBefore);
      expect(DEMO_DATASET.results.length).toBe(56);
      expect(DEMO_DATASET.workItems.length).toBe(workItemsCountBefore);
      expect(DEMO_DATASET.workItems.length).toBe(62);
      // No result added for the no-result work item; no status changed.
      expect(DEMO_DATASET.results.some((r) => r.workItemId === NO_RESULT)).toBe(
        false,
      );
      expect(
        DEMO_DATASET.workItems.find((w) => w.id === NO_RESULT)!.status,
      ).toBe(noResultStatusBefore);
      expect(
        DEMO_DATASET.results.find((r) => r.workItemId === NUMERIC)!.status,
      ).toBe(numericStatusBefore);

      // An existing result remains deeply equal after editing a draft against it.
      renderWB(`/results/items/${NUMERIC}`);
      expect(
        JSON.stringify(
          DEMO_DATASET.results.find((r) => r.workItemId === NUMERIC),
        ),
      ).toBe(rawResultBefore);
    } finally {
      for (const restore of restores.reverse()) restore();
    }
  });
});
