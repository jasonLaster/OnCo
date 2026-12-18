/**
 * Phase 3B of the move to Convex (docs/convex/PHASE-3B.md): parity beyond the eight fingerprints. Read-only.
 *
 *   npx tsx scripts/convex/phase3-parity-surfaces.ts <graph.json.gz> <paper-results.json.gz>
 *       [--only ask,decisions,payloads] [--out parity.json] [--limit N]
 *
 * The two files are what `evidence.py materialise-graph` and `evidence.py materialise` write from an edition. The
 * script holds four copies of what the ingestion pools build, in one process, and changes no loader under src/:
 *
 *   live      git's corpus as src/data assembles it today
 *   normal    the same after a round trip through JSON with every object's keys sorted, parsed by the schemas:
 *             the form an edition is compared with (docs/convex/PHASE-3.md)
 *   edition   rebuilt from the two files alone, as scripts/convex/phase3-rebuild.ts rebuilds it
 *   control   the edition with the first decision model's claims, one result and the model's title edited, and
 *             one open defeater and one binding removed. It must differ: a surface that reads a cache, or git's
 *             modules, in place of the graph it was handed would show the control as equal
 *
 * Each surface is a function of src/lib that a page, the API or Ask calls, run once a copy. What it returns is
 * serialised a named item at a time and compared as bytes. `edition` must equal `normal` everywhere or the exit
 * code is 1. `edition` against `live` is reported, not required: it is what a site built from an edition would
 * change, and an item that differs there is classed as the same values in another key order or as other values.
 *
 * The entity corpus, the regulatory records and the decision tools are not in an edition: every copy reads them
 * from git. Two functions also read git's own modules whatever graph they are given, and are listed under
 * `readsGitModules` in the output: `buildReasoningApi` takes its decision models and slice names from
 * `@/data/reasoning`, and `sliceLineageBundle` its slices' claim ids. The script asserts that those are equal in
 * the edition, so the files compared are the files an edition would give.
 */
