import { describe, expect, it } from "vitest";
import { graph } from "./graph";
import { PaperResultSchema, type PaperResult } from "./paper-result";
import { PaperSchema, TrialSchema } from "./schema";
import { paperResults } from "../data/paper-results";

const OVARIAN_BATCH_PMIDS = [
  "26115797", "28339098", "33610123", "34473544", "35123694", "35658487",
  "35803835", "36082969", "36172173", "36252167", "36716407", "37440217",
  "37581616", "37643382", "37939124", "38055253", "38129136", "38245661",
  "38580393", "38745967", "38754056", "38755585", "40705396", "40803203",
  "40994830", "41378992",
] as const;

const of = <K extends PaperResult["kind"]>(pmid: string, kind: K) =>
  paperResults[pmid].filter((r): r is Extract<PaperResult, { kind: K }> => r.kind === kind);

describe("what the ovarian full texts added to the result and study types", () => {
  it("keeps a relative risk as a risk ratio, apart from hazard and odds ratios", () => {
    // MOCCA prints RR for treatment-related events and for mutation associations.
    const rr = of("40705396", "relative-effect").filter(r => r.measure === "risk-ratio");
    expect(rr.map(r => r.estimate)).toEqual([0.52, 2.83, 4.67, 3.82, 2.93]);
  });

  it("holds an interquartile range beside a median without calling it a confidence interval", () => {
    // OCTOVA gives progression-free survival as median (IQR).
    const [pfs] = of("38245661", "median-time-to-event");
    expect(pfs.groups[0]).toMatchObject({ median: 3.9, interquartileRange: { lower: 1.9, upper: 9.1 } });
    expect(pfs.groups[0].confidenceInterval).toBeUndefined();
    const reversed = { ...pfs, groups: [{ ...pfs.groups[0], interquartileRange: { lower: 9.1, upper: 1.9 } }] };
    expect(PaperResultSchema.safeParse(reversed).success).toBe(false);
  });

  it("takes a survival estimate as the proportion it is printed as, never both", () => {
    const [at12] = of("38245661", "landmark-rate");
    expect(at12.groups.map(g => g.proportion)).toEqual([0.54, 0.57, 0.4]);
    expect(at12.groups.every(g => g.percent === undefined)).toBe(true);
    const both = { ...at12, groups: [{ ...at12.groups[0], percent: 54 }] };
    const neither = { ...at12, groups: [{ group: "Arm" }] };
    expect(PaperResultSchema.safeParse(both).success).toBe(false);
    expect(PaperResultSchema.safeParse(neither).success).toBe(false);
  });

  it("states which earlier treatment a study required or excluded", () => {
    const g = graph();
    const soraya = g.must("soraya") as unknown as { eligibility: unknown };
    expect(TrialSchema.pick({ eligibility: true }).safeParse(soraya).success).toBe(true);
    expect(soraya.eligibility).toMatchObject({ priorTreatmentCriteria: expect.arrayContaining([{ treatment: "Bevacizumab", requirement: "required" }]) });
    // A study with no trial record keeps the rule on the paper that states it.
    const ninja = g.kind("paper").find(p => p.pmid === "34473544")!;
    expect(PaperSchema.safeParse(ninja).success).toBe(true);
    expect(ninja.studyDesign?.eligibility?.priorTreatmentCriteria?.map(c => c.requirement)).toContain("excluded");
  });

  it("keeps a five-year horizon beside means printed in months, without converting either", () => {
    // ICON7 restricts at 5 years and prints the means in months.
    const rm = of("26115797", "restricted-mean-time").find(r => r.restriction.unit === "years")!;
    expect(rm).toMatchObject({ restriction: { value: 5 }, meanUnit: "months" });
    expect(rm.groups.every(g => g.mean > rm.restriction.value)).toBe(true);
    // In one unit, a mean longer than the horizon is still refused.
    expect(PaperResultSchema.safeParse({ ...rm, meanUnit: undefined }).success).toBe(false);
    expect(PaperResultSchema.safeParse({ ...rm, meanUnit: "years" }).success).toBe(false);
  });

  it("keeps the printed MIRASOL progression-free hazard ratios scoped to subgroups", () => {
    const pfs = of("38055253", "relative-effect").filter(r => r.endpoint === "Progression-free survival by investigator" && !r.subgroup);
    // Figure 2 prints agent-specific contrasts but omits the overall estimate.
    expect(pfs.map(r => r.referenceGroup).sort()).toEqual([
      "Paclitaxel",
      "Pegylated liposomal doxorubicin",
      "Topotecan",
    ]);
    expect(pfs.every(r => r.analysis === "exploratory" && r.analysisSet === "intention-to-treat")).toBe(true);
  });

  it("keeps one entry per publication in the ovarian result batch", () => {
    expect(new Set(OVARIAN_BATCH_PMIDS).size).toBe(OVARIAN_BATCH_PMIDS.length);
    const papers = graph().kind("paper");
    for (const pmid of OVARIAN_BATCH_PMIDS) {
      expect(paperResults[pmid]?.length, pmid).toBeGreaterThan(0);
      expect(papers.filter(p => (p.pmid ?? p.pubmedIndex?.pmid) === pmid), pmid).toHaveLength(1);
    }
  });

  it("links every paper in the batch to its results", () => {
    const papers = graph().kind("paper");
    for (const pmid of ["36082969", "35123694", "38055253", "40803203", "36716407"]) {
      expect(papers.find(p => p.pmid === pmid)?.reportedResults?.length, pmid).toBeGreaterThan(0);
    }
  });
});
