/// <reference types="node" />
import { describe, it, expect } from "vitest";
import { readFileSync, statSync } from "node:fs";
import { dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Proves the domain presentation boundary: starting from the status/display
 * barrels and the /foundation preview, no transitively-reachable owned module
 * imports Zod, the schema-bearing `domain/index` barrel, or a schema module.
 * This is what keeps runtime validation out of the browser bundle.
 */

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const IMPORT_RE = /import\s+(?:type\s+)?[^'"]*from\s+["']([^"']+)["']/g;

function resolveImport(fromFile: string, spec: string): string | null {
  if (!spec.startsWith(".")) return null; // package import (e.g. react, lucide-react)
  let p = resolve(dirname(fromFile), spec.replace(/\.js$/, ".ts"));
  try {
    statSync(p);
    return p;
  } catch {
    p = p.replace(/\.ts$/, ".tsx");
    try {
      statSync(p);
      return p;
    } catch {
      return null;
    }
  }
}

/** All owned modules reachable from the entry files (excludes package deps). */
function reachable(entries: string[]): Set<string> {
  const seen = new Set<string>();
  const stack = [...entries];
  while (stack.length) {
    const file = stack.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const src = readFileSync(file, "utf8");
    let m: RegExpExecArray | null;
    IMPORT_RE.lastIndex = 0;
    while ((m = IMPORT_RE.exec(src))) {
      const resolved = resolveImport(file, m[1]!);
      if (resolved) stack.push(resolved);
    }
  }
  return seen;
}

const ENTRIES = [
  resolve(ROOT, "components/status/index.ts"),
  resolve(ROOT, "components/display/index.ts"),
  resolve(ROOT, "preview/FoundationPreview.tsx"),
];

describe("domain presentation boundary", () => {
  const modules = [...reachable(ENTRIES)].filter(
    (f) => !/\.test\.tsx?$/.test(f),
  );

  it("reaches a non-trivial module graph", () => {
    expect(modules.length).toBeGreaterThan(5);
  });

  it("no presentation-reachable module imports Zod", () => {
    const offenders = modules.filter((f) =>
      /from\s+["']zod["']/.test(readFileSync(f, "utf8")),
    );
    expect(offenders.map((f) => relative(ROOT, f))).toEqual([]);
  });

  it("no presentation-reachable module imports the schema barrel or schema modules", () => {
    const offenders = modules.filter((f) => {
      const src = readFileSync(f, "utf8");
      return (
        /from\s+["'][^"']*domain\/index(\.js)?["']/.test(src) ||
        /from\s+["'][^"']*\/(schemas|classificationSchemas)(\.js)?["']/.test(
          src,
        )
      );
    });
    expect(offenders.map((f) => relative(ROOT, f))).toEqual([]);
  });
});
