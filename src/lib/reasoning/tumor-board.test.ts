import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { acquiredResistanceFindings } from "./acquired-resistance";
import { optionSituations } from "./decision";
import { optionDrugs, safetyRegimens } from "./patient-safety";
import { validatePlan } from "./reasoner";
import { reproductiveSafetyFindings } from "./reproductive-safety";
import type { Situation } from "./situation";
import { bridgeHer2Low, compareOptionsForBoard, situationConflicts, type BoardComparison } from "./tumor-board";

const g = argumentGraph();
const net = decisionModels.find(m => m.situation.cancer === "neuroendocrine")!;
const P = (s: Record<string, unknown>) => s as Situation;
const rules = (s: Record<string, unknown>) => situationConflicts(P(s), g.cancerParents).map(c => c.rule);

it("retains an explicit checkpoint hold without the grade atoms even when the trial excludes prior therapy", () => {
  const id = "chl-pembro";
  const model = decisionModels.find(m => m.options.some(o => o.id === id))!;
  const patient: Situation = { ...optionSituations(model.options.find(o => o.id === id)!)[0], chlPriorCheckpoint: ["exposed"] };
  const context = { safetyHolds: [{ kind: "checkpoint-rechallenge", severity: "hold" as const }] };
  const b = compareOptionsForBoard(g, model, patient, context);
  const row = b.options.find(o => o.id === id)!;
  expect(row.verdict).toBe("ineligible");
  expect(row.safety).toContainEqual(expect.objectContaining({ gate: "checkpoint-rechallenge", severity: "hold", drugs: ["pembrolizumab"] }));
  const plan = validatePlan(g, model, patient, [id], [], context);
  expect(plan.issues).toContainEqual(expect.objectContaining({
    option: id, kind: "contraindication", severity: "error", detail: expect.stringMatching(/pembrolizumab.*checkpoint rechallenge/i),
  }));
});

