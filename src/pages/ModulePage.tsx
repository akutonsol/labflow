import { useLocation } from "react-router-dom";
import { findNavGroup, findNavItem } from "../app/navigation/navigation.js";
import { PageHeader } from "../components/layout/index.js";
import { Badge } from "../components/ui/index.js";
import { NotFound } from "./NotFound.js";

/**
 * Intentional module placeholder rendered inside the app shell. Driven entirely
 * by the navigation metadata for the current route — no per-module files, no
 * fake data, no statistics. Provides exactly one <h1> via PageHeader.
 */
export function ModulePage() {
  const { pathname } = useLocation();
  const item = findNavItem(pathname);
  if (!item) return <NotFound />;

  const group = findNavGroup(item.group);
  const Icon = item.icon;

  return (
    <>
      <PageHeader
        eyebrow={group?.label}
        title={item.label}
        description={item.description}
        status={
          <Badge tone="brand" withDot>
            Foundation ready
          </Badge>
        }
      />
      <div className="flex flex-col items-center gap-3 rounded-panel border border-dashed border-border bg-surface px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-card bg-brand-subtle text-brand-text">
          <Icon className="size-6" aria-hidden="true" />
        </span>
        <p className="text-sm font-medium text-fg">Module foundation ready</p>
        <p className="max-w-md text-sm text-fg-muted">
          The {item.label} interface is scaffolded on the LabFlow shell. Its
          screens are planned for a later phase.
        </p>
      </div>
    </>
  );
}
