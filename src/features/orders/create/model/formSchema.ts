/**
 * Feature-owned **frontend** validation schema for the Create Order form. Zod is
 * intentionally loaded for this route only. The schema validates over the IDs in
 * the provided options — it performs **no** medical validation, diagnosis, result
 * interpretation, or server-uniqueness claim. Cross-field provider↔client checks
 * are explicit. It does not duplicate the general domain schema barrel.
 */
import { z } from "zod";
import { ORDER_PRIORITY_VALUES } from "../../../../domain/definitions.js";
import {
  CLINICAL_NOTE_MAX,
  COLLECTION_INSTRUCTIONS_MAX,
  type CreateOrderOptions,
} from "./types.js";

export function createOrderFormSchema(options: CreateOrderOptions) {
  const patientIds = new Set(options.patients.map((p) => p.id));
  const clientIds = new Set(options.clients.map((c) => c.id));
  const siteIds = new Set(options.collectionSites.map((s) => s.id));
  const testIds = new Set(options.testDefinitions.map((t) => t.id));
  const providerToClient = new Map(
    options.providers.map((p) => [p.id, p.clientId] as const),
  );
  const facilityId = options.destinationFacility.id;

  return z
    .object({
      patientId: z
        .string()
        .refine((v) => patientIds.has(v), "Select a patient."),
      clientId: z.string().refine((v) => clientIds.has(v), "Select a client."),
      referringProviderId: z.string().min(1, "Select a referring provider."),
      collectionSiteId: z
        .string()
        .refine((v) => siteIds.has(v), "Select a collection site."),
      destinationFacilityId: z
        .string()
        .refine((v) => v === facilityId, "Select a destination facility."),
      priority: z.enum(ORDER_PRIORITY_VALUES),
      testDefinitionIds: z
        .array(z.string())
        .min(1, "Select at least one test.")
        .refine(
          (a) => new Set(a).size === a.length,
          "Duplicate tests are not allowed.",
        )
        .refine(
          (a) => a.every((id) => testIds.has(id)),
          "One or more selected tests are not in the catalog.",
        ),
      requestedCollectionDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid collection date."),
      requestedCollectionTime: z
        .string()
        .regex(/^\d{2}:\d{2}$/, "Enter a valid collection time."),
      clinicalNote: z
        .string()
        .max(
          CLINICAL_NOTE_MAX,
          `Keep the note under ${CLINICAL_NOTE_MAX} characters.`,
        ),
      collectionInstructions: z
        .string()
        .max(
          COLLECTION_INSTRUCTIONS_MAX,
          `Keep the instructions under ${COLLECTION_INSTRUCTIONS_MAX} characters.`,
        ),
    })
    .superRefine((val, ctx) => {
      // Explicit cross-field rule: the provider must belong to the client.
      if (val.referringProviderId) {
        const client = providerToClient.get(val.referringProviderId);
        if (client === undefined || client !== val.clientId) {
          ctx.addIssue({
            code: "custom",
            path: ["referringProviderId"],
            message:
              "This referring provider does not belong to the selected client.",
          });
        }
      }
    });
}

export type CreateOrderSchema = ReturnType<typeof createOrderFormSchema>;
