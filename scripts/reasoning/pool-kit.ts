/**
 * Everything a full-text pool needs to know about the code, in one read of about 5,000 tokens.
 *
 *   npx tsx scripts/reasoning/pool-kit.ts
 *   npx tsx scripts/reasoning/pool-kit.ts --probe 441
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
import { convexEdition } from "../../src/lib/convex-edition";
import { extractStatementNumbers } from "../../src/lib/reasoning/number-parser";
import { PaperResultSchema, numericText, resultNumbers, type PaperResult } from "../../src/lib/paper-result";
import { ClaimSchema, ResultBindingSchema, DefeaterSchema, ENDPOINTS, GAP_KEYS, type Claim, type ClaimInput, type Cohort, type ResultBindingInput } from "../../src/lib/reasoning/argument-schema";

type DefeaterInput = z.input<typeof DefeaterSchema>;

type SliceAddition = {
  cohorts: Cohort[];
  bindings: ResultBindingInput[];
  claims: ClaimInput[];
  defeaters: DefeaterInput[];
};
type IngestionPool = {
  results: Record<string, readonly unknown[]>;
  append: (sliceName: string, slice: SliceAddition, results: Record<string, readonly PaperResult[]>) => void;
};
import { INFERENCES } from "../../src/lib/reasoning/inferences";
import { interventionKey } from "../../src/lib/reasoning/intervention";
import { DIMENSIONS, SituationOrUnionSchema, describeSituation, situationBranches, situationDimensions, type SituationOrUnion } from "../../src/lib/reasoning/situation";
import { resultProblems } from "./result-problems";

type Row = { kind: string; source?: { section?: string; location?: string; text: string } } & Record<string, unknown>;

/** Reserve two of the examples for table rows, even as the most common kinds change. */
export function exampleRows(dir?: string, top = 8): Row[] {
  const byKind = new Map<string, Row[]>();
  const tables = new Map<string, Row[]>([["reported-percentage", []], ["observed-proportion", []]]);
  const pair = (r: Row) => `${r.kind}/${String(r.endpointType ?? "")}`;
  const ingest = (rows: readonly Row[]) => {
    for (const r of rows) {
      if (!r?.kind || r.source?.section !== "full-text") continue;
      if (r.id && r.cohort && /^table\s*\d/i.test(r.source.location ?? "") && r.source.text.includes("|")) {
        tables.get(r.kind)?.push(r);
      }
      const key = pair(r);
      const group = byKind.get(key);
      if (group) group.push(r);
      else byKind.set(key, [r]);
    }
  };
  const target = dir ?? resolve("src/data");
  const diskFiles = existsSync(target) ? readdirSync(target).filter(f => /^paper-results.*\.json$/.test(f)).sort() : [];
  if (diskFiles.length || dir !== undefined) {
    for (const f of diskFiles) {
      const data = JSON.parse(readFileSync(join(target, f), "utf8")) as Record<string, Row[]>;
      for (const rows of Object.values(data)) ingest(rows);
    }
  } else {
    for (const rows of Object.values(convexEdition()?.paperResults ?? {})) ingest(rows as unknown as Row[]);
  }
  // Use the lower third by length to keep the repeated prompt compact.
  function example(rows: Row[]): Row | undefined {
    const sized = rows.map(r => [JSON.stringify(r).length, r] as const).sort((a, b) => a[0] - b[0]);
    // Older rows may parse while lacking the id, cohort or timing required of new batches.
    const start = Math.floor(sized.length / 3);
    for (let i = 0; i < sized.length; i++) {
      const row = sized[(start + i) % sized.length][1];
      const parsed = PaperResultSchema.safeParse(row);
      if (parsed.success && !resultProblems(parsed.data).length) return row;
    }
    return undefined;
  }
  const pinned = [...tables.values()]
    .filter(rows => rows.length)
    .map(example)
    .filter((r): r is Row => r !== undefined);
  for (const r of pinned) byKind.delete(pair(r));
  const common = [...byKind.values()].sort((a, b) => b.length - a.length);
  const extras: Row[] = [];
  const need = Math.max(0, top - pinned.length);
  for (const rows of common) {
    if (extras.length >= need) break;
    const picked = example(rows);
    if (picked) extras.push(picked);
  }
  return [...pinned.slice(0, top), ...extras];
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

// The edition holds the slices. The folders under src/data/reasoning are leftovers from before the Convex cutover
// and name fewer of them.
function sliceIds() {
  return (convexEdition()?.graph.slices.map(([name]) => name) ?? []).sort();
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
  const example = situations.length
    ? situations.map(s => JSON.stringify(s)).sort((a, b) => a.length - b.length)[0]
    : "(none)";
  const header = [
    "slice " + name,
    "situation keys (cancer = corpus ID):",
  ];
  const footer = [
    "example: " + example,
    "ENDPOINTS: " + ENDPOINTS.join(" "),
    "PaperResult.endpoint is free-form; use observation for comparatorKind or typed intervention, never endpoint.",
    "applicability gaps: " + GAP_KEYS.join(" "),
    "Warning: use a situation key in applicability only if binding.population differs from claim.situation on that key. Else put it in defeater text to avoid stale keys in gates.test.ts.",
    "applicability doubts: " + doubtKeys().join(" "),
    "defeaters: " + DefeaterSchema.shape.kind.options.join(" "),
    "Filter cohorts/arms: --match TEXT",
  ];
  // Keep the original sheet budget, with up to 2 KB extra for presets. If the full descriptions
  // crowd out the IDs, list every name and let --match expand a whole preset without truncation.
  const describePreset = (p: Preset) => p.name + ": " + describeSituation(p.situation);
  const examples = presets.map(describePreset).join("\n");
  const budget = 3900 + Math.min(2000, Buffer.byteLength(examples));
  const fullKeyLines = keys.map(key => key + ": " + DIMENSIONS[key].join("|"));
  let keyLines = fullKeyLines;
  let presetText = examples ? "\npresets (cancer first)\n" + examples : "";
  const buildGuide = (kl: string[]) => [...header, ...kl, ...footer].join("\n");
  if (examples && Buffer.byteLength(buildGuide(keyLines) + presetText) > budget - 200) {
    const selected = presets.find(p => p.name.toLowerCase() === query);
    presetText = "\npresets (Use --match NAME to expand: " + presets.map(p => p.name).join(" ") + ")";
    if (selected) presetText += "\n" + describePreset(selected);
  }
  // If ENDPOINTS plus all situation keys would starve cohort/intervention lists, keep the keys that fit
  // (prioritising any --match hit) and list remaining key names compactly on one line.
  const minListRoom = 200;
  const targetListRoom = 500;
  if (Buffer.byteLength(buildGuide(keyLines) + presetText) > budget - minListRoom) {
    const fixedBytes = Buffer.byteLength(buildGuide([]) + presetText) + 1;
    const orderedKeys = query
      ? [...keys.filter(k => k.toLowerCase().includes(query)), ...keys.filter(k => !k.toLowerCase().includes(query))]
      : keys;
    const shown: string[] = [];
    const overflow: string[] = [];
    let used = 0;
    const keyBudget = Math.max(0, budget - targetListRoom - fixedBytes);
    for (const k of orderedKeys) {
      const line = k + ": " + DIMENSIONS[k].join("|");
      const need = Buffer.byteLength(line) + 1;
      // Reserve room for the compact "more keys: ..." summary line of remaining keys.
      const tailBytes = overflow.length ? 0 : 12 + orderedKeys.slice(shown.length + 1).reduce((n, r) => n + Buffer.byteLength(r) + 1, 0);
      if (!overflow.length && used + need + tailBytes <= keyBudget) {
        shown.push(line);
        used += need;
      } else {
        overflow.push(k);
      }
    }
    keyLines = overflow.length ? [...shown, "more keys: " + overflow.join(" ")] : shown;
  }
  const guide = buildGuide(keyLines);
  const available = budget - Buffer.byteLength(guide + presetText);
  const arms = compactList(tokens, available * 0.45, allTokens.size);
  return [guide + presetText, "cohort IDs " + compactList(ids, available - Buffer.byteLength(arms), cohorts.length),
    "intervention/comparator " + arms].join("\n");
}

/** How a post-cutover worker hands in a pool: one onco-pool-bundle-v1 file, checked through ONCO_POOL_OVERLAY. */
export function bundleSection() {
  return [
    "## Hand it in: one bundle, src/data/pool-bundles/pool-<N>.json (src/lib/pool-bundle.ts)",
    "src/data holds no raw content since the Convex cutover and there is no pool registry. Write one file; omit what you do not add.",
    '{ "format": "onco-pool-bundle-v1", "pool": "<N>", "wave": "<wave>",',
    '  "entities": [ /* new or updated papers, trials..., merged by id; never reportedResults */ ],',
    '  "paperResults": { "<pmid>": [ /* result rows, merged by id */ ] },',
    '  "graphSlices": { "<slice id>": { "cohorts": [], "bindings": [], "claims": [], "defeaters": [], "modelInputs": [], "consumers": [] } },',
    '  "paperResultReviews": { "<pmid>": { "pmid": "<pmid>", ... } } }',
    "Members upsert by id (a binding by result, a consumer by tool#card). A new slice id is appended.",
    "Check it without touching Convex or .convex-edition (on Modal, never locally on macOS):",
    "  ONCO_POOL_OVERLAY=src/data/pool-bundles/pool-<N>.json npm run validate",
    "  ONCO_POOL_OVERLAY=src/data/pool-bundles/pool-<N>.json npx tsx scripts/reasoning/pool-precheck.ts   (PMIDs come from the bundle)",
    "Several bundles or a directory: comma-separate the paths. Unset, the overlay does nothing.",
    "Commit the bundle; the ledger counts its results (record), and the owner promotes it with packages/convex-mirror/src/pool-promote.ts.",
  ];
}

export function kit() {
  const poolPath = resolve("src/data/reasoning/ingestion-pool.ts");
  const pool = existsSync(poolPath) ? readFileSync(poolPath, "utf8") : "";
  const reasoningDir = resolve("src/data/reasoning");
  const smallest = existsSync(reasoningDir)
    ? readdirSync(reasoningDir)
        .filter(f => /^ingestion-backfill-pool.*\.ts$/.test(f))
        .map(f => ({ f, text: readFileSync(resolve("src/data/reasoning", f), "utf8") }))
        .filter(x => x.text.includes("definePool("))
        .sort((a, b) => a.text.length - b.text.length)[0]
    : undefined;
  return [
    "# Pool kit (generated by scripts/reasoning/pool-kit.ts; do not read the source files it summarises)",
    "",
    "## Table examples first, then common result rows",
    "Result rows go in your bundle's paperResults, keyed by PMID (see the bundle section below). Ids: <pmid>-<short-slug>.",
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
    ...bundleSection(),
  ].join("\n");
}

// Mirror allowedNumbers without importing argument.ts, whose safety rules load the
// whole corpus. Only a claim's own evidence, premises and searches can supply figures.
function poolNumbers(claim: Claim, results: Map<string, PaperResult>, claims: Map<string, Claim>, trials: string[]) {
  const allowed = new Set<string>();
  const put = (n: number) => {
    for (const x of [n, -n]) for (const f of [String(x), x.toFixed(1), x.toFixed(2)]) allowed.add(f);
  };
  const read = (text?: string) => { if (text) extractStatementNumbers(text, trials).forEach(put); };
  for (const line of claim.evidence) {
    read(line.quote?.text);
    const r = line.result && results.get(line.result);
    if (!r) continue;
    resultNumbers(r).forEach(put);
    for (const text of [r.source.text, "context" in r && r.context?.text,
      "contextHeader" in r && r.contextHeader?.text, "perUnit" in r && r.perUnit]) {
      if (text) read(numericText(text));
    }
    JSON.stringify(r, (key, value) => {
      if (key === "levelPercent" && typeof value === "number") put(value);
      return value;
    });
  }
  for (const id of claim.premises) read(claims.get(id)?.statement);
  for (const search of claim.searches) { put(search.found); read(numericText(search.reading)); }
  return allowed;
}

/** Build just this pool's additions, even before registration. Cross-pool references still need the full gates. */
export function probePool(pool: IngestionPool) {
  const problems: string[] = [], warnings: string[] = [];
  const results = new Map<string, PaperResult>();
  const papers: Record<string, PaperResult[]> = {};
  let invalidRow = false;
  let total = 0, timed = 0;
  for (const [pmid, rows] of Object.entries(pool.results)) {
    papers[pmid] = [];
    for (const [index, raw] of rows.entries()) {
      const parsed = PaperResultSchema.safeParse(raw);
      if (!parsed.success) {
        invalidRow = true;
        problems.push(`${pmid}[${index}]: ${parsed.error.message}`);
        continue;
      }
      const r = parsed.data;
      papers[pmid].push(r);
      total++;
      const id = "id" in r && r.id;
      const where = `${pmid}[${index}] ${id || r.kind}`;
      if (id) {
        if (results.has(id)) problems.push(where + ": duplicate result");
        results.set(id, r);
      }
      for (const problem of resultProblems(r)) problems.push(where + ": " + problem);
      // Same per-result criteria as the TTE ratchet. Only the corpus can decide a ratio failure.
      if (r.kind === "median-time-to-event" || r.kind === "landmark-rate" || r.kind === "restricted-mean-time" ||
          (r.kind === "relative-effect" && r.measure === "hazard-ratio")) {
        timed++;
        const missing = [];
        if (typeof r.nAnalysed !== "number" && !("groups" in r && r.groups.some(g =>
          typeof g.n === "number" || ("denominator" in g && typeof g.denominator === "number")))) missing.push("structured n");
        if (!r.timeOrigin || r.timeOrigin === "not-stated") missing.push("timeOrigin");
        if (typeof r.nEvents !== "number") missing.push("nEvents");
        if (missing.length) warnings.push(where + ": TTE missing " + missing.join(", "));
      }
    }
  }
  const slice: SliceAddition = { claims: [], bindings: [], cohorts: [], defeaters: [] };
  if (!total) problems.push("No valid results to probe");
  if (total && !invalidRow) {
    try {
      for (const name of sliceIds()) pool.append(name, slice, papers);
    } catch (error) {
      problems.push(error instanceof Error ? error.message : String(error));
    }
  }
  const { claims, bindings, cohorts } = slice;
  const trials = cohorts.flatMap(c => c.trial ? [c.trial] : []);
  const bound = new Map<string, ResultBindingInput>();
  for (const binding of bindings) {
    const parsed = ResultBindingSchema.safeParse(binding);
    if (!parsed.success) problems.push(`${binding.result}: invalid binding ${parsed.error.message}`);
    if (bound.has(binding.result)) problems.push(binding.result + ": duplicate binding");
    bound.set(binding.result, binding);
    if (!results.has(binding.result)) problems.push(binding.result + ": binding has no pool result");
  }
  const byId = new Map<string, Claim>();
  for (const claim of claims) {
    const parsed = ClaimSchema.safeParse(claim);
    if (!parsed.success) problems.push(`${claim.id}: invalid claim ${parsed.error.message}`);
    else if (byId.has(claim.id)) problems.push(claim.id + ": duplicate claim");
    else byId.set(claim.id, parsed.data);
  }
  for (const claim of byId.values()) {
    for (const line of claim.evidence) {
      if (!line.result) continue;
      const label = claim.id + " <- " + line.result;
      const binding = bound.get(line.result);
      if (!binding) problems.push(label + ": missing binding");
      else if (claim.outcome && claim.outcome.endpoint !== binding.endpoint && !line.applicability.endpoint)
        problems.push(label + ": binding endpoint differs without a note");
    }
    const allowed = poolNumbers(claim, results, byId, trials);
    for (const n of extractStatementNumbers(claim.statement)) {
      if (![String(n), n.toFixed(1), n.toFixed(2)].some(f => allowed.has(f))) problems.push(`${claim.id}: ungrounded statement number ${n}`);
    }
  }
  return { total, timed, bindings: bindings.length, claims: claims.length, problems, warnings };
}

async function probeByNumber(input: string) {
  const number = /^(?:pool)?([1-9]\d*)$/i.exec(input)?.[1];
  if (!number) throw Error("--probe expects a pool number, e.g. --probe 441");
  const files = readdirSync(resolve("src/data/reasoning")).filter(f =>
    f.startsWith("ingestion-backfill-pool" + number + "-") && f.endsWith(".ts"));
  if (files.length !== 1) throw Error(`Expected one module for pool ${number}, found ${files.length}`);
  const file = files[0].slice(0, -3);
  const moduleExports = await import(`../../src/data/reasoning/${file}.ts`);
  const pool = moduleExports["pool" + number];
  if (!pool?.results || typeof pool.append !== "function") throw Error(`${files[0]} does not export a compatible pool${number}`);
  const report = probePool(pool);
  console.log(`Pool ${number} only: ${report.total} results, ${report.timed} TTE, ${report.bindings} bindings, ${report.claims} claims, ${report.problems.length} problems`);
  for (const warning of report.warnings) console.warn("Advisory: " + warning);
  for (const problem of report.problems) console.error(problem);
  if (report.problems.length) process.exitCode = 1;
}

const help = `Usage: npx tsx scripts/reasoning/pool-kit.ts [options]
  No options                  Print the pool guide and examples
  --kind KIND[,KIND] [--field NAME]  Show result fields or a specific input schema
  --probe NUMBER              Check one pool’s claim numbers, bindings and TTE fields before Modal
  --slices                    List all slice IDs
  --slice NAME [--match TEXT] Show slice details and filter cohorts and interventions
  -h, --help                  Show this help
Repeat --kind, --field or --slice to request more than one.`;

async function main() {
  const { values } = parseArgs({ options: { help: { type: "boolean", short: "h" },
    kind: { type: "string", multiple: true }, field: { type: "string", multiple: true },
    probe: { type: "string" }, slices: { type: "boolean" }, slice: { type: "string", multiple: true }, match: { type: "string" } } });
  if (values.help) return console.log(help);
  if (values.probe !== undefined) return probeByNumber(values.probe);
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

if (process.argv[1]?.endsWith("pool-kit.ts")) void main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
