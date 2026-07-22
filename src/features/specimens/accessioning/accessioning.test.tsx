/// <reference types="node" />
import { describe, it, expect, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { ThemeModeProvider } from "../../../theme-mode/ThemeModeProvider.js";
import { AppRoutes } from "../../../app/router/AppRoutes.js";
import { AccessioningPage } from "./components/AccessioningPage.js";
import { buildDemoAccessioningModel } from "./model/index.js";
import type { AccessioningModel } from "./model/types.js";
import { DEMO_DATASET } from "../../../data/index.js";

const MODEL = buildDemoAccessioningModel();
const READY = MODEL.rows.find((r) => r.eligible)!; // SPC-DEMO-000003 (received)
const INCOMING = MODEL.rows.find((r) => r.queueGroup === "incoming")!; // collected
const OTHER = MODEL.rows.find((r) => r.queueGroup === "other")!;

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function renderAcc(
  entry = "/specimens/accessioning",
  model?: AccessioningModel,
) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route
          path="/specimens/accessioning"
          element={
            <AccessioningPage buildModel={model ? () => model : undefined} />
          }
        />
        <Route path="/specimens" element={<div>Specimen list stub</div>} />
        <Route path="/orders/:orderId" element={<div>Order detail stub</div>} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";
const selectQueue = (
  user: ReturnType<typeof userEvent.setup>,
  accession: string,
) =>
  user.click(
    screen.getByRole("button", {
      name: new RegExp(`Select specimen ${accession}`),
    }),
  );

describe("accessioning route", () => {
  it("lazily renders one h1 at /specimens/accessioning", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/specimens/accessioning"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Accessioning workspace",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not update specimen records/),
    ).toBeInTheDocument();
  });
});

