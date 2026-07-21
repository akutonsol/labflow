import * as React from "react";
import { FlaskConical, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import {
  NAV_GROUPS,
  type NavItem,
} from "../../../app/navigation/navigation.js";
import { IconButton } from "../../ui/index.js";
import { cn } from "../../../lib/cn.js";

export interface MobileNavigationProps {
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function DrawerLink({
  item,
  onNavigate,
}: {
  item: NavItem;
  onNavigate: () => void;
}) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "relative flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
          isActive
            ? "bg-brand-subtle text-brand-text"
            : "text-fg-muted hover:bg-hover hover:text-fg",
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full",
              isActive ? "bg-brand" : "bg-transparent",
            )}
          />
          <Icon className="size-5 shrink-0" aria-hidden="true" />
          {item.label}
        </>
      )}
    </NavLink>
  );
}

/**
 * Modal navigation drawer for narrow screens. Always mounted so it can restore
 * focus on close; the overlay renders only while open. Provides a focus trap,
 * Escape / backdrop / close-button / route-select dismissal, background scroll
 * lock, and focus return to whatever element opened it.
 */
export function MobileNavigation({ open, onClose }: MobileNavigationProps) {
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const closeBtnRef = React.useRef<HTMLButtonElement>(null);

  // On open: remember the opener, move focus in, lock scroll. On close: restore.
  React.useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [open]);

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!nodes || nodes.length === 0) return;
    const first = nodes[0]!;
    const last = nodes[nodes.length - 1]!;
    const active = document.activeElement;
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-modal lg:hidden">
      {/* Backdrop — blocks background interaction. */}
      <div
        className="absolute inset-0 bg-fg/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        onKeyDown={onKeyDown}
        className="absolute inset-y-0 left-0 flex w-[300px] max-w-[85%] flex-col border-r border-border bg-surface shadow-lg"
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <span className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-control bg-brand text-fg-on-brand">
              <FlaskConical className="size-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-semibold text-fg">LabFlow</span>
              <span className="text-xs text-fg-subtle">Diagnostic Suite</span>
            </span>
          </span>
          <IconButton
            ref={closeBtnRef}
            icon={X}
            label="Close navigation"
            onClick={onClose}
          />
        </div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="flex flex-col gap-6">
            {NAV_GROUPS.map((group) => (
              <li key={group.id}>
                <p className="px-3 pb-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-fg-subtle">
                  {group.label}
                </p>
                <ul className="flex flex-col gap-1">
                  {group.items.map((item) => (
                    <li key={item.path}>
                      <DrawerLink item={item} onNavigate={onClose} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
