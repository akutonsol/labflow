import * as React from "react";
import { cn } from "../../../lib/cn.js";

export interface ContentFrameProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

/**
 * Centered, max-width content container with responsive padding. `min-w-0`
 * lets dense children (future tables) own their horizontal scroll without
 * forcing the whole viewport to overflow.
 */
export const ContentFrame = React.forwardRef<HTMLDivElement, ContentFrameProps>(
  ({ children, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "mx-auto w-full min-w-0 max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  ),
);
ContentFrame.displayName = "ContentFrame";
