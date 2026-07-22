import * as React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge, Tabs, TabPanel } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { CatalogSummary } from "./CatalogSummary.js";
import { CatalogFilterBar } from "./CatalogFilterBar.js";
import { TestCatalogTable } from "./TestCatalogTable.js";
import { TestDetailPanel } from "./TestDetailPanel.js";
import { TestPanelBrowser } from "./TestPanelBrowser.js";
import {
  buildDemoCatalogModel,
  applyCatalogFilters,
  countActiveCatalogFilters,
  parseCatalogFilters,
  parseCatalogView,
  parseSelectedTest,
  serializeCatalogFilters,
  summarizeCatalog,
  RESULT_KIND_LABELS,
} from "../model/index.js";
import type {
  CatalogFilters,
  CatalogModel,
  CatalogView,
  ResultKind,
} from "../model/types.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The filter params this screen owns (cleared by "Clear all", view preserved). */
const FILTER_PARAM_KEYS = ["q", "department", "resultKind"] as const;

/** Concise, sensitive-free summary of the active filters. */
function summarizeActiveCatalogFilters(
  filters: CatalogFilters,
  departmentName: string | undefined,
): string {
  const parts: string[] = [];
  if (filters.search.trim() !== "")
    parts.push(`Search: "${filters.search.trim()}"`);
  if (filters.department !== "all")
    parts.push(`Department: ${departmentName ?? filters.department}`);
  if (filters.resultKind !== "all")
    parts.push(
      `Result type: ${RESULT_KIND_LABELS[filters.resultKind as ResultKind]}`,
    );
  return parts.join(" · ");
}

