/**
 * Everything a full-text pool needs to know about the code, in one read of about 5,000 tokens.
 *
 *   npx tsx scripts/reasoning/pool-kit.ts
 *   npx tsx scripts/reasoning/pool-kit.ts --kind relative-effect --kind observed-proportion
 *   npx tsx scripts/reasoning/pool-kit.ts --kind continuous-summary --field groups --field difference
 *
 * The ingestion ledger's diagnosis of pools 180 to 187 and of the generator worker found half of every worker's
 * context spent on reading source files, the same ones again and again: src/lib/paper-result.ts seven times in one
 * pool. A worker that reads this instead needs no source file to write a pool. It is generated from the code each
 * time, so it cannot drift: real full-text examples, the types a pool module fills, the smallest pool
 * written with definePool, and the line that registers it.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { PaperResultSchema } from "../../src/lib/paper-result";
import { INFERENCES } from "../../src/lib/reasoning/inferences";
import { resultProblems } from "./result-problems";

type Row = { kind: string; source?: { section?: string; location?: string; text: string } } & Record<string, unknown>;

/** Reserve two of the examples for table rows, even as the most common kinds change. */
export function exampleRows(dir = resolve("src/data"), top = 8): Row[] {
  const byKind = new Map<string, Row[]>();
  const tables = new Map<string, Row[]>([["reported-percentage", []], ["observed-proportion", []]]);
  const pair = (r: Row) => `${r.kind}/${String(r.endpointType ?? "")}`;
  for (const f of readdirSync(dir).filter(f => /^paper-results.*\.json$/.test(f)).sort()) {
    const data = JSON.parse(readFileSync(join(dir, f), "utf8")) as Record<string, Row[]>;
    for (const rows of Object.values(data)) for (const r of rows) {
      if (!r?.kind || r.source?.section !== "full-text") continue;
      if (r.id && r.cohort && /^table\s*\d/i.test(r.source.location ?? "") && r.source.text.includes("|")) {
        tables.get(r.kind)?.push(r);
      }
      const key = pair(r);
      const group = byKind.get(key);
      if (group) group.push(r);
      else byKind.set(key, [r]);
    }
  }
  // Use the lower third by length to keep the repeated prompt compact.
  function example(rows: Row[]) {
    const sized = rows.map(r => [JSON.stringify(r).length, r] as const).sort((a, b) => a[0] - b[0]);
    // Older rows may parse while lacking the id, cohort or timing required of new batches.
    const start = Math.floor(sized.length / 3);
    for (let i = 0; i < sized.length; i++) {
      const row = sized[(start + i) % sized.length][1];
      const parsed = PaperResultSchema.safeParse(row);
      if (parsed.success && !resultProblems(parsed.data).length) return row;
    }
    throw Error("No batch-ready example of " + pair(rows[0]));
  }
  const pinned = [...tables.values()].filter(rows => rows.length).map(example);
  for (const r of pinned) byKind.delete(pair(r));
  const common = [...byKind.values()].sort((a, b) => b.length - a.length);
  return [...pinned.slice(0, top), ...common.slice(0, Math.max(0, top - pinned.length)).map(example)];
}

function between(text: string, from: RegExp, to: RegExp) {
  const a = text.search(from);
  const b = text.slice(a).search(to);
  return a < 0 ? "" : text.slice(a, b < 0 ? undefined : a + b);
}

type InputShape = { properties: Record<string, { const?: string; type?: string; enum?: string[] }>; required?: string[] };

function inputFields(kind: string) {
  const options = z.toJSONSchema(PaperResultSchema, { io: "input" }).oneOf as InputShape[];
  const variant = options.find(v => v.properties.kind.const === kind);
  if (!variant) throw Error("Choose a kind from " + options.map(v => v.properties.kind.const).join(", "));
  return variant;
}

/** Read the input schema on demand. Refinements and provenance checks still run in check-results. */
export function describeKind(kind: string, requested?: string | string[]) {
  const variant = inputFields(kind);
  const fields = variant.properties;
  if (requested) {
    return (Array.isArray(requested) ? requested : [requested]).map(field => {
      if (!Object.hasOwn(fields, field)) throw Error(kind + " has no field " + field);
      return JSON.stringify(fields[field]);
    }).join("\n");
  }
  return [
    kind + " input fields (? optional in the schema)",
    ...Object.entries(fields).map(([name, value]) =>
      name + (variant.required?.includes(name) ? "" : "?") + " " + (value.enum?.join("|") ?? value.const ?? value.type ?? "union")),
    ...(Object.hasOwn(fields, "endpoint") ? ["Supply id and cohort for the batch checker. Timed results also need timeOrigin."] : []),
    "Use --field NAME for the nested input shape. Run check-results for cross-field and source checks.",
  ].join("\n");
}

export function kit() {
  const pool = readFileSync(resolve("src/data/reasoning/ingestion-pool.ts"), "utf8");
  const registry = readFileSync(resolve("src/data/reasoning/ingestion-pools.ts"), "utf8").trim().split("\n").pop();
  const smallest = readdirSync(resolve("src/data/reasoning"))
    .filter(f => /^ingestion-backfill-pool.*\.ts$/.test(f))
    .map(f => ({ f, text: readFileSync(resolve("src/data/reasoning", f), "utf8") }))
    .filter(x => x.text.includes("definePool("))
    .sort((a, b) => a.text.length - b.text.length)[0];
  return [
    "# Pool kit (generated by scripts/reasoning/pool-kit.ts; do not read the source files it summarises)",
    "",
    "## Table examples first, then common result rows",
    "Rows live in a new src/data/paper-results-fulltext-pool<N>.json keyed by PMID. Ids: <pmid>-<short-slug>.",
    "For exact fields run npx tsx scripts/reasoning/pool-kit.ts --kind relative-effect [--field effectTime].",
    'For full-text arm sizes in headings, add contextHeader: { location: "Table 1", text: "A (n=12) | B (n=15)" }. Quote exact cells.',
    "analysis (if stated): " + inputFields("reported-percentage").properties.analysis.enum!.join("|"),
    "inference: " + INFERENCES.join("|"),
    "Claims and defeaters may use only numbers in the cited evidence. For an interval spanning the null, write “crosses no effect”.",
    ...exampleRows().map(r => "- " + JSON.stringify(r)),
    "",
    "## What a pool module fills (src/data/reasoning/ingestion-pool.ts)",
    "No matching oncology slice? Keep results unbound with additions: {}, readings: [].",
    between(pool, /export type PoolDesign/, /const spansOne/).trim(),
    "",
    `## The smallest pool written with definePool: src/data/reasoning/${smallest?.f}`,
    smallest?.text.trim() ?? "(none)",
    "",
    "## Register it: append one line like this to src/data/reasoning/ingestion-pools.ts",
    registry ?? "",
  ].join("\n");
}

if (process.argv[1]?.endsWith("pool-kit.ts")) {
  const { values } = parseArgs({ options: { kind: { type: "string", multiple: true }, field: { type: "string", multiple: true } } });
  if (values.field && !values.kind) throw Error("--field requires --kind");
  console.log(values.kind?.map(kind => describeKind(kind, values.field)).join("\n") ?? kit());
}
