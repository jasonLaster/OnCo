/**
 * npx tsx scripts/reasoning/eval-clinical-ask.ts [--check] [--verbose] [--json] [--verify-gold] [--jats-dir DIR]
 *
 * Score the reader's composed sentences, excluding source titles, links and follow-ups.
 * Gold is pinned independently of Ask. A result row may have several arms, endpoints
 * in the same quotation, or a different value in its abstract.
 */
import { recordEval } from "../evals/capture";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { PaperResult } from "../../src/lib/paper-result";
import { jatsPlainText, squashText } from "./eval-extraction-gold";

type Gold = {
  row: string;
  groups?: Record<string, Partial<Record<"n" | "numerator" | "denominator" | "percent" | "median", number>>>;
  estimate?: number; pValue?: number;
};
export type Probe = {
  id: string; pmid: string; pmcid: string; trial?: string; question: string; gold: Gold[];
  traps?: keyof typeof traps;
  caveat?: { row: string; abstractFigure?: string; manuscriptFigure?: string; pattern: string };
};
export type Floors = { passed: number; retrieved: number; figuresStated: number; trapsAvoided: number; caveatsStated: number };
export type ProbeFile = { floors: Floors; probes: Probe[] };
export const PROBES = resolve("scripts/reasoning/clinical-ask-probes.json");
export type Observation = { paperIds: string[]; retrieved: string[]; answer: string; recordText: string };

function figures(g: Gold) {
  const values = Object.values(g.groups ?? {}).flatMap(fields =>
    Object.entries(fields).map(([key, n]) => String(n) + (key === "percent" ? "%" : "")));
  if (g.estimate !== undefined) values.push(String(g.estimate));
  if (g.pValue !== undefined) values.push(String(g.pValue));
  return values;
}

// 49% of consented patients is not a denominator of 49. Neither is 0.049.
function normalize(text: string) {
  return squashText(text).replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(\d)\s*(?:per ?cent\b|%)/g, "$1%")
    .replace(/(?<![\d.])\.(?=\d)/g, "0.").replace(/(\d+)\.0+(?=\D|$)/g, "$1");
}
function has(text: string, value: string) {
  return new RegExp(String.raw`(?<![\w.])${value.replace(".", "\\.")}(?!\w|%|\.\d)`).test(text);
}

// Match explicit wrong assignments in either direction, without crossing a
// comparator into the other arm. Check the whole answer, even if another
// sentence states the correct result. These are targeted traps, not an NLP judge.
function assigned(label: string, value: string) {
  const arm = String.raw`\b(?:${label})\b`;
  const number = String.raw`(?<![\d.])(?:${value})(?![\d%]|\.\d)`;
  const link = String.raw`[\s:,(=-]*(?:arm\s*)?(?:(?:median )?(?:efs|os|overall survival|event-free survival)\s*)?(?:was|had|of|n\s*=)?[\s:,(=-]*`;
  return new RegExp(String.raw`${arm}${link}${number}|${number}\s*(?:months?\s*)?(?:with|on|for|in|by)\s+(?:the )?${arm}`, "iu");
}
const traps = {
  "survival arms": [
    assigned("atezolizumab", "9\\.6"), assigned("docetaxel", "13\\.8"),
    /\batezolizumab (?:versus|vs\.?) docetaxel\D{0,20}9\.6\b/i,
  ],
  "bortezomib arms": [
    assigned("(?<!no |without )bortezomib", "(?:44\\.8|63\\.6)%"),
    assigned("control|chemotherapy alone|standard chemotherapy|no bortezomib|without bortezomib", "(?:47|67\\.2)%"),
    /\bbortezomib (?:versus|vs\.?) (?:control|chemotherapy alone)\D{0,20}(?:44\.8|63\.6)%/i,
  ],
  "response criteria": [
    /\b(?:46\s*(?:\/|(?:out )?of)\s*(?:76|77)|39\s*(?:\/|(?:out )?of)\s*(?:69|77))\b/,
    /\b(?:67|51)% of (?:the )?77\b/,
    assigned("rano[- ]hgg", "(?:76|77|39|51%)"), assigned("rapno(?:[- ]lgg)?", "(?:69|77|46|67%)"),
  ],
  "analysis populations": [
    /\b(?:10\s*(?:\/|(?:out )?of)\s*(?:28|49)|11\s*(?:\/|(?:out )?of)\s*(?:55|20))\b/,
    assigned("dcr|disease control(?: rate)?|response[- ]evaluable", "28|55"),
    assigned("pfs|progression[- ]free survival", "20|49"),
    /\b(?:dcr|disease control)\D{0,24}28\s+(?:vs\.?|versus|and)\s+55\b/,
    /\b(?:pfs|progression-free survival)\D{0,24}20\s+(?:vs\.?|versus|and)\s+49\b/,
    /\b(?:49\s+(?:vs\.?|versus|and)\s+20|55\s+(?:vs\.?|versus|and)\s+28)\s+for (?:high|higher)\b/,
  ],
};

