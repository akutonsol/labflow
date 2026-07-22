/** The four Create Order steps, in order. Kept in its own module so the stepper
 * component file only exports a component (clean fast-refresh boundary). */
export const CREATE_ORDER_STEPS = [
  { label: "Patient & client" },
  { label: "Tests" },
  { label: "Collection details" },
  { label: "Review" },
] as const;
