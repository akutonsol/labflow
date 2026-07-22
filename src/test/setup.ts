import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup, configure } from "@testing-library/react";

// Lazy feature routes resolve their chunk via dynamic import(); under the full
// parallel suite that first paint can exceed Testing Library's 1000ms `findBy*`
// default, causing rare, environment-only flakes on the "renders one h1 via
// AppRoutes" tests. Raise the async-util timeout — this changes no test's intent,
// only how long a `findBy*`/`waitFor` will keep polling for the expected element.
configure({ asyncUtilTimeout: 5000 });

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
// Install deterministic in-memory `localStorage` AND `sessionStorage`. jsdom's
// native `sessionStorage` is a Proxy whose `setItem` a spy cannot reliably wrap
// (unlike this plain instance), so providing a spyable instance lets tests attach
// a real behavioral assertion that no code writes to session storage — without
// weakening the check. (Production uses the browser's own storage.)
function installStorage(name: "localStorage" | "sessionStorage") {
  const storage = new MemoryStorage();
  Object.defineProperty(globalThis, name, {
    value: storage,
    configurable: true,
  });
  if (typeof globalThis.window !== "undefined") {
    Object.defineProperty(globalThis.window, name, {
      value: storage,
      configurable: true,
    });
  }
}
installStorage("localStorage");
installStorage("sessionStorage");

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
