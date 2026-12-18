/**
 * Gold-standard extraction recall and precision.
 *
 *   npx tsx scripts/reasoning/eval-extraction-gold.ts                 scorecard
 *   npx tsx scripts/reasoning/eval-extraction-gold.ts --verbose       every failed field, swap and span
 *   npx tsx scripts/reasoning/eval-extraction-gold.ts --json          machine-readable report
 *   npx tsx scripts/reasoning/eval-extraction-gold.ts --check         exit 1 below the floors in the gold file
 *   npx tsx scripts/reasoning/eval-extraction-gold.ts --strict        exit 1 on any silent arm swap or missing primary endpoint
 *   npx tsx scripts/reasoning/eval-extraction-gold.ts --verify-gold [--jats-dir DIR]
 *        also check every gold `raw` and `quote` against the cached JATS (~/.cache/onco-jats), so the gold itself
 *        is held to the paper; skipped, and said so, for a paper whose XML is not cached
 *
 * verify-fulltext-spans.ts proves a quoted span exists in the paper. It cannot say whether the rows taken from a paper
 * hold every primary endpoint, put each number under the right arm, carry the paper's own contradictions, or use the
 * right denominator. This eval does, against hand-built gold for a small set of deliberately awkward papers
 * (gold-extraction-cases.json, every value read from the raw JATS, never from the rows scored here).
 *
 * Scores, each in [0, 1]:
 *   recall       gold endpoints with at least one matching corpus row (primaryRecall: primary endpoints only)
 *   accuracy     gold fields (estimate, CI bounds, p value, numerator, denominator, percent, rate, median, arm
 *                direction) that the best-matching row gets exactly right, over matched endpoints
 *   conflicts    gold endpoints that need a `sourceConflict` (an internal contradiction in the paper) that carry one;
 *                an endpoint with no row counts as a miss
 *   provenance   span checks that pass on matched rows: the row's quote holds the gold substring, its location names
 *                the gold table or section, its tableHeader matches the gold header
 * An arm swap is a gold value found under another gold arm's label (or an effect whose group and reference are
 * exchanged). It is `flagged` when the row carries a sourceConflict that a reader would see, `silent` otherwise.
 * composite = 0.3 recall + 0.3 accuracy + 0.2 conflicts + 0.2 provenance - 0.05 per silent arm swap (not below 0).
 */
import { recordEval } from "../evals/capture";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export type GoldGroup = { group: string; values: Record<string, number> };
export type GoldEffect = { group: string; reference: string; measure?: string; estimate?: number; lower?: number; upper?: number; pValue?: number };
export type GoldEndpoint = {
  id: string; primary?: boolean; description: string; derived?: string;
  match: { endpoint: string; kind?: string[]; subgroup?: string; noSubgroup?: boolean; adjustment?: string; context?: string };
  expect: { effect?: GoldEffect; groups?: GoldGroup[]; pValue?: number; posteriorProbability?: number };
  conflict?: { required: boolean; why?: string; quote?: string };
  span?: { location?: string; quote?: string; header?: string };
  raw: string;
};
export type GoldCase = { pmid: string; pmcid: string; label: string; design: string; traps: string[]; endpoints: GoldEndpoint[] };
export type GoldFile = { version: number; floors: { composite: number; silentArmSwaps: number }; cases: GoldCase[] };
/** A corpus result row, read loosely: this eval scores whatever shape the schema allows. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

export const GOLD = resolve("scripts/reasoning/gold-extraction-cases.json");
const rx = (s: string) => new RegExp(s, "iu");
const eq = (a: unknown, b: number) => typeof a === "number" && Math.abs(a - b) <= 1e-9 + 1e-9 * Math.abs(b);

/** Whitespace, dash and decimal-point spellings a quote may carry; table cell spacing around `|`. */
export function squashText(s: string) {
  return s.replace(/[‐‑‒–—−]/gu, "-").replace(/(\d)[·⋅](?=\d)/gu, "$1.").replace(/[‘’]/gu, "'").replace(/[“”]/gu, '"')
    .replace(/\s*\|\s*/gu, "|").replace(/\s+/gu, " ").trim().toLowerCase();
}

