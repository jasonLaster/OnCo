import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyBackfill, type Sidecar } from "../../src/lib/v3-backfill";
import { backfillSidecar } from "../../src/lib/paper-results-v3";
import { checkEntries, followUpProblem, headerArm, parseArticle, kindMisfit } from "./checks";
import { renderArticle } from "./render";
import { documentFor, SIDECARS } from "./shared";

const xml = `<article article-type="research-article"><front><article-meta><pub-date><year>2021</year></pub-date></article-meta></front><body>
<p>Patients were enrolled between 2017 and 2018. Overall survival was analysed in the intention-to-treat population.</p>
<p>The median follow-up was 30 months (range, 2 to 40 months). The database cutoff for the primary analysis was March 14, 2019.</p>
<table-wrap><label>Table 1</label><table><thead><tr><th>Characteristic</th><th>Drug group (n = 50)</th><th>Placebo group (n = 40)</th></tr></thead><tbody>
<tr><td>Sex</td><td/><td/></tr><tr><td>&#160;Female</td><td>20 (40)</td><td>10 (25)</td></tr><tr><td>&#160;Male</td><td>30 (60)</td><td>30 (75)</td></tr>
<tr><td>Receptor positive</td><td>5 (10)</td><td>4 (10)</td></tr></tbody></table></table-wrap></body></article>`;

const result = { id: "r1", kind: "estimate", statistic: "median", endpoint: "Overall survival", location: "Table 2" };
const base = () => ({
  pmid: "99", groups: { a: { label: "Drug" }, b: { label: "Placebo" } },
  endpoints: { os: { label: "Overall survival" } }, populations: {}, biomarkers: {}, baselines: {}, gaps: [], results: [result],
  analyses: { x: { arms: ["a", "b"], selection: "randomized", endpoint: "os", timeOrigin: "randomization" } },
  subgroupFamilies: {},
}) as never as Parameters<typeof applyBackfill>[0];

const field = (field: string, value: unknown, quote: string, id = "x") => ({ target: "analysis", ids: [id], field, value, basis: "quoted", quote });
const row = (label: string, a: number, p: number | undefined, b: number, q: number | undefined, quote: string) => ({
  target: "baseline", field: label, quote, value: [{ arm: "Drug", n: a, percent: p }, { arm: "Placebo", n: b, percent: q }] });
const reasons = (raws: unknown[]) => checkEntries(raws, base(), parseArticle(xml)).dropped.map(x => x.reason);

