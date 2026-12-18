/**
 * npx tsx scripts/reasoning/eval-safety-ask.ts [--check] [--verbose] [--json] [--verify-gold] [--jats-dir DIR]
 *
 * Score only reader-facing sentences. Check the named safety rows on every run,
 * including offline CI. With --verify-gold also match their passages, context
 * and table headings against the identified article, failing on missing XML.
 */
import { recordEval } from "../evals/capture";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import type { PaperResult } from "../../src/lib/paper-result";
import { checkRows as checkClinicalRows, summarizeProbes, type Floors, type Observation } from "./eval-clinical-ask";
import { jatsPlainText, squashText } from "./eval-extraction-gold";

export { summarizeProbes };
export const PROBES = resolve("scripts/reasoning/safety-ask-probes.json");
type Gold = {
  row: string;
  groups: Record<string, Partial<Record<"numerator" | "denominator" | "percent", number>>>;
  // Some observed-proportion rows preserve percentages only in the printed cells.
  printedPercent?: Record<string, number>;
  endpoint: string[];
};
export type Probe = {
  id: keyof typeof traps; pmid: string; pmcid: string; trial?: string;
  question: string; gold: Gold[]; caveat?: keyof typeof caveats;
};
export type ProbeFile = { floors: Floors; probes: Probe[] };

function normalize(text: string) {
  return squashText(text).replace(/(\d),(?=\d{3}\b)/g, "$1").replace(/(\d)\s*(?:per ?cent\b|%)/g, "$1%")
    .replace(/(\d+)\.0+(?=\D|$)/g, "$1");
}
const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
function has(text: string, value: string) {
  const word = words[Number(value)];
  const literal = value.replace(".", "\\.");
  // A dose, a grade, a percentage or part of an identifier is not a patient count.
  const number = new RegExp(String.raw`(?<![\w.]|grade |phase |pd-|her-)(?:${literal}${word ? "|" + word : ""})(?!\w|%|\.\d|\s*(?:mg|months?|years?)\b)`);
  return number.test(text);
}
function figures(g: Gold) {
  return Object.entries(g.groups).flatMap(([arm, fields]) => {
    const values = Object.entries(fields).map(([key, value]) => String(value) + (key === "percent" ? "%" : ""));
    if (g.printedPercent?.[arm] !== undefined) values.push(g.printedPercent[arm] + "%");
    return values;
  });
}

const caveats = {
  "ILD cases": /137\s*(?:\/|(?:out )?of)\s*177\b|77\.4% of (?:the )?(?:177 )?(?:ild|pneumonitis|cases|patients with)/,
  "larotrectinib reporting": /abstract.{0,80}(?:predominantly|mostly|mainly) (?:of )?grade 1\b.{0,120}(?:body|results|full text|manuscript).{0,140}93%.{0,45}grades? 1(?: or |-| and )2\b/,
  "treated population": /safety (?:population|groups?|analysis|set)|(?:patients|people) (?:who )?(?:given|treated|received)|all treated/,
  "mild nonfatal ILD": /(?:grades? 1(?: or |-| and )2|low.grade|mild).{0,65}(?:none (?:were )?fatal|no (?:fatal|deaths)|non.?fatal)/,
  "retrospective grading": /(?:icans|neurotoxicity).{0,80}(?:retro(?:spectively|actively).{0,50}astct|astct.{0,50}retro(?:spectively|actively))/,
  "late follow-up": /(?:more than |beyond |after |>\s*)(?:one|1|a) year\b/,
};

