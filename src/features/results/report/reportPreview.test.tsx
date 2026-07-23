/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { Breadcrumbs } from "../../../components/layout/Breadcrumbs/Breadcrumbs.js";
import { ReportPreviewPage } from "./components/ReportPreviewPage.js";
import { ResultsPage } from "../list/components/ResultsPage.js";
import { ReportPreviewModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

const STORED_REPORT = "ORD-DEMO-00018"; // richest, 2 specimens, report RPT-DEMO-0001
const DERIVED = "ORD-DEMO-00021"; // results, no stored report
const NO_RESULT = "ORD-DEMO-00001";

function renderReport(entry: string) {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={[entry]}>
        <Breadcrumbs />
        <Routes>
          <Route
            path="/results/reports/:orderId"
            element={<ReportPreviewPage />}
          />
          <Route path="/results" element={<div>Registry stub</div>} />
          <Route path="/orders/:orderId" element={<div>Order stub</div>} />
        </Routes>
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const doc = () =>
  screen.getByRole("article", { name: /Laboratory result preview/ });

describe("report preview — route & collision safety", () => {
  it("renders at /results/reports/:orderId with exactly one h1", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={[`/results/reports/${STORED_REPORT}`]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /Report preview · /,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("keeps critical, workbench, and registry routes distinct", async () => {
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
  });

  it("shows a feature not-found state for an unknown order", () => {
    renderReport("/results/reports/ORD-DEMO-99999");
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Report preview not found",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /View Results Registry/ }),
    ).toHaveAttribute("href", "/results");
  });

  it("shows a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={[`/results/reports/${STORED_REPORT}`]}>
        <Routes>
          <Route
            path="/results/reports/:orderId"
            element={
              <ReportPreviewPage
                buildLookup={() => {
                  throw new ReportPreviewModelError("boom internal");
                }}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Report preview is unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("report preview — document content", () => {
  it("shows the watermark, stored report metadata, and fictional-data statement", () => {
    renderReport(`/results/reports/${STORED_REPORT}`);
    const d = doc();
    expect(
      within(d).getAllByText(/Demonstration — not for clinical use/i).length,
    ).toBeGreaterThan(0);
    const raw = DEMO_DATASET.reports.find((r) => r.orderId === STORED_REPORT)!;
    expect(within(d).getAllByText(raw.id).length).toBeGreaterThan(0);
    expect(
      within(d).getByText("Stored fictional report metadata."),
    ).toBeInTheDocument();
    expect(
      within(d).getByText(
        /Patient and result information on this page is entirely fictional/i,
      ),
    ).toBeInTheDocument();
  });

  it("labels a derived preview and states no Report exists", () => {
    renderReport(`/results/reports/${DERIVED}`);
    const d = doc();
    expect(
      within(d).getByText(
        /Presentation preview assembled from fictional result/i,
      ),
    ).toBeInTheDocument();
    expect(
      within(d).getByText(/No stored report record exists/i),
    ).toBeInTheDocument();
    expect(within(d).queryByText(/RPT-DEMO-/)).not.toBeInTheDocument();
  });

  it("groups results by specimen (richest order has two specimen sections)", () => {
    renderReport(`/results/reports/${STORED_REPORT}`);
    const sections = within(doc()).getAllByRole("region", {
      name: /^Specimen ACC-DEMO-/,
    });
    expect(sections.length).toBe(2);
    // Each section has a captioned result table.
    for (const s of sections)
      expect(within(s).getByRole("table")).toBeInTheDocument();
  });

  it("shows an unreleased-result notice and the exact stored status", () => {
    renderReport("/results/reports/ORD-DEMO-00006"); // preliminary result
    expect(
      screen.getByText(
        /This preview includes fictional records that are not stored as released/i,
      ),
    ).toBeInTheDocument();
    expect(within(doc()).getAllByText(/Preliminary/i).length).toBeGreaterThan(
      0,
    );
  });

  it("shows an honest empty document for an order with no results", () => {
    renderReport(`/results/reports/${NO_RESULT}`);
    expect(
      within(doc()).getByText(
        "No result records are available for this fictional order.",
      ),
    ).toBeInTheDocument();
    // Print is disabled when there is nothing to print.
    expect(
      screen.getByRole("button", { name: /Print preview/ }),
    ).toBeDisabled();
  });

  it("footer carries the not-for-clinical-use + stored-not-calculated statements; no signature", () => {
    renderReport(`/results/reports/${STORED_REPORT}`);
    const d = doc();
    expect(
      within(d).getByText(
        /Interpretation labels are stored fictional values and are not calculated/i,
      ),
    ).toBeInTheDocument();
    expect(
      within(d).queryByText(
        /authorized by|electronic signature|signature line/i,
      ),
    ).toBeNull();
    const text = d.textContent ?? "";
    expect(text).not.toMatch(/\bCLIA\b|accreditation|license number|QR code/i);
  });

  it("exposes no PDF/download/send/sign/generate controls", () => {
    renderReport(`/results/reports/${STORED_REPORT}`);
    for (const name of [
      /download/i,
      /generate/i,
      /^send$/i,
      /email/i,
      /sign/i,
      /authorize/i,
      /export pdf/i,
      /save pdf/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });
});

describe("report preview — entry points", () => {
  it("the Results Registry Order cell links to the report preview", () => {
    render(
      <MemoryRouter>
        <ResultsPage />
      </MemoryRouter>,
    );
    const link = within(screen.getByRole("table")).getAllByRole("link", {
      name: /^Report preview for order /,
    })[0]!;
    expect(link.getAttribute("href")).toMatch(/^\/results\/reports\/ORD-DEMO-/);
  });
});

describe("report preview — print & side-effect enforcement", () => {
  it("prints only on button activation, exactly once, and mutates nothing", async () => {
    const user = userEvent.setup();
    const before = JSON.stringify(DEMO_DATASET);
    const resultsCountBefore = DEMO_DATASET.results.length;
    const reportsCountBefore = DEMO_DATASET.reports.length;

    const restores: Array<() => void> = [];
    const priorPrint = window.print;
    const printSpy = vi.fn();
    window.print = printSpy;
    restores.push(() => {
      window.print = priorPrint;
    });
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
      renderReport(`/results/reports/${STORED_REPORT}`);
      // print is never called on render.
      expect(printSpy).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: /Print preview/ }));
      // print is called exactly once, only after activation.
      expect(printSpy).toHaveBeenCalledTimes(1);

      // No other egress on any channel.
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(localSet).not.toHaveBeenCalled();
      expect(sessionSet).not.toHaveBeenCalled();
      expect(notificationCtor).not.toHaveBeenCalled();
      expect(requestPermission).not.toHaveBeenCalled();
      expect(sendBeacon).not.toHaveBeenCalled();

      // Dataset + counts untouched.
      expect(JSON.stringify(DEMO_DATASET)).toBe(before);
      expect(DEMO_DATASET.results.length).toBe(resultsCountBefore);
      expect(DEMO_DATASET.results.length).toBe(56);
      expect(DEMO_DATASET.reports.length).toBe(reportsCountBefore);
      expect(DEMO_DATASET.reports.length).toBe(10);
    } finally {
      for (const restore of restores.reverse()) restore();
    }
  });
});
