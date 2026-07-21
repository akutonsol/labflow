import { FlaskConical } from "lucide-react";
import { Button } from "../components/ui/index.js";
import { Card } from "../components/ui/index.js";
import { MetricReadout } from "../components/ui/index.js";
import { ModeToggle } from "../theme-mode/ModeToggle.js";

/** A status chip whose colors come only from semantic utilities (no raw color). */
function StatusChip({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span
      className={
        "inline-flex items-center rounded-pill px-2.5 py-1 text-xs font-medium " +
        className
      }
    >
      {label}
    </span>
  );
}

const GENERAL_STATUSES: ReadonlyArray<{ label: string; className: string }> = [
  { label: "Success", className: "bg-success-subtle text-success" },
  { label: "Warning", className: "bg-warning-subtle text-warning" },
  { label: "Danger", className: "bg-danger-subtle text-danger" },
  { label: "Info", className: "bg-info-subtle text-info" },
];

const LAB_STATUSES: ReadonlyArray<{ label: string; className: string }> = [
  {
    label: "Pending",
    className: "bg-status-pending-subtle text-status-pending",
  },
  {
    label: "In progress",
    className: "bg-status-in-progress-subtle text-status-in-progress",
  },
  {
    label: "Completed",
    className: "bg-status-completed-subtle text-status-completed",
  },
  {
    label: "Rejected",
    className: "bg-status-rejected-subtle text-status-rejected",
  },
  { label: "Normal", className: "bg-result-normal-subtle text-result-normal" },
  {
    label: "Abnormal",
    className: "bg-result-abnormal-subtle text-result-abnormal",
  },
  {
    label: "Critical",
    className: "bg-result-critical-subtle text-result-critical",
  },
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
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

      <Section title="General statuses">
        <div className="flex flex-wrap gap-2">
          {GENERAL_STATUSES.map((s) => (
            <StatusChip key={s.label} label={s.label} className={s.className} />
          ))}
        </div>
      </Section>

      <Section title="Laboratory statuses">
        <div className="flex flex-wrap gap-2">
          {LAB_STATUSES.map((s) => (
            <StatusChip key={s.label} label={s.label} className={s.className} />
          ))}
        </div>
      </Section>

      <footer className="border-t border-divider pt-6 text-sm text-fg-subtle">
        Frontend template with fictional demonstration data. Not a production
        LIMS; no backend; makes no compliance or clinical claims.
      </footer>
    </main>
  );
}