function caveatStated(p: Probe, text: string) {
  const c = p.caveat;
  if (!c) return true;
  if (!new RegExp(c.pattern, "iu").test(text) || (c.manuscriptFigure && !has(text, c.manuscriptFigure))) return false;
  if (!c.abstractFigure) return true;
  // Require the alternate figure to be attached to the abstract. Reversing
  // Results and abstract must not get credit for containing both P values.
  const alternate = c.abstractFigure.replace(".", "\\.");
  return new RegExp(String.raw`(?:abstract|pubmed)\D{0,55}${alternate}(?!\d|\.\d)|(?<![\d.])${alternate} (?:in|from) (?:the )?(?:indexed )?abstract`, "iu").test(text);
}

export function scoreProbe(p: Probe, o: Observation) {
  const targets = new Set([...o.paperIds, ...(p.trial ? [p.trial] : [])]);
  const found = o.retrieved.find(id => targets.has(id));
  const answer = normalize(o.answer), record = normalize(o.recordText);
  const expected = p.gold.flatMap(figures);
  const missing = expected.filter(f => !has(answer, f));
  const absentFromRecord = missing.filter(f => !has(record, f));
  const forbidden = p.traps ? traps[p.traps].flatMap(rx => rx.exec(answer)?.[0] ?? []) : [];
  const caveatInAnswer = caveatStated(p, answer);
  const gap = forbidden.length ? "trap-gap" : !found ? "retrieval-gap"
    : absentFromRecord.length ? "record-gap" : missing.length ? "composition-gap"
    : !caveatInAnswer ? "caveat-gap" : undefined;
  return { id: p.id, pmid: p.pmid, question: p.question, found, expected, missing, absentFromRecord,
    trapChecked: !!p.traps, forbidden, caveatRequired: !!p.caveat, caveatInAnswer,
    pass: !gap, gap, answer: o.answer };
}

type Score = ReturnType<typeof scoreProbe>;
export function summarizeProbes(scores: Score[]) {
  const count = (f: (s: Score) => boolean) => scores.filter(f).length;
  const gaps: Record<string, number> = {};
  for (const s of scores) if (s.gap) gaps[s.gap] = (gaps[s.gap] ?? 0) + 1;
  return { probes: scores.length, passed: count(s => s.pass), retrieved: count(s => !!s.found),
    figuresStated: count(s => !s.missing.length), trapsChecked: count(s => s.trapChecked),
    trapsAvoided: count(s => s.trapChecked && !s.forbidden.length),
    caveatsRequired: count(s => s.caveatRequired), caveatsStated: count(s => s.caveatRequired && s.caveatInAnswer), gaps };
}

export function checkRows(p: Probe, rows: PaperResult[]) {
  const problems: string[] = [];
  for (const g of p.gold) {
    const row = rows.find(r => "id" in r && r.id === g.row);
    if (!row) { problems.push(`missing row ${g.row}`); continue; }
    for (const [arm, fields] of Object.entries(g.groups ?? {})) {
      const group = "groups" in row && row.groups?.find(a => typeof a === "object" && a.group === arm);
      for (const [key, value] of Object.entries(fields)) {
        if (typeof group !== "object" || Reflect.get(group, key) !== value) problems.push(`${g.row} ${arm} ${key} expected ${value}`);
      }
    }
    if (g.estimate !== undefined && (!("estimate" in row) || row.estimate !== g.estimate)) problems.push(`${g.row} estimate`);
    if (g.pValue !== undefined && (!("hypothesisTest" in row) || row.hypothesisTest?.pValue !== g.pValue)) problems.push(`${g.row} P value`);
  }
  if (p.caveat) {
    const row = rows.find(r => "id" in r && r.id === p.caveat?.row);
    const conflict = row && "sourceConflict" in row && row.sourceConflict;
    const alternate = p.caveat.abstractFigure;
    if (!conflict || !conflict.text || !caveatStated(p, normalize(conflict.note))
      || (alternate && !has(normalize(conflict.text), alternate))) problems.push("missing or changed sourceConflict");
  }
  return problems;
}

