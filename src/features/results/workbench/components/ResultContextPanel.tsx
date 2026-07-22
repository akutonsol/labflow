import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { DescriptionList } from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  SpecimenIntegrityBadge,
  ResultInterpretationBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
  LaboratoryValue,
} from "../../../../components/display/index.js";
import type { ResultWorkbenchModel } from "../model/types.js";

const LINK =
  "rounded-sm text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const NOT_RECORDED = <span className="text-fg-subtle">Not recorded</span>;

/**
 * Read-only context for the workbench: the work item's stored relationships, a
 * safely-displayable reference range (or an explicit withheld message), and — when
 * present — the **stored fictional result** baseline. Privacy-conscious: a
 * fictional patient display name + demo id only (no DOB/sex/MRN/contact/diagnosis).
 * Nothing here is editable; the draft below is entirely separate.
 */
export function ResultContextPanel({ model }: { model: ResultWorkbenchModel }) {
  const { context, existingResult } = model;
  const time = (v: string | null) =>
    v ? <DateTimeText value={v} mode="datetime" size="sm" /> : NOT_RECORDED;

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-label="Work item context"
        className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 sm:p-6"
      >
        <h2 className="text-sm font-semibold text-fg">Work item context</h2>
        <DescriptionList
          columns={2}
          items={[
            { term: "Work item", children: context.workItemId },
            {
              term: "Work status",
              children: (
                <WorkflowStatusBadge
                  workflow="workItem"
                  status={context.workItemStatus}
                />
              ),
            },
            {
              term: "Test",
              children: (
                <span className="flex items-center gap-2">
                  <EntityIdentifier value={context.testCode} size="sm" />
                  <span>{context.testName}</span>
                </span>
              ),
            },
            {
              term: "Specimen",
              children: (
                <Link
                  to={`/specimens/${context.specimenId}`}
                  className={LINK}
                  aria-label={`View specimen ${context.accessionNumber}`}
                >
                  {context.accessionNumber}
                </Link>
              ),
            },
            {
              term: "Order",
              children: (
                <Link
                  to={`/orders/${context.orderId}`}
                  className={LINK}
                  aria-label={`View order ${context.orderNumber}`}
                >
                  {context.orderNumber}
                </Link>
              ),
            },
            {
              term: "Patient",
              children: (
                <span className="flex flex-col">
                  <span>{context.patientDisplayName}</span>
                  <EntityIdentifier value={context.demoPatientId} size="sm" />
                </span>
              ),
            },
            {
              term: "Specimen type",
              children: (
                <span className="flex items-center gap-2">
                  <span>{context.specimenTypeLabel}</span>
                  <SpecimenIntegrityBadge integrity={context.integrity} />
                </span>
              ),
            },
            {
              term: "Department / facility",
              children: `${context.departmentName} · ${context.facilityName}`,
            },
            {
              term: "Assigned equipment",
              children: context.equipmentName ? (
                <span className="flex items-center gap-2">
                  <span>{context.equipmentName}</span>
                  {context.equipmentStatus ? (
                    <WorkflowStatusBadge
                      workflow="equipment"
                      status={context.equipmentStatus}
                    />
                  ) : null}
                </span>
              ) : (
                <span className="text-fg-subtle">Unassigned</span>
              ),
            },
            {
              term: "Operational exception",
              children: context.operationalExceptionLabel ?? undefined,
            },
          ]}
        />

        {/* Reference context — stored + neutral only, otherwise a plain reason. */}
        <div className="border-t border-divider pt-3">
          {context.referenceRangeDisplay ? (
            <p className="text-sm text-fg">
              <span className="text-fg-subtle">Reference range: </span>
              {context.referenceRangeDisplay}
            </p>
          ) : (
            <p className="text-sm text-fg-subtle">
              Reference range not displayed because the demonstration does not
              project the demographic context needed to select it safely.
            </p>
          )}
        </div>
      </section>

      {/* Stored fictional result baseline — clearly separated, read-only. */}
      {existingResult ? (
        <section
          aria-label="Stored fictional result"
          className="flex flex-col gap-3 rounded-card border border-border bg-surface-raised p-5 sm:p-6"
        >
          <div className="flex items-center gap-2">
            <Lock
              className="size-4 shrink-0 text-fg-subtle"
              aria-hidden="true"
            />
            <h2 className="text-sm font-semibold text-fg">
              Stored fictional result
            </h2>
          </div>
          <DescriptionList
            columns={2}
            items={[
              { term: "Result id", children: existingResult.resultId },
              {
                term: "Value",
                children: (
                  <LaboratoryValue
                    value={existingResult.value}
                    unit={existingResult.valueUnit ?? undefined}
                    size="sm"
                  />
                ),
              },
              {
                term: "Interpretation",
                children: (
                  <ResultInterpretationBadge
                    interpretation={existingResult.interpretation}
                  />
                ),
              },
              {
                term: "Workflow status",
                children: (
                  <WorkflowStatusBadge
                    workflow="result"
                    status={existingResult.status}
                  />
                ),
              },
              { term: "Entered", children: time(existingResult.enteredAt) },
              { term: "Verified", children: time(existingResult.verifiedAt) },
              { term: "Released", children: time(existingResult.releasedAt) },
            ]}
          />
          <p className="text-xs text-fg-subtle">
            Changes in the draft below do not modify this stored demonstration
            record.
          </p>
        </section>
      ) : (
        <section
          aria-label="Stored fictional result"
          className="rounded-card border border-dashed border-border bg-surface p-5 text-sm text-fg-muted sm:p-6"
        >
          No result is currently included for this fictional work item.
        </section>
      )}
    </div>
  );
}