describe("conventional gestational trophoblastic neoplasia", () => {
  const cancer = "gestational-trophoblastic";
  const model = decisionModels.find(m => m.id === "gtn-treatment-decision")!;
  it("rejects a definite stage IV and low-risk conflict before ranking", () => {
    for (const setting of ["low", "upper-low", "adverse"] as const) {
      const b = compareOptionsForBoard(g, model, { cancer, clinicalStage: ["IV"], gtnSetting: [setting], gtnCourse: ["untreated"] });
      expect(b.rejected).toBe(true);
      expect(b.conflicts).toMatchObject([{ rule: "gtn-stage-iv-is-high-risk", dimensions: ["clinicalStage", "gtnSetting"] }]);
      expect(b.strata).toEqual([]);
      expect(b.pending).toEqual([]);
    }
  });
  it("keeps mixed, missing, high-risk and separately classified settings open", () => {
    for (const gtnSetting of [["high"], ["induction"], ["pstt-spread"], ["low", "high"]])
      expect(rules({ cancer, clinicalStage: ["IV"], gtnSetting })).toEqual([]);
    for (const clinicalStage of [undefined, ["I"], ["II"], ["III"], ["III", "IV"]])
      expect(rules({ cancer, clinicalStage, gtnSetting: ["low"] })).toEqual([]);
    expect(rules({ cancer: "breast-cancer", clinicalStage: ["IV"], gtnSetting: ["low"] })).toEqual([]);
  });
  it("keeps low-risk GTN options monotone when clinicalStage is narrowed to a mixed set containing IV", () => {
    const base = { cancer, gtnSetting: ["low", "upper-low", "adverse"] as const, gtnCourse: ["switch-from-act"] as const };
    const outer = compareOptionsForBoard(g, model, base);
    const narrowed = compareOptionsForBoard(g, model, { ...base, clinicalStage: ["I", "II", "IV"] });
    expect(outer.options.find(o => o.id === "gtn-switch-mtx")?.verdict).not.toBe("undetermined");
    expect(narrowed.options.find(o => o.id === "gtn-switch-mtx")?.verdict).toBe(
      outer.options.find(o => o.id === "gtn-switch-mtx")?.verdict,
    );
  });
});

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

  it("reports each renal trial's KPS minimum without inferring admission from ECOG", () => {
    for (const [option, cohort] of [
      ["opt-rcc-1l-nivolumab-ipilimumab", "cm214-itt"],
      ["opt-rcc-1l-pembrolizumab-axitinib", "kn426-itt"],
      ["opt-rcc-1l-nivolumab-cabozantinib", "cm9er-itt"],
      ["opt-rcc-1l-lenvatinib-pembrolizumab", "clear-itt"],
    ]) {
      for (const { row } of [board(option, { performanceStatus: ["2"] }), board(option, { performanceStatus: ["3-4"] }), board(option, {}, { ecogScore: 3 })]) {
        const notes = row.caveats.filter(c => c.dimension === "performanceStatus");
        expect(notes, cohort).toHaveLength(1);
        expect(notes[0]).toMatchObject({ kind: "enrolment-uncertain", cohorts: [cohort] });
        expect(notes[0].detail).toMatch(/Karnofsky.*KPS ≥ 70.*ECOG.*cannot establish/);
        expect(notes[0].detail).not.toContain("no enrolment limit");
        expect(row.enrolment?.cohorts.find(c => c.from === cohort)?.findings.find(f => f.criterion === "ecog")?.fit).toBe("not-stated");
      }
    }
  });

  it("names a performance status or active brain disease no recorded limit covers", () => {
    const ps2 = board("ovarian-olaparib", { performanceStatus: ["2"] });
    expect(ps2.row.caveats.find(c => c.kind === "enrolment-unrecorded")?.detail).toMatch(/ECOG/);
    const active = board("ovarian-olaparib", { cnsMetastasisStatus: ["active-untreated"] });
    expect(active.row.caveats.find(c => c.kind === "enrolment-unrecorded")?.dimension).toBe("cnsMetastasisStatus");
    expect(board("ovarian-olaparib", { cnsMetastasisStatus: ["none"] }).row.caveats).toEqual([]);
    // Wave 16C added live-verified envelopes for ASCENT and CheckMate 214, and POOL-ENV-100 added IDEA, so all three now report enrolment-outside directly.
    expect(board("opt-colon-capox-3m", { cnsMetastasisStatus: ["active-untreated"] }).row.caveats.map(c => c.kind)).toContain("enrolment-outside");
    expect(board("opt-colon-capox-3m", { cnsMetastasisStatus: ["none"] }).row.caveats).toEqual([]);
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

describe("Wave 19A: the board's verdict, prose, reproductive backbones and acquired resistance", () => {
  const model = (id: string) => decisionModels.find(m => m.options.some(o => o.id === id))!;
  const option = (id: string) => model(id).options.find(o => o.id === id)!;

  it("never calls an option supported on uncontrolled rates alone", () => {
    // T-DXd after T-DXd rests on one single-arm response rate: no comparative claim, so at best uncertain.
    const { row } = board("mher2-after-tdxd");
    expect(row.strongestComparative).toBe("untested");
    expect(row.verdict).not.toBe("supported");
    for (const id of ["mher2-after-tdxd", "rectal-dostarlimab", "aml-revumenib-npm1", "opt-mnsclc-keynote-189", "mtnbc-later-sg"]) {
      const r = board(id).row;
      if (r.verdict === "supported") expect(["high", "moderate"], id).toContain(r.strongestComparative);
      else if (r.strongestComparative === "untested") expect(r.verdict, id).not.toBe("supported");
    }
  });

  it("writes caveats in words: no dimension names, cohort ids or claim ids", () => {
    const ids = [...g.cohorts.keys(), ...g.claims.keys()].filter(id => id.includes("-"));
    for (const [id, facts] of [
      ["mtnbc-later-sg", { performanceStatus: ["2"], cnsMetastasisStatus: ["active-untreated"] }],
      ["opt-mel-first-nivo-ipi", { performanceStatus: ["2"] }],
      ["opt-mnsclc-osimertinib", { cnsMetastasisStatus: ["leptomeningeal"] }],
      ["mhrpos-first-ribociclib", { primaryReceptorStatus: ["hr-positive-her2-negative"], metastaticReceptorStatus: ["triple-negative"], receptorStatus: undefined }],
    ] as const) {
      const { row } = board(id, facts);
      expect(row.caveats.length, id).toBeGreaterThan(0);
      for (const c of row.caveats) {
        const text = `${c.detail} ${c.basis}`;
        expect(text, id).not.toMatch(/\b(?:performanceStatus|cnsMetastasisStatus|renalFunction|cardiacFunction|ageBand|receptorStatus|primaryReceptorStatus|metastaticReceptorStatus)\b/);
        const tokens = new Set(text.match(/\b[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*\b/g) ?? []);
        expect(ids.filter(x => tokens.has(x)), `${id}: ${c.detail}`).toEqual([]);
      }
    }
    // The structured fields still carry the ids a program needs.
    expect(board("mtnbc-later-sg", { cnsMetastasisStatus: ["active-untreated"] }).row.caveats.find(c => c.kind === "cns-evidence-restricted")?.claims).toContain("mtnbc-ascent-pfs");
  });

  it("puts the backbone drugs the trials allowed on a pregnancy alert the option's own drug raised", () => {
    const o = option("mtnbc-pembro-chemo");
    const patient = P({ ...optionSituations(o)[0], pregnancyStatus: ["pregnant"] });
    const row = compareOptionsForBoard(g, model(o.id), patient).options.find(x => x.id === o.id)!;
    const expected = reproductiveSafetyFindings([...new Set(safetyRegimens(o).flat())], patient).alerts;
    expect(expected.length).toBeGreaterThan(0);
    for (const e of expected) {
      expect(row.safety.some(a => a.gate === e.gate && e.drugs.every(d => a.drugs.includes(d))), e.gate).toBe(true);
    }
    const pregnancy = row.safety.filter(a => a.dimension === "pregnancyStatus");
    expect(pregnancy.flatMap(a => a.drugs).some(d => !optionDrugs(o).includes(d))).toBe(true);
  });

  it("asks for re-testing after progression on an EGFR, ALK or KIT inhibitor, on every option whatever its eligibility", () => {
    const lung = P({ cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-later-line"], driverAlteration: ["egfr-sensitizing"] });
    const egfr = compareOptionsForBoard(g, model("opt-mnsclc-osimertinib"), lung, { priorLines: [{ drug: "osimertinib", outcome: "progressed" }] });
    expect(egfr.rejected).toBe(false);
    for (const o of egfr.options) {
      const c = o.caveats.find(x => x.kind === "acquired-resistance");
      expect(c?.detail, o.id).toMatch(/EGFR/);
      expect(c?.detail, o.id).toMatch(/Re-test/);
    }
    const alk = compareOptionsForBoard(g, model("opt-mnsclc-osimertinib"), P({ ...lung, driverAlteration: ["alk-rearranged"] }), { priorLines: [{ drug: "alectinib", outcome: "progressed" }] });
    expect(alk.options.every(o => o.caveats.some(c => c.kind === "acquired-resistance" && /ALK/.test(c.detail)))).toBe(true);
    // Stopped for side effects is not resistance.
    const intolerant = compareOptionsForBoard(g, model("opt-mnsclc-osimertinib"), lung, { priorLines: [{ drug: "osimertinib", outcome: "intolerant" }] });
    expect(intolerant.options.flatMap(o => o.caveats).filter(c => c.kind === "acquired-resistance")).toEqual([]);

    const gist = P({ cancer: "gist", gistSetting: ["after-imatinib"], gistGenotype: ["kit-exon-11"] });
    const kit = compareOptionsForBoard(g, model("gist-sunitinib"), gist, { priorLines: [{ drug: "imatinib", outcome: "progressed" }] });
    const text = kit.options.flatMap(o => o.caveats).filter(c => c.kind === "acquired-resistance").map(c => c.detail).join(" ");
    expect(text).toMatch(/KIT/);
    expect(text).toMatch(/exons 13 and 14/);
    expect(text).toMatch(/exons 17 and 18/);
    // A stated resistance result is the re-test done.
    const tested = compareOptionsForBoard(g, model("gist-sunitinib"), P({ ...gist, gistResistance: ["exon-17-18-only"] }), { priorLines: [{ drug: "imatinib", outcome: "progressed" }] });
    expect(tested.options.flatMap(o => o.caveats).filter(c => c.kind === "acquired-resistance")).toEqual([]);
    // Imatinib in another cancer is not a KIT prompt.
    expect(acquiredResistanceFindings(P({ cancer: "cml" }), [{ drug: "imatinib", outcome: "progressed" }], g.cancerParents)).toEqual([]);
  });
});