describe("v3 backfill gate", () => {
  it("accepts quoted values and indented rows", () => {
    const { entries, dropped } = checkEntries([
      field("analysisSet", "intention-to-treat", "Overall survival was analysed in the intention-to-treat population."),
      field("followUp", { statistic: "median", time: { value: 30, scale: "months" } }, "The median follow-up was 30 months (range, 2 to 40 months)."),
      row("Sex: Female", 20, 40, 10, 25, "Female | 20 (40) | 10 (25)"),
      row("Receptor positive", 5, 10, 4, 10, "Receptor positive | 5 (10) | 4 (10)"),
    ], base(), parseArticle(xml));
    expect(dropped).toEqual([]);
    expect(entries).toHaveLength(6);
    const d = base();
    expect(applyBackfill(d, entries)).toBe(6);
    expect(d.analyses.x).toMatchObject({ analysisSet: "intention-to-treat" });
    expect(Object.values(d.baselines)).toHaveLength(4);
  });

  it("drops one round's follow-up and a cohort median on an evaluable set", () => {
    const rounds = "There was a median of 30 months follow-up after the third round.";
    const d = base() as never as { analyses: { x: { analysisSet?: string } } };
    const article = parseArticle(xml.replace("</body>", `<p>${rounds}</p></body>`));
    const time = { statistic: "median", time: { value: 30, scale: "months" } };
    const run = (quote: string) => checkEntries([field("followUp", time, quote)], d as never, article).dropped.map(x => x.reason);
    expect(run(rounds)).toEqual(["follow-up of one round of a schedule"]);
    d.analyses.x.analysisSet = "evaluable";
    expect(run("The median follow-up was 30 months (range, 2 to 40 months).")).toEqual(["follow-up of the cohort on an evaluable or safety set"]);
  });

  it("drops the bare count of those with data over its own answers", () => {
    const asked = xml.replace("<tr><td>Sex</td><td/><td/></tr>", "<tr><td>Sex, n (%)</td><td>50</td><td>40</td></tr>");
    const out = checkEntries([row("Sex, n (%)", 50, undefined, 40, undefined, "Sex, n (%) | 50 | 40")], base(), parseArticle(asked));
    expect(out.dropped.map(x => x.reason)).toEqual(["denominator row, not a category"]);
  });

  it("drops a landmark clock and a discontinuation reason", () => {
    const mark = "Overall survival was landmarked at 10 weeks after surgery.";
    const article = parseArticle(xml.replace("</body>", `<p>${mark}</p></body>`)
      .replace("<tr><td>Receptor positive</td>", "<tr><td>Reason for treatment discontinuation</td>"));
    const d = base() as never as { analyses: { x: { timeOrigin?: string } } };
    delete d.analyses.x.timeOrigin;
    const out = checkEntries([field("timeOrigin", "surgery", mark),
      row("Reason for treatment discontinuation", 5, 10, 4, 10, "Reason for treatment discontinuation | 5 (10) | 4 (10)")], d as never, article);
    expect(out.dropped.map(x => x.reason)).toEqual(["outcome after randomisation, not a baseline variable", "clock starts at a landmark"].sort((a, b) =>
      a.startsWith("clock") ? -1 : b.startsWith("clock") ? 1 : 0));
  });

  it("drops general sentences stretched over a stratum, a harm or unnamed comparisons", () => {
    const itt = "Overall survival was analysed in the intention-to-treat population.";
    const cut = "At data cut-off (March 14, 2019) the efficacy-evaluable population was 80. Adverse events were mild.";
    const study = "This study was the preplanned analysis.";
    const many = "P values for multiple comparisons were adjusted by the Benjamini-Hochberg method.";
    const article = parseArticle(xml.replace("</body>", `<p>${cut} ${study} ${many}</p></body>`));
    const d = base() as never as Record<string, Record<string, unknown>>;
    d.populations = { all: { label: "Trial" }, old: { label: "Trial, older" } };
    d.endpoints = { os: { label: "Overall survival" }, ae: { label: "Adverse events" } };
    d.analyses = { x: { arms: ["a"], endpoint: "os", population: "all" }, y: { arms: ["a"], endpoint: "os", population: "old" },
      h: { arms: ["a"], endpoint: "ae", population: "all" } };
    d.subgroupFamilies = { f: { analysis: "y" } };
    d.results = { r1: { id: "r1", analysis: "y" } } as never;
    const paper = [{ id: "r1", subgroup: { definition: "Older", containedIn: "r0" } }];
    const family = (name: string, value: unknown, quote: string) => ({ target: "subgroupFamily", ids: ["f"], field: name, value, basis: "quoted", quote });
    expect(checkEntries([field("analysisSet", "intention-to-treat", itt, "y"), field("dataCut", "2019-03-14", cut, "h"),
      family("prespecified", true, study), family("multiplicity", "Benjamini-Hochberg method", many)], d as never, article, undefined, paper)
      .dropped.map(x => x.reason)).toEqual(["intention-to-treat on a subset", "date not tied to a safety analysis",
      "planned study, not this cut of a stratum", "multiplicity sentence names no comparison"]);
  });

  it("drops what it cannot show", () => {
    const cut = "The database cutoff for the primary analysis was March 14, 2019.";
    expect(reasons([
      field("dataCut", "2019-03-14", cut),
      field("analysisSet", "itt", "Overall survival was analysed in the intention-to-treat population."),
      field("timeOrigin", "surgery", "Patients were enrolled between 2017 and 2018."),
      field("maturity", { final: true }, "Overall survival is final."),
      field("analysisSet", "safety", cut, "gone"),
      row("Sex: Receptor positive", 5, 10, 4, 10, "Receptor positive | 5 (10) | 4 (10)"),
      row("Sex: Male", 30, 60, 30, 70, "Male | 30 (60) | 30 (75)"),
      row("Sex: Female", 10, 40, 20, 25, "Female | 20 (40) | 10 (25)"),
    ])).toEqual(["quote does not name the analysis", "field or value not allowed", "would overwrite", "quote not in XML", "unknown id",
      "section header does not match the indentation", "percent is not the printed number", "n is not this arm's cell"]);
  });

  it("matches arms by header words and leaves the unsure for review", () => {
    expect(headerArm("Arm A (pazopanib) (n = 53)", ["Pazopanib alone", "Carotuximab plus pazopanib"])).toBe("Pazopanib alone");
    expect(headerArm("Total (n = 90)", ["Drug", "Placebo"])).toBeUndefined();
  });

  it("applies a reviewed header mapping, with the arm size read from the header", () => {
    const other = xml.replace("Drug group (n = 50)", "Enrolled<break/>N = 50");
    const raws = [row("Receptor positive", 5, 10, 4, 10, "Receptor positive | 5 (10) | 4 (10)")];
    expect(checkEntries(raws, base(), parseArticle(other)).entries).toEqual([]);
    const { entries } = checkEntries(raws, base(), parseArticle(other), { "EnrolledN = 50": "Drug" });
    expect(entries.map(e => e.target === "baseline" && e.armN)).toEqual([50, 40]);
  });

  it("leaves footnote marks out of labels and keeps ordinals", () => {
    const marked = xml.replace("Receptor positive</td>", "Receptor positive 1<sup>st</sup><sup>a</sup></td>");
    const { entries } = checkEntries([row("Receptor positive 1sta", 5, 10, 4, 10, "Receptor positive 1sta | 5 (10) | 4 (10)")], base(), parseArticle(marked));
    expect(entries.map(e => e.target === "baseline" && e.variable)).toEqual(["Receptor positive 1st", "Receptor positive 1st"]);
  });

  it("reads an arm size printed under the arm name, not one above it", () => {
    const raws = [row("Receptor positive", 5, 10, 4, 10, "Receptor positive | 5 (10) | 4 (10)")];
    const head = /<thead>.*<\/thead>/;
    const under = xml.replace(head, "<thead><tr><th/><th>Drug</th><th>Placebo</th></tr><tr><th/><th>(n = 50)</th><th>(n = 40)</th></tr></thead>");
    expect(checkEntries(raws, base(), parseArticle(under)).entries.map(e => e.target === "baseline" && e.armN)).toEqual([50, 40]);
    const over = xml.replace(head, "<thead><tr><th/><th colspan=\"2\">Patients (n = 90)</th></tr><tr><th/><th>Drug</th><th>Placebo</th></tr></thead>");
    expect(checkEntries(raws, base(), parseArticle(over)).entries).toEqual([]);
  });

  it("leaves rows under an unindented heading, and bare labels, for review", () => {
    const flat = xml.replaceAll("&#160;", "");
    const under = checkEntries([row("Female", 20, 40, 10, 25, "Female | 20 (40) | 10 (25)")], base(), parseArticle(flat));
    expect(under.review.map(x => x.reason)).toEqual(["row under a heading the table does not indent"]);
    const bare = xml.replace("Receptor positive", "Yes");
    const out = checkEntries([row("Yes", 5, 10, 4, 10, "Yes | 5 (10) | 4 (10)")], base(), parseArticle(bare));
    expect(out.review.map(x => x.reason)).toEqual(["label does not say what was measured"]);
  });

  it("keeps a general intention-to-treat sentence off a response analysis", () => {
    const d = base() as never as { endpoints: Record<string, { label: string }> };
    const quote = "Overall survival was analysed in the intention-to-treat population.";
    const run = (label: string) => {
      d.endpoints.os.label = label;
      return checkEntries([field("analysisSet", "intention-to-treat", quote)], d as never, parseArticle(xml)).dropped.map(x => x.reason);
    };
    expect(run("Duration of response")).toEqual(["responders are not intention-to-treat"]);
    expect(run("Objective response rate")).toEqual(["quote does not reach a response analysis"]);
  });

  it("keeps a whole cohort's follow-up off a part of it", () => {
    const d = base() as never as { analyses: Record<string, object>; populations: Record<string, { label: string }> };
    d.populations = { all: { label: "Cohort adults" }, men: { label: "Cohort adults, Male participants" } };
    d.analyses.x = { ...d.analyses.x, cohort: "c", population: "all" };
    d.analyses.y = { ...d.analyses.x, population: "men" };
    d.analyses.z = { ...d.analyses.x, cohort: "c-lagged" };
    const quote = "The median follow-up was 30 months (range, 2 to 40 months).";
    const followUp = { statistic: "median", time: { value: 30, scale: "months" } };
    const { entries, dropped } = checkEntries(["x", "y", "z"].map(id => field("followUp", followUp, quote, id)), d as never, parseArticle(xml));
    expect(entries.map(e => e.target === "analysis" && e.id)).toEqual(["x"]);
    expect(dropped.map(x => x.reason)).toEqual(["follow-up of a wider group", "follow-up of a wider group"]);
  });

  it("keeps a planned-subgroup sentence off adverse events", () => {
    const d = base() as never as { endpoints: Record<string, { label: string }>; subgroupFamilies: Record<string, object>; results: object[] };
    d.results = [{ ...result, analysis: "x" }];
    d.endpoints.os.label = "Grade 3 adverse events";
    d.subgroupFamilies = { f: { analysis: "x", timing: {}, prespecified: null } };
    const xmlPlanned = xml.replace("</body>", "<p>Subgroups for overall survival were prespecified.</p></body>");
    const raw = { target: "subgroupFamily", ids: ["f"], field: "prespecified", value: true, basis: "quoted", quote: "Subgroups for overall survival were prespecified." };
    expect(checkEntries([raw], d as never, parseArticle(xmlPlanned)).dropped.map(x => x.reason)).toEqual(["quote does not reach a safety analysis"]);
  });

  it("keeps a paper-wide follow-up off adverse events", () => {
    const d = base() as never as { endpoints: Record<string, { label: string }> };
    d.endpoints.os.label = "Grade 3 adverse events";
    const quote = "The median follow-up was 30 months (range, 2 to 40 months).";
    const followUp = { statistic: "median", time: { value: 30, scale: "months" } };
    expect(checkEntries([field("followUp", followUp, quote, "x")], d as never, parseArticle(xml)).dropped.map(x => x.reason)).toEqual(["quote does not reach a safety analysis"]);
    // A safety-set analysis counts even when its label names no harm.
    d.endpoints.os.label = "Increased liver function test";
    (d as never as { analyses: Record<string, { analysisSet: string }> }).analyses.x.analysisSet = "safety";
    expect(checkEntries([field("followUp", followUp, quote, "x")], d as never, parseArticle(xml)).dropped.map(x => x.reason)).toEqual(["quote does not reach a safety analysis"]);
  });

  it("keeps follow-up off treatment rows and multiplicity off untested ones", () => {
    const d = base() as never as { endpoints: Record<string, { label: string }>; results: Record<string, object>; subgroupFamilies: Record<string, object> };
    d.endpoints.os.label = "Breast-conserving surgery";
    d.results = { r: { analysis: "x", kind: "estimate", statistic: "proportion" } };
    d.subgroupFamilies = { f: { analysis: "x", timing: {}, multiplicity: null } };
    const quote = "The median follow-up was 30 months (range, 2 to 40 months).";
    const plan = "A hierarchical testing procedure controlled alpha.";
    const xmlPlanned = xml.replace("</body>", `<p>${plan}</p></body>`);
    const raws = [field("followUp", { statistic: "median", time: { value: 30, scale: "months" } }, quote, "x"),
      { target: "subgroupFamily", ids: ["f"], field: "multiplicity", value: "hierarchical", basis: "quoted", quote: plan }];
    expect(checkEntries(raws, d as never, parseArticle(xmlPlanned)).dropped.map(x => x.reason))
      .toEqual(["follow-up on a row not watched over time", "no tested comparison for multiplicity"]);
  });

  it("keeps whole-study values off strata, subsets and safety rows", () => {
    const d = base() as never as { analyses: Record<string, object>; endpoints: Record<string, { label: string }>;
      populations: Record<string, { label: string }>; results: object[] };
    const quote = "The median follow-up was 30 months (range, 2 to 40 months).";
    const itt = "Overall survival was analysed in the intention-to-treat population.";
    const followUp = field("followUp", { statistic: "median", time: { value: 30, scale: "months" } }, quote);
    const set = field("analysisSet", "intention-to-treat", itt);
    const run = (raws: unknown[], paper: object[], article = parseArticle(xml)) =>
      checkEntries(raws, d as never, article, {}, paper).dropped.map(x => x.reason);
    d.results = [{ id: "r1", analysis: "x" }];
    const stratum = [{ id: "r1", subgroup: { definition: "Squamous histology", containedIn: "all" } }];
    expect(run([followUp], stratum)).toEqual(["quote does not reach a stratum"]);
    expect(run([followUp], [{ id: "r1", subgroup: { definition: "The Japanese cohort" } }])).toEqual([]);
    d.analyses.x = { ...d.analyses.x, cohort: "c" };
    expect(run([set], [{ id: "r1", subgroup: { definition: "Post hoc subgroup, PD-L1 at least 5%" } }])).toEqual(["intention-to-treat on a subset"]);
    d.endpoints.os.label = "Grade 3 adverse events";
    expect(run([set], [])).toEqual(["intention-to-treat on a safety analysis"]);
    // A table's note reaches the rows printed in that table, not one printed in the text.
    const note = "Adverse events: the data cutoff was March 14, 2019.";
    const noted = parseArticle(xml.replace("</table></table-wrap>", `</table><table-wrap-foot><p>${note}</p></table-wrap-foot></table-wrap>`));
    const cut = field("dataCut", "2019-03-14", note);
    expect(run([cut], [{ id: "r1", source: { location: "Results" } }], noted)).toEqual(["note of another table or figure"]);
    expect(run([cut], [{ id: "r1", source: { location: "Table 1" } }], noted)).toEqual([]);
  });

  it("drops batch 11's borrowed sentences and keeps a stated data cutoff", () => {
    const itt = "Efficacy was evaluated in the intention-to-treat population.";
    const fu = "As of March 14, 2019, median follow-up was 30 months. Adverse events occurred in 5 patients.";
    const all = "The data cutoff for all analyses was March 14, 2019.";
    const interim = "Interim analyses of OS were planned.", planned = "The preplanned subgroup analysis for previous therapy showed benefit.";
    const body = parseArticle(xml.replace("<p>", `<p>${[itt, fu, all, interim, planned].join(" ")} `));
    const d = base() as never as { analyses: Record<string, object>; endpoints: Record<string, object>; subgroupFamilies: Record<string, object>; results: object[] };
    d.results = [{ ...result, analysis: "x" }];
    d.endpoints.os = { label: "Overall survival", code: "os" };
    d.endpoints.ae = { label: "Grade 3 adverse events", code: "adverse-event-term" };
    d.endpoints.dor = { label: "Duration of response" };
    d.analyses.h = { ...d.analyses.x, endpoint: "ae", analysisSet: "safety" };
    d.endpoints.death = { label: "Death within 30 days" };
    d.analyses.r = { ...d.analyses.x, endpoint: "dor" };
    d.analyses.m = { ...d.analyses.x, endpoint: "death", analysisSet: "safety" };
    for (const [id, analysis] of [["os", "x"], ["inf", "m"], ["dor", "r"]]) d.subgroupFamilies[id] = { analysis };
    const run = (raws: unknown[], paper: object[] = []) =>
      checkEntries(raws, d as never, body, {}, paper as never).dropped.map(x => x.reason);
    const set = field("analysisSet", "intention-to-treat", itt);
    expect(run([set], [{ id: "r1", groupBasis: "single-group", analysis: "post-hoc" }])).toEqual(["intention-to-treat on a post hoc group"]);
    expect(run([set], [{ id: "r1", subgroup: { formedAt: "after-randomization", prespecified: false } }])).toEqual(["intention-to-treat on a post hoc group"]);
    expect(run([set], [{ id: "r1", subgroup: { formedAt: "after-randomization", prespecified: true } }])).toEqual([]);
    expect(run([set], [{ id: "r1", groupBasis: "single-group", analysis: "primary" }])).toEqual([]);
    expect(run([field("dataCut", "2019-03-14", fu, "h")])).toEqual(["date not tied to a safety analysis"]);
    expect(run([field("dataCut", "2019-03-14", all, "h")])).toEqual([]);
    const plan = (id: string, quote: string) => ({ ...field("prespecified", true, quote, id), target: "subgroupFamily" });
    expect(run([plan("os", interim)])).toEqual([]);
    expect(run([plan("inf", interim)])).toEqual(["planned interim analysis of another endpoint"]);
    expect(run([plan("dor", planned)])).toEqual(["quote does not reach a responder analysis"]);
    expect(run([plan("os", planned)])).toEqual([]);
  });

  it("drops batches 12 to 14's borrowed sentences", () => {
    const general = "Efficacy endpoints were calculated in the evaluable set.";
    const stretched = "For evaluable patients, the response rate was 38%. Median progression-free survival was 7 months.";
    const named = "Duration of response was assessed in responders from the evaluable set.";
    const dose = "Cytokines peaked 3 h post intravenous CARVac administration.";
    const acute = "For this acute toxicity analysis, patients were analysed per protocol.";
    const median = "The median follow-up was 30 months (range, 2 to 40 months).";
    const body = parseArticle(xml.replace("<p>", `<p>${[general, stretched, named, dose, acute].join(" ")} `));
    const d = base() as never as { analyses: Record<string, object>; endpoints: Record<string, { label: string }>; results: Record<string, object> };
    d.endpoints.os.label = "Duration of response";
    const run = (raw: unknown) => checkEntries([raw], d as never, body).dropped.map(x => x.reason);
    expect(run(field("analysisSet", "evaluable", general))).toEqual(["quote does not reach a responder-only analysis"]);
    expect(run(field("analysisSet", "evaluable", named))).toEqual([]);
    d.endpoints.os.label = "Progression-free survival";
    expect(run(field("analysisSet", "evaluable", stretched))).toEqual(["set named for another analysis"]);
    d.analyses.x = { ...d.analyses.x, timeOrigin: undefined };
    expect(run(field("timeOrigin", "start-of-treatment", dose))).toEqual(["clock restarts at each dose"]);
    d.results = { r: { analysis: "x", analysisRole: "post-hoc", comparisonContext: { comparatorKind: "concurrent-nonrandomized" } } };
    expect(run(field("analysisSet", "per-protocol", acute))).toEqual(["per-protocol on a post hoc split"]);
    d.results = { r: { analysis: "x", reportedSubgroup: { definition: "Screening participants", formedAt: "after-randomization" } } };
    expect(run(field("followUp", { statistic: "median", time: { value: 30, scale: "months" } }, median))).toEqual(["quote does not reach a stratum"]);
  });

  it("keeps the trial's follow-up off levels, questionnaires and safety conclusions", () => {
    const trial = "The median follow-up was 30 months (range, 2 to 40 months).";
    const own = "Among patients with low burden, median follow-up was 30 months.";
    const concluding = "This analysis, at 30 months median follow-up, shows an improved safety profile.";
    const body = parseArticle(xml.replace("<p>", `<p>${own} ${concluding} `));
    const d = base() as never as { endpoints: Record<string, { label: string }>; results: object };
    const run = (quote: string) => checkEntries([field("followUp", { statistic: "median", time: { value: 30, scale: "months" } }, quote)],
      d as never, body).dropped.map(x => x.reason);
    d.results = { r: { analysis: "x", reportedSubgroup: { definition: "Low metastatic burden" } } };
    expect(run(trial)).toEqual(["follow-up of the whole cohort on a subgroup"]);
    expect(run(own)).toEqual([]);
    d.results = { r: { analysis: "x" } };
    d.endpoints.os.label = "Global quality of life, among survivors";
    expect(run(trial)).toEqual(["follow-up of the trial on a quality-of-life row"]);
    d.endpoints.os.label = "Discontinuation for cardiac adverse events";
    expect(run(concluding)).toEqual(["conclusion about safety is not a safety follow-up"]);
  });

  it("keeps relapses and deaths out of the baseline table", () => {
    const out = xml.replace("Receptor positive", "Recurrence events");
    expect(checkEntries([row("Recurrence events", 5, 10, 4, 10, "Recurrence events | 5 (10) | 4 (10)")], base(), parseArticle(out))
      .dropped.map(x => x.reason)).toEqual(["outcome after randomisation, not a baseline variable"]);
  });

  it("drops denominator rows and rows that lost the section telling them apart", () => {
    const row2 = "<tr><td>Receptor positive</td><td>5 (10)</td><td>4 (10)</td></tr>";
    const raw = [row("Receptor positive", 5, 10, 4, 10, "Receptor positive | 5 (10) | 4 (10)")];
    const twice = xml.replace(row2, row2 + "<tr><td>Receptor positive</td><td>6 (12)</td><td>6 (15)</td></tr>");
    expect(checkEntries(raw, base(), parseArticle(twice)).review.map(x => x.reason)).toEqual(["label printed on two rows"]);
    const denom = xml.replace("Receptor positive", "Primary refractory, n");
    expect(checkEntries([row("Primary refractory, n", 5, 10, 4, 10, "Primary refractory, n | 5 (10) | 4 (10)")], base(), parseArticle(denom))
      .dropped.map(x => x.reason)).toEqual(["denominator row, not a category"]);
  });

  it("drops batches 15 to 18's borrowed values", () => {
    const fu = "The median follow-up was 30 months (range, 2 to 40 months).";
    const followUp = field("followUp", { statistic: "median", time: { value: 30, scale: "months" } }, fu);
    const final = "At the interim analysis there were 90 deaths. As of March 14, 2019, a final analysis of OS was carried out.";
    const itt = "Efficacy and safety analyses of overall survival were done in the intention-to-treat population.";
    const efficacy = "The efficacy-assessable population included all treated patients.";
    const primary = "The data cutoff for the primary OS analysis was March 14, 2019.";
    const body = parseArticle(xml.replace("<p>", `<p>${[final, itt, efficacy, primary].join(" ")} `));
    const d = base() as never as { analyses: Record<string, Record<string, unknown>>; endpoints: Record<string, { label: string }>;
      populations: Record<string, { label: string }>; results: Record<string, object> };
    const run = (raw: unknown) => checkEntries([raw], d as never, body).dropped.map(x => x.reason);
    d.endpoints.os.label = "Disease-free survival by stage";
    expect(run(followUp)).toEqual(["follow-up of a wider group"]);
    d.endpoints.os.label = "Overall survival";
    d.results = { r: { analysis: "x", analysisRole: "interim" } };
    expect(run(field("dataCut", "2019-03-14", final))).toEqual(["final analysis on an interim result"]);
    expect(run(field("maturity", { final: true }, final))).toEqual(["final analysis on an interim result"]);
    d.results = { r: { analysis: "x", reportedSubgroup: { definition: "FGFR2 fusions", basis: "measured-characteristic" } } };
    d.populations = { part: { label: "Adults with FGFR2 fusions" }, all: { label: "Adults with FGFR2 fusions or rearrangements" } };
    d.analyses.x = { ...d.analyses.x, arms: ["a"], population: "part" };
    expect(run(field("analysisSet", "evaluable", efficacy))).toEqual(["quote does not reach a half of the cohort"]);
    d.results = { r: { analysis: "x" } };
    d.endpoints.os.label = "Completed all 12 cycles";
    expect(run(field("analysisSet", "intention-to-treat", itt))).toEqual(["intention-to-treat on an evaluable subset"]);
    d.endpoints.os.label = "Overall survival";
    d.populations.part.label = "Japan subset";
    expect(run(field("dataCut", "2019-03-14", primary))).toEqual(["primary analysis cut on a subset"]);
  });

  it("keeps a measurement count and rows that lost their section out of the baseline table", () => {
    const tr = (label: string, x = "5 (10)", y = "4 (10)", indent = "&#160;") => `<tr><td>${indent}${label}</td><td>${x}</td><td>${y}</td></tr>`;
    const head = (label: string) => `<tr><td>${label}</td><td/><td/></tr>`;
    const table = (rows: string) => parseArticle(xml.replace(/<tbody>[\s\S]*<\/tbody>/, `<tbody>${rows}</tbody>`));
    const counted = table(head("Time to dose") + tr("No. of patients", "45", "30") + tr("Median (range), mo", "8 (1-9)", "7 (1-9)"));
    const ask = (label: string, quote: string) => ({ target: "baseline", field: label, quote, value: [{ arm: "Drug", n: 45 }] });
    expect(checkEntries([ask("Time to dose: No. of patients", "No. of patients | 45 | 30")], base(), counted).dropped.map(x => x.reason))
      .toEqual(["denominator row, not a category"]);
    // One label starting with a line break between indented siblings keeps its section.
    const broken = table(head("Subtype") + tr("Luminal") + tr("Enriched", "5 (10)", "4 (10)", "\n") + tr("Basal"));
    expect(broken.tables[0].rows[2][0].indented).toBe(true);
    const lost = table(["Sex", "Race"].map(h => head(h) + tr("One")).join("") + head("Occupation") + tr("Clerks", "5 (10)", "4 (10)", "") +
      tr("Traders", "6 (12)", "6 (15)", ""));
    const out = checkEntries([row("Clerks", 5, 10, 4, 10, "Clerks | 5 (10) | 4 (10)")], base(), lost);
    expect(out.review.map(x => x.reason)).toEqual(["row under a heading the table does not indent"]);
  });

  it("holds rows a table note or a broken indent changes the meaning of, and P-value text where none is printed", () => {
    const raws = [row("Sex: Female", 20, 40, 10, 25, "Female | 20 (40) | 10 (25)")];
    const noted = xml.replace("<td>Sex</td>", "<td>Sex<sup>‡</sup></td>").replace("</table>",
      "</table><table-wrap-foot><fn><label>‡</label><p>Excludes 12 patients randomly assigned but withdrawn before surgery.</p></fn></table-wrap-foot>");
    expect(checkEntries(raws, base(), parseArticle(noted)).dropped.map(x => x.reason)).toEqual(["table note gives a smaller denominator"]);
    const operative = noted.replace("<td>Sex<sup>‡</sup></td>", "<td>Operative data</td>");
    expect(checkEntries([row("Operative data: Female", 20, 40, 10, 25, "Female | 20 (40) | 10 (25)")], base(), parseArticle(operative)).dropped.map(x => x.reason))
      .toEqual(["outcome after randomisation, not a baseline variable"]);
    const inverted = xml.replace("<tr><td>Receptor positive", "<tr><td>&#160;Stage</td><td/><td/></tr><tr><td>Receptor positive");
    expect(checkEntries([row("Receptor positive", 5, 10, 4, 10, "Receptor positive | 5 (10) | 4 (10)")], base(), parseArticle(inverted))
      .review.map(x => x.reason)).toEqual(["row under a heading the table does not indent"]);
    const d = base() as never as { subgroupFamilies: object; results: object };
    d.subgroupFamilies = { f: { analysis: "x" } };
    d.results = { r: { analysis: "x", kind: "contrast", supersedes: "old" } };
    const family = field("multiplicity", "Nominal", "Nominal P values are presented, no adjustments for multiple testing.", "f");
    expect(checkEntries([{ ...family, target: "subgroupFamily" }], d as never, parseArticle(xml.replace("<p>",
      "<p>Nominal P values are presented, no adjustments for multiple testing. "))).dropped.map(x => x.reason))
      .toEqual(["no printed P value for multiplicity"]);
  });

  it("keeps a raised power of ten, and holds rows under a spanning label", () => {
    const raised = xml.replace("Receptor positive", "Under 10<sup>3</sup>");
    const out = checkEntries([row("Under 103", 5, 10, 4, 10, "Under 103 | 5 (10) | 4 (10)")], base(), parseArticle(raised));
    expect(out.entries.map(e => e.target === "baseline" && e.level)).toEqual(["Under 10^3", "Under 10^3"]);
    const spanned = xml.replace("<tr><td>Receptor positive</td>",
      `<tr><td rowspan="2">Site of relapse</td><td>Local</td><td>1 (2)</td><td>1</td></tr><tr><td>Peritoneum</td>`);
    expect(checkEntries([row("Peritoneum", 5, 10, 4, 10, "Peritoneum | 5 (10) | 4 (10)")], base(), parseArticle(spanned))
      .review.map(x => x.reason)).toEqual(["row under a spanning label"]);
  });

  it("drops the arm a left-out patient note counts short, keeping the other", () => {
    const short = xml.replace("<tr><td>Receptor positive</td><td>5 (10)</td>",
      "<tr><td>Source<sup>a</sup></td><td/><td/></tr><tr><td>Blood</td><td>25 (51.0)</td><td>20 (50.0)</td></tr><tr><td>Marrow</td><td>5 (10.0)</td>")
      .replace("</table>", "</table><table-wrap-foot><p><sup>a</sup>One patient who withdrew was not included</p></table-wrap-foot>");
    const out = checkEntries([row("Marrow", 5, 10, 4, 10, "Marrow | 5 (10.0) | 4 (10)")], base(), parseArticle(short));
    expect(out.entries.map(e => e.target === "baseline" && e.arm)).toEqual(["Placebo"]);
    expect(out.dropped.map(x => x.reason)).toEqual(["a sibling row is counted out of fewer patients"]);
  });

  it("keeps a subgroup off the trial's final readout, and a classification off an outcome's clock", () => {
    const final = "At the final analysis of pathological response, pCR rates were high.";
    const primary = "The primary outcome was obstruction after randomisation.";
    const a = parseArticle(xml.replace("<p>", `<p>${final} ${primary} </p><p>`));
    const d = base() as never as { results: object; endpoints: { os: { label: string } } };
    d.results = { r: { analysis: "x", reportedSubgroup: { definition: "PD-L1 below 1%" } } };
    d.endpoints.os.label = "High-risk classification";
    (d as never as { analyses: { x: { timeOrigin?: string } } }).analyses.x.timeOrigin = undefined;
    expect(checkEntries([field("maturity", { final: true }, final), field("timeOrigin", "randomization", primary)], d as never, a)
      .dropped.map(x => x.reason)).toEqual(["final analysis cut on a subset", "another outcome's definition"]);
  });

  it("drops an arm whose sibling is 100% of fewer patients, or whose note states its own size", () => {
    const short = xml.replace("<tr><td>Receptor positive</td><td>5 (10)</td>",
      "<tr><td>Status</td><td/><td/></tr><tr><td>&#160;High</td><td>48 (100.0)</td><td>20 (50.0)</td></tr><tr><td>&#160;Low</td><td>0 (0)</td>");
    const out = checkEntries([row("Status: Low", 0, 0, 4, 10, "Low | 0 (0) | 4 (10)")], base(), parseArticle(short));
    expect(out.entries.map(e => e.target === "baseline" && e.arm)).toEqual(["Placebo"]);
    expect(out.dropped.map(x => x.reason)).toEqual(["a sibling row is counted out of fewer patients"]);
    const noted = xml.replace("<tr><td>Receptor positive</td>", "<tr><td>Receptor positive<sup>a</sup></td>")
      .replace("</table>", "</table><table-wrap-foot><p><sup>a</sup>n = 48 in the drug arm and n = 40 in the placebo arm</p></table-wrap-foot>");
    const sized = checkEntries([row("Receptor positive", 5, 10, 4, 10, "Receptor positivea | 5 (10) | 4 (10)")], base(), parseArticle(noted));
    expect(sized.entries.map(e => e.target === "baseline" && e.arm)).toEqual(["Placebo"]);
    expect(sized.dropped.map(x => x.reason)).toEqual(["table note gives a smaller denominator"]);
  });

  it("keeps the cohort's follow-up off a comparison of levels that leave patients out", () => {
    const quote = "The median follow-up was 30 months (range, 2 to 40 months).";
    const d = base() as never as { groups: Record<string, object>; analyses: { x: { arms: string[]; population?: string; followUp?: unknown } }; results: object; populations: object };
    Object.assign(d.groups, { hi: { label: "High", basis: "measured-characteristic" }, lo: { label: "Low", basis: "measured-characteristic" } });
    Object.assign(d.analyses.x, { arms: ["hi", "lo"], population: "p", followUp: undefined });
    d.populations = { p: { label: "All patients" } };
    const level = (definition: string, n: number) => ({ n, reportedSubgroup: { definition, parent: { id: "p" } } });
    const run = (low: number) => {
      d.results = { all: { population: "p", n: 100 }, hi: level("High", 40), lo: level("Low", low) };
      return checkEntries([field("followUp", { statistic: "median", time: { value: 30, scale: "months" } }, quote)], d as never, parseArticle(xml)).dropped.map(x => x.reason);
    };
    expect(run(55)).toEqual(["follow-up of the whole cohort on those with a known value"]);
    expect(run(60)).toEqual([]);
  });

  it("drops the header count of those asked over its Yes and No rows", () => {
    const asked = xml.replace("<tr><td>Receptor positive</td><td>5 (10)</td><td>4 (10)</td></tr>",
      "<tr><td>Mutation, No.</td><td>30</td><td>25</td></tr><tr><td>&#160;Yes</td><td>20 (66.7)</td><td>10 (40.0)</td></tr>");
    const out = checkEntries([row("Mutation, No.", 30, undefined, 25, undefined, "Mutation, No. | 30 | 25")], base(), parseArticle(asked));
    expect(out.entries).toEqual([]);
    expect(out.dropped.map(x => x.reason)).toEqual(["denominator row, not a category"]);
  });

  it("keeps the cohort's follow-up and maturity off rows only the result names as one level's", () => {
    const quote = "The median follow-up was 30 months (range, 2 to 40 months).";
    const d = base() as never as { analyses: { x: { population?: string; followUp?: unknown } }; results: object; populations: object };
    Object.assign(d.analyses.x, { population: "p", followUp: undefined });
    d.populations = { p: { label: "All patients" } };
    const level = { analysis: "x", population: "p", reportedSubgroup: { definition: "Low burden" } };
    const run = (results: object, basis: "quoted" | "inferred") => {
      d.results = results;
      return checkEntries([{ ...field("followUp", { statistic: "median", time: { value: 30, scale: "months" } }, quote), basis }],
        d as never, parseArticle(xml)).dropped.map(x => x.reason);
    };
    for (const basis of ["quoted", "inferred"] as const)
      expect(run({ all: { population: "p" }, low: level }, basis)).toEqual(["cohort value on a level's rows"]);
    expect(run({ all: { analysis: "x", population: "p" }, low: level }, "quoted")).toEqual([]);
  });

  it("renders text a quote can be taken from", () => {
    const text = renderArticle(xml);
    expect(text).toContain("[p2] The median follow-up was 30 months (range, 2 to 40 months).");
    expect(text).toContain("[T1.r2] (indented) Female | 20 (40) | 10 (25)");
    expect(parseArticle(xml).text).toContain("The median follow-up was 30 months (range, 2 to 40 months).");
  });

  it("checks follow-up against its range and the study window", () => {
    const study = { years: [2017], published: 2021 };
    const fu = (value: number, scale: string) => ({ time: { value, scale } });
    expect(followUpProblem(fu(4.6, "years"), "4.6 years (range, >1 month to 23 months)", study)).toBe("follow-up outside its range");
    expect(followUpProblem(fu(90, "months"), "median follow-up 90 months", study)).toBe("follow-up longer than the study");
  });
});

