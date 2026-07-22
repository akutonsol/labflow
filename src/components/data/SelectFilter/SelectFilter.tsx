import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../../lib/cn.js";

export interface SelectFilterOption<T extends string = string> {
  value: T;
  label: string;
  /** Optional count shown after the label, e.g. "Completed (12)". */
  count?: number;
}

export interface SelectFilterProps<T extends string = string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<SelectFilterOption<T>>;
  /** The label of the "no filter" option (e.g. "All statuses"). */
  allOption?: { value: T; label: string };
  disabled?: boolean;
  showLabel?: boolean;
  className?: string;
  id?: string;
}

let counter = 0;
function useId(explicit?: string): string {
  const [generated] = React.useState(() => `select-${++counter}`);
  return explicit ?? generated;
}

/**
 * A native `<select>` filter — reliable, accessible, and simple for buyers to
 * customize. The label is programmatically associated by id. The optional
 * "all" option is a real value (not a placeholder masquerading as invalid).
 */
export function SelectFilter<T extends string = string>({
  label,
  value,
  onChange,
  options,
  allOption,
  disabled = false,
  showLabel = true,
  className,
  id,
}: SelectFilterProps<T>) {
  const selectId = useId(id);
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label
        htmlFor={selectId}
        className={cn(
          "text-xs font-medium text-fg-muted",
          !showLabel && "sr-only",
        )}
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value as T)}
          className={cn(
            "h-9 w-full appearance-none rounded-control border border-border bg-surface pr-8 pl-2.5 text-sm text-fg",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
            "disabled:opacity-60 disabled:pointer-events-none",
          )}
        >
          {allOption ? (
            <option value={allOption.value}>{allOption.label}</option>
          ) : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.count === undefined
                ? option.label
                : `${option.label} (${option.count})`}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-fg-subtle"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
