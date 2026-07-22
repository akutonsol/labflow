import { Tabs, TabPanel } from "../../../../components/ui/index.js";
import { OrderOverview } from "./OrderOverview.js";
import { OrderedTestsTable } from "./OrderedTestsTable.js";
import { RelatedSpecimensTable } from "./RelatedSpecimensTable.js";
import { OrderActivityTimeline } from "./OrderActivityTimeline.js";
import type { OrderDetailModel, OrderDetailTab } from "../model/types.js";

const ID_BASE = "order-detail";

export interface OrderDetailTabsProps {
  model: OrderDetailModel;
  activeTab: OrderDetailTab;
  onTabChange: (tab: OrderDetailTab) => void;
}

/** The tabbed body of the order detail: Overview / Tests / Specimens / Activity. */
export function OrderDetailTabs({
  model,
  activeTab,
  onTabChange,
}: OrderDetailTabsProps) {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Tabs<OrderDetailTab>
        idBase={ID_BASE}
        label="Order sections"
        value={activeTab}
        onValueChange={onTabChange}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "tests", label: "Tests", badge: String(model.tests.length) },
          {
            value: "specimens",
            label: "Specimens",
            badge: String(model.specimens.length),
          },
          {
            value: "activity",
            label: "Activity",
            badge: String(model.activity.length),
          },
        ]}
      />

      <TabPanel
        idBase={ID_BASE}
        value="overview"
        active={activeTab === "overview"}
      >
        <OrderOverview
          identity={model.identity}
          patient={model.patient}
          clientProvider={model.clientProvider}
        />
      </TabPanel>
      <TabPanel idBase={ID_BASE} value="tests" active={activeTab === "tests"}>
        <OrderedTestsTable rows={model.tests} />
      </TabPanel>
      <TabPanel
        idBase={ID_BASE}
        value="specimens"
        active={activeTab === "specimens"}
      >
        <RelatedSpecimensTable rows={model.specimens} />
      </TabPanel>
      <TabPanel
        idBase={ID_BASE}
        value="activity"
        active={activeTab === "activity"}
      >
        <OrderActivityTimeline events={model.activity} />
      </TabPanel>
    </div>
  );
}
