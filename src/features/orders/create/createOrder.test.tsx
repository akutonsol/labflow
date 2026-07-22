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
import { BreadcrumbProvider } from "../../../app/breadcrumbs/BreadcrumbProvider.js";
import { Breadcrumbs } from "../../../components/layout/Breadcrumbs/Breadcrumbs.js";
import { CreateOrderPage } from "./components/CreateOrderPage.js";
import { OrdersPage } from "../list/components/OrdersPage.js";
import { buildDemoCreateOrderOptions } from "./model/index.js";
import { DEMO_DATASET } from "../../../data/index.js";

const OPT = buildDemoCreateOrderOptions();
const CLIENT = OPT.clients[0]!;
const PROVIDER = OPT.providers.find((p) => p.clientId === CLIENT.id)!;
const OTHER_PROVIDER = OPT.providers.find((p) => p.clientId !== CLIENT.id)!;
const PATIENT = OPT.patients[0]!;
const SITE = OPT.collectionSites[0]!;
const GLU = OPT.testDefinitions.find((t) => t.code === "GLU")!;

function LocationProbe() {
  const loc = useLocation();
  return <output data-testid="loc">{loc.pathname + loc.search}</output>;
}

function renderCreate() {
  return render(
    <BreadcrumbProvider>
      <MemoryRouter initialEntries={["/orders/new"]}>
        <Breadcrumbs />
        <Routes>
          <Route path="/orders/new" element={<CreateOrderPage />} />
          <Route path="/orders" element={<div>Orders list page</div>} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </BreadcrumbProvider>,
  );
}
const loc = () => screen.getByTestId("loc").textContent ?? "";

/** The selected-count line renders "<n> tests selected" split across nodes. */
function expectSelectedCount(n: number) {
  const label = `${n} ${n === 1 ? "test" : "tests"} selected`;
  expect(
    screen.getByText(
      (_, node) =>
        node?.tagName === "P" &&
        (node.textContent ?? "").replace(/\s+/g, " ").trim() === label,
    ),
  ).toBeInTheDocument();
}

async function fillStep1(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText("Patient"), PATIENT.id);
  await user.selectOptions(screen.getByLabelText("Client"), CLIENT.id);
  await user.selectOptions(
    screen.getByLabelText("Referring provider"),
    PROVIDER.id,
  );
  await user.selectOptions(screen.getByLabelText("Collection site"), SITE.id);
}
async function toStep2(user: ReturnType<typeof userEvent.setup>) {
  await fillStep1(user);
  await user.click(screen.getByRole("button", { name: "Next" }));
}
async function toReview(user: ReturnType<typeof userEvent.setup>) {
  await toStep2(user);
  await user.click(screen.getByRole("checkbox", { name: /Glucose/ }));
  await user.click(screen.getByRole("button", { name: "Next" })); // -> step 3
  await user.click(screen.getByRole("button", { name: "Next" })); // -> review
}

describe("create order route", () => {
  it("18. /orders/new lazily renders the workflow", async () => {
    render(
      <ThemeModeProvider>
        <MemoryRouter initialEntries={["/orders/new"]}>
          <AppRoutes />
        </MemoryRouter>
      </ThemeModeProvider>,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Create order" }),
    ).toBeInTheDocument();
  });
});

