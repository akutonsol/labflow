import * as React from "react";
import { Card } from "../../../../components/ui/index.js";
import { cn } from "../../../../lib/cn.js";

export interface DetailPanelProps {
  title: string;
  /** Optional note beside the title (e.g. "Fictional demonstration data"). */
  note?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** A restrained titled card (h2) for a group of related detail facts. */
export function DetailPanel({
  title,
  note,
  children,
  className,
}: DetailPanelProps) {
  return (
    <Card
      variant="default"
      padding="lg"
      className={cn("flex min-w-0 flex-col gap-4", className)}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
        {note}
      </div>
      {children}
    </Card>
  );
}
