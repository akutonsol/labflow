import * as React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Info } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Badge, Button, Stepper } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import {
  FormErrorSummary,
  type FormErrorSummaryItem,
} from "../../../../components/forms/index.js";
import {
  WorkflowStatusBadge,
  PriorityBadge,
} from "../../../../components/status/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { ResultContextPanel } from "./ResultContextPanel.js";
import { ResultDraftForm } from "./ResultDraftForm.js";
import { ResultDraftReview } from "./ResultDraftReview.js";
import { ResultDraftCompletion } from "./ResultDraftCompletion.js";
import {
  buildDemoResultWorkbenchLookup,
  draftFromExistingResult,
  draftWithValueKind,
  emptyResultDraft,
  validateResultDraft,
  RESULT_DRAFT_FIELD_IDS,
  type ResultDraft,
  type ResultWorkbenchLookup,
  type ResultWorkbenchModel,
  type ValueKindChoice,
} from "../model/index.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const STEPPER_STEPS = [
  { label: "Draft" },
  { label: "Review" },
  { label: "Complete" },
] as const;

type Stage = "form" | "review" | "complete";

/** Owns the local, non-persistent draft state machine for one work item. */
function WorkbenchInteraction({ model }: { model: ResultWorkbenchModel }) {
  const navigate = useNavigate();
  const initialDraft = React.useMemo<ResultDraft>(
    () =>
      model.existingResult
        ? draftFromExistingResult(model.existingResult)
        : emptyResultDraft(model.context.defaultUnit),
    [model],
  );

  const [stage, setStage] = React.useState<Stage>("form");
  const [draft, setDraft] = React.useState<ResultDraft>(initialDraft);
  const [showErrors, setShowErrors] = React.useState(false);
  const summaryRef = React.useRef<HTMLDivElement>(null);
  const completionHeadingRef = React.useRef<HTMLHeadingElement>(null);

  const errors = React.useMemo(() => validateResultDraft(draft), [draft]);
  const errorFor = (field: (typeof errors)[number]["field"]) =>
    showErrors ? errors.find((e) => e.field === field)?.message : undefined;

  React.useEffect(() => {
    if (stage === "complete") completionHeadingRef.current?.focus();
  }, [stage]);

  const onChange = <K extends keyof ResultDraft>(
    field: K,
    value: ResultDraft[K],
  ) => setDraft((d) => ({ ...d, [field]: value }));

  const onValueKind = (kind: ValueKindChoice) =>
    setDraft((d) => draftWithValueKind(d, kind));

  const goReview = () => {
    if (errors.length > 0) {
      setShowErrors(true);
      const first = errors[0]!.field;
      const el = document.getElementById(RESULT_DRAFT_FIELD_IDS[first]);
      if (el) el.focus();
      else summaryRef.current?.focus();
      return;
    }
    setStage("review");
  };

  const restart = () => {
    setDraft(initialDraft);
    setShowErrors(false);
    setStage("form");
  };

  const summaryItems: FormErrorSummaryItem[] = showErrors
    ? errors.map((e) => ({
        message: e.message,
        fieldId: RESULT_DRAFT_FIELD_IDS[e.field],
      }))
    : [];

  const stepIndex = stage === "form" ? 0 : stage === "review" ? 1 : 2;

  return (
    <section
      aria-label="Result draft demonstration"
      className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 shadow-sm sm:p-6"
    >
      <Stepper
        steps={STEPPER_STEPS}
        currentIndex={stepIndex}
        maxReachableIndex={stepIndex}
        label="Result draft demonstration progress"
      />

      {stage === "form" ? (
        <>
          <FormErrorSummary
            ref={summaryRef}
            items={summaryItems}
            onFocusField={(id) => document.getElementById(id)?.focus()}
          />
          <ResultDraftForm
            draft={draft}
            errorFor={errorFor}
            onChange={onChange}
            onValueKind={onValueKind}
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
          <ResultDraftReview model={model} draft={draft} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
            <Button variant="ghost" onClick={() => setStage("form")}>
              Back to draft
            </Button>
            <Button variant="primary" onClick={() => setStage("complete")}>
              Complete demonstration
            </Button>
          </div>
        </>
      ) : null}

      {stage === "complete" ? (
        <ResultDraftCompletion
          onReturn={restart}
          onViewRegistry={() => navigate("/results")}
          onViewWorkItem={() =>
            navigate(`/work-queues/items/${model.context.workItemId}`)
          }
          headingRef={completionHeadingRef}
        />
      ) : null}
    </section>
  );
}

