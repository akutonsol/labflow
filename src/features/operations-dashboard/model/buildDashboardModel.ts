/**
 * Canonical builder for the Operations Overview dashboard model.
 *
 * `buildOperationsDashboardModel(source, clock)` is a **pure** function: given
 * source collections and a deterministic clock it returns the same model every
 * time, mutates nothing, reads no wall clock, and touches no browser API. The
 * demo/production adapter (see `demoAdapter.ts`) supplies `source` from the
 * repositories/fixtures; this file has no knowledge of where the data came from.
 */
import { DEMO_TODAY, DEMO_NOW } from "../../../demo/clock.js";
import {
  DashboardModelError,
  type DashboardClock,
  type DashboardMeta,
  type DashboardSource,
  type OperationsDashboardModel,
} from "./types.js";
import { windowStartDate } from "./selectors.js";
import {
  DASHBOARD_CONSTANTS,
  buildLookups,
  buildSpecimensReceivedKpi,
  buildPendingAccessioningKpi,
  buildActiveWorkKpi,
  buildAwaitingReviewKpi,
  buildTurnaroundComplianceKpi,
  buildSpecimensByDepartment,
  buildTurnaroundTrend,
  buildWorkItemStatusDistribution,
  buildPriorityWorkQueue,
  buildRecentSpecimenActivity,
  buildEquipmentAttention,
  buildCriticalExceptions,
} from "./aggregations.js";

const TIMEZONE = "America/Chicago";

function buildMeta(
  source: DashboardSource,
  clock: DashboardClock,
): DashboardMeta {
  const { organization, facility } = source;
  if (!organization) {
    throw new DashboardModelError(
      "Cannot build dashboard model: organization metadata is missing.",
    );
  }
  if (!facility) {
    throw new DashboardModelError(
      "Cannot build dashboard model: facility metadata is missing.",
    );
  }

  const days = DASHBOARD_CONSTANTS.windowDays;
  const startDate = windowStartDate(clock.today, days);

  return {
    organizationName: organization.name,
    facilityName: facility.name,
    dashboardLabel: "Operations Overview",
    dashboardDescription:
      "At-a-glance laboratory operations for the demonstration date.",
    today: clock.today,
    now: clock.now,
    timezone: TIMEZONE,
    dataContextLabel: "Fictional demonstration data",
    window: {
      key: "trailing-14-day",
      days,
      startDate,
      endDate: clock.today,
      label: `Trailing ${days} days (${startDate} – ${clock.today})`,
    },
  };
}

export function buildOperationsDashboardModel(
  source: DashboardSource,
  clock: DashboardClock,
): OperationsDashboardModel {
  const meta = buildMeta(source, clock);
  const lookups = buildLookups(source);

  return {
    meta,
    kpis: {
      specimensReceivedToday: buildSpecimensReceivedKpi(source, clock),
      pendingAccessioning: buildPendingAccessioningKpi(source, clock),
      activeWorkItems: buildActiveWorkKpi(source, clock),
      awaitingResultReview: buildAwaitingReviewKpi(source, clock, lookups),
      turnaroundCompliance: buildTurnaroundComplianceKpi(source, clock),
    },
    visualizations: {
      specimensByDepartment: buildSpecimensByDepartment(source, clock),
      turnaroundTrend: buildTurnaroundTrend(source, clock),
      workItemStatusDistribution: buildWorkItemStatusDistribution(source),
    },
    attention: {
      priorityWorkQueue: buildPriorityWorkQueue(source, clock, lookups),
      recentSpecimenActivity: buildRecentSpecimenActivity(source, lookups),
      equipmentAttention: buildEquipmentAttention(source, lookups),
      criticalExceptions: buildCriticalExceptions(source),
    },
  };
}

/** Convenience clock built from the frozen demo anchors. */
export const DEMO_DASHBOARD_CLOCK: DashboardClock = {
  today: DEMO_TODAY,
  now: DEMO_NOW,
};
