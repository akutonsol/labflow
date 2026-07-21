import { Check, Monitor, Moon, Sun } from "lucide-react";
import { IconButton, Menu, MenuItem } from "../components/ui/index.js";
import { useThemeMode } from "./useThemeMode.js";
import type { ThemeMode } from "./themeMode.js";

const OPTIONS: ReadonlyArray<{
  value: ThemeMode;
  label: string;
  Icon: typeof Sun;
}> = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "auto", label: "System", Icon: Monitor },
];

/** Compact theme-mode control for the header: an icon trigger + a small menu. */
export function ThemeMenu() {
  const { mode, resolvedMode, setMode } = useThemeMode();
  const TriggerIcon =
    mode === "auto" ? Monitor : resolvedMode === "dark" ? Moon : Sun;

  return (
    <Menu
      label="Color mode"
      trigger={<IconButton icon={TriggerIcon} label="Change color mode" />}
    >
      {(close) => (
        <div className="flex flex-col">
          {OPTIONS.map(({ value, label, Icon }) => {
            const active = mode === value;
            return (
              <MenuItem
                key={value}
                onClick={() => {
                  setMode(value);
                  close();
                }}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="flex-1">{label}</span>
                {active ? (
                  <Check
                    className="size-4 shrink-0 text-brand-text"
                    aria-hidden="true"
                  />
                ) : null}
              </MenuItem>
            );
          })}
        </div>
      )}
    </Menu>
  );
}
