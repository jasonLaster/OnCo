/**
 * Everything a full-text pool needs to know about the code, in one read of about 5,000 tokens.
 *
 *   npx tsx scripts/reasoning/pool-kit.ts
 *   npx tsx scripts/reasoning/pool-kit.ts --slices
 *   npx tsx scripts/reasoning/pool-kit.ts --kind relative-effect,observed-proportion
 *   npx tsx scripts/reasoning/pool-kit.ts --kind relative-effect --kind observed-proportion
 *   npx tsx scripts/reasoning/pool-kit.ts --kind continuous-summary --field groups --field difference
 *   npx tsx scripts/reasoning/pool-kit.ts --slice metastatic-colorectal
 *   npx tsx scripts/reasoning/pool-kit.ts --slice metastatic-nsclc --match flaura
 *
 * The ingestion ledger's diagnosis of pools 180 to 187 and of the generator worker found half of every worker's
 * context spent on reading source files, the same ones again and again: src/lib/paper-result.ts seven times in one
 * pool. A worker that reads this instead needs no source file to write a pool. It is generated from the code each
 * time, so it cannot drift: real full-text examples, the types a pool module fills, the smallest pool
 * written with definePool, and the line that registers it.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { PaperResultSchema } from "../../src/lib/paper-result";
import { DefeaterSchema, ENDPOINTS, GAP_KEYS, type ClaimInput, type Cohort, type ResultBindingInput } from "../../src/lib/reasoning/argument-schema";
import { INFERENCES } from "../../src/lib/reasoning/inferences";
import { interventionKey } from "../../src/lib/reasoning/intervention";
import { DIMENSIONS, SituationOrUnionSchema, describeSituation, situationBranches, situationDimensions, type SituationOrUnion } from "../../src/lib/reasoning/situation";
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

// EvidenceLineSchema accepts a record. The stale-note gate restricts keys to
// real gaps on the line and these doubts. Read its private set without running tests.
function doubtKeys(): string[] {
  const gate = readFileSync(resolve("src/lib/reasoning/gates.test.ts"), "utf8");
  const keys = /const DOUBT_NOTE_KEYS\s*=\s*new Set\((\[[^\]]+\])\)/.exec(gate);
  if (!keys) throw Error("Cannot find DOUBT_NOTE_KEYS in the reasoning gates");
  const conditional = [...gate.matchAll(/live\.add\("([^"]+)"\)/g)].map(m => m[1]);
  return [...JSON.parse(keys[1]), ...conditional];
}

type Wiring = {
  cohorts: readonly Cohort[];
  claims: readonly ClaimInput[];
  bindings: readonly ResultBindingInput[];
};

// Keep whole IDs in the supplied order.
// A slice can have more than 7 KB of IDs alone, so show counts and allow lookup.
function compactList(items: string[], budget: number, total: number) {
  if (!items.length && total) return `(0 matching of ${total} total)`;
  const shown = [];
  for (const item of items) {
    budget -= Buffer.byteLength(item) + 1;
    if (budget < 0) break;
    shown.push(item);
  }
  return `(${shown.length}/${items.length}): ${shown.join(" ")}`;
}

type Preset = { name: string; situation: SituationOrUnion };

// One index per slice. Check against namedSlices in tests so discovery needn't load every pool.
function sliceIds() {
  const dir = resolve("src/data/reasoning");
  return readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(join(dir, entry.name, "index.ts")))
    .map(entry => entry.name).sort();
}

// Read evaluated exports so spreads, factory calls and eligibility unions retain their actual values.
export async function sliceGuide(name: string, slice: Wiring, match = "") {
  const presets: Preset[] = [];
  if (existsSync(resolve("src/data/reasoning", name, "situations.ts"))) {
    const moduleExports = await import(`../../src/data/reasoning/${name}/situations.ts`);
    for (const [key, value] of Object.entries(moduleExports)) {
      const parsed = SituationOrUnionSchema.safeParse(value);
      if (parsed.success) presets.push({ name: key, situation: parsed.data });
    }
  }
  return describeSlice(name, slice, match, presets);
}

export function describeSlice(name: string, slice: Wiring, match = "", presets: Preset[] = []) {
  const { cohorts, claims, bindings } = slice;
  const situations = [...bindings.flatMap(b => situationBranches(b.population)), ...claims.map(c => c.situation)];
  const keys = situationDimensions(...situations, ...presets.flatMap(p => situationBranches(p.situation)));
  const query = match.toLowerCase();
  const matches = cohorts.filter(c => c.id.includes(query) || c.trial?.includes(query) ||
    c.description.toLowerCase().includes(query));
  // Give more studies room on the shorter list. Preserve registry order within each tier and for --match.
  if (!query) matches.sort((a, b) => Number(!!a.containedIn) - Number(!!b.containedIn));
  const ids = matches.map(c => c.id);
  const allTokens = new Set([...bindings, ...claims].flatMap(row =>
    [...(row.intervention ?? []), ...(row.comparator ?? [])].map(interventionKey)));
  const tokens = [...allTokens].filter(token => token.toLowerCase().includes(query));
  const guide = [
    "slice " + name,
    "situation keys: cancer (corpus ID) and allowed values",
    ...keys.map(key => key + ": " + DIMENSIONS[key].join("|")),
    "example: " + (situations.length ? JSON.stringify(situations[0]) : "(none)"),
    "ENDPOINTS (readings and bindings): " + ENDPOINTS.join(" "),
    "PaperResult.endpoint is free-form. Use observation for comparatorKind or a typed intervention, never as an endpoint ID.",
    "applicability (actual gaps only): " + GAP_KEYS.join(" "),
    "Warning: use a situation key in applicability only if binding.population differs from claim.situation on that key. Otherwise put the note in defeater text to avoid stale keys in gates.test.ts.",
    "applicability (actual doubts only): " + doubtKeys().join(" "),
    "defeater kinds: " + DefeaterSchema.shape.kind.options.join(" "),
    "Use --match TEXT to filter cohorts (ID, trial, description) and intervention tokens.",
  ].join("\n");
  // Keep the original sheet budget, with up to 2 KB extra for presets. If the full descriptions
  // crowd out the IDs, list every name and let --match expand a whole preset without truncation.
  const describePreset = (p: Preset) => p.name + ": " + describeSituation(p.situation);
  const examples = presets.map(describePreset).join("\n");
  const budget = 3900 + Math.min(2000, Buffer.byteLength(examples));
  let presetText = examples ? "\npresets (cancer first)\n" + examples : "";
  if (examples && Buffer.byteLength(guide + presetText) > budget - 200) {
    const selected = presets.find(p => p.name.toLowerCase() === query);
    presetText = "\npresets (Use --match NAME to expand: " + presets.map(p => p.name).join(" ") + ")";
    if (selected) presetText += "\n" + describePreset(selected);
  }
  const available = budget - Buffer.byteLength(guide + presetText);
  const arms = compactList(tokens, available * 0.45, allTokens.size);
  return [guide + presetText, "cohort IDs " + compactList(ids, available - Buffer.byteLength(arms), cohorts.length),
    "intervention/comparator " + arms].join("\n");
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
    'import type { Situation } from "@/lib/reasoning/situation";',
    'import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";',
    'const population = { cancer: "nsclc", clinicalStage: ["IV"] } as const satisfies Situation;',
    'const designs = { arm: { slice: "metastatic-nsclc", population, intervention: ["dabrafenib", "trametinib"], comparator: [], comparatorKind: "none" } } as const satisfies Record<string, PoolDesign>;',
    'const additions = { "metastatic-nsclc": { cohorts: [], bindings: [], claims: [], defeaters: [] } } as const satisfies SliceAdditions;',
    "Use the design key in readings. Supply the paper’s actual cohorts and limitations.",
    between(pool, /export type PoolDesign/, /const spansOne/).trim(),
    "",
    `## The smallest pool written with definePool: src/data/reasoning/${smallest?.f}`,
    smallest?.text.trim() ?? "(none)",
    "",
    "## Register it: append one line like this to src/data/reasoning/ingestion-pools.ts",
    registry ?? "",
  ].join("\n");
}

const help = `Usage: npx tsx scripts/reasoning/pool-kit.ts [options]
  No options                  Print the pool guide and examples
  --kind KIND[,KIND] [--field NAME]  Show result fields or a specific input schema
  --slices                    List all slice IDs
  --slice NAME [--match TEXT] Show slice details and filter cohorts and interventions
  -h, --help                  Show this help
Repeat --kind, --field or --slice to request more than one.`;

async function main() {
  const { values } = parseArgs({ options: { help: { type: "boolean", short: "h" },
    kind: { type: "string", multiple: true }, field: { type: "string", multiple: true },
    slices: { type: "boolean" }, slice: { type: "string", multiple: true }, match: { type: "string" } } });
  if (values.help) return console.log(help);
  if (values.field && !values.kind) throw Error("--field requires --kind");
  if (values.match && !values.slice) throw Error("--match requires --slice");
  const sections = values.slices ? sliceIds() : [];
  for (const kinds of values.kind ?? []) {
    for (const kind of kinds.split(",")) sections.push(describeKind(kind.trim(), values.field));
  }
  if (values.slice) {
    // Include previous pools, but keep the corpus out of --kind and --field.
    const { namedSlices } = await import("../../src/data/reasoning/index");
    for (const name of values.slice) {
      const entry = namedSlices.find(([key]) => key === name);
      if (!entry) throw Error("Unknown slice " + name + ". Use --slices to list valid IDs.");
      sections.push(await sliceGuide(name, entry[1] as Wiring, values.match));
    }
  }
  console.log(sections.length ? sections.join("\n") : kit());
}

if (process.argv[1]?.endsWith("pool-kit.ts")) void main();
