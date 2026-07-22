import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  DataTable,
  SearchField,
  SelectFilter,
  ActiveFilterSummary,
  EmptyState,
  ErrorState,
  LoadingState,
  TableSkeleton,
  type ColumnDef,
} from "./index.js";

interface Row {
  id: string;
  name: string;
  dept: string;
  count: number;
}

const ROWS: Row[] = [
  { id: "1", name: "Charlie", dept: "Hematology", count: 3 },
  { id: "2", name: "Alpha", dept: "Chemistry", count: 7 },
  { id: "3", name: "Echo", dept: "Hematology", count: 1 },
  { id: "4", name: "Bravo", dept: "Chemistry", count: 5 },
  { id: "5", name: "Delta", dept: "Microbiology", count: 2 },
  { id: "6", name: "Foxtrot", dept: "Immunology", count: 9 },
  { id: "7", name: "Golf", dept: "Hematology", count: 4 },
  { id: "8", name: "Hotel", dept: "Chemistry", count: 6 },
];

const COLUMNS: ColumnDef<Row>[] = [
  { accessorKey: "name", header: "Name", enableHiding: false },
  { accessorKey: "dept", header: "Department" },
  {
    accessorKey: "count",
    header: "Count",
    enableSorting: false,
    meta: { align: "right" },
  },
];

function renderTable(
  props: Partial<React.ComponentProps<typeof DataTable<Row>>> = {},
) {
  return render(
    <DataTable<Row>
      data={ROWS}
      columns={COLUMNS}
      getRowId={(r) => r.id}
      caption="People"
      initialPageSize={3}
      pageSizeOptions={[3, 5, 10]}
      {...props}
    />,
  );
}

describe("DataTable rendering", () => {
  it("renders headers and rows", () => {
    renderTable({ enablePagination: false });
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Department")).toBeInTheDocument();
    expect(screen.getByText("Charlie")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(ROWS.length + 1); // + header
  });

  it("exposes an accessible name via caption", () => {
    renderTable({ enablePagination: false });
    expect(screen.getByRole("table", { name: "People" })).toBeInTheDocument();
  });

  it("does not mutate the input data", () => {
    const snapshot = ROWS.map((r) => r.id).join(",");
    renderTable({ enablePagination: false });
    expect(ROWS.map((r) => r.id).join(",")).toBe(snapshot);
  });
});

describe("sorting", () => {
  it("sorts ascending then descending and sets aria-sort", async () => {
    const user = userEvent.setup();
    renderTable({ enablePagination: false });
    const button = screen.getByRole("button", { name: /Sort by Name/ });
    const th = () => screen.getByRole("columnheader", { name: /Name/ });

    expect(th()).toHaveAttribute("aria-sort", "none");
    await user.click(button);
    expect(th()).toHaveAttribute("aria-sort", "ascending");
    // First body row is alphabetically first.
    let cells = within(screen.getAllByRole("row")[1]!).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("Alpha");

    await user.click(screen.getByRole("button", { name: /Name/ }));
    expect(th()).toHaveAttribute("aria-sort", "descending");
    cells = within(screen.getAllByRole("row")[1]!).getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("Hotel");
  });

  it("does not render a sort button for unsortable columns", () => {
    renderTable({ enablePagination: false });
    expect(screen.getByText("Count")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Sort by Count/ })).toBeNull();
  });
});

