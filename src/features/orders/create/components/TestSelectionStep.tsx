import * as React from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Plus } from "lucide-react";
import { FormField, Checkbox } from "../../../../components/forms/index.js";
import {
  SearchField,
  SelectFilter,
} from "../../../../components/data/index.js";
import { Button } from "../../../../components/ui/index.js";
import { cn } from "../../../../lib/cn.js";
import type {
  CreateOrderFormValues,
  CreateOrderOptions,
  TestOption,
} from "../model/types.js";
import { SelectedTestsSummary } from "./SelectedTestsSummary.js";

export interface TestSelectionStepProps {
  options: CreateOrderOptions;
}

/**
 * Step 2 — test selection: search, department filter, individual checkboxes,
 * panel shortcuts, and a selected-tests summary. Selection is form state (it
 * persists across filter changes); search/department are local. No preselected
 * tests, no clinical recommendation.
 */
export function TestSelectionStep({ options }: TestSelectionStepProps) {
  const {
    control,
    setValue,
    formState: { errors },
  } = useFormContext<CreateOrderFormValues>();
  const selectedIds = useWatch({ control, name: "testDefinitionIds" }) ?? [];

  const [search, setSearch] = React.useState("");
  const [department, setDepartment] = React.useState("all");

  const testsById = React.useMemo(
    () => new Map(options.testDefinitions.map((t) => [t.id, t])),
    [options.testDefinitions],
  );

  const setSelected = (next: string[]) =>
    setValue("testDefinitionIds", next, {
      shouldValidate: true,
      shouldDirty: true,
    });

  const toggle = (id: string, on: boolean) =>
    setSelected(
      on ? [...selectedIds, id] : selectedIds.filter((x) => x !== id),
    );

  const addPanel = (panelTestIds: readonly string[]) => {
    const merged = [...selectedIds];
    for (const id of panelTestIds)
      if (testsById.has(id) && !merged.includes(id)) merged.push(id);
    setSelected(merged);
  };

  const q = search.trim().toLowerCase();
  const filtered = options.testDefinitions.filter(
    (t) =>
      (department === "all" || t.departmentId === department) &&
      (q === "" ||
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q)),
  );

  const selectedTests = selectedIds
    .map((id) => testsById.get(id))
    .filter((t): t is TestOption => t !== undefined);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-fg-subtle">
        Panels are shortcuts that add their member tests — no hidden tests are
        added, and you can remove any test afterward.
      </p>

      <div className="flex flex-wrap gap-2">
        {options.panels.map((panel) => (
          <Button
            key={panel.id}
            variant="secondary"
            size="sm"
            onClick={() => addPanel(panel.testDefinitionIds)}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {panel.name} ({panel.code})
          </Button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="sm:min-w-56 sm:flex-1">
          <SearchField
            label="Search tests"
            placeholder="Test name or code"
            value={search}
            onChange={setSearch}
            resultCount={`${filtered.length} of ${options.testDefinitions.length}`}
          />
        </div>
        <SelectFilter
          label="Department"
          value={department}
          onChange={setDepartment}
          options={options.departments.map((d) => ({
            value: d.id,
            label: d.name,
          }))}
          allOption={{ value: "all", label: "All departments" }}
        />
      </div>

      <SelectedTestsSummary
        selected={selectedTests}
        onRemove={(id) => toggle(id, false)}
        onClear={() => setSelected([])}
      />

      <FormField
        id="co-tests"
        label="Tests"
        required
        error={
          Array.isArray(errors.testDefinitionIds)
            ? undefined
            : errors.testDefinitionIds?.message
        }
        className={cn(
          errors.testDefinitionIds ? "rounded-card p-2 ring-1 ring-danger" : "",
        )}
      >
        {() =>
          filtered.length === 0 ? (
            <p className="rounded-control border border-border bg-surface-sunken px-3 py-6 text-center text-sm text-fg-subtle">
              No tests match your search or filter.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {filtered.map((t) => (
                <li key={t.id}>
                  <Checkbox
                    id={`co-test-${t.id}`}
                    checked={selectedIds.includes(t.id)}
                    onChange={(e) => toggle(t.id, e.target.checked)}
                    label={
                      <span>
                        <span className="font-medium">{t.code}</span> · {t.name}
                      </span>
                    }
                    description={`${t.departmentName} · ${t.specimenTypes.join(", ")} · TAT target ${t.turnaroundTargetMinutes} min · ${t.resultKind}`}
                  />
                </li>
              ))}
            </ul>
          )
        }
      </FormField>
    </div>
  );
}
