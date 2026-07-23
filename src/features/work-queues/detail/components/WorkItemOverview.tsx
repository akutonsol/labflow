import { Link } from "react-router-dom";
import { DescriptionList } from "../../../../components/ui/index.js";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import type { WorkItemDetailModel } from "../model/types.js";

const NOT_RECORDED = <span className="text-fg-subtle">Not recorded</span>;
const UNASSIGNED = <span className="text-fg-subtle">Unassigned</span>;

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-fg">{title}</h2>
      {children}
    </section>
  );
}

/**
 * Overview tab — restrained sections (work item, ordered test, assignment,
 * routing) over stored facts only. No elapsed time, lateness, SLA, turnaround,
 * utilization, queue-health, or staff-performance is derived. Assignment is a
 * stored operational relationship, shown read-only — never a performed/authorized
 * claim.
 */
export function WorkItemOverview({ model }: { model: WorkItemDetailModel }) {
  const { core, orderedTest, assignment, routing } = model;
  const time = (v: string | null) =>
    v ? <DateTimeText value={v} mode="datetime" size="sm" /> : NOT_RECORDED;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Section title="Work item">
        <DescriptionList
          columns={2}
          items={[
            { term: "Work item id", children: core.workItemId },
            {
              term: "Status",
              children: (
                <WorkflowStatusBadge workflow="workItem" status={core.status} />
              ),
            },
            { term: "Queued", children: time(core.queuedAt) },
            { term: "Started", children: time(core.startedAt) },
            { term: "Completed", children: time(core.completedAt) },
            {
              term: "Target completion",
              children: time(core.targetCompletionAt),
            },
            {
              term: "Operational exception",
              children: core.operationalExceptionLabel ?? undefined,
            },
            {
              term: "Hold reason",
              children: core.holdReason ?? undefined,
            },
          ]}
        />
      </Section>

      <Section title="Ordered test">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Test",
              children: (
                <span className="flex items-center gap-2">
                  <EntityIdentifier value={model.identity.testCode} size="sm" />
                  <span>{orderedTest.name}</span>
                </span>
              ),
            },
            { term: "Ordered test id", children: orderedTest.orderedTestId },
            {
              term: "Ordered-test status",
              children: (
                <WorkflowStatusBadge
                  workflow="workItem"
                  status={orderedTest.status}
                />
              ),
            },
            { term: "Department", children: orderedTest.departmentName },
          ]}
        />
      </Section>

      <Section title="Assignment">
        <p className="text-xs text-fg-subtle">
          Stored, read-only assignment relationships from the fictional dataset
          — not a record of who performed, authorized, or currently owns this
          work.
        </p>
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Assigned staff in the fictional dataset",
              children: assignment.staffName ? (
                <span className="flex flex-col">
                  <span>{assignment.staffName}</span>
                  {assignment.staffRoleLabel ? (
                    <span className="text-xs text-fg-subtle">
                      {assignment.staffRoleLabel}
                    </span>
                  ) : null}
                </span>
              ) : (
                UNASSIGNED
              ),
            },
            {
              term: "Assigned equipment",
              children: assignment.equipmentName ? (
                <span className="flex flex-col gap-1">
                  {assignment.equipmentId ? (
                    <Link
                      to={`/equipment/${assignment.equipmentId}`}
                      className="w-fit rounded-sm underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`View ${assignment.equipmentName} equipment detail`}
                    >
                      {assignment.equipmentName}
                    </Link>
                  ) : (
                    <span>{assignment.equipmentName}</span>
                  )}
                  {assignment.equipmentModel ? (
                    <span className="text-xs text-fg-subtle">
                      {assignment.equipmentModel}
                    </span>
                  ) : null}
                  {assignment.equipmentStatus ? (
                    <WorkflowStatusBadge
                      workflow="equipment"
                      status={assignment.equipmentStatus}
                    />
                  ) : null}
                </span>
              ) : (
                UNASSIGNED
              ),
            },
          ]}
        />
      </Section>

      <Section title="Routing">
        <DescriptionList
          columns={2}
          items={[
            { term: "Facility", children: routing.facilityName },
            {
              term: "Department",
              children: `${routing.departmentName} (${routing.departmentCode})`,
            },
            {
              term: "Collection site",
              children: `${routing.collectionSiteName} (${routing.collectionSiteCode})`,
            },
          ]}
        />
      </Section>
    </div>
  );
}
