import { describe, it, expect } from "vitest";
import {
  DEFAULT_MODE,
  STORAGE_KEY,
  applyMode,
  isThemeMode,
  readStoredMode,
  resolveMode,
  writeStoredMode,
} from "./themeMode.js";

/** In-memory Storage stand-in. */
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

/** Storage that throws on every access (private mode / blocked cookies). */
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

const matchMediaFake =
  (dark: boolean): typeof globalThis.matchMedia =>
  (query: string) =>
    ({ matches: dark, media: query }) as MediaQueryList;

describe("theme-mode preference behavior", () => {
  it("guards valid modes", () => {
    expect(isThemeMode("light")).toBe(true);
    expect(isThemeMode("dark")).toBe(true);
    expect(isThemeMode("auto")).toBe(true);
    expect(isThemeMode("neon")).toBe(false);
    expect(isThemeMode(null)).toBe(false);
  });

  it("reads a persisted valid mode and ignores garbage", () => {
    expect(readStoredMode(memoryStorage({ [STORAGE_KEY]: "dark" }))).toBe(
      "dark",
    );
    expect(
      readStoredMode(memoryStorage({ [STORAGE_KEY]: "bogus" })),
    ).toBeNull();
    expect(readStoredMode(memoryStorage())).toBeNull();
  });

  it("round-trips through storage", () => {
    const store = memoryStorage();
    writeStoredMode("auto", store);
    expect(store.getItem(STORAGE_KEY)).toBe("auto");
    expect(readStoredMode(store)).toBe("auto");
  });

  it("falls back safely when storage is unavailable", () => {
    expect(readStoredMode(throwingStorage)).toBeNull();
    expect(() => writeStoredMode("dark", throwingStorage)).not.toThrow();
  });

  it("resolves auto against the system preference", () => {
    expect(resolveMode("light", matchMediaFake(true))).toBe("light");
    expect(resolveMode("dark", matchMediaFake(false))).toBe("dark");
    expect(resolveMode("auto", matchMediaFake(true))).toBe("dark");
    expect(resolveMode("auto", matchMediaFake(false))).toBe("light");
  });

  it("defaults to the flagship light mode", () => {
    expect(DEFAULT_MODE).toBe("light");
  });

  it("writes data-theme and data-mode onto a root element", () => {
    const el = document.createElement("html");
    applyMode("dark", el);
    expect(el.getAttribute("data-theme")).toBe("labflow");
    expect(el.getAttribute("data-mode")).toBe("dark");
  });
});