function groupValue(g: Row | undefined, key: string): unknown {
  if (!g) return undefined;
  switch (key) {
    case "value": return g.summary?.value ?? g.value;
    case "lower": return g.confidenceInterval?.lower ?? g.summary?.spread?.lower;
    case "upper": return g.confidenceInterval?.upper ?? g.summary?.spread?.upper;
    case "credibleLower": return g.credibleInterval?.lower;
    case "credibleUpper": return g.credibleInterval?.upper;
    case "denominator": return g.denominator ?? g.n;
    case "events": return g.events ?? g.numerator;
    default: return g[key];
  }
}

function effectValue(row: Row, key: keyof GoldEffect): unknown {
  switch (key) {
    case "lower": return row.confidenceInterval?.lower;
    case "upper": return row.confidenceInterval?.upper
      ?? (row.confidenceBound?.direction === "upper" ? row.confidenceBound.value : undefined);
    case "pValue": return row.hypothesisTest?.pValue;
    default: return row[key];
  }
}

/** The text a `context` pattern is tested on: who the row is about and where it was read. */
const contextOf = (r: Row) => [r.population, r.subgroup?.definition, r.source?.location].filter(Boolean).join(" | ");

export function candidates(ep: GoldEndpoint, rows: Row[]): Row[] {
  const m = ep.match;
  return rows.filter(r => typeof r.endpoint === "string" && rx(m.endpoint).test(r.endpoint)
    && (!m.kind || m.kind.includes(r.kind))
    && (!m.noSubgroup || !r.subgroup)
    && (!m.subgroup || (r.subgroup?.definition !== undefined && rx(m.subgroup).test(r.subgroup.definition)))
    && (!m.adjustment || r.adjustment === m.adjustment)
    && (!m.context || rx(m.context).test(contextOf(r))));
}

export type FieldCheck = { field: string; expected: number | string; actual: unknown; ok: boolean };
export type SpanCheck = { check: "quote" | "location" | "header"; expected: string; actual?: string; ok: boolean };
export type RowCheck = { rowId: string; fields: FieldCheck[]; armSwap: boolean; hasConflict: boolean; spans: SpanCheck[] };

export function checkRow(ep: GoldEndpoint, row: Row): RowCheck {
  const fields: FieldCheck[] = [];
  let armSwap = false;
  const e = ep.expect.effect;
  if (e) {
    const labelled = rx(e.group).test(String(row.group ?? "")) && rx(e.reference).test(String(row.referenceGroup ?? ""));
    const reversed = !labelled && rx(e.group).test(String(row.referenceGroup ?? "")) && rx(e.reference).test(String(row.group ?? ""));
    if (reversed) armSwap = true;
    fields.push({ field: "direction", expected: `${e.group} vs ${e.reference}`, actual: `${row.group} vs ${row.referenceGroup}`, ok: labelled });
    for (const key of ["measure", "estimate", "lower", "upper", "pValue"] as const) {
      const want = e[key];
      if (want === undefined) continue;
      const got = effectValue(row, key);
      fields.push({ field: key, expected: want, actual: got, ok: typeof want === "string" ? got === want : eq(got, want) });
    }
  }
  if (ep.expect.pValue !== undefined) {
    const got = row.hypothesisTest?.pValue;
    fields.push({ field: "pValue", expected: ep.expect.pValue, actual: got, ok: eq(got, ep.expect.pValue) });
  }
  if (ep.expect.posteriorProbability !== undefined) {
    const expected = ep.expect.posteriorProbability, actual = row.posteriorProbability?.probability;
    fields.push({ field: "posteriorProbability", expected, actual, ok: eq(actual, expected) });
  }
  const groups: Row[] = Array.isArray(row.groups) ? row.groups : [];
  const golds = ep.expect.groups ?? [];
  for (const gold of golds) {
    const mine = groups.find(g => rx(gold.group).test(String(g.group ?? "")));
    for (const [key, want] of Object.entries(gold.values)) {
      const got = groupValue(mine, key);
      const ok = eq(got, want);
      fields.push({ field: `${gold.group}.${key}`, expected: want, actual: got, ok });
      if (ok || !mine) continue;
      // The gold value sits under another gold arm's label: a swap, not a misread.
      const elsewhere = groups.find(g => g !== mine && eq(groupValue(g, key), want)
        && golds.some(o => o !== gold && rx(o.group).test(String(g.group ?? ""))));
      if (elsewhere) armSwap = true;
    }
  }
  const hasConflict = Boolean(row.sourceConflict?.note && row.sourceConflict.text
    && (!ep.conflict?.quote || squashText(row.sourceConflict.text).includes(squashText(ep.conflict.quote))));
  const spans: SpanCheck[] = [];
  const s = ep.span ?? {};
  if (s.quote) spans.push({ check: "quote", expected: s.quote, actual: row.source?.text,
    ok: typeof row.source?.text === "string" && squashText(row.source.text).includes(squashText(s.quote)) });
  if (s.location) spans.push({ check: "location", expected: s.location, actual: row.source?.location,
    ok: typeof row.source?.location === "string" && rx(s.location).test(row.source.location) });
  if (s.header) spans.push({ check: "header", expected: s.header, actual: row.source?.tableHeader,
    ok: typeof row.source?.tableHeader === "string" && rx(s.header).test(row.source.tableHeader) });
  return { rowId: String(row.id ?? "?"), fields, armSwap, hasConflict, spans };
}

