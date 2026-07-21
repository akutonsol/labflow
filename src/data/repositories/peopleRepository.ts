/** Read-only people & business-relationship queries. No mutation methods. */
import type {
  StaffUser,
  Client,
  ReferringProvider,
  DemoPatient,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import type { ListResult, PageInput } from "./types.js";
import { includesText, paginate, sortBy } from "./query.js";

export const peopleRepository = {
  listStaff(search?: string, page?: PageInput): ListResult<StaffUser> {
    const filtered = DEMO_DATASET.staffUsers.filter((u) =>
      includesText(u.displayName, search),
    );
    return paginate(
      sortBy(filtered, (u) => u.displayName),
      page,
    );
  },
  getStaff(id: string): StaffUser | undefined {
    return DEMO_DATASET.staffUsers.find((u) => u.id === id);
  },

  listClients(search?: string, page?: PageInput): ListResult<Client> {
    const filtered = DEMO_DATASET.clients.filter((c) =>
      includesText(c.organizationName, search),
    );
    return paginate(
      sortBy(filtered, (c) => c.organizationName),
      page,
    );
  },
  getClient(id: string): Client | undefined {
    return DEMO_DATASET.clients.find((c) => c.id === id);
  },

  listProviders(
    search?: string,
    page?: PageInput,
  ): ListResult<ReferringProvider> {
    const filtered = DEMO_DATASET.referringProviders.filter((p) =>
      includesText(p.displayName, search),
    );
    return paginate(
      sortBy(filtered, (p) => p.displayName),
      page,
    );
  },
  getProvider(id: string): ReferringProvider | undefined {
    return DEMO_DATASET.referringProviders.find((p) => p.id === id);
  },
  listProvidersByClient(clientId: string): readonly ReferringProvider[] {
    return sortBy(
      DEMO_DATASET.referringProviders.filter((p) => p.clientId === clientId),
      (p) => p.displayName,
    );
  },

  listPatients(search?: string, page?: PageInput): ListResult<DemoPatient> {
    const filtered = DEMO_DATASET.demoPatients.filter((p) =>
      includesText(p.displayName, search),
    );
    return paginate(
      sortBy(filtered, (p) => p.displayName),
      page,
    );
  },
  getPatient(id: string): DemoPatient | undefined {
    return DEMO_DATASET.demoPatients.find((p) => p.id === id);
  },
} as const;
