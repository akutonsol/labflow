/// <reference types="node" />
import { describe, it, expect } from "vitest";
import { readFileSync, statSync } from "node:fs";
import { dirname, resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Proves the presentation/data boundary. Starting from the status/display/data
 * barrels and the /foundation preview, no transitively-reachable owned module
 * imports Zod, the schema-bearing `domain/index` barrel, a schema module, the
 * repository/fixtures **data layer** (`src/data`), or feature pages (`src/pages`).
 * Import targets are resolved to absolute paths, so `src/data` is distinguished
 * from the `src/components/data` component layer.
 */

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const IMPORT_RE = /import\s+(?:type\s+)?[^'"]*from\s+["']([^'"]+)["']/g;

function resolveImport(fromFile: string, spec: string): string | null {
  if (!spec.startsWith(".")) return null; // external package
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

function reachable(entries: string[]): { file: string; imports: string[] }[] {
  const seen = new Map<string, string[]>();
  const stack = [...entries];
  while (stack.length) {
    const file = stack.pop()!;
    if (seen.has(file)) continue;
    const src = readFileSync(file, "utf8");
    const resolvedImports: string[] = [];
    let m: RegExpExecArray | null;
    IMPORT_RE.lastIndex = 0;
    while ((m = IMPORT_RE.exec(src))) {
      const r = resolveImport(file, m[1]!);
      if (r) {
        resolvedImports.push(r);
        stack.push(r);
      }
    }
    seen.set(file, resolvedImports);
  }
  return [...seen.entries()].map(([file, imports]) => ({ file, imports }));
}

const ENTRIES = [
  resolve(SRC, "components/status/index.ts"),
  resolve(SRC, "components/display/index.ts"),
  resolve(SRC, "components/data/index.ts"),
  resolve(SRC, "components/charts/index.ts"),
  resolve(SRC, "preview/FoundationPreview.tsx"),
];

const under = (p: string, ...segs: string[]) =>
  p.startsWith(resolve(SRC, ...segs) + sep);

describe("presentation/data import boundary", () => {
  const graph = reachable(ENTRIES).filter((n) => !/\.test\.tsx?$/.test(n.file));
  const rel = (f: string) => relative(SRC, f);

  it("reaches a non-trivial module graph", () => {
    expect(graph.length).toBeGreaterThan(10);
  });

  it("no reachable module imports Zod", () => {
    const offenders = graph
      .filter((n) => /from\s+["']zod["']/.test(readFileSync(n.file, "utf8")))
      .map((n) => rel(n.file));
    expect(offenders).toEqual([]);
  });

  it("no reachable module imports the schema barrel or schema modules", () => {
    const offenders = graph
      .filter((n) => {
        const src = readFileSync(n.file, "utf8");
        return (
          /from\s+["'][^"']*domain\/index(\.js)?["']/.test(src) ||
          /from\s+["'][^"']*\/(schemas|classificationSchemas)(\.js)?["']/.test(
            src,
          )
        );
      })
      .map((n) => rel(n.file));
    expect(offenders).toEqual([]);
  });

  it("no reachable module imports the repository/fixtures data layer or feature pages", () => {
    const offenders: string[] = [];
    for (const node of graph) {
      for (const target of node.imports) {
        if (under(target, "data") || under(target, "pages")) {
          offenders.push(`${rel(node.file)} → ${rel(target)}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
