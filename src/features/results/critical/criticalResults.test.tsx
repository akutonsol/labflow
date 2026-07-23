/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { Breadcrumbs } from "../../../components/layout/Breadcrumbs/Breadcrumbs.js";
import { CriticalResultsPage } from "./components/CriticalResultsPage.js";
import { ResultsPage } from "../list/components/ResultsPage.js";
import { CriticalResultsModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

const CRITICAL_LOW = "RES-DEMO-000052"; // Sodium 117, released
const CRITICAL_HIGH = "RES-DEMO-000035"; // Potassium 6.7, verified

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}
function renderCritical(entry = "/results/critical") {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <Breadcrumbs />
        <Routes>
          <Route path="/results/critical" element={<CriticalResultsPage />} />
          <Route path="/results" element={<div>Registry stub</div>} />
          <Route path="/specimens/:specimenId" element={<div>Specimen</div>} />
          <Route path="/orders/:orderId" element={<div>Order</div>} />
          <Route
            path="/work-queues/items/:workItemId"
            element={<div>Work item</div>}
          />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const confirmCheckbox = () =>
  screen.getByLabelText(/I understand this demonstration will not acknowledge/);

describe("critical workspace — route & collision safety", () => {
  it("renders at /results/critical with exactly one h1", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/results/critical"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Critical results",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("keeps the workbench, registry, and future report route distinct", async () => {
    // /results/items/:workItemId is still the workbench (its h1 is CODE · Name).
    const wb = render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/results/items/WRK-DEMO-000005"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect((await wb.findByRole("heading", { level: 1 })).textContent).toMatch(
      /·/,
    );
    wb.unmount();
    // /results/reports/:orderId is the Report Preview (Phase 6D); an unknown
    // order id shows its own feature not-found (never the workbench or critical).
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

  it("shows a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={["/results/critical"]}>
        <Routes>
          <Route
            path="/results/critical"
            element={
              <CriticalResultsPage
                buildModel={() => {
                  throw new CriticalResultsModelError("boom internal");
                }}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Critical results are unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("critical workspace — notice, queue, selection", () => {
  it("shows the restrained scope notice and both critical records", () => {
    renderCritical();
    expect(
      screen.getByText(/does not monitor critical results, notify recipients/i),
    ).toBeInTheDocument();
    const queue = screen.getByRole("region", { name: "Critical results" });
    expect(within(queue).getAllByRole("button").length).toBe(2);
    expect(screen.getByText(/of 2 critical results/)).toBeInTheDocument();
  });

  it("restores a valid selection from the URL; clears an invalid one", () => {
    const { unmount } = renderCritical(
      `/results/critical?result=${CRITICAL_LOW}`,
    );
    expect(
      screen.getByRole("region", { name: `Critical result ${CRITICAL_LOW}` }),
    ).toBeInTheDocument();
    unmount();
    renderCritical("/results/critical?result=RES-DEMO-999999");
    // invalid → no selection → the empty prompt
    expect(
      screen.getByText("Select a critical result from the list to review it."),
    ).toBeInTheDocument();
  });

  it("selecting a queue item updates the URL and preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderCritical("/results/critical?keep=1");
    await user.click(
      screen.getByRole("button", { name: /Select Critical low result/ }),
    );
    expect(loc()).toContain(`result=${CRITICAL_LOW}`);
    expect(loc()).toContain("keep=1");
  });

  it("filters and Clear preserve the selection", async () => {
    const user = userEvent.setup();
    renderCritical(`/results/critical?result=${CRITICAL_HIGH}`);
    await user.selectOptions(
      screen.getByLabelText("Interpretation"),
      "critical-low",
    );
    expect(loc()).toContain("interpretation=critical-low");
    expect(loc()).toContain(`result=${CRITICAL_HIGH}`); // selection preserved
    // filtered-empty when the interpretation excludes everything shown? low has 1 row
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("interpretation=");
    expect(loc()).toContain(`result=${CRITICAL_HIGH}`);
  });

  it("filtered-empty state is distinct and clearable", async () => {
    const user = userEvent.setup();
    // critical-low + status verified → 0 (low is released)
    renderCritical(
      "/results/critical?interpretation=critical-low&status=verified",
    );
    expect(
      screen.getByText("No critical results match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No critical results match these filters"),
    ).not.toBeInTheDocument();
  });
});

describe("critical workspace — detail & acknowledgment copy", () => {
  it("presents the critical-high value, stored-flag note, and links", () => {
    renderCritical(`/results/critical?result=${CRITICAL_HIGH}`);
    const panel = screen.getByRole("region", {
      name: `Critical result ${CRITICAL_HIGH}`,
    });
    expect(within(panel).getAllByText(/Critical high/i).length).toBeGreaterThan(
      0,
    );
    expect(within(panel).getByText(/stored flag/i)).toBeInTheDocument();
    expect(
      within(panel).getByRole("link", { name: /View work item/ }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/work-queues\/items\//));
    expect(
      within(panel).getByRole("link", { name: /View specimen/ }),
    ).toBeInTheDocument();
  });

  it('describes acknowledgment as "not represented", never "unacknowledged"', () => {
    renderCritical(`/results/critical?result=${CRITICAL_LOW}`);
    expect(
      screen.getByText(
        "Acknowledgment status is not represented in the fictional demonstration dataset.",
      ),
    ).toBeInTheDocument();
    const body = document.body.textContent ?? "";
    expect(body).not.toMatch(/unacknowledged|pending acknowledgment|escalat/i);
    for (const name of [
      /^acknowledge/i,
      /notify/i,
      /escalate/i,
      /^resolve/i,
      /confirm critical/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });

  it("blocks review with a focused error summary until confirmed", async () => {
    const user = userEvent.setup();
    renderCritical(`/results/critical?result=${CRITICAL_LOW}`);
    await user.click(
      screen.getByRole("button", {
        name: "Review acknowledgment demonstration",
      }),
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(
      screen.queryByText("Review acknowledgment demonstration draft"),
    ).not.toBeInTheDocument();
  });

  it("completes the demonstration with an honest no-record message; return resets", async () => {
    const user = userEvent.setup();
    renderCritical(`/results/critical?result=${CRITICAL_LOW}`);
    await user.click(confirmCheckbox());
    await user.click(
      screen.getByRole("button", {
        name: "Review acknowledgment demonstration",
      }),
    );
    expect(
      screen.getByText(
        /Nothing will be saved, recorded, acknowledged, or sent/i,
      ),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Complete demonstration" }),
    );
    expect(
      screen.getByRole("heading", { name: "Demonstration complete" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /No acknowledgment was recorded, no result or workflow status was changed/i,
      ),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Return to workspace" }),
    );
    expect(confirmCheckbox()).not.toBeChecked();
  });
});

describe("critical workspace — entry points", () => {
  it("the Results Registry links to the critical workspace", () => {
    render(
      <MemoryRouter>
        <ResultsPage />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("link", { name: /View critical results/ }),
    ).toHaveAttribute("href", "/results/critical");
  });
});

describe("critical workspace — side-effect enforcement (drives the full demo)", () => {
  it("acknowledges/records/sends nothing and leaves the dataset byte-identical", async () => {
    const user = userEvent.setup();
    const before = JSON.stringify(DEMO_DATASET);
    const rawLowBefore = JSON.stringify(rawResult(CRITICAL_LOW));
    const resultsCountBefore = DEMO_DATASET.results.length;
    const workItemsCountBefore = DEMO_DATASET.workItems.length;

    const restores: Array<() => void> = [];
    const priorFetch = (globalThis as { fetch?: unknown }).fetch;
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    restores.push(() => {
      (globalThis as { fetch?: unknown }).fetch = priorFetch;
    });
    const localSet = vi.spyOn(globalThis.localStorage, "setItem");
    restores.push(() => localSet.mockRestore());
    const sessionSet = vi.spyOn(globalThis.sessionStorage, "setItem");
    restores.push(() => sessionSet.mockRestore());
    const g = globalThis as Record<string, unknown>;
    const notificationCtor = vi.fn();
    const requestPermission = vi.fn(() => Promise.resolve("default"));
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
      renderCritical(`/results/critical?result=${CRITICAL_LOW}`);
      await user.type(
        screen.getByLabelText("Demonstration note (optional)"),
        "Reviewed the stored record for the demo.",
      );
      await user.click(confirmCheckbox());
      await user.click(
        screen.getByRole("button", {
          name: "Review acknowledgment demonstration",
        }),
      );
      await user.click(
        screen.getByRole("button", { name: "Complete demonstration" }),
      );
      expect(
        screen.getByRole("heading", { name: "Demonstration complete" }),
      ).toBeInTheDocument();

      // No egress on any channel.
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(localSet).not.toHaveBeenCalled();
      expect(sessionSet).not.toHaveBeenCalled();
      expect(notificationCtor).not.toHaveBeenCalled();
      expect(requestPermission).not.toHaveBeenCalled();
      expect(sendBeacon).not.toHaveBeenCalled();

      // Dataset + the selected record untouched; still in the critical queue.
      expect(JSON.stringify(DEMO_DATASET)).toBe(before);
      expect(DEMO_DATASET.results.length).toBe(resultsCountBefore);
      expect(DEMO_DATASET.results.length).toBe(56);
      expect(DEMO_DATASET.workItems.length).toBe(workItemsCountBefore);
      expect(DEMO_DATASET.workItems.length).toBe(62);
      expect(JSON.stringify(rawResult(CRITICAL_LOW))).toBe(rawLowBefore);
      expect(rawResult(CRITICAL_LOW)!.interpretation).toBe("critical-low");
      expect(rawResult(CRITICAL_LOW)!.status).toBe("released");
      // No acknowledgment property was added to the result record.
      expect(Object.keys(rawResult(CRITICAL_LOW)!)).not.toContain(
        "acknowledgedAt",
      );
    } finally {
      for (const restore of restores.reverse()) restore();
    }
  });
});

function rawResult(id: string) {
  return DEMO_DATASET.results.find((r) => r.id === id);
}
