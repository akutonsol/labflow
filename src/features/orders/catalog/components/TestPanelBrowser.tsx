import { EmptyState } from "../../../../components/data/index.js";
import { TestPanelItem } from "./TestPanelItem.js";
import type { CatalogPanelRow } from "../model/types.js";

export interface TestPanelBrowserProps {
  panels: readonly CatalogPanelRow[];
}

/**
 * The panel browser — all panels as accessible native disclosures. Read-only:
 * no add-to-order, recommendation, or editing. Members are shown with valid,
 * de-duplicated relationships (guaranteed by the model).
 */
export function TestPanelBrowser({ panels }: TestPanelBrowserProps) {
  if (panels.length === 0)
    return (
      <EmptyState
        title="No panels available"
        description="There are no demonstration catalog panels to display."
      />
    );

  return (
    <ul className="flex flex-col gap-3">
      {panels.map((panel) => (
        <li key={panel.panelId}>
          <TestPanelItem panel={panel} />
        </li>
      ))}
    </ul>
  );
}
