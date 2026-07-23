/**
 * Equipment feature area. Phase 8A ships the read-only Equipment Registry
 * (`/equipment`); Phase 8B adds the read-only Equipment Detail
 * (`/equipment/:equipmentId`) with URL-driven Overview / Maintenance tabs.
 */
export {
  EquipmentPage,
  type EquipmentPageProps,
} from "./list/components/EquipmentPage.js";
export {
  EquipmentDetailsPage,
  type EquipmentDetailsPageProps,
} from "./detail/components/EquipmentDetailsPage.js";