import { recordEval } from "../evals/capture";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import MiniSearch from "minisearch";
import { z } from "zod";
// The argument graph first: loading it writes more papers into `paperResults`.
import { argumentData, argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
import { paperResults } from "@/data/paper-results";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { askHarness } from "@/lib/ask-harness";
import { answerQuestion } from "@/lib/ask-pipeline";
import { matchReasoningForQuestion, type ReasoningAskIndex, type ReasoningCard } from "@/lib/ask-reasoning";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { graph } from "@/lib/graph";
import type { PaperResult } from "@/lib/paper-result";
import { buildReasoningApi, reasoningApiFiles } from "@/lib/reasoning/api-export";
import { ArgumentGraph, cancerParentsFrom, type ArgumentData } from "@/lib/reasoning/argument";
import { buildReasoningAskIndex, splitReasoningIndex, type ReasoningCorpus } from "@/lib/reasoning/ask-reasoning-build";
import { auditContradictions } from "@/lib/reasoning/contradictions";
import { evaluateDecision, optionSituations, type DecisionModel } from "@/lib/reasoning/decision";
import { buildLineageContext } from "@/lib/reasoning/lineage";
import { decisionLineageBundle, lineageCorpus, sliceLineageBundle } from "@/lib/reasoning/lineage-export";
import { projectClaim } from "@/lib/reasoning/projection";
import { claimProofRoots, computeGraphSha256, graphSectionHashes } from "@/lib/reasoning/proof";
import { compareOptions, validatePlan, whatIfResolved } from "@/lib/reasoning/reasoner";
import type { OutcomeCorpus } from "@/lib/reasoning/trial-outcomes";
import { tumorBoard } from "@/lib/reasoning/tumor-board";
import { canonical } from "../../packages/convex-mirror/convex/lib/canonical.js";
import { Corpus, rebuild } from "./phase0-lib";
import { MEMBER_SCHEMAS, asStored, assemble, citable, readGraph, viaJson, type Collection } from "./phase3-lib";

const [graphFile, resultsFile] = process.argv.slice(2);
const option = (name: string) => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined;
const only = new Set((option("--only") ?? "ask,decisions,payloads").split(","));
const limit = option("--limit") ? Number(option("--limit")) : Infinity;
const out = option("--out");
const started = Date.now();
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const seconds = (since: number) => Math.round((Date.now() - since) / 100) / 10;

// ---------------------------------------------------------------------------------------------------------------------
// The four copies
// ---------------------------------------------------------------------------------------------------------------------

type Copy = { name: string; data: ArgumentData; models: DecisionModel[]; results: Record<string, PaperResult[]>; g: ArgumentGraph };
const corpus = graph();
const cancerParents = cancerParentsFrom(corpus.kind("cancer"));
const copy = (name: string, data: ArgumentData, models: DecisionModel[], results: Record<string, PaperResult[]>, g?: ArgumentGraph): Copy =>
  ({ name, data, models, results, g: g ?? new ArgumentGraph(data, citable(results), { cancerParents }) });

const live = copy("live", argumentData, decisionModels, paperResults, argumentGraph());

const final = { ...argumentData, decisions: decisionModels };
const stored = <C extends Collection>(name: C) => z.array(MEMBER_SCHEMAS[name]).parse(asStored(final[name]));
const normal = copy("normal", {
  claims: stored("claims"), defeaters: stored("defeaters"), bindings: stored("bindings"), cohorts: stored("cohorts"),
  consumers: stored("consumers"), inputs: stored("inputs"),
}, stored("decisions"), Corpus.parse(asStored(paperResults)));

const raw = readGraph(graphFile);
const built = assemble(raw);
const edition = copy("edition", built.argumentData, built.decisionModels, rebuild(resultsFile));

/**
 * The edition with edits a reader would see, each named: the statement of every claim the first decision model
 * cites, one of those claims' results, the model's title, one open defeater removed, and the binding of the edited
 * result removed. Built from a second read of the files, so the edition is untouched. If the graph refuses to be
 * built without the binding, the control keeps it.
 */
function controlCopy(): { copy?: Copy; edits: string[]; error?: string } {
  const attempt = (dropBinding: boolean) => {
    const edits: string[] = [];
    const again = assemble(readGraph(graphFile));
    const data = again.argumentData, models = again.decisionModels, results = rebuild(resultsFile);
    const cited = new Set(models[0].options.flatMap(o => [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim)));
    const claims = data.claims.filter(c => cited.has(c.id));
    for (const claim of claims) claim.statement += " (control edit)";
    edits.push(`${claims.length} claims cited by ${models[0].id}: statement edited`);
    const open = data.defeaters.findIndex(d => d.status === "open");
    if (open >= 0) edits.push(`defeater ${data.defeaters.splice(open, 1)[0].id}: removed`);
    const wanted = claims.flatMap(c => c.evidence).find(l => l.result)?.result;
    const named = (r: PaperResult) => "id" in r && r.id !== undefined && (!wanted || r.id === wanted);
    const [pmid, rows] = Object.entries(results).find(([, list]) => list.some(named))!;
    const row = rows.find(named) as { id?: string; endpoint: string };
    row.endpoint += " (control edit)";
    edits.push(`paper-result ${pmid}/${row.id}: endpoint edited`);
    models[0].title += " (control edit)";
    edits.push(`decision-model ${models[0].id}: title edited`);
    const binding = dropBinding ? data.bindings.findIndex(b => b.result === row.id) : -1;
    if (binding >= 0) edits.push(`binding ${data.bindings.splice(binding, 1)[0].result}: removed`);
    return { copy: copy("control", data, models, results), edits };
  };
  try {
    return attempt(true);
  } catch (first) {
    try {
      return { ...attempt(false), error: `kept the binding: ${String(first).slice(0, 200)}` };
    } catch (error) {
      return { edits: [], error: String(error) };
    }
  }
}
const controlled = controlCopy();
const copies: Copy[] = [live, normal, edition, ...(controlled.copy ? [controlled.copy] : [])];
const loadSeconds = seconds(started);

// ---------------------------------------------------------------------------------------------------------------------
// Compare what a surface returns, an item at a time
// ---------------------------------------------------------------------------------------------------------------------

type Item = { bytes: string; values: string; size: number };
const replacer = (_key: string, value: unknown) => value instanceof Map ? { "#map": [...value] } : value instanceof Set ? { "#set": [...value] } : value;
function item(value: unknown): Item {
  const text = JSON.stringify(value, replacer) ?? "null";
  return { bytes: sha(text), values: sha(canonical(JSON.parse(text))), size: Buffer.byteLength(text) };
}

type Difference = { same: number; keyOrderOnly: number; otherValues: number; onlyInFirst: number; onlyInSecond: number; first: string[] };
function difference(a: Map<string, Item>, b: Map<string, Item>): Difference {
  const found: Difference = { same: 0, keyOrderOnly: 0, otherValues: 0, onlyInFirst: 0, onlyInSecond: 0, first: [] };
  const note = (text: string) => { if (found.first.length < 12) found.first.push(text); };
  for (const [key, x] of a) {
    const y = b.get(key);
    if (!y) { found.onlyInFirst++; note(`only in first: ${key}`); }
    else if (x.bytes === y.bytes) found.same++;
    else if (x.values === y.values) { found.keyOrderOnly++; note(`key order: ${key}`); }
    else { found.otherValues++; note(`values: ${key}`); }
  }
  for (const key of b.keys()) if (!a.has(key)) { found.onlyInSecond++; note(`only in second: ${key}`); }
  return found;
}
const identical = (d: Difference) => d.keyOrderOnly + d.otherValues + d.onlyInFirst + d.onlyInSecond === 0;

type Entry = [key: string, value: unknown];
type Outcome = {
  group: string; surface: string; items: number; bytes: number; seconds: Record<string, number>; errors: Record<string, string>;
  editionVsNormal?: Difference; editionVsLive?: Difference; controlVsEdition?: Difference; identical: boolean; controlDiffers?: boolean;
  /** The hash of every item of the edition, in key order: one line to compare two runs by. */
  editionSha256?: string; sample?: unknown;
};
const outcomes: Outcome[] = [];
const report: Record<string, unknown> = {};

function save() {
  if (!out) return;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({
    ...report, surfaces: outcomes, identical: outcomes.every(o => o.identical),
    ms: Date.now() - started, uptimeSeconds: Math.round(process.uptime()), rssMB: Math.round(process.memoryUsage().rss / 1e6),
  }, null, 1));
}

