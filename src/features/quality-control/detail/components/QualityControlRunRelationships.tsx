import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { WorkflowStatusBadge } from "../../../../components/status/index.js";
import {
  EntityIdentifier,
  DateTimeText,
} from "../../../../components/display/index.js";
import { DescriptionList } from "../../../../components/ui/index.js";
import type {
  QcRunTestContext,
  QcRunLotContext,
  QcRunEquipmentContext,
  QcRunRouting,
} from "../model/types.js";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-fg">{title}</h2>
      {children}
    </section>
  );
}

export interface QualityControlRunRelationshipsProps {
  test: QcRunTestContext;
  lot: QcRunLotContext;
  equipment: QcRunEquipmentContext;
  routing: QcRunRouting;
}

/**
 * Section B (test + control lot) and Section C (equipment + routing). Stored
 * relationships only — the optional test definition renders "Test not specified"
 * when absent (never a fabricated code); the control lot shows its stored status +
 * stored expiration date (never a computed expiration state, suitability, or days
 * remaining); the equipment shows its stored status + fictional model/serial
 * (never inferred connectivity, readiness, utilization, or availability).
 */
export function QualityControlRunRelationships({
  test,
  lot,
  equipment,
  routing,
}: QualityControlRunRelationshipsProps) {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Section title="Test and control lot">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Test",
              children:
                test.testCode || test.testName ? (
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="flex items-center gap-2">
                      {test.testCode ? (
                        <EntityIdentifier value={test.testCode} size="sm" />
                      ) : null}
                      <span className="text-fg">{test.testName ?? ""}</span>
                    </span>
                    {test.unit ? (
                      <span className="text-xs text-fg-subtle">
                        Unit {test.unit}
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span className="text-fg-subtle">Test not specified</span>
                ),
            },
            {
              term: "Control lot",
              children: (
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-fg">{lot.lotNumber}</span>
                  <span className="text-xs text-fg-subtle">{lot.lotName}</span>
                  <EntityIdentifier value={lot.lotId} size="sm" />
                </span>
              ),
            },
            {
              term: "Lot status",
              children: (
                <WorkflowStatusBadge workflow="inventory" status={lot.status} />
              ),
            },
            {
              term: "Lot expires",
              children: (
                <DateTimeText value={lot.expiresAt} mode="date" size="sm" />
              ),
            },
            { term: "Manufacturer", children: lot.manufacturer },
          ]}
        />
      </Section>

      <Section title="Equipment and routing">
        <DescriptionList
          columns={2}
          items={[
            {
              term: "Equipment",
              children: (
                <span className="flex min-w-0 flex-col gap-0.5">
                  <Link
                    to={`/equipment/${equipment.equipmentId}`}
                    className="w-fit rounded-sm text-fg underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`View ${equipment.name} equipment detail`}
                  >
                    {equipment.name}
                  </Link>
                  <EntityIdentifier value={equipment.equipmentId} size="sm" />
                </span>
              ),
            },
            {
              term: "Equipment status",
              children: (
                <WorkflowStatusBadge
                  workflow="equipment"
                  status={equipment.status}
                />
              ),
            },
            { term: "Model", children: equipment.model ?? undefined },
            {
              term: "Manufacturer",
              children: equipment.manufacturer ?? undefined,
            },
            {
              term: "Serial number",
              children: equipment.serialNumber ?? undefined,
            },
            {
              term: "Department",
              children: `${routing.departmentName} (${routing.departmentCode})`,
            },
            { term: "Facility", children: routing.facilityName },
            { term: "Organization", children: routing.organizationName },
          ]}
        />
      </Section>
    </div>
  );
}
