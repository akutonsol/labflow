import * as React from "react";
import { Link } from "react-router-dom";
import { Inbox } from "lucide-react";
import {
  DescriptionList,
  Badge,
  Button,
} from "../../../../components/ui/index.js";
import {
  WorkflowStatusBadge,
  SpecimenIntegrityBadge,
  PriorityBadge,
} from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { FormErrorSummary } from "../../../../components/forms/index.js";
import type { FormErrorSummaryItem } from "../../../../components/forms/index.js";
import { AccessioningForm } from "./AccessioningForm.js";
import { AccessioningReview } from "./AccessioningReview.js";
import { AccessioningCompletion } from "./AccessioningCompletion.js";
import {
  ACCESSIONING_FIELD_IDS,
  accessioningFormDefaults,
  validateAccessioningForm,
  type AccessioningDepartmentOption,
  type AccessioningFormValues,
  type AccessioningRow,
} from "../model/index.js";

const ORDER_LINK =
  "rounded-sm text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

type Stage = "form" | "review" | "complete";

export interface SelectedSpecimenPanelProps {
  row: AccessioningRow | null;
  departments: readonly AccessioningDepartmentOption[];
  /** Navigate to the specimen list (used by the completion panel). */
  onViewList: () => void;
}

/** Empty instruction when nothing is selected. */
function EmptyPanel() {
  return (
    <section
      aria-label="Selected specimen"
      className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border bg-surface px-6 py-12 text-center"
    >
      <Inbox className="size-5 text-fg-subtle" aria-hidden="true" />
      <p className="text-sm text-fg-muted">
        Select a specimen from the queue to review it.
      </p>
    </section>
  );
}

