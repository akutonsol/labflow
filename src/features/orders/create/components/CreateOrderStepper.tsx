import { Stepper } from "../../../../components/ui/index.js";
import { CREATE_ORDER_STEPS } from "./createOrderSteps.js";

export interface CreateOrderStepperProps {
  currentIndex: number;
  maxReachableIndex: number;
  onStepSelect: (index: number) => void;
}

/** The Create Order progress stepper (thin wrapper over the generic Stepper). */
export function CreateOrderStepper({
  currentIndex,
  maxReachableIndex,
  onStepSelect,
}: CreateOrderStepperProps) {
  return (
    <Stepper
      label="Create order steps"
      steps={CREATE_ORDER_STEPS}
      currentIndex={currentIndex}
      maxReachableIndex={maxReachableIndex}
      onStepSelect={onStepSelect}
    />
  );
}
