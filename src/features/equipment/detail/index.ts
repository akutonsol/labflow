/**
 * Equipment Detail feature (Phase 8B). A read-only detail of ONE fictional stored
 * equipment item at `/equipment/:equipmentId`, with URL-driven Overview / Maintenance
 * tabs. The route lazy-imports `components/EquipmentDetailsPage`. No instrument
 * control, maintenance scheduling, calibration, telemetry, or mutation.
 */
export * from "./model/index.js";
export {
  EquipmentDetailsPage,
  type EquipmentDetailsPageProps,
} from "./components/EquipmentDetailsPage.js";
