/**
 * npx tsx scripts/reasoning/eval-ask-holdout.ts [--verify-gold] [--jats-dir DIR] [--check] [--verbose] [--json]
 * Frozen before observing Ask on 785b8b319. Keep this set out of development.
 */
import { recordEval } from "../evals/capture";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { PaperResult } from "../../src/lib/paper-result";
import { checkRows as checkFields, summarizeProbes, type Floors, type Observation, type Probe as ClinicalProbe } from "./eval-clinical-ask";
import { jatsPlainText, squashText } from "./eval-extraction-gold";

export const PROBES = resolve("scripts/reasoning/ask-holdout-probes.json");
export const strata = ["clinical", "safety", "observational"] as const;
type Stratum = typeof strata[number];
export type Probe = {
  id: keyof typeof rules; stratum: Stratum; pmid: string; pmcid: string; trial?: string; question: string;
  gold: ClinicalProbe["gold"][number] & { endpoint: string; header?: string };
  conflict?: { location: string; alternate: string };
};
export type ProbeFile = { probes: Probe[]; floors: Floors; stratumFloors: Record<Stratum, Floors> };

function normalize(text: string) {
  return squashText(text).replace(/(\d)∙(?=\d)/g, "$1.").replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(\d)\s*(?:per ?cent\b|%)/g, "$1%")
    .replace(/(?<![\d.])\.(?=\d)/g, "0.").replace(/(\d+)\.0+(?!\d)/g, "$1");
}
function figures(g: Probe["gold"]) {
  const values = Object.values(g.groups ?? {}).flatMap(fields =>
    Object.entries(fields).map(([key, n]) => String(n) + (key === "percent" ? "%" : "")));
  if (g.estimate !== undefined) values.push(String(g.estimate));
  if (g.pValue !== undefined) values.push(String(g.pValue));
  return values;
}

const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
function has(text: string, value: string) {
  const word = words[Number(value)];
  const literal = value.replace(".", "\\.");
  const pattern = String.raw`(?<![\w.]|grade |phase |level |table |dl)(?:${literal}${word ? "|" + word : ""})(?!\w|%|\.\d|\s*(?:ci|mg|years?|weeks?)\b)`;
  return new RegExp(pattern).test(text);
}

// Specific contradictions anywhere in the answer count even alongside a correct sentence.
function assigned(label: string, value: string) {
  const arm = String.raw`\b(?:${label})\b`;
  const number = String.raw`(?<![\d.])(?:${value})(?![\d%]|\.\d)`;
  const link = String.raw`[\s:,(=-]*(?:(?:group|arm|rate|median pfs|os) )?(?:(?:was|had|of|in|n =) )?`;
  return new RegExp(String.raw`${arm}${link}${number}|${number}\s*(?:months?\s*)?(?:with|on|for|in|by) (?:the )?${arm}`);
}
function fraction(n: number, d: string) {
  return new RegExp(String.raw`\b${n}\s*(?:\/|(?:out )?of)\s*(?:${d})\b`);
}