async function surface(group: string, name: string, build: (c: Copy) => Entry[] | Promise<Entry[]>, sample?: (c: Copy) => unknown) {
  if (!only.has(group)) return;
  const items = new Map<string, Map<string, Item>>();
  const outcome: Outcome = { group, surface: name, items: 0, bytes: 0, seconds: {}, errors: {}, identical: false };
  for (const c of copies) {
    const since = Date.now();
    try {
      items.set(c.name, new Map((await build(c)).map(([key, value]) => [key, item(value)])));
    } catch (error) {
      outcome.errors[c.name] = String(error instanceof Error ? error.stack ?? error : error).slice(0, 600);
    }
    outcome.seconds[c.name] = seconds(since);
  }
  const of = (c: string) => items.get(c);
  if (of("edition")) {
    const held = [...of("edition")!].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    outcome.items = held.length;
    outcome.bytes = held.reduce((n, [, i]) => n + i.size, 0);
    outcome.editionSha256 = sha(held.map(([key, i]) => `${key}\t${i.bytes}\n`).join(""));
    if (of("normal")) outcome.editionVsNormal = difference(of("edition")!, of("normal")!);
    if (of("live")) outcome.editionVsLive = difference(of("edition")!, of("live")!);
    if (of("control")) {
      outcome.controlVsEdition = difference(of("control")!, of("edition")!);
      outcome.controlDiffers = !identical(outcome.controlVsEdition);
    }
  }
  const required = ["live", "normal", "edition"].every(c => !outcome.errors[c]);
  outcome.identical = required && !!outcome.editionVsNormal && identical(outcome.editionVsNormal) && outcome.items > 0;
  if (sample) try { outcome.sample = sample(edition); } catch { /* the sample is for the write-up only */ }
  outcomes.push(outcome);
  const v = (d?: Difference) => d ? `${d.same} same, ${d.keyOrderOnly} key order, ${d.otherValues} values, ${d.onlyInFirst + d.onlyInSecond} unmatched` : "not run";
  console.log(`${outcome.identical ? "=" : "≠"} ${group}/${name}: ${outcome.items} items; edition vs normal ${v(outcome.editionVsNormal)}; vs live ${v(outcome.editionVsLive)}; control ${outcome.controlDiffers === undefined ? "not run" : outcome.controlDiffers ? "differs" : "DOES NOT DIFFER"}`);
  for (const [c, error] of Object.entries(outcome.errors)) console.log(`  error in ${c}: ${error.split("\n")[0]}`);
  save();
}

