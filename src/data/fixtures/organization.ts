/**
 * Organization master data — the canonical fictional laboratory
 * "Northstar Diagnostics". All addresses and identifiers are invented and do not
 * reproduce any real laboratory. No regulatory / accreditation / phone / gov IDs.
 */
import type {
  Organization,
  Facility,
  Department,
  CollectionSite,
} from "../../domain/index.js";

const TZ = "America/Chicago";

export const ORGANIZATIONS = [
  {
    id: "ORG-DEMO-001",
    name: "Northstar Diagnostics",
    code: "NSD",
    primaryFacilityId: "FAC-DEMO-001",
    facilityIds: ["FAC-DEMO-001"],
  },
] as const satisfies readonly Organization[];

export const FACILITIES = [
  {
    id: "FAC-DEMO-001",
    organizationId: "ORG-DEMO-001",
    name: "Northstar Central Laboratory",
    code: "NCL",
    type: "central-laboratory",
    address: {
      line1: "4200 Halden Parkway",
      city: "Northgate",
      region: "MN",
      postalCode: "55401",
      country: "USA",
    },
    timezone: TZ,
    departmentIds: [
      "DEP-DEMO-HEM",
      "DEP-DEMO-CHE",
      "DEP-DEMO-MIC",
      "DEP-DEMO-MOL",
      "DEP-DEMO-IMM",
      "DEP-DEMO-HIS",
    ],
    active: true,
  },
] as const satisfies readonly Facility[];

export const DEPARTMENTS = [
  {
    id: "DEP-DEMO-HEM",
    facilityId: "FAC-DEMO-001",
    name: "Hematology",
    code: "HEM",
    discipline: "hematology",
    active: true,
  },
  {
    id: "DEP-DEMO-CHE",
    facilityId: "FAC-DEMO-001",
    name: "Clinical Chemistry",
    code: "CHE",
    discipline: "clinical-chemistry",
    active: true,
  },
  {
    id: "DEP-DEMO-MIC",
    facilityId: "FAC-DEMO-001",
    name: "Microbiology",
    code: "MIC",
    discipline: "microbiology",
    active: true,
  },
  {
    id: "DEP-DEMO-MOL",
    facilityId: "FAC-DEMO-001",
    name: "Molecular Diagnostics",
    code: "MOL",
    discipline: "molecular-diagnostics",
    active: true,
  },
  {
    id: "DEP-DEMO-IMM",
    facilityId: "FAC-DEMO-001",
    name: "Immunology",
    code: "IMM",
    discipline: "immunology",
    active: true,
  },
  {
    id: "DEP-DEMO-HIS",
    facilityId: "FAC-DEMO-001",
    name: "Histopathology",
    code: "HIS",
    discipline: "histopathology",
    active: true,
  },
] as const satisfies readonly Department[];

export const COLLECTION_SITES = [
  {
    id: "SITE-DEMO-RIVERSIDE",
    organizationId: "ORG-DEMO-001",
    name: "Riverside Collection Center",
    code: "RVS",
    address: {
      line1: "18 Riverside Walk",
      city: "Riverside",
      region: "MN",
      postalCode: "55412",
      country: "USA",
    },
    timezone: TZ,
    operatingStatus: "open",
    active: true,
  },
  {
    id: "SITE-DEMO-LAKESIDE",
    organizationId: "ORG-DEMO-001",
    name: "Lakeside Collection Center",
    code: "LKS",
    address: {
      line1: "77 Lakeside Avenue",
      city: "Lakeside",
      region: "MN",
      postalCode: "55420",
      country: "USA",
    },
    timezone: TZ,
    operatingStatus: "open",
    active: true,
  },
  {
    id: "SITE-DEMO-WESTFIELD",
    organizationId: "ORG-DEMO-001",
    name: "Westfield Collection Center",
    code: "WSF",
    address: {
      line1: "305 Westfield Road",
      city: "Westfield",
      region: "MN",
      postalCode: "55437",
      country: "USA",
    },
    timezone: TZ,
    operatingStatus: "closed",
    active: true,
  },
] as const satisfies readonly CollectionSite[];
