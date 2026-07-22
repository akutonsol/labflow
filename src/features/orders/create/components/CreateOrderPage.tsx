import * as React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "../../../../components/layout/index.js";
import { Button } from "../../../../components/ui/index.js";
import { ErrorState } from "../../../../components/data/index.js";
import { FormErrorSummary } from "../../../../components/forms/index.js";
import type { FormErrorSummaryItem } from "../../../../components/forms/index.js";
import { useSetBreadcrumbs } from "../../../../app/breadcrumbs/useBreadcrumbs.js";
import { CreateOrderStepper } from "./CreateOrderStepper.js";
import { CREATE_ORDER_STEPS } from "./createOrderSteps.js";
import { PatientClientStep } from "./PatientClientStep.js";
import { TestSelectionStep } from "./TestSelectionStep.js";
import { CollectionDetailsStep } from "./CollectionDetailsStep.js";
import { ReviewOrderStep } from "./ReviewOrderStep.js";
import { OrderDemoComplete } from "./OrderDemoComplete.js";
import {
  buildDemoCreateOrderOptions,
  createOrderDefaults,
  createOrderFormSchema,
  buildOrderReview,
} from "../model/index.js";
import type {
  CreateOrderFormValues,
  CreateOrderOptions,
  OrderReview,
} from "../model/types.js";

const BACK_LINK =
  "inline-flex w-fit items-center gap-1.5 rounded-sm text-sm font-medium text-brand-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Fields validated at each step. */
const STEP_FIELDS: ReadonlyArray<ReadonlyArray<keyof CreateOrderFormValues>> = [
  [
    "patientId",
    "clientId",
    "referringProviderId",
    "collectionSiteId",
    "priority",
  ],
  ["testDefinitionIds"],
  [
    "requestedCollectionDate",
    "requestedCollectionTime",
    "destinationFacilityId",
    "clinicalNote",
    "collectionInstructions",
  ],
  [],
];

/** Field → its focusable control id (empty means focus the error summary). */
const FIELD_ID: Record<keyof CreateOrderFormValues, string> = {
  patientId: "co-patient",
  clientId: "co-client",
  referringProviderId: "co-provider",
  collectionSiteId: "co-site",
  priority: "co-priority",
  testDefinitionIds: "",
  requestedCollectionDate: "co-date",
  requestedCollectionTime: "co-time",
  destinationFacilityId: "co-facility",
  clinicalNote: "co-note",
  collectionInstructions: "co-instructions",
};

