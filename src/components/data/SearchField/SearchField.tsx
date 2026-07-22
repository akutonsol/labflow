import * as React from "react";
import { Search, X } from "lucide-react";
import { cn } from "../../../lib/cn.js";

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Accessible label. Hidden visually unless `showLabel` is set. */
  label?: string;
  showLabel?: boolean;
  placeholder?: string;
  disabled?: boolean;
  /** Optional live description, e.g. "12 results". */
  resultCount?: string;
  className?: string;
  id?: string;
}

let counter = 0;
function useId(explicit?: string): string {
  const [generated] = React.useState(() => `search-${++counter}`);
  return explicit ?? generated;
}

/**
 * A controlled text search input. No debounce and no network behavior — the
 * caller owns filtering. Clearing returns focus to the input; the clear button
 * only appears when there is a value; Escape clears while focused and non-empty.
 */
export function SearchField({
  value,
  onChange,
  label = "Search",
  showLabel = false,
  placeholder = "Search…",
  disabled = false,
  resultCount,
  className,
  id,
}: SearchFieldProps) {
  const inputId = useId(id);
  const descId = resultCount ? `${inputId}-desc` : undefined;
  const inputRef = React.useRef<HTMLInputElement>(null);

  const clear = () => {
    onChange("");
    inputRef.current?.focus();
  };

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <label
        htmlFor={inputId}
        className={cn(
          "text-xs font-medium text-fg-muted",
          !showLabel && "sr-only",
        )}
      >
        {label}
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-fg-subtle"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="searchbox"
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          aria-describedby={descId}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && value !== "") {
              e.preventDefault();
              clear();
            }
          }}
          className={cn(
            "h-9 w-full rounded-control border border-border bg-surface pr-8 pl-8 text-sm text-fg",
            "placeholder:text-fg-subtle",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
            "disabled:opacity-60 disabled:pointer-events-none",
          )}
        />
        {value !== "" && !disabled ? (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className={cn(
              "absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-control text-fg-subtle",
              "transition-colors duration-fast ease-standard motion-reduce:transition-none hover:bg-hover hover:text-fg",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            )}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {resultCount ? (
        <span id={descId} className="sr-only" aria-live="polite">
          {resultCount}
        </span>
      ) : null}
    </div>
  );
}