async function checkXml(p: Probe, rows: PaperResult[], dir: string) {
  const { checkedArticle, classify } = await import("./verify-fulltext-spans");
  const xml = readFileSync(join(dir, p.pmcid + ".xml"), "utf8");
  const { article } = checkedArticle(xml, p, "cache");
  const plain = squashText(jatsPlainText(xml));
  const problems: string[] = [];
  for (const r of rows) {
    if (!("id" in r)) continue;
    const gold = p.gold.find(g => g.row === r.id);
    if (!gold) continue;
    // A table may put the percent sign in the header and the denominator in a column label.
    const quote = normalize(r.source.text + " " + (r.contextHeader?.text ?? "")).replaceAll("%", "");
    for (const f of figures(gold)) {
      if (!has(quote, f.replace("%", ""))) problems.push(`${r.id} missing ${f} in quoted source`);
    }
    if (r.source.section === "abstract") {
      if (!plain.includes(squashText(r.source.text))) problems.push(`${r.id} abstract`);
    } else if (!r.source.url?.includes(p.pmcid) || !classify(r.source, article).startsWith("matched-")) {
      problems.push(`${r.id} source`);
    }
    if (r.contextHeader && classify({ ...r.source, ...r.contextHeader }, article, true) !== "matched-table")
      problems.push(`${r.id} heading`);
    // The published Lung-MAP and IFM abstracts differ from the PMC manuscripts.
    // Their alternate figures are checked against the recorded indexed quotations.
    if (p.caveat?.row === r.id && "sourceConflict" in r && r.sourceConflict) {
      const c = r.sourceConflict;
      if (!/published journal|pubmed indexed/i.test(c.location) && !plain.includes(squashText(c.text)))
        problems.push(`${r.id} conflict quotation`);
    }
  }
  return problems;
}

async function main() {
  const { values } = parseArgs({ options: {
    json: { type: "boolean" }, verbose: { type: "boolean" }, check: { type: "boolean" },
    "verify-gold": { type: "boolean" }, "jats-dir": { type: "string" }, probes: { type: "string" },
  } });
  const { probes, floors } = JSON.parse(readFileSync(values.probes ?? PROBES, "utf8")) as ProbeFile;
  const [{ askHarness }, { graph }, { recordFromEntity }, { routeFor }, { paperResults }] = await Promise.all([
    import("../../src/lib/ask-harness"), import("../../src/lib/graph"), import("../../src/lib/ask"),
    import("../../src/lib/kinds"), import("../../src/data/paper-results"),
  ]);
  const g = graph(), harness = askHarness(), papers = g.kind("paper");
  const scores: Score[] = [];
  const selfCheck = [];
  for (const p of probes) {
    const paperIds = papers.filter(paper => (paper.pmid ?? paper.pubmedIndex?.pmid) === p.pmid).map(paper => paper.id);
    const rows = paperResults[p.pmid] ?? [];
    const problems = checkRows(p, rows);
    if (!paperIds.length || (p.trial && g.get(p.trial)?.kind !== "trial")) problems.push("missing target record");
    if (values["verify-gold"]) {
      try {
        problems.push(...await checkXml(p, rows, values["jats-dir"] ?? join(homedir(), ".cache", "onco-jats")));
      } catch (e) { problems.push(String(e)); }
    }
    selfCheck.push({ id: p.id, pmcid: p.pmcid, problems });
    const recordText = [...paperIds, ...(p.trial ? [p.trial] : [])].flatMap(id => {
      const e = g.get(id);
      return e ? recordFromEntity(e, routeFor(e)).passages.map(s => s.text) : [];
    }).join("\n");
    const result = await harness.ask(p.question);
    scores.push(scoreProbe(p, { paperIds, recordText, retrieved: [...result.consulted, ...result.sources].map(s => s.id),
      answer: result.sentences.map(s => s.text).join("\n") }));
  }
  const summary = summarizeProbes(scores);
  const belowFloor = (Object.keys(floors) as (keyof Floors)[]).filter(key => summary[key] < floors[key]);
  recordEval({ summary, floors, belowFloor, scores, selfCheck });
  if (values.json) console.log(JSON.stringify({ summary, floors, belowFloor, scores, selfCheck }, null, 2));
  else {
    for (const s of scores) {
      console.log(`${s.pass ? "PASS" : "FAIL"} ${s.id} ${s.gap ?? ""}  found ${s.found ?? "-"}  missing ${s.missing.join(", ") || "-"}`
        + (s.caveatRequired ? `  caveat ${s.caveatInAnswer ? "yes" : "no"}` : "")
        + (s.forbidden.length ? `  forbidden ${s.forbidden.join(", ")}` : ""));
      if (values.verbose) console.log(s.question, "\n" + s.answer);
    }
    for (const c of selfCheck) if (values["verify-gold"] || c.problems.length)
      console.log(`Gold ${c.id} ${c.pmcid} ${c.problems.length ? c.problems.join(", ") : "rows and JATS checked"}`);
    console.log("Clinical trial Ask", summary, "floors", floors, "below floor", belowFloor);
  }
  if (selfCheck.some(c => c.problems.length) || (values.check && belowFloor.length)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
