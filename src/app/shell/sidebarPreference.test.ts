import { describe, it, expect } from "vitest";
import {
  DEFAULT_COLLAPSED,
  SIDEBAR_STORAGE_KEY,
  readCollapsed,
  writeCollapsed,
} from "./sidebarPreference.js";

function memoryStorage(seed: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(seed));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => (map.has(k) ? (map.get(k) as string) : null),
    key: (i) => Array.from(map.keys())[i] ?? null,
    removeItem: (k) => void map.delete(k),
    setItem: (k, v) => void map.set(k, v),
  };
}

const throwingStorage: Storage = {
  get length(): number {
    throw new Error("blocked");
  },
  clear: () => {
    throw new Error("blocked");
  },
  getItem: () => {
    throw new Error("blocked");
  },
  key: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

describe("sidebar preference", () => {
  it("reads persisted true/false", () => {
    expect(
      readCollapsed(memoryStorage({ [SIDEBAR_STORAGE_KEY]: "true" })),
    ).toBe(true);
    expect(
      readCollapsed(memoryStorage({ [SIDEBAR_STORAGE_KEY]: "false" })),
    ).toBe(false);
  });

  it("falls back to default for missing or invalid values", () => {
    expect(readCollapsed(memoryStorage())).toBe(DEFAULT_COLLAPSED);
    expect(
      readCollapsed(memoryStorage({ [SIDEBAR_STORAGE_KEY]: "yes-please" })),
    ).toBe(DEFAULT_COLLAPSED);
    expect(readCollapsed(memoryStorage({ [SIDEBAR_STORAGE_KEY]: "1" }))).toBe(
      DEFAULT_COLLAPSED,
    );
  });

  it("round-trips through storage", () => {
    const store = memoryStorage();
    writeCollapsed(true, store);
    expect(store.getItem(SIDEBAR_STORAGE_KEY)).toBe("true");
    expect(readCollapsed(store)).toBe(true);
  });

  it("never throws when storage is unavailable", () => {
    expect(readCollapsed(throwingStorage)).toBe(DEFAULT_COLLAPSED);
    expect(() => writeCollapsed(true, throwingStorage)).not.toThrow();
  });
});