export function SelectedSpecimenPanel({
  row,
  departments,
  onViewList,
}: SelectedSpecimenPanelProps) {
  const validDeptIds = React.useMemo(
    () => new Set(departments.map((d) => d.id)),
    [departments],
  );
  const departmentName = React.useCallback(
    (id: string) => departments.find((d) => d.id === id)?.name ?? id,
    [departments],
  );

  // Local, non-persistent form/stage state. Keyed remount (in the page) resets
  // this whenever the selected specimen changes.
  const [stage, setStage] = React.useState<Stage>("form");
  const [values, setValues] = React.useState<AccessioningFormValues>(() =>
    row
      ? accessioningFormDefaults(row)
      : {
          destinationDepartmentId: "",
          integrity: "",
          handlingNote: "",
          routingAcknowledged: false,
        },
  );
  const [showErrors, setShowErrors] = React.useState(false);
  const summaryRef = React.useRef<HTMLDivElement>(null);
  const completionHeadingRef = React.useRef<HTMLHeadingElement>(null);

  const errors = React.useMemo(
    () =>
      row && row.eligible ? validateAccessioningForm(values, validDeptIds) : [],
    [row, values, validDeptIds],
  );
  const errorFor = (field: keyof AccessioningFormValues) =>
    showErrors ? errors.find((e) => e.field === field)?.message : undefined;

  React.useEffect(() => {
    if (stage === "complete") completionHeadingRef.current?.focus();
  }, [stage]);

  if (!row) return <EmptyPanel />;

  const onChange = <K extends keyof AccessioningFormValues>(
    field: K,
    value: AccessioningFormValues[K],
  ) => setValues((v) => ({ ...v, [field]: value }));

  const goReview = () => {
    if (errors.length > 0) {
      setShowErrors(true);
      const first = errors[0]!.field;
      const el = document.getElementById(ACCESSIONING_FIELD_IDS[first]);
      if (el) el.focus();
      else summaryRef.current?.focus();
      return;
    }
    setStage("review");
  };

  const restart = () => {
    setValues(accessioningFormDefaults(row));
    setShowErrors(false);
    setStage("form");
  };

  const summaryItems: FormErrorSummaryItem[] = showErrors
    ? errors.map((e) => ({
        message: e.message,
        fieldId: ACCESSIONING_FIELD_IDS[e.field],
      }))
    : [];

  const receivedStamp = row.receivedAt ?? row.collectedAt;
  const receivedLabel = row.receivedAt ? "Received" : "Collected";

  return (
    <section
      aria-label={`Selected specimen ${row.accessionNumber}`}
      className="flex min-w-0 flex-col gap-6 rounded-card border border-border bg-surface p-5 shadow-sm sm:p-6"
    >
      {/* A. Identification */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <EntityIdentifier value={row.accessionNumber} />
            <PriorityBadge priority={row.priority} />
          </div>
          <WorkflowStatusBadge workflow="specimen" status={row.status} />
        </div>
        <Link
          to={`/specimens/${row.specimenId}`}
          className="w-fit rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          View specimen details
        </Link>
        <DescriptionList
          columns={2}
          items={[
            { term: "Specimen id", children: row.specimenId },
            {
              term: "Order",
              children: (
                <Link
                  to={`/orders/${row.orderId}`}
                  className={ORDER_LINK}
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
              term: "Specimen / container",
              children: `${row.specimenTypeLabel} · ${row.containerTypeLabel}`,
            },
            { term: "Collection site", children: row.collectionSiteName },
            {
              term: receivedLabel,
              children: receivedStamp ? (
                <DateTimeText value={receivedStamp} mode="datetime" size="sm" />
              ) : (
                "—"
              ),
            },
            {
              term: "Integrity",
              children: <SpecimenIntegrityBadge integrity={row.integrity} />,
            },
          ]}
        />
      </div>

      {/* B. Ordered tests & routing */}
      <div className="flex flex-col gap-3 border-t border-divider pt-5">
        <h3 className="text-sm font-semibold text-fg">
          Ordered tests & routing
        </h3>
        <ul className="flex flex-col gap-0.5 text-sm text-fg">
          {row.orderedTests.map((t) => (
            <li key={t.code}>
              <span className="font-medium">{t.code}</span> · {t.name}
            </li>
          ))}
        </ul>
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Destination facility",
              children: `${row.destinationFacilityName} (${row.destinationFacilityCode})`,
            },
            {
              term: "Department",
              children: `${row.departmentName} (${row.departmentCode})`,
            },
            {
              term: "Existing aliquots",
              children: String(row.aliquotCount),
            },
            {
              term: "Operational exception",
              children: row.operationalException ?? "None",
            },
          ]}
        />
        <p className="text-xs text-fg-subtle">
          Displayed for review only — no routing is executed by this
          demonstration.
        </p>
      </div>

      {/* C. Eligibility + interaction */}
      <div className="flex flex-col gap-4 border-t border-divider pt-5">
        {row.eligible ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="success" withDot>
                Ready for accessioning demonstration
              </Badge>
            </div>

            {stage === "form" ? (
              <>
                <FormErrorSummary
                  ref={summaryRef}
                  items={summaryItems}
                  onFocusField={(id) => document.getElementById(id)?.focus()}
                />
                <AccessioningForm
                  values={values}
                  departments={departments}
                  errorFor={errorFor}
                  onChange={onChange}
                />
                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-divider pt-4">
                  <Button variant="primary" onClick={goReview}>
                    Review demonstration
                  </Button>
                </div>
              </>
            ) : null}

            {stage === "review" ? (
              <>
                <AccessioningReview
                  row={row}
                  values={values}
                  departmentName={departmentName}
                />
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
                  <Button variant="ghost" onClick={() => setStage("form")}>
                    Back
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => setStage("complete")}
                  >
                    Complete demonstration
                  </Button>
                </div>
              </>
            ) : null}

            {stage === "complete" ? (
              <AccessioningCompletion
                row={row}
                onReturn={restart}
                onViewList={onViewList}
                headingRef={completionHeadingRef}
              />
            ) : null}
          </>
        ) : row.queueGroup === "incoming" ? (
          <div className="flex flex-col gap-2">
            <Badge tone="info" withDot>
              Incoming — not yet received
            </Badge>
            <p className="text-sm text-fg-muted">
              This specimen is shown as incoming (collected at a site) and has
              not reached the received state, so the accessioning demonstration
              is unavailable. It becomes available once a specimen is in the
              received state.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Badge tone="neutral" withDot>
              Demonstration unavailable
            </Badge>
            <p className="text-sm text-fg-muted">
              This specimen's stored state is{" "}
              <span className="font-medium text-fg">{row.status}</span>. The
              accessioning demonstration is available only for specimens in the
              received state, and this workspace never changes a specimen's
              status.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
