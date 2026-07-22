import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "../../../lib/cn.js";

export interface MenuProps {
  /**
   * Trigger element. It is cloned to receive a ref plus `onClick`,
   * `aria-haspopup`, and `aria-expanded`, so pass a ref-forwarding button
   * (e.g. IconButton or Button).
   */
  trigger: React.ReactElement<{
    ref?: React.Ref<HTMLElement>;
    onClick?: React.MouseEventHandler;
    "aria-haspopup"?: React.AriaAttributes["aria-haspopup"];
    "aria-expanded"?: boolean;
  }>;
  /** Accessible name for the popover surface. */
  label: string;
  /** Content, as a render function receiving a `close` callback. */
  children: (close: () => void) => React.ReactNode;
  align?: "start" | "end";
  className?: string;
}

function mergeRefs<T>(...refs: Array<React.Ref<T> | undefined>) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref && typeof ref === "object")
        (ref as React.RefObject<T | null>).current = node;
    }
  };
}

/**
 * A lightweight, dependency-free popover menu. Closes on Escape, outside
 * pointer-down, and on demand (via the `close` callback passed to children).
 * Escape and programmatic close return focus to the trigger. Not a modal — it
 * does not trap focus or block the page (appropriate for header menus).
 */
export function Menu({
  trigger,
  label,
  children,
  align = "end",
  className,
}: MenuProps) {
  const [open, setOpen] = React.useState(false);
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);

  const close = React.useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  // Move focus into the menu when it opens.
  React.useEffect(() => {
    if (open) contentRef.current?.focus();
  }, [open]);

  // Close on outside pointer-down (no forced focus move).
  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!wrapperRef.current?.contains(e.target as Node)) close(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, close]);

  const clonedTrigger = React.cloneElement(trigger, {
    ref: mergeRefs(triggerRef, trigger.props.ref),
    onClick: (e: React.MouseEvent) => {
      trigger.props.onClick?.(e);
      setOpen((prev) => !prev);
    },
    "aria-haspopup": "menu",
    "aria-expanded": open,
  });

  return (
    <div ref={wrapperRef} className="relative inline-flex">
      {clonedTrigger}
      {open ? (
        <div
          ref={contentRef}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close(true);
            }
          }}
          className={cn(
            "absolute top-full z-dropdown mt-2 min-w-56 rounded-panel border border-border bg-surface-overlay p-1.5 shadow-lg focus:outline-none",
            align === "end" ? "right-0" : "left-0",
            className,
          )}
        >
          {children(() => close(true))}
        </div>
      ) : null}
    </div>
  );
}

export interface MenuItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visually and semantically de-emphasize a presentation-only action. */
  muted?: boolean;
}

/** A focusable menu action. Honest by default — disable non-functional items. */
export const MenuItem = React.forwardRef<HTMLButtonElement, MenuItemProps>(
  ({ muted = false, className, type, ...props }, ref) => (
    <button
      ref={ref}
      role="menuitem"
      type={type ?? "button"}
      className={cn(
        "flex w-full items-center gap-2 rounded-control px-2.5 py-2 text-left text-sm",
        "transition-colors duration-fast ease-standard motion-reduce:transition-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:opacity-50 disabled:pointer-events-none",
        muted ? "text-fg-muted" : "text-fg",
        "hover:bg-hover",
        className,
      )}
      {...props}
    />
  ),
);
MenuItem.displayName = "MenuItem";

export interface MenuCheckboxItemProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onChange"
> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/**
 * A checkable menu item (`role="menuitemcheckbox"`). Toggling does NOT close the
 * menu, so several options can be changed in one open. The check mark is a
 * non-color cue; the state is exposed via `aria-checked`.
 */
export const MenuCheckboxItem = React.forwardRef<
  HTMLButtonElement,
  MenuCheckboxItemProps
>(({ checked, onCheckedChange, className, children, type, ...props }, ref) => (
  <button
    ref={ref}
    role="menuitemcheckbox"
    aria-checked={checked}
    type={type ?? "button"}
    onClick={() => onCheckedChange(!checked)}
    className={cn(
      "flex w-full items-center gap-2 rounded-control px-2.5 py-2 text-left text-sm text-fg",
      "transition-colors duration-fast ease-standard motion-reduce:transition-none",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      "disabled:opacity-50 disabled:pointer-events-none hover:bg-hover",
      className,
    )}
    {...props}
  >
    <Check
      className={cn("size-4 shrink-0", checked ? "opacity-100" : "opacity-0")}
      aria-hidden="true"
    />
    <span className="flex-1">{children}</span>
  </button>
));
MenuCheckboxItem.displayName = "MenuCheckboxItem";
