/**
 * Equipment Registry feature (Phase 8A). A read-only registry of the fictional
 * stored laboratory equipment at `/equipment`. The route lazy-imports
 * `components/EquipmentPage`. No instrument control, maintenance scheduling,
 * calibration, telemetry, or mutation.
 */
export * from "./model/index.js";
export {
  EquipmentPage,
  type EquipmentPageProps,
} from "./components/EquipmentPage.js";
