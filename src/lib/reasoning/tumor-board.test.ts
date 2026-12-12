import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { optionSituations } from "./decision";
import type { Situation } from "./situation";
import { bridgeHer2Low, compareOptionsForBoard, situationConflicts, type BoardComparison } from "./tumor-board";

const g = argumentGraph();
const net = decisionModels.find(m => m.situation.cancer === "neuroendocrine")!;
const P = (s: Record<string, unknown>) => s as Situation;
const rules = (s: Record<string, unknown>) => situationConflicts(P(s), g.cancerParents).map(c => c.rule);

describe("neuroendocrine grade and Ki-67 (WHO 2019)", () => {
  it("rejects a grade the Ki-67 index contradicts", () => {
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-1"], netKi67: ["above-20-through-55"] })).toContain("net-grade-1-has-ki67-below-3");
    expect(rules({ cancer: "pancreatic-net", netGrade: ["grade-1"], netKi67: ["10-through-20"] })).toContain("net-grade-1-has-ki67-below-3");
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-2"], netKi67: ["above-55"] })).toContain("net-grade-2-has-ki67-at-most-20");
    const b = compareOptionsForBoard(g, net, P({ cancer: "neuroendocrine", netGrade: ["grade-1"], netKi67: ["above-20-through-55"] }));
    expect(b.rejected).toBe(true);
    expect(b.strata).toEqual([]);
    expect(b.requiredScreens).toEqual([]);
  });

  it("accepts every grade the index allows, a grade 3 graded by mitoses, and an open choice", () => {
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-1"], netKi67: ["below-10"] })).toEqual([]);
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-2"], netKi67: ["10-through-20"] })).toEqual([]);
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-3"], netKi67: ["10-through-20"] })).toEqual([]);
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-1", "grade-2"], netKi67: ["10-through-20"] })).toEqual([]);
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-2"], netKi67: ["10-through-20", "above-20-through-55"] })).toEqual([]);
  });

  it("rejects a well-differentiated grade for a neuroendocrine carcinoma, and a lower grade for a grade 3 tumour", () => {
    for (const grade of ["grade-1", "grade-2", "grade-3", "lung-carcinoid"]) {
      const [c] = situationConflicts(P({ cancer: "extrapulmonary-nec", netGrade: [grade] }), g.cancerParents);
      expect(c?.rule, grade).toBe("nec-is-poorly-differentiated");
      expect(c?.dimensions, grade).toEqual(["netGrade"]);
    }
    expect(rules({ cancer: "extrapulmonary-nec", netGrade: ["poorly-differentiated"] })).toEqual([]);
    expect(rules({ cancer: "extrapulmonary-nec" })).toEqual([]);
    expect(rules({ cancer: "grade-3-net", netGrade: ["grade-2"] })).toContain("grade-3-net-is-grade-3");
    expect(rules({ cancer: "grade-3-net", netGrade: ["grade-3"] })).toEqual([]);
    // The cancer-scoped rules never reach a cancer outside their scope.
    expect(rules({ cancer: "neuroendocrine", netGrade: ["grade-1"] })).toEqual([]);
  });
});

/** A board for one option, its patient its first branch with `extra` laid over it. */
function board(id: string, extra: Record<string, unknown> = {}, atoms?: Record<string, number>): { b: BoardComparison; row: BoardComparison["options"][number] } {
  const m = decisionModels.find(x => x.options.some(o => o.id === id))!;
  const o = m.options.find(x => x.id === id)!;
  const b = compareOptionsForBoard(g, m, P({ ...optionSituations(o)[0], ...extra }), { ...(o.requiresPrior.length ? { priorDrugs: o.requiresPrior } : {}), ...(atoms ? { atoms } : {}) });
  return { b, row: b.options.find(x => x.id === id)! };
}
const decided = ({ b }: { b: BoardComparison }) => ({ verdicts: b.options.map(o => [o.id, o.verdict, o.eligibility]), strata: b.strata, pending: b.pending });