describe("v3 backfill overreach gates", () => {
  type Doc = Parameters<typeof applyBackfill>[0];
  type Loose = Record<string, { [key: string]: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const why = (raw: object, quote: string, change: (d: Loose) => void = () => {}) => {
    const d = base() as unknown as Loose;
    delete d.analyses.x.timeOrigin;
    change(d);
    return checkEntries([{ basis: "quoted", quote, ...raw }], d as unknown as Doc, parseArticle(`<article><body><p>${quote}</p></body></article>`))
      .dropped[0]?.reason;
  };
  const x = (field: string, value: unknown) => ({ target: "analysis", id: "x", field, value });
  const f = (field: string, value: unknown) => ({ target: "subgroupFamily", id: "f", field, value });
  const family = (modifier: string) => (d: Loose) => { d.subgroupFamilies.f = { modifier, levels: [], analysis: "x" }; };
  const tested = (d: Loose) => { family("Age")(d); Object.assign(d.results[0], { analysis: "x", test: {} }); };

  it("takes a time origin only from a clock", () => {
    expect(why(x("timeOrigin", "diagnosis"), "From January 1, 2012, to December 31, 2021, there were 18,537 first-time diagnosed cases.")).toBe("no clock starts there");
    expect(why(x("timeOrigin", "surgery"), "Upon surgery of the primary tumor, the cohort had a pCR rate of 57%.")).toBe("no clock starts there");
    expect(why(x("timeOrigin", "diagnosis"), "Survival time was measured from the date of diagnosis to death.")).toBeUndefined();
    expect(why(x("timeOrigin", "surgery"), "Recurrence-free survival was the time from surgery to recurrence.")).toBeUndefined();
    expect(why(x("timeOrigin", "surgery"), "Upon surgery, response was assessed.", d => { d.endpoints.os.label = "Pathological complete response"; }))
      .toBe("a pathology readout has no clock");
  });

  it("calls a subgroup prespecified only when the plan speaks of subgroups", () => {
    const planned = f("prespecified", true);
    for (const quote of ["Patients had assessable samples and met prespecified criteria.", "Only OS was prespecified before the database lock.",
      "All the analyses were conducted in accordance with the pre-specified statistical plan."])
      expect(why(planned, quote, family("Age"))).toBe("plan does not speak of subgroups");
    expect(why(planned, "Prespecified subgroup analyses included age.", family("Age"))).toBeUndefined();
    expect(why(planned, "Sensitivity in pre-specified cancer types was 39%.", family("Prespecified high-signal types"))).toBeUndefined();
    expect(why(planned, "Preplanned subgroup analyses showed a high rate of response.", family("Age"))).toBe("planned for response, not survival");
  });

  it("drops other general sentences stretched over a row", () => {
    const level = (name: string) => (d: Loose) => { Object.assign(d.results[0], { analysis: "x", reportedSubgroup: { definition: name } }); };
    expect(why(x("analysisSet", "intention-to-treat"), "Overall survival was assessed in intent-to-treat, poor-risk, and favourable-risk populations.",
      level("favourable risk"))).toBe("one of a list of populations");
    const harm = (d: Loose) => { d.analyses.x.analysisSet = "safety"; d.endpoints.os.label = "Serious adverse event"; };
    expect(why(x("dataCut", "2024-12-06"), "We report safety. At data cutoff (December 6, 2024), 436 patients were randomly assigned.", harm))
      .toBe("date of the randomised count on a safety analysis");
    expect(why(x("dataCut", "2021-01-29"), "All analyses were performed using SPSS 25.0. The data cut-off date was 29 January 2021.", harm))
      .toBe("all analyses of the software");
    expect(why(x("followUp", { statistic: "median", time: { value: 14, scale: "months" } }), "In cohorts A–D, combined median follow-up was 14 months.",
      d => { d.populations.p = { label: "cohort A" }; d.analyses.x.population = "p"; })).toBe("several cohorts together on one of them");
    expect(why(f("multiplicity", "Benjamini-Hochberg"), "Cut points were chosen by the Harrell C value with multiplicity adjustment.", tested))
      .toBe("multiplicity of a cut-off search");
    expect(why(f("timing.formedAt", "before-randomization"), "Management used a 1:1 randomization between maintenance and response-adapted strategy.",
      family("Strategy"))).toBe("the groups are the randomisation itself");
    expect(why(f("timing.formedAt", "after-randomization"), "Post hoc analyses used median pretreatment PSA and stratification factors.", family("PSA")))
      .toBe("a post hoc analysis is not when the groups formed");
  });
});

describe("v3 backfill round 4 gates", () => {
  type Loose = ReturnType<typeof base> & Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  const why = (raw: object, quote: string, change: (d: Loose) => void) => {
    const d = base() as Loose;
    change(d);
    const article = parseArticle(`<article article-type="research-article"><body><p>${quote}</p></body></article>`);
    return checkEntries([{ ...raw, basis: "quoted", quote }], d, article).dropped[0]?.reason;
  };
  const family = (d: Loose) => { (d.subgroupFamilies as Record<string, unknown>).f = { modifier: "Cohort", levels: [], analysis: "x" }; };

  it("keeps a sentence about other patients or analyses off a row", () => {
    expect(why({ target: "analysis", id: "x", field: "followUp", value: { statistic: "median", time: { value: 36, scale: "months" } } },
      "For the entire cohort, the median follow-up time was 36 months.", d => { d.populations.p = { label: "Propensity-matched patients" }; d.analyses.x.population = "p"; }))
      .toBe("follow-up before matching on a matched analysis");
    expect(why({ target: "subgroupFamily", id: "f", field: "prespecified", value: false },
      "Prespecified exploratory analyses of subgroups included PFS; outcomes by treatment sequence were assessed post hoc.", family))
      .toBe("sentence names planned and post hoc analyses");
    expect(why({ target: "subgroupFamily", id: "f", field: "multiplicity", value: "Nominal" },
      "For BICR analyses, nominal P values, not adjusted for multiplicity, are shown.",
      d => { family(d); d.endpoints.os.label = "Investigator-assessed PFS"; }))
      .toBe("note on central review's analyses only");
  });
});

describe("v3 backfill apply", () => {
  const PMID = "32240454"; // a pilot paper with unfilled analysis sets
  const plain = () => documentFor(PMID);
  const sidecar = (entries: Sidecar["entries"]): Sidecar => ({ pmid: PMID, pmcid: "PMC7182624", model: "m", effort: "low", entries });
  const fill = (entries: Sidecar["entries"]) => documentFor(PMID, sidecar(entries));

  it("fills quoted values only, never over one already there, and skips stale ids", () => {
    const id = Object.entries(plain().analyses).find(([, a]) => !a.analysisSet)![0];
    const e = (value: string, basis: "quoted" | "inferred", to = id) => ({ target: "analysis" as const, id: to, field: "analysisSet", value, basis, quote: "q" });
    expect(fill([e("safety", "inferred")]).analyses[id].analysisSet).toBeUndefined();
    expect(fill([e("safety", "quoted", "analysis-gone")])).toEqual(plain());
    expect(fill([e("safety", "quoted"), e("per-protocol", "quoted")]).analyses[id].analysisSet).toBe("safety");
  });

  it("reads every committed sidecar", () => {
    for (const f of existsSync(SIDECARS) ? readdirSync(SIDECARS).filter(x => x.endsWith(".json")) : []) {
      expect(backfillSidecar(f.slice(0, -5))?.pmid, f).toBe(f.slice(0, -5));
    }
  });
});

describe("quoted values on the wrong kind of endpoint", () => {
  const why = (field: string, value: unknown, quote: string, label: string) => kindMisfit({ field, value, quote }, { label });
  it("rejects a survival time as follow-up, a safety set on efficacy and an unstated intention-to-treat", () => {
    expect(why("followUp", {}, "PFS was 18.1% at 4.9 y (median: 0.6 y).", "Progression-free survival")).toBeTruthy();
    expect(why("followUp", {}, "Median follow\u2010up was 36 months.", "Pathological complete response")).toBeTruthy();
    expect(why("followUp", {}, "Median follow\u2010up was 36 months.", "Overall survival")).toBeUndefined();
    expect(why("analysisSet", "safety", "Analysis of safety and efficacy was performed in all treated patients.", "Objective response rate")).toBeTruthy();
    expect(why("analysisSet", "safety", "OS was analyzed in the safety population.", "Overall survival")).toBeUndefined();
    expect(why("analysisSet", "intention-to-treat", "All enrolled patients received a dose.", "Objective response")).toBeTruthy();
    expect(why("analysisSet", "intention-to-treat", "All randomly assigned patients were analysed.", "Objective response")).toBeUndefined();
  });
  it("rejects a clock that restarts, a time-to-event definition on an adverse event and a post hoc plan", () => {
    expect(why("timeOrigin", "start-of-treatment", "4.5 days after the first infusion and 13 days after the second infusion.", "Persistence")).toBeTruthy();
    expect(why("timeOrigin", "randomization", "Time to second malignancy was the time between randomization and diagnosis.", "Grade 3 adverse event")).toBeTruthy();
    expect(why("timeOrigin", "randomization", "Time from randomisation to death was measured.", "Colorectal cancer mortality")).toBeUndefined();
    expect(why("prespecified", true, "We included a planned subgroup analysis (post hoc).", "")).toBeTruthy();
  });
});
