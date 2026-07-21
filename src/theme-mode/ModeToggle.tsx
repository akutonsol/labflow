import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "../lib/cn.js";
import { useThemeMode } from "./useThemeMode.js";
import type { ThemeMode } from "./themeMode.js";

const OPTIONS: ReadonlyArray<{
  value: ThemeMode;
  label: string;
  Icon: typeof Sun;
}> = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "auto", label: "Auto", Icon: Monitor },
];

/** Segmented light / dark / auto control used by the foundation preview. */
export function ModeToggle() {
  const { mode, setMode } = useThemeMode();
  return (
    <div
      role="radiogroup"
      aria-label="Color mode"
      className="inline-flex items-center gap-1 rounded-pill border border-border bg-surface p-1"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setMode(value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-sm font-medium",
              "transition-[background-color,color] duration-fast ease-standard",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
              active
                ? "bg-brand text-fg-on-brand"
                : "text-fg-muted hover:bg-hover hover:text-fg",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
