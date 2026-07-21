import * as React from "react";
import { cn } from "../../../lib/cn.js";
import { initialsFrom } from "./initials.js";

type Size = "sm" | "md";

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Full name; used to derive initials and the accessible name. */
  name: string;
  size?: Size;
}

const sizes: Record<Size, string> = {
  sm: "size-8 text-xs",
  md: "size-9 text-sm",
};

/**
 * Initials-based CSS avatar — no image, no remote asset. `role="img"` with the
 * name gives it an accessible label; the initials are decorative.
 */
export const Avatar = React.forwardRef<HTMLSpanElement, AvatarProps>(
  ({ name, size = "md", className, ...props }, ref) => (
    <span
      ref={ref}
      role="img"
      aria-label={name}
      className={cn(
        "inline-flex select-none items-center justify-center rounded-full bg-brand-subtle font-semibold text-brand-text",
        sizes[size],
        className,
      )}
      {...props}
    >
      <span aria-hidden="true">{initialsFrom(name)}</span>
    </span>
  ),
);
Avatar.displayName = "Avatar";
