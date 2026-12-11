import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { PaperResultSchema, resultNumbers, type PaperResult } from "../src/lib/paper-result";
import {
  PaperResultV2Schema, PaperResultsV2Schema, QuantitySchema, printedNumbers, resultNumbersV2, unsourcedNumbersV2,
  type PaperResultsV2,
} from "../src/lib/paper-result-v2";
import {
  canonicalEndpoint, migrateAll, migratePaper, misplaced, paperContexts, parseEndpoint, readAllResults, resultFiles, resultIds, uncovered,
} from "./migrate-paper-results-v2";

const raw = readAllResults();
const v1: Record<string, PaperResult[]> = Object.fromEntries(Object.entries(raw).map(([pmid, rs]) => [pmid, z.array(PaperResultSchema).parse(rs)]));
const contexts = await paperContexts();
const { output, report } = migrateAll(raw, contexts);
const all = Object.entries(output).flatMap(([pmid, doc]) => doc.results.map((r, i) => ({ pmid, doc, r, old: v1[pmid][i] })));

/**
 * Numbers that are not printed whole in their source text. The old check matched substrings, so "38" passed inside
 * "5-238"; 56 numbers failed the whole-number rule, and 29 were fixed against the papers. These remain, each for a
 * reason docs/proposals/paper-result-schema-v2.md gives. The list may only shrink.
 */
const KNOWN_UNSOURCED = new Set([
  // Version 1 cannot hold an interval printed as proportions beside a percentage, so the bounds were stored as percents.
  "29228315 22", "29228315 36", "29228315 38", "29228315 54", "34910554 45", "34910554 70", "34910554 52", "34910554 75",
  // Printed as words or as a bound the schema holds another way: "no patients" as 0, ">grade 2" as grade 3, "5%" as 0.05.
  "31262657 0", "33928486 0", "34764486 0", "35660797 0", "39389969 0", "40163688 0", "33242536 3", "34473544 0.05",
  // "<0.0011": the 1 is a footnote mark, so 0.001 is printed only inside 0.0011.
  "41463184 0.001",
  // Not open access: the table that would print these could not be read.
  "29228315 3", "29228315 4", "38538867 0",
]);

