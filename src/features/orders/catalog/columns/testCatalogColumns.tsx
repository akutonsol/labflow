import type { ColumnDef } from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import type { CatalogTestRow } from "../model/types.js";

/** Format a fictional turnaround target. Clearly a target, not a standard. */
function formatTurnaround(minutes: number): string {
  if (minutes % 60 === 0) {
    const h = minutes / 60;
    return `${h} h`;
  }
  if (minutes > 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h} h ${m} min`;
  }
  return `${minutes} min`;
}

export interface TestCatalogColumnOptions {
  /** Open the in-page detail panel for a test. */
  onSelect: (testDefinitionId: string) => void;
  /** The currently selected test id (for row/action context), if any. */
  selectedId: string | null;
}

/**
 * Columns for the Test Catalog table. Cells compose shared display primitives.
 * Rows are **not** clickable; the only per-row action is an explicit
 * "View details" button (no edit/configure/delete). Turnaround is a fictional
 * target. Reference-range and panel cells show counts/labels, never clinical
 * interpretation.
 */
export function buildTestCatalogColumns({
  onSelect,
  selectedId,
}: TestCatalogColumnOptions): ColumnDef<CatalogTestRow>[] {
  return [
    {
      accessorKey: "name",
      header: "Test",
      enableHiding: false, // essential
      cell: ({ row }) => (
        <span className="flex min-w-0 flex-col">
          <span className="flex items-center gap-2">
            <EntityIdentifier value={row.original.code} size="sm" />
            <span className="truncate font-medium text-fg">
              {row.original.name}
            </span>
          </span>
          {row.original.shortName !== row.original.name ? (
            <span className="truncate text-xs text-fg-subtle">
              {row.original.shortName}
            </span>
          ) : null}
        </span>
      ),
      meta: { visibilityLabel: "Test", minWidth: "14rem" },
    },
    {
      accessorKey: "departmentName",
      header: "Department",
      cell: ({ row }) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-fg">
            {row.original.departmentName}
          </span>
          <span className="text-xs text-fg-subtle">
            {row.original.departmentCode}
          </span>
        </span>
      ),
      meta: { visibilityLabel: "Department", minWidth: "10rem" },
    },
    {
      id: "specimen",
      accessorFn: (row) => row.specimenSummary,
      header: "Specimen",
      enableSorting: false,
      cell: ({ row }) => (
        <span className="text-sm text-fg">{row.original.specimenSummary}</span>
      ),
      meta: { visibilityLabel: "Specimen", minWidth: "9rem" },
    },
    {
      accessorKey: "resultKindLabel",
      header: "Result type",
      cell: ({ row }) => (
        <span className="text-sm text-fg">{row.original.resultKindLabel}</span>
      ),
      meta: { visibilityLabel: "Result type" },
    },
    {
      id: "unit",
      accessorFn: (row) => row.defaultUnit ?? "",
      header: "Unit",
      enableSorting: false,
      cell: ({ row }) => (
        <span className="text-sm tabular-nums text-fg">
          {row.original.defaultUnit ?? "—"}
        </span>
      ),
      meta: { visibilityLabel: "Unit" },
    },
    {
      id: "turnaround",
      accessorFn: (row) => row.turnaroundTargetMinutes,
      header: "Turnaround target",
      cell: ({ row }) => (
        <span className="text-sm tabular-nums text-fg">
          {formatTurnaround(row.original.turnaroundTargetMinutes)}
        </span>
      ),
      meta: { visibilityLabel: "Turnaround target", align: "right" },
    },
    {
      id: "referenceRanges",
      accessorFn: (row) => row.referenceRanges.length,
      header: "Reference ranges",
      cell: ({ row }) => {
        const n = row.original.referenceRanges.length;
        return n === 0 ? (
          <span className="text-sm text-fg-subtle">None configured</span>
        ) : (
          <span className="text-sm tabular-nums text-fg">
            {n} {n === 1 ? "range" : "ranges"}
          </span>
        );
      },
      meta: { visibilityLabel: "Reference ranges" },
    },
    {
      id: "panels",
      accessorFn: (row) => row.panelMemberships.map((p) => p.code).join(" "),
      header: "Panels",
      enableSorting: false,
      cell: ({ row }) => {
        const panels = row.original.panelMemberships;
        return panels.length === 0 ? (
          <span className="text-sm text-fg-subtle">Not in a panel</span>
        ) : (
          <span className="flex flex-wrap gap-1">
            {panels.map((p) => (
              <span
                key={p.id}
                className="rounded-pill bg-surface-sunken px-2 py-0.5 text-xs text-fg-muted"
                title={p.name}
              >
                {p.code}
              </span>
            ))}
          </span>
        );
      },
      meta: { visibilityLabel: "Panels", minWidth: "9rem" },
    },
    {
      id: "details",
      header: "Details",
      enableSorting: false,
      enableHiding: false,
      cell: ({ row }) => {
        const selected = row.original.testDefinitionId === selectedId;
        return (
          <Button
            variant={selected ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={selected}
            aria-label={`View details for ${row.original.name}`}
            onClick={() => onSelect(row.original.testDefinitionId)}
          >
            {selected ? "Viewing" : "View details"}
          </Button>
        );
      },
      meta: { visibilityLabel: "Details", align: "right" },
    },
  ];
}
