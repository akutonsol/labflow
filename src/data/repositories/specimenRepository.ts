/** Read-only specimen queries. No accession/reject — read only. */
import type {
  Specimen,
  Aliquot,
  SpecimenStatus,
  SpecimenIntegrity,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import type { ListResult, PageInput } from "./types.js";
import { includesText, matchesAny, paginate, sortBy } from "./query.js";

export interface SpecimenFilters {
  readonly status?: readonly SpecimenStatus[];
  readonly integrity?: readonly SpecimenIntegrity[];
  readonly departmentId?: string;
  readonly orderId?: string;
  readonly search?: string;
}

export const specimenRepository = {
  list(filters: SpecimenFilters = {}, page?: PageInput): ListResult<Specimen> {
    const filtered = DEMO_DATASET.specimens.filter(
      (s) =>
        matchesAny(s.status, filters.status) &&
        matchesAny(s.integrity, filters.integrity) &&
        (filters.departmentId === undefined ||
          s.departmentId === filters.departmentId) &&
        (filters.orderId === undefined || s.orderId === filters.orderId) &&
        includesText(s.accessionNumber, filters.search),
    );
    return paginate(
      sortBy(filtered, (s) => s.accessionNumber),
      page,
    );
  },
  getById(id: string): Specimen | undefined {
    return DEMO_DATASET.specimens.find((s) => s.id === id);
  },
  listByOrder(orderId: string): readonly Specimen[] {
    return sortBy(
      DEMO_DATASET.specimens.filter((s) => s.orderId === orderId),
      (s) => s.accessionNumber,
    );
  },
  listAliquots(specimenId: string): readonly Aliquot[] {
    return sortBy(
      DEMO_DATASET.aliquots.filter((a) => a.parentSpecimenId === specimenId),
      (a) => a.id,
    );
  },
} as const;