function CreateOrderForm({ options }: { options: CreateOrderOptions }) {
  useSetBreadcrumbs([
    { label: "Lab Operations" },
    { label: "Orders", href: "/orders" },
    { label: "Create order", current: true },
  ]);

  const schema = React.useMemo(() => createOrderFormSchema(options), [options]);
  const defaults = React.useMemo(() => createOrderDefaults(options), [options]);

  const form = useForm<CreateOrderFormValues>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
    mode: "onTouched",
  });

  const [step, setStep] = React.useState(0);
  const [maxReached, setMaxReached] = React.useState(0);
  const [summary, setSummary] = React.useState<FormErrorSummaryItem[]>([]);
  const [done, setDone] = React.useState<OrderReview | null>(null);

  const headingRef = React.useRef<HTMLHeadingElement>(null);
  const summaryRef = React.useRef<HTMLDivElement>(null);
  const mounted = React.useRef(false);

  // Move focus to the step heading after a step change (not on first mount).
  React.useEffect(() => {
    if (mounted.current) headingRef.current?.focus();
    else mounted.current = true;
  }, [step]);

  // `form.formState.errors` only reflects the latest validation on the next
  // render (its proxy syncs during render). To read freshly-committed errors
  // synchronously inside an event handler, go through `getFieldState`, which
  // reads the live control state — so the summary/focus reflect the click.
  const errorFor = (f: keyof CreateOrderFormValues) =>
    form.getFieldState(f).error;

  const focusFirstInvalid = (
    fields: ReadonlyArray<keyof CreateOrderFormValues>,
  ) => {
    const first = fields.find((f) => errorFor(f));
    const el =
      first && FIELD_ID[first]
        ? document.getElementById(FIELD_ID[first])
        : null;
    if (el) (el as HTMLElement).focus();
    else summaryRef.current?.focus();
  };

  const buildSummary = (fields: ReadonlyArray<keyof CreateOrderFormValues>) =>
    fields
      .filter((f) => errorFor(f))
      .map((f) => ({
        message: String(errorFor(f)?.message ?? "Invalid value"),
        fieldId: FIELD_ID[f] || undefined,
      }));

  const goNext = async () => {
    const fields = STEP_FIELDS[step]!;
    const ok = await form.trigger(fields as (keyof CreateOrderFormValues)[]);
    if (!ok) {
      setSummary(buildSummary(fields));
      focusFirstInvalid(fields);
      return;
    }
    setSummary([]);
    const next = Math.min(step + 1, CREATE_ORDER_STEPS.length - 1);
    setStep(next);
    setMaxReached((m) => Math.max(m, next));
  };

  const goBack = () => {
    setSummary([]);
    setStep((s) => Math.max(0, s - 1));
  };

  const goToStep = (i: number) => {
    if (i <= maxReached) {
      setSummary([]);
      setStep(i);
    }
  };

  const onValid = (values: CreateOrderFormValues) => {
    // Presentation only — nothing is persisted, no network request is made.
    setDone(buildOrderReview(values, options));
  };

  const onInvalid = () => {
    // Jump to the earliest step that still has an error.
    const bad = STEP_FIELDS.findIndex((fields) =>
      fields.some((f) => errorFor(f)),
    );
    const target = bad === -1 ? step : bad;
    setStep(target);
    setSummary(buildSummary(STEP_FIELDS[target]!));
  };

  const restart = () => {
    form.reset(defaults);
    setStep(0);
    setMaxReached(0);
    setSummary([]);
    setDone(null);
    mounted.current = false;
  };

  if (done) {
    return <OrderDemoComplete review={done} onRestart={restart} />;
  }

  const isReview = step === CREATE_ORDER_STEPS.length - 1;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex min-w-0 flex-col gap-3">
        <Link to="/orders" className={BACK_LINK}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to orders
        </Link>
        <PageHeader
          eyebrow="Orders"
          title="Create order"
          description="Compose a fictional laboratory test order. This is an interactive demonstration — no order will be saved."
          className="pb-0"
        />
      </div>

      <CreateOrderStepper
        currentIndex={step}
        maxReachableIndex={maxReached}
        onStepSelect={goToStep}
      />

      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit(onValid, onInvalid)}
          className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5 shadow-sm sm:p-6"
        >
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-base font-semibold text-fg focus-visible:outline-none"
          >
            {`Step ${step + 1} of ${CREATE_ORDER_STEPS.length}: ${CREATE_ORDER_STEPS[step]!.label}`}
          </h2>

          <FormErrorSummary
            ref={summaryRef}
            items={summary}
            onFocusField={(id) => document.getElementById(id)?.focus()}
          />

          {step === 0 ? <PatientClientStep options={options} /> : null}
          {step === 1 ? <TestSelectionStep options={options} /> : null}
          {step === 2 ? <CollectionDetailsStep options={options} /> : null}
          {step === 3 ? <ReviewOrderStep options={options} /> : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
            <Button
              type="button"
              variant="ghost"
              onClick={goBack}
              disabled={step === 0}
            >
              Back
            </Button>
            {isReview ? (
              <Button type="submit" variant="primary">
                Complete demonstration
              </Button>
            ) : (
              <Button type="button" variant="primary" onClick={goNext}>
                Next
              </Button>
            )}
          </div>
        </form>
      </FormProvider>

      {isReview ? (
        <p className="text-xs text-fg-subtle">
          No order will be saved or added to the Orders list.
        </p>
      ) : null}
    </div>
  );
}

/** Catches an options-construction failure — safe, stack-free. */
class CreateOrderErrorBoundary extends React.Component<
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
              title="Create order is unavailable"
              description="The form could not be prepared from the demonstration data. Please try again later."
            />
          </div>
          <Link to="/orders" className={BACK_LINK}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to orders
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface CreateOrderPageProps {
  /** Builds the option model. Defaults to the demo adapter. Injectable for tests. */
  buildOptions?: () => CreateOrderOptions;
}

/**
 * Create Order route (`/orders/new`). An interactive, frontend-only workflow: a
 * single React Hook Form across four steps, Zod validation, and an honest
 * completion state. Nothing persists — no dataset mutation, no network request,
 * no storage. Options are built once at this boundary.
 */
export function CreateOrderPage({
  buildOptions = buildDemoCreateOrderOptions,
}: CreateOrderPageProps = {}) {
  return (
    <CreateOrderErrorBoundary>
      <CreateOrderBuilder buildOptions={buildOptions} />
    </CreateOrderErrorBoundary>
  );
}

function CreateOrderBuilder({
  buildOptions,
}: {
  buildOptions: () => CreateOrderOptions;
}) {
  const options = React.useMemo(() => buildOptions(), [buildOptions]);
  return <CreateOrderForm options={options} />;
}
