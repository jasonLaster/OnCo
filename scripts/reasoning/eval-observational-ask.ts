/**
 * Observational and global-registry Ask synthesis: does Ask find the right paper for a public-health question and say
 * the verified figure, and the paper's recorded caveat, back to the reader?
 *
 *   npx tsx scripts/reasoning/eval-observational-ask.ts                 scorecard, honest pass count out of 15
 *   npx tsx scripts/reasoning/eval-observational-ask.ts --verbose       the composed answer for every probe
 *   npx tsx scripts/reasoning/eval-observational-ask.ts --json
 *   npx tsx scripts/reasoning/eval-observational-ask.ts --check         exit 1 below the pass floor in the probe file
 *   npx tsx scripts/reasoning/eval-observational-ask.ts --verify-gold [--jats-dir DIR]   probe figures against the cached JATS
 *
 * The other evals lean on trials and drug safety. Waves 53 to 56 added registry, incidence, screening, workforce and
 * access papers; this asks of them what a reader would. Retrieval and composition follow the path ask.test.ts and
 * scripts/ask-recall.ts hold to a floor: the browser's index build, Ask's word search fused with the concept search, top
 * six, then composeAnswer over those records.
 *
 * A probe passes when the paper is in the top six, the composed answer states every probe figure, and, where the probe
 * names a caveat (a contradiction the corpus recorded), the answer states it too. A failure is classed by the first
 * thing that broke, so the gap is actionable:
 *   corpus-gap       the figure is in neither the paper's record nor its result rows
 *   record-gap       the figure is in the result rows but not in the paper record text Ask reads
 *   retrieval-gap    the record holds the figure but Ask did not retrieve the paper
 *   composition-gap  Ask retrieved the paper but its answer left the figure out
 *   caveat-gap       the figures came through but the recorded caveat did not
 */
import { recordEval } from "../evals/capture";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { jatsPlainText, squashText } from "./eval-extraction-gold";

export type Probe = {
  id: string; pmid: string; pmcid: string; topic: string; question: string; figures: string[];
  caveat?: { pattern: string; why: string }; raw: string;
};
export type ProbeFile = { version: number; floors: { passed: number }; probes: Probe[] };
export const PROBES = resolve("scripts/reasoning/observational-ask-probes.json");

export type Observation = {
  /** Corpus id of the paper with this PMID, if any. */
  paperId?: string;
  /** Ids Ask retrieved, best first. */
  retrieved: string[];
  answer: string;
  /** The text of the paper's own Ask record, whether or not it was retrieved. */
  recordText: string;
  /** Source quotes and numbers of the paper's result rows. */
  rowsText: string;
};
export type Gap = "corpus-gap" | "record-gap" | "retrieval-gap" | "composition-gap" | "caveat-gap";
export type ProbeScore = {
  id: string; pmid: string; topic: string; question: string; paperId?: string; rank: number | null;
  figuresInAnswer: string[]; figuresMissing: string[]; caveatRequired: boolean; caveatInAnswer: boolean;
  caveatInRecord: boolean; figuresInRecord: boolean; figuresInRows: boolean; pass: boolean; gap?: Gap; answer: string;
};

/** A figure is said if its spelling appears; a number also counts if a row holds the same value (990.40 = 990.4). */
const has = (text: string, figure: string) => squashText(text).includes(squashText(figure));
const hasValue = (text: string, figure: string) => {
  if (has(text, figure)) return true;
  const n = Number(figure.replace(/[,%]/gu, ""));
  return Number.isFinite(n) && /^[\d.,%-]+$/u.test(figure) && new RegExp(`(^|[^\\d.])${String(n).replace(".", "\\.")}($|[^\\d])`, "u").test(text);
};

