import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision, eligibilityOf, optionSituations } from "./decision";
import { careSettingConflict, evaluateEligibilityLite } from "./eligibility";
import type { Situation } from "./situation";

const g = argumentGraph();
const parents = g.cancerParents;
const branches = decisionModels.flatMap(m => m.options.flatMap(o => optionSituations(o).map(b => ({ at: `${m.id}/${o.id}`, b }))));
const open = (model: string, patient: Situation) =>
  evaluateDecision(g, decisionModels.find(m => m.id === model)!, patient).filter(o => o.eligibility !== "ineligible").map(o => o.id);
const PAST: Partial<Situation>[] = [
  { phase: ["adjuvant-after-primary-surgery"] }, { phase: ["extended-adjuvant"] },
  { phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"] }, { phase: ["metastatic-first-line"] },
  { phase: ["metastatic-later-line"] }, { clinicalStage: ["IV"] },
  { phase: ["post-neoadjuvant"] }, { phase: ["metastatic-first-line"], nsclcCrt: ["after-concurrent-stable"] },
  { phase: ["adjuvant-after-primary-surgery"], nsclcCrt: ["after-sequential-stable"] },
];

describe("a branch written for a point in care the patient is past", () => {
  it("never contradicts its own population, or a patient who does not state phase or stage", () => {
    const self = branches.filter(({ b }) => careSettingConflict(b, b, parents)).map(x => x.at);
    expect(self).toEqual([]);
    const silent = branches.filter(({ b }) => {
      const { phase: _phase, clinicalStage: _stage, ...rest } = b;
      return careSettingConflict(b, rest, parents);
    }).map(x => x.at);
    expect(silent).toEqual([]);
  });

  it("gives the browser and the engine one answer for every option and every stated contradiction", () => {
    const differ: string[] = [];
    for (const m of decisionModels) for (const o of m.options) {
      const bs = optionSituations(o);
      for (const past of PAST) for (const p of [{ ...bs[0], ...past }, { cancer: bs[0].cancer, ...past }] as Situation[]) {
        const full = eligibilityOf(p, bs, parents), lite = evaluateEligibilityLite(bs, p, parents);
        if (full.eligibility !== lite.eligibility || full.missingDimensions.join() !== lite.missingDimensions.join()) differ.push(`${o.id} ${JSON.stringify(past)}`);
      }
    }
    expect(differ).toEqual([]);
  });

  it.each<[string, Situation]>([
    // lung-transfer and prostate-scans in the 24 December chart read.
    ["nsclc-early-local-decision", { cancer: "lung-adenocarcinoma", clinicalStage: ["IV"], phase: ["metastatic-first-line"] }],
    ["prostate-localised-decision", { cancer: "prostate-mcrpc", prostateDiseaseState: ["mcrpc"], clinicalStage: ["IV"] }],
    // An old stage or risk group still on the chart used to make these apply outright.
    ["nsclc-early-local-decision", { cancer: "nsclc", lungStage: ["IB"], resectability: ["resectable"], lungSurgeryStance: ["considering"], lungFunctionAssessment: ["normal"], phase: ["adjuvant-after-primary-surgery"] }],
    ["nsclc-stage3-decision", { cancer: "nsclc", clinicalStage: ["III"], phase: ["metastatic-later-line"] }],
    ["prostate-localised-decision", { cancer: "prostate", prostateCpg: ["3"], radicalTreatment: ["considering"], phase: ["metastatic-first-line"] }],
    ["prostate-localised-decision", { cancer: "prostate-mhspc" }],
    ["breast-surgery-decision", { cancer: "breast-cancer", breastProcedure: ["planning"], conservationWithRt: ["feasible"], clinicalStage: ["IV"] }],
    ["breast-survivorship-decision", { cancer: "breast-cancer", clinicalStage: ["II"], surveillanceContext: ["asymptomatic-curative-follow-up"], phase: ["metastatic-first-line"] }],
    ["nmibc-treatment-decision", { cancer: "non-muscle-invasive-bladder-cancer", phase: ["metastatic-first-line"] }],
    ["bcc-treatment-decision", { cancer: "basal-cell-carcinoma", phase: ["metastatic-first-line"] }],
  ])("closes %s for %j", (model, patient) => {
    expect(open(model, patient)).toEqual([]);
  });

  it("closes breast operations still to be chosen after one is done, and says why", () => {
    const after: Situation = { cancer: "tnbc", phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"] };
    expect(open("breast-surgery-decision", after)).not.toEqual(expect.arrayContaining(["mastectomy"]));
    for (const id of ["conserve-rt", "mastectomy", "reconstruction", "sentinel"]) expect(open("breast-surgery-decision", after)).not.toContain(id);
    const row = evaluateDecision(g, decisionModels.find(m => m.id === "breast-surgery-decision")!, after).find(o => o.id === "mastectomy")!;
    expect(row.ruledOutReasons[0]).toMatchObject({ dimension: "phase", stated: ["post-neoadjuvant"] });
    // Radiotherapy after the operation is still open.
    expect(open("breast-surgery-decision", { cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery"], breastProcedure: ["conservation"] })).toContain("whole-breast");
  });

  const PHASES = ["adjuvant-after-primary-surgery", "extended-adjuvant", "metastatic-first-line", "metastatic-later-line"] as const;
  const crt: Situation = { cancer: "nsclc", clinicalStage: ["III"], resectability: ["locally-advanced"], nsclcCrt: ["after-concurrent-stable"] };
  const pacific: Situation = { ...crt, driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["1-to-49"] };
  it.each<[string, Situation]>([
    ["siii-pacific", pacific], ["siii-gem", pacific], ["siii-review-pathway", pacific],
    ["siii-laura", { ...crt, driverAlteration: ["egfr-sensitizing"] }],
    ["siii-sequential", { ...pacific, nsclcCrt: ["after-sequential-stable"] }],
  ])("keeps %s after stable chemoradiotherapy, whichever phase the chart picks", (id, patient) => {
    const at = (p: Situation) => evaluateDecision(g, decisionModels.find(m => m.id === "nsclc-stage3-decision")!, p).find(o => o.id === id)!.eligibility;
    expect(at(patient)).toBe("applies");
    for (const phase of PHASES) expect(at({ ...patient, phase: [phase] }), phase).toBe("applies");
    // Stage IV, or growth after chemoradiotherapy, still closes consolidation.
    expect(at({ ...patient, clinicalStage: ["IV"] })).toBe("ineligible");
    if (id !== "siii-review-pathway") expect(at({ ...patient, nsclcCrt: ["progressed"] })).toBe("ineligible");
  });

  it("still closes lung treatment chosen before surgery once surgery or spread is stated", () => {
    const radical: Situation = { cancer: "nsclc", lungStage: ["IIB"], resectability: ["resectable"], lungSurgeryStance: ["decline"], nsclcCrt: ["suitable"] };
    expect(open("nsclc-early-local-decision", radical)).toContain("nsclc-early-radical-crt");
    for (const phase of PHASES) expect(open("nsclc-early-local-decision", { ...radical, phase: [phase] }), phase).toEqual([]);
    const lobectomy: Situation = { cancer: "nsclc", lungStage: ["IB"], resectability: ["resectable"], lungSurgeryStance: ["considering"], lungFunctionAssessment: ["normal"], nsclcCrt: ["after-concurrent-stable"] };
    for (const phase of PHASES) expect(open("nsclc-early-local-decision", { ...lobectomy, phase: [phase] }), phase).toEqual([]);
    // Without a stated chemoradiotherapy result, a metastatic phase still closes stage III care.
    expect(open("nsclc-stage3-decision", { cancer: "nsclc", clinicalStage: ["III"], phase: ["metastatic-first-line"] })).toEqual([]);
  });

  it("rules nothing out on an unstated, mixed or merely compatible point in care", () => {
    const lobectomy: Situation = { cancer: "nsclc", lungStage: ["IB"], resectability: ["resectable"], lungSurgeryStance: ["considering"], lungFunctionAssessment: ["normal"] };
    expect(open("nsclc-early-local-decision", lobectomy)).toContain("nsclc-early-lobectomy");
    expect(open("nsclc-early-local-decision", { ...lobectomy, phase: ["neoadjuvant"] })).toContain("nsclc-early-lobectomy");
    expect(open("nsclc-early-local-decision", { ...lobectomy, phase: ["neoadjuvant", "metastatic-first-line"] })).toContain("nsclc-early-lobectomy");
    expect(open("nsclc-early-local-decision", { ...lobectomy, clinicalStage: ["I", "IV"] })).toContain("nsclc-early-lobectomy");
    // After neoadjuvant treatment but before surgery, and a further operation being planned after a first.
    expect(open("breast-surgery-decision", { cancer: "breast-cancer", phase: ["post-neoadjuvant"], breastProcedure: ["planning"] })).toContain("mastectomy");
    expect(open("breast-surgery-decision", { cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery"], breastProcedure: ["planning"] })).toContain("mastectomy");
    // A mixed or uninformative breastProcedure set does not override an already-operated phase.
    expect(open("breast-surgery-decision", {
      cancer: "breast-cancer",
      phase: ["adjuvant-after-primary-surgery"],
      postMastectomyRisk: ["macro-or-involved-margin", "node-negative-t3-t4-clear"],
      breastProcedure: ["planning", "conservation", "mastectomy"],
    })).not.toEqual(expect.arrayContaining(["conserve-rt", "mastectomy"]));
    // Stage IV is not distant spread in head and neck cancer or prostate cancer (AJCC IVA prostate is N1 M0 regional nodes).
    const hn: Situation = { cancer: "hpv-positive-oropharyngeal-cancer", hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"], clinicalStage: ["IV"] };
    expect(open("hnscc-treatment-decision", hn)).toContain("hn-radiotherapy-cisplatin");
    const prostateIva: Situation = { cancer: "prostate", prostateCpg: ["4"], radicalTreatment: ["considering"], clinicalStage: ["IV"] };
    expect(open("prostate-localised-decision", prostateIva).length).toBeGreaterThan(0);
    // Stage IIA/IIB testicular cancer involves nodal spread, so a metastatic phase does not close IIA/IIB options.
    const tgctIia: Situation = { cancer: "seminoma", tgctSetting: ["stage-iia-iib"], phase: ["metastatic-first-line"] };
    expect(open("testicular-gct-decision", tgctIia)).toContain("tgct-carboplatin-node-radiotherapy");
    // Localised anal cancer stays open for a mixed analExtent set, and closes only when analExtent is strictly metastatic.
    const localAnal: Situation = { cancer: "localised-anal-cancer", clinicalStage: ["I", "II", "III"] };
    expect(open("anal-scc-decision", { ...localAnal, analExtent: ["inoperable-local-recurrence", "metastatic", "operable-local-recurrence"] }))
      .toContain("anal-scc-mitomycin-crt");
    expect(open("anal-scc-decision", { ...localAnal, analExtent: ["metastatic"] })).not.toContain("anal-scc-mitomycin-crt");
  });
});