// ---------------------------------------------------------------------------------------------------------------------
// What every copy shares, and what the edition must hold for the comparison to mean what it says
// ---------------------------------------------------------------------------------------------------------------------

const capped = <T,>(list: readonly T[]): T[] => list.slice(0, limit);
const sliceClaims = (slices: readonly (readonly [string, unknown])[]) =>
  JSON.stringify(slices.map(([name, slice]) => [name, ((slice as { claims?: { id: string }[] }).claims ?? []).map(c => c.id), ((slice as { decisions?: { id: string }[] }).decisions ?? []).map(d => d.id)]));
report.files = { graph: graphFile, paperResults: resultsFile };
report.copies = Object.fromEntries(copies.map(c => [c.name, {
  claims: c.g.claims.size, defeaters: c.g.defeaters.length, bindings: c.g.bindings.size, cohorts: c.g.cohorts.size, inputs: c.g.inputs.length,
  decisionModels: c.models.length, papers: Object.keys(c.results).length, results: Object.values(c.results).reduce((n, rows) => n + rows.length, 0),
  citableResults: c.g.results.size,
}]));
report.control = { edits: controlled.edits, error: controlled.error };
// Assembling the four copies, after git's modules have loaded; `uptimeSeconds` at the end includes that load.
report.loadSeconds = loadSeconds;
report.readsGitModules = {
  functions: ["buildReasoningApi: decisionModels and namedSlices of @/data/reasoning", "sliceLineageBundle: namedSlices of @/data/reasoning"],
  // What those functions take from git's modules is in the edition too, byte for byte or value for value.
  decisionModelsSameBytes: JSON.stringify(decisionModels) === JSON.stringify(edition.models),
  decisionModelsSameValues: canonical(viaJson(decisionModels)) === canonical(viaJson(edition.models)),
  sliceNamesClaimsAndDecisionsSame: sliceClaims(namedSlices as unknown as [string, unknown][]) === sliceClaims(raw.slices),
};
report.volatile = [
  "ask-reasoning.json `built`: the time of the build, added by scripts/build-ask-reasoning.ts after the index is made; not compared",
  "reasoning index.json `eval`: the eval's own tallies; `buildReasoningApi` does not run the eval on a graph it is handed, so every copy says not-run",
];

// ---------------------------------------------------------------------------------------------------------------------
// Ask: the reasoning index, the files it is served as, and a set of questions through the whole pipeline
// ---------------------------------------------------------------------------------------------------------------------

