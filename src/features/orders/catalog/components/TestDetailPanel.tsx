import type { Ref } from "react";
import { Search, X } from "lucide-react";
import {
  DescriptionList,
  Badge,
  Button,
} from "../../../../components/ui/index.js";
import { EntityIdentifier } from "../../../../components/display/index.js";
import { ReferenceRangeList } from "./ReferenceRangeList.js";
import type { CatalogTestRow } from "../model/types.js";

export interface TestDetailPanelProps {
  /** The selected test, or null for the instructional empty state. */
  test: CatalogTestRow | null;
  /** Clears the selection (removes `?test`). */
  onClear: () => void;
  /** Heading ref so the page can move focus here on selection. */
  headingRef?: Ref<HTMLHeadingElement>;
}

/** Turnaround formatting mirrors the table's contextual, fictional target. */
function formatTurnaround(minutes: number): string {
  if (minutes % 60 === 0) return `${minutes / 60} h`;
  if (minutes > 60) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return `${minutes} min`;
}

/**
 * In-page test detail — a section (not a modal/drawer). With no selection it
 * shows a restrained instruction; with a selection it presents stored catalog
 * fields and reference ranges via semantic DescriptionList / list markup. It
 * performs **no** interpretation, comparison, criticality, recommendation, or
 * configuration, and shows no patient data.
 */
export function TestDetailPanel({
  test,
  onClear,
  headingRef,
}: TestDetailPanelProps) {
  if (!test) {
    return (
      <section
        aria-label="Test details"
        className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border bg-surface px-6 py-10 text-center"
      >
        <Search className="size-5 text-fg-subtle" aria-hidden="true" />
        <p className="text-sm text-fg-muted">
          Select a test to view catalog details.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label={`Catalog details for ${test.name}`}
      className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <EntityIdentifier value={test.code} size="sm" />
            <Badge tone={test.active ? "success" : "warning"} withDot>
              {test.active ? "Active" : "Inactive"}
            </Badge>
          </div>
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="text-lg font-semibold text-fg focus-visible:outline-none"
          >
            {test.name}
          </h3>
          {test.shortName !== test.name ? (
            <p className="text-sm text-fg-muted">{test.shortName}</p>
          ) : null}
        </div>
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X className="size-4" aria-hidden="true" />
          Clear
        </Button>
      </div>

      <DescriptionList
        columns={2}
        items={[
          {
            term: "Department",
            children: `${test.departmentName} (${test.departmentCode})`,
          },
          { term: "Specimen requirements", children: test.specimenSummary },
          { term: "Result type", children: test.resultKindLabel },
          { term: "Default unit", children: test.defaultUnit ?? "—" },
          {
            term: "Turnaround target",
            children: `${formatTurnaround(test.turnaroundTargetMinutes)} (fictional target)`,
          },
          {
            term: "Panel memberships",
            children:
              test.panelMemberships.length === 0
                ? "Not in a panel"
                : test.panelMemberships
                    .map((p) => `${p.name} (${p.code})`)
                    .join(", "),
          },
        ]}
      />

      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-semibold text-fg">
          Reference ranges
          <span className="ml-2 font-numeric tabular-nums text-fg-muted">
            {test.referenceRanges.length}
          </span>
        </h4>
        <ReferenceRangeList ranges={test.referenceRanges} />
      </div>

      <p className="rounded-control border border-border bg-surface-sunken px-3 py-2 text-xs text-fg-muted">
        Fictional demonstration catalog — not clinical reference data. Values
        are for presentation only and are never compared against a result or
        used to determine normal, abnormal, or critical status.
      </p>
    </section>
  );
}
