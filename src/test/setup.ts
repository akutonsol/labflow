import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// jsdom under Node 26 does not expose a Storage implementation, and Node's own
// experimental global localStorage is disabled (and warns when read). Install a
// deterministic in-memory localStorage for tests so shell-preference code
// behaves as it does in a real browser. (Production uses the browser's own.)
class MemoryStorage implements Storage {
  #map = new Map<string, string>();
  get length() {
    return this.#map.size;
  }
  clear() {
    this.#map.clear();
  }
  getItem(key: string) {
    return this.#map.has(key) ? (this.#map.get(key) as string) : null;
  }
  key(index: number) {
    return Array.from(this.#map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.#map.delete(key);
  }
  setItem(key: string, value: string) {
    this.#map.set(key, String(value));
  }
}
const storage = new MemoryStorage();
Object.defineProperty(globalThis, "localStorage", {
  value: storage,
  configurable: true,
});
if (typeof globalThis.window !== "undefined") {
  Object.defineProperty(globalThis.window, "localStorage", {
    value: storage,
    configurable: true,
  });
}

// jsdom has no ResizeObserver, which Recharts' ResponsiveContainer constructs.
// Provide a no-op stub so charts mount in tests (they render at 0×0 and we assert
// on their accessible text summaries/legends, not the SVG geometry).
if (typeof globalThis.ResizeObserver === "undefined") {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver =
    ResizeObserverStub as unknown as typeof ResizeObserver;
}

// Unmount React trees between tests to keep the jsdom DOM isolated.
afterEach(() => {
  cleanup();
});