const QUESTIONS: Record<string, string[]> = {
  drug: [
    "osimertinib in lung cancer", "Is sacituzumab govitecan approved in the US for triple-negative breast cancer?",
    "trastuzumab deruxtecan in HER2-low breast cancer", "pembrolizumab for early triple-negative breast cancer",
    "olaparib in BRCA-mutated breast cancer", "enzalutamide in metastatic prostate cancer", "temozolomide for glioblastoma",
    "Is ibrutinib approved in the US for CLL?",
  ],
  trial: [
    "OlympiA overall survival", "IDEA trial 3 versus 6 months of oxaliplatin in colon cancer", "KEYNOTE-522 event-free survival",
    "ADAURA overall survival", "FLAURA2 osimertinib plus chemotherapy", "DESTINY-Breast04 results",
    "Did acting on ctDNA in ATEMPT 2.0 improve outcomes in TNBC?", "monarchE abemaciclib invasive disease-free survival",
  ],
  biomarker: [
    "Does ctDNA predict recurrence?", "MGMT methylation and temozolomide benefit in glioblastoma", "PD-L1 and pembrolizumab benefit in lung cancer",
    "Does pCR after neoadjuvant carboplatin improve survival in TNBC?", "BRCA mutation and PARP inhibitor benefit in ovarian cancer",
    "HER2-low breast cancer treatment options", "MSI-high colorectal cancer immunotherapy",
  ],
  safety: [
    "interstitial lung disease with trastuzumab deruxtecan", "Will I have a DPD blood test before fluorouracil or capecitabine?",
    "Is it safe to interrupt endocrine therapy to become pregnant after breast cancer?",
    "Which immune-related side effects should I watch for, which can be permanent, and what is on the alert card?",
    "cardiac toxicity of anthracyclines in breast cancer", "neuropathy with oxaliplatin 3 versus 6 months",
  ],
  slice: [
    "lorlatinib or alectinib", "T-DXd vs T-DM1 in HER2 breast cancer", "abemaciclib vs ribociclib",
    "Olaparib versus capecitabine for BRCA-mutated residual breast cancer", "nipple-sparing mastectomy in breast cancer",
    "which regimen beat osimertinib in first-line EGFR-mutant lung cancer", "pembrolizumab plus axitinib after adjuvant nivolumab in RCC",
    "Am I suitable for breast-conserving surgery, and is it as safe for me as a mastectomy?", "watch and wait for rectal cancer after a complete response",
  ],
};
const curated = Object.entries(QUESTIONS).flatMap(([category, list]) => list.map(question => ({ category, question })));

const indexes = new Map<Copy, ReasoningAskIndex>();
const indexOf = (c: Copy) => {
  if (!indexes.has(c)) indexes.set(c, buildReasoningAskIndex(c.g, c.models, corpus as unknown as ReasoningCorpus));
  return indexes.get(c)!;
};
/** One question a decision model, from git's own index: the first pair of options it compares, by name. */
const modelQuestions = (): { model: string; question: string }[] => {
  const index = indexOf(live), seen = new Set<string>(), found: { model: string; question: string }[] = [];
  const named = (ids: string[]) => ids.map(id => index.names[id] ?? id).join(" plus ");
  for (const c of index.comparisons) {
    if (seen.has(c.modelId) || !c.drugsA.length || !c.drugsB.length) continue;
    seen.add(c.modelId);
    found.push({ model: c.modelId, question: `${named(c.drugsA)} versus ${named(c.drugsB)} in ${index.names[c.cancer] ?? c.cancer}` });
  }
  return found;
};
const card = (c: ReasoningCard | undefined) => c && {
  basis: c.basis, matched: c.matched, claims: c.claims.map(x => [x.id, x.tier]), questions: c.questions.map(x => x.id),
  citedResults: [...new Set(c.claims.flatMap(x => x.heads))], citedPmids: [...new Set(c.claims.flatMap(x => x.headPmids))],
  comparison: c.comparison && [c.comparison.modelId, c.comparison.relation], openDefeaters: c.openDefeaters.map(d => d.id),
};

/** A word search over the claims and the citable results of one copy, with the engine the site searches with. */
const searches = new Map<Copy, MiniSearch>();
const searchOf = (c: Copy) => {
  if (!searches.has(c)) {
    const engine = new MiniSearch({ fields: ["text", "label"], storeFields: ["id"], searchOptions: { boost: { label: 2 }, prefix: true, fuzzy: 0.2 } });
    engine.addAll([
      ...[...c.g.claims.values()].map(x => ({ id: `claim:${x.id}`, label: x.situation.cancer, text: x.statement })),
      ...[...c.g.results].map(([id, r]) => {
        const row = r.result as { endpoint?: string; population?: string; source?: { text?: string } };
        return { id: `result:${id}`, label: row.endpoint ?? "", text: `${row.population ?? ""} ${row.source?.text ?? ""}` };
      }),
    ]);
    searches.set(c, engine);
  }
  return searches.get(c)!;
};