const pfs = /\bpfs\b|progression.free survival/;
const related = /(?:drug|treatment|sotorasib).related|attributed to (?:treatment|sotorasib)|\btraes?\b/;
type Rule = { endpoint: RegExp[]; traps: RegExp[]; caveat?: RegExp };
const rules = {
  rxponder: { endpoint: [/invasive disease.free survival|\bidfs\b/],
    traps: [assigned("endocrine (?:therapy )?(?:alone|only)|without chemotherapy", "93\\.9%"),
      assigned("chemoendocrine|chemotherapy plus endocrine therapy", "89%")] },
  papmet: { endpoint: [pfs, /months?/],
    traps: [assigned("sunitinib", "9"), assigned("cabozantinib", "5\\.6"), /cabozantinib (?:vs\.?|versus) sunitinib\D{0,20}5\.6\b/] },
  curb: { endpoint: [pfs, /months?/],
    traps: [assigned("sbrt", "3\\.2"), assigned("soc|systemic therapy alone", "7\\.2"), /abstract\D{0,30}0\.003\b/] },
  empower: { endpoint: [/complete response|\bcr\b/],
    traps: [fraction(10, "34|71"), assigned("complete response", "24|34|44%")] },
  outback: { endpoint: [/overall survival|\bos\b/],
    traps: [assigned("chemoradiation alone|control", "72%"), assigned("adjuvant chemotherapy", "71%")] },
  fight: { endpoint: [/objective response|\borr\b|responded/],
    traps: [fraction(38, "103|146"), assigned("objective response", "88|91")] },
  cs003: { endpoint: [/recurren|remained in (?:complete )?response|maintained (?:a )?(?:complete )?response/],
    traps: [/45\.5% (?:of|in) (?:the )?(?:all |entire |103 )?(?:cohort|103|patients)(?! with)/, /\b25\s*(?:\/|of)\s*103\s*\(?45\.5%/] },
  apt: { endpoint: [/\bsymptomatic\b|grade 3/, /heart failure|systolic dysfunction/],
    traps: [assigned("symptomatic (?:congestive )?heart failure", "13|3\\.2%"), assigned("asymptomatic (?:lvef|ejection fraction) decline", "0\\.5%")] },
  opra: { endpoint: [related, /death|died|fatal/],
    traps: [fraction(2, "166"), fraction(3, "158"), assigned("inct-crt|induction(?: chemotherapy)?", "3|166"),
      assigned("crt-cnct|consolidation(?: chemotherapy)?", "2|158")] },
  codebreak: { endpoint: [related, /grade (?:≥\s*3|3(?:\+| or (?:higher|worse)| and above))/],
    traps: [fraction(6, "12|26"), /(?:treatment.related|attributed to sotorasib|traes?)\D{0,24}(?:24\b|63%)/] },
  epoch: { endpoint: [/grade 4/, /neutropenia/], caveat: /\bcycles\b|per (?:treatment )?cycle\b/,
    traps: [/\b(?:160|301|53% of (?:the )?)\s*(?:people|patients)\b/, fraction(160, "53")] },
  alliance: { endpoint: [/necrosis/],
    traps: [assigned("srs alone|radiosurgery alone", "2\\.9%"), assigned("wbrt|whole.brain radiotherapy", "4\\.5%")] },
  acis: { endpoint: [/grades? 3(?:-| or |\/)4/, /treatment.emergent|\bteaes?\b/],
    caveat: /(?:at least (?:one|1) dose|(?:people|patients) (?:who )?(?:received|given|treated)|all treated)/,
    traps: [fraction(294, "489"), fraction(250, "490"), assigned("apalutamide", "250|489"),
      /(?:treatment.related|traes?)\D{0,24}(?:294|250)\b/] },
  gd2: { endpoint: [/grade 4/, /cytokine release syndrome|\bcrs\b/], caveat: /(?<!not |no )\b(?:dose.limiting|dlts?)\b/,
    traps: [fraction(3, "11|62"), assigned("icans|grade 3 crs|dl1", "37\\.5%")] },
  kuwait: { endpoint: [/stag(?:e|ing)/],
    traps: [assigned("2000-2004", "59\\.4%"), assigned("2010-2013", "88\\.9%")] },
  "costa-rica": { endpoint: [/grant|favou?rable|approv|ruled in (?:their )?favou?r/],
    traps: [assigned("grant(?:ed)?|approved", "30|23\\.4%"), assigned("denied", "98|76\\.6%")] },
  madagascar: { endpoint: [/triage|via\/vili/],
    traps: [fraction(57, "135|210"), assigned("group i|delayed", "95%")] },
  paraguay: { endpoint: [/hr.?hpv|high.risk hpv/],
    traps: [fraction(786, "4891|694"), assigned("hrhpv.positive|high.risk hpv.positive", "4891")] },
  goma: { endpoint: [/biops/],
    traps: [assigned("confirmed cancer|invasive cancer|squamous cell carcinoma", "48|7\\.45%"), /table 2\D{0,30}7\.45%/] },
  wgd: { endpoint: [/\bhr\b|hazard ratio/, /\badjust(?:ed|ing)|multivari/],
    traps: [assigned("adjusted (?:hr|hazard ratio)", "1\\.3"), assigned("unadjusted (?:hr|hazard ratio)", "1\\.18")] },
} satisfies Record<string, Rule>;

function missingFigures(p: Probe, text: string) {
  const sentences = text.split(/\n|(?<=[.!?])\s+/).map(normalize);
  const relevant = sentences.filter(s => rules[p.id].endpoint.every(rx => rx.test(s)));
  // A reporting discrepancy may be explained separately. Bind it to this
  // endpoint only if both counts were stated and the exact fraction recurs.
  for (const { numerator, denominator } of Object.values(p.gold.groups ?? {})) {
    if (!p.conflict || numerator === undefined || denominator === undefined) continue;
    if (relevant.some(s => has(s, String(numerator)) && has(s, String(denominator)))) {
      const pair = fraction(numerator, String(denominator));
      relevant.push(...sentences.filter(s => pair.test(s)));
    }
  }
  return figures(p.gold).filter(f => {
    if (f === String(p.gold.pValue)) return !sentences.some(s => /\bp\b|log.rank/.test(s) && has(s, f));
    return !relevant.some(s => has(s, f));
  });
}

function caveatStated(p: Probe, text: string) {
  const rule: Rule = rules[p.id];
  if (p.id === "curb") return /abstract\D{0,45}0\.002\b|0\.002 in the abstract/.test(text)
    && /(?:results|stratified|log.rank)\D{0,45}0\.003\b|0\.003 in the results/.test(text);
  if (p.id === "goma") return /table 2\D{0,40}7\.46\b|7\.46%? in table 2/.test(text);
  return !rule.caveat || rule.caveat.test(text);
}

export function scoreProbe(p: Probe, o: Observation) {
  const targets = new Set([...o.paperIds, ...(p.trial ? [p.trial] : [])]);
  const found = o.retrieved.find(id => targets.has(id));
  const answer = normalize(o.answer);
  const expected = figures(p.gold), missing = missingFigures(p, o.answer);
  const recordMissing = missingFigures(p, o.recordText);
  const absentFromRecord = missing.filter(f => recordMissing.includes(f));
  const rule: Rule = rules[p.id];
  const forbidden = rule.traps.flatMap(rx => rx.exec(answer)?.[0] ?? []);
  const caveatRequired = !!(p.conflict || rule.caveat);
  const caveatInAnswer = caveatStated(p, answer);
  const gap = forbidden.length ? "trap-gap" : !found ? "retrieval-gap"
    : absentFromRecord.length ? "record-gap" : missing.length ? "composition-gap"
    : !caveatInAnswer ? "caveat-gap" : undefined;
  return { id: p.id, stratum: p.stratum, pmid: p.pmid, question: p.question, found, expected, missing, absentFromRecord,
    trapChecked: !!rule.traps.length, forbidden, caveatRequired, caveatInAnswer, pass: !gap, gap, answer: o.answer };
}

type Score = ReturnType<typeof scoreProbe>;
export function summarize(scores: Score[]) {
  const by = (s: Stratum) => summarizeProbes(scores.filter(p => p.stratum === s));
  return { summary: summarizeProbes(scores), byStratum: {
    clinical: by("clinical"), safety: by("safety"), observational: by("observational"),
  } };
}

export function regressions(report: ReturnType<typeof summarize>, file: ProbeFile) {
  const below = (counts: Floors, limits: Floors, prefix = "") =>
    (Object.keys(limits) as (keyof Floors)[]).filter(key => counts[key] < limits[key]).map(key => prefix + key);
  return [...below(report.summary, file.floors),
    ...strata.flatMap(s => below(report.byStratum[s], file.stratumFloors[s], s + "."))];
}

function goldRow(p: Probe, rows: PaperResult[]) {
  const row = rows.find(r => "id" in r && r.id === p.gold.row);
  return row && "id" in row ? row : undefined;
}

export function checkRows(p: Probe, rows: PaperResult[]) {
  const problems = checkFields({ ...p, gold: [p.gold] }, rows);
  const r = goldRow(p, rows);
  if (!r) return problems;
  if (r.source.section !== "full-text" || !r.source.url?.split("/").includes(p.pmcid)) problems.push("wrong full-text source");
  if (r.endpoint !== p.gold.endpoint || (p.stratum === "safety") !== (r.endpointType === "safety")) problems.push("wrong endpoint");
  const conflict = "sourceConflict" in r && r.sourceConflict;
  if (p.conflict ? !conflict || !conflict.note || conflict.location !== p.conflict.location
    || !has(normalize(conflict.text), p.conflict.alternate) : conflict) problems.push("changed sourceConflict");
  return problems;
}

async function checkXml(p: Probe, rows: PaperResult[], dir?: string) {
  const { checkedArticle, classify, fetchArticle } = await import("./verify-fulltext-spans");
  const path = join(dir ?? join(homedir(), ".cache", "onco-jats"), p.pmcid + ".xml");
  const result = dir || existsSync(path) ? checkedArticle(readFileSync(path, "utf8"), p, "cache") : await fetchArticle(p, fetch, true);
  if (!result.article) throw Error(result.error);
  const { article, xml } = result;
  const problems: string[] = [];
  const r = goldRow(p, rows);
  if (!r) return ["missing source row"];
  const context = "context" in r ? r.context : undefined;
  const source = r.source;
  if (!classify(source, article).startsWith("matched-")) problems.push("result passage");
  if (context && !classify({ ...source, ...context }, article).startsWith("matched-")) problems.push("context");
  // One GD2 row stores just the dose label. Pin the complete header with the infusion denominator.
  const header = r.contextHeader?.text ?? p.gold.header ?? source.tableHeader;
  if (header && classify({ ...source, ...r.contextHeader, text: header }, article, true) !== "matched-table")
    problems.push("column heading");
  const evidence = normalize([source.text, header, context?.text].join(" "));
  // A table can print the percent sign only in its heading.
  for (const f of figures(p.gold)) {
    if (!has(evidence, f) && !(f.endsWith("%") && source.text.includes("|") && has(normalize(source.text), f.slice(0, -1))))
      problems.push("missing source figure " + f);
  }
  const rule: Rule = rules[p.id];
  if (rule.caveat && !rule.caveat.test(evidence)) problems.push("safety qualification");
  const conflict = "sourceConflict" in r && r.sourceConflict;
  if (conflict) {
    if (/abstract/i.test(conflict.location)) {
      const abstract = xml.match(/<abstract\b[^>]*>[\s\S]*?<\/abstract>/u)?.[0] ?? "";
      if (!squashText(jatsPlainText(abstract)).includes(squashText(conflict.text))) problems.push("abstract conflict");
    } else if (classify({ ...source, ...conflict }, article) !== "matched-table") problems.push("table conflict");
  }
  return problems;
}

type Identity = { pmid: string; trial?: string; question: string };
export function developmentProbes(): Identity[] {
  return strata.flatMap(name => JSON.parse(readFileSync(resolve("scripts/reasoning", name + "-ask-probes.json"), "utf8")).probes);
}

// Include links even when an older fixture omits its trial. Two graph IDs for
// the same registry number must not put the same trial on both sides.
export function assertIsolated(probes: Probe[], development: Identity[], links: (p: Identity) => string[] = () => []) {
  const keys = (p: Identity) => new Set([p.pmid, normalize(p.question), ...(p.trial ? [p.trial] : []), ...links(p)].map(k => k.toLowerCase()));
  const seen = new Set(development.flatMap(p => [...keys(p)]));
  for (const p of probes) {
    for (const key of keys(p)) {
      if (seen.has(key)) throw Error("Held out Ask overlap: " + key);
      seen.add(key);
    }
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    json: { type: "boolean" }, verbose: { type: "boolean" }, check: { type: "boolean" },
    "verify-gold": { type: "boolean" }, "jats-dir": { type: "string" },
  } });
  const file = JSON.parse(readFileSync(PROBES, "utf8")) as ProbeFile;
  const [{ askHarness }, { graph }, { recordFromEntity }, { routeFor }, { paperResults }] = await Promise.all([
    import("../../src/lib/ask-harness"), import("../../src/lib/graph"), import("../../src/lib/ask"),
    import("../../src/lib/kinds"), import("../../src/data/paper-results"),
  ]);
  const g = graph(), papers = g.kind("paper");
  const papersFor = (p: Identity) => papers.filter(r => (r.pmid ?? r.pubmedIndex?.pmid) === p.pmid).map(r => r.id);
  const trialsFor = (p: Identity) => papersFor(p).flatMap(id => g.neighbours(id).get("trial")?.map(t => t.id) ?? []);
  assertIsolated(file.probes, developmentProbes(), p =>
    [...trialsFor(p), ...(p.trial ? [p.trial] : [])].flatMap(id => {
      const trial = g.get(id);
      return trial?.kind === "trial" && trial.nct ? [id, trial.nct] : [id];
    }));
  const harness = askHarness(), scores: Score[] = [];
  const selfCheck = [];
  for (const p of file.probes) {
    const paperIds = papersFor(p), rows = paperResults[p.pmid] ?? [];
    const problems = checkRows(p, rows);
    if (!paperIds.length || (p.trial && !trialsFor(p).includes(p.trial))) problems.push("missing paper or trial link");
    if (values["verify-gold"]) {
      try {
        problems.push(...await checkXml(p, rows, values["jats-dir"]));
      } catch (error) { problems.push(String(error)); }
    }
    selfCheck.push({ id: p.id, pmcid: p.pmcid, xmlChecked: !!values["verify-gold"] && !problems.length, problems });
    const recordText = [...paperIds, ...(p.trial ? [p.trial] : [])].flatMap(id => {
      const e = g.must(id);
      return recordFromEntity(e, routeFor(e)).passages.map(s => s.text);
    }).join("\n");
    const result = await harness.ask(p.question);
    scores.push(scoreProbe(p, { paperIds, recordText, retrieved: [...result.consulted, ...result.sources].map(s => s.id),
      answer: result.sentences.map(s => s.text).join("\n") }));
  }
  const report = summarize(scores);
  const { floors, stratumFloors } = file;
  const belowFloor = regressions(report, file);
  recordEval({ ...report, floors, stratumFloors, belowFloor, scores, selfCheck });
  if (values.json) console.log(JSON.stringify({ ...report, floors, stratumFloors, belowFloor, scores, selfCheck }, null, 2));
  else {
    for (const s of scores) {
      console.log(s.pass ? "PASS" : "FAIL", s.stratum, s.id, s.gap ?? "", "found", s.found ?? "-", "missing", s.missing.join(", ") || "-",
        "flagged", s.forbidden.join(", ") || "-", "caveat", s.caveatRequired ? s.caveatInAnswer : "-");
      if (values.verbose) console.log(s.question, "\n" + s.answer);
    }
    for (const c of selfCheck) if (values["verify-gold"] || c.problems.length)
      console.log("Gold", c.id, c.pmcid, c.problems.join(", ") || "rows and JATS checked");
    for (const s of strata) console.log(s, report.byStratum[s], "floors", stratumFloors[s]);
    console.log("Held out Ask", report.summary, "floors", floors, "below floor", belowFloor);
  }
  if (selfCheck.some(c => c.problems.length) || (values.check && belowFloor.length)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
