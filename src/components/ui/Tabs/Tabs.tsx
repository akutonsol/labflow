import * as React from "react";
import { cn } from "../../../lib/cn.js";

export interface TabDefinition<T extends string = string> {
  value: T;
  label: string;
  /** Optional trailing count/badge text (e.g. "3"). */
  badge?: string;
}

export interface TabsProps<T extends string = string> {
  /** Stable prefix for tab/panel element ids (shared with `TabPanel`). */
  idBase: string;
  /** Accessible name for the tablist. */
  label: string;
  tabs: ReadonlyArray<TabDefinition<T>>;
  value: T;
  onValueChange: (value: T) => void;
  className?: string;
}

const tabId = (idBase: string, value: string) => `${idBase}-tab-${value}`;
const panelId = (idBase: string, value: string) => `${idBase}-panel-${value}`;

/**
 * Accessible tablist with automatic activation. Roving tabindex (only the
 * selected tab is tabbable); ArrowLeft/Right move and activate with wrap;
 * Home/End jump to first/last. The active tab is signalled by `aria-selected`,
 * a bottom border, and heavier text — never color alone. Semantic tokens only;
 * light/dark aware. Reusable outside Orders. Pair with `TabPanel`.
 */
export function Tabs<T extends string = string>({
  idBase,
  label,
  tabs,
  value,
  onValueChange,
  className,
}: TabsProps<T>) {
  const refs = React.useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    const last = tabs.length - 1;
    let next = -1;
    if (e.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (e.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    if (next === -1) return;
    e.preventDefault();
    const target = tabs[next]!;
    onValueChange(target.value);
    refs.current[next]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      aria-orientation="horizontal"
      className={cn(
        "flex min-w-0 gap-1 overflow-x-auto border-b border-border",
        className,
      )}
    >
      {tabs.map((tab, i) => {
        const selected = tab.value === value;
        return (
          <button
            key={tab.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            id={tabId(idBase, tab.value)}
            aria-selected={selected}
            aria-controls={panelId(idBase, tab.value)}
            tabIndex={selected ? 0 : -1}
            type="button"
            onClick={() => onValueChange(tab.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "-mb-px flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "border-brand text-fg"
                : "border-transparent text-fg-muted hover:text-fg",
            )}
          >
            {tab.label}
            {tab.badge ? (
              <span
                className={cn(
                  "rounded-pill px-1.5 text-xs font-medium tabular-nums",
                  selected
                    ? "bg-brand-subtle text-brand-text"
                    : "bg-surface-sunken text-fg-subtle",
                )}
              >
                {tab.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export interface TabPanelProps {
  idBase: string;
  value: string;
  active: boolean;
  children: React.ReactNode;
  className?: string;
}

/** The panel for one tab. Rendered (and mounted) only when active. */
export function TabPanel({
  idBase,
  value,
  active,
  children,
  className,
}: TabPanelProps) {
  if (!active) return null;
  return (
    <div
      role="tabpanel"
      id={panelId(idBase, value)}
      aria-labelledby={tabId(idBase, value)}
      tabIndex={0}
      className={cn(
        "min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      {children}
    </div>
  );
}
