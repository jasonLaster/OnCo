/**
 * npx tsx scripts/reasoning/eval-corpus-consistency.ts [--verbose] [--json] [--check]
 *
 * Compare the reviewed result registry with the independently assembled reader graph.
 * A skipped comparison is never a pass. This does not re-verify quotations against XML.
 */
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { recordFromEntity, sentences, type EntityLike } from "@/lib/ask";
import type { PaperResult } from "@/lib/paper-result";
import type { Paper, Trial } from "@/lib/schema";

type Card = Pick<Trial, "id" | "outcomes" | "keyPapers" | "links">;
type Outcome = Card["outcomes"][number];
type Article = Pick<Paper, "id" | "name" | "kind" | "tldr" | "summary" | "caveats" | "pmid" | "pubmedIndex" | "doi" | "trials">
  & Pick<EntityLike, "limitations"> & { reportedResults?: PaperResult[] };
type Results = Record<string, PaperResult[]>;
type Field = "n" | "value" | "hr" | "ciLower" | "ciUpper" | "pValue";
type Difference = { trial: string; pmid: string; endpoint: string; arm?: string; row: string; field: Field; card: number; verified: number };

const rowId = (r: PaperResult) => ("id" in r && r.id) || r.source.location || r.kind;
const pmidOf = (p: Article) => p.pmid ?? p.pubmedIndex?.pmid;
const body = (r: PaperResult) => r.source.section === "full-text" && !!r.source.text.trim()
  && !/^abstract\b/i.test(r.source.location ?? "");

// Match the entire label after spelling and typography normalisation. A shared
// drug token alone cannot distinguish monotherapy from a combination.
function armKey(s: string) {
  return s.toLowerCase().replace(/\babove\b/g, ">").replace(/(\d+%?) or below\b/g, "<=$1")
    .replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/\bandrogen deprivation(?: therapy)?\b/g, "adt")
    .replace(/\b(?:radiotherapy|radiation)\b/g, "rt").replace(/\b(?:plus|with|and|arm|alone)\b/g, " ")
    .replace(/[\s+/(),-]/g, "");
}

// Keep qualifiers unless we can independently bind them (the landmark time,
// matching-score arms, or the named population). Never equate PFS with PFS2.
function endpointKey(s: string) {
  return s.toLowerCase().replace(/[‐‑–-]/g, " ")
    .replace(/\bprogression free survival\b/g, "pfs").replace(/\boverall survival\b/g, "os")
    .replace(/\b(?:overall|objective) response rate\b/g, "orr")
    .replace(/\bdisease control(?: rate)?\b(?: \((?:stable disease|sd) [^)]*\))?/g, "dcr")
    .replace(/\b(?:event|disease|recurrence) free survival\b/g, v => v[0] + "fs")
    .replace(/\b(?:median|itt|intention to treat|all patients|rate)\b/g, "")
    .replace(/\bby matching score(?: \(%\))?/g, "")
    .replace(/\((?:univariable|multivariable) hazard ratio\): matching score .+$/, "")
    .replace(/\b(?:at )?\d+ (?:months?|years?|weeks?)\b/g, "")
    .replace(/[(),]/g, " ").replace(/\s+/g, " ").trim();
}

function stale(s: string) {
  return /^(?:abstract[ -]only|only (?:the )?abstract)[.!]?$/i.test(s.trim())
    || /\bread (?:here )?from (?:the )?(?:indexed )?abstract only\b/i.test(s)
    || /\bread (?:the )?abstract,? (?:but )?not (?:the )?full[ -]text\b/i.test(s)
    || /(?<!not )\bonly (?:the |an )?(?:indexed )?abstract (?:was |is )?(?:read|available|accessed|reviewed)\b/i.test(s)
    || /\babstract[ -]only (?:reading|review|extraction|summary)\b/i.test(s)
    || /\b(?:based|relied) (?:only )?on (?:the )?abstract (?:alone|only)\b/i.test(s)
    || /\bfull[ -]text (?:was |is )?(?:unavailable|not (?:available|accessible|read|reviewed)|could not be (?:accessed|retrieved))\b/i.test(s)
    || /\bno access to (?:the )?full[ -]text\b/i.test(s);
}

function landmark(s: string) {
  const m = /\b(\d+)[ -](year|month|week)s?\b/i.exec(s);
  return m && [Number(m[1]), m[2].toLowerCase() + "s"] as const;
}