describe("paper result schema v2", () => {
  it("reads every results file the site reads", () => {
    const imported = [...fs.readFileSync("src/data/paper-results.ts", "utf8").matchAll(/from "\.\/([\w.-]+\.json)"/g)].map(m => `src/data/${m[1]}`);
    expect(resultFiles()).toEqual(imported);
    expect(resultFiles().length).toBeGreaterThan(1);
  });

  it("migrates every result, and every paper validates", () => {
    expect(report.invalidPapers).toEqual([]);
    expect(report.results).toBe(Object.values(raw).flat().length);
    for (const k of report.byKind) expect([k.kind, k.converted, k.valid]).toEqual([k.kind, k.results, k.results]);
    for (const doc of Object.values(output)) expect(PaperResultsV2Schema.safeParse(doc).success).toBe(true);
  });

  it("carries every version 1 value into version 2", () => {
    const missing = all.flatMap(({ pmid, doc, r, old }) => uncovered(old, r, doc).map(v => `${pmid} ${r.id}: ${JSON.stringify(v)}`));
    expect(missing).toEqual([]);
  });

  it("keeps every number under the group it was reported for", () => {
    const moved = all.flatMap(({ pmid, doc, r, old }) => misplaced(old, r, doc).map(m => `${pmid} ${r.id}: ${m}`));
    expect(moved).toEqual([]);
    // The check notices a number moved to another group.
    const pmid = "24954781";
    const i = output[pmid].results.findIndex(r => r.kind === "estimate" && (r.estimates?.length ?? 0) > 1 && r.estimates!.every(e => e.group && e.value?.value !== undefined));
    const r = output[pmid].results[i];
    if (r.kind !== "estimate") throw new Error("expected an estimate");
    const [a, b] = r.estimates!;
    const swapped = { ...r, estimates: [{ ...a, value: b.value }, { ...b, value: a.value }, ...r.estimates!.slice(2)] };
    if (a.value!.value !== b.value!.value) expect(misplaced(v1[pmid][i], swapped, output[pmid]).length).toBeGreaterThan(0);
  });

  it("keeps every number, and adds none", () => {
    const sorted = (ns: number[]) => [...ns].sort((a, b) => a - b);
    const changed = all.filter(({ r, old }) => sorted(resultNumbersV2(r)).join() !== sorted(resultNumbers(old)).join());
    expect(changed.map(({ pmid, r }) => `${pmid} ${r.id}`)).toEqual([]);
  });

  it("finds every number as a whole printed number in its source text", () => {
    const missing = all.flatMap(({ pmid, r }) => unsourcedNumbersV2(r).map(n => `${pmid} ${n}`));
    expect(missing.filter(m => !KNOWN_UNSOURCED.has(m))).toEqual([]);
  });

  it("reads whole printed numbers, not substrings", () => {
    expect(printedNumbers("7 (5-238)").has(38)).toBe(false);
    expect(printedNumbers("p-value = 0.0150").has(0.015)).toBe(true);
    expect(printedNumbers("HR 0·56 (95% CI 0·41–0·77)").has(0.56)).toBe(true);
    expect(printedNumbers("0.56").has(0.5)).toBe(false);
    expect(printedNumbers("1,047 patients").has(1047)).toBe(true);
    expect(printedNumbers("95% CI=0.1711,468.249").has(468.249)).toBe(true);
    expect(printedNumbers("P = 7.82 × 10^-7").has(7.82e-7)).toBe(true);
    expect(printedNumbers("six of 13").has(6)).toBe(true);
  });

  it("gives each result an id that is unique in its paper and survives reordering and corrected numbers", () => {
    for (const doc of Object.values(output)) expect(new Set(doc.results.map(r => r.id)).size).toBe(doc.results.length);
    for (const [pmid, results] of Object.entries(v1)) {
      const ids = resultIds(results);
      const reversed = resultIds([...results].reverse()).reverse();
      expect([...reversed].sort(), pmid).toEqual([...ids].sort());
      // Exact duplicates (one pair, in 40152443) are interchangeable; every other result keeps its own id.
      results.forEach((r, i) => {
        if (results.filter(o => JSON.stringify(o) === JSON.stringify(r)).length === 1) expect(reversed[i], pmid).toBe(ids[i]);
      });
    }
    const results = v1["24954781"];
    const hr = results.findIndex(r => r.kind === "relative-effect");
    const corrected = results.map((r, i) => i === hr ? { ...r, estimate: 1.2 } as PaperResult : r);
    expect(resultIds(corrected)[hr]).toBe(resultIds(results)[hr]);
    const relabelled = results.map((r, i) => i === hr ? { ...r, endpoint: "Progression-free survival" } as PaperResult : r);
    expect(resultIds(relabelled)[hr]).not.toBe(resultIds(results)[hr]);
  });

  it("names groups, endpoints and cohorts once per paper", () => {
    const doc = output["24954781"];
    const hr = doc.results.find(r => r.kind === "contrast" && r.statistic === "hazard-ratio")!;
    if (hr.kind !== "contrast") throw new Error("expected a contrast");
    expect(doc.groups[hr.group!].label).toBe("Chemotherapy plus sequential GV1001");
    expect(doc.groups[hr.reference!]).toMatchObject({ label: "Gemcitabine and capecitabine alone", basis: "assigned-treatment" });
    expect(doc.endpoints[hr.endpoint!]).toMatchObject({ label: "Overall survival", canonical: "os" });
    expect(hr.estimate).toEqual({ scale: "ratio", value: 1.19, intervals: [{ type: "confidence", level: 98.25, lower: 0.97, upper: 1.48 }] });
    const labels = Object.values(doc.groups).map(g => g.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("keeps printed words as printed, not as numbers", () => {
    const median = output["39282897"].results[3];
    if (median.kind !== "estimate") throw new Error("expected an estimate");
    expect(median.estimates!.map(e => e.value)).toEqual([
      { scale: "months", printed: "not-reached" }, { scale: "months", value: 49.4 }, { scale: "months", value: 21.9 },
    ]);
  });

  it("assigns a canonical endpoint only when the label begins with its name", () => {
    expect(canonicalEndpoint("Pathological complete response (ypT0/is ypN0)")).toBe("pcr");
    expect(canonicalEndpoint("5-year overall survival")).toBe("os");
    expect(canonicalEndpoint("Invasive disease-free survival")).toBe("idfs");
    expect(canonicalEndpoint("Radiological progression-free survival at 24 months")).toBe("rpfs");
    expect(canonicalEndpoint("Progression-free survival on next line of therapy")).toBe("pfs2");
    expect(canonicalEndpoint("Prostate cancer-specific survival, competing risks")).toBe("css");
    expect(canonicalEndpoint("Death from any cause")).toBe("all-cause-mortality");
    expect(canonicalEndpoint("Discontinuation because of adverse events")).toBe("ae-discontinuation");
    // Near misses get nothing, rather than a near id.
    expect(canonicalEndpoint("Non-pCR (no pathological complete response) after neoadjuvant chemoimmunotherapy")).toBeUndefined();
    expect(canonicalEndpoint("Local progression-free survival")).toBeUndefined();
    expect(canonicalEndpoint("Composite progression-free survival")).toBeUndefined();
    expect(canonicalEndpoint("Progression or death")).toBeUndefined();
    expect(canonicalEndpoint("Disease recurrence or incompletely resected disease found during follow-up")).toBeUndefined();
    expect(canonicalEndpoint("Grade 3 or 4 neutropenia")).toBeUndefined();
    expect(canonicalEndpoint("Crude survival after colon cancer")).toBeUndefined();
    expect(parseEndpoint("Progression-free survival and overall survival")).toEqual({ mixed: true });
  });

  it("reads modifiers, grades and scope from the label as printed", () => {
    expect(parseEndpoint("Investigator-assessed progression-free survival")).toEqual({ canonical: "pfs", modifiers: ["investigator-assessed"] });
    expect(parseEndpoint("Objective response by blinded independent central review")).toEqual({ canonical: "orr", modifiers: ["centrally-assessed"] });
    expect(parseEndpoint("Grade 3 or 4 treatment-related adverse event")).toEqual({ canonical: "adverse-events", modifiers: ["treatment-related"], grade: { minimum: 3, maximum: 4 } });
    expect(parseEndpoint("Treatment-emergent adverse events of grade 3 or higher")).toEqual({ canonical: "adverse-events", modifiers: ["treatment-emergent"], grade: { minimum: 3 } });
    expect(parseEndpoint("Any adverse event, any cause")).toEqual({ canonical: "adverse-events", modifiers: ["any-grade", "any-cause"] });
    expect(parseEndpoint("Overall survival by trogocytosis level")).toEqual({ canonical: "os", scope: "by trogocytosis level" });
    // A grade on an outcome that is not an adverse event means the label was misread, so it gets nothing.
    expect(parseEndpoint("Grade 3 overall survival")).toEqual({});
  });

  it("links a group to an arm only by its exact name, and flags the rest", () => {
    const base = { population: "Patients", groupBasis: "assigned-treatment", source: { section: "abstract", text: "HR 0.7 (95% CI 0.5-0.9)" } };
    const hr = (group: string, referenceGroup: string) => PaperResultSchema.parse({
      kind: "relative-effect", measure: "hazard-ratio", endpoint: "Overall survival", group, referenceGroup, estimate: 0.7,
      confidenceInterval: { lower: 0.5, upper: 0.9 }, ...base,
    });
    const arms = [
      { record: "paper", name: "Olaparib plus cediranib", regimen: [{ drugId: "olaparib" }, { drugId: "cediranib" }] },
      { record: "paper", name: "Olaparib", regimen: [{ drugId: "olaparib" }] },
      { record: "some-trial", name: "Pembrolizumab plus chemotherapy" },
    ];
    const doc = migratePaper([hr("olaparib plus cediranib", "Olaparib"), hr("Olaparib and cediranib", "Olaparib")], { arms, trials: ["some-trial"] });
    expect(PaperResultsV2Schema.safeParse(doc).success).toBe(true);
    const byLabel = Object.fromEntries(Object.entries(doc.groups).map(([k, g]) => [g.label, { k, g }]));
    // Case is typography; "and" for "plus" is not, so that label is a question, not a link.
    expect(byLabel["olaparib plus cediranib"].g).toMatchObject({ arm: { record: "paper", name: "Olaparib plus cediranib", by: "name" }, drugIds: ["olaparib", "cediranib"] });
    expect(byLabel["Olaparib"].g.arm).toEqual({ record: "paper", name: "Olaparib", by: "name" });
    expect(byLabel["Olaparib and cediranib"].g.arm).toBeUndefined();
    expect(doc.review).toEqual(expect.arrayContaining([
      { issue: "arm-not-matched", keys: [byLabel["Olaparib and cediranib"].k], candidates: ["Olaparib plus cediranib"] },
      { issue: "possibly-same-group", keys: [byLabel["olaparib plus cediranib"].k, byLabel["Olaparib and cediranib"].k].sort() },
      { issue: "trial-arms-unmatched", candidates: ["some-trial"] },
    ]));
    expect(migratePaper([hr("A", "B")]).review).toEqual([{ issue: "arms-not-recorded", keys: ["a", "b"] }]);

    // A reader's decisions settle the questions they answer, and only those; one that cannot be checked throws.
    const results = [hr("olaparib plus cediranib", "Olaparib"), hr("Olaparib and cediranib", "Olaparib")];
    const review = {
      pmid: "1", reviewedBy: "test",
      groups: { "Olaparib and cediranib": { decision: "same-as" as const, sameAs: "olaparib plus cediranib", evidence: "olaparib and cediranib (the combination arm)" } },
    };
    const reviewed = migratePaper(results, { arms, trials: ["some-trial"], review });
    expect(PaperResultsV2Schema.safeParse(reviewed).success).toBe(true);
    expect(reviewed.groups[byLabel["Olaparib and cediranib"].k].sameAs).toBe(byLabel["olaparib plus cediranib"].k);
    expect(reviewed.review).toEqual([{ issue: "trial-arms-unmatched", candidates: ["some-trial"] }]);
    expect(() => migratePaper(results, { arms, review: { pmid: "1", reviewedBy: "test", groups: { "Olaparib and cediranib": { decision: "arm", record: "paper", arm: "Olaparib with cediranib", evidence: "x" } } } })).toThrow(/no arm/);
    expect(() => migratePaper(results, { arms, review: { pmid: "1", reviewedBy: "test", groups: { "Not a label": { decision: "not-an-arm" } } } })).toThrow(/no result uses/);
  });

  it("checks every review file a reader has written", async () => {
    const { checkReviews } = await import("./check-paper-result-reviews");
    expect(await checkReviews()).toEqual([]);
  });

  it("links a stratum to a biomarker only when its label begins with the biomarker's name", () => {
    const strata = (groups: string[]) => PaperResultSchema.parse({
      kind: "comparison-test", endpoint: "Overall survival", population: "Patients", groupBasis: "measured-characteristic", groups,
      hypothesisTest: { pValue: 0.04 }, source: { section: "abstract", text: "P = 0.04" },
    });
    const doc = migratePaper([strata(["PD-L1 positive", "PD-L1 negative", "No ctDNA detected"])], { biomarkerDefinitions: [{ name: "PD-L1" }, { name: "ctDNA" }] });
    expect(PaperResultsV2Schema.safeParse(doc).success).toBe(true);
    const g = Object.values(doc.groups);
    expect(g.filter(x => x.biomarker).map(x => [x.label, doc.biomarkers[x.biomarker!].name])).toEqual([["PD-L1 positive", "PD-L1"], ["PD-L1 negative", "PD-L1"]]);
    expect(doc.review).toEqual([{ issue: "characteristic-not-linked", keys: ["no-ctdna-detected"] }]);
  });

  it("rejects what version 1 rejected, in its new shape", () => {
    expect(QuantitySchema.safeParse({ scale: "months", value: 3, printed: "not-reached" }).success).toBe(false);
    expect(QuantitySchema.safeParse({ scale: "percent", value: 140 }).success).toBe(false);
    expect(QuantitySchema.safeParse({ scale: "proportion", value: 86 }).success).toBe(false);
    expect(QuantitySchema.safeParse({ scale: "ratio", value: 1.2, intervals: [{ type: "confidence", lower: 1.5, upper: 0.9 }] }).success).toBe(false);
    expect(QuantitySchema.safeParse({ scale: "ratio", relation: "less-than" }).success).toBe(false);
    const source = { type: "prose", text: "HR 0.7" } as const;
    const ratio = { id: "hazard-ratio-x", kind: "contrast", statistic: "hazard-ratio", group: "a", reference: "b", estimate: { scale: "ratio", value: 0.7 }, source };
    expect(PaperResultV2Schema.safeParse(ratio).success).toBe(false);
    const withTest = { ...ratio, test: { p: { scale: "probability", value: 0.04 } } };
    expect(PaperResultV2Schema.safeParse(withTest).success).toBe(true);
    const doc: PaperResultsV2 = { groups: { a: { label: "A" } }, endpoints: {}, cohorts: {}, biomarkers: {}, results: [PaperResultV2Schema.parse(withTest)] };
    expect(PaperResultsV2Schema.safeParse(doc).success).toBe(false);
    expect(PaperResultsV2Schema.safeParse({ ...doc, groups: { ...doc.groups, b: { label: "B" } } }).success).toBe(true);
    expect(PaperResultsV2Schema.safeParse({ ...doc, groups: { ...doc.groups, b: { label: "B" } }, results: [doc.results[0], doc.results[0]] }).success).toBe(false);
  });

  it("is a function of its input, so it can be run again on a changed file", () => {
    const pmid = "24954781";
    expect(migratePaper(v1[pmid])).toEqual(migratePaper(v1[pmid]));
    expect(migratePaper([...v1[pmid]].reverse()).results.map(r => r.id).sort()).toEqual(output[pmid].results.map(r => r.id).sort());
  });
});