async function ask() {
  await surface("ask", "index", c => {
    const index = indexOf(c);
    return [
      ["terms", index.terms], ["names", index.names], ["classes", index.classes], ["topicCancers", index.topicCancers ?? null],
      ...index.claims.map((x): Entry => [`claim/${x.id}`, x]),
      ...index.comparisons.map((x, i): Entry => [`comparison/${i}/${x.modelId}`, x]),
      ...index.supersessions.map((x): Entry => [`supersession/${x.headResultId}`, x]),
      ...Object.entries(index.outcomes ?? {}).map(([trial, x]): Entry => [`outcome/${trial}`, x]),
    ];
  }, c => ({ claims: indexOf(c).claims.length, comparisons: indexOf(c).comparisons.length, supersessions: indexOf(c).supersessions.length, terms: indexOf(c).terms.length }));

  // The files /ask/ fetches: the whole index, the manifest and one shard a cancer. `built` is added after this.
  await surface("ask", "served files", c => {
    const { manifest, shards } = splitReasoningIndex(indexOf(c));
    return [["ask-reasoning.json", indexOf(c)], ["ask-reasoning/manifest.json", manifest],
      ...Object.entries(shards).map(([cancer, shard]): Entry => [`ask-reasoning/${manifest.shards[cancer]?.file ?? cancer}`, shard])];
  });

  const harness = askHarness();
  // The curated questions, then the first decision model's own (the control edits that model) and four more.
  const perModel = modelQuestions();
  const edited = perModel.filter(q => q.model === live.models[0].id);
  const questions = [...capped(curated), ...[...edited, ...perModel.filter(q => !edited.includes(q)).slice(0, 4)].map(q => ({ category: "decision-model", question: q.question }))];
  // The whole pipeline: the question read, records retrieved and ranked, the answer composed, the reasoning card
  // attached. The entity records come from git in every copy; the reasoning index comes from the copy.
  const answers = new Map<Copy, Map<string, unknown>>();
  await surface("ask", "answers", async c => {
    const found: Entry[] = [];
    for (const { question } of questions) found.push([question, await answerQuestion(question, { ...harness.deps, reasoning: indexOf(c) })]);
    answers.set(c, new Map(found));
    return found;
  }, c => questions.map(({ category, question }) => {
    const answer = answers.get(c)!.get(question) as { intent: string; template: string; confidence: string; consulted: { id: string }[]; sources: { id: string }[]; reasoning?: ReasoningCard };
    return { category, question, intent: answer.intent, template: answer.template, confidence: answer.confidence,
      consulted: answer.consulted.map(s => s.id), sources: answer.sources.map(s => s.id), card: card(answer.reasoning) ?? null };
  }));

  // The matcher alone, on the curated questions and on one question a decision model.
  const matched = [...new Set([...questions.map(q => q.question), ...capped(perModel).map(q => q.question)])];
  await surface("ask", "reasoning cards", c => matched.map((q): Entry => [q, matchReasoningForQuestion(q, [], indexOf(c)) ?? null]),
    c => ({ questions: matched.length, withCard: matched.filter(q => matchReasoningForQuestion(q, [], indexOf(c))).length }));

  // Ranked retrieval with scores: the ten best claims and results for each question.
  await surface("ask", "retrieval top 10", c => questions.map(({ question }): Entry =>
    [question, searchOf(c).search(question).slice(0, 10).map(hit => [hit.id, hit.score])]),
  c => questions.slice(0, 5).map(({ question }) => ({ question, top: searchOf(c).search(question).slice(0, 3).map(hit => [hit.id, Math.round(hit.score * 1000) / 1000]) })));
}

// ---------------------------------------------------------------------------------------------------------------------
// Decision models: every model evaluated for its own situation and each option's, and every claim's standing
// ---------------------------------------------------------------------------------------------------------------------

