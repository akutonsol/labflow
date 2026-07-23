import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Inbox, Lock } from "lucide-react";
import { DescriptionList, Button } from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  ResultInterpretationBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
  LaboratoryValue,
} from "../../../../components/display/index.js";
import {
  FormErrorSummary,
  type FormErrorSummaryItem,
} from "../../../../components/forms/index.js";
import { CriticalAcknowledgmentForm } from "./CriticalAcknowledgmentForm.js";
import { CriticalAcknowledgmentReview } from "./CriticalAcknowledgmentReview.js";
import { CriticalAcknowledgmentCompletion } from "./CriticalAcknowledgmentCompletion.js";
import {
  ACK_FIELD_IDS,
  emptyAcknowledgmentDraft,
  validateAcknowledgmentDraft,
  type AcknowledgmentDraft,
  type AcknowledgmentField,
} from "../model/index.js";
import type { CriticalResultRow } from "../model/types.js";

const LINK =
  "rounded-sm text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const NOT_RECORDED = <span className="text-fg-subtle">Not recorded</span>;

type Stage = "form" | "review" | "complete";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-divider pt-5">
      <h3 className="text-sm font-semibold text-fg">{title}</h3>
      {children}
    </div>
  );
}

/** Empty instruction when nothing is selected. */
function EmptyPanel() {
  return (
    <section
      aria-label="Selected critical result"
      className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border bg-surface px-6 py-12 text-center"
    >
      <Inbox className="size-5 text-fg-subtle" aria-hidden="true" />
      <p className="text-sm text-fg-muted">
        Select a critical result from the list to review it.
      </p>
    </section>
  );
}

export interface CriticalResultPanelProps {
  row: CriticalResultRow | null;
}

/**
 * The selected critical-result detail panel + a local, **non-persistent**
 * acknowledgment demonstration (form → review → completion). Everything above the
 * demonstration is read-only stored context; the demonstration acknowledges,
 * notifies, records, and persists nothing. The stored critical interpretation is
 * shown as a flag, never calculated. Acknowledgment state is "not represented" in
 * the dataset — never "unacknowledged".
 */