export function scoreProbe(p: Probe, o: Observation): ProbeScore {
  const rankIndex = o.paperId ? o.retrieved.indexOf(o.paperId) : -1;
  const rank = rankIndex >= 0 ? rankIndex + 1 : null;
  const figuresInAnswer = p.figures.filter(f => has(o.answer, f));
  const figuresMissing = p.figures.filter(f => !has(o.answer, f));
  const figuresInRecord = p.figures.every(f => has(o.recordText, f));
  const figuresInRows = p.figures.every(f => hasValue(o.rowsText, f));
  const caveat = p.caveat ? new RegExp(p.caveat.pattern, "iu") : undefined;
  const caveatInAnswer = caveat ? caveat.test(o.answer) : true;
  const caveatInRecord = caveat ? caveat.test(o.recordText) : true;
  const pass = rank !== null && !figuresMissing.length && caveatInAnswer;
  let gap: Gap | undefined;
  if (!pass) {
    if (!figuresInRecord && !figuresInRows) gap = "corpus-gap";
    else if (!figuresInRecord) gap = "record-gap";
    else if (rank === null) gap = "retrieval-gap";
    else if (figuresMissing.length) gap = "composition-gap";
    else gap = "caveat-gap";
  }
  return { id: p.id, pmid: p.pmid, topic: p.topic, question: p.question, paperId: o.paperId, rank, figuresInAnswer, figuresMissing,
    caveatRequired: Boolean(p.caveat), caveatInAnswer, caveatInRecord, figuresInRecord, figuresInRows, pass, gap, answer: o.answer };
}

export function summarizeProbes(scores: ProbeScore[]) {
  const count = (f: (s: ProbeScore) => boolean) => scores.filter(f).length;
  const gaps: Partial<Record<Gap, number>> = {};
  for (const s of scores) if (s.gap) gaps[s.gap] = (gaps[s.gap] ?? 0) + 1;
  return { probes: scores.length, passed: count(s => s.pass), retrieved: count(s => s.rank !== null),
    figuresStated: count(s => !s.figuresMissing.length), caveatsRequired: count(s => s.caveatRequired),
    caveatsStated: count(s => s.caveatRequired && s.caveatInAnswer), figuresInRecord: count(s => s.figuresInRecord),
    figuresInRows: count(s => s.figuresInRows), gaps };
}

export type ProbeSelfCheck = { id: string; pmcid: string; status: "checked" | "xml-not-cached"; missing: string[] };

export function verifyProbes(file: ProbeFile, jatsDir = join(homedir(), ".cache", "onco-jats")): ProbeSelfCheck[] {
  return file.probes.map(p => {
    const path = join(jatsDir, `${p.pmcid}.xml`);
    if (!existsSync(path)) return { id: p.id, pmcid: p.pmcid, status: "xml-not-cached", missing: [] };
    const text = squashText(jatsPlainText(readFileSync(path, "utf8")));
    const missing = [p.raw, ...p.figures].filter(s => !text.includes(squashText(s)));
    return { id: p.id, pmcid: p.pmcid, status: "checked", missing };
  });
}

// ---------- the Ask path ----------

async function observe(probes: Probe[]): Promise<Observation[]> {
  const [{ default: MiniSearch }, ask, { graph }, { routeFor }, { searchDocs }, { SEARCH_INDEX_OPTIONS }, { askLexical },
    { buildSemanticIndex, semanticSearch }, { semanticDocs }, { paperResults }] = await Promise.all([
    import("minisearch"), import("../../src/lib/ask"), import("../../src/lib/graph"), import("../../src/lib/kinds"),
    import("../../src/lib/search-index"), import("../../src/lib/search-rank"), import("../../src/lib/search-client"),
    import("../../src/lib/semantic"), import("../../src/lib/semantic-docs"), import("../../src/data/paper-results")]);
  const g = graph();
  type Doc = ReturnType<typeof searchDocs>[number];
  const ms = new MiniSearch<Doc>(SEARCH_INDEX_OPTIONS);
  const docs = searchDocs();
  ms.addAll(docs);
  const lookup = ask.namedLookup(docs);
  const sem = buildSemanticIndex(semanticDocs());
  const byPmid = new Map<string, string>();
  for (const p of g.kind("paper")) {
    const pmid = (p as { pmid?: string; pubmedIndex?: { pmid?: string } }).pmid ?? (p as { pubmedIndex?: { pmid?: string } }).pubmedIndex?.pmid;
    if (pmid && !byPmid.has(pmid)) byPmid.set(pmid, p.id);
  }
  const recordOf = (id: string) => { const e = g.must(id); return ask.recordFromEntity(e, routeFor(e)); };
  const textOf = (r: ReturnType<typeof recordOf>) => [r.name, r.tldr, ...r.passages.map(x => x.text)].join("\n");
  return probes.map(p => {
    const ids = ask.retrieveIds(askLexical(ms, p.question, 12).map(id => ({ id })), semanticSearch(sem, p.question, 12), 6,
      { question: p.question, lookup });
    const answer = ask.answerText(ask.composeAnswer(p.question, ids.map(recordOf)));
    const paperId = byPmid.get(p.pmid);
    const rows = (paperResults as Record<string, unknown[]>)[p.pmid] ?? [];
    const rowsText = rows.map(r => JSON.stringify(r)).join("\n");
    return { paperId, retrieved: ids, answer, recordText: paperId ? textOf(recordOf(paperId)) : "", rowsText };
  });
}