async function decisions() {
  await surface("decisions", "claim status", c => capped([...c.g.claims.values()]).map((claim): Entry => {
    const on = c.g.defeatersOn(claim.id);
    return [claim.id, {
      projection: projectClaim(c.g, claim.id), standing: c.g.standing(claim.id), premises: c.g.premisesOf(claim.id),
      defeaters: { total: on.length, open: on.filter(d => d.status === "open").length, ids: on.map(d => `${d.id}:${d.status}`) },
      doubts: c.g.doubts(claim).length, coverageGaps: c.g.coverageGaps(claim).length,
      citations: claim.evidence.flatMap(l => l.result ? [[l.result, c.g.results.get(l.result)?.pmid ?? null]] : []),
    }];
  }), c => {
    const tiers: Record<string, number> = {};
    for (const claim of c.g.claims.values()) { const t = projectClaim(c.g, claim.id).tier; tiers[t] = (tiers[t] ?? 0) + 1; }
    return { tiers, defeaters: c.g.defeaters.length, openDefeaters: c.g.defeaters.filter(d => d.status === "open").length };
  });

  const patients = (m: DecisionModel) => {
    const seen = new Set<string>(), found = [];
    for (const p of [m.situation, ...m.options.flatMap(o => optionSituations(o))]) {
      const key = JSON.stringify(p);
      if (!seen.has(key)) { seen.add(key); found.push(p); }
    }
    return found;
  };
  await surface("decisions", "model evaluation", c => capped(c.models).flatMap(m => patients(m).map((patient, i): Entry =>
    [`${m.id}#${i}`, { evaluated: evaluateDecision(c.g, m, patient), compared: compareOptions(c.g, m, patient), board: tumorBoard(c.g, m, patient) }])),
  c => ({ models: c.models.length, options: c.models.reduce((n, m) => n + m.options.length, 0), evaluations: c.models.reduce((n, m) => n + patients(m).length, 0) }));

  await surface("decisions", "plans and open questions", c => capped(c.models).map((m): Entry => [m.id, {
    alone: m.options.map(o => [o.id, validatePlan(c.g, m, m.situation, [o.id])]),
    together: validatePlan(c.g, m, m.situation, m.options.map(o => o.id)),
    whatIfResolved: whatIfResolved(c.g, m, m.situation),
  }]));

  await surface("decisions", "graph audits", c => [
    ["citeClosure", c.g.citeClosure({ interactions: true })], ["supersession", c.g.auditSupersession()], ["crossover", c.g.auditCrossover()],
    ["crossTrialFreshness", c.g.auditCrossTrialFreshness()], ["trialFreshness", c.g.auditTrialFreshness(corpus as unknown as Parameters<ArgumentGraph["auditTrialFreshness"]>[0])],
    ["surrogateClosure", c.g.surrogateClosure(c.models)], ["subsequentTherapyImbalances", c.g.subsequentTherapyImbalances()],
    ["staleNotes", c.g.staleNotes()], ["inputStanding", c.g.inputs.map(input => [input.id, c.g.inputStanding(input)])],
    ["contradictions", auditContradictions(c.g, c.models, REGULATORY_RECORDS, corpus as unknown as OutcomeCorpus)],
  ]);
}

// ---------------------------------------------------------------------------------------------------------------------
// Payloads: the reasoning API, the lineage files, the proof hashes, and the results themselves
// ---------------------------------------------------------------------------------------------------------------------