export function CriticalResultPanel({ row }: CriticalResultPanelProps) {
  const navigate = useNavigate();
  const [stage, setStage] = React.useState<Stage>("form");
  const [draft, setDraft] = React.useState<AcknowledgmentDraft>(
    emptyAcknowledgmentDraft,
  );
  const [showErrors, setShowErrors] = React.useState(false);
  const summaryRef = React.useRef<HTMLDivElement>(null);
  const completionHeadingRef = React.useRef<HTMLHeadingElement>(null);

  const errors = React.useMemo(
    () => validateAcknowledgmentDraft(draft),
    [draft],
  );
  const errorFor = (field: AcknowledgmentField) =>
    showErrors ? errors.find((e) => e.field === field)?.message : undefined;

  React.useEffect(() => {
    if (stage === "complete") completionHeadingRef.current?.focus();
  }, [stage]);

  if (!row) return <EmptyPanel />;

  const time = (v: string | null) =>
    v ? <DateTimeText value={v} mode="datetime" size="sm" /> : NOT_RECORDED;

  const onChange = <K extends keyof AcknowledgmentDraft>(
    field: K,
    value: AcknowledgmentDraft[K],
  ) => setDraft((d) => ({ ...d, [field]: value }));

  const goReview = () => {
    if (errors.length > 0) {
      setShowErrors(true);
      const first = errors[0]!.field;
      const el = document.getElementById(ACK_FIELD_IDS[first]);
      if (el) el.focus();
      else summaryRef.current?.focus();
      return;
    }
    setStage("review");
  };

  const restart = () => {
    setDraft(emptyAcknowledgmentDraft());
    setShowErrors(false);
    setStage("form");
  };

  const summaryItems: FormErrorSummaryItem[] = showErrors
    ? errors.map((e) => ({
        message: e.message,
        fieldId: ACK_FIELD_IDS[e.field],
      }))
    : [];

  return (
    <section
      aria-label={`Critical result ${row.resultId}`}
      className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 shadow-sm sm:p-6"
    >
      {/* A. Result */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <EntityIdentifier value={row.resultId} />
            <ResultInterpretationBadge interpretation={row.interpretation} />
          </div>
          <WorkflowStatusBadge workflow="result" status={row.status} />
        </div>
        <div className="text-lg">
          <LaboratoryValue
            value={row.value}
            unit={row.valueUnit ?? undefined}
          />
        </div>
        <Link
          to={`/results/reports/${row.orderId}`}
          className={`${LINK} w-fit`}
        >
          View report preview
        </Link>
        <DescriptionList
          columns={2}
          items={[
            { term: "Entered", children: time(row.enteredAt) },
            { term: "Verified", children: time(row.verifiedAt) },
            { term: "Released", children: time(row.releasedAt) },
          ]}
        />
      </div>

      {/* B. Test & reference context */}
      <Section title="Test & reference context">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Test",
              children: `${row.testCode} · ${row.testName}`,
            },
            {
              term: "Reference range",
              children:
                row.referenceRangeDisplay ?? "Reference range not displayed",
            },
          ]}
        />
        <p className="text-xs text-fg-subtle">
          The critical-low/high interpretation is a <strong>stored flag</strong>{" "}
          in the fictional dataset — it is not calculated from the value or the
          reference range.
        </p>
      </Section>

      {/* C. Related records */}
      <Section title="Related records">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Work item",
              children: (
                <Link
                  to={`/work-queues/items/${row.workItemId}`}
                  className={LINK}
                  aria-label={`View work item ${row.workItemId}`}
                >
                  {row.workItemId}
                </Link>
              ),
            },
            {
              term: "Specimen",
              children: (
                <Link
                  to={`/specimens/${row.specimenId}`}
                  className={LINK}
                  aria-label={`View specimen ${row.accessionNumber}`}
                >
                  {row.accessionNumber}
                </Link>
              ),
            },
            {
              term: "Order",
              children: (
                <Link
                  to={`/orders/${row.orderId}`}
                  className={LINK}
                  aria-label={`View order ${row.orderNumber}`}
                >
                  {row.orderNumber}
                </Link>
              ),
            },
            {
              term: "Patient",
              children: (
                <span className="flex flex-col">
                  <span>{row.patientDisplayName}</span>
                  <EntityIdentifier value={row.demoPatientId} size="sm" />
                </span>
              ),
            },
            {
              term: "Department / facility",
              children: `${row.departmentName} · ${row.facilityName}`,
            },
            {
              term: "Equipment",
              children: row.equipmentName ?? undefined,
            },
          ]}
        />
      </Section>

      {/* D. Attribution */}
      <Section title="Attribution">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Entered by (fictional)",
              children: row.enteredByName
                ? `${row.enteredByName}${row.enteredByRole ? ` · ${row.enteredByRole}` : ""}`
                : undefined,
            },
            {
              term: "Verified by (fictional)",
              children: row.verifiedByName
                ? `${row.verifiedByName}${row.verifiedByRole ? ` · ${row.verifiedByRole}` : ""}`
                : undefined,
            },
          ]}
        />
      </Section>

      {/* E. Acknowledgment context */}
      <Section title="Acknowledgment context">
        <div className="flex items-start gap-3 rounded-card border border-border bg-surface-raised p-4">
          <Lock
            className="mt-0.5 size-4 shrink-0 text-fg-subtle"
            aria-hidden="true"
          />
          <p className="text-sm text-fg-muted">
            Acknowledgment status is not represented in the fictional
            demonstration dataset.
          </p>
        </div>
      </Section>

      {/* Local acknowledgment demonstration (form → review → completion). */}
      <div className="flex flex-col gap-4 border-t border-divider pt-5">
        <h3 className="text-sm font-semibold text-fg">
          Acknowledgment demonstration
        </h3>

        {stage === "form" ? (
          <>
            <FormErrorSummary
              ref={summaryRef}
              items={summaryItems}
              onFocusField={(id) => document.getElementById(id)?.focus()}
            />
            <CriticalAcknowledgmentForm
              draft={draft}
              errorFor={errorFor}
              onChange={onChange}
            />
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-divider pt-4">
              <Button variant="primary" onClick={goReview}>
                Review acknowledgment demonstration
              </Button>
            </div>
          </>
        ) : null}

        {stage === "review" ? (
          <>
            <CriticalAcknowledgmentReview row={row} draft={draft} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
              <Button variant="ghost" onClick={() => setStage("form")}>
                Back
              </Button>
              <Button variant="primary" onClick={() => setStage("complete")}>
                Complete demonstration
              </Button>
            </div>
          </>
        ) : null}

        {stage === "complete" ? (
          <CriticalAcknowledgmentCompletion
            onReturn={restart}
            onViewRegistry={() => navigate("/results")}
            onViewWorkbench={() => navigate(`/results/items/${row.workItemId}`)}
            headingRef={completionHeadingRef}
          />
        ) : null}
      </div>
    </section>
  );
}
