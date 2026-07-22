import { FlaskConical } from "lucide-react";
import { Button, Card, MetricReadout } from "../components/ui/index.js";
import { ModeToggle } from "../theme-mode/ModeToggle.js";
import {
  WorkflowStatusBadge,
  PriorityBadge,
  SpecimenIntegrityBadge,
  ResultInterpretationBadge,
  OperationalExceptionBadge,
} from "../components/status/index.js";
import {
  EntityIdentifier,
  LaboratoryValue,
  DateTimeText,
} from "../components/display/index.js";
import { DataDisplayPreview } from "./DataDisplayPreview.js";
import {
  ORDER_STATUS_VALUES,
  SPECIMEN_STATUS_VALUES,
  WORK_ITEM_STATUS_VALUES,
  RESULT_STATUS_VALUES,
  QUALITY_CONTROL_STATUS_VALUES,
  EQUIPMENT_STATUS_VALUES,
  INVENTORY_STATUS_VALUES,
  ORDER_PRIORITY_VALUES,
  SPECIMEN_INTEGRITY_VALUES,
  RESULT_INTERPRETATION_VALUES,
  OPERATIONAL_EXCEPTION_VALUES,
  type ResultValue,
} from "../domain/definitions.js";

const DEMO_ISO = "2026-07-21T09:30:00-05:00";

const LAB_VALUES: ReadonlyArray<{
  caption: string;
  value: ResultValue;
  interpretation?: Parameters<
    typeof ResultInterpretationBadge
  >[0]["interpretation"];
}> = [
  {
    caption: "Numeric — normal",
    value: { kind: "numeric", value: 13.9, unit: "g/dL" },
    interpretation: "normal",
  },
  {
    caption: "Numeric — high",
    value: { kind: "numeric", value: 178, unit: "mg/dL" },
    interpretation: "abnormal-high",
  },
  {
    caption: "Numeric — critical high",
    value: { kind: "numeric", value: 6.7, unit: "mmol/L" },
    interpretation: "critical-high",
  },
  {
    caption: "Qualitative",
    value: { kind: "qualitative", value: "Not detected" },
    interpretation: "normal",
  },
];