describe("pagination", () => {
  it("changes pages and reports the visible range and total", async () => {
    const user = userEvent.setup();
    renderTable();
    expect(screen.getByText("1–3")).toBeInTheDocument();
    expect(screen.getByText(String(ROWS.length))).toBeInTheDocument(); // total
    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByText("4–6")).toBeInTheDocument();
  });

  it("disables boundary controls appropriately", async () => {
    const user = userEvent.setup();
    renderTable();
    expect(screen.getByRole("button", { name: "First page" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Previous page" }),
    ).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Last page" }));
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Last page" })).toBeDisabled();
  });

  it("handles a page-size change safely", async () => {
    const user = userEvent.setup();
    renderTable();
    await user.selectOptions(screen.getByLabelText("Rows per page"), "5");
    expect(screen.getByText("1–5")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(5 + 1);
  });
});

describe("column visibility", () => {
  it("lists only hideable columns and toggles one", async () => {
    const user = userEvent.setup();
    renderTable({ enableColumnVisibility: true, enablePagination: false });
    await user.click(screen.getByRole("button", { name: "Toggle columns" }));
    // Name is enableHiding:false → not listed; Department + Count are.
    expect(screen.queryByRole("menuitemcheckbox", { name: "Name" })).toBeNull();
    const dept = screen.getByRole("menuitemcheckbox", { name: "Department" });
    expect(dept).toHaveAttribute("aria-checked", "true");
    await user.click(dept);
    expect(
      screen.queryByRole("columnheader", { name: /Department/ }),
    ).toBeNull();
  });
});

describe("DataTable states", () => {
  it("renders the empty (no records) state", () => {
    renderTable({
      data: [],
      isFiltered: false,
      emptyState: <EmptyState title="No records yet" />,
    });
    expect(screen.getByText("No records yet")).toBeInTheDocument();
  });

  it("renders a distinct filtered-empty state", () => {
    renderTable({
      data: [],
      isFiltered: true,
      emptyState: <EmptyState title="No records yet" />,
      filteredEmptyState: <EmptyState title="No results match these filters" />,
    });
    expect(
      screen.getByText("No results match these filters"),
    ).toBeInTheDocument();
    expect(screen.queryByText("No records yet")).toBeNull();
  });

  it("renders an accessible loading state", () => {
    renderTable({ loading: true });
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
  });

  it("renders an error state", () => {
    renderTable({ error: <ErrorState title="Load failed" /> });
    expect(screen.getByText("Load failed")).toBeInTheDocument();
  });
});

describe("SearchField", () => {
  it("is labeled and clears with the button (restoring focus)", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [v, setV] = React.useState("blood");
      return <SearchField label="Find" value={v} onChange={setV} />;
    }
    render(<Harness />);
    const input = screen.getByRole("searchbox", { name: "Find" });
    expect(input).toHaveValue("blood");
    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
  });

  it("clears on Escape when focused and non-empty", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SearchField label="Find" value="x" onChange={onChange} />);
    await user.type(
      screen.getByRole("searchbox", { name: "Find" }),
      "{Escape}",
    );
    expect(onChange).toHaveBeenCalledWith("");
  });
});

describe("SelectFilter", () => {
  it("associates its label with the control", () => {
    render(
      <SelectFilter
        label="Department"
        value="all"
        onChange={() => {}}
        allOption={{ value: "all", label: "All" }}
        options={[{ value: "hem", label: "Hematology" }]}
      />,
    );
    expect(screen.getByLabelText("Department")).toBeInstanceOf(
      HTMLSelectElement,
    );
  });
});

describe("ActiveFilterSummary", () => {
  it("communicates the active count and clears all", async () => {
    const user = userEvent.setup();
    const onClearAll = vi.fn();
    render(
      <ActiveFilterSummary
        count={2}
        summary="Dept: Hematology"
        onClearAll={onClearAll}
      />,
    );
    expect(screen.getByText("2 filters active")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Clear all/ }));
    expect(onClearAll).toHaveBeenCalled();
  });

  it("renders nothing when no filters are active", () => {
    const { container } = render(<ActiveFilterSummary count={0} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("ErrorState / LoadingState", () => {
  it("only renders retry when a handler is provided", () => {
    const { rerender } = render(<ErrorState title="Nope" />);
    expect(screen.queryByRole("button", { name: /try again/i })).toBeNull();
    rerender(<ErrorState title="Nope" onRetry={() => {}} />);
    expect(
      screen.getByRole("button", { name: /try again/i }),
    ).toBeInTheDocument();
  });

  it("LoadingState exposes accessible text", () => {
    render(<LoadingState label="Loading records…" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading records…");
  });
});

describe("TableSkeleton", () => {
  it("is deterministic, aria-hidden, and respects reduced motion", () => {
    const a = render(<TableSkeleton rows={4} columns={3} />);
    const htmlA = a.container.innerHTML;
    a.unmount();
    const b = render(<TableSkeleton rows={4} columns={3} />);
    expect(b.container.innerHTML).toBe(htmlA);
    expect(b.container.firstElementChild).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(b.container.innerHTML).toContain("motion-reduce:animate-none");
  });
});
