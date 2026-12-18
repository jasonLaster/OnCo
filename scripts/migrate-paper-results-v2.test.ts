import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { z } from "zod";
import { PaperResultSchema, resultNumbers, type PaperResult } from "../src/lib/paper-result";
import {
  PaperResultV2Schema, PaperResultsV2Schema, QuantitySchema, isContentId, printedNumbers, resultNumbersV2,
  type PaperResultsV2,
} from "../src/lib/paper-result-v2";
import {
  canonicalEndpoint, contentIds, migrateAll, migratePaper, misplaced, parseEndpoint, resultIds, uncovered,
} from "../src/lib/paper-result-v2-migrate";
import { paperContexts, readAllResults, readReviews } from "./migrate-paper-results-v2";

/**
 * The version 2 layer over the whole corpus as the site reads it (docs/proposals/paper-result-schema-v2-reconciled.md).
 * Version 1 is the stored form, so its own gate (src/lib/paper-result.test.ts) checks every number against its quote;
 * this file proves version 2 holds the same numbers and values, under the same groups, with the same names.
 */
const raw = await readAllResults();
const v1: Record<string, PaperResult[]> = Object.fromEntries(Object.entries(raw).map(([pmid, rs]) => [pmid, z.array(PaperResultSchema).parse(rs)]));
const contexts = await paperContexts();
const { output, report } = migrateAll(raw, contexts);
const all = Object.entries(output).flatMap(([pmid, doc]) => doc.results.map((r, i) => ({ pmid, doc, r, old: v1[pmid][i] })));

