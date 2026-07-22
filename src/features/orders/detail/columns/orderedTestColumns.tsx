import type { ColumnDef } from "../../../../components/data/index.js";
import {
  PriorityBadge,
  WorkflowStatusBadge,
  ResultInterpretationBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import type { OrderTestRow } from "../model/types.js";

const dash = <span className="text-fg-subtle">—</span>;

/**
 * Columns for an order's ordered tests. Read-only, no links to unimplemented
 * routes, no clickable rows. Result status/interpretation appear as stored
 * context only — never a value, entry, or review control.
 */
export const orderedTestColumns: ColumnDef<OrderTestRow>[] = [
  {
    accessorKey: "name",
    header: "Test",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="text-fg">{row.original.name}</span>
        <span className="text-xs text-fg-subtle">{row.original.code}</span>
      </span>
    ),
    meta: { minWidth: "12rem" },
  },
  {
    accessorKey: "departmentName",
    header: "Department",
    cell: ({ row }) => (
      <span className="text-fg-muted">{row.original.departmentName}</span>
    ),
  },
  {
    accessorKey: "priority",
    header: "Priority",
    cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <WorkflowStatusBadge workflow="workItem" status={row.original.status} />
    ),
  },
  {
    accessorKey: "accessionNumber",
    header: "Specimen",
    cell: ({ row }) =>
      row.original.accessionNumber ? (
        <EntityIdentifier value={row.original.accessionNumber} size="sm" />
      ) : (
        dash
      ),
  },
  {
    accessorKey: "workItemId",
    header: "Work item",
    cell: ({ row }) =>
      row.original.workItemId ? (
        <EntityIdentifier value={row.original.workItemId} size="sm" />
      ) : (
        dash
      ),
  },
  {
    accessorKey: "resultStatus",
    header: "Result",
    cell: ({ row }) =>
      row.original.resultStatus ? (
        <span className="flex flex-wrap items-center gap-1.5">
          <WorkflowStatusBadge
            workflow="result"
            status={row.original.resultStatus}
            size="sm"
          />
          {row.original.resultInterpretation &&
          row.original.resultInterpretation !== "normal" &&
          row.original.resultInterpretation !== "not-applicable" ? (
            <ResultInterpretationBadge
              interpretation={row.original.resultInterpretation}
              size="sm"
            />
          ) : null}
        </span>
      ) : (
        dash
      ),
    meta: { minWidth: "9rem" },
  },
  {
    accessorKey: "targetCompletionAt",
    header: "Target",
    cell: ({ row }) =>
      row.original.targetCompletionAt ? (
        <DateTimeText
          value={row.original.targetCompletionAt}
          mode="datetime"
          size="sm"
        />
      ) : (
        dash
      ),
    meta: { minWidth: "9rem" },
  },
];