// Allow the card's printed precision, never a general relative tolerance.
function agrees(card: number, verified: number, field: Field) {
  if (field === "n" || card === verified) return card === verified;
  const decimals = String(card).split(".")[1]?.length ?? 0;
  return Math.abs(card - verified) <= 0.5 * 10 ** -decimals + 1e-10 && (decimals > 0 || field === "value");
}

function compare(trial: string, o: Outcome, pmid: string, rows: PaperResult[], differences: Difference[]) {
  const keys = o.arms.map(a => armKey(a.name));
  if (!keys.length || new Set(keys).size !== keys.length) return 0;
  const key = endpointKey(o.endpoint);
  // Six months of stable disease defines DCR, not a six-month landmark.
  const time = key === "dcr" ? null : landmark(o.endpoint);
  const percent = o.unit === "%" || o.unit === "percent";
  const matched = rows.filter(r => {
    if (!body(r) || !key || !("endpoint" in r) || !r.endpoint || endpointKey(r.endpoint) !== key) return false;
    if ("subgroup" in r && r.subgroup) return false;
    // The duration inside the DCR definition is part of the response criterion.
    if (key === "dcr" && r.kind !== "relative-effect") {
      const a = landmark(o.endpoint), b = landmark(r.endpoint);
      if (a?.[0] !== b?.[0] || a?.[1] !== b?.[1]) return false;
    }
    if ("analysisSet" in r && r.analysisSet && !["intention-to-treat", "evaluable"].includes(r.analysisSet)) return false;
    if ("analysisMethod" in r && r.analysisMethod && r.analysisMethod !== "itt") return false;
    // Even co-primary results can have separate investigator and central reads.
    if ("reader" in r && r.reader && !o.endpoint.toLowerCase().includes(r.reader)) return false;
    if ("analysisSet" in r && r.analysisSet === "evaluable" && /\b(?:itt|intention.to.treat)\b/i.test(o.analysis?.label ?? o.endpoint)) return false;
    if ("population" in r && /\b(?:extension cohort|expanded population|subgroup|per.protocol)\b/i.test(r.population)) return false;
    if (/\bsensitivity analys(?:is|es)\b/i.test(r.source.text)) return false;
    if (o.analysis && !/^(?:itt|all patients|intention.to.treat)$/i.test(o.analysis.label)) return false;
    if (r.kind === "relative-effect") {
      if (time) return false;
      return r.measure === "hazard-ratio" && !r.effectTime && keys.length === 2 && !!r.group && !!r.referenceGroup
        && armKey(r.group) === keys[0] && armKey(r.referenceGroup) === keys[1];
    }
    if (r.kind === "landmark-rate") {
      if (!percent || !time || typeof r.landmark === "string" || r.estimand === "cumulative-incidence"
        || r.landmark.value !== time[0] || r.landmark.unit !== time[1]) return false;
    } else if (r.kind === "median-time-to-event") {
      if (time || o.unit !== r.unit) return false;
    } else if (r.kind === "reported-percentage" || r.kind === "observed-proportion") {
      if (!percent || time) return false;
    } else return false;
    return keys.length === r.groups.length && keys.every(k => r.groups.some(g => armKey(g.group) === k));
  });
  let checked = 0;
  function check(r: PaperResult, field: Field, card: number | undefined, verified: unknown, index?: number) {
    if (card === undefined || typeof verified !== "number") return;
    const arm = index === undefined ? undefined : o.arms[index];
    const notes = arm ? [arm.note] : o.arms.map(a => a.note);
    if (notes.some(note => note && (/\bdifferent (?:cut|analysis)\b/i.test(note)
      || (field === "n" && /\b(?:denominator|includes? all randomi[sz]ed)\b/i.test(note))
      || (field === "pValue" && /\b(?:abstract|different test)\b/i.test(note))))) return;
    checked++;
    if (!agrees(card, verified, field)) differences.push({ trial, pmid, endpoint: o.endpoint, row: rowId(r), arm: arm?.name, field, card, verified });
  }

  // Do not select an analysis by how close its estimate is to the card.
  const estimates = matched.filter(r => r.kind !== "relative-effect");
  const row = estimates.length === 1 ? estimates[0] : undefined;
  if (row && (row.kind === "median-time-to-event" || row.kind === "landmark-rate"
    || row.kind === "reported-percentage" || row.kind === "observed-proportion")) {
    for (const g of row.groups) {
      const i = keys.indexOf(armKey(g.group));
      if (i < 0) continue;
      check(row, "n", o.arms[i].n, "denominator" in g ? g.denominator : "n" in g ? g.n : undefined, i);
      const value = "median" in g ? g.median : "percent" in g ? g.percent
        : "proportion" in g && g.proportion !== undefined ? g.proportion * 100
        : "denominator" in g && g.numerator !== undefined && g.denominator ? 100 * g.numerator / g.denominator : undefined;
      check(row, "value", o.arms[i].value, value, i);
    }
  }
  const effects = matched.filter(r => r.kind === "relative-effect");
  const adjusted = o.arms.some(a => /\b(?:adjusted|multivariable) hazard ratio\b/i.test(a.note ?? ""));
  const eligible = adjusted ? effects.filter(r => r.adjustment === "adjusted") : effects;
  const effect = eligible.length === 1 ? eligible[0] : undefined;
  if (effect && o.hr !== undefined) {
    check(effect, "hr", o.hr, effect.estimate);
    if (effect.confidenceInterval?.levelPercent === 95) {
      check(effect, "ciLower", o.ci?.[0], effect.confidenceInterval.lower);
      check(effect, "ciUpper", o.ci?.[1], effect.confidenceInterval.upper);
    }
  }
  // A log-rank P and the adjusted Cox P need not agree. Require one
  // unambiguous test and equality on both sides, never compare printed bounds.
  const tests = matched.filter(r => "hypothesisTest" in r && r.hypothesisTest?.pValue !== undefined);
  const test = tests.length === 1 ? tests[0] : undefined;
  const p = /^\s*(?:p\s*)?=?\s*(0?\.\d+|1(?:\.0+)?)\s*$/i.exec(o.p ?? "");
  const otherTest = o.arms.some(a => /\b(?:restricted mean|RMST|non.inferiority)\b/i.test(a.note ?? ""));
  if (test && p && !otherTest && "hypothesisTest" in test && (!test.hypothesisTest?.relation || test.hypothesisTest.relation === "equal")) {
    check(test, "pValue", Number(p[1]), test.hypothesisTest?.pValue);
  }
  return checked;
}