describe("paper result schema v2", () => {
  it("migrates every result the site reads, and every paper validates", () => {
    expect(report.invalidPapers).toEqual([]);
    expect(report.papers).toBe(Object.keys(raw).length);
    expect(report.results).toBe(Object.values(raw).flat().length);
    expect(all.length).toBe(report.results);
    for (const k of report.byKind) expect([k.kind, k.converted, k.valid]).toEqual([k.kind, k.results, k.results]);
  });

  it("carries every version 1 value into version 2", () => {
    const missing = all.flatMap(({ pmid, doc, r, old }) => uncovered(old, r, doc).map(v => `${pmid} ${r.id}: ${JSON.stringify(v)}`));
    expect(missing).toEqual([]);
  });

  it("keeps every number under the group it was reported for", () => {
    const moved = all.flatMap(({ pmid, doc, r, old }) => misplaced(old, r, doc).map(m => `${pmid} ${r.id}: ${m}`));
    expect(moved).toEqual([]);
    // The check notices two groups' values swapped.
    const pmid = "24954781";
    const i = output[pmid].results.findIndex(r => r.kind === "estimate" && (r.estimates?.length ?? 0) > 1
      && r.estimates!.every(e => e.group && e.value?.value !== undefined) && r.estimates![0].value!.value !== r.estimates![1].value!.value);
    const r = output[pmid].results[i];
    if (r.kind !== "estimate") throw new Error("expected an estimate");
    const [a, b] = r.estimates!;
    const swapped = { ...r, estimates: [{ ...a, value: b.value }, { ...b, value: a.value }, ...r.estimates!.slice(2)] };
    expect(misplaced(v1[pmid][i], swapped, output[pmid]).length).toBeGreaterThan(0);
  });

  it("keeps every number, and adds none", () => {
    const sorted = (ns: number[]) => [...ns].sort((a, b) => a - b);
    const changed = all.filter(({ r, old }) => sorted(resultNumbersV2(r)).join() !== sorted(resultNumbers(old)).join());
    expect(changed.map(({ pmid, r }) => `${pmid} ${r.id}`)).toEqual([]);
  });

  it("keeps every version 1 name, so every claim's result still resolves to the same paper", async () => {
    const renamed = all.filter(({ r, old }) => "id" in old && old.id !== undefined && r.id !== old.id);
    expect(renamed.map(({ pmid, r }) => `${pmid} ${r.id}`)).toEqual([]);
    // Every result id the argument graph cites, wherever it cites one.
    const { argumentData, citableResults } = await import("../src/data/reasoning");
    const cited = new Set<string>();
    const walk = (v: unknown) => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) {
        if ((k === "result" || k === "results") && typeof x === "string") cited.add(x);
        else if (k === "results" && Array.isArray(x) && x.every(y => typeof y === "string")) x.forEach(y => cited.add(y));
        else walk(x);
      }
    };
    walk(argumentData);
    const v1ById = citableResults();
    const v2ById = new Map(Object.entries(output).flatMap(([pmid, doc]) => doc.results.map(r => [r.id, pmid] as const)));
    const resolvesToday = [...cited].filter(id => v1ById.has(id));
    // 26,043 cited ids resolved at cac30993c (18 December 2026); a broken walk would find few or none.
    expect(resolvesToday.length).toBeGreaterThan(20_000);
    expect(resolvesToday.filter(id => v2ById.get(id) !== v1ById.get(id)!.pmid)).toEqual([]);
  }, 120_000); // Loads the argument graph: 20 s on Modal.

  it("gives every result an id that is unique in its paper and survives reordering, corrected numbers and annotations", () => {
    for (const doc of Object.values(output)) expect(new Set(doc.results.map(r => r.id)).size).toBe(doc.results.length);
    // No name takes the form of a content id, so the two cannot be confused.
    expect(all.filter(({ old }) => "id" in old && old.id !== undefined && isContentId(old.id)).map(({ r }) => r.id)).toEqual([]);
    expect(all.filter(({ old, r }) => !("id" in old && old.id) && !isContentId(r.id)).map(({ r }) => r.id)).toEqual([]);
    const moved: string[] = [];
    for (const [pmid, results] of Object.entries(v1)) {
      const ids = contentIds(results);
      const reversed = contentIds([...results].reverse()).reverse();
      const json = results.map(r => JSON.stringify(r));
      const copies = new Map<string, number>();
      for (const j of json) copies.set(j, (copies.get(j) ?? 0) + 1);
      // Exact duplicates are interchangeable; every other result keeps its own id.
      results.forEach((_, i) => {
        if (copies.get(json[i]) === 1 && reversed[i] !== ids[i]) moved.push(`${pmid} ${ids[i]} became ${reversed[i]}`);
      });
    }
    expect(moved).toEqual([]);
    const results = v1["24954781"];
    const hr = results.findIndex(r => r.kind === "relative-effect" && !r.id);
    expect(hr).toBeGreaterThanOrEqual(0);
    const at = (rs: PaperResult[]) => resultIds(rs)[hr];
    const edit = (patch: object) => results.map((r, i) => i === hr ? { ...r, ...patch } as PaperResult : r);
    expect(at(edit({ estimate: 1.2 }))).toBe(at(results));
    expect(at(edit({ timeOrigin: "randomization", cohort: "some-cohort", endpointType: "clinical" }))).toBe(at(results));
    expect(at(edit({ endpoint: "Progression-free survival" }))).not.toBe(at(results));
    // A name, once given, is the id whatever else changes.
    expect(at(edit({ id: "gv1001-os-hr" }))).toBe("gv1001-os-hr");
    expect(resultIds(edit({ id: "gv1001-os-hr", endpoint: "Progression-free survival" }))[hr]).toBe("gv1001-os-hr");
    expect(() => resultIds(edit({ id: "hazard-ratio-0123abcd" }))).toThrow(/looks like a content id/);
  }, 120_000); // Hashes every result in the corpus twice.

  it("names groups, endpoints and populations once per paper", () => {
    const doc = output["24954781"];
    const hr = doc.results.find(r => r.kind === "contrast" && r.statistic === "hazard-ratio" && r.estimate.value === 1.19)!;
    if (hr.kind !== "contrast") throw new Error("expected a contrast");
    expect(doc.groups[hr.group!].label).toBe("Chemotherapy plus sequential GV1001");
    expect(doc.groups[hr.reference!]).toMatchObject({ label: "Gemcitabine and capecitabine alone", basis: "assigned-treatment" });
    expect(doc.endpoints[hr.endpoint!]).toMatchObject({ label: "Overall survival", canonical: "os" });
    expect(doc.populations[hr.population!].label).toMatch(/pancreatic/);
    expect(hr.estimate).toEqual({ scale: "ratio", value: 1.19, intervals: [{ type: "confidence", level: 98.25, lower: 0.97, upper: 1.48 }] });
    const labels = Object.values(doc.groups).map(g => g.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("carries the fields version 1 gained after version 2 was proposed", () => {
    const v2Of = (pred: (r: PaperResult) => boolean) => all.find(({ old }) => pred(old));
    const named = v2Of(r => "cohort" in r && r.cohort !== undefined && "timeOrigin" in r && r.timeOrigin !== undefined)!;
    expect(named.r.cohort).toBe((named.old as { cohort: string }).cohort);
    expect(named.r.timing?.origin).toBe((named.old as { timeOrigin: string }).timeOrigin);
    const superseding = v2Of(r => "supersedes" in r && r.supersedes !== undefined)!;
    expect(superseding.r.supersedes).toBe((superseding.old as { supersedes: string }).supersedes);
    const timed = v2Of(r => r.kind === "relative-effect" && r.effectTime !== undefined)!;
    if (timed.r.kind !== "contrast") throw new Error("expected a contrast");
    expect(timed.r.effectTime).toBeDefined();
    const counted = v2Of(r => r.kind === "observed-proportion" && r.groups.some(g => g.percent !== undefined))!;
    if (counted.r.kind !== "estimate" || counted.old.kind !== "observed-proportion") throw new Error("expected an estimate");
    expect(counted.r.estimates!.map(e => e.value?.value)).toEqual(counted.old.groups.map(g => g.percent));
    const formed = v2Of(r => "subgroup" in r && r.subgroup?.formedAt !== undefined)!;
    expect(formed.r.subgroup?.formedAt).toBe((formed.old as { subgroup: { formedAt: string } }).subgroup.formedAt);
  });

  it("keeps printed words as printed, not as numbers", () => {
    const median = output["39282897"].results.find(r => r.kind === "estimate" && r.statistic === "median-time"
      && r.estimates?.some(e => e.value?.printed === "not-reached"));
    if (median?.kind !== "estimate") throw new Error("expected an estimate");
    expect(median.estimates!.map(e => e.value)).toEqual([
      { scale: "months", printed: "not-reached" }, { scale: "months", value: 49.4 }, { scale: "months", value: 21.9 },
    ]);
  });

  it("reads an interval's printed scale from version 1", () => {
    const r = PaperResultSchema.parse({
      kind: "reported-percentage", endpoint: "Pathological complete response", population: "Patients", groupBasis: "single-group",
      assessment: "At surgery", groups: [{ group: "All patients", percent: 45.9, confidenceInterval: { levelPercent: 95, lower: 0.38, upper: 0.54, scale: "proportion" } }],
      source: { section: "abstract", text: "The pCR rate was 45.9% (95% CI 0.38 to 0.54)." },
    });
    const doc = migratePaper([r]);
    const v2 = doc.results[0];
    if (v2.kind !== "estimate") throw new Error("expected an estimate");
    expect(v2.estimates![0].value).toEqual({ scale: "percent", value: 45.9, intervals: [{ type: "confidence", level: 95, lower: 0.38, upper: 0.54, scale: "proportion" }] });
    expect(uncovered(r, v2, doc)).toEqual([]);
  });

  it("reads whole printed numbers, not substrings", () => {
    expect(printedNumbers("7 (5-238)").has(38)).toBe(false);
    expect(printedNumbers("p-value = 0.0150").has(0.015)).toBe(true);
    expect(printedNumbers("HR 0·56 (95% CI 0·41–0·77)").has(0.56)).toBe(true);
    expect(printedNumbers("0.56").has(0.5)).toBe(false);
    expect(printedNumbers("1,047 patients").has(1047)).toBe(true);
    expect(printedNumbers("six of 13").has(6)).toBe(true);
  });

  it("assigns a canonical endpoint only when the label begins with its name", () => {
    expect(canonicalEndpoint("Pathological complete response (ypT0/is ypN0)")).toBe("pcr");
    expect(canonicalEndpoint("5-year overall survival")).toBe("os");
    expect(canonicalEndpoint("Invasive disease-free survival")).toBe("idfs");
    expect(canonicalEndpoint("Radiological progression-free survival at 24 months")).toBe("rpfs");
    expect(canonicalEndpoint("Progression-free survival on next line of therapy")).toBe("pfs2");
    expect(canonicalEndpoint("Death from any cause")).toBe("all-cause-mortality");
    expect(canonicalEndpoint("Discontinuation because of adverse events")).toBe("ae-discontinuation");
    expect(canonicalEndpoint("Local progression-free survival")).toBeUndefined();
    expect(canonicalEndpoint("Progression or death")).toBeUndefined();
    expect(canonicalEndpoint("Grade 3 or 4 neutropenia")).toBeUndefined();
    expect(parseEndpoint("Progression-free survival and overall survival")).toEqual({ mixed: true });
    expect(parseEndpoint("Grade 3 or 4 treatment-related adverse event")).toEqual({ canonical: "adverse-events", modifiers: ["treatment-related"], grade: { minimum: 3, maximum: 4 } });
    expect(parseEndpoint("Overall survival by trogocytosis level")).toEqual({ canonical: "os", scope: "by trogocytosis level" });
  });

  it.each([
    ["fact-p-total", "FACT-P total score change from baseline", "FACT-P physical well-being score"],
    ["qlq-c30-global-health", "QLQ-C30 global health status/quality of life", "Global health status and quality of life"],
    ["qlq-c30-physical-functioning", "EORTC QLQ-C30 physical functioning score", "QLQ-BR23 physical functioning score"],
    ["qlq-c30-emotional-functioning", "EORTC QLQ-C30 emotional functioning score", "QLQ-BR23 emotional functioning score"],
    ["qlq-c30-role-functioning", "EORTC QLQ-C30 role functioning score", "QLQ-BR23 role functioning score"],
    ["qlq-c30-social-functioning", "EORTC QLQ-C30 social functioning score", "QLQ-BR23 social functioning score"],
    ["qlq-c30-pain", "QLQ-C30 pain over 2 years", "Time to deterioration in QLQ-C30 pain"],
    ["qlq-c30-fatigue", "QLQ-C30 fatigue over 2 years", "Time to deterioration in QLQ-C30 fatigue"],
    ["epic-26-bowel", "EPIC-26 bowel change from baseline", "EPIC-26 bowel bleeding"],
    ["epic-26-sexual", "EPIC-26 sexual function score", "EPIC-26 sexual activity"],
    ["epic-26-hormonal", "EPIC-26 hormonal symptoms score", "EPIC-26 hormonal therapy"],
    ["epic-26-urinary-incontinence", "EPIC-26 urinary incontinence median", "EPIC-26 urinary function"],
    ["epic-26-urinary-irritation-obstruction", "EPIC-26 urinary irritation or obstruction mean", "EPIC-26 urinary symptoms"],
    ["ctdna-detection", "ctDNA detected after surgery", "ctDNA detection of distant extracranial metastatic relapse"],
    ["ctdna-clearance", "ctDNA clearance during adjuvant chemotherapy", "ctDNA negativity"],
    ["mrd-negativity", "Undetectable minimal residual disease in bone marrow", "Reduction in measurable residual disease"],
    ["tmb", "Tumour mutation burden by tissue site", "Tumour mutation burden and response to atezolizumab"],
    ["msi-high", "High microsatellite instability by tissue site", "High microsatellite instability or mismatch repair deficiency"],
    ["treatment-duration", "Duration of study treatment", "Duration of treatment interruption"],
    ["treatment-completion", "Completion of study treatment", "Completion of treatment or observation"],
    ["treatment-discontinuation", "Treatment discontinuation for any reason", "Treatment discontinuation for progression"],
    ["dose-reduction", "Dose reduction", "Dose reduction for diarrhoea"],
    ["relative-dose-intensity", "Relative dose intensity of panitumumab", "Dose intensity of panitumumab"],
    ["subsequent-anticancer-therapy", "Receipt of subsequent anticancer therapy", "Eligibility for subsequent anticancer therapy"],
    ["subsequent-systemic-therapy", "Subsequent systemic treatment", "Time to subsequent systemic therapy"],
    ["chemotherapy-receipt", "Receipt of chemotherapy", "Recommendation for receipt of chemotherapy"],
    ["radiotherapy-receipt", "Receipt of radiation therapy", "Referral for receipt of radiotherapy"],
  ])("recognises %s only by its leading name", (id, label, nearMiss) => {
    expect(canonicalEndpoint(label)).toBe(id);
    expect(canonicalEndpoint(nearMiss)).toBeUndefined();
    expect(canonicalEndpoint(`Time to change in ${label}`)).toBeUndefined();
  });

  it("preserves a review of none when the list gains a measure, without inferring a paper link", () => {
    const endpoint = "ctDNA detected after surgery";
    const result = PaperResultSchema.parse({
      kind: "reported-percentage", endpoint, population: "Patients", groupBasis: "single-group",
      assessment: "After surgery", groups: [{ group: "All patients", percent: 25 }],
      source: { section: "abstract", text: "ctDNA was detected in 25%." },
    });
    const endpoints = [{ name: "Circulating tumour DNA detection" }];
    const review = { pmid: "1", reviewedBy: "test", endpoints: { [endpoint]: { decision: "none" as const } } };
    expect(Object.values(migratePaper([result], { endpoints, review }).endpoints)).toEqual([{ label: endpoint, idFrom: "review" }]);
    expect(Object.values(migratePaper([result], { endpoints }).endpoints)).toEqual([{
      label: endpoint, canonical: "ctdna-detection", scope: "after surgery", idFrom: "label", paperEndpoint: endpoints[0].name,
    }]);
  });

  it("links a group to an arm only by its exact name, and applies only decisions it can check", () => {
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
    const results = [hr("olaparib plus cediranib", "Olaparib"), hr("Olaparib and cediranib", "Olaparib")];
    const doc = migratePaper(results, { arms, trials: ["some-trial"] });
    expect(PaperResultsV2Schema.safeParse(doc).success).toBe(true);
    const byLabel = Object.fromEntries(Object.entries(doc.groups).map(([k, g]) => [g.label, { k, g }]));
    expect(byLabel["olaparib plus cediranib"].g).toMatchObject({ arm: { record: "paper", name: "Olaparib plus cediranib", by: "name" }, drugIds: ["olaparib", "cediranib"] });
    expect(byLabel["Olaparib and cediranib"].g.arm).toBeUndefined();
    expect(doc.review).toEqual(expect.arrayContaining([
      { issue: "arm-not-matched", keys: [byLabel["Olaparib and cediranib"].k], candidates: ["Olaparib plus cediranib"] },
      { issue: "trial-arms-unmatched", candidates: ["some-trial"] },
    ]));
    const review = {
      pmid: "1", reviewedBy: "test",
      groups: { "Olaparib and cediranib": { decision: "same-as" as const, sameAs: "olaparib plus cediranib", evidence: "olaparib and cediranib (the combination arm)" } },
    };
    const reviewed = migratePaper(results, { arms, trials: ["some-trial"], review });
    expect(reviewed.groups[byLabel["Olaparib and cediranib"].k].sameAs).toBe(byLabel["olaparib plus cediranib"].k);
    expect(reviewed.review).toEqual([{ issue: "trial-arms-unmatched", candidates: ["some-trial"] }]);
    expect(() => migratePaper(results, { arms, review: { pmid: "1", reviewedBy: "test", groups: { "Olaparib and cediranib": { decision: "arm", record: "paper", arm: "Olaparib with cediranib", evidence: "x" } } } })).toThrow(/no arm/);
    expect(() => migratePaper(results, { arms, review: { pmid: "1", reviewedBy: "test", groups: { "Not a label": { decision: "not-an-arm" } } } })).toThrow(/no result uses/);
  });

  it("checks every review file a reader has written", async () => {
    const { checkReviews } = await import("./check-paper-result-reviews");
    expect(await checkReviews()).toEqual([]);
  });

  it("says what a review file leaves undecided, and names each backfill slice's papers", async () => {
    const { SLICES, expandSlices, openQuestions, unanswered } = await import("./check-paper-result-reviews");
    const { slices } = JSON.parse(fs.readFileSync(SLICES, "utf8")) as { slices: { id: string; pmids: string[] }[] };
    // Any decision answers a label; every label it lists is an open question or an endpoint without an id.
    for (const pmid of ["19269519", ...slices.find(s => s.id === "D1")!.pmids]) {
      const review = readReviews()[pmid];
      const decided = new Set([...Object.keys(review?.groups ?? {}), ...Object.keys(review?.endpoints ?? {})]);
      const open = await openQuestions(pmid);
      const asked = new Set([...open.questions.flatMap(q => q.labels ?? []), ...open.endpointsWithoutId.map(e => e.label)]);
      for (const line of await unanswered(pmid)) {
        const label = line.slice(line.indexOf(": ") + 2);
        expect(decided.has(label), `${pmid} ${line}`).toBe(false);
        expect(asked.has(label), `${pmid} ${line}`).toBe(true);
      }
    }
    // Every slice names papers the corpus holds, and no paper is in two slices.
    const pmids = slices.flatMap(s => s.pmids);
    expect(pmids.filter(p => !raw[p])).toEqual([]);
    expect(new Set(pmids).size).toBe(pmids.length);
    expect(expandSlices(["--unanswered", "--slice", "D1"])).toEqual(["--unanswered", ...slices.find(s => s.id === "D1")!.pmids]);
    expect(() => expandSlices(["--slice", "R0"])).toThrow(/No backfill slice R0/);
  }, 120_000);

  it("rejects what version 1 rejected, in its new shape", () => {
    expect(QuantitySchema.safeParse({ scale: "months", value: 3, printed: "not-reached" }).success).toBe(false);
    expect(QuantitySchema.safeParse({ scale: "percent", value: 140 }).success).toBe(false);
    expect(QuantitySchema.safeParse({ scale: "proportion", value: 86 }).success).toBe(false);
    expect(QuantitySchema.safeParse({ scale: "ratio", value: 1.2, intervals: [{ type: "confidence", lower: 1.5, upper: 0.9 }] }).success).toBe(false);
    const source = { type: "prose", text: "HR 0.7" } as const;
    const ratio = { id: "hazard-ratio-0123abcd", kind: "contrast", statistic: "hazard-ratio", group: "a", reference: "b", estimate: { scale: "ratio", value: 0.7 }, source };
    expect(PaperResultV2Schema.safeParse(ratio).success).toBe(false);
    const withTest = { ...ratio, test: { p: { scale: "probability", value: 0.04 } } };
    expect(PaperResultV2Schema.safeParse(withTest).success).toBe(true);
    const doc: PaperResultsV2 = { groups: { a: { label: "A" } }, endpoints: {}, populations: {}, biomarkers: {}, results: [PaperResultV2Schema.parse(withTest)] };
    expect(PaperResultsV2Schema.safeParse(doc).success).toBe(false);
    expect(PaperResultsV2Schema.safeParse({ ...doc, groups: { ...doc.groups, b: { label: "B" } } }).success).toBe(true);
  });

  it("is a function of its input", () => {
    const pmid = "24954781";
    expect(migratePaper(v1[pmid])).toEqual(migratePaper(v1[pmid]));
    expect(migratePaper([...v1[pmid]].reverse()).results.map(r => r.id).sort()).toEqual(migratePaper(v1[pmid]).results.map(r => r.id).sort());
  });
});
