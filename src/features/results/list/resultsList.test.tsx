/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { ResultsPage } from "./components/ResultsPage.js";
import { ResultsListModelError } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}
function renderResults(entry = "/results") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/specimens/:specimenId" element={<div>Specimen</div>} />
        <Route path="/orders/:orderId" element={<div>Order</div>} />
        <Route
          path="/work-queues/items/:workItemId"
          element={<div>Work item</div>}
        />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const table = () => screen.getByRole("table");
const bodyRows = () => within(table()).getAllByRole("row").slice(1);

describe("results registry — route & shell", () => {
  it("renders at /results via AppRoutes with exactly one h1", async () => {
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
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("shows a visible (not tooltip/footer) demonstration-data notice", () => {
    renderResults();
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent(
      /not diagnostic results, medical advice, or clinically validated reference data/i,
    );
  });

  it("shows the summary and a captioned table", () => {
    renderResults();
    expect(screen.getByText("56 results")).toBeInTheDocument(); // summary lead
    expect(screen.getByText(/flagged/)).toBeInTheDocument();
    expect(
      within(table()).getByText("Results registry", { selector: "caption" }),
    ).toBeTruthy();
  });
});

describe("results registry — values, interpretation, ranges", () => {
  it("renders numeric, textual, and qualitative stored values", () => {
    // Numeric (search by a known numeric result id).
    renderResults("/results?q=RES-DEMO-000001");
    expect(bodyRows()).toHaveLength(1);
    // stored numeric value 2.1 mIU/L is shown verbatim
    const raw = DEMO_DATASET.results.find((r) => r.id === "RES-DEMO-000001")!;
    expect(
      within(table()).getByText(String(raw.value.value), { exact: false }),
    ).toBeInTheDocument();
  });

  it("qualitative value renders its stored label", () => {
    const qual = DEMO_DATASET.results.find(
      (r) => r.value.kind === "qualitative",
    )!;
    renderResults(`/results?q=${qual.id}`);
    expect(bodyRows()).toHaveLength(1);
    expect(
      within(bodyRows()[0]!).getAllByText(String(qual.value.value), {
        exact: false,
      }).length,
    ).toBeGreaterThan(0);
  });

  it("critical interpretation shows a non-color textual label", () => {
    renderResults("/results?interpretation=critical-high");
    expect(bodyRows().length).toBeGreaterThan(0);
    expect(
      within(table()).getAllByText(/Critical high/i).length,
    ).toBeGreaterThan(0);
  });

  it("shows a stored range or an explicit withheld message", () => {
    // A result with no stored range → withheld.
    const noRange = DEMO_DATASET.results.find((r) => !r.referenceRangeId)!;
    renderResults(`/results?q=${noRange.id}`);
    expect(
      within(table()).getByText("Reference range not displayed"),
    ).toBeInTheDocument();
  });
});

describe("results registry — links, filters, URL", () => {
  it("links specimen, order, and work item to their detail routes", async () => {
    const user = userEvent.setup();
    renderResults("/results?q=RES-DEMO-000017");
    const row = bodyRows()[0]!;
    expect(
      within(row).getByRole("link", { name: /View specimen ACC-DEMO-/ }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/specimens\/SPC-DEMO-/));
    expect(
      within(row).getByRole("link", { name: /View order/ }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/orders\//));
    const wi = within(row).getByRole("link", {
      name: /View work item WRK-DEMO-/,
    });
    expect(wi).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/work-queues\/items\/WRK-DEMO-/),
    );
    await user.click(wi);
    expect(screen.getByText("Work item")).toBeInTheDocument();
  });

  it("restores filters from the URL and falls back on invalid values", () => {
    const { unmount } = renderResults(
      "/results?status=released&interpretation=normal&kind=numeric",
    );
    expect(screen.getByLabelText("Result status")).toHaveValue("released");
    expect(screen.getByLabelText("Interpretation")).toHaveValue("normal");
    expect(screen.getByLabelText("Value kind")).toHaveValue("numeric");
    unmount();
    renderResults("/results?status=NONSENSE");
    expect(screen.getByLabelText("Result status")).toHaveValue("all");
  });

  it("select pushes to the URL; Clear filters preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderResults("/results?keep=1");
    await user.selectOptions(
      screen.getByLabelText("Interpretation"),
      "critical-high",
    );
    expect(loc()).toContain("interpretation=critical-high");
    expect(loc()).toContain("keep=1");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("interpretation=");
    expect(loc()).toContain("keep=1");
  });

  it("filtered-empty state is distinct and clearable", async () => {
    const user = userEvent.setup();
    renderResults();
    await user.type(
      screen.getByLabelText("Search results"),
      "zzz-no-match-xyz",
    );
    expect(
      await screen.findByText("No results match these filters"),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.queryByText("No results match these filters"),
    ).not.toBeInTheDocument();
  });

  it("source-empty state renders when there are no results", () => {
    render(
      <MemoryRouter initialEntries={["/results"]}>
        <Routes>
          <Route
            path="/results"
            element={
              <ResultsPage
                buildModel={() => ({
                  rows: [],
                  departments: [{ id: "d", name: "Dept" }],
                  meta: {
                    organizationName: "O",
                    facilityName: "F",
                    dataContextLabel: "Fictional demonstration data",
                    timezone: "America/Chicago",
                  },
                })}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("No results available")).toBeInTheDocument();
  });

  it("renders a safe model-error state (no stack trace)", () => {
    render(
      <MemoryRouter initialEntries={["/results"]}>
        <Routes>
          <Route
            path="/results"
            element={
              <ResultsPage
                buildModel={() => {
                  throw new ResultsListModelError("boom internal");
                }}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("Results are unavailable")).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });
});

describe("results registry — table behavior", () => {
  it("paginates with a default page size of 10 and resets on filter", async () => {
    const user = userEvent.setup();
    renderResults();
    expect(bodyRows()).toHaveLength(10);
    await user.click(screen.getByRole("button", { name: "Next page" }));
    const firstOnP2 = within(bodyRows()[0]!).getAllByText(/RES-DEMO-/)[0]!
      .textContent;
    await user.selectOptions(screen.getByLabelText("Value kind"), "numeric");
    // filter change resets to page one
    expect(
      within(bodyRows()[0]!).getAllByText(/RES-DEMO-/)[0]!.textContent,
    ).not.toBe(firstOnP2);
  });

  it("sorts numeric values numerically (not lexically)", async () => {
    const user = userEvent.setup();
    renderResults("/results?kind=numeric");
    await user.click(within(table()).getByRole("button", { name: /Value/ }));
    const numbers = bodyRows().map((r) => {
      const rid = within(r).getAllByText(/RES-DEMO-/)[0]!.textContent!;
      const raw = DEMO_DATASET.results.find((x) => x.id === rid)!;
      return Number(raw.value.value);
    });
    const asc = [...numbers].sort((a, b) => a - b);
    expect(numbers).toEqual(asc); // ascending numeric, e.g. 2.1 before 13.5
  });

  it("Result / Value / Interpretation / Workflow status are pinned (not hideable)", async () => {
    const user = userEvent.setup();
    renderResults();
    await user.click(screen.getByRole("button", { name: /Columns/i }));
    for (const pinned of [
      "Result",
      "Value",
      "Interpretation",
      "Workflow status",
    ])
      expect(
        screen.queryByRole("menuitemcheckbox", { name: pinned }),
      ).not.toBeInTheDocument();
    // A hideable column is offered.
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Patient" }),
    ).toBeInTheDocument();
  });
});

describe("results registry — safety & truthfulness", () => {
  it("exposes no workflow actions, no sensitive fields; no network/storage", () => {
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    renderResults();
    for (const name of [
      /verify/i,
      /release/i,
      /amend/i,
      /acknowledge/i,
      /enter result/i,
      /^edit$/i,
      /^print$/i,
      /^send$/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    const body = document.body.textContent ?? "";
    // No sensitive patient fields. ("diagnostic" legitimately appears in the
    // safety disclaimer's negation "not diagnostic results".)
    expect(body).not.toMatch(
      /Date of birth|Administrative sex|\bMRN\b|Diagnosis of/i,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});