async function payloads() {
  // /api/v1/reasoning/: index, claims, audits, timeline and a file a decision. The proof hashes are in the index.
  await surface("payloads", "reasoning API files", c => reasoningApiFiles(buildReasoningApi(c.g, { proofs: true })).map((f): Entry => [f.path, f.data]),
    c => { const api = buildReasoningApi(c.g, { proofs: true }); return { counts: api.index.counts, tiers: api.index.tiers, proof: api.index.proof }; });

  // /api/v1/reasoning/lineage/: every decision's and every slice's claims traced to their sources.
  const lineage = (c: Copy) => buildLineageContext(c.g, { models: c.models, tools: DECISION_TOOLS, corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS });
  await surface("payloads", "lineage files", c => {
    const ctx = lineage(c);
    return [
      ...capped(c.models).map((m): Entry => [`decisions/${m.id}.json`, decisionLineageBundle(m.id, c.g, ctx)]),
      ...capped(raw.slices).map(([slice]): Entry => [`slices/${slice}.json`, sliceLineageBundle(slice, c.g, ctx)]),
    ];
  });

  await surface("payloads", "proof hashes", c => {
    const roots = claimProofRoots(c.g, lineage(c));
    return [["graphSha256", computeGraphSha256(c.g)], ["sections", graphSectionHashes(c.g)], ["claimsMerkleRoot", roots.merkleRoot],
      ...capped([...roots.roots]).map(([claim, root]): Entry => [`claim/${claim}`, root])];
  }, c => ({ graphSha256: computeGraphSha256(c.g), claimsMerkleRoot: claimProofRoots(c.g, lineage(c)).merkleRoot }));

  // The results a paper's page and its entity JSON print: `reportedResults` is `paperResults[pmid]`.
  await surface("payloads", "results by paper", c => capped(Object.entries(c.results)).map(([pmid, rows]): Entry => [pmid, rows]));
  await surface("payloads", "argument data", c => [
    ...capped(c.data.claims).map((x): Entry => [`claim/${x.id}`, x]), ...capped(c.data.defeaters).map((x): Entry => [`defeater/${x.id}`, x]),
    ...capped(c.data.bindings).map((x, i): Entry => [`binding/${i}/${x.result}`, x]), ...capped(c.data.cohorts).map((x): Entry => [`cohort/${x.id}`, x]),
    ...capped(c.data.consumers).map((x, i): Entry => [`consumer/${i}/${x.tool}#${x.card}`, x]), ...capped(c.data.inputs ?? []).map((x): Entry => [`input/${x.id}`, x]),
    ...capped(c.models).map((x): Entry => [`decision/${x.id}`, x]),
  ]);

  // The entity records are git's in every copy. Each paper record that prints results holds git's rows for it:
  // how many of those are the edition's rows byte for byte is what a loader fed from an edition would change.
  const printed = corpus.kind("paper").flatMap(p => {
    const record = p as unknown as { id: string; pmid?: string | number; pubmedIndex?: { pmid?: string | number }; reportedResults?: unknown };
    const pmid = record.pmid ?? record.pubmedIndex?.pmid;
    return record.reportedResults === undefined || pmid === undefined ? [] : [{ id: record.id, rows: record.reportedResults, held: edition.results[String(pmid)] }];
  });
  report.paperRecordsPrintingResults = {
    records: printed.length, papersInEdition: Object.keys(edition.results).length, editionHoldsThePaper: printed.filter(p => p.held).length,
    sameBytesAsEdition: printed.filter(p => p.held && JSON.stringify(p.rows) === JSON.stringify(p.held)).length,
    sameValuesAsEdition: printed.filter(p => p.held && canonical(viaJson(p.rows)) === canonical(viaJson(p.held))).length,
  };
}

(async () => {
  await ask();
  await decisions();
  await payloads();
  save();
  const failed = outcomes.filter(o => !o.identical);
  const blind = outcomes.filter(o => o.controlDiffers === false);
  console.log(`${outcomes.length - failed.length} of ${outcomes.length} surfaces identical between the edition and git's normal form; ${outcomes.filter(o => o.editionVsLive && identical(o.editionVsLive)).length} also identical to git as it stands; control differs on ${outcomes.filter(o => o.controlDiffers).length}`);
  if (blind.length) console.log("control does not differ on: " + blind.map(o => `${o.group}/${o.surface}`).join(", "));
  // Keep the comparisons, without file names, error stacks or example payloads.
  recordEval({ surfaces: outcomes.map(o => ({ group: o.group, surface: o.surface, items: o.items, bytes: o.bytes,
    identical: o.identical, editionVsNormal: o.editionVsNormal, editionVsLive: o.editionVsLive,
    controlVsEdition: o.controlVsEdition, controlDiffers: o.controlDiffers, editionSha256: o.editionSha256 })) },
    !!outcomes.length && !failed.length);
  if (failed.length || !outcomes.length) process.exitCode = 1;
})();
