import * as React from "react";
import { Inbox, SearchX } from "lucide-react";
import {
  DataTable,
  FilterBar,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
  EmptyState,
  ErrorState,
  type ColumnDef,
} from "../components/data/index.js";
import {
  WorkflowStatusBadge,
  PriorityBadge,
} from "../components/status/index.js";
import type { SpecimenStatus, OrderPriority } from "../domain/definitions.js";

/** Small LOCAL, typed preview dataset — not the Northstar fixtures/repositories. */
interface DemoRow {
  id: string;
  code: string;
  department: string;
  status: SpecimenStatus;
  priority: OrderPriority;
  tests: number;
}

const ROWS: readonly DemoRow[] = [
  {
    id: "r01",
    code: "PRV-0001",
    department: "Hematology",
    status: "accessioned",
    priority: "routine",
    tests: 4,
  },
  {
    id: "r02",
    code: "PRV-0002",
    department: "Clinical Chemistry",
    status: "in-processing",
    priority: "urgent",
    tests: 6,
  },
  {
    id: "r03",
    code: "PRV-0003",
    department: "Microbiology",
    status: "received",
    priority: "routine",
    tests: 2,
  },
  {
    id: "r04",
    code: "PRV-0004",
    department: "Hematology",
    status: "completed",
    priority: "routine",
    tests: 4,
  },
  {
    id: "r05",
    code: "PRV-0005",
    department: "Immunology",
    status: "rejected",
    priority: "stat",
    tests: 3,
  },
  {
    id: "r06",
    code: "PRV-0006",
    department: "Clinical Chemistry",
    status: "in-processing",
    priority: "routine",
    tests: 5,
  },
  {
    id: "r07",
    code: "PRV-0007",
    department: "Molecular Diagnostics",
    status: "collected",
    priority: "urgent",
    tests: 2,
  },
  {
    id: "r08",
    code: "PRV-0008",
    department: "Hematology",
    status: "completed",
    priority: "routine",
    tests: 4,
  },
  {
    id: "r09",
    code: "PRV-0009",
    department: "Histopathology",
    status: "in-processing",
    priority: "routine",
    tests: 1,
  },
  {
    id: "r10",
    code: "PRV-0010",
    department: "Clinical Chemistry",
    status: "accessioned",
    priority: "stat",
    tests: 4,
  },
  {
    id: "r11",
    code: "PRV-0011",
    department: "Microbiology",
    status: "expected",
    priority: "routine",
    tests: 2,
  },
  {
    id: "r12",
    code: "PRV-0012",
    department: "Immunology",
    status: "completed",
    priority: "routine",
    tests: 2,
  },
  {
    id: "r13",
    code: "PRV-0013",
    department: "Hematology",
    status: "received",
    priority: "urgent",
    tests: 4,
  },
  {
    id: "r14",
    code: "PRV-0014",
    department: "Clinical Chemistry",
    status: "in-processing",
    priority: "routine",
    tests: 6,
  },
];

const COLUMNS: ColumnDef<DemoRow>[] = [
  {
    accessorKey: "code",
    header: "Sample",
    enableHiding: false,
    cell: ({ getValue }) => (
      <span className="font-numeric tabular-nums">{getValue<string>()}</span>
    ),
  },
  {
    accessorKey: "department",
    header: "Department",
    meta: { visibilityLabel: "Department" },
  },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ getValue }) => (
      <WorkflowStatusBadge
        workflow="specimen"
        status={getValue<SpecimenStatus>()}
        size="sm"
      />
    ),
  },
  {
    accessorKey: "priority",
    header: "Priority",
    cell: ({ getValue }) => (
      <PriorityBadge priority={getValue<OrderPriority>()} size="sm" />
    ),
  },
  {
    accessorKey: "tests",
    header: "Tests",
    meta: { align: "right", visibilityLabel: "Tests" },
    cell: ({ getValue }) => (
      <span className="tabular-nums">{getValue<number>()}</span>
    ),
  },
];

const DEPARTMENTS = [...new Set(ROWS.map((r) => r.department))].sort();

type DemoState = "interactive" | "loading" | "error" | "empty";

export function DataDisplayPreview() {
  const [search, setSearch] = React.useState("");
  const [department, setDepartment] = React.useState("all");
  const [demoState, setDemoState] = React.useState<DemoState>("interactive");

  const filtered = ROWS.filter(
    (r) =>
      (department === "all" || r.department === department) &&
      (search.trim() === "" ||
        `${r.code} ${r.department}`
          .toLowerCase()
          .includes(search.toLowerCase())),
  );

  const activeCount =
    (search.trim() !== "" ? 1 : 0) + (department !== "all" ? 1 : 0);
  const isFiltered = activeCount > 0;
  const clearAll = () => {
    setSearch("");
    setDepartment("all");
  };

  const toolbar = (
    <FilterBar
      search={
        <SearchField
          label="Search samples"
          value={search}
          onChange={setSearch}
          placeholder="Search samples…"
          resultCount={`${filtered.length} of ${ROWS.length} samples`}
        />
      }
      filters={
        <SelectFilter
          label="Department"
          value={department}
          onChange={setDepartment}
          allOption={{ value: "all", label: "All departments" }}
          options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
        />
      }
      activeSummary={
        <ActiveFilterSummary
          count={activeCount}
          summary={
            [
              search.trim() && `“${search.trim()}”`,
              department !== "all" && department,
            ]
              .filter(Boolean)
              .join(" · ") || undefined
          }
          onClearAll={clearAll}
        />
      }
    />
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex max-w-xs flex-col gap-1">
        <SelectFilter
          label="Preview state"
          value={demoState}
          onChange={(v) => setDemoState(v as DemoState)}
          options={[
            { value: "interactive", label: "Interactive table" },
            { value: "loading", label: "Loading" },
            { value: "error", label: "Error" },
            { value: "empty", label: "No records" },
          ]}
        />
      </div>

      <DataTable<DemoRow>
        data={demoState === "empty" ? [] : filtered}
        columns={COLUMNS}
        getRowId={(row) => row.id}
        caption="Sample preview data"
        toolbar={demoState === "interactive" ? toolbar : undefined}
        enableColumnVisibility
        initialSorting={[{ id: "code", desc: false }]}
        initialPageSize={10}
        pageSizeOptions={[5, 10, 25]}
        loading={demoState === "loading"}
        error={
          demoState === "error" ? (
            <ErrorState
              variant="compact"
              description="This sample list couldn't be loaded."
              reference="DEMO-500"
              onRetry={() => setDemoState("interactive")}
            />
          ) : undefined
        }
        isFiltered={isFiltered}
        emptyState={
          <EmptyState
            variant="compact"
            icon={Inbox}
            title="No records yet"
            description="Samples will appear here once they exist."
          />
        }
        filteredEmptyState={
          <EmptyState
            variant="compact"
            icon={SearchX}
            title="No results match these filters"
            description="Try a different search or clear the filters."
          />
        }
      />
    </div>
  );
}