describe("create order workflow", () => {
  it("19/20/21. one form + one h1, no-save notice, step 1 current", () => {
    const { container } = renderCreate();
    expect(container.querySelectorAll("form")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText(/no order will be saved/i)).toBeInTheDocument();
    expect(
      screen.getByText("Patient & client").closest("[aria-current]"),
    ).toHaveAttribute("aria-current", "step");
  });

  it("22/23. Next on invalid Step 1 shows errors and focuses the first invalid field", async () => {
    const user = userEvent.setup();
    renderCreate();
    await user.click(screen.getByRole("button", { name: "Next" }));
    const alert = await screen.findByRole("alert");
    // The message appears in the summary and inline on the field.
    expect(within(alert).getByText("Select a patient.")).toBeInTheDocument();
    expect(screen.getByLabelText("Patient")).toHaveFocus();
    // Still on step 1 (Tests heading not shown).
    expect(screen.queryByText(/Step 2 of 4/)).not.toBeInTheDocument();
  });

  it("24/25. client change filters providers and clears an incompatible provider", async () => {
    const user = userEvent.setup();
    renderCreate();
    await user.selectOptions(screen.getByLabelText("Client"), CLIENT.id);
    const providerSelect = screen.getByLabelText(
      "Referring provider",
    ) as HTMLSelectElement;
    // Only this client's providers are offered.
    const values = [...providerSelect.options]
      .map((o) => o.value)
      .filter(Boolean);
    expect(
      values.every(
        (v) => OPT.providers.find((p) => p.id === v)?.clientId === CLIENT.id,
      ),
    ).toBe(true);
    await user.selectOptions(providerSelect, PROVIDER.id);
    expect(providerSelect.value).toBe(PROVIDER.id);
    // Switch to the other provider's client → the selected provider is cleared.
    await user.selectOptions(
      screen.getByLabelText("Client"),
      OTHER_PROVIDER.clientId,
    );
    expect(
      (screen.getByLabelText("Referring provider") as HTMLSelectElement).value,
    ).toBe("");
  });

  it("26/27/28. valid Step 1 advances; Back retains values; future steps are not clickable early", async () => {
    const user = userEvent.setup();
    renderCreate();
    // Review step is not a button before it is reached.
    expect(screen.getByText("Review").closest("button")).toBeNull();
    await toStep2(user);
    expect(screen.getByText(/Step 2 of 4: Tests/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText(/Step 1 of 4/)).toBeInTheDocument();
    expect((screen.getByLabelText("Patient") as HTMLSelectElement).value).toBe(
      PATIENT.id,
    );
  });

  it("29/30/31/32/33/34/35. test selection: search, filter, panel, remove, persist, clear, require", async () => {
    const user = userEvent.setup();
    renderCreate();
    await toStep2(user);
    // 35: no tests → Next blocked
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(
      (await screen.findAllByText("Select at least one test.")).length,
    ).toBeGreaterThan(0);
    // 31: panel shortcut adds member tests (CBC = 4) without duplicates
    await user.click(
      screen.getByRole("button", { name: /Complete Blood Count/ }),
    );
    expectSelectedCount(4);
    await user.click(
      screen.getByRole("button", { name: /Complete Blood Count/ }),
    );
    expectSelectedCount(4); // still 4, no dup
    // 29: search narrows the list
    await user.type(screen.getByLabelText("Search tests"), "glucose");
    expect(
      screen.getByRole("checkbox", { name: /Glucose/ }),
    ).toBeInTheDocument();
    // 33: selection persists across filters (still 4 selected)
    expectSelectedCount(4);
    // 32: remove one selected test via its chip
    await user.click(screen.getAllByRole("button", { name: /^Remove / })[0]!);
    expectSelectedCount(3);
    // 34: clear all
    await user.click(
      screen.getByRole("button", { name: "Clear selected tests" }),
    );
    expectSelectedCount(0);
  });

  it("30. department filter narrows the catalog", async () => {
    const user = userEvent.setup();
    renderCreate();
    await toStep2(user);
    const before = screen.getAllByRole("checkbox").length;
    await user.selectOptions(
      screen.getByLabelText("Department"),
      OPT.departments.find((d) => d.name === "Hematology")!.id,
    );
    expect(screen.getAllByRole("checkbox").length).toBeLessThan(before);
  });

  it("36/37. collection defaults are deterministic and counters update", async () => {
    const user = userEvent.setup();
    renderCreate();
    await toStep2(user);
    await user.click(screen.getByRole("checkbox", { name: /Glucose/ }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(
      (screen.getByLabelText("Requested collection date") as HTMLInputElement)
        .value,
    ).toBe("2026-07-21");
    expect(
      (screen.getByLabelText("Requested collection time") as HTMLInputElement)
        .value,
    ).toBe("09:30");
    await user.type(screen.getByLabelText(/Clinical note/), "Fasting.");
    expect(screen.getByText("8 / 280")).toBeInTheDocument();
  });

  it("38/39/40/41/43/44. review, complete, honest completion, restart, return", async () => {
    const user = userEvent.setup();
    renderCreate();
    await toReview(user);
    expect(screen.getByText(/Step 4 of 4: Review/)).toBeInTheDocument();
    expect(screen.getByText(PATIENT.displayName)).toBeInTheDocument();
    expect(screen.getByText(new RegExp(GLU.name))).toBeInTheDocument();
    // 39/40: complete → honest completion
    await user.click(
      screen.getByRole("button", { name: "Complete demonstration" }),
    );
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Order demonstration complete",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/No order was saved/)).toBeInTheDocument();
    // 41: no fake order id
    expect(document.body.textContent).not.toMatch(/ORD-DEMO-\d|NSD-\d/);
    // 43: start another → back to step 1, cleared
    await user.click(
      screen.getByRole("button", { name: "Start another demonstration" }),
    );
    expect(screen.getByText(/Step 1 of 4/)).toBeInTheDocument();
    expect((screen.getByLabelText("Patient") as HTMLSelectElement).value).toBe(
      "",
    );
  });

  it("44. return to orders navigates to /orders", async () => {
    const user = userEvent.setup();
    renderCreate();
    await toReview(user);
    await user.click(
      screen.getByRole("button", { name: "Complete demonstration" }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Return to orders" }),
    );
    expect(loc()).toBe("/orders");
  });

  it("46. breadcrumb trail is Orders (link) › Create order (current)", async () => {
    renderCreate();
    const nav = await screen.findByRole("navigation", { name: "Breadcrumb" });
    expect(within(nav).getByRole("link", { name: "Orders" })).toHaveAttribute(
      "href",
      "/orders",
    );
    expect(within(nav).getByText("Create order")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("42/47/48/49. no persistence, no network, no storage, list stays 28", async () => {
    const fetchSpy = vi.fn();
    (globalThis as { fetch?: unknown }).fetch = fetchSpy;
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const user = userEvent.setup();
    renderCreate();
    await toReview(user);
    await user.click(
      screen.getByRole("button", { name: "Complete demonstration" }),
    );
    await screen.findByRole("heading", {
      level: 1,
      name: "Order demonstration complete",
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(DEMO_DATASET.orders.length).toBe(28);
    setItem.mockRestore();
  });
});

describe("orders list integration", () => {
  it("45. Orders page header links to /orders/new", () => {
    render(
      <MemoryRouter>
        <OrdersPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: /Create order/ })).toHaveAttribute(
      "href",
      "/orders/new",
    );
  });
});

describe("create order boundaries (source scan)", () => {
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

  it("50/51/52. only adapter reaches data; only schema imports zod; no dashboard/detail internals", () => {
    const offenders: string[] = [];
    for (const file of walk(DIR)) {
      if (file.endsWith("createOrderModel.test.ts")) continue;
      const src = readFileSync(file, "utf8");
      const isAdapter = file.endsWith("demoAdapter.ts");
      const isSchema = file.endsWith("formSchema.ts");
      // Parse each import statement so type-only imports (erased, no runtime
      // weight) can be exempted from the runtime-boundary checks.
      for (const m of src.matchAll(
        /import\s+(type\s+)?[^;]*?from\s+["']([^"']+)["']/g,
      )) {
        const typeOnly = Boolean(m[1]);
        const spec = m[2]!;
        const componentData = spec.includes("components/data");
        // Only the adapter may reach the demo data / repositories / fixtures.
        if (
          !isAdapter &&
          !componentData &&
          !typeOnly &&
          /(\/data\/(index|dataset)|\/repositories\/|\/fixtures\/)/.test(spec)
        )
          offenders.push(`${file}: data ${spec}`);
        // Zod is a value import; only the schema factory may pull it.
        if (spec === "zod" && !isSchema) offenders.push(`${file}: zod`);
        // Zod domain schemas are values; a type-only domain import (entity
        // types) is fine because it is erased at build time.
        if (
          !typeOnly &&
          (/\/(schemas|classificationSchemas)(\.js)?$/.test(spec) ||
            /domain\/index/.test(spec))
        )
          offenders.push(`${file}: domain schema ${spec}`);
        if (/operations-dashboard|orders\/detail/.test(spec))
          offenders.push(`${file}: cross-feature ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
