/**
 * Create Order model barrel. Pure core (types, options builder, review) + Zod
 * form schema + data-layer adapter. Only the adapter reaches the dataset; the
 * schema is the sole Zod importer (loaded with the create-order route). No React.
 */
export * from "./types.js";
export { buildCreateOrderOptions } from "./buildCreateOrderOptions.js";
export { buildOrderReview } from "./review.js";
export { createOrderFormSchema, type CreateOrderSchema } from "./formSchema.js";
export {
  createOrderSource,
  buildDemoCreateOrderOptions,
  createOrderDefaults,
} from "./demoAdapter.js";