describe("HER2-low on either dimension", () => {
  it("rejects a patient whose two HER2-low statements contradict", () => {
    expect(rules({ cancer: "breast-cancer", her2LowStatus: ["her2-low"], her2Expression: ["zero"] })).toContain("her2-low-is-her2-expression-low");
    expect(rules({ cancer: "breast-cancer", her2LowStatus: ["her2-ultralow"], her2Expression: ["low"] })).toContain("her2-zero-or-ultralow-is-her2-expression-zero");
    expect(rules({ cancer: "breast-cancer", her2LowStatus: ["her2-low", "her2-zero"], her2Expression: ["zero"] })).toEqual([]);
  });

  it("reads a statement on one dimension on the other, filling only what is unstated", () => {
    expect(bridgeHer2Low(P({ cancer: "breast-cancer", her2LowStatus: ["her2-ultralow"] }), g.cancerParents).patient.her2Expression).toEqual(["zero"]);
    expect(bridgeHer2Low(P({ cancer: "breast-cancer", her2Expression: ["zero"] }), g.cancerParents).patient.her2LowStatus).toEqual(["her2-ultralow", "her2-zero"]);
    expect(bridgeHer2Low(P({ cancer: "breast-cancer", her2Expression: ["low"], her2LowStatus: ["her2-low"] }), g.cancerParents).bridged).toEqual([]);
    expect(bridgeHer2Low(P({ cancer: "nsclc", her2LowStatus: ["her2-low"] }), g.cancerParents).bridged).toEqual([]);
  });

  it("lets the TNBC trastuzumab deruxtecan option recognise HER2-low stated as her2LowStatus", () => {
    const low = board("mtnbc-later-tdxd", { her2Expression: undefined, her2LowStatus: ["her2-low"] });
    expect(low.b.strata.flat()).toContain("mtnbc-later-tdxd");
    expect(low.b.unreadFacts.map(f => f.dimension)).not.toContain("her2LowStatus");
    expect(board("mtnbc-later-tdxd", { her2Expression: undefined, her2LowStatus: ["her2-zero"] }).row.verdict).toBe("ineligible");
  });
});

describe("the enrolment and caveat side channel", () => {
  it("says when a performance status is outside every recorded protocol, without moving any verdict or ranking", () => {
    const fit = board("opt-mel-first-nivo-ipi", { performanceStatus: ["0-1"] }), ps2 = board("opt-mel-first-nivo-ipi", { performanceStatus: ["2"] });
    expect(ps2.row.enrolment?.fit).toBe("outside");
    expect(ps2.b.outsideEnrolment).toContain("opt-mel-first-nivo-ipi");
    expect(ps2.row.caveats.map(c => c.kind)).toContain("enrolment-outside");
    expect(fit.row.caveats).toEqual([]);
    expect(fit.b.outsideEnrolment).toEqual([]);
    const stripped = board("opt-mel-first-nivo-ipi");
    expect(decided(ps2).strata).toEqual(decided(stripped).strata);
  });

  it("names a performance status or active brain disease no recorded limit covers", () => {
    const ps2 = board("ovarian-olaparib", { performanceStatus: ["2"] });
    expect(ps2.row.caveats.find(c => c.kind === "enrolment-unrecorded")?.detail).toMatch(/ECOG/);
    const active = board("opt-colon-capox-3m", { cnsMetastasisStatus: ["active-untreated"] });
    expect(active.row.caveats.find(c => c.kind === "enrolment-unrecorded")?.dimension).toBe("cnsMetastasisStatus");
    expect(board("opt-colon-capox-3m", { cnsMetastasisStatus: ["none"] }).row.caveats).toEqual([]);
    // Wave 16C added live-verified envelopes for ASCENT and CheckMate 214, so both now report enrolment-outside directly.
    expect(board("mtnbc-later-sg", { performanceStatus: ["2"] }).row.caveats.map(c => c.kind)).toContain("enrolment-outside");
    expect(board("opt-rcc-1l-nivolumab-ipilimumab", { cnsMetastasisStatus: ["active-untreated"] }).row.caveats.map(c => c.kind)).toContain("enrolment-outside");
  });

  it("carries the CNS limit of ASCENT's supporting analysis to a patient with brain metastases", () => {
    const sg = board("mtnbc-later-sg", { cnsMetastasisStatus: ["active-untreated"] });
    const c = sg.row.caveats.find(x => x.kind === "cns-evidence-restricted")!;
    expect(c.claims).toContain("mtnbc-ascent-pfs");
    expect(c.detail).toMatch(/excluded people with brain metastases/);
    expect(decided(sg)).toEqual(decided(board("mtnbc-later-sg", { cnsMetastasisStatus: ["none"] })));
  });

  it("keeps leptomeningeal disease apart from parenchymal brain metastases", () => {
    const lm = board("opt-mnsclc-osimertinib", { cnsMetastasisStatus: ["leptomeningeal"] });
    const active = board("opt-mnsclc-osimertinib", { cnsMetastasisStatus: ["active-untreated"] });
    expect(lm.row.caveats.map(c => c.kind)).toContain("leptomeningeal");
    expect(active.row.caveats.map(c => c.kind)).not.toContain("leptomeningeal");
    expect(JSON.stringify(active.row.caveats)).not.toMatch(/leptomeningeal/);
  });

  it("flags receptor conversion between the primary and the metastatic biopsy, and only then", () => {
    const converted = board("mhrpos-first-ribociclib", { primaryReceptorStatus: ["hr-positive-her2-negative"], metastaticReceptorStatus: ["triple-negative"], receptorStatus: undefined });
    expect(converted.row.caveats.find(c => c.kind === "receptor-conversion")?.detail).toMatch(/discordant/);
    const same = board("mhrpos-first-ribociclib", { primaryReceptorStatus: ["hr-positive-her2-negative"], metastaticReceptorStatus: ["hr-positive-her2-negative"] });
    expect(same.row.caveats.filter(c => c.kind === "receptor-conversion")).toEqual([]);
  });
});