export type EndpointScore = {
  id: string; primary: boolean; description: string; candidates: number; matched: boolean;
  best?: RowCheck; fieldsOk: number; fields: number; conflictRequired: boolean; conflictOk: boolean;
  spansOk: number; spans: number; silentArmSwap: boolean; flaggedArmSwap: boolean;
};

/** Best row first by correct fields, then by a present conflict, then by passing span checks. */
export function scoreEndpoint(ep: GoldEndpoint, rows: Row[]): EndpointScore {
  const found = candidates(ep, rows);
  const expected = (ep.expect.effect ? 1 + (["measure", "estimate", "lower", "upper", "pValue"] as const)
    .filter(k => ep.expect.effect?.[k] !== undefined).length : 0)
    + (ep.expect.pValue !== undefined ? 1 : 0) + (ep.expect.posteriorProbability !== undefined ? 1 : 0)
    + (ep.expect.groups ?? []).reduce((n, g) => n + Object.keys(g.values).length, 0);
  const spanCount = ["quote", "location", "header"].filter(k => ep.span?.[k as keyof NonNullable<GoldEndpoint["span"]>]).length;
  const conflictRequired = Boolean(ep.conflict?.required);
  const base = { id: ep.id, primary: Boolean(ep.primary), description: ep.description, candidates: found.length, conflictRequired };
  if (!found.length) return { ...base, matched: false, fieldsOk: 0, fields: expected, conflictOk: false,
    spansOk: 0, spans: spanCount, silentArmSwap: false, flaggedArmSwap: false };
  const rank = (c: RowCheck) => [c.fields.filter(f => f.ok).length, c.hasConflict ? 1 : 0, c.spans.filter(x => x.ok).length];
  const best = found.map(r => checkRow(ep, r)).sort((a, b) => {
    const [x, y] = [rank(a), rank(b)];
    return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
  })[0];
  return { ...base, matched: true, best, fieldsOk: best.fields.filter(f => f.ok).length, fields: best.fields.length,
    conflictOk: conflictRequired ? best.hasConflict : true, spansOk: best.spans.filter(s => s.ok).length, spans: best.spans.length,
    silentArmSwap: best.armSwap && !best.hasConflict, flaggedArmSwap: best.armSwap && best.hasConflict };
}

export type Totals = {
  endpoints: number; matched: number; primary: number; primaryMatched: number;
  fields: number; fieldsOk: number; fieldsAll: number; conflictsRequired: number; conflictsFound: number;
  spans: number; spansOk: number; silentArmSwaps: number; flaggedArmSwaps: number;
  recall: number; primaryRecall: number; accuracy: number; strictAccuracy: number; conflicts: number; provenance: number; composite: number;
};

export function totals(eps: EndpointScore[]): Totals {
  const sum = (f: (e: EndpointScore) => number) => eps.reduce((n, e) => n + f(e), 0);
  const ratio = (a: number, b: number) => b ? a / b : 1;
  const matched = eps.filter(e => e.matched);
  const t = {
    endpoints: eps.length, matched: matched.length,
    primary: eps.filter(e => e.primary).length, primaryMatched: eps.filter(e => e.primary && e.matched).length,
    fields: sum(e => e.matched ? e.fields : 0), fieldsOk: sum(e => e.fieldsOk), fieldsAll: sum(e => e.fields),
    conflictsRequired: eps.filter(e => e.conflictRequired).length,
    conflictsFound: eps.filter(e => e.conflictRequired && e.matched && e.conflictOk).length,
    spans: sum(e => e.matched ? e.spans : 0), spansOk: sum(e => e.spansOk),
    silentArmSwaps: eps.filter(e => e.silentArmSwap).length, flaggedArmSwaps: eps.filter(e => e.flaggedArmSwap).length,
  };
  const recall = ratio(t.matched, t.endpoints), accuracy = ratio(t.fieldsOk, t.fields);
  const conflicts = ratio(t.conflictsFound, t.conflictsRequired), provenance = ratio(t.spansOk, t.spans);
  const composite = Math.max(0, 0.3 * recall + 0.3 * accuracy + 0.2 * conflicts + 0.2 * provenance - 0.05 * t.silentArmSwaps);
  const round = (x: number) => Math.round(x * 10000) / 10000;
  return { ...t, recall: round(recall), primaryRecall: round(ratio(t.primaryMatched, t.primary)), accuracy: round(accuracy),
    strictAccuracy: round(ratio(t.fieldsOk, t.fieldsAll)), conflicts: round(conflicts), provenance: round(provenance), composite: round(composite) };
}