function CatalogContent({ model }: { model: CatalogModel }) {
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Orders", href: "/orders" },
    { label: "Test catalog", current: true },
  ]);

  const [searchParams, setSearchParams] = useSearchParams();

  const validDepartmentIds = React.useMemo(
    () => new Set(model.departments.map((d) => d.id)),
    [model.departments],
  );
  const validTestIds = React.useMemo(
    () => new Set(model.tests.map((t) => t.testDefinitionId)),
    [model.tests],
  );

  // The URL is the single source of truth for view, filters, and selection.
  const view: CatalogView = parseCatalogView(searchParams.get("view"));
  const filters = React.useMemo(
    () => parseCatalogFilters(searchParams, validDepartmentIds),
    [searchParams, validDepartmentIds],
  );
  const selectedTestId = parseSelectedTest(
    searchParams.get("test"),
    view,
    validTestIds,
  );

  const setView = React.useCallback(
    (next: CatalogView) => {
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        if (next === "tests") p.delete("view");
        else {
          p.set("view", next);
          p.delete("test"); // selection is a Tests-view concern only
        }
        return p;
      });
    },
    [setSearchParams],
  );

  const setFilters = React.useCallback(
    (next: CatalogFilters, opts?: { replace?: boolean }) => {
      const serialized = serializeCatalogFilters(next);
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          for (const key of FILTER_PARAM_KEYS) p.delete(key); // preserve view/test/others
          for (const [k, v] of Object.entries(serialized)) p.set(k, v);
          return p;
        },
        { replace: opts?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  const clearAll = React.useCallback(
    () => setFilters({ search: "", department: "all", resultKind: "all" }),
    [setFilters],
  );

  const justSelectedRef = React.useRef(false);
  const detailHeadingRef = React.useRef<HTMLHeadingElement>(null);

  const selectTest = React.useCallback(
    (testDefinitionId: string) => {
      justSelectedRef.current = true;
      setSearchParams((prev) => {
        const p = new URLSearchParams(prev);
        p.set("test", testDefinitionId);
        return p;
      });
    },
    [setSearchParams],
  );

  const clearTest = React.useCallback(() => {
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      p.delete("test");
      return p;
    });
  }, [setSearchParams]);

  // Move focus to the detail heading only on a user-initiated selection.
  React.useEffect(() => {
    if (selectedTestId && justSelectedRef.current) {
      detailHeadingRef.current?.focus();
    }
    justSelectedRef.current = false;
  }, [selectedTestId]);

  const filteredTests = React.useMemo(
    () => applyCatalogFilters(model.tests, filters),
    [model.tests, filters],
  );
  const activeCount = countActiveCatalogFilters(filters);
  const summary = summarizeCatalog(
    model,
    filteredTests.length,
    activeCount > 0,
  );
  const selectedTest =
    model.tests.find((t) => t.testDefinitionId === selectedTestId) ?? null;
  const departmentName = model.departments.find(
    (d) => d.id === filters.department,
  )?.name;
  const resetSignal = JSON.stringify(serializeCatalogFilters(filters));

  const tabs = [
    {
      value: "tests" as const,
      label: "Tests",
      badge: String(model.meta.totalTests),
    },
    {
      value: "panels" as const,
      label: "Panels",
      badge: String(model.meta.totalPanels),
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <Link to="/orders" className={BACK_LINK}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to orders
        </Link>
        <PageHeader
          eyebrow="Orders"
          title="Test catalog"
          description="Browse the fictional Northstar catalog: test definitions, panels, specimen requirements and reference-range presentation. Read-only — nothing here is configured or saved."
          status={
            <Badge tone="brand" withDot>
              {model.meta.dataContextLabel}
            </Badge>
          }
          className="pb-0"
        />
        <p className="text-sm font-medium text-warning">
          Not clinical reference data.
        </p>
      </div>

      <CatalogSummary summary={summary} />

      <Tabs
        idBase="catalog"
        label="Catalog views"
        tabs={tabs}
        value={view}
        onValueChange={setView}
      />

      <TabPanel idBase="catalog" value="tests" active={view === "tests"}>
        <div className="flex flex-col gap-5">
          <CatalogFilterBar
            filters={filters}
            onChange={setFilters}
            onClearAll={clearAll}
            departments={model.departments}
            activeCount={activeCount}
            activeSummary={summarizeActiveCatalogFilters(
              filters,
              departmentName,
            )}
            resultCount={`${filteredTests.length} of ${model.meta.totalTests} tests`}
          />
          <TestCatalogTable
            rows={filteredTests}
            isFiltered={activeCount > 0}
            resetSignal={resetSignal}
            onClearFilters={clearAll}
            onSelect={selectTest}
            selectedId={selectedTestId}
          />
          <TestDetailPanel
            test={selectedTest}
            onClear={clearTest}
            headingRef={detailHeadingRef}
          />
        </div>
      </TabPanel>

      <TabPanel idBase="catalog" value="panels" active={view === "panels"}>
        <TestPanelBrowser panels={model.panels} />
      </TabPanel>
    </div>
  );
}

/** Catches a model-construction failure — safe, stack-free. */
class CatalogErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col gap-4">
          <div className="rounded-card border border-border bg-surface">
            <ErrorState
              title="Test catalog is unavailable"
              description="The catalog could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/orders" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to orders
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface TestCatalogPageProps {
  /** Builds the catalog model. Defaults to the demo adapter. Injectable for tests. */
  buildModel?: () => CatalogModel;
}

/**
 * Test Catalog Browser route (`/orders/test-catalog`). A read-only browser over
 * the fictional catalog — tests, panels, and reference-range presentation. The
 * model is built once at this boundary; view/filter/selection state lives in the
 * URL. Nothing is configured, ordered, or persisted.
 */
export function TestCatalogPage({
  buildModel = buildDemoCatalogModel,
}: TestCatalogPageProps = {}) {
  return (
    <CatalogErrorBoundary>
      <CatalogBuilder buildModel={buildModel} />
    </CatalogErrorBoundary>
  );
}

/** Separate child so a throw during model build is caught by the boundary. */
function CatalogBuilder({ buildModel }: { buildModel: () => CatalogModel }) {
  const model = React.useMemo(() => buildModel(), [buildModel]);
  return <CatalogContent model={model} />;
}