// ---------- cli ----------

async function main() {
  const { values } = parseArgs({ options: {
    json: { type: "boolean" }, verbose: { type: "boolean" }, check: { type: "boolean" },
    "verify-gold": { type: "boolean" }, "jats-dir": { type: "string" }, probes: { type: "string" },
  } });
  const file = JSON.parse(readFileSync(values.probes ?? PROBES, "utf8")) as ProbeFile;
  const observations = await observe(file.probes);
  const scores = file.probes.map((p, i) => scoreProbe(p, observations[i]));
  const summary = summarizeProbes(scores);
  const selfCheck = values["verify-gold"] ? verifyProbes(file, values["jats-dir"]) : undefined;
  recordEval({ summary, floors: file.floors, scores, selfCheck });
  if (values.json) console.log(JSON.stringify({ summary, floors: file.floors, scores, selfCheck }, null, 2));
  else {
    console.log("OnCo observational and global-registry Ask synthesis");
    for (const s of scores) {
      console.log(`  ${s.pass ? "PASS" : "FAIL"} ${s.id}  [${s.topic}]${s.gap ? `  ${s.gap}` : ""}`);
      console.log(`        Q: ${s.question}`);
      console.log(`        paper ${s.paperId ?? "(none in corpus)"} rank ${s.rank ?? "-"}; figures in answer ${s.figuresInAnswer.length}/${s.figuresInAnswer.length + s.figuresMissing.length}`
        + `${s.figuresMissing.length ? ` (missing ${s.figuresMissing.join(", ")})` : ""}; in record ${s.figuresInRecord ? "yes" : "no"}, in rows ${s.figuresInRows ? "yes" : "no"}`
        + `${s.caveatRequired ? `; caveat in answer ${s.caveatInAnswer ? "yes" : "no"}, in record ${s.caveatInRecord ? "yes" : "no"}` : ""}`);
      if (values.verbose || !s.pass) console.log(`        A: ${s.answer.replace(/\s+/gu, " ").slice(0, values.verbose ? 2000 : 240)}`);
    }
    const t = summary;
    console.log("-".repeat(88));
    console.log(`  ${t.passed}/${t.probes} passed (floor ${file.floors.passed}); paper retrieved ${t.retrieved}/${t.probes}; every figure stated ${t.figuresStated}/${t.probes};`
      + ` caveats stated ${t.caveatsStated}/${t.caveatsRequired}; figures in the paper record ${t.figuresInRecord}/${t.probes}, in result rows ${t.figuresInRows}/${t.probes}`);
    console.log(`  gaps: ${Object.entries(t.gaps).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}`);
    for (const c of selfCheck ?? []) console.log(`  probe self-check ${c.id} ${c.pmcid}: ${c.status === "checked" ? (c.missing.length ? `NOT IN PAPER: ${c.missing.join(" / ").slice(0, 140)}` : "figures and raw found in JATS") : "skipped, XML not cached"}`);
  }
  if (selfCheck?.some(c => c.missing.length)) process.exitCode = 1;
  if (values.check && summary.passed < file.floors.passed) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
