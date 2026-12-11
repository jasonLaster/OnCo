import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { PaperResultSchema, resultNumbers, type PaperResult } from "../src/lib/paper-result";
import {
  PaperResultV2Schema, PaperResultsV2Schema, QuantitySchema, printedNumbers, resultNumbersV2, unsourcedNumbersV2,
  type PaperResultsV2,
} from "../src/lib/paper-result-v2";
import { canonicalEndpoint, migrateAll, migratePaper, resultIds, uncovered } from "./migrate-paper-results-v2";

const raw: Record<string, unknown[]> = JSON.parse(fs.readFileSync("src/data/paper-results.json", "utf8"));
const v1: Record<string, PaperResult[]> = Object.fromEntries(Object.entries(raw).map(([pmid, rs]) => [pmid, z.array(PaperResultSchema).parse(rs)]));
const { output, report } = migrateAll(raw);
const all = Object.entries(output).flatMap(([pmid, doc]) => doc.results.map((r, i) => ({ pmid, doc, r, old: v1[pmid][i] })));

/**
 * Numbers in version 1 that its source text holds only inside a longer number, or not at all: the old check matched
 * substrings, so "38" passed inside "5-238". These are data findings for the results file, listed in
 * docs/proposals/paper-result-schema-v2.md; the migration carries them unchanged. The list may only shrink.
 */
const KNOWN_UNSOURCED = new Set([
  "26931369 38", // group size, not in the quoted table row
  "29228315 22", "29228315 36", "29228315 38", "29228315 54", // interval printed as a proportion, stored as a percent
  "29228315 3", "29228315 4", // adverse event grade not in the quote
  "29298117 86", "29298117 90", // printed as 0.86 and 0.90, stored as percents
  "32278621 1", "32278621 5", // "any grade" stored as grades 1 to 5
  "33242536 3", // ">grade 2" stored as grade 3
  "34910554 45", "34910554 70", "34910554 52", "34910554 75", // interval printed as a proportion, stored as a percent
  "36405725 8", // group size, not in the quote
  "37578666 3", // adverse event grade not in the quote
  "38538867 0", // dose levels with no toxicity, printed as blank cells
  "39389969 0", // "no drug-related side effects" stored as a count of 0
  "41463184 0.001", // "<0.0011": the 1 is a footnote mark, so 0.001 is printed only inside 0.0011
  "41662447 5", // landmark time not in the quote
  "41708868 1", "41708868 3", // adverse event grades not in the quote
]);

describe("paper result schema v2", () => {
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
    expect(doc.groups[hr.reference!]).toEqual({ label: "Gemcitabine and capecitabine alone", basis: "assigned-treatment" });
    expect(doc.endpoints[hr.endpoint!]).toEqual({ label: "Overall survival", canonical: "os" });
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
    expect(canonicalEndpoint("Non-pCR (no pathological complete response) after neoadjuvant chemoimmunotherapy")).toBeUndefined();
    expect(canonicalEndpoint("Progression-free survival and overall survival")).toBeUndefined();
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