// 030f40544. Pin the exact exceptions so fixing one cannot pay for a new one.
const floors = {
  linkedTrials: 597, outcomes: 1321, withFullText: 562, compared: 49, fields: 148,
  fullTextPapers: 1494, conflictPmids: 505, conflictRows: 2215, paperPmids: 505, askPmids: 258,
};
const knownStale = ["22661320", "25047029", "39288781", "39388649", "39775044", "40240201", "42032072", "42224490", "42664473"];
// NALA's card follows the abstract, its full-text Results give the other P.
const knownDifferences: Difference[] = [{ trial: "nala", pmid: "32678716", endpoint: "Overall survival",
  row: "b25-nala-os", arm: undefined, field: "pValue", card: 0.2098, verified: 0.2086 }];

export function evaluateConsistency(trials: Card[], papers: Article[], results: Results) {
  const differences: Difference[] = [];
  const stalePapers: { pmid: string; field: string; text: string }[] = [];
  const withoutAsk: string[] = [];
  const unreferenced: { pmid: string; row: string }[] = [];
  const owners = new Map<string, Article>();
  const citations = new Map<string, string>();
  const byTrial = new Map<string, string[]>();
  let fullTextPapers = 0, linkedTrials = 0, outcomes = 0, withFullText = 0, compared = 0, fields = 0;
  let conflictPmids = 0, conflictRows = 0, askPmids = 0, paperPmids = 0;
  for (const paper of papers) {
    const pmid = pmidOf(paper);
    if (!pmid || !results[pmid]?.length) continue;
    owners.set(pmid, paper);
    citations.set(paper.id, pmid);
    if (paper.doi) citations.set(paper.doi.toLowerCase(), pmid);
    for (const id of paper.trials) byTrial.set(id, [...(byTrial.get(id) ?? []), pmid]);
    if (!results[pmid].some(body)) continue;
    fullTextPapers++;
    for (const field of ["caveats", "summary", "limitations"] as const) {
      const values = paper[field] ?? [];
      const text = (typeof values === "string" ? [values] : values).find(stale);
      if (text) { stalePapers.push({ pmid, field, text }); break; }
    }
  }
  function citation(url: string) {
    const normalized = url.toLowerCase().split(/[?#]/)[0].replace(/\/$/, "");
    const pmid = /pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)$/.exec(normalized)?.[1];
    if (pmid) return results[pmid] ? pmid : undefined;
    const doi = /10\.\d{4,9}\/.+$/.exec(normalized)?.[0];
    return doi && citations.get(doi);
  }
  for (const trial of trials) {
    if (!trial.outcomes.length) continue;
    const links = new Set([...(byTrial.get(trial.id) ?? []), ...trial.keyPapers.map(id => citations.get(id)),
      ...trial.links.map(l => citation(l.url)), ...trial.outcomes.map(o => o.source && citation(o.source))].filter((s): s is string => !!s));
    if (!links.size) continue;
    linkedTrials++;
    for (const o of trial.outcomes) {
      outcomes++;
      // An explicit citation overrides the trial's other reports and data cuts.
      const pmid = o.source ? citation(o.source) : links.size === 1 ? [...links][0] : undefined;
      if (!pmid || !results[pmid].some(body)) continue;
      withFullText++;
      const count = compare(trial.id, o, pmid, results[pmid], differences);
      if (count) compared++;
      fields += count;
    }
  }
  for (const [pmid, rows] of Object.entries(results)) {
    const conflicts = rows.filter(r => "sourceConflict" in r && r.sourceConflict !== undefined);
    if (!conflicts.length) continue;
    conflictPmids++;
    conflictRows += conflicts.length;
    const paper = owners.get(pmid);
    const ask = paper && recordFromEntity(paper, "").conflicts;
    if (ask?.length) askPmids++;
    else withoutAsk.push(pmid);
    let attached = 0;
    for (const row of conflicts) {
      if (!("sourceConflict" in row) || !row.sourceConflict) continue;
      const notice = row.sourceConflict;
      const onRecord = paper?.reportedResults?.some(r => rowId(r) === rowId(row) && r.source.text === row.source.text
        && "sourceConflict" in r && r.sourceConflict?.note === notice.note
        && r.sourceConflict.text === notice.text && !!notice.note.trim());
      if (onRecord) attached++;
      const first = sentences(notice.note)[0];
      const inAsk = ask?.some(c => c.text === first);
      if (!onRecord && !inAsk) unreferenced.push({ pmid, row: rowId(row) });
    }
    if (attached === conflicts.length) paperPmids++;
  }
  const counts = { linkedTrials, outcomes, withFullText, compared, fields, fullTextPapers, conflictPmids, conflictRows, paperPmids, askPmids,
    differences: differences.length, stale: stalePapers.length, unreferenced: unreferenced.length };
  const belowFloor = Object.entries(floors).filter(([k, n]) => counts[k as keyof typeof floors] < n).map(([k, n]) => k + " below " + n);
  if (differences.length > knownDifferences.length || differences.some(d => !knownDifferences.some(k => isDeepStrictEqual(d, k)))) {
    belowFloor.push("New trial differences");
  }
  if (stalePapers.length > knownStale.length || stalePapers.some(s => !knownStale.includes(s.pmid))) belowFloor.push("New stale caveats");
  if (unreferenced.length) belowFloor.push("Unreferenced conflicts");
  return { counts, floors: { ...floors, stale: knownStale.length, differences: knownDifferences.length }, differences, stalePapers, unreferenced, withoutAsk, belowFloor };
}
export type ConsistencyReport = ReturnType<typeof evaluateConsistency>;

async function main() {
  const { values } = parseArgs({ options: { verbose: { type: "boolean" }, json: { type: "boolean" }, check: { type: "boolean" } } });
  // paper-results includes ingestionPools, as does the graph's reportedResults.
  const { paperResults } = await import("@/data/paper-results");
  const { graph } = await import("@/lib/graph");
  const g = graph();
  const report = evaluateConsistency(g.kind("trial"), g.kind("paper"), paperResults);
  if (values.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log("Corpus cross-surface consistency", report.counts);
    if (values.verbose) for (const item of [...report.differences, ...report.stalePapers, ...report.unreferenced]) console.log(JSON.stringify(item));
    if (report.belowFloor.length) console.log(report.belowFloor.join(", "));
  }
  if (values.check && report.belowFloor.length) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