export type CaseScore = { pmid: string; label: string; design: string; rows: number; endpoints: EndpointScore[]; totals: Totals };
export type GoldReport = { cases: CaseScore[]; totals: Totals; floors: GoldFile["floors"]; belowFloor: string[] };

export function scoreGold(gold: GoldFile, rowsByPmid: Record<string, Row[] | undefined>): GoldReport {
  const cases = gold.cases.map(c => {
    const rows = rowsByPmid[c.pmid] ?? [];
    const endpoints = c.endpoints.map(ep => scoreEndpoint(ep, rows));
    return { pmid: c.pmid, label: c.label, design: c.design, rows: rows.length, endpoints, totals: totals(endpoints) };
  });
  const all = totals(cases.flatMap(c => c.endpoints));
  const belowFloor = [
    ...(all.composite < gold.floors.composite ? [`composite ${all.composite} < floor ${gold.floors.composite}`] : []),
    ...(all.silentArmSwaps > gold.floors.silentArmSwaps ? [`silent arm swaps ${all.silentArmSwaps} > ceiling ${gold.floors.silentArmSwaps}`] : []),
  ];
  return { cases, totals: all, floors: gold.floors, belowFloor };
}

// ---------- gold self-check against the paper ----------

/** Plain text of a JATS article with table cells joined by ` | `, the form the gold `raw` strings were copied from. */
export function jatsPlainText(xml: string) {
  const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return xml.replace(/<\/(td|th)>/giu, " | ").replace(/<\/(tr|p|title|caption)>/giu, "\n").replace(/<[^>]+>/gu, "")
    .replace(/&#x([0-9a-f]+);/giu, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/gu, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/giu, (m, n: string) => entities[n.toLowerCase()] ?? m);
}

export type GoldSelfCheck = { pmid: string; pmcid: string; status: "checked" | "xml-not-cached"; missing: string[]; checked: number };

export function verifyGold(gold: GoldFile, jatsDir = join(homedir(), ".cache", "onco-jats")): GoldSelfCheck[] {
  return gold.cases.map(c => {
    const path = join(jatsDir, `${c.pmcid}.xml`);
    if (!existsSync(path)) return { pmid: c.pmid, pmcid: c.pmcid, status: "xml-not-cached", missing: [], checked: 0 };
    const xml = readFileSync(path, "utf8");
    const pmid = /<article-id\b[^>]*pub-id-type=["']pmid["'][^>]*>\s*(\d+)\s*<\/article-id>/i.exec(xml)?.[1];
    if (pmid !== c.pmid) throw new Error(`Expected PMID ${c.pmid} in ${c.pmcid}, found ${pmid ?? "no PMID"}`);
    const text = squashText(jatsPlainText(xml));
    const strings = c.endpoints.flatMap(ep => [ep.raw, ...(ep.span?.quote ? [ep.span.quote] : []), ...(ep.conflict?.quote ? [ep.conflict.quote] : [])]);
    const missing = strings.filter(s => !text.includes(squashText(s)));
    return { pmid: c.pmid, pmcid: c.pmcid, status: "checked", missing, checked: strings.length };
  });
}

// ---------- cli ----------

const pct = (x: number) => (x * 100).toFixed(1).padStart(5) + "%";

function print(report: GoldReport, verbose: boolean) {
  console.log("OnCo extraction gold — recall, numeric and arm accuracy, conflicts, provenance");
  for (const c of report.cases) {
    const t = c.totals;
    console.log(`\n${c.pmid}  ${c.label}  [${c.design}, ${c.rows} rows]`);
    console.log(`  recall ${t.matched}/${t.endpoints} (primary ${t.primaryMatched}/${t.primary})  accuracy ${t.fieldsOk}/${t.fields}`
      + `  conflicts ${t.conflictsFound}/${t.conflictsRequired}  provenance ${t.spansOk}/${t.spans}`
      + `  swaps silent ${t.silentArmSwaps} flagged ${t.flaggedArmSwaps}  composite ${t.composite}`);
    for (const e of c.endpoints) {
      const clean = e.matched && e.fieldsOk === e.fields && e.conflictOk && e.spansOk === e.spans && !e.silentArmSwap && !e.flaggedArmSwap;
      if (clean && !verbose) continue;
      const tag = !e.matched ? "MISS " : e.silentArmSwap ? "SWAP!" : e.flaggedArmSwap ? "SWAP~" : clean ? "ok   " : "PART ";
      console.log(`  ${tag} ${e.id}${e.primary ? " (primary)" : ""}  ${e.description}${e.best ? `  <- ${e.best.rowId}` : ""}`);
      if (!e.matched) continue;
      for (const f of e.best?.fields ?? []) if (!f.ok || verbose) console.log(`        ${f.ok ? "ok  " : "FAIL"} ${f.field}: expected ${f.expected}, row has ${JSON.stringify(f.actual)}`);
      if (!e.conflictOk) console.log("        FAIL conflict: paper contradicts itself here and the expected sourceConflict is missing or incomplete");
      for (const s of e.best?.spans ?? []) if (!s.ok || verbose) console.log(`        ${s.ok ? "ok  " : "FAIL"} span ${s.check}: expected ${s.expected}, row has ${JSON.stringify(s.actual)?.slice(0, 160)}`);
    }
  }
  const t = report.totals;
  console.log("\n" + "-".repeat(88));
  console.log(`  recall       ${pct(t.recall)}  (${t.matched}/${t.endpoints}; primary ${t.primaryMatched}/${t.primary} = ${pct(t.primaryRecall)})`);
  console.log(`  accuracy     ${pct(t.accuracy)}  (${t.fieldsOk}/${t.fields} fields on matched endpoints; ${pct(t.strictAccuracy)} counting missing endpoints)`);
  console.log(`  conflicts    ${pct(t.conflicts)}  (${t.conflictsFound}/${t.conflictsRequired} required sourceConflict flags present)`);
  console.log(`  provenance   ${pct(t.provenance)}  (${t.spansOk}/${t.spans} span, location and header checks)`);
  console.log(`  arm swaps    ${t.silentArmSwaps} silent, ${t.flaggedArmSwaps} flagged by a sourceConflict`);
  console.log(`  COMPOSITE    ${t.composite}  (floor ${report.floors.composite}, silent-swap ceiling ${report.floors.silentArmSwaps})`);
}

async function main() {
  const { values } = parseArgs({ options: {
    json: { type: "boolean" }, verbose: { type: "boolean" }, check: { type: "boolean" }, strict: { type: "boolean" },
    "verify-gold": { type: "boolean" }, "jats-dir": { type: "string" }, gold: { type: "string" },
  } });
  const gold = JSON.parse(readFileSync(values.gold ?? GOLD, "utf8")) as GoldFile;
  const { paperResults } = await import("../../src/data/paper-results");
  const report = scoreGold(gold, paperResults as unknown as Record<string, Row[]>);
  const selfCheck = values["verify-gold"] ? verifyGold(gold, values["jats-dir"]) : undefined;
  recordEval({ ...report, selfCheck });
  if (values.json) console.log(JSON.stringify({ ...report, selfCheck }, null, 2));
  else {
    print(report, Boolean(values.verbose));
    if (selfCheck) {
      for (const s of selfCheck) console.log(`  gold self-check ${s.pmid} ${s.pmcid}: ${s.status === "checked"
        ? `${s.checked - s.missing.length}/${s.checked} gold strings found in raw JATS` : "skipped, XML not cached"}`);
      for (const s of selfCheck) for (const m of s.missing) console.log(`        NOT IN PAPER ${s.pmid}: ${m.slice(0, 140)}`);
    }
  }
  if (selfCheck?.some(s => s.missing.length)) process.exitCode = 1;
  if (values.check && report.belowFloor.length) { console.error(report.belowFloor.join("; ")); process.exitCode = 1; }
  if (values.strict && (report.totals.silentArmSwaps || report.totals.primaryMatched < report.totals.primary)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
