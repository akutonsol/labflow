/** Read-only organization queries. No mutation methods. */
import type {
  Organization,
  Facility,
  Department,
  CollectionSite,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import { sortBy } from "./query.js";

export const organizationRepository = {
  getOrganization(): Organization | undefined {
    return DEMO_DATASET.organizations[0];
  },
  getPrimaryFacility(): Facility | undefined {
    const org = DEMO_DATASET.organizations[0];
    return DEMO_DATASET.facilities.find((f) => f.id === org?.primaryFacilityId);
  },
  listDepartments(): readonly Department[] {
    return sortBy(DEMO_DATASET.departments, (d) => d.name);
  },
  listCollectionSites(): readonly CollectionSite[] {
    return sortBy(DEMO_DATASET.collectionSites, (s) => s.name);
  },
} as const;