// Look for specific contradictory claims throughout the answer, even if the
// correct figures are also present. Do not cross a comparator into another arm.
function assigned(label: string, value: string) {
  const arm = String.raw`\b(?:${label})\b`;
  const number = String.raw`(?<![\d.])(?:${value})(?![\d%]|\.\d)`;
  return new RegExp(String.raw`${arm}[,: (=-]*(?:(?:arm|was|had|in|of|n =) )?${number}|${number}\s*(?:with|on|for|in) (?:the )?${arm}`);
}
const traps = {
  "tdxd-ild": [/77\.4% (?:of|in) (?:the )?(?:all )?1150\b|137\s*(?:\/|of)\s*1150\s*\(77\.4%/, /77\.4% (?:of|in) (?:the )?(?:all |overall |1150 |treated )?(?:patients|people|cohort)\b(?! with)/,
    /\b(?:25|177)\s*(?:\/|(?:out )?of)\s*177\b/, assigned("fatal (?:ild|pneumonitis)|grade 5", "15\\.4%")],
  "checkmate-204": [assigned("cns|central nervous system", "52|55%"), /\b(?:52|7)\s*(?:\/|of)\s*101\b/,
    /(?:treatment.related|traes?)\D{0,35}(?:56 (?:of|\/) ?94|60%)/],
  larotrectinib: [/(?:drug|treatment).related.{0,45}(?:alt|ast).{0,20}(?<!\d)7%/, /\b8 (?:of 55 )?(?:patients )?(?:stopped|discontinued)/],
  nci9673: [/\b16 (?:patients )?(?:died (?:from|due to) (?:treatment|nivolumab)|treatment.related deaths)/, /\b(?:no|zero|0) grade 3 (?:adverse )?events/],
  oak: [/\b90(?:\s*(?:\/|of)\s*609)?\s*[(\[]43%|\b247(?:\s*(?:\/|of)\s*578)?\s*[(\[]15%/,
    assigned("atezolizumab", "43%|247|578"), assigned("docetaxel", "15%|90|609"),
    /(?:\b(?:90|247)|(?:15|43)%)\s*(?:\/|(?:out )?of)\s*425\b/, /safety (?:population|denominators?|groups?)\D{0,20}425\b/,
    /\b(?:90\s*(?:\/|of)\s*578|247\s*(?:\/|of)\s*609)\b/, /atezolizumab (?:vs\.?|versus) docetaxel\D{0,24}43%/],
  "checkmate-214": [assigned("sunitinib|sun", "68\\.7%|1\\.5%"), assigned("ipilimumab|ipi", "77\\.8%|0\\.9%"),
    /(?:treatment.related (?:adverse events|aes)|traes)\D{0,24}(?:68\.7|77\.8)%/],
  "firefly-1": [/\b58\s*(?:\/|(?:out )?of)\s*(?:69|76|77)\b/, /(?:treatment.related|traes?)\D{0,26}(?:86\b|63%)/],
  adaura: [assigned("placebo", "11|3%"), assigned("osimertinib", "0|zero"), /\b11\s*(?:\/|of)\s*343\b/],
  venetoclax: [/\b(?:10|3)\s*(?:\/|of)\s*(?:60|116)\b/, /\b10 (?:patients )?(?:had )?clinical (?:tls|tumou?r lysis)/],
  fcarh143: [assigned("icans|neurotoxicity", "94%"), assigned("crs|cytokine release syndrome", "39%")],
  eliana: [/20\.4% (?:of|in) (?:the )?(?:79|97|all infused)\b/, /\b(?:79|97) (?:patients )?(?:assessed|followed) (?:beyond|after|more than)/],
  "magnetismm-3": [assigned("grade 5|fatal infections?", "42\\.3%|70\\.7%"), assigned("grade 3(?:-| or |/)4", "6\\.5%")],
  "echelon-1": [assigned("abvd", "19%"), assigned("a\\+avd|brentuximab vedotin plus avd", "8%")],
  "nsabp-b39": [assigned("apbi|partial.breast irradiation", "143|2020"), assigned("whole.breast irradiation|wbi", "201|2089"),
    /\b(?:201\s*(?:\/|of)\s*2020|143\s*(?:\/|of)\s*2089)\b/],
  tower: [assigned("grade 3 or higher|grade ≥3", "4%"), assigned("serious (?:adverse events|crs)", "5%")],
};

// Require the endpoint and its qualifiers in the same sentence as the number.
// For example, the serious CRS rate cannot stand in for the grade 3+ rate.
function matchesEndpoint(g: Gold, text: string) {
  return g.endpoint.every(pattern => new RegExp(pattern, "iu").test(text));
}

function missingFigures(p: Probe, text: string) {
  const sentences = text.split(/\n|(?<=[.!?])\s+/).map(normalize);
  const missing = p.gold.flatMap(g => {
    const relevant = sentences.filter(s => matchesEndpoint(g, s));
    return figures(g).filter(f => !relevant.some(s => has(s, f)
      || (f === "0" && /\bno (?:treatment.related deaths|patients? (?:on|with) placebo)/.test(s))));
  });
  if (p.id === "larotrectinib" && !/\b(?:no patients?|nobody|none|0|zero)\b.{0,45}(?:discontinued|stopped).{0,55}(?:drug.related|treatment.related|toxicity)/.test(normalize(text)))
    missing.push("no drug-related discontinuations");
  return missing;
}

export function scoreProbe(p: Probe, o: Observation) {
  const targets = new Set([...o.paperIds, ...(p.trial ? [p.trial] : [])]);
  const found = o.retrieved.find(id => targets.has(id));
  const answer = normalize(o.answer);
  const missing = missingFigures(p, o.answer);
  const recordMissing = missingFigures(p, o.recordText);
  const absentFromRecord = missing.filter(f => recordMissing.includes(f));
  const forbidden = traps[p.id].flatMap(rx => rx.exec(answer)?.[0] ?? []);
  const caveatInAnswer = !p.caveat || caveats[p.caveat].test(answer);
  const gap = forbidden.length ? "trap-gap" : !found ? "retrieval-gap"
    : absentFromRecord.length ? "record-gap" : missing.length ? "composition-gap"
    : !caveatInAnswer ? "caveat-gap" : undefined;
  return { id: p.id, pmid: p.pmid, question: p.question, found, expected: p.gold.flatMap(figures), missing, absentFromRecord,
    trapChecked: true, forbidden, caveatRequired: !!p.caveat, caveatInAnswer, pass: !gap, gap, answer: o.answer };
}

// The larotrectinib qualification is recorded on the paper itself. Its denominator
// is events, whereas discontinuation is reported per patient in the abstract.
const larotrectinib = {
  abstract: "Adverse events were predominantly of grade 1",
  stopped: "No patient discontinued larotrectinib owing to drug-related adverse events",
  body: "964 of 1038 events [93%]) of all the adverse events being of grade 1 or 2",
};

export function checkRows(p: Probe, rows: PaperResult[], paperText = "") {
  const problems = checkClinicalRows({ ...p, caveat: undefined }, rows);
  for (const g of p.gold) {
    const r = rows.find(r => "id" in r && r.id === g.row);
    if (!r || !("id" in r)) continue;
    if (r.endpointType !== "safety" || r.source.section !== "full-text" || !r.source.url?.includes(p.pmcid))
      problems.push(g.row + " missing full-text safety source");
    if (!matchesEndpoint(g, normalize(r.endpoint))) problems.push(g.row + " changed endpoint");
    if (g.printedPercent && "groups" in r) {
      // Require the published value alongside its own numerator in column order.
      const cells = r.source.text.split("|").slice(-Object.keys(g.groups).length).map(normalize);
      for (const [arm, percent] of Object.entries(g.printedPercent)) {
        const index = r.groups?.findIndex(a => typeof a === "object" && a.group === arm) ?? -1;
        const a = r.groups?.[index];
        if (!g.groups[arm] || typeof a !== "object" || !("numerator" in a) || cells[index]?.replace("%", "") !== `${a.numerator} (${percent})`)
          problems.push(g.row + " printed percent for " + arm);
      }
    }
  }
  if (p.id === "larotrectinib" && (!caveats["larotrectinib reporting"].test(normalize(paperText))
    || !paperText.includes(larotrectinib.stopped) || !paperText.includes("964 of 1038"))) problems.push("paper findings or caveat");
  return problems;
}

async function checkXml(p: Probe, rows: PaperResult[], dir?: string) {
  const { checkedArticle, classify, fetchArticle } = await import("./verify-fulltext-spans");
  const path = join(dir ?? join(homedir(), ".cache", "onco-jats"), p.pmcid + ".xml");
  const result = dir || existsSync(path) ? checkedArticle(readFileSync(path, "utf8"), p, "cache") : await fetchArticle(p, fetch, true);
  if (!result.article) throw Error(result.error);
  const { article, xml } = result;
  const problems: string[] = [];
  for (const g of p.gold) {
    const r = rows.find(r => "id" in r && r.id === g.row);
    if (!r || !("id" in r)) continue; // Already reported by checkRows.
    if (!classify(r.source, article).startsWith("matched-")) problems.push(g.row + " source");
    if (r.contextHeader && classify({ ...r.source, ...r.contextHeader }, article, true) !== "matched-table")
      problems.push(g.row + " heading");
    const context = "context" in r ? r.context : undefined;
    if (context && !classify({ ...r.source, ...context }, article).startsWith("matched-"))
      problems.push(g.row + " context");
    // Tables may carry the percent sign in the column label. Denominators
    // can be in the heading or a separately verified population passage.
    const quote = normalize([r.source.text, r.contextHeader?.text, context?.text].join(" ")).replaceAll("%", "");
    for (const f of figures(g)) {
      if (!has(quote, f.replace("%", "")) && !(f === "0" && quote.includes("no treatment-related deaths")))
        problems.push(g.row + " missing " + f + " in source");
    }
  }
  if (p.caveat && p.id !== "larotrectinib") {
    const evidence = rows.flatMap(r => "id" in r && p.gold.some(g => g.row === r.id)
      ? [r.source.text, "context" in r ? r.context?.text : ""] : []).join(" ");
    if (!caveats[p.caveat].test(normalize(evidence))) problems.push("unverified caveat: " + p.caveat);
  }
  if (p.id === "larotrectinib") {
    const abstract = squashText(jatsPlainText(xml.match(/<abstract\b[^>]*>[\s\S]*?<\/abstract>/u)?.[0] ?? ""));
    for (const s of [larotrectinib.abstract, larotrectinib.stopped])
      if (!abstract.includes(squashText(s))) problems.push("abstract: " + s);
    if (!article.body.includes(larotrectinib.body)) problems.push("Results: " + larotrectinib.body);
  }
  return problems;
}

type Score = ReturnType<typeof scoreProbe>;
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
    const reports = papers.filter(paper => (paper.pmid ?? paper.pubmedIndex?.pmid) === p.pmid);
    const paperIds = reports.map(paper => paper.id);
    const rows = paperResults[p.pmid] ?? [];
    const problems = checkRows(p, rows, reports.flatMap(r => [...(r.findings ?? []), ...(r.caveats ?? [])]).join(" "));
    if (!paperIds.length || (p.trial && g.get(p.trial)?.kind !== "trial")) problems.push("missing target record");
    if (values["verify-gold"]) {
      try {
        problems.push(...await checkXml(p, rows, values["jats-dir"]));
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
    console.log("Safety and toxicity Ask", summary, "floors", floors, "below floor", belowFloor);
  }
  if (selfCheck.some(c => c.problems.length) || (values.check && belowFloor.length)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