function WorkbenchFound({ model }: { model: ResultWorkbenchModel }) {
  const { identity } = model;
  useSetBreadcrumbs([
    { label: "Laboratory records" },
    { label: "Results", href: "/results" },
    { label: identity.workItemId, current: true },
  ]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link to="/results" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            View Results Registry
          </Link>
          <Link
            to={`/work-queues/items/${identity.workItemId}`}
            className={BACK_LINK}
          >
            View work item
          </Link>
          {model.existingResult &&
          (model.existingResult.interpretation === "critical-low" ||
            model.existingResult.interpretation === "critical-high") ? (
            <Link to="/results/critical" className={BACK_LINK}>
              View critical workspace
            </Link>
          ) : null}
          <Link
            to={`/results/reports/${model.context.orderId}`}
            className={BACK_LINK}
          >
            View report preview
          </Link>
        </div>

        <PageHeader
          eyebrow="Result entry demonstration"
          title={`${identity.testCode} · ${identity.testName}`}
          description={`${identity.workItemId} · ${identity.accessionNumber}`}
          status={
            <div className="flex flex-wrap items-center gap-2">
              <WorkflowStatusBadge
                workflow="workItem"
                status={identity.workItemStatus}
              />
              <PriorityBadge priority={identity.priority} />
              {model.existingResult ? (
                <WorkflowStatusBadge
                  workflow="result"
                  status={model.existingResult.status}
                />
              ) : null}
              <Badge tone="brand" withDot>
                {model.meta.dataContextLabel}
              </Badge>
            </div>
          }
          className="pb-0"
        />
      </div>

      <div className="flex items-start gap-2 rounded-card border border-info-subtle bg-info-subtle px-4 py-3 text-sm text-info">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          This presentation workflow does not create or modify a result, change
          workflow status, verify or release data, or send information.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
        <ResultContextPanel model={model} />
        <WorkbenchInteraction model={model} />
      </div>
    </div>
  );
}

function WorkbenchNotFound() {
  useSetBreadcrumbs([
    { label: "Laboratory records" },
    { label: "Results", href: "/results" },
    { label: "Work item not found", current: true },
  ]);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        eyebrow="Result entry demonstration"
        title="Work item not found"
        description="The requested fictional work item is not available."
      />
      <Link to="/results" className={BACK_LINK}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        View Results Registry
      </Link>
    </div>
  );
}

/** Catches a model-construction failure (broken relationship) — safe, stack-free. */
class ResultWorkbenchErrorBoundary extends React.Component<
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
              title="Result workbench is unavailable"
              description="This work item could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/results" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            View Results Registry
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface ResultWorkbenchPageProps {
  /**
   * Resolves a work item's workbench lookup by id. Defaults to the Northstar demo
   * adapter — the only place that reaches demo data. Injectable for tests.
   */
  buildLookup?: (workItemId: string) => ResultWorkbenchLookup;
}

/**
 * Result Entry Workbench route (`/results/items/:workItemId`). A frontend-only
 * presentation workflow: it resolves one work item's stored context and existing
 * result, then steps through a local draft → review → completion demonstration.
 * It creates, edits, verifies, releases, amends, acknowledges, and persists
 * NOTHING; the dataset is left byte-identical.
 */
export function ResultWorkbenchPage({
  buildLookup = buildDemoResultWorkbenchLookup,
}: ResultWorkbenchPageProps = {}) {
  return (
    <ResultWorkbenchErrorBoundary>
      <ResultWorkbenchBuilder buildLookup={buildLookup} />
    </ResultWorkbenchErrorBoundary>
  );
}

function ResultWorkbenchBuilder({
  buildLookup,
}: {
  buildLookup: (workItemId: string) => ResultWorkbenchLookup;
}) {
  const { workItemId } = useParams();
  const lookup = React.useMemo(
    () => buildLookup(workItemId ?? ""),
    [buildLookup, workItemId],
  );
  if (lookup.kind === "not-found") return <WorkbenchNotFound />;
  return <WorkbenchFound model={lookup.model} />;
}
