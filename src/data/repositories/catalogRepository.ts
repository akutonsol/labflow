/** Read-only test-catalog queries. No mutation methods. */
import type {
  TestDefinition,
  TestPanel,
  ReferenceRange,
} from "../../domain/index.js";
import { DEMO_DATASET } from "../dataset.js";
import type { ListResult, PageInput } from "./types.js";
import { includesText, paginate, sortBy } from "./query.js";

export const catalogRepository = {
  listTestDefinitions(
    search?: string,
    page?: PageInput,
  ): ListResult<TestDefinition> {
    const filtered = DEMO_DATASET.testDefinitions.filter(
      (t) => includesText(t.name, search) || includesText(t.code, search),
    );
    return paginate(
      sortBy(filtered, (t) => t.name),
      page,
    );
  },
  getTestDefinition(id: string): TestDefinition | undefined {
    return DEMO_DATASET.testDefinitions.find((t) => t.id === id);
  },
  listTestsByDepartment(departmentId: string): readonly TestDefinition[] {
    return sortBy(
      DEMO_DATASET.testDefinitions.filter(
        (t) => t.departmentId === departmentId,
      ),
      (t) => t.name,
    );
  },

  listPanels(): readonly TestPanel[] {
    return sortBy(DEMO_DATASET.testPanels, (p) => p.name);
  },
  getPanel(id: string): TestPanel | undefined {
    return DEMO_DATASET.testPanels.find((p) => p.id === id);
  },

  listReferenceRangesByTest(
    testDefinitionId: string,
  ): readonly ReferenceRange[] {
    return sortBy(
      DEMO_DATASET.referenceRanges.filter(
        (r) => r.testDefinitionId === testDefinitionId,
      ),
      (r) => r.id,
    );
  },
} as const;
