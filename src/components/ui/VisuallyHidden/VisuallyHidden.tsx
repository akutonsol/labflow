import * as React from "react";

export interface VisuallyHiddenProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Render as a child-cloning wrapper is out of scope; this is a simple span. */
  children: React.ReactNode;
}

/**
 * Visually hides content while keeping it available to assistive technology.
 * Uses Tailwind's `sr-only`. Useful for giving icon-only controls a real,
 * always-present accessible name (not relying on `title` alone).
 */
export const VisuallyHidden = React.forwardRef<
  HTMLSpanElement,
  VisuallyHiddenProps
>(({ children, className, ...props }, ref) => (
  <span ref={ref} className={"sr-only " + (className ?? "")} {...props}>
    {children}
  </span>
));
VisuallyHidden.displayName = "VisuallyHidden";