describe("accessioning workspace", () => {
  it("one h1, ready queue, and the presentation-only notice", () => {
    renderAcc();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // Ready group heading + both ready items shown.
    expect(
      screen.getByRole("heading", { name: /Ready for demonstration/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: new RegExp(`Select specimen ${READY.accessionNumber}`),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not update specimen records/),
    ).toBeInTheDocument();
  });

  it("selecting a specimen updates the panel and the URL", async () => {
    const user = userEvent.setup();
    renderAcc();
    await selectQueue(user, READY.accessionNumber);
    expect(loc()).toContain(`specimen=${READY.specimenId}`);
    const panel = screen.getByRole("region", {
      name: new RegExp(`Selected specimen ${READY.accessionNumber}`),
    });
    expect(
      within(panel).getByText("Ready for accessioning demonstration"),
    ).toBeInTheDocument();
  });

  it("restores a valid selection from the URL; invalid falls back", () => {
    renderAcc(`/specimens/accessioning?specimen=${READY.specimenId}`);
    expect(
      screen.getByRole("region", {
        name: new RegExp(`Selected specimen ${READY.accessionNumber}`),
      }),
    ).toBeInTheDocument();
    // Invalid id → empty panel.
    renderAcc("/specimens/accessioning?specimen=SPC-DEMO-NOPE");
    expect(
      screen.getAllByText("Select a specimen from the queue to review it.")
        .length,
    ).toBeGreaterThan(0);
  });

  it("filters restore from URL, change the URL, and clear preserves unrelated params", async () => {
    const user = userEvent.setup();
    renderAcc("/specimens/accessioning?queue=ready&tab=keep");
    expect(screen.getByLabelText("Queue")).toHaveValue("ready");
    await user.selectOptions(screen.getByLabelText("Priority"), "stat");
    expect(loc()).toContain("priority=stat");
    await user.click(screen.getByRole("button", { name: /Clear all filters/ }));
    expect(loc()).not.toContain("queue=");
    expect(loc()).not.toContain("priority=");
    expect(loc()).toContain("tab=keep");
  });

  it("received specimen enables the form; collected + other are unavailable", async () => {
    const user = userEvent.setup();
    renderAcc();
    await selectQueue(user, READY.accessionNumber);
    expect(screen.getByLabelText("Destination department")).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Review demonstration" }),
    ).toBeInTheDocument();

    await selectQueue(user, INCOMING.accessionNumber);
    expect(screen.getByText(/Incoming — not yet received/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Review demonstration" }),
    ).not.toBeInTheDocument();

    await selectQueue(user, OTHER.accessionNumber);
    expect(screen.getByText(/Demonstration unavailable/)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Complete demonstration" }),
    ).not.toBeInTheDocument();
  });

  it("validation blocks review, shows an error summary, and moves focus", async () => {
    const user = userEvent.setup();
    renderAcc(`/specimens/accessioning?specimen=${READY.specimenId}`);
    await user.click(
      screen.getByRole("button", { name: "Review demonstration" }),
    );
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(
      screen.getAllByText(/Confirm you reviewed the destination and tests/)
        .length,
    ).toBeGreaterThan(0);
    // Focus moved to the acknowledgment checkbox (first invalid field).
    expect(screen.getByRole("checkbox")).toHaveFocus();
    // Still on the form (no review content yet).
    expect(
      screen.queryByText(/Nothing here will be saved/),
    ).not.toBeInTheDocument();
  });

  it("review shows the summary; completion states nothing was saved; return resets", async () => {
    const user = userEvent.setup();
    renderAcc(`/specimens/accessioning?specimen=${READY.specimenId}`);
    await user.click(screen.getByRole("checkbox")); // acknowledge
    await user.click(
      screen.getByRole("button", { name: "Review demonstration" }),
    );
    // Review content
    expect(screen.getByText(/Nothing here will be saved/)).toBeInTheDocument();
    expect(screen.getAllByText(READY.orderNumber).length).toBeGreaterThan(0);
    // Complete
    await user.click(
      screen.getByRole("button", { name: "Complete demonstration" }),
    );
    expect(
      await screen.findByText(
        /No specimen record was changed, no accession number was created, no label was printed, and no network request was made\./,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Demonstration complete" }),
    ).toBeInTheDocument();
    // Return resets to the form stage.
    await user.click(
      screen.getByRole("button", { name: "Return to workspace" }),
    );
    expect(
      screen.getByRole("button", { name: "Review demonstration" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("the order links to its detail route", async () => {
    const user = userEvent.setup();
    renderAcc();
    await selectQueue(user, READY.accessionNumber);
    const link = screen.getByRole("link", {
      name: `View order ${READY.orderNumber}`,
    });
    expect(link).toHaveAttribute("href", `/orders/${READY.orderId}`);
  });

  it("renders a safe model-error state", () => {
    render(
      <MemoryRouter initialEntries={["/specimens/accessioning"]}>
        <Routes>
          <Route
            path="/specimens/accessioning"
            element={
              <AccessioningPage
                buildModel={() => {
                  throw new Error("boom internal");
                }}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(
      screen.getByText("Accessioning workspace is unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
  });

  it("renders a source-empty queue", () => {
    const empty: AccessioningModel = {
      rows: [],
      departments: [],
      groups: { ready: 0, incoming: 0, other: 0, total: 0 },
      meta: {
        organizationName: "Northstar",
        facilityName: "NCL",
        dataContextLabel: "Fictional demonstration data",
        timezone: "America/Chicago",
      },
    };
    renderAcc("/specimens/accessioning", empty);
    expect(screen.getByText("No specimens available")).toBeInTheDocument();
  });

  it("exposes no unauthorized controls and no patient-sensitive fields", () => {
    renderAcc(`/specimens/accessioning?specimen=${READY.specimenId}`);
    for (const name of [
      /accession specimen/i,
      /^save$/i,
      /^submit$/i,
      /^accept$/i,
      /complete accessioning/i,
      /print label/i,
      /scan/i,
      /create aliquot/i,
      /reject/i,
      /recollect/i,
      /barcode/i,
    ])
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(
      /Date of birth|Administrative sex|\bMRN\b|Insurance|Diagnosis/i,
    );
  });
});

describe("accessioning truthfulness (behavioral)", () => {
  it("changes nothing: dataset, status, accession, counts, fetch, storage", async () => {
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const snapshot = JSON.stringify(DEMO_DATASET);

    const user = userEvent.setup();
    renderAcc(`/specimens/accessioning?specimen=${READY.specimenId}`);
    // Interact with the form, review, and complete.
    await user.selectOptions(
      screen.getByLabelText("Destination department"),
      MODEL.departments.find((d) => d.id !== READY.departmentId)!.id,
    );
    await user.type(
      screen.getByLabelText(/Handling note/),
      "Demo handling note.",
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(
      screen.getByRole("button", { name: "Review demonstration" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Complete demonstration" }),
    );
    await screen.findByText(/No specimen record was changed/);

    // Dataset is byte-identical.
    expect(JSON.stringify(DEMO_DATASET)).toBe(snapshot);
    // The specimen is unchanged.
    const spec = DEMO_DATASET.specimens.find((s) => s.id === READY.specimenId)!;
    expect(spec.status).toBe("received");
    expect(spec.accessionNumber).toBe(READY.accessionNumber);
    // Counts unchanged.
    expect(DEMO_DATASET.specimens.length).toBe(36);
    expect(DEMO_DATASET.orders.length).toBe(28);
    // No network, no storage writes.
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    // Every accession number shown is a real stored one (none fabricated).
    const realAcc = new Set(
      DEMO_DATASET.specimens.map((s) => s.accessionNumber),
    );
    const shownAcc = [
      ...(document.body.textContent ?? "").matchAll(/ACC-DEMO-\d{6}/g),
    ].map((m) => m[0]);
    expect(shownAcc.length).toBeGreaterThan(0);
    expect(shownAcc.every((a) => realAcc.has(a))).toBe(true);
    setItem.mockRestore();
  });

  it("non-received specimens cannot complete the workflow", async () => {
    const user = userEvent.setup();
    renderAcc(`/specimens/accessioning?specimen=${INCOMING.specimenId}`);
    expect(
      screen.queryByRole("button", { name: "Review demonstration" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Complete demonstration" }),
    ).not.toBeInTheDocument();
    // Selecting an "other" specimen also offers no completion.
    await selectQueue(user, OTHER.accessionNumber);
    expect(
      screen.queryByRole("button", { name: "Complete demonstration" }),
    ).not.toBeInTheDocument();
  });
});

describe("accessioning boundaries (source scan)", () => {
  const DIR = dirname(fileURLToPath(import.meta.url));
  function walk(dir: string): string[] {
    const out: string[] = [];
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) out.push(...walk(p));
      else if (/\.tsx?$/.test(e.name) && !e.name.endsWith(".test.tsx"))
        out.push(p);
    }
    return out;
  }

  it("only adapter reaches data; no zod; no schema/cross-feature imports", () => {
    const offenders: string[] = [];
    for (const file of walk(DIR)) {
      if (file.endsWith("accessioningModel.test.ts")) continue;
      const src = readFileSync(file, "utf8");
      const isAdapter = file.endsWith("demoAdapter.ts");
      for (const m of src.matchAll(
        /import\s+(type\s+)?[^;]*?from\s+["']([^"']+)["']/g,
      )) {
        const typeOnly = Boolean(m[1]);
        const spec = m[2]!;
        const componentData = spec.includes("components/data");
        if (
          !isAdapter &&
          !componentData &&
          !typeOnly &&
          /(\/data\/(index|dataset)|\/repositories\/|\/fixtures\/)/.test(spec)
        )
          offenders.push(`${file}: data ${spec}`);
        if (spec === "zod") offenders.push(`${file}: zod`);
        if (
          !typeOnly &&
          (/\/(schemas|classificationSchemas)(\.js)?$/.test(spec) ||
            /domain\/index/.test(spec))
        )
          offenders.push(`${file}: domain schema ${spec}`);
        if (
          /operations-dashboard|orders\/(detail|create|catalog)\/|specimens\/list\//.test(
            spec,
          )
        )
          offenders.push(`${file}: cross-feature ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