const TEXTUAL_VALUE: ResultValue = {
  kind: "textual",
  value:
    "Specimen reviewed. No malignancy identified. Benign findings with reactive changes noted. (Fictional demonstration report — not a real result.)",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function FoundationPreview() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-12">
      <header className="flex flex-col gap-4 border-b border-divider pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-control bg-brand text-fg-on-brand">
            <FlaskConical className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-lg font-semibold text-fg">LabFlow</span>
            <span className="text-sm text-fg-muted">
              Design foundation preview
            </span>
          </div>
        </div>
        <ModeToggle />
      </header>

      <Section title="Buttons">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
          </div>
        </div>
      </Section>

      <Section title="Cards">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card variant="default">
            <p className="text-sm font-medium text-fg">Default</p>
            <p className="mt-1 text-sm text-fg-muted">
              Surface, quiet border, small elevation.
            </p>
          </Card>
          <Card variant="raised">
            <p className="text-sm font-medium text-fg">Raised</p>
            <p className="mt-1 text-sm text-fg-muted">
              Stronger elevation for floating panels.
            </p>
          </Card>
          <Card variant="outlined">
            <p className="text-sm font-medium text-fg">Outlined</p>
            <p className="mt-1 text-sm text-fg-muted">
              Border only, no shadow.
            </p>
          </Card>
        </div>
      </Section>

      <Section title="Metric readouts">
        <Card variant="default" padding="lg">
          <div className="grid gap-8 sm:grid-cols-3">
            <MetricReadout
              label="Turnaround time"
              value="4.2"
              unit="hrs"
              trend="down"
              supportingText="0.6 faster than target"
            />
            <MetricReadout
              label="Throughput"
              value="1,284"
              unit="samples"
              tone="brand"
              trend="up"
              supportingText="12% vs. last cycle"
            />
            <MetricReadout
              label="Flagged"
              value="7"
              tone="warning"
              trend="flat"
              supportingText="Awaiting review"
            />
          </div>
        </Card>
      </Section>

      <Section title="Workflow statuses">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 text-xs text-fg-subtle">Order</span>
            {ORDER_STATUS_VALUES.map((s) => (
              <WorkflowStatusBadge key={s} workflow="order" status={s} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 text-xs text-fg-subtle">Specimen</span>
            {SPECIMEN_STATUS_VALUES.map((s) => (
              <WorkflowStatusBadge key={s} workflow="specimen" status={s} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 text-xs text-fg-subtle">Work item</span>
            {WORK_ITEM_STATUS_VALUES.map((s) => (
              <WorkflowStatusBadge key={s} workflow="workItem" status={s} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 text-xs text-fg-subtle">Result</span>
            {RESULT_STATUS_VALUES.map((s) => (
              <WorkflowStatusBadge key={s} workflow="result" status={s} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 text-xs text-fg-subtle">Quality control</span>
            {QUALITY_CONTROL_STATUS_VALUES.map((s) => (
              <WorkflowStatusBadge
                key={s}
                workflow="qualityControl"
                status={s}
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 text-xs text-fg-subtle">Equipment</span>
            {EQUIPMENT_STATUS_VALUES.map((s) => (
              <WorkflowStatusBadge key={s} workflow="equipment" status={s} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 text-xs text-fg-subtle">Inventory</span>
            {INVENTORY_STATUS_VALUES.map((s) => (
              <WorkflowStatusBadge key={s} workflow="inventory" status={s} />
            ))}
          </div>
        </div>
      </Section>

      <Section title="Priorities">
        <div className="flex flex-wrap gap-2">
          {ORDER_PRIORITY_VALUES.map((p) => (
            <PriorityBadge key={p} priority={p} />
          ))}
        </div>
      </Section>

      <Section title="Specimen integrity">
        <div className="flex flex-wrap gap-2">
          {SPECIMEN_INTEGRITY_VALUES.map((i) => (
            <SpecimenIntegrityBadge key={i} integrity={i} />
          ))}
        </div>
      </Section>

      <Section title="Result interpretations">
        <div className="flex flex-wrap gap-2">
          {RESULT_INTERPRETATION_VALUES.map((i) => (
            <ResultInterpretationBadge key={i} interpretation={i} />
          ))}
        </div>
      </Section>

      <Section title="Operational exceptions">
        <div className="flex flex-wrap gap-2">
          {OPERATIONAL_EXCEPTION_VALUES.map((e) => (
            <OperationalExceptionBadge key={e} exception={e} />
          ))}
        </div>
      </Section>

      <Section title="Entity identifiers">
        <div className="flex flex-col gap-2">
          <EntityIdentifier value="ORD-DEMO-00001" label="Order" />
          <EntityIdentifier value="SPC-DEMO-000001" label="Specimen" />
          <EntityIdentifier value="RES-DEMO-000001" label="Result" />
          <div className="max-w-[12rem]">
            <EntityIdentifier
              value="ACC-DEMO-000000000000004120"
              label="Accession"
              truncate
            />
          </div>
        </div>
      </Section>

      <Section title="Laboratory values">
        <Card variant="default" padding="lg">
          <div className="grid gap-6 sm:grid-cols-2">
            {LAB_VALUES.map((v) => (
              <div key={v.caption} className="flex flex-col gap-1">
                <span className="text-xs text-fg-subtle">{v.caption}</span>
                <LaboratoryValue
                  value={v.value}
                  interpretation={v.interpretation}
                />
              </div>
            ))}
            <div className="flex flex-col gap-1 sm:col-span-2">
              <span className="text-xs text-fg-subtle">Textual</span>
              <LaboratoryValue
                value={TEXTUAL_VALUE}
                interpretation="not-applicable"
              />
            </div>
          </div>
        </Card>
      </Section>

      <Section title="Date &amp; time (America/Chicago)">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-fg">
          <span className="flex items-center gap-2 text-sm text-fg-subtle">
            Date
            <DateTimeText value={DEMO_ISO} mode="date" />
          </span>
          <span className="flex items-center gap-2 text-sm text-fg-subtle">
            Time
            <DateTimeText value={DEMO_ISO} mode="time" />
          </span>
          <span className="flex items-center gap-2 text-sm text-fg-subtle">
            Date &amp; time
            <DateTimeText value={DEMO_ISO} mode="datetime" />
          </span>
        </div>
      </Section>

      <Section title="Data display">
        <DataDisplayPreview />
      </Section>

      <footer className="border-t border-divider pt-6 text-sm text-fg-subtle">
        Frontend template with fictional demonstration data. Not a production
        LIMS; no backend; makes no compliance or clinical claims.
      </footer>
    </main>
  );
}
