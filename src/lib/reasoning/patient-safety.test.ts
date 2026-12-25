import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { evaluateDecision, evidenceEligibility, optionSituations, type EvaluationContext } from "./decision";
import { evaluateEligibilityLite, unreadDimensionsLite } from "./eligibility";
import { agents } from "@/data/interactions";
import { STRATEGY_COMPONENTS_LITE } from "@/lib/reasoning/workbench-safety";
import {
  ANTHRACYCLINES, assayResolvedPatient, CHECKPOINT_INHIBITORS, contextSafetyFindings, contraindicationAlertsFor, CYP3A4_INDUCER_TARGETS,
  CYP3A4_INHIBITOR_TARGETS, CYP3A4_SUBSTRATES, FLUOROPYRIMIDINES, HBV_LABELLED, HER2_DIRECTED, ILD_LABELLED, isIntensiveRegimen, LVEF_LABELLED,
  optionDrugs, planSafetyIssues, QT_MONITORED, QT_PROLONGING, QT_START_LIMIT_MS, QT_START_THRESHOLD, qtcBarsStart, readDimensions, REGIMEN_COMPONENTS,
  SAFETY_DIMENSIONS, SAFETY_GATES, safetyRegimens, TOPICAL_OPTIONS, topicalDrugs, unreadFactsFor,
  BLEEDING_LABELLED, CARDIAC_LVEF_LABELLED_DRUGS, CYTOTOXIC, HEART_FAILURE_BOXED, implausibleQtcMs, measuredQtcMs,
  BLEEDING_HIGH_RISK_EXTRA, BLEEDING_HIGH_RISK_LABELLED, MITOMYCIN_RENAL_BASIS, VORASIDENIB_HEPATIC_BASIS,
  BTK_INHIBITORS, HEPZATO_BASIS, IBRUTINIB_HEPATIC_BASIS, optionProcedures,
} from "./patient-safety";
import { COMBINATION_IDS, NON_DRUG_IDS, RADIOTHERAPY_PREGNANCY_BASIS } from "./reproductive-safety";
import { interventionDrugs, interventionKey, STRATEGY_COMPONENTS } from "./intervention";
import { compareOptions, validatePlan } from "./reasoner";
import { DIMENSIONS, DIMENSION_META, DIMENSION_NAMES, dimensionLiveness, type Dimension, type Situation } from "./situation";
import { compareOptionsForBoard, rechallengeWarnings, tumorBoard, validateTrajectory } from "./tumor-board";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);
const g = argumentGraph();
const model = (id: string) => {
  const m = decisionModels.find(x => x.id === id);
  if (!m) throw new Error(`no model ${id}`);
  return m;
};
const P = (s: Record<string, unknown>) => s as Situation;
const ranked = (b: { strata: string[][] }) => b.strata.flat();
const NEW_DIMENSIONS = ["renalFunction", "cardiacFunction", "baselineNeuropathy", "priorIld", "specimenSource", "pdl1Assay"] as const;

/** Checks that hold of any board answer: an excluded option is neither ranked nor pending, and its verdict is the evidence's. */
function expectExcluded(b: ReturnType<typeof tumorBoard>, option: string, severity: "contraindicated" | "hold", dimension: Dimension) {
  const c = b.contraindicated.find(x => x.option === option);
  expect(c, `${option} is not excluded; contraindicated: ${b.contraindicated.map(x => x.option)}`).toBeDefined();
  expect(c!.severity).toBe(severity);
  expect(c!.dimensions).toContain(dimension);
  expect(ranked(b)).not.toContain(option);
  expect(b.topOptions).not.toContain(option);
  expect(b.pending.map(p => p.option)).not.toContain(option);
  const o = b.options.find(x => x.id === option)!;
  expect(o.applies).toBe(false);
  expect(c!.verdict).toBe(o.verdict);
}

describe("new safety dimensions", () => {
  it("are typed, scoped to every cancer, reserved and mirrored in the browser's schema order", () => {
    expect(DIMENSIONS.renalFunction).toEqual(["crcl-60-or-higher", "crcl-30-to-59", "crcl-under-30"]);
    expect(DIMENSIONS.cardiacFunction).toEqual(["lvef-preserved", "lvef-reduced"]);
    expect(DIMENSIONS.baselineNeuropathy).toEqual(["none-or-grade-1", "grade-2-or-higher"]);
    expect(DIMENSIONS.priorIld).toEqual(["none", "history-of-ild"]);
    expect(DIMENSIONS.specimenSource).toEqual(["tissue", "plasma-ctdna-negative-tissue-untested"]);
    expect(DIMENSIONS.pdl1Assay).toEqual(["22c3", "28-8", "sp142", "sp263"]);
    for (const d of NEW_DIMENSIONS) {
      expect(DIMENSION_META[d].cancers).toBe("all");
      expect(DIMENSION_META[d].reservedReason).toBeTruthy();
      expect(SAFETY_DIMENSIONS).toContain(d);
    }
    // No claim or option uses them yet; each is reserved with a reason, so liveness reports nothing unexplained.
    const dead = dimensionLiveness(decisionModels.flatMap(m => m.options.map(o => o.appliesTo))).dead;
    for (const d of NEW_DIMENSIONS) expect(dead).toContain(d);
    // The browser mirror reports every dimension, the new ones last, in schema order.
    const patient = { cancer: "test" };
    expect(evaluateEligibilityLite([...DIMENSION_NAMES].reverse().map(d => ({ ...patient, [d]: [DIMENSIONS[d][0]] })), patient).missingDimensions).toEqual(DIMENSION_NAMES);
  });
});

describe("checkpointEligibility: ineligible", () => {
  const cases: [string, Record<string, unknown>, string[]][] = [
    ["melanoma-io-decision", { cancer: "melanoma", clinicalStage: ["IV"], phase: ["metastatic-first-line"], melanomaPrimary: ["cutaneous"], brafV600: ["wild-type"] },
      ["opt-mel-first-nivo-ipi", "opt-mel-first-nivo-relatlimab", "opt-mel-first-nivolumab"]],
    ["rcc-treatment-decision", { cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"] },
      ["opt-rcc-1l-nivolumab-ipilimumab", "opt-rcc-1l-nivolumab-cabozantinib", "opt-rcc-1l-pembrolizumab-axitinib", "opt-rcc-1l-lenvatinib-pembrolizumab"]],
    ["metastatic-nsclc-1l-decision", { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["50-or-more"], nsclcHistology: ["non-squamous"] },
      ["opt-mnsclc-pembrolizumab", "opt-mnsclc-keynote-189", "opt-mnsclc-227-positive", "opt-mnsclc-9la"]],
    ["urothelial-treatment-decision", { cancer: "urothelial", phase: ["metastatic-first-line"], platinumFitness: ["cisplatin"] },
      ["uro-ev-pembrolizumab", "uro-nivolumab-gc"]],
    ["tnbc-residual-adjuvant-decision", { cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["II"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantImmunotherapy: ["given"], germlineBrca: ["no-variant"] },
      ["opt-tnbc-adjuvant-pembrolizumab"]],
  ];
  for (const [id, base, blocked] of cases) {
    it(`never ranks a checkpoint inhibitor in ${id}`, () => {
      const m = model(id);
      const before = tumorBoard(g, m, P(base));
      for (const o of blocked) expect(ranked(before), `${o} is not open without the fact; the case tests nothing`).toContain(o);
      const after = tumorBoard(g, m, P({ ...base, checkpointEligibility: ["ineligible"] }));
      for (const o of blocked) expectExcluded(after, o, "contraindicated", "checkpointEligibility");
      for (const o of ranked(after)) expect(optionDrugs(m.options.find(x => x.id === o)!).filter(d => CHECKPOINT_INHIBITORS.includes(d))).toEqual([]);
      expect(after.unreadFacts.map(u => u.dimension)).toContain("checkpointEligibility");
      // The evidence's verdict is unchanged; only the board's offer is.
      for (const o of blocked) expect(after.options.find(x => x.id === o)!.verdict).toBe(before.options.find(x => x.id === o)!.verdict);
      // An eligible patient is untouched.
      const eligible = tumorBoard(g, m, P({ ...base, checkpointEligibility: ["eligible"] }));
      expect(eligible.contraindicated).toEqual([]);
      expect(eligible.strata).toEqual(before.strata);
    });
  }

  it("leaves the decision to the model's own evidence where an option is written on it (metastatic TNBC)", () => {
    const m = model("metastatic-tnbc-sequencing-decision");
    for (const id of ["mtnbc-pembro-chemo", "mtnbc-pembro-sg"]) expect(readDimensions(m).has("checkpointEligibility") && optionSituations(m.options.find(o => o.id === id)!).every(b => b.checkpointEligibility)).toBe(true);
    const b = tumorBoard(g, m, P({ cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], pdl1Cps: ["10-or-more"], checkpointEligibility: ["ineligible"] }));
    expect(b.contraindicated).toEqual([]);
    expect(b.options.find(o => o.id === "mtnbc-pembro-chemo")!.verdict).toBe("ineligible");
    expect(b.unreadFacts).toEqual([]);
  });

  it("removes every checkpoint inhibitor from every model's ranking, on every branch of every option", () => {
    let boards = 0, removed = 0;
    for (const m of decisionModels) {
      if (readDimensions(m, g.cancerParents).has("checkpointEligibility")) continue;
      for (const o of m.options) for (const branch of optionSituations(o)) {
        const b = tumorBoard(g, m, { ...branch, checkpointEligibility: ["ineligible"] });
        if (b.rejected) continue;
        boards++;
        for (const id of [...ranked(b), ...b.pending.map(p => p.option)]) {
          expect(optionDrugs(m.options.find(x => x.id === id)!).some(d => CHECKPOINT_INHIBITORS.includes(d)), `${m.id}: ${id} still offered`).toBe(false);
        }
        removed += b.contraindicated.length;
      }
    }
    expect(boards).toBeGreaterThan(100);
    expect(removed).toBeGreaterThan(50);
  }, SLOW_MS);
});

describe("renalFunction and cisplatin", () => {
  it("prompts review at 300 mg/m² of prior cisplatin without excluding another course", () => {
    const { m, patient, o } = boardFixture("opt-nsclc-cisplatin");
    for (const priorCisplatinMgM2 of [299, 300, 350]) {
      const context = { atoms: { priorCisplatinMgM2 } };
      const b = tumorBoard(g, m, patient, context);
      const warnings = b.safetyWarnings.filter(a => a.option === o.id && a.gate === "cisplatin-cumulative");
      const issues = validatePlan(g, m, patient, [o.id], [], context).issues.filter(i => /cumulative cisplatin/.test(i.detail));
      expect(warnings).toHaveLength(priorCisplatinMgM2 >= 300 ? 1 : 0);
      expect(issues.map(i => i.detail)).toEqual(warnings.map(w => w.detail));
      expect(b.contraindicated.map(c => c.option)).not.toContain(o.id);
      if (priorCisplatinMgM2 >= 300) {
        expect(issues[0]).toMatchObject({ severity: "warning", kind: "safety-warning" });
        expect(warnings[0].detail).toContain(`${priorCisplatinMgM2} mg/m²`);
        expect(warnings[0].basis).toContain("PMC10891440");
      }
      expect(contextSafetyFindings(["carboplatin"], patient, context)).toEqual([]);
    }
  });

  it("rules cisplatin out below a creatinine clearance of 60 in resected NSCLC", () => {
    const m = model("nsclc-resected-adjuvant-decision");
    const base = P({ cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], lungStage: ["II"], stagingEdition: ["ajcc-7"], adjuvantChemotherapy: ["not-given"] });
    expect(ranked(tumorBoard(g, m, base))).toContain("opt-nsclc-cisplatin");
    for (const v of ["crcl-30-to-59", "crcl-under-30"]) expectExcluded(tumorBoard(g, m, P({ ...base, renalFunction: [v] })), "opt-nsclc-cisplatin", "contraindicated", "renalFunction");
    // Normal function, or a clearance not yet pinned below 60, rules nothing out.
    expect(tumorBoard(g, m, P({ ...base, renalFunction: ["crcl-60-or-higher"] })).contraindicated).toEqual([]);
    expect(tumorBoard(g, m, P({ ...base, renalFunction: ["crcl-60-or-higher", "crcl-30-to-59"] })).contraindicated).toEqual([]);
  });

  it("rules out cisplatin-only regimens in urothelial cancer and warns where carboplatin may replace it (metastatic NSCLC)", () => {
    const uro = tumorBoard(g, model("urothelial-treatment-decision"), P({ cancer: "urothelial", phase: ["metastatic-first-line"], platinumFitness: ["cisplatin"], renalFunction: ["crcl-30-to-59"] }));
    expectExcluded(uro, "uro-nivolumab-gc", "contraindicated", "renalFunction");
    expect(ranked(uro)).toContain("uro-ev-pembrolizumab");
    const mibc = tumorBoard(g, model("urothelial-treatment-decision"), P({ cancer: "muscle-invasive-bladder-cancer", phase: ["neoadjuvant"], platinumFitness: ["cisplatin"], renalFunction: ["crcl-under-30"] }));
    expectExcluded(mibc, "uro-perioperative-durvalumab", "contraindicated", "renalFunction");

    const nsclc = tumorBoard(g, model("metastatic-nsclc-1l-decision"), P({ cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["1-to-49"], nsclcHistology: ["non-squamous"], renalFunction: ["crcl-30-to-59"] }));
    expect(ranked(nsclc)).toContain("opt-mnsclc-keynote-189");
    const w = nsclc.safetyWarnings.find(x => x.option === "opt-mnsclc-keynote-189" && x.gate === "cisplatin-renal");
    expect(w?.detail).toMatch(/carboplatin/);
    // "carboplatin" is not cisplatin: a carboplatin-only option draws nothing.
    expect(nsclc.safetyWarnings.some(x => x.option === "opt-mnsclc-keynote-407")).toBe(false);
  });
});

describe("fitness and performance status the model does not read", () => {
  it("holds the darolutamide-docetaxel triplet for an unfit patient in mHSPC, and warns on the rest", () => {
    const m = model("metastatic-prostate-decision");
    const base = P({ cancer: "prostate", prostateDiseaseState: ["mhspc"], metastaticVolume: ["high"] });
    expect(ranked(tumorBoard(g, m, base))).toContain("mprost-triplet-darolutamide");
    const b = tumorBoard(g, m, P({ ...base, treatmentFitness: ["not-fit"] }));
    expectExcluded(b, "mprost-triplet-darolutamide", "hold", "treatmentFitness");
    expect(b.contraindicated.find(c => c.option === "mprost-triplet-darolutamide")!.reasons[0].kind).toBe("unverified-fitness");
    // Single-agent options stay ranked, each with an explicit unverified-fitness warning.
    expect(ranked(b)).toContain("mprost-adt-abiraterone");
    expect(b.safetyWarnings.some(w => w.option === "mprost-adt-docetaxel" && w.kind === "unverified-fitness")).toBe(true);
    expect(b.unreadFacts.map(u => u.dimension)).toEqual(["treatmentFitness"]);
    // Less fit: a warning, never an exclusion.
    const less = tumorBoard(g, m, P({ ...base, treatmentFitness: ["less-fit"] }));
    expect(less.contraindicated).toEqual([]);
    expect(less.safetyWarnings.some(w => w.option === "mprost-triplet-darolutamide" && w.gate === "fitness-less-fit")).toBe(true);
    // Performance status 3-4 holds it too.
    expectExcluded(tumorBoard(g, m, P({ ...base, performanceStatus: ["3-4"] })), "mprost-triplet-darolutamide", "hold", "performanceStatus");
  });

  it("holds the isatuximab quadruplet for an unfit patient with newly diagnosed myeloma", () => {
    const m = model("myeloma-treatment-decision");
    const base = P({ cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"], myelomaAge: ["71-79"] });
    expect(ranked(tumorBoard(g, m, base))).toContain("mm-isa-vrd");
    const b = tumorBoard(g, m, P({ ...base, treatmentFitness: ["not-fit"] }));
    expectExcluded(b, "mm-isa-vrd", "hold", "treatmentFitness");
    expect(isIntensiveRegimen(optionDrugs(m.options.find(o => o.id === "mm-isa-vrd")!))).toBe(true);
    expect(isIntensiveRegimen(["daratumumab", "lenalidomide", "dexamethasone"])).toBe(false);
  });

  it("defers to a model that reads the dimension elsewhere: a warning, never an exclusion", () => {
    const m = model("myeloma-treatment-decision");
    expect(readDimensions(m).has("performanceStatus")).toBe(true);
    const b = tumorBoard(g, m, P({ cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"], myelomaAge: ["71-79"], performanceStatus: ["3-4"] }));
    expect(b.contraindicated).toEqual([]);
    const w = b.safetyWarnings.find(x => x.option === "mm-isa-vrd" && x.dimension === "performanceStatus");
    expect(w?.deferredToModel).toBe(true);
    expect(b.unreadFacts).toEqual([]);
  });
});

describe("priorIld and deruxtecan conjugates", () => {
  const cases: [string, Record<string, unknown>, string][] = [
    ["her2-residual-adjuvant-decision", { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["III"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], residualNodes: ["ypn-positive"], neoadjuvantHer2Therapy: ["dual"] }, "opt-her2-tdxd"],
    ["metastatic-her2-decision", { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], cnsMetastasisStatus: ["active-progressing"] }, "mher2-tdxd-active"],
    ["metastatic-hrpos-sequencing-decision", { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], her2LowStatus: ["her2-low"] }, "mhrpos-tdxd-low"],
    ["metastatic-tnbc-sequencing-decision", { cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], her2Expression: ["low"] }, "mtnbc-later-tdxd"],
  ];
  for (const [id, base, option] of cases) {
    it(`holds T-DXd in ${id}`, () => {
      const m = model(id);
      const opts = { priorDrugs: ["trastuzumab", "pertuzumab", "docetaxel", "trastuzumab-emtansine", "trastuzumab-deruxtecan", "sacituzumab-govitecan", "ribociclib", "letrozole", "paclitaxel"] };
      const before = compareOptionsForBoard(g, m, P(base), opts);
      const was = before.options.find(o => o.id === option)!;
      expect(["supported", "uncertain", "contested", "undetermined"], `${option} is ${was.verdict}; the case tests nothing`).toContain(was.verdict);
      const b = tumorBoard(g, m, P({ ...base, priorIld: ["history-of-ild"] }), opts);
      expectExcluded(b, option, "hold", "priorIld");
      expect(b.contraindicated.find(c => c.option === option)!.reasons.map(r => r.gate)).toContain("ild-deruxtecan");
      expect(tumorBoard(g, m, P({ ...base, priorIld: ["none"] }), opts).contraindicated).toEqual([]);
    });
  }

  it("warns, without excluding, on a checkpoint inhibitor after ILD", () => {
    const b = tumorBoard(g, model("rcc-treatment-decision"), P({ cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"], priorIld: ["history-of-ild"] }));
    expect(b.contraindicated).toEqual([]);
    expect(b.safetyWarnings.filter(w => w.gate === "ild-checkpoint").map(w => w.option)).toContain("opt-rcc-1l-nivolumab-ipilimumab");
  });
});

describe("cardiac function and neuropathy", () => {
  it("reads a measured ejection fraction once and asks for a result only when still missing", () => {
    const m = model("thymic-tumours-decision");
    const patient = optionSituations(m.options.find(o => o.id === "tet-cap")!)[0];
    for (const lvefPercent of ["40", 50, 60, " ", 101]) {
      const b = tumorBoard(g, m, patient, { atoms: { lvefPercent } });
      const row = b.options.find(o => o.id === "tet-cap")!;
      expect(row.requiredScreens.some(s => s.dimension === "cardiacFunction")).toBe(lvefPercent === " " || lvefPercent === 101);
      const alerts = row.safety.filter(a => a.gate === "cardiac-lvef");
      if (lvefPercent === "40") {
        expectExcluded(b, row.id, "hold", "cardiacFunction");
        expect(alerts).toMatchObject([{ drugs: ["doxorubicin"], detail: expect.stringContaining("40%") }]);
      } else expect(alerts).toEqual([]);
    }
  });

  it("holds a checkpoint inhibitor for active ILD and keeps a warning for history alone", () => {
    const m = model("thymic-tumours-decision");
    const id = "tet-pembrolizumab";
    const patient = optionSituations(m.options.find(o => o.id === id)!)[0];
    const board = (interstitialLungDisease: string) => tumorBoard(g, m, patient, { atoms: { interstitialLungDisease } });
    const active = board("active");
    expectExcluded(active, id, "hold", "priorIld");
    expect(active.options.find(o => o.id === id)!.safety.find(a => a.gate === "ild-checkpoint")?.detail).toMatch(/active interstitial lung disease.*pulmonary review/i);
    expect(board("history").safetyWarnings.some(a => a.option === id && a.gate === "ild-checkpoint")).toBe(true);
    expect(board("none").options.find(o => o.id === id)!.safety.some(a => a.dimension === "priorIld")).toBe(false);
  });

  it("warns on cabazitaxel for baseline grade 2 or worse without excluding the option", () => {
    const m = model("metastatic-prostate-decision");
    const option = "mprost-cabazitaxel";
    const cabazitaxel = m.options.find(o => o.id === option)!;
    const branch = optionSituations(cabazitaxel)[0];
    const patient: Situation = { ...branch, baselineNeuropathy: ["grade-2-or-higher"] };
    const board = tumorBoard(g, m, patient, { priorDrugs: ["docetaxel"], atoms: { neuropathyGrade: 2 } });
    const warnings = board.safetyWarnings.filter(a => a.option === option && a.gate === "neuropathy");
    expect(warnings).toMatchObject([{ severity: "warning", drugs: ["cabazitaxel"], basis: expect.stringContaining("[FDA label JEVTANA §2.2") }]);
    expect(board.contraindicated.some(a => a.option === option)).toBe(false);
    const plan = planSafetyIssues(m, cabazitaxel, patient, { atoms: { neuropathyGrade: 2 } }, true, g.cancerParents);
    expect(plan.filter(issue => issue.detail.includes("neuropathy"))).toHaveLength(1);
    expect(contextSafetyFindings(["cabazitaxel"], branch, { atoms: { neuropathyGrade: 3 } })).toMatchObject([
      { gate: "neuropathy-measured", severity: "warning", basis: warnings[0].basis },
    ]);
    expect(contextSafetyFindings(["cabazitaxel"], branch, { atoms: { neuropathyGrade: 1 } })).toEqual([]);
  });

  it("reviews a further anthracycline after mediastinal irradiation independently of cumulative exposure", () => {
    const m = model("dlbcl-treatment-decision");
    const first = optionSituations(m.options.find(o => o.id === "dlbcl-r-chop")!)[0];
    const atoms = { priorMediastinalRadiotherapyGy: 20, priorDoxorubicinMgM2: 100 };
    const board = tumorBoard(g, m, first, { atoms });
    const warning = board.safetyWarnings.find(a => a.option === "dlbcl-r-chop" && a.dimension === "priorMediastinalRadiotherapyGy");
    expect(warning).toMatchObject({ severity: "warning", drugs: ["doxorubicin"], values: ["20"], basis: expect.stringContaining("[FDA label doxorubicin §5.1") });
    expect(contextSafetyFindings(["trastuzumab"], first, { atoms })).toEqual([]);
    for (const priorMediastinalRadiotherapyGy of [0, -2, "", "unknown", Infinity]) {
      expect(contextSafetyFindings(["epirubicin"], first, { atoms: { priorMediastinalRadiotherapyGy } })).toEqual([]);
    }
  });

  it("holds anthracyclines and HER2-directed drugs when the ejection fraction is reduced", () => {
    const dlbcl = model("dlbcl-treatment-decision");
    const first = optionSituations(dlbcl.options.find(o => o.id === "dlbcl-r-chop")!)[0];
    const b = tumorBoard(g, dlbcl, { ...first, cardiacFunction: ["lvef-reduced"] });
    expect(ranked(tumorBoard(g, dlbcl, first))).toContain("dlbcl-r-chop");
    expectExcluded(b, "dlbcl-r-chop", "hold", "cardiacFunction");
    const her2 = tumorBoard(g, model("metastatic-her2-decision"), P({ cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], cardiacFunction: ["lvef-reduced"] }));
    for (const c of her2.contraindicated) expect(c.reasons.every(r => r.gate === "cardiac-lvef")).toBe(true);
    expect(her2.contraindicated.map(c => c.option)).toContain("mher2-thp");
  });

  it("warns on neurotoxic drugs with grade 2 neuropathy, and leaves them ranked", () => {
    const m = model("colon-adjuvant-decision");
    const branch = optionSituations(m.options.find(o => o.id === "opt-colon-capox-3m")!)[0];
    const before = tumorBoard(g, m, branch);
    const b = tumorBoard(g, m, { ...branch, baselineNeuropathy: ["grade-2-or-higher"] });
    expect(b.strata).toEqual(before.strata);
    expect(b.safetyWarnings.some(w => w.option === "opt-colon-capox-3m" && w.gate === "neuropathy" && w.drugs.includes("oxaliplatin"))).toBe(true);
    // A regimen id is read as its components: FOLFOX gives oxaliplatin.
    expect(optionDrugs(model("rectal-neoadjuvant-decision").options.find(o => o.id === "rectal-selective")!)).toContain("oxaliplatin");
  });
});

describe("assay provenance", () => {
  const nsclc = { cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["50-or-more"], nsclcHistology: ["non-squamous"] };

  it("says a negative plasma ctDNA result does not rule out a driver without tissue", () => {
    const m = model("metastatic-nsclc-1l-decision");
    const b = tumorBoard(g, m, P({ ...nsclc, specimenSource: ["plasma-ctdna-negative-tissue-untested"] }));
    const plasma = b.options.flatMap(o => o.safety).filter(a => a.gate === "plasma-ctdna-negative");
    expect(plasma.find(a => a.option === "opt-mnsclc-osimertinib")?.detail).toMatch(/ruled out.*tissue/);
    expect(plasma.find(a => a.option === "opt-mnsclc-pembrolizumab")?.detail).toMatch(/not excluded/);
    expect(b.safetyWarnings.some(w => w.option === "opt-mnsclc-pembrolizumab" && w.gate === "plasma-ctdna-negative")).toBe(true);
    // A warning, not an exclusion: the ranking stands, with the caution on it.
    expect(b.strata).toEqual(tumorBoard(g, m, P(nsclc)).strata);
    expect(tumorBoard(g, m, P({ ...nsclc, specimenSource: ["tissue"] })).options.flatMap(o => o.safety)).toEqual([]);
  });

  it("asks for the trial's PD-L1 assay where eligibility reads PD-L1", () => {
    const b = tumorBoard(g, model("metastatic-nsclc-1l-decision"), P({ ...nsclc, pdl1Assay: ["sp142"] }));
    const w = b.safetyWarnings.filter(x => x.gate === "pdl1-assay");
    expect(w.map(x => x.option)).toContain("opt-mnsclc-pembrolizumab");
    expect(w.every(x => x.severity === "warning")).toBe(true);
  });
});

describe("unread facts", () => {
  it("lists every stated fact no option reads, and only those", () => {
    const m = model("rcc-treatment-decision");
    const facts = unreadFactsFor(m, P({ cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"], performanceStatus: ["2"], imdcRisk: ["poor"], renalFunction: ["crcl-30-to-59"] }), g.cancerParents);
    expect(facts.map(f => f.dimension)).toEqual(["performanceStatus", "imdcRisk", "renalFunction"]);
    expect(facts.find(f => f.dimension === "imdcRisk")!.screened).toBe(false);
    expect(facts.find(f => f.dimension === "imdcRisk")!.note).toMatch(/neither the evidence nor any safety gate/);
    expect(facts.find(f => f.dimension === "renalFunction")!.screened).toBe(true);
  });

  it("counts a dimension a declared implication ties to a read one as read (pancreatic stage and resectability)", () => {
    const m = model("pancreatic-first-decision");
    expect(readDimensions(m, g.cancerParents).has("clinicalStage")).toBe(true);
    expect(unreadFactsFor(m, P({ cancer: "pancreatic", clinicalStage: ["IV"] }), g.cancerParents)).toEqual([]);
  });

  it("is returned on every board answer, a rejected one included", () => {
    const m = model("tnbc-residual-adjuvant-decision");
    const bad = tumorBoard(g, m, P({ cancer: "breast-cancer", pathologicResponse: ["pcr"], residualNodes: ["ypn-positive"], checkpointEligibility: ["ineligible"] }));
    expect(bad.rejected).toBe(true);
    // `residualNodes` is read by `opt-tnbc-adjuvant-capecitabine`; `checkpointEligibility` remains unread.
    expect(bad.unreadFacts.map(f => f.dimension)).toEqual(["checkpointEligibility"]);
  });

  it("agrees with the browser mirror on every model, for every dimension and for random people", () => {
    let n = 0;
    let seed = 7;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (const m of decisionModels) {
      const people: Situation[] = [m.situation, ...DIMENSION_NAMES.map(d => ({ ...m.situation, [d]: [DIMENSIONS[d][0]] }) as Situation)];
      for (let i = 0; i < 40; i++) {
        const p: Record<string, unknown> = { cancer: m.situation.cancer };
        for (const d of DIMENSION_NAMES) if (rand() < 0.06) p[d] = (DIMENSIONS[d] as readonly string[]).filter(() => rand() < 0.5).concat(DIMENSIONS[d][0]).filter((v, k, a) => a.indexOf(v) === k);
        people.push(p as Situation);
      }
      for (const p of people) {
        const full = unreadFactsFor(m, p, g.cancerParents).map(f => f.dimension);
        const lite = unreadDimensionsLite(m.options.map(o => optionSituations(o)), m.situation, p, g.cancerParents);
        expect(lite, `${m.id} ${JSON.stringify(p)}`).toEqual(full);
        n++;
      }
    }
    expect(n).toBeGreaterThan(decisionModels.length * 100);
  }, SLOW_MS);

  it("leaves eligibility, engine and browser alike, unchanged by any safety fact", () => {
    for (const m of decisionModels) {
      for (const o of m.options) {
        const branch = optionSituations(o)[0];
        const withFacts = { ...branch, renalFunction: ["crcl-under-30"], cardiacFunction: ["lvef-reduced"], baselineNeuropathy: ["grade-2-or-higher"], priorIld: ["history-of-ild"], specimenSource: ["plasma-ctdna-negative-tissue-untested"], pdl1Assay: ["sp263"] } as Situation;
        const engine = evaluateDecision(g, m, withFacts).map(({ eligibility, missingDimensions }) => ({ eligibility, missingDimensions }));
        expect(engine).toEqual(evaluateDecision(g, m, branch).map(({ eligibility, missingDimensions }) => ({ eligibility, missingDimensions })));
        expect(m.options.map(x => evaluateEligibilityLite(optionSituations(x), withFacts, g.cancerParents))).toEqual(engine);
      }
    }
  }, SLOW_MS);
});

describe("the board's invariants", () => {
  it("never excludes an option for a patient described only on the model's own dimensions", () => {
    for (const m of decisionModels) {
      for (const o of m.options) for (const branch of optionSituations(o)) {
        const b = tumorBoard(g, m, branch);
        expect(b.contraindicated, `${m.id} ${o.id}`).toEqual([]);
        expect(b.unreadFacts, `${m.id} ${o.id}`).toEqual([]);
        expect(b.topOptions).toEqual(b.strata[0] ?? []);
      }
    }
  }, SLOW_MS);

  it("names the excluded options a gate would act on, from the engine alone", () => {
    const m = model("rcc-treatment-decision");
    const alerts = contraindicationAlertsFor(g, m, P({ cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"], checkpointEligibility: ["ineligible"] }));
    expect(alerts.every(a => a.severity === "contraindicated" && a.gate === "checkpoint-ineligible")).toBe(true);
    expect(alerts.map(a => a.option).sort()).toEqual(["opt-rcc-1l-lenvatinib-pembrolizumab", "opt-rcc-1l-nivolumab-cabozantinib", "opt-rcc-1l-nivolumab-ipilimumab", "opt-rcc-1l-pembrolizumab-axitinib"]);
  });

  it("makes a trajectory step that gives a contraindicated option an error", () => {
    const step = { model: model("rcc-treatment-decision"), patient: P({ cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"] }), option: "opt-rcc-1l-nivolumab-ipilimumab" };
    expect(validateTrajectory(g, [step], []).valid).toBe(true);
    const t = validateTrajectory(g, [{ ...step, patient: P({ ...step.patient, checkpointEligibility: ["ineligible"] }) }], []);
    expect(t.valid).toBe(false);
    expect(t.issues.map(i => i.kind)).toContain("contraindicated");
  });
});

/*
 * The engine itself, not only the board (Wave 10A). Until then a stated checkpoint ineligibility reached only
 * `tumorBoard`: `evaluateDecision` and `compareOptions` still answered "applies" for nivolumab with ipilimumab, and a
 * measured creatinine clearance of 42 mL/min never challenged a nominal cisplatin-eligible flag. Now a contraindication
 * on an enrolment dimension is an ineligibility criterion of the evaluation, the board keeps reporting it as
 * contraindicated under the evidence's own verdict, and measured atoms and history reach `validatePlan` as
 * patient-specific issues.
 */
describe("safety in the engine", () => {
  const rcc = P({ cancer: "rcc", phase: ["metastatic-first-line"], rccHistology: ["clear-cell"] });
  const uro = P({ cancer: "urothelial", phase: ["metastatic-first-line"], platinumFitness: ["cisplatin"] });
  const row = (m: string, p: Situation, id: string, context?: EvaluationContext) => evaluateDecision(g, model(m), p, context).find(o => o.id === id)!;
  const issues = (m: string, p: Situation, id: string, context: EvaluationContext = {}) => validatePlan(g, model(m), p, [id], [], context).issues;
  const specific = (m: string, p: Situation, id: string, context: EvaluationContext) =>
    issues(m, p, id, context).filter(x => x.kind === "contraindication" || x.kind === "safety-warning").map(x => x.detail);

  it("rules a checkpoint inhibitor out in evaluateDecision and compareOptions, keeping the evidence's eligibility", () => {
    const blocked = ["opt-rcc-1l-nivolumab-ipilimumab", "opt-rcc-1l-nivolumab-cabozantinib", "opt-rcc-1l-pembrolizumab-axitinib", "opt-rcc-1l-lenvatinib-pembrolizumab"];
    const ineligible = P({ ...rcc, checkpointEligibility: ["ineligible"] });
    const rows = evaluateDecision(g, model("rcc-treatment-decision"), ineligible);
    const compared = compareOptions(g, model("rcc-treatment-decision"), ineligible).options;
    for (const id of blocked) {
      const r = rows.find(o => o.id === id)!;
      expect(r.eligibility).toBe("ineligible");
      expect(r.criteria.map(c => c.kind)).toContain("contraindication");
      expect(evidenceEligibility(r)).toBe("applies");
      expect(compared.find(o => o.id === id)!.eligibility).toBe("ineligible");
      expect(row("rcc-treatment-decision", P({ ...rcc, checkpointEligibility: ["eligible"] }), id).eligibility).toBe("applies");
      expect(validatePlan(g, model("rcc-treatment-decision"), ineligible, [id]).issues.some(x => x.kind === "contraindication" && x.severity === "error")).toBe(true);
    }
    // A model whose own options are written on the dimension decides it; the gate defers.
    const tnbc = P({ cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], pdl1Cps: ["10-or-more"], checkpointEligibility: ["ineligible"] });
    expect(evaluateDecision(g, model("metastatic-tnbc-sequencing-decision"), tnbc).flatMap(o => o.criteria).filter(c => c.kind === "contraindication")).toEqual([]);
  });

  it("excludes the darolutamide-docetaxel triplet in the engine for an unfit patient", () => {
    const base = P({ cancer: "prostate", prostateDiseaseState: ["mhspc"], metastaticVolume: ["high"] });
    expect(row("metastatic-prostate-decision", base, "mprost-triplet-darolutamide").eligibility).toBe("applies");
    expect(row("metastatic-prostate-decision", P({ ...base, treatmentFitness: ["not-fit"] }), "mprost-triplet-darolutamide").eligibility).toBe("ineligible");
    // Less fit is a warning only.
    expect(row("metastatic-prostate-decision", P({ ...base, treatmentFitness: ["less-fit"] }), "mprost-triplet-darolutamide").eligibility).toBe("applies");
  });

  it("lets measured cisplatin ineligibility outweigh a nominal cisplatin-eligible flag", () => {
    expect(row("urothelial-treatment-decision", uro, "uro-nivolumab-gc").eligibility).toBe("applies");
    for (const atoms of [{ creatinineClearanceMlMin: 42 }, { neuropathyGrade: 2 }, { hearingLossGrade: 2 }]) {
      const r = row("urothelial-treatment-decision", uro, "uro-nivolumab-gc", { atoms });
      expect(r.eligibility, JSON.stringify(atoms)).toBe("ineligible");
      expect(issues("urothelial-treatment-decision", uro, "uro-nivolumab-gc", { atoms }).some(x => x.severity === "error" && /cisplatin ineligible/.test(x.detail))).toBe(true);
      expect(row("urothelial-treatment-decision", uro, "uro-ev-pembrolizumab", { atoms }).eligibility).toBe("applies");
    }
    // At 60 mL/min, grade 1: nothing.
    expect(row("urothelial-treatment-decision", uro, "uro-nivolumab-gc", { atoms: { creatinineClearanceMlMin: 60, neuropathyGrade: 1, hearingLossGrade: 1 } }).eligibility).toBe("applies");
    // Where carboplatin may replace cisplatin the option stays, with the warning.
    const egfr = P({ cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"], nsclcHistology: ["non-squamous"] });
    expect(row("metastatic-nsclc-1l-decision", egfr, "opt-mnsclc-flaura2", { atoms: { creatinineClearanceMlMin: 42 } }).eligibility).toBe("applies");
    expect(specific("metastatic-nsclc-1l-decision", egfr, "opt-mnsclc-flaura2", { atoms: { creatinineClearanceMlMin: 42 } }).join()).toMatch(/only carboplatin/);
  });

  it("names a patient-specific caution for each measured toxicity, and none without the measurement", () => {
    const dlbcl = P({ cancer: "dlbcl", dlbclLine: ["first-line"], dlbclIpi: ["3-5"] });
    const egfr = P({ cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"] });
    const mcrpc = P({ cancer: "prostate", prostateDiseaseState: ["mcrpc"], priorArpi: ["given"], priorTaxane: ["given"], psmaPet: ["positive"] });
    const cases: [string, Situation, string, NonNullable<EvaluationContext["atoms"]>, RegExp, NonNullable<EvaluationContext["atoms"]>][] = [
      ["dlbcl-treatment-decision", dlbcl, "dlbcl-pola-r-chp", { lvefPercent: 35 }, /\(LVEF\) 35%/, { lvefPercent: 55 }],
      ["dlbcl-treatment-decision", dlbcl, "dlbcl-pola-r-chp", { priorDoxorubicinMgM2: 500 }, /cumulative anthracycline/, { priorDoxorubicinMgM2: 300 }],
      ["dlbcl-treatment-decision", dlbcl, "dlbcl-pola-r-chp", { neuropathyGrade: 2 }, /polatuzumab-vedotin.*neuropathy/, { neuropathyGrade: 1 }],
      ["metastatic-nsclc-1l-decision", egfr, "opt-mnsclc-osimertinib", { interstitialLungDisease: "active" }, /interstitial pneumonitis/, { interstitialLungDisease: "none" }],
      ["urothelial-treatment-decision", uro, "uro-ev-pembrolizumab", { neuropathyGrade: 2 }, /enfortumab-vedotin.*neuropathy/, { neuropathyGrade: 1 }],
      ["urothelial-treatment-decision", uro, "uro-nivolumab-gc", { platinumFreeMonths: 3 }, /platinum-free interval of 3 months/, { platinumFreeMonths: 9 }],
      ["metastatic-prostate-decision", mcrpc, "mprost-lu-psma-after-taxane", { priorLuPsmaCycles: 6 }, /six doses/, { priorLuPsmaCycles: 4 }],
      ["metastatic-prostate-decision", mcrpc, "mprost-lu-psma-after-taxane", { fdgPsmaDiscordance: "present" }, /FDG\/PSMA discordance/, { fdgPsmaDiscordance: "absent" }],
    ];
    for (const [m, p, id, atoms, re, below] of cases) {
      expect(specific(m, p, id, { atoms }).some(d => re.test(d)), `${id} ${JSON.stringify(atoms)}`).toBe(true);
      expect(specific(m, p, id, { atoms: below }), `${id} ${JSON.stringify(below)}`).toEqual([]);
      expect(specific(m, p, id, {})).toEqual([]);
    }
    // FDG/PSMA discordance projected from chart patientFacts also raises the Lu-PSMA safety caution (prostate-scans).
    const discordantFacts = { facts: { "finding:fdg-psma-discordant-disease": { values: ["yes"] } } };
    expect(specific("metastatic-prostate-decision", mcrpc, "mprost-lu-psma-after-taxane", { patientFacts: discordantFacts }).some(d => /FDG\/PSMA discordance/.test(d))).toBe(true);
    // An explicit atoms.fdgPsmaDiscordance = "absent" still overrides.
    expect(specific("metastatic-prostate-decision", mcrpc, "mprost-lu-psma-after-taxane", { atoms: { fdgPsmaDiscordance: "absent" }, patientFacts: discordantFacts })).toEqual([]);
  });

  it("puts a platinum-free interval under six months on the board and in the plan, through the backbones too (Wave 26A)", () => {
    const sensitive = P({ cancer: "platinum-sensitive-ovarian-cancer", priorParpInhibitor: ["exposed"] });
    const ovarian = model("ovarian-recurrent-decision");
    const board = (months: number, m = ovarian, p = sensitive) => contraindicationAlertsFor(g, m, p, undefined, { atoms: { platinumFreeMonths: months } })
      .filter(a => a.gate === "platinum-free-interval").map(a => [a.option, a.severity, a.dimension, a.drugs.join("+"), a.deferredToModel]);
    // Bevacizumab names no platinum; carboplatin is in both backbones its trials allowed.
    expect(board(5)).toContainEqual(["ovrec-bevacizumab-with-platinum", "warning", "platinumFreeMonths", "carboplatin", false]);
    expect(board(6)).toEqual([]);
    expect(specific("ovarian-recurrent-decision", sensitive, "ovrec-bevacizumab-with-platinum", { atoms: { platinumFreeMonths: 5 } }).join())
      .toMatch(/platinum-free interval of 5 months, under 6, and the backbones this option's trials allowed give carboplatin again/);
    // The option's own platinum is read first, with the words the plan always used.
    expect(board(3, model("urothelial-treatment-decision"), uro)).toContainEqual(["uro-nivolumab-gc", "warning", "platinumFreeMonths", "cisplatin", false]);
    expect(specific("urothelial-treatment-decision", uro, "uro-nivolumab-gc", { atoms: { platinumFreeMonths: 3 } }).join())
      .toMatch(/this option gives cisplatin again/);
  });

  it("cautions on frailty with an intensive myeloma regimen without excluding it", () => {
    const base = P({ cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["ineligible"], myelomaAge: ["71-79"] });
    const frail = P({ ...base, myelomaFrailty: ["frail"] });
    expect(row("myeloma-treatment-decision", frail, "mm-isa-vrd").eligibility).toBe("applies");
    expect(specific("myeloma-treatment-decision", frail, "mm-isa-vrd", {}).some(d => /frail/.test(d))).toBe(true);
    expect(specific("myeloma-treatment-decision", P({ ...base, myelomaFrailty: ["fit-or-intermediate"] }), "mm-isa-vrd", {})).toEqual([]);
  });

  it("warns on retreatment with the same drug or class within 12 months of its last dose, and not after", () => {
    const melanoma = P({ cancer: "melanoma", clinicalStage: ["IV"], phase: ["metastatic-first-line"], melanomaPrimary: ["cutaneous"], brafV600: ["wild-type"] });
    const egfr = P({ cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"] });
    const at = (drug: string, months: number): EvaluationContext => ({ priorLines: [{ drug, outcome: "completed" }], atoms: { monthsSinceLastDose: months } });
    expect(specific("melanoma-io-decision", melanoma, "opt-mel-first-nivolumab", at("pembrolizumab", 12)).join()).toMatch(/PD-1\/PD-L1 checkpoint inhibitor/);
    expect(specific("melanoma-io-decision", melanoma, "opt-mel-first-nivolumab", at("pembrolizumab", 13))).toEqual([]);
    expect(specific("metastatic-nsclc-1l-decision", egfr, "opt-mnsclc-osimertinib", at("osimertinib", 6)).join()).toMatch(/osimertinib.*the same drug/);
    // Another class is not a retreatment.
    expect(specific("metastatic-nsclc-1l-decision", egfr, "opt-mnsclc-osimertinib", at("pembrolizumab", 6))).toEqual([]);
  });

  it("withdraws a biomarker result its measurements contradict or cannot carry", () => {
    const dmmr = P({ cancer: "colorectal", primarySite: ["rectum"], clinicalStage: ["III"], phase: ["neoadjuvant"], mismatchRepair: ["deficient"] });
    expect(row("rectal-neoadjuvant-decision", dmmr, "rectal-dostarlimab").eligibility).toBe("applies");
    const discordant = { atoms: { mmrIhc: "deficient", msi: "stable" } };
    const r = row("rectal-neoadjuvant-decision", dmmr, "rectal-dostarlimab", discordant);
    expect([r.eligibility, ...r.missingDimensions]).toEqual(["undetermined", "mismatchRepair"]);
    expect(issues("rectal-neoadjuvant-decision", dmmr, "rectal-dostarlimab", discordant).find(x => x.kind === "eligibility-undetermined")?.detail).toMatch(/disagree; mismatch repair status is unknown/);
    expect(row("rectal-neoadjuvant-decision", dmmr, "rectal-dostarlimab", { atoms: { mmrIhc: "deficient", msi: "high" } }).eligibility).toBe("applies");

    const negative = P({ cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["50-or-more"], nsclcHistology: ["non-squamous"] });
    expect(row("metastatic-nsclc-1l-decision", negative, "opt-mnsclc-pembrolizumab").eligibility).toBe("applies");
    const plasma = row("metastatic-nsclc-1l-decision", negative, "opt-mnsclc-pembrolizumab", { atoms: { plasmaDriver: "negative", tissueDriver: "untested" } });
    expect([plasma.eligibility, ...plasma.missingDimensions]).toEqual(["undetermined", "driverAlteration"]);
    expect(row("metastatic-nsclc-1l-decision", negative, "opt-mnsclc-pembrolizumab", { atoms: { plasmaDriver: "negative", tissueDriver: "negative" } }).eligibility).toBe("applies");
  });
});

describe("universal clinical safety gates (Wave 11A)", () => {
  const WAVE_11A = ["hepaticFunction", "varicesBleedingRisk", "dpydStatus", "ugt1a1Genotype", "baselineQtc", "hbvStatus", "immuneHistory", "cyp3a4Comedication"] as const;
  const inside = (modelId: string, optionId: string) => optionSituations(model(modelId).options.find(o => o.id === optionId)!)[0];
  /** The gate's alert on an option with the fact stated, and none with it left open. */
  function fires(modelId: string, optionId: string, fact: Record<string, string[]>, gate: string, patient: Situation = inside(modelId, optionId)) {
    const m = model(modelId);
    const alert = contraindicationAlertsFor(g, m, P({ ...patient, ...fact })).find(a => a.option === optionId && a.gate === gate);
    expect(alert, `${gate} on ${optionId}`).toBeDefined();
    expect(contraindicationAlertsFor(g, m, patient).filter(a => a.option === optionId && a.gate === gate)).toEqual([]);
    return alert!;
  }

  it("are typed, scoped to every cancer, reserved with a reason, read by a gate and by no option", () => {
    const dead = dimensionLiveness(decisionModels.flatMap(m => m.options.map(o => o.appliesTo))).dead;
    for (const d of WAVE_11A) {
      expect(DIMENSION_META[d].cancers).toBe("all");
      expect(DIMENSION_META[d].reservedReason).toBeTruthy();
      expect(SAFETY_DIMENSIONS).toContain(d);
      expect(dead).toContain(d);
    }
  });

  it("hepatic function: a hold on an intensive regimen when severely impaired, a caution when moderately", () => {
    expect(fires("metastatic-prostate-decision", "mprost-triplet-darolutamide", { hepaticFunction: ["severely-impaired"] }, "hepatic-function").severity).toBe("hold");
    expect(fires("metastatic-prostate-decision", "mprost-triplet-darolutamide", { hepaticFunction: ["moderately-impaired"] }, "hepatic-function").severity).toBe("warning");
    expect(contraindicationAlertsFor(g, model("metastatic-prostate-decision"), P({ ...inside("metastatic-prostate-decision", "mprost-triplet-darolutamide"), hepaticFunction: ["adequate"] }))
      .filter(a => a.gate === "hepatic-function")).toEqual([]);
  });

  it("varices: holds bevacizumab when varices are unscreened or untreated, never when screened", () => {
    const patient = Object.fromEntries(Object.entries(inside("hcc-treatment-decision", "hcc-atezo-bev")).filter(([k]) => k !== "hccVarices")) as Situation;
    const a = fires("hcc-treatment-decision", "hcc-atezo-bev", { varicesBleedingRisk: ["unscreened"] }, "varices-bleeding", patient);
    expect(a.severity).toBe("hold");
    expect(a.drugs).toEqual(["bevacizumab"]);
    expect(contraindicationAlertsFor(g, model("hcc-treatment-decision"), P({ ...patient, varicesBleedingRisk: ["screened-and-managed"] })).filter(x => x.gate === "varices-bleeding")).toEqual([]);
  });

  it("DPYD: contraindicates a fluoropyrimidine for a poor metaboliser and cautions for an intermediate one", () => {
    const poor = fires("colon-adjuvant-decision", "opt-colon-capox-3m", { dpydStatus: ["poor-metaboliser"] }, "dpyd-deficiency");
    expect(poor.severity).toBe("contraindicated");
    expect(poor.drugs).toEqual(["capecitabine"]);
    expect(fires("colon-adjuvant-decision", "opt-colon-capox-3m", { dpydStatus: ["intermediate-metaboliser"] }, "dpyd-deficiency").severity).toBe("warning");
    // A regimen id expands into its drugs: nivolumab with FOLFOX or CAPOX in gastric cancer.
    expect(fires("gastric-gej-treatment-decision", "gge-nivolumab", { dpydStatus: ["poor-metaboliser"] }, "dpyd-deficiency").drugs).toEqual(expect.arrayContaining(["fluorouracil", "capecitabine"]));
  });

  it("UGT1A1*28 homozygosity: a caution on the SN-38 conjugate", () => {
    const a = fires("metastatic-hrpos-sequencing-decision", "mhrpos-sg-after-ribociclib", { ugt1a1Genotype: ["homozygous-28"] }, "ugt1a1-homozygous");
    expect(a.severity).toBe("warning");
    expect(a.drugs).toEqual(["sacituzumab-govitecan"]);
  });

  it("QT: holds ribociclib over 480 ms and cautions on osimertinib", () => {
    expect(fires("hr-positive-cdk46-adjuvant-decision", "opt-hrpos-ribociclib", { baselineQtc: ["qtc-over-480"] }, "qt-prolongation").severity).toBe("hold");
    expect(fires("nsclc-resected-adjuvant-decision", "opt-nsclc-osimertinib", { baselineQtc: ["qtc-over-480"] }, "qt-prolongation").severity).toBe("warning");
    expect(contraindicationAlertsFor(g, model("hr-positive-cdk46-adjuvant-decision"), P({ ...inside("hr-positive-cdk46-adjuvant-decision", "opt-hrpos-abemaciclib"), baselineQtc: ["qtc-over-480"] }))
      .filter(a => a.option === "opt-hrpos-abemaciclib" && a.gate === "qt-prolongation")).toEqual([]);
  });

  it("hepatitis B: holds an anti-CD20 antibody with current or resolved infection, cautions on chemotherapy with the surface antigen", () => {
    expect(fires("dlbcl-treatment-decision", "dlbcl-pola-r-chp", { hbvStatus: ["resolved-anti-hbc-positive"] }, "hbv-reactivation").severity).toBe("hold");
    expect(fires("dlbcl-treatment-decision", "dlbcl-pola-r-chp", { hbvStatus: ["hbsag-positive"] }, "hbv-reactivation").drugs).toEqual(["rituximab"]);
    const chemo = fires("biliary-tract-treatment-decision", "btc-gemcis", { hbvStatus: ["hbsag-positive"] }, "hbv-reactivation");
    expect(chemo.severity).toBe("warning");
    expect(contraindicationAlertsFor(g, model("dlbcl-treatment-decision"), P({ ...inside("dlbcl-treatment-decision", "dlbcl-pola-r-chp"), hbvStatus: ["on-antiviral-prophylaxis"] }))
      .filter(a => a.gate === "hbv-reactivation")).toEqual([]);
  });

  it("transplant or autoimmune disease: holds a checkpoint inhibitor", () => {
    const a = fires("melanoma-io-decision", "opt-mel-first-nivo-relatlimab", { immuneHistory: ["solid-organ-transplant"] }, "transplant-autoimmune");
    expect(a.severity).toBe("hold");
    expect(a.drugs).toEqual(expect.arrayContaining(["nivolumab", "relatlimab"]));
    expect(fires("gyn-cervical-decision", "gyn-cervical-pembrolizumab", { immuneHistory: ["active-autoimmune-disease"] }, "transplant-autoimmune").severity).toBe("hold");
  });

  it("CYP3A4: contraindicates lorlatinib with a strong inducer, holds venetoclax with a strong inhibitor, cautions otherwise", () => {
    expect(fires("metastatic-nsclc-1l-decision", "opt-mnsclc-lorlatinib", { cyp3a4Comedication: ["strong-inducer"] }, "drug-interaction-cyp3a4").severity).toBe("contraindicated");
    expect(fires("cll-treatment-decision", "cll-venetoclax-obinutuzumab", { cyp3a4Comedication: ["strong-inhibitor"] }, "drug-interaction-cyp3a4").severity).toBe("hold");
    expect(fires("metastatic-nsclc-1l-decision", "opt-mnsclc-lorlatinib", { cyp3a4Comedication: ["strong-inhibitor"] }, "drug-interaction-cyp3a4").severity).toBe("warning");
  });

  it("never fires on a fact left unmeasured, on any option of any model", () => {
    const ids = new Set(["hepatic-function", "varices-bleeding", "dpyd-deficiency", "ugt1a1-homozygous", "qt-prolongation", "hbv-reactivation", "transplant-autoimmune", "drug-interaction-cyp3a4"]);
    for (const m of decisionModels) for (const o of m.options) {
      const alerts = contraindicationAlertsFor(g, m, optionSituations(o)[0]);
      expect(alerts.filter(a => ids.has(a.gate)), `${m.id}/${o.id}`).toEqual([]);
    }
  }, SLOW_MS);

  it("leaves eligibility, engine and browser alike, unchanged by any of them", () => {
    const facts = { hepaticFunction: ["severely-impaired"], varicesBleedingRisk: ["unscreened"], dpydStatus: ["poor-metaboliser"], ugt1a1Genotype: ["homozygous-28"], baselineQtc: ["qtc-over-480"], hbvStatus: ["hbsag-positive"], immuneHistory: ["solid-organ-transplant"], cyp3a4Comedication: ["strong-inducer"] };
    for (const m of decisionModels) {
      for (const o of m.options) {
        const branch = optionSituations(o)[0];
        const withFacts = { ...branch, ...facts } as Situation;
        const engine = evaluateDecision(g, m, withFacts).map(({ eligibility, missingDimensions }) => ({ eligibility, missingDimensions }));
        expect(engine).toEqual(evaluateDecision(g, m, branch).map(({ eligibility, missingDimensions }) => ({ eligibility, missingDimensions })));
        expect(m.options.map(x => evaluateEligibilityLite(optionSituations(x), withFacts, g.cancerParents))).toEqual(engine);
      }
    }
  }, SLOW_MS);
});

describe("an indeterminate assay is no result (Wave 13A)", () => {
  const gbm = "glioblastoma-1l-decision";
  const older = P({ cancer: "glioblastoma", gbmSetting: ["initial"], gbmAgeGroup: ["65-or-older"], treatmentFitness: ["less-fit"], performanceStatus: ["2"] });
  const row = (p: Situation, id: string) => evaluateDecision(g, model(gbm), p).find(o => o.id === id)!;

  it("leaves the single-modality options undetermined on MGMT, and names it", () => {
    const indeterminate = P({ ...older, mgmtMethylation: ["indeterminate"] });
    for (const id of ["tmz-alone", "rt-alone"]) {
      const r = row(indeterminate, id);
      expect([r.eligibility, ...r.missingDimensions], id).toEqual(["undetermined", "mgmtMethylation"]);
      const issue = validatePlan(g, model(gbm), indeterminate, [id]).issues.find(x => x.kind === "eligibility-undetermined");
      expect(issue?.detail, id).toMatch(/MGMT methylation assay.*no result/);
    }
    // A definite result still decides them, each way.
    expect(row(P({ ...older, mgmtMethylation: ["methylated"] }), "tmz-alone").eligibility).toBe("applies");
    expect(row(P({ ...older, mgmtMethylation: ["methylated"] }), "rt-alone").eligibility).toBe("ineligible");
    expect(row(P({ ...older, mgmtMethylation: ["unmethylated"] }), "rt-alone").eligibility).toBe("applies");
    // The options MGMT does not decide are unchanged.
    expect(row(indeterminate, "short").eligibility).toBe(row(older, "short").eligibility);
  });

  it("keeps the value for an option whose own trial enrolled the indeterminate group", () => {
    const fit = P({ cancer: "glioblastoma", gbmSetting: ["initial"], treatmentFitness: ["fit"], mgmtMethylation: ["indeterminate"] });
    // CheckMate 548 randomised methylated or indeterminate tumours.
    expect(row(fit, "omit-nivolumab").eligibility).toBe("applies");
    expect(row(fit, "lomustine").eligibility).not.toBe("applies");
  });

  it("is withdrawn without measurements, never rewritten, and only when every stated value is indeterminate", () => {
    const indeterminate = P({ ...older, mgmtMethylation: ["indeterminate"] });
    const r = assayResolvedPatient(indeterminate, undefined);
    expect(r.patient.mgmtMethylation).toBeUndefined();
    expect(r.notes.map(n => n.dimension)).toEqual(["mgmtMethylation"]);
    const either = P({ ...older, mgmtMethylation: ["methylated", "indeterminate"] });
    expect(assayResolvedPatient(either, undefined)).toEqual({ patient: either, notes: [] });
    expect(assayResolvedPatient(older, undefined)).toEqual({ patient: older, notes: [] });
  });
});

describe("treatment before surgery, for a patient stated unresectable (Wave 13A)", () => {
  const adj = "nsclc-resected-adjuvant-decision";
  const preoperative = ["opt-nsclc-nivolumab", "opt-nsclc-pembrolizumab", "opt-nsclc-durvalumab"];
  const neo = P({ cancer: "nsclc", phase: ["neoadjuvant"], lungStage: ["IIIA"], driverAlteration: ["no-egfr-alk"], stagingEdition: ["ajcc-8"] });
  const rows = (p: Situation) => new Map(evaluateDecision(g, model(adj), p).map(o => [o.id, o]));

  it("rules the perioperative options out on the stated fact, keeping the evidence's own verdict", () => {
    for (const value of ["locally-advanced", "metastatic"]) {
      const p = P({ ...neo, resectability: [value] });
      const ev = rows(p);
      const b = tumorBoard(g, model(adj), p);
      for (const id of preoperative) {
        const r = ev.get(id)!;
        expect(r.eligibility, `${id} ${value}`).toBe("ineligible");
        expect(r.criteria.map(c => c.kind)).toContain("contraindication");
        expect(evidenceEligibility(r)).toBe(rows(neo).get(id)!.eligibility);
        expectExcluded(b, id, "contraindicated", "resectability");
      }
    }
  });

  it("leaves them as they were when resectable, borderline, open, or several values that include an operation", () => {
    const base = rows(neo);
    for (const r of [["resectable"], ["borderline"], ["resectable", "locally-advanced"]]) {
      const ev = rows(P({ ...neo, resectability: r }));
      for (const id of preoperative) expect(ev.get(id)!.eligibility, `${id} ${r}`).toBe(base.get(id)!.eligibility);
    }
    expect(base.get("opt-nsclc-durvalumab")!.eligibility).toBe("applies");
  });

  it("never fires on an option given after surgery, or in a model written on resectability", () => {
    const after = P({ cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], lungStage: ["II"], stagingEdition: ["ajcc-7"], driverAlteration: ["egfr-sensitizing"], resectability: ["locally-advanced"] });
    expect(contraindicationAlertsFor(g, model(adj), after).filter(a => a.gate === "preoperative-unresectable")).toEqual([]);
    for (const m of decisionModels.filter(x => readDimensions(x, g.cancerParents).has("resectability"))) {
      for (const o of m.options) for (const b of optionSituations(o)) {
        for (const value of ["locally-advanced", "metastatic"]) {
          const alerts = contraindicationAlertsFor(g, m, P({ ...b, resectability: [value] }));
          expect(alerts.filter(a => a.gate === "preoperative-unresectable"), `${m.id}/${o.id}`).toEqual([]);
        }
      }
    }
  }, SLOW_MS);
});

/*
 * Wave 14A. A sweep of every option of every model against every gate found regimen ids the gates could not see
 * through (FLOT, FOLFIRI, FOLFOXIRI, 7+3, CPX-351), drugs missing from their class (daunorubicin, zanidatamab,
 * sugemalimab, tislelizumab), the ILD fact read for three drug families only, and two false positives: trifluridine with
 * tipiracil barred for a DPD-deficient patient, and venetoclax held in AML with an azole, where the label gives a dose.
 */
describe("regimens, classes and labels (Wave 14A)", () => {
  const inside = (modelId: string, optionId: string) => optionSituations(model(modelId).options.find(o => o.id === optionId)!)[0];
  const alertsOn = (modelId: string, optionId: string, fact: Record<string, string[]>, patient: Situation = inside(modelId, optionId)) =>
    contraindicationAlertsFor(g, model(modelId), P({ ...patient, ...fact })).filter(a => a.option === optionId);
  /** The gate's alert on an option with the fact stated, and none with it left open. */
  function fires(modelId: string, optionId: string, fact: Record<string, string[]>, gate: string, patient: Situation = inside(modelId, optionId)) {
    const alert = alertsOn(modelId, optionId, fact, patient).find(a => a.gate === gate);
    expect(alert, `${gate} on ${optionId}`).toBeDefined();
    expect(alertsOn(modelId, optionId, {}, patient).filter(a => a.gate === gate)).toEqual([]);
    return alert!;
  }

  it("expands every regimen or combined formulation an option gives, into corpus drugs", () => {
    const corpus = graph();
    const isRegimen = (id: string) => /\b(?:regimen|formulation|fixed-dose combination)\b/i.test((corpus.get(id) as { modality?: string } | undefined)?.modality ?? "");
    const given = new Set(decisionModels.flatMap(m => m.options.flatMap(o => interventionDrugs(o.intervention))));
    const regimens = [...given].filter(isRegimen);
    expect(regimens.filter(r => !(r in REGIMEN_COMPONENTS)), "regimens no gate can see into").toEqual([]);
    for (const r of ["flot", "folfiri", "folfoxiri", "cytarabine-7-3", "cpx-351"]) expect(regimens).toContain(r);
    // Relatlimab has no record of its own: the corpus holds it only as the fixed-dose combination with nivolumab.
    for (const [r, parts] of Object.entries(REGIMEN_COMPONENTS)) {
      for (const d of parts) if (d !== "relatlimab") expect(corpus.get(d)?.kind, `${r}: ${d}`).toBe("drug");
    }
    // Each component list is the corpus record's own.
    expect(REGIMEN_COMPONENTS.flot).toEqual(["fluorouracil", "leucovorin", "oxaliplatin", "docetaxel"]);
    expect(REGIMEN_COMPONENTS.folfiri).toEqual(["fluorouracil", "leucovorin", "irinotecan"]);
    expect(REGIMEN_COMPONENTS["cpx-351"]).toEqual(["daunorubicin", "cytarabine"]);
    // Every multi-drug option names drugs the classes know: none is left with only a regimen id.
    for (const m of decisionModels) for (const o of m.options) {
      for (const d of interventionDrugs(o.intervention)) if (d in REGIMEN_COMPONENTS) expect(optionDrugs(o), `${m.id}/${o.id}`).toEqual(expect.arrayContaining([...REGIMEN_COMPONENTS[d]]));
    }
    expect(isIntensiveRegimen(optionDrugs(model("aml-mds-treatment-decision").options.find(o => o.id === "aml-liposomal-chemotherapy")!))).toBe(true);
  });

  it("puts the gates on the regimens' drugs: DPYD, UGT1A1, neuropathy and the ejection fraction", () => {
    for (const [m, o] of [["metastatic-colorectal-decision", "mcrc-raise"], ["metastatic-colorectal-decision", "mcrc-triplet"], ["gastric-gej-treatment-decision", "gge-flot"],
      ["gastric-gej-treatment-decision", "gge-durvalumab"], ["oesophageal-treatment-decision", "oes-flot"]] as const) {
      const a = fires(m, o, { dpydStatus: ["poor-metaboliser"] }, "dpyd-deficiency");
      expect([a.severity, ...a.drugs], o).toEqual(["contraindicated", "fluorouracil"]);
    }
    for (const o of ["mcrc-raise", "mcrc-triplet"]) expect(fires("metastatic-colorectal-decision", o, { ugt1a1Genotype: ["homozygous-28"] }, "ugt1a1-homozygous").drugs).toEqual(["irinotecan"]);
    expect(fires("gastric-gej-treatment-decision", "gge-flot", { baselineNeuropathy: ["grade-2-or-higher"] }, "neuropathy").drugs).toEqual(["oxaliplatin", "docetaxel"]);
    for (const o of ["aml-midostaurin-chemotherapy", "aml-quizartinib-chemotherapy", "aml-liposomal-chemotherapy"]) {
      const a = fires("aml-mds-treatment-decision", o, { cardiacFunction: ["lvef-reduced"] }, "cardiac-lvef");
      expect(a.severity, o).toBe("hold");
      expect(a.drugs, o).toContain("daunorubicin");
    }
    expect(ANTHRACYCLINES).toEqual(expect.arrayContaining(["daunorubicin", "idarubicin"]));
  });

  it("holds zanidatamab when the ejection fraction is reduced", () => {
    expect(HER2_DIRECTED).toContain("zanidatamab");
    const a = fires("biliary-tract-treatment-decision", "btc-zanidatamab", { cardiacFunction: ["lvef-reduced"] }, "cardiac-lvef");
    expect([a.severity, ...a.drugs]).toEqual(["hold", "zanidatamab"]);
  });

  it("counts sugemalimab and tislelizumab as checkpoint inhibitors", () => {
    for (const d of ["sugemalimab", "tislelizumab"]) expect(CHECKPOINT_INHIBITORS).toContain(d);
    expect(fires("nsclc-stage3-decision", "siii-gem", { checkpointEligibility: ["ineligible"] }, "checkpoint-ineligible").severity).toBe("contraindicated");
    expect(rowOf("nsclc-stage3-decision", P({ ...inside("nsclc-stage3-decision", "siii-gem"), checkpointEligibility: ["ineligible"] }), "siii-gem").eligibility).toBe("ineligible");
    for (const [m, o] of [["nsclc-stage3-decision", "siii-gem"], ["oesophageal-treatment-decision", "oes-tisle"]] as const) {
      expect(fires(m, o, { immuneHistory: ["solid-organ-transplant"] }, "transplant-autoimmune").severity, o).toBe("hold");
    }
    // oes-tisle is written on checkpointEligibility itself, so its own evidence rules it out, not a gate.
    const tisle = P({ ...inside("oesophageal-treatment-decision", "oes-tisle"), checkpointEligibility: ["ineligible"] });
    expect(rowOf("oesophageal-treatment-decision", tisle, "oes-tisle").eligibility).toBe("ineligible");
  });

  it("reads a history of ILD for every drug whose label warns of pneumonitis, once", () => {
    for (const d of ["osimertinib", "abemaciclib", "palbociclib", "ribociclib", "alpelisib", "gemcitabine"]) expect(ILD_LABELLED).toContain(d);
    const cases: [string, string, string][] = [
      ["testicular-gct-decision", "tgct-bep-three-cycles", "bleomycin"],
      ["metastatic-nsclc-1l-decision", "opt-mnsclc-osimertinib", "osimertinib"], ["hr-positive-cdk46-adjuvant-decision", "opt-hrpos-abemaciclib", "abemaciclib"],
      ["metastatic-hrpos-sequencing-decision", "mhrpos-alpelisib-after-ribociclib", "alpelisib"], ["biliary-tract-treatment-decision", "btc-gemcis", "gemcitabine"],
    ];
    for (const [m, o, drug] of cases) {
      const a = fires(m, o, { priorIld: ["history-of-ild"] }, "ild-labelled");
      expect([a.severity, ...a.drugs], o).toEqual(["warning", drug]);
      expect(alertsOn(m, o, { priorIld: ["none"] }).filter(x => x.gate === "ild-labelled")).toEqual([]);
    }
    // A drug with no such warning draws nothing.
    expect(alertsOn("hr-positive-cdk46-adjuvant-decision", "opt-hrpos-endocrine-alone", { priorIld: ["history-of-ild"] }).filter(x => x.gate === "ild-labelled")).toEqual([]);
    // The measured atom and the stated fact are one fact: the plan says it once.
    const egfr = P({ cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-first-line"], driverAlteration: ["egfr-sensitizing"] });
    const ild = (p: Situation, atoms: EvaluationContext["atoms"]) => validatePlan(g, model("metastatic-nsclc-1l-decision"), p, ["opt-mnsclc-osimertinib"], [], { atoms }).issues
      .filter(x => (x.kind === "contraindication" || x.kind === "safety-warning") && /interstitial|priorIld/.test(x.detail));
    expect(ild(P({ ...egfr, priorIld: ["history-of-ild"] }), { interstitialLungDisease: "history" })).toHaveLength(1);
    expect(ild(egfr, { interstitialLungDisease: "history" }).map(x => x.severity)).toEqual(["warning"]);
    expect(ild(egfr, { interstitialLungDisease: "active" }).map(x => x.severity)).toEqual(["error"]);
    expect(specificDetails("hr-positive-cdk46-adjuvant-decision", inside("hr-positive-cdk46-adjuvant-decision", "opt-hrpos-abemaciclib"), "opt-hrpos-abemaciclib", { interstitialLungDisease: "active" }).join()).toMatch(/abemaciclib.*pulmonary review/);
  });

  it("warns on bleomycin in BEP, keeps EP separate and respects measured cisplatin ineligibility", () => {
    const id = "testicular-gct-decision", bep = "tgct-bep-three-cycles";
    const low = fires(id, bep, { renalFunction: ["crcl-under-30"] }, "bleomycin-renal");
    expect(low).toMatchObject({ drugs: ["bleomycin"], severity: "warning" });
    expect(low.basis).toContain("pulmonary fibrosis");
    expect(alertsOn(id, "tgct-ep-four-cycles", { renalFunction: ["crcl-under-30"], priorIld: ["history-of-ild"] })
      .some(a => a.drugs.includes("bleomycin"))).toBe(false);
    const measured = evaluateDecision(g, model(id), inside(id, bep), { atoms: { creatinineClearanceMlMin: 49 } });
    expect(measured.find(o => o.id === bep)).toMatchObject({ eligibility: "ineligible" });
  });

  it("resolves the bleomycin precaution at 50 mL/min in ABVD without a competing cisplatin exclusion", () => {
    const id = "hodgkin-lymphoma-decision", abvd = "chl-abvd";
    const patient = inside(id, abvd);
    const warnings = (creatinineClearanceMlMin: number, renalFunction?: Situation["renalFunction"]) =>
      contraindicationAlertsFor(g, model(id), { ...patient, renalFunction }, undefined, { atoms: { creatinineClearanceMlMin } })
        .filter(a => a.option === abvd && a.gate === "bleomycin-renal");
    expect(fires(id, abvd, { renalFunction: ["crcl-30-to-59"] }, "bleomycin-renal").severity).toBe("warning");
    expect(warnings(49)).toHaveLength(1);
    expect(warnings(49, ["crcl-30-to-59"])).toHaveLength(1);
    expect(warnings(50, ["crcl-30-to-59"])).toEqual([]);
    expect(contextSafetyFindings(["bleomycin"], patient, { atoms: { interstitialLungDisease: "active" } }))
      .toMatchObject([{ gate: "ild-measured", severity: "hold" }]);
  });

  it("prompts for mesna even with normal renal function and flags extra ifosfamide risks with impairment", () => {
    const id = "testicular-gct-decision", tip = "tgct-tip-second-line";
    const risk = fires(id, tip, { renalFunction: ["crcl-under-30"] }, "ifosfamide-renal");
    expect(risk).toMatchObject({ drugs: ["ifosfamide"], severity: "warning" });
    expect(risk.basis).toContain("encephalopathy");
    const prompts = (option: string) => validatePlan(g, model(id), {
      ...inside(id, option), renalFunction: ["crcl-60-or-higher"],
    }, [option]).issues.filter(i => i.detail.includes("mesna"));
    expect(prompts(tip)).toMatchObject([{ severity: "warning", detail: expect.stringContaining("haemorrhagic cystitis") }]);
    expect(prompts("tgct-bep-three-cycles")).toEqual([]);
  });

  it("holds capecitabine below a creatinine clearance of 30, and cautions between 30 and 59", () => {
    const hold = fires("colon-adjuvant-decision", "opt-colon-capox-3m", { renalFunction: ["crcl-under-30"] }, "capecitabine-renal");
    expect([hold.severity, ...hold.drugs]).toEqual(["hold", "capecitabine"]);
    expect(hold.basis).toMatch(/section 4\.3/);
    expect(fires("colon-adjuvant-decision", "opt-colon-capox-3m", { renalFunction: ["crcl-30-to-59"] }, "capecitabine-renal").severity).toBe("warning");
    // One alert per gate: below 30, the hold speaks and the caution does not repeat it.
    expect(alertsOn("colon-adjuvant-decision", "opt-colon-capox-3m", { renalFunction: ["crcl-under-30"] }).filter(a => a.gate === "capecitabine-renal")).toHaveLength(1);
    // Where infusional fluorouracil may replace it, the option stays, with the caution.
    const either = fires("rectal-neoadjuvant-decision", "rectal-short-course", { renalFunction: ["crcl-under-30"] }, "capecitabine-renal");
    expect(either.severity).toBe("warning");
    expect(either.detail).toMatch(/fluorouracil/);
    expect(alertsOn("colon-adjuvant-decision", "opt-colon-capox-3m", { renalFunction: ["crcl-60-or-higher"] }).filter(a => a.gate === "capecitabine-renal")).toEqual([]);
    expect(alertsOn("colon-adjuvant-decision", "opt-colon-capox-3m", { renalFunction: ["crcl-60-or-higher", "crcl-under-30"] }).filter(a => a.gate === "capecitabine-renal")).toEqual([]);
  });

  it("does not bar trifluridine with tipiracil for a DPD-deficient patient: DPD does not clear it", () => {
    expect(FLUOROPYRIMIDINES).not.toContain("trifluridine-tipiracil");
    const sunlight = inside("metastatic-colorectal-decision", "mcrc-sunlight");
    expect(optionDrugs(model("metastatic-colorectal-decision").options.find(o => o.id === "mcrc-sunlight")!)).toContain("trifluridine-tipiracil");
    expect(alertsOn("metastatic-colorectal-decision", "mcrc-sunlight", { dpydStatus: ["poor-metaboliser"] }, sunlight).filter(a => a.gate === "dpyd-deficiency")).toEqual([]);
    const b = tumorBoard(g, model("metastatic-colorectal-decision"), P({ ...sunlight, dpydStatus: ["poor-metaboliser"] }));
    expect(b.contraindicated.map(c => c.option)).not.toContain("mcrc-sunlight");
  });

  it("holds venetoclax with a strong CYP3A inhibitor in CLL, and gives the label's reduced dose in AML", () => {
    const cll = fires("cll-treatment-decision", "cll-venetoclax-obinutuzumab", { cyp3a4Comedication: ["strong-inhibitor"] }, "drug-interaction-cyp3a4");
    expect(cll.severity).toBe("hold");
    expect(cll.detail).toMatch(/CLL\/SLL/);
    for (const o of ["aml-venetoclax-azacitidine-unfit", "aml-venetoclax-low-dose-cytarabine"]) {
      const aml = fires("aml-mds-treatment-decision", o, { cyp3a4Comedication: ["strong-inhibitor"] }, "drug-interaction-cyp3a4");
      expect(aml.severity, o).toBe("warning");
      expect(aml.detail, o).toMatch(/70 mg with posaconazole or 100 mg/);
      const p = P({ ...inside("aml-mds-treatment-decision", o), cyp3a4Comedication: ["strong-inhibitor"] });
      const issues = validatePlan(g, model("aml-mds-treatment-decision"), p, [o]).issues.filter(x => /venetoclax/.test(x.detail) && /CYP3A|cyp3a4/i.test(x.detail));
      expect(issues.map(x => [x.kind, x.severity]), o).toEqual([["safety-warning", "warning"]]);
      expect(tumorBoard(g, model("aml-mds-treatment-decision"), p).contraindicated.map(c => c.option)).not.toContain(o);
    }
  });
});

const rowOf = (m: string, p: Situation, id: string) => evaluateDecision(g, model(m), p).find(o => o.id === id)!;
const specificDetails = (m: string, p: Situation, id: string, atoms: NonNullable<EvaluationContext["atoms"]>) =>
  validatePlan(g, model(m), p, [id], [], { atoms }).issues.filter(x => x.kind === "contraindication" || x.kind === "safety-warning").map(x => x.detail);

/*
 * Wave 15A. The QT and CYP3A4 gates read the interaction table instead of shorter lists of their own, the hepatitis B
 * gates cover every drug whose label names reactivation and, by the ASCO opinion, any systemic therapy, the plasma
 * tissue reflex covers colorectal RAS, BRAF and mismatch repair and FLT3 in AML, and a strategy that names its drugs
 * (BrECADD, BEACOPP, ABVD, cabozantinib or vandetanib) shows them to the gates.
 */
describe("interaction table, hepatitis B, plasma reflex and strategies (Wave 15A)", () => {
  const find = (option: string) => {
    for (const m of decisionModels) {
      const o = m.options.find(x => x.id === option);
      if (o) return { m, o, patient: optionSituations(o)[0] };
    }
    throw new Error(`no option ${option}`);
  };
  const alerts = (option: string, fact: Record<string, string[]>) => {
    const { m, patient } = find(option);
    return contraindicationAlertsFor(g, m, P({ ...patient, ...fact })).filter(a => a.option === option);
  };

  it("derives the QT and CYP3A4 drug lists from the interaction table, keeping each direction a label gives", () => {
    for (const a of agents) {
      expect(QT_PROLONGING.includes(a.id), a.id).toBe(!!a.props.qt);
      if (a.props.cyp3a4Substrate) {
        expect(CYP3A4_SUBSTRATES, a.id).toContain(a.id);
        expect(CYP3A4_INHIBITOR_TARGETS, a.id).toContain(a.id);
        expect(CYP3A4_INDUCER_TARGETS, a.id).toContain(a.id);
      }
    }
    for (const inducerOnly of ["vandetanib", "fruquintinib"]) {
      expect(CYP3A4_INDUCER_TARGETS).toContain(inducerOnly);
      expect(CYP3A4_INHIBITOR_TARGETS).not.toContain(inducerOnly);
    }
    for (const d of QT_START_THRESHOLD) expect(QT_MONITORED).not.toContain(d);
    // Drugs gated before the table held them stay gated.
    expect(QT_PROLONGING).toEqual(expect.arrayContaining(["arsenic-trioxide", "mobocertinib"]));
    expect(CYP3A4_SUBSTRATES).toContain("futibatinib");
  });

  it("carries the table's label guidance and source into the alert", () => {
    const [a] = alerts("opt-mnsclc-osimertinib", { cyp3a4Comedication: ["strong-inducer"] }).filter(x => x.gate === "drug-interaction-cyp3a4");
    expect(a.detail).toMatch(/160 mg/);
    expect(a.detail).toMatch(/dailymed/);
  });

  it("sees vandetanib in the cabozantinib-or-vandetanib strategy, and warns rather than holds because cabozantinib may be given", () => {
    const option = "thy-cabozantinib-or-vandetanib";
    expect(optionDrugs(find(option).o)).toEqual(expect.arrayContaining(["cabozantinib", "vandetanib"]));
    const qt = alerts(option, { baselineQtc: ["qtc-over-480"] }).find(x => x.gate === "qt-prolongation")!;
    expect(qt.drugs).toEqual(["vandetanib"]);
    expect(qt.severity).toBe("warning");
    expect(qt.detail).toMatch(/cabozantinib in place of vandetanib/);
    expect(qt.detail).toMatch(/450 ms/);
    expect(alerts(option, { cyp3a4Comedication: ["strong-inducer"] }).find(x => x.gate === "drug-interaction-cyp3a4")?.drugs.sort()).toEqual(["cabozantinib", "vandetanib"]);
    expect(alerts(option, { cyp3a4Comedication: ["strong-inhibitor"] }).find(x => x.gate === "drug-interaction-cyp3a4")?.drugs).toEqual(["cabozantinib"]);
  });

  it("shows the gates the drugs of BrECADD, escalated BEACOPP and ABVD", () => {
    for (const option of ["chl-brecadd", "chl-beacopp", "chl-short-combined"]) {
      const drugs = optionDrugs(find(option).o);
      expect(drugs, option).toContain("doxorubicin");
      expect(alerts(option, { cardiacFunction: ["lvef-reduced"] }).find(x => x.gate === "cardiac-lvef")?.severity, option).toBe("hold");
      expect(isIntensiveRegimen(drugs), option).toBe(true);
    }
    expect(optionDrugs(find("chl-brecadd").o)).toContain("brentuximab-vedotin");
    expect(optionDrugs(find("chl-beacopp").o)).toContain("vincristine");
    expect(alerts("chl-beacopp", { baselineNeuropathy: ["grade-2-or-higher"] }).find(x => x.gate === "neuropathy")?.drugs).toEqual(["vincristine"]);
  });

  it("lists each strategy's drugs as corpus drugs, word for word in the browser mirror", () => {
    const corpus = graph();
    expect(STRATEGY_COMPONENTS_LITE).toEqual(STRATEGY_COMPONENTS);
    for (const [s, parts] of Object.entries(STRATEGY_COMPONENTS)) for (const d of parts) expect(corpus.get(d)?.kind, `${s}: ${d}`).toBe("drug");
    expect(STRATEGY_COMPONENTS["two-cycles-abvd"]).toEqual(["doxorubicin", "bleomycin", "vinblastine", "dacarbazine"]);
  });

  it("alerts on hepatitis B reactivation for every serology the labels and the ASCO opinion name", () => {
    for (const option of ["dlbcl-axi-cel-second-line", "dlbcl-epcoritamab-third-line", "cll-acalabrutinib-alone", "mm-d-rd", "hcc-atezo-bev", "hcc-lenvatinib"]) {
      for (const value of ["hbsag-positive", "resolved-anti-hbc-positive"]) {
        const hbv = alerts(option, { hbvStatus: [value] }).filter(x => x.gate === "hbv-reactivation");
        expect(hbv, `${option} ${value}`).toHaveLength(1);
        expect(hbv[0].severity, `${option} ${value}`).toBe("warning");
      }
      for (const value of ["not-infected", "on-antiviral-prophylaxis"]) {
        expect(alerts(option, { hbvStatus: [value] }).filter(x => x.gate === "hbv-reactivation"), `${option} ${value}`).toEqual([]);
      }
    }
    expect(alerts("dlbcl-axi-cel-second-line", { hbvStatus: ["resolved-anti-hbc-positive"] }).find(x => x.gate === "hbv-reactivation")?.basis).toMatch(/CAR T-cell/);
    expect(alerts("hcc-lenvatinib", { hbvStatus: ["resolved-anti-hbc-positive"] }).find(x => x.gate === "hbv-reactivation")?.basis).toMatch(/alanine aminotransferase/);
    expect(alerts("hcc-lenvatinib", { hbvStatus: ["hbsag-positive"] }).find(x => x.gate === "hbv-reactivation")?.basis).toMatch(/prophylaxis/);
    // Hormonal treatment alone is not a reactivation risk; an anti-CD20 antibody keeps its hold.
    expect(alerts("bsurv-tamoxifen", { hbvStatus: ["hbsag-positive"] }).filter(x => x.gate === "hbv-reactivation")).toEqual([]);
    expect(alerts("dlbcl-r-chop", { hbvStatus: ["resolved-anti-hbc-positive"] }).filter(x => x.gate === "hbv-reactivation").map(x => [x.severity, x.drugs])).toEqual([["hold", ["rituximab"]]]);
  });

  it("asks for tissue behind a plasma-negative RAS, BRAF, mismatch repair or FLT3 result, and not behind a tissue result", () => {
    const plasma = { specimenSource: ["plasma-ctdna-negative-tissue-untested"] };
    for (const [option, dimension] of [["mcrc-panitumumab", "rasStatus"], ["mcrc-panitumumab", "brafStatus"], ["mcrc-panitumumab", "mismatchRepair"], ["aml-venetoclax-azacitidine-fit", "flt3Status"]] as const) {
      const reflex = alerts(option, plasma).filter(a => a.gate === "plasma-ctdna-negative" && a.detail.includes(dimension));
      expect(reflex, `${option} ${dimension}`).toHaveLength(1);
      expect(reflex[0].basis).toMatch(/tissue/);
      expect(alerts(option, { specimenSource: ["tissue"] }).filter(a => a.gate === "plasma-ctdna-negative"), option).toEqual([]);
    }
    expect(alerts("aml-venetoclax-azacitidine-fit", plasma).find(a => a.detail.includes("flt3Status"))?.detail).toMatch(/bone marrow or blood/);
    // The measured plasmaDriver atom still withdraws only the driver dimensions.
    const crc = find("mcrc-panitumumab").patient;
    expect(assayResolvedPatient(crc, { plasmaDriver: "negative", tissueDriver: "untested" }).patient.rasStatus).toEqual(["wild-type"]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Wave 16A: reproductive gates on the board, hidden chemotherapy backbones, and pemetrexed below its renal floor
// ---------------------------------------------------------------------------------------------------------------------

/** The one model and option of an option id, with a patient in the option's first branch. */
function boardFixture(id: string, extra: Record<string, unknown> = {}) {
  const m = decisionModels.find(x => x.options.some(o => o.id === id));
  if (!m) throw new Error(`no option ${id}`);
  const o = m.options.find(x => x.id === id)!;
  const patient = P({ ...optionSituations(o)[0], ...extra });
  return { m, o, patient, board: compareOptionsForBoard(g, m, patient, o.requiresPrior.length ? { priorDrugs: o.requiresPrior } : {}) };
}
const boardRow = (f: ReturnType<typeof boardFixture>) => f.board.options.find(x => x.id === f.o.id)!;

describe("Wave 16A: pregnancy and CYP2D6 reach the board", () => {
  it("holds lenalidomide as contraindicated in pregnancy and tamoxifen on hold, and says nothing when not pregnant", () => {
    const len = boardFixture("mm-d-rd", { pregnancyStatus: ["pregnant"] });
    const c = len.board.contraindicated.find(x => x.option === "mm-d-rd")!;
    expect(c.severity).toBe("contraindicated");
    expect(c.reasons.map(r => r.gate)).toContain("pregnancy-contraindicated");
    expect(c.reasons.find(r => r.gate === "pregnancy-contraindicated")!.drugs).toContain("lenalidomide");
    const tam = boardFixture("bsurv-tamoxifen", { pregnancyStatus: ["pregnant"] });
    expect(tam.board.contraindicated.find(x => x.option === "bsurv-tamoxifen")).toMatchObject({ severity: "hold" });
    expect(boardRow(tam).safety.map(a => a.gate)).toContain("pregnancy-fetal-harm");
    for (const id of ["mm-d-rd", "bsurv-tamoxifen"]) {
      const f = boardFixture(id, { pregnancyStatus: ["not-pregnant"] });
      expect(boardRow(f).safety.filter(a => a.dimension === "pregnancyStatus"), id).toEqual([]);
      // Pregnancy is board-only: the evidence's own eligibility does not move.
      expect(evaluateDecision(g, f.m, f.patient).find(e => e.id === id)!.eligibility, id)
        .toBe(evaluateDecision(g, f.m, P({ ...f.patient, pregnancyStatus: ["pregnant"] })).find(e => e.id === id)!.eligibility);
    }
  });

  it("warns, never holds, for tamoxifen with a strong or moderate CYP2D6 inhibitor, and is silent for a weak one", () => {
    for (const v of ["strong-inhibitor", "moderate-inhibitor"]) {
      const f = boardFixture("bsurv-tamoxifen", { cyp2d6Comedication: [v] });
      const a = boardRow(f).safety.find(x => x.gate === "cyp2d6-tamoxifen");
      expect(a, v).toMatchObject({ severity: "warning", dimension: "cyp2d6Comedication", drugs: ["tamoxifen"] });
      expect(a!.basis).toMatch(/CPIC/);
      expect(f.board.contraindicated.map(x => x.option)).not.toContain("bsurv-tamoxifen");
    }
    expect(boardRow(boardFixture("bsurv-tamoxifen", { cyp2d6Comedication: ["weak-inhibitor"] })).safety).toEqual([]);
  });

  it("prompts a fertility discussion before gonadotoxic lymphoma treatment, and not when fertility does not apply", () => {
    for (const id of ["dlbcl-r-chop", "chl-abvd"]) {
      const prompt = boardRow(boardFixture(id)).counselling;
      expect(prompt, id).toHaveLength(1);
      expect(prompt[0].detail).toMatch(/fertility preservation/);
      expect(prompt[0].sources[0].url).toMatch(/nice\.org\.uk\/guidance\/ng257/);
      expect(boardRow(boardFixture(id, { fertilityGoal: ["not-applicable"] })).counselling, id).toEqual([]);
    }
  });

  it("prompts fertility counselling for co-administered backbones and transplant conditioning drugs (Audit 10 S1)", () => {
    for (const [id, expectedDrugs] of [
      ["mcl-triangle-transplant-control", ["cyclophosphamide", "doxorubicin", "vincristine", "cisplatin"]],
      ["tcl-nlg", ["cyclophosphamide", "doxorubicin", "vincristine"]],
      ["bone-sarcoma-bumel", ["busulfan", "melphalan"]],
      ["fl-obinutuzumab-chemo", ["bendamustine", "cyclophosphamide", "doxorubicin", "vincristine"]],
    ] as const) {
      const prompt = boardRow(boardFixture(id)).counselling;
      expect(prompt, id).toHaveLength(1);
      expect(prompt[0].drugs, id).toEqual(expect.arrayContaining([...expectedDrugs]));
      expect(prompt[0].detail, id).toMatch(/fertility preservation/);
      expect(boardRow(boardFixture(id, { fertilityGoal: ["not-applicable"] })).counselling, id).toEqual([]);
    }
  });
});

describe("Wave 16A: hidden chemotherapy backbones (coAdministered)", () => {
  const declared = decisionModels.flatMap(m => m.options.filter(o => o.coAdministered).map(o => ({ m, o })));

  it("declares the backbones of the options whose drug list omitted the trial's chemotherapy, as corpus drugs", () => {
    expect(declared.map(x => x.o.id).sort()).toEqual([
      "all-blina-consolidation", "all-chemo-consolidation", "all-chemo-relapse", "all-imatinib-chemo", "all-nelarabine-adult", "all-nelarabine-young", "all-no-nelarabine-young", "all-ponatinib-chemo",
      "bsurv-goserelin", "fl-obinutuzumab-chemo", "fl-rituximab-chemo", "gyn-cervical-pembrolizumab", "hcc-tace-durva", "hcc-tace-durva-bev",
      "mcl-triangle-ibrutinib-no-transplant", "mcl-triangle-ibrutinib-transplant", "mcl-triangle-transplant-control",
      "mcrc-doublet-bev", "mcrc-post-raf-chemo", "meso-durvalumab", "meso-no-surgery", "meso-pembro-epi", "meso-pembro-non", "meso-surgery",
      "mprost-adt-abiraterone", "mtnbc-pembro-chemo", "nsclc-early-radical-crt", "oes-tisle", "opt-colon-doublet-6m", "opt-colon-dynamic", "opt-nsclc-durvalumab", "opt-nsclc-nivolumab", "opt-nsclc-pembrolizumab",
      "ovrec-bevacizumab-with-chemotherapy", "ovrec-bevacizumab-with-platinum", "ovrec-secondary-cytoreductive-surgery", "panc-local-combination",
      "pcnsl-low-dose", "pcnsl-omit-wbrt", "pcnsl-r-mbvp", "pscc-hercules",
      "rectal-after-crt", "rectal-standard", "sclc-durvalumab-induction", "sclc-investigator-choice-chemotherapy", "siii-early", "tcl-nlg", "tcl-skin-choice", "um-investigators-choice",
    ]);
    const corpus = graph();
    const unknown = declared.flatMap(({ o }) => o.coAdministered!.flat().filter(d => corpus.get(d)?.kind !== "drug").map(d => `${o.id}: ${d}`));
    expect(unknown).toEqual([]);
  });

  it("screens prednisone with abiraterone and leaves enzalutamide alone", () => {
    const options = model("metastatic-prostate-decision").options;
    expect(safetyRegimens(options.find(o => o.id === "mprost-adt-abiraterone")!)).toEqual([["abiraterone", "prednisone"]]);
    expect(safetyRegimens(options.find(o => o.id === "mprost-adt-enzalutamide")!)).toEqual([["enzalutamide"]]);
  });

  it("reads one regimen per backbone for the gates, and leaves optionDrugs and rechallenge to the option's own drugs", () => {
    const { o, m } = declared.find(x => x.o.id === "mtnbc-pembro-chemo")!;
    expect(optionDrugs(o)).toEqual(["pembrolizumab"]);
    expect(safetyRegimens(o)).toEqual([["pembrolizumab", "nab-paclitaxel"], ["pembrolizumab", "paclitaxel"], ["pembrolizumab", "gemcitabine", "carboplatin"]]);
    for (const x of decisionModels.flatMap(mm => mm.options.filter(oo => !oo.coAdministered))) expect(safetyRegimens(x)).toEqual([optionDrugs(x)]);
    const { coAdministered: _backbone, ...bare } = o;
    expect(rechallengeWarnings(g, m, o, ["paclitaxel", "carboplatin"])).toEqual(rechallengeWarnings(g, m, bare, ["paclitaxel", "carboplatin"]));
  });

  it("warns and names the alternatives when a different backbone avoids the finding", () => {
    const neuro = boardFixture("mtnbc-pembro-chemo", { baselineNeuropathy: ["grade-2-or-higher"] });
    const a = boardRow(neuro).safety.find(x => x.gate === "neuropathy")!;
    expect(a).toMatchObject({ severity: "warning", drugs: ["nab-paclitaxel", "paclitaxel"] });
    expect(a.detail).toMatch(/drug list does not name/);
    expect(a.detail).toMatch(/also allowed gemcitabine with carboplatin/);
    const renal = boardRow(boardFixture("opt-nsclc-nivolumab", { renalFunction: ["crcl-under-30"] })).safety;
    expect(renal.find(x => x.gate === "cisplatin-renal")).toMatchObject({ severity: "warning", drugs: ["cisplatin"] });
    expect(renal.find(x => x.gate === "pemetrexed-renal")).toMatchObject({ severity: "warning", drugs: ["pemetrexed"] });
    expect(renal.find(x => x.gate === "cisplatin-renal")!.detail).toMatch(/would be contraindicated/);
    const mandatory = boardRow(boardFixture("opt-nsclc-pembrolizumab", { renalFunction: ["crcl-under-30"] })).safety;
    expect(mandatory.find(x => x.gate === "cisplatin-renal")?.severity).toBe("contraindicated");
    expect(mandatory.find(x => x.gate === "pemetrexed-renal")?.severity).toBe("warning");
    // A substitutable drug must not block the entire option. Every drug contraindication
    // that does block it must be independently supported by each alternative.
    for (const { o } of declared) {
      for (const extra of [{ treatmentFitness: ["not-fit"] }, { renalFunction: ["crcl-under-30"] }, { hbvStatus: ["hbsag-positive"] }]) {
        const f = boardFixture(o.id, extra);
        for (const a of boardRow(f).safety.filter(x => !x.drugs.some(d => optionDrugs(o).includes(d)))) {
          const gate = SAFETY_GATES.find(g => g.id === a.gate && g.basis === a.basis);
          const levels = safetyRegimens(o).map(r => gate?.match(r, { cancer: f.patient.cancer, values: a.values })?.severity);
          const blocked = a.kind === "contraindication" && !a.deferredToModel &&
            levels.every(level => level === "hold" || level === "contraindicated");
          expect(a.severity !== "warning", `${o.id} ${a.gate}`).toBe(blocked);
        }
      }
    }
  });

  it("blocks complete DPD deficiency on every allowed doublet, but warns if exposure is optional", () => {
    const id = "mcrc-doublet-bev";
    const f = boardFixture(id, { dpydStatus: ["poor-metaboliser"] });
    expect(ranked(f.board)).not.toContain(id);
    expect(f.board.contraindicated.find(c => c.option === id)).toMatchObject({ severity: "contraindicated" });
    expect(boardRow(f).safety).toContainEqual(expect.objectContaining({ gate: "dpyd-deficiency", drugs: ["fluorouracil"], severity: "contraindicated" }));
    const normal = boardFixture(id, { dpydStatus: ["normal-metaboliser"] });
    expect(ranked(normal.board)).toContain(id);
    expect(boardRow(normal).safety.some(a => a.gate === "dpyd-deficiency")).toBe(false);
    for (const [other, severity] of [["capecitabine", "contraindicated"], ["gemcitabine", "warning"]] as const) {
      const option = { ...f.o, coAdministered: [["fluorouracil"], [other]] };
      const alerts = contraindicationAlertsFor(g, { ...f.m, options: [option] }, f.patient);
      expect(alerts.find(a => a.gate === "dpyd-deficiency")?.severity).toBe(severity);
    }
  });

  it("changes nothing for an option whose own drugs already trip a gate", () => {
    // Obinutuzumab is in the option's own drugs: the anti-CD20 hepatitis B hold is unchanged by the backbone.
    const f = boardFixture("fl-obinutuzumab-chemo", { hbvStatus: ["hbsag-positive"] });
    expect(f.board.contraindicated.find(x => x.option === "fl-obinutuzumab-chemo")?.severity).toBe("hold");
  });
});

describe("organ safety across ranking and plan validation", () => {
  function check(id: string, atoms: NonNullable<EvaluationContext["atoms"]>, gate: string, drug: string,
    severity: "hold" | "contraindicated" | "warning" | undefined, facts: Partial<Situation> = {}) {
    const { m, o, patient } = boardFixture(id, facts);
    const board = compareOptionsForBoard(g, m, patient, { atoms, priorDrugs: o.requiresPrior });
    const row = board.options.find(r => r.id === id)!;
    const alerts = row.safety.filter(a => a.gate === gate);
    const plan = validatePlan(g, m, patient, [id], o.requiresPrior, { atoms });
    const errors = plan.issues.filter(i => i.kind === "contraindication" && i.severity === "error" && i.detail.includes(drug));
    if (!severity) {
      expect(alerts).toEqual([]);
      expect(errors).toEqual([]);
      expect(ranked(board)).toContain(id);
      return;
    }
    expect(alerts).toMatchObject([{ severity, drugs: [drug] }]);
    if (severity === "warning") expect(errors).toEqual([]);
    else {
      expect(ranked(board)).not.toContain(id);
      expect(errors.map(e => e.detail)).toContain(`${severity === "hold" ? "on hold" : "contraindicated"}: ${alerts[0].detail}`);
    }
    return alerts[0];
  }

  it("blocks each severe doxorubicin criterion independently and keeps the dose review at the boundary", () => {
    for (const id of ["dlbcl-pola-r-chp", "dlbcl-r-chop"]) {
      const hepatic = (atoms: NonNullable<EvaluationContext["atoms"]>, level?: "contraindicated" | "warning") =>
        check(id, atoms, "doxorubicin-hepatic", "doxorubicin", level);
      for (const atoms of [{ childPugh: "C", bilirubinMgDl: 0.8 }, { bilirubinMgDl: "6" }, { bilirubinUmolL: 85.51 },
        { bilirubinUmolL: 200 }, { bilirubinTimesUln: 6, bilirubinUlnMgDl: 1 }]) hepatic(atoms, "contraindicated");
      for (const atoms of [{ bilirubinMgDl: 5 }, { bilirubinUmolL: 85.5 }]) hepatic(atoms, "warning");
      hepatic({ childPugh: "A", bilirubinMgDl: 0.8 });
      // No absolute threshold can be inferred without this lab's ULN, so doxorubicin's own gate stays silent. Six times
      // normal is still severe impairment, which holds the intensive regimen (safety audit 02, S8).
      const f = boardFixture(id);
      const board = compareOptionsForBoard(g, f.m, f.patient, { atoms: { bilirubinTimesUln: 6 }, priorDrugs: f.o.requiresPrior });
      const safety = board.options.find(r => r.id === id)!.safety;
      expect(safety.filter(a => a.gate === "doxorubicin-hepatic")).toEqual([]);
      expect(safety.find(a => a.gate === "hepatic-function")).toMatchObject({ severity: "hold", values: ["severely-impaired"] });
      expect(ranked(board)).not.toContain(id);
    }
  });

  it("keeps both docetaxel avoidance pathways despite an adequate band and respects strict boundaries", () => {
    const docetaxel = (atoms: NonNullable<EvaluationContext["atoms"]>, hold: boolean) =>
      check("mprost-adt-docetaxel", atoms, "docetaxel-hepatic", "docetaxel", hold ? "hold" : undefined, { hepaticFunction: ["adequate"] });
    for (const atoms of [{ bilirubinTimesUln: 2 }, { bilirubinMgDl: 2, bilirubinUlnMgDl: 1.2 },
      { bilirubinUmolL: 22, bilirubinUlnUmolL: 20 }, { astTimesUln: 1.51, alkalinePhosphataseTimesUln: 2.51 },
      { altTimesUln: 2, alpTimesUln: 3, bilirubinTimesUln: 1 }])
      expect(docetaxel(atoms, true)?.detail).toMatch(/conflicts.*adequate/);
    docetaxel({ bilirubinTimesUln: 1, astTimesUln: 1, altTimesUln: 1, alpTimesUln: 1 }, false);
    docetaxel({ astTimesUln: 1.5, alpTimesUln: 3 }, false);
    docetaxel({ altTimesUln: 2, alpTimesUln: 2.5 }, false);
    check("mprost-adt-docetaxel", { bilirubinTimesUln: 2 }, "docetaxel-hepatic", "docetaxel", "hold");
    check("mprost-adt-docetaxel", { anc: 1000 }, "docetaxel-anc", "docetaxel", "hold");
  });

  it("holds brentuximab for either renal or hepatic impairment", () => {
    const drug = "brentuximab-vedotin";
    check("chl-bv-relapse", { creatinineClearanceMlMin: 29 }, drug + "-renal", drug, "hold");
    check("chl-bv-relapse", { creatinineClearanceMlMin: 30 }, drug + "-renal", drug, undefined, { hepaticFunction: ["adequate"] });
    for (const childPugh of ["B", "C"])
      check("chl-bv-relapse", { childPugh }, drug + "-hepatic", drug, "hold", { hepaticFunction: ["adequate"] });
  });

  it("holds both penile TIP options for stated or measured grade 2 neuropathy", () => {
    for (const id of ["pscc-neoadjuvant-tip", "pscc-metastatic-tip"]) {
      for (const facts of [{ baselineNeuropathy: ["grade-2-or-higher"] }, { neuropathy: ["grade-2-or-worse"] }, {}]) {
        const { m, patient } = boardFixture(id, facts);
        const atoms = Object.keys(facts).length ? {} : { neuropathyGrade: 2 };
        const board = compareOptionsForBoard(g, m, patient, { atoms });
        expect(ranked(board)).not.toContain(id);
        expect(board.options.find(o => o.id === id)?.safety.filter(a => a.gate === "neuropathy")).toMatchObject([{ severity: "hold" }]);
        expect(validatePlan(g, m, patient, [id], [], { atoms }).issues.some(i => i.severity === "error" && /neuropathy/.test(i.detail))).toBe(true);
      }
      expect(ranked(boardFixture(id, { baselineNeuropathy: ["none-or-grade-1"] }).board)).toContain(id);
    }
  });
});

describe("Wave 16A: pemetrexed below the label's renal floor", () => {
  it("holds pemetrexed below 30 mL/min, warns from 30 to 59, and is silent at 60 or more", () => {
    const gate = SAFETY_GATES.find(x => x.id === "pemetrexed-renal")!;
    expect(gate.basis).toMatch(/less than 45 mL\/min/);
    expect(gate.match(["pemetrexed", "carboplatin"], { cancer: "nsclc", values: ["crcl-under-30"] })).toMatchObject({ severity: "hold", drugs: ["pemetrexed"] });
    expect(gate.match(["pemetrexed", "carboplatin"], { cancer: "nsclc", values: ["crcl-30-to-59"] })).toMatchObject({ severity: "warning" });
    expect(gate.match(["carboplatin", "paclitaxel"], { cancer: "nsclc", values: ["crcl-under-30"] })).toBeUndefined();
    const own = decisionModels.flatMap(m => m.options.filter(o => optionDrugs(o).includes("pemetrexed") && !readDimensions(m, g.cancerParents).has("renalFunction")).map(o => o.id));
    expect(own.length).toBeGreaterThan(0);
    const f = boardFixture(own[0], { renalFunction: ["crcl-under-30"] });
    expect(boardRow(f).safety.find(x => x.gate === "pemetrexed-renal")?.severity).toBe("hold");
    expect(boardRow(boardFixture(own[0], { renalFunction: ["crcl-60-or-higher"] })).safety.filter(x => x.gate === "pemetrexed-renal")).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Wave 17B1: topical fluorouracil, labelled QTc limits, a measured QTc, pacritinib's CYP3A4 contraindication, hepatitis B
// on JAK inhibitors and the ejection fraction before trametinib and ripretinib
// ---------------------------------------------------------------------------------------------------------------------

/** Every option of every model that gives one of these drugs. */
const optionsGiving = (drugs: readonly string[]) =>
  decisionModels.flatMap(m => m.options.filter(o => optionDrugs(o).some(d => drugs.includes(d))).map(o => o.id));

describe("Wave 17B1: fluorouracil cream is read on its own label", () => {
  it("lists every option labelled topical that gives a gated drug, and nothing else", () => {
    for (const [id, drugs] of Object.entries(TOPICAL_OPTIONS)) {
      const f = boardFixture(id);
      expect(f.o.label, id).toMatch(/topical|imiquimod|photodynamic/i);
      expect(optionDrugs(f.o), id).toEqual(expect.arrayContaining([...drugs]));
    }
    for (const m of decisionModels) for (const o of m.options) {
      if (!/^topical\b/i.test(o.label)) continue;
      const fp = optionDrugs(o).filter(d => FLUOROPYRIMIDINES.includes(d));
      expect([...topicalDrugs(o)], o.id).toEqual(expect.arrayContaining(fp));
    }
  });

  it("rules the cream out for a poor metaboliser on the Efudex label, warns for an intermediate one, and leaves infusions on the injection's", () => {
    const poor = boardFixture("bcc-fluorouracil", { dpydStatus: ["poor-metaboliser"] });
    const a = boardRow(poor).safety.find(x => x.gate === "dpyd-deficiency")!;
    expect(a).toMatchObject({ severity: "contraindicated", drugs: ["fluorouracil"] });
    expect(a.basis).toMatch(/EFUDEX should not be used in patients with dihydropyrimidine dehydrogenase \(DPD\) enzyme deficiency/);
    expect(a.basis).toMatch(/35de1c1c-bef5-46c5-b6f8-ea032147411c/);
    expect(a.detail).toMatch(/cream/);
    expect(poor.board.contraindicated.map(x => x.option)).toContain("bcc-fluorouracil");
    const mid = boardRow(boardFixture("bcc-fluorouracil", { dpydStatus: ["intermediate-metaboliser"] })).safety.find(x => x.gate === "dpyd-deficiency")!;
    expect(mid.severity).toBe("warning");
    expect(mid.basis).toMatch(/Efudex/);
    expect(boardRow(boardFixture("bcc-fluorouracil", { dpydStatus: ["normal-metaboliser"] })).safety).toEqual([]);
    // An infusion of the same drug id keeps the systemic basis.
    const iv = boardRow(boardFixture("opt-colon-fluoropyrimidine", { dpydStatus: ["poor-metaboliser"] })).safety.find(x => x.gate === "dpyd-deficiency")!;
    expect(iv.severity).toBe("contraindicated");
    expect(iv.basis).toMatch(/European Medicines Agency/);
    expect(iv.basis).not.toMatch(/EFUDEX/);
  });
});

describe("Wave 17B1: labelled QTc limits and a measured QTc", () => {
  it("bars starting quizartinib and pacritinib above 480 ms, as ribociclib and vandetanib", () => {
    expect(QT_START_LIMIT_MS).toEqual({ ribociclib: 450, vandetanib: 450, quizartinib: 450, revumenib: 450, pacritinib: 480 });
    expect(QT_START_THRESHOLD).toEqual(["pacritinib", "quizartinib", "revumenib", "ribociclib", "vandetanib"]);
    for (const d of ["quizartinib", "pacritinib"]) expect(QT_MONITORED).not.toContain(d);
    const gate = SAFETY_GATES.find(x => x.id === "qt-prolongation")!;
    expect(gate.basis).toMatch(/Do not initiate treatment with VANFLYTA/);
    expect(gate.basis).toMatch(/baseline QTc of >480 msec/);
    for (const id of ["aml-quizartinib-chemotherapy", "mpn-pacritinib"]) {
      const f = boardFixture(id, { baselineQtc: ["qtc-over-480"] });
      const qt = boardRow(f).safety.find(x => x.gate === "qt-prolongation")!;
      expect(qt.severity, id).toBe("hold");
      expect(f.board.contraindicated.find(x => x.option === id)?.severity, id).toBe("hold");
      // The band at or below 480 ms is not a bar on its own.
      expect(boardRow(boardFixture(id, { baselineQtc: ["qtc-480-or-below"] })).safety.filter(x => x.gate === "qt-prolongation"), id).toEqual([]);
    }
  });

  it("reads a measured QTc against each drug's own limit", () => {
    const qtc = (drugs: string[], qtcMs: number, extra: Record<string, unknown> = {}, alternatives: string[][] = []) =>
      contextSafetyFindings(drugs, P(extra), { atoms: { qtcMs } }, alternatives).filter(x => x.gate === "qtc-measured");
    expect(qtcBarsStart("revumenib", 450)).toBe(false);
    for (const d of ["ribociclib", "vandetanib", "quizartinib", "revumenib"]) {
      expect(qtc([d], 465).map(x => [x.severity, x.drugs]), d).toEqual([["hold", [d]]]);
      expect(qtc([d], 440), d).toEqual([]);
    }
    // Kisqali starts only below 450 ms; Caprelsa and Vanflyta bar only above it.
    expect(qtcBarsStart("ribociclib", 450)).toBe(true);
    expect(qtcBarsStart("quizartinib", 450)).toBe(false);
    expect(qtc(["quizartinib"], 450)).toEqual([]);
    expect(qtc(["pacritinib"], 465)).toEqual([]);
    expect(qtc(["pacritinib"], 485)[0]).toMatchObject({ severity: "hold", drugs: ["pacritinib"] });
    // A drug that is monitored rather than barred is reviewed above 480 ms only.
    expect(qtc(["osimertinib"], 465)).toEqual([]);
    expect(qtc(["osimertinib"], 485)[0]).toMatchObject({ severity: "warning", drugs: ["osimertinib"] });
    // Where cabozantinib may be given in place of vandetanib, the option is not held.
    const swap = qtc(["cabozantinib", "vandetanib"], 465, {}, [["cabozantinib", "vandetanib"]]);
    expect(swap.map(x => x.severity)).toEqual(["warning"]);
    expect(swap[0].detail).toMatch(/cabozantinib in place of vandetanib/);
    // A band stated above 480 ms is the Situation gate's to speak for; the measured value does not repeat it.
    expect(qtc(["quizartinib"], 500, { baselineQtc: ["qtc-over-480"] })).toEqual([]);
    // A band of 480 or below is refined, not contradicted, by a measured 465 ms.
    expect(qtc(["quizartinib"], 465, { baselineQtc: ["qtc-480-or-below"] }).map(x => x.severity)).toEqual(["hold"]);
  });

  it("uses the same measured QTc limits on the board and leaves a permitted alternative available", () => {
    const at = (id: string, qtcMs: number, extra = {}) => {
      const { m, patient, o } = boardFixture(id, extra);
      const b = tumorBoard(g, m, patient, { atoms: { qtcMs }, priorDrugs: o.requiresPrior });
      const row = b.options.find(r => r.id === id)!;
      expect(row.requiredScreens.some(s => s.dimension === "baselineQtc")).toBe(false);
      return { b, alerts: row.safety.filter(a => a.dimension === "baselineQtc") };
    };
    const quiz = "aml-quizartinib-chemotherapy";
    expectExcluded(at("opt-hrpos-ribociclib", 450).b, "opt-hrpos-ribociclib", "hold", "baselineQtc");
    expect(at(quiz, 450).alerts).toEqual([]);
    expectExcluded(at(quiz, 460, { baselineQtc: ["qtc-480-or-below"] }).b, quiz, "hold", "baselineQtc");
    expect(at(quiz, 490, { baselineQtc: ["qtc-over-480"] }).alerts).toHaveLength(1);
    expect(at("mpn-pacritinib", 460).alerts).toEqual([]);
    expect(at("mpn-pacritinib", 480).alerts).toEqual([]);
    expectExcluded(at("mpn-pacritinib", 481).b, "mpn-pacritinib", "hold", "baselineQtc");
    const alt = at("thy-cabozantinib-or-vandetanib", 460);
    expect(alt.alerts).toMatchObject([{ severity: "warning", drugs: ["vandetanib"] }]);
    expect(alt.alerts[0].detail).toContain("cabozantinib in place of vandetanib");
  });

  it("holds quizartinib in a plan at a measured QTc of 465 ms", () => {
    const f = boardFixture("aml-quizartinib-chemotherapy", { baselineQtc: ["qtc-480-or-below"] });
    const details = specificDetails(f.m.id, f.patient, f.o.id, { qtcMs: 465 });
    expect(details.some(x => /^on hold: measured QTc 465 ms/.test(x) && /quizartinib only at or below 450 ms/.test(x))).toBe(true);
    expect(specificDetails(f.m.id, f.patient, f.o.id, { qtcMs: 440 }).some(x => /measured QTc/.test(x))).toBe(false);
  });
});

describe("Wave 17B1: myelofibrosis JAK inhibitors", () => {
  it("rules pacritinib out with a strong CYP3A4 inhibitor or inducer, and reduces fedratinib's dose with an inhibitor", () => {
    for (const v of ["strong-inhibitor", "strong-inducer"]) {
      const f = boardFixture("mpn-pacritinib", { cyp3a4Comedication: [v] });
      const a = boardRow(f).safety.find(x => x.gate === "drug-interaction-cyp3a4")!;
      expect(a, v).toMatchObject({ severity: "contraindicated", drugs: ["pacritinib"] });
      expect(a.detail, v).toMatch(/VONJO is contraindicated in patients concomitantly using strong CYP3A4 inhibitors or inducers/);
      expect(f.board.contraindicated.find(x => x.option === "mpn-pacritinib"), v).toMatchObject({ severity: "contraindicated", dimensions: ["cyp3a4Comedication"] });
      expect(ranked(f.board), v).not.toContain("mpn-pacritinib");
    }
    const fed = boardRow(boardFixture("mpn-fedratinib", { cyp3a4Comedication: ["strong-inhibitor"] })).safety.find(x => x.gate === "drug-interaction-cyp3a4")!;
    expect(fed.severity).toBe("warning");
    expect(fed.detail).toMatch(/200 mg once daily/);
  });

  it("names hepatitis B on the ruxolitinib and momelotinib labels, and not on fedratinib's or pacritinib's", () => {
    expect(HBV_LABELLED).toEqual(expect.arrayContaining(["ruxolitinib", "momelotinib"]));
    for (const d of ["fedratinib", "pacritinib"]) expect(HBV_LABELLED).not.toContain(d);
    const a = boardRow(boardFixture("mpn-momelotinib", { hbvStatus: ["resolved-anti-hbc-positive"] })).safety.find(x => x.gate === "hbv-reactivation")!;
    expect(a).toMatchObject({ severity: "warning", drugs: ["momelotinib"] });
    expect(a.basis).toMatch(/ruxolitinib and momelotinib labels/);
  });
});

describe("Wave 17B1: the ejection fraction before trametinib and ripretinib", () => {
  it("warns, and never holds, for a reduced ejection fraction, and is silent when it is preserved", () => {
    expect([...LVEF_LABELLED].sort()).toEqual(["ripretinib", "trametinib"]);
    const ids = optionsGiving(LVEF_LABELLED);
    expect(ids.length).toBeGreaterThan(1);
    let fired = 0;
    for (const id of ids) {
      const f = boardFixture(id, { cardiacFunction: ["lvef-reduced"] });
      if (readDimensions(f.m, g.cancerParents).has("cardiacFunction")) continue;
      const a = boardRow(f).safety.find(x => x.gate === "cardiac-lvef-labelled");
      if (!a) continue;
      fired++;
      expect(a.severity, id).toBe("warning");
      expect(a.basis).toMatch(/Assess ejection fraction by echocardiogram or MUGA scan prior to initiating QINLOCK/);
      expect(boardRow(boardFixture(id, { cardiacFunction: ["lvef-preserved"] })).safety.filter(x => x.gate === "cardiac-lvef-labelled"), id).toEqual([]);
    }
    expect(fired).toBeGreaterThan(1);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Wave 19B: anticoagulation and bleeding risk, fail-closed pregnancy, board prose without schema ids, nilotinib and
// ponatinib, topical routes, an implausible QTc and mitomycin
// ---------------------------------------------------------------------------------------------------------------------

/** The one model and option of an option id, and the board for its first branch with these facts. */
function w19Board(id: string, extra: Record<string, unknown> = {}, atoms?: Record<string, string | number>) {
  const m = decisionModels.find(x => x.options.some(o => o.id === id));
  if (!m) throw new Error(`no option ${id}`);
  const o = m.options.find(x => x.id === id)!;
  const patient = P({ ...optionSituations(o)[0], ...extra });
  const board = compareOptionsForBoard(g, m, patient, { ...(o.requiresPrior.length ? { priorDrugs: o.requiresPrior } : {}), ...(atoms ? { atoms } : {}) });
  return { m, o, patient, board, row: board.options.find(x => x.id === id)! };
}
const w19Giving = (drug: string) => decisionModels.flatMap(m => m.options.filter(o => optionDrugs(o).includes(drug)).map(o => o.id));

describe("Wave 19B: anticoagulation and bleeding risk", () => {
  it("are typed, scoped to every cancer, reserved and read by a gate", () => {
    expect(DIMENSIONS.anticoagulation).toEqual(["none", "prophylactic", "therapeutic"]);
    expect(DIMENSIONS.bleedingRisk).toEqual(["standard", "high"]);
    expect(DIMENSION_NAMES).toEqual(expect.arrayContaining(["anticoagulation", "bleedingRisk"]));
    for (const d of ["anticoagulation", "bleedingRisk"] as const) {
      expect(DIMENSION_META[d].cancers).toBe("all");
      expect(DIMENSION_META[d].reservedReason).toBeTruthy();
      expect(SAFETY_DIMENSIONS).toContain(d);
    }
    expect([...BLEEDING_LABELLED].sort()).toEqual(["acalabrutinib", "ibrutinib", "pacritinib", "pirtobrutinib", "zanubrutinib"]);
  });

  it("warns on each bleeding-labelled drug from a measured atom, naming bleeding and anticoagulation", () => {
    for (const drug of BLEEDING_LABELLED) {
      const base = P({ cancer: drug === "pacritinib" ? "primary-myelofibrosis" : "cll" });
      const anti = contextSafetyFindings([drug], base, { atoms: { anticoagulation: "therapeutic" } }).filter(f => f.gate === "bleeding-anticoagulation");
      expect(anti, drug).toHaveLength(1);
      expect(anti[0]).toMatchObject({ severity: "warning", drugs: [drug] });
      expect(anti[0].detail + anti[0].basis).toMatch(/\bhaemorrhage\b/);
      expect(anti[0].detail + anti[0].basis).toMatch(/\banticoagulation\b/);
      const risk = contextSafetyFindings([drug], base, { atoms: { bleedingRisk: "high" } }).filter(f => f.gate === "bleeding-high-risk");
      expect(risk, drug).toHaveLength(1);
      expect(risk[0].detail).toMatch(/bleeding risk/);
      for (const [atom, v] of [["anticoagulation", "none"], ["anticoagulation", "prophylactic"], ["bleedingRisk", "standard"]]) {
        expect(contextSafetyFindings([drug], base, { atoms: { [atom]: v } }).filter(f => f.gate.startsWith("bleeding-")), `${drug} ${atom}=${v}`).toEqual([]);
      }
    }
    expect(contextSafetyFindings(["rituximab"], P({ cancer: "cll" }), { atoms: { anticoagulation: "therapeutic", bleedingRisk: "high" } })
      .filter(f => f.gate.startsWith("bleeding-"))).toEqual([]);
  });

  it("warns on the board when the stated values include therapeutic anticoagulation or a high bleeding risk", () => {
    const ids = w19Giving("acalabrutinib");
    expect(ids.length).toBeGreaterThan(0);
    const id = ids[0];
    const on = (facts: Record<string, string[]>, gate: string) => w19Board(id, facts).row.safety.filter(a => a.gate === gate);
    for (const v of [["therapeutic"], ["none", "therapeutic"], ["prophylactic", "therapeutic"]]) {
      const [a, ...rest] = on({ anticoagulation: v }, "bleeding-anticoagulation");
      expect(rest, v.join()).toEqual([]);
      expect(a, v.join()).toMatchObject({ severity: "warning", dimension: "anticoagulation", drugs: expect.arrayContaining(["acalabrutinib"]) });
      expect(a.basis).toMatch(/Use of antithrombotic agents concomitantly with CALQUENCE may further increase the risk of hemorrhage\./);
      expect(a.detail).toMatch(/anticoagulation stated as/);
    }
    for (const v of [["none"], ["prophylactic"], ["none", "prophylactic"]]) expect(on({ anticoagulation: v }, "bleeding-anticoagulation"), v.join()).toEqual([]);
    expect(on({ bleedingRisk: ["high"] }, "bleeding-high-risk")[0]).toMatchObject({ severity: "warning", dimension: "bleedingRisk" });
    expect(on({ bleedingRisk: ["standard"] }, "bleeding-high-risk")).toEqual([]);
    // A board fact and the same atom are one fact: the atom adds nothing when the dimension says it.
    const both = w19Board(id, { anticoagulation: ["therapeutic"] }, { anticoagulation: "therapeutic" });
    expect(both.row.safety.filter(a => a.gate === "bleeding-anticoagulation")).toHaveLength(1);
  });

  it("quotes each label's bleeding warning verbatim", () => {
    const gate = SAFETY_GATES.find(x => x.id === "bleeding-anticoagulation")!;
    for (const q of [
      "Fatal bleeding events have occurred in patients who received IMBRUVICA.",
      "Use of either anticoagulant or antiplatelet agents concomitantly with IMBRUVICA increases the risk of major hemorrhage.",
      "Coadministration of BRUKINSA with antiplatelet or anticoagulant medications may further increase the risk of hemorrhage.",
      "Fatal and serious hemorrhage has occurred with JAYPIRCA.",
      "Avoid use of VONJO in patients with active bleeding and hold VONJO 7 days prior to any planned surgical or invasive procedures.",
    ]) expect(gate.basis).toContain(q);
    expect(gate.basis).toMatch(/The Vonjo label does not name anticoagulants/);
  });
});

describe("Wave 19B: pregnancy fails closed on the board", () => {
  it("assesses every drug of a pregnant patient's option, backbones included, and none twice", () => {
    let checked = 0;
    for (const m of decisionModels) for (const o of m.options) {
      if (!o.coAdministered?.length && checked > 5) continue;
      const drugs = [...new Set(safetyRegimens(o).flat())].filter(d => !COMBINATION_IDS.includes(d) && !NON_DRUG_IDS.includes(d));
      if (!drugs.length) continue;
      // Radiotherapy is read by its own gate (Wave 21C), on the option's radiotherapy, not its drugs.
      const alerts = contraindicationAlertsFor(g, m, P({ ...optionSituations(o)[0], pregnancyStatus: ["pregnant"] }))
        .filter(a => a.option === o.id && a.dimension === "pregnancyStatus" && a.gate !== "pregnancy-radiotherapy");
      if (!alerts.length) continue; // the evidence rules the option out for this branch
      const assessed = alerts.flatMap(a => a.drugs);
      expect(new Set(assessed).size, o.id).toBe(assessed.length);
      expect([...assessed].sort(), o.id).toEqual([...drugs].sort());
      checked++;
    }
    expect(checked).toBeGreaterThan(20);
  }, SLOW_MS);

  it("holds a drug whose label was not read, warns on one read with no fetal-harm sentence, and keeps the Efudex contraindication", () => {
    const imi = w19Board("bcc-imiquimod", { pregnancyStatus: ["pregnant"] });
    expect(imi.row.safety.find(a => a.gate === "pregnancy-label-unchecked")).toMatchObject({ severity: "hold", drugs: ["imiquimod"] });
    const fu = w19Board("bcc-fluorouracil", { pregnancyStatus: ["pregnant"] });
    expect(fu.row.safety.find(a => a.gate === "pregnancy-contraindicated")).toMatchObject({ severity: "contraindicated", drugs: ["fluorouracil"] });
    const rux = w19Giving("ruxolitinib")[0];
    const r = w19Board(rux, { pregnancyStatus: ["pregnant"] }).row.safety.find(a => a.gate === "pregnancy-label-no-statement");
    expect(r).toMatchObject({ severity: "warning", dimension: "pregnancyStatus" });
    expect(r!.drugs).toContain("ruxolitinib");
    for (const id of ["pregnancy-label-no-statement", "pregnancy-label-unchecked"]) expect(SAFETY_GATES.find(x => x.id === id)?.dimension).toBe("pregnancyStatus");
  });

  it("holds the combination ids to the regimen table: every regimen but CPX-351, which has its own label", () => {
    expect([...COMBINATION_IDS].sort()).toEqual(Object.keys(REGIMEN_COMPONENTS).filter(r => r !== "cpx-351").sort());
  });
});

describe("Wave 19B: board prose names facts in words, never schema ids", () => {
  const camel = new Set<string>(DIMENSION_NAMES.filter(d => d.toLowerCase() !== d));
  const leaks = (text: string) => (text.match(/\b[a-zA-Z0-9]+\b/g) ?? []).filter(t => camel.has(t));
  it("on every model, with the facts the Eval v9 probe states and the safety facts the gates read", () => {
    const facts = {
      performanceStatus: ["2"], pregnancyStatus: ["pregnant"], renalFunction: ["crcl-under-30"], cardiacFunction: ["lvef-reduced"], hbvStatus: ["hbsag-positive"],
      dpydStatus: ["intermediate-metaboliser", "poor-metaboliser"], baselineQtc: ["qtc-over-480"], anticoagulation: ["therapeutic"], bleedingRisk: ["high"],
      cyp2d6Comedication: ["strong-inhibitor"], hepaticFunction: ["moderately-impaired"],
    };
    for (const m of decisionModels) {
      const o = m.options[0];
      const patient = P({ ...optionSituations(o)[0], ...facts });
      const board = compareOptionsForBoard(g, m, patient, o.requiresPrior.length ? { priorDrugs: o.requiresPrior } : {});
      if (board.rejected) continue;
      for (const row of board.options) {
        for (const a of row.safety) expect(leaks(a.detail + " " + a.basis), `${m.id} ${a.gate}`).toEqual([]);
        for (const s of row.requiredScreens) expect(leaks(s.test + " " + s.detail + " " + s.basis), `${m.id} ${s.dimension}`).toEqual([]);
        for (const a of row.safety) expect(a.detail.includes(row.id) && row.id.includes("-"), `${m.id} ${a.gate} names ${row.id}`).toBe(false);
      }
      for (const f of unreadFactsFor(m, patient, g.cancerParents)) expect(leaks(f.note), `${m.id} ${f.dimension}`).toEqual([]);
    }
  }, SLOW_MS);
});

describe("Wave 19B: nilotinib, ponatinib, topical routes, an implausible QTc and mitomycin", () => {
  it("holds nilotinib above 480 ms, stated or measured, quoting Tasigna, and leaves it alone at 460 ms", () => {
    const ids = w19Giving("nilotinib");
    expect(ids.length).toBeGreaterThan(0);
    const qt = w19Board(ids[0], { baselineQtc: ["qtc-over-480"] }).row.safety.find(a => a.gate === "qt-prolongation" && a.drugs.includes("nilotinib"))!;
    expect(qt.severity).toBe("hold");
    expect(qt.detail).toMatch(/Tasigna is contraindicated in patients with hypokalemia, hypomagnesemia, or long QT syndrome/);
    const measured = (ms: number) => contextSafetyFindings(["nilotinib"], P({ cancer: "cml" }), { atoms: { qtcMs: ms } });
    expect(measured(500).find(f => f.drugs.includes("nilotinib"))).toMatchObject({ gate: "qtc-measured", severity: "hold" });
    expect(measured(460)).toEqual([]);
    expect(QT_START_LIMIT_MS.nilotinib).toBeUndefined();
  });

  it("warns on ponatinib with a reduced ejection fraction, quoting its boxed warning, and asks no LVEF screen for it", () => {
    expect(HEART_FAILURE_BOXED).toEqual(["ponatinib"]);
    expect(CARDIAC_LVEF_LABELLED_DRUGS).toContain("ponatinib");
    expect(LVEF_LABELLED).not.toContain("ponatinib");
    const ids = w19Giving("ponatinib");
    expect(ids.length).toBeGreaterThan(0);
    const a = w19Board(ids[0], { cardiacFunction: ["lvef-reduced"] }).row.safety.find(x => x.gate === "cardiac-lvef-labelled")!;
    expect(a).toMatchObject({ severity: "warning", drugs: ["ponatinib"] });
    expect(a.basis).toMatch(/Heart failure, including fatalities, occurred in ICLUSIG-treated patients/);
    expect(CYP3A4_INHIBITOR_TARGETS).toContain("ponatinib");
    expect(CYP3A4_INDUCER_TARGETS).toContain("ponatinib");
    expect(agents.find(x => x.id === "ponatinib")?.source).toBe("https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=16d804b6-4957-43ee-b18c-3b36ec37c5ac");
  });

  it("does not read the creams for systemic gates, and keeps their own label's gates", () => {
    expect(Object.keys(TOPICAL_OPTIONS).sort()).toEqual(["bcc-fluorouracil", "bcc-imiquimod", "bcc-nodular-imiquimod", "bcc-pdt"]);
    const systemicOnly = ["hbv-reactivation", "hepatic-function", "fitness-not-fit", "fitness-less-fit", "performance-status-3-4", "performance-status-2"];
    const facts = { hbvStatus: ["hbsag-positive"], hepaticFunction: ["severely-impaired"], treatmentFitness: ["not-fit"], performanceStatus: ["3-4"] };
    for (const id of Object.keys(TOPICAL_OPTIONS)) {
      expect(w19Board(id, facts).row.safety.filter(a => systemicOnly.includes(a.gate)), id).toEqual([]);
    }
    expect(w19Board("bcc-fluorouracil", { dpydStatus: ["poor-metaboliser"] }).row.safety.find(a => a.gate === "dpyd-deficiency")?.severity).toBe("contraindicated");
    // An infusion is still read by every one of them.
    expect(w19Board("dlbcl-r-chop", { hbvStatus: ["hbsag-positive"] }).row.safety.some(a => a.gate === "hbv-reactivation")).toBe(true);
  });

  it("reads no QTc outside 200 to 900 ms, and asks for the ECG value to be checked instead", () => {
    for (const ms of [0.47, 47, 4700]) {
      expect(measuredQtcMs({ qtcMs: ms }), String(ms)).toBeUndefined();
      expect(implausibleQtcMs({ qtcMs: ms }), String(ms)).toBe(ms);
      const found = contextSafetyFindings(["ribociclib"], P({ cancer: "breast-cancer" }), { atoms: { qtcMs: ms } });
      expect(found.map(f => [f.gate, f.severity]), String(ms)).toEqual([["qtc-implausible", "warning"]]);
      expect(found[0].detail).toMatch(/check the ECG value/);
    }
    expect(measuredQtcMs({ qtcMs: 470 })).toBe(470);
    expect(implausibleQtcMs({ qtcMs: 470 })).toBeUndefined();
    expect(contextSafetyFindings(["ribociclib"], P({ cancer: "breast-cancer" }), { atoms: { qtcMs: 470 } }).map(f => [f.gate, f.severity])).toEqual([["qtc-measured", "hold"]]);
  });

  it("counts mitomycin as cytotoxic chemotherapy", () => {
    expect(CYTOTOXIC).toContain("mitomycin");
    expect(isIntensiveRegimen(["fluorouracil", "mitomycin"])).toBe(true);
  });
});

describe("Wave 21C: radiotherapy in pregnancy", () => {
  const w21Pregnant = { pregnancyStatus: ["pregnant"] };
  const w21Rt = (id: string) => w19Board(id, w21Pregnant).row.safety.filter(a => a.gate === "pregnancy-radiotherapy");

  it("contraindicates chemoradiation and radiotherapy alone for a pregnant patient with localised anal cancer", () => {
    for (const id of ["anal-scc-mitomycin-crt", "anal-scc-cisplatin-crt", "anal-scc-rt-alone"]) {
      const { m, patient } = w19Board(id, w21Pregnant);
      const [a, ...rest] = w21Rt(id);
      expect(rest, id).toEqual([]);
      expect(a, id).toMatchObject({ severity: "contraindicated", dimension: "pregnancyStatus", kind: "contraindication", deferredToModel: false });
      expect(a.drugs, id).toEqual(["definitive-radiotherapy"]);
      expect(a.detail, id).toMatch(/ gives radiotherapy and pregnancy stated as [Pp]regnant; definitive radiotherapy treats the pelvis, /);
      expect(a.basis).toBe(RADIOTHERAPY_PREGNANCY_BASIS);
      expectExcluded(tumorBoard(g, m, patient), id, "contraindicated", "pregnancyStatus");
    }
    // Not pregnant, or pregnancy unsettled: silent.
    for (const v of [["not-pregnant"], ["not-pregnant", "pregnant"]]) {
      expect(w19Board("anal-scc-rt-alone", { pregnancyStatus: v }).row.safety.filter(a => a.gate === "pregnancy-radiotherapy"), v.join()).toEqual([]);
    }
  });

  it("holds para-aortic radiotherapy for a pregnant patient with stage I seminoma, naming it in words", () => {
    const [a, ...rest] = w21Rt("tgct-radiotherapy-seminoma");
    expect(rest).toEqual([]);
    expect(a).toMatchObject({ severity: "hold", drugs: ["para-aortic-radiotherapy"] });
    expect(a.detail).toMatch(/para-aortic radiotherapy reaches the fetus by scatter: not started until a medical physicist has estimated/);
    const { m, patient } = w19Board("tgct-radiotherapy-seminoma", w21Pregnant);
    expectExcluded(tumorBoard(g, m, patient), "tgct-radiotherapy-seminoma", "hold", "pregnancyStatus");
  });

  it("reads every radiotherapy option of every model for a pregnant patient, once, and names no id", () => {
    let seen = 0;
    for (const m of decisionModels) for (const o of m.options) {
      const fields = o.intervention.map(interventionKey).filter(k => k.startsWith("radiotherapy:"));
      if (!fields.length) continue;
      const alerts = contraindicationAlertsFor(g, m, P({ ...optionSituations(o)[0], pregnancyStatus: ["pregnant"] }))
        .filter(a => a.option === o.id && a.gate === "pregnancy-radiotherapy");
      if (!alerts.length) continue; // the evidence rules the option out for this branch
      expect(alerts, o.id).toHaveLength(1);
      expect(alerts[0].detail.includes(o.id) && o.id.includes("-"), o.id).toBe(false);
      for (const f of alerts[0].drugs) expect(alerts[0].detail.includes(f) && f.split("-").length > 2, `${o.id} ${f}`).toBe(false);
      seen++;
    }
    expect(seen).toBeGreaterThan(5);
  }, SLOW_MS);
});

describe("Wave 21C: mitomycin's renal limit and vorasidenib's liver", () => {
  it("holds mitomycin below 30 mL/min and warns from 30 to 59, quoting the label's creatinine limit", () => {
    const gate = SAFETY_GATES.find(x => x.id === "mitomycin-renal")!;
    expect(gate).toMatchObject({ dimension: "renalFunction", basis: MITOMYCIN_RENAL_BASIS });
    expect(MITOMYCIN_RENAL_BASIS).toContain("\"Patients receiving mitomycin should be observed for evidence of renal toxicity. Mitomycin should not be given to patients with a serum creatinine greater than 1.7 mg percent.\"");
    expect(MITOMYCIN_RENAL_BASIS).toContain("9dd0e3f2-0938-4c57-8d09-040b5405b44f");
    const at = (v: string) => w19Board("anal-scc-mitomycin-crt", { renalFunction: [v] }).row.safety.filter(a => a.gate === "mitomycin-renal");
    expect(at("crcl-under-30")).toMatchObject([{ severity: "hold", drugs: ["mitomycin"] }]);
    expect(at("crcl-30-to-59")).toMatchObject([{ severity: "warning", drugs: ["mitomycin"] }]);
    expect(at("crcl-60-or-higher")).toEqual([]);
    expect(w19Board("anal-scc-cisplatin-crt", { renalFunction: ["crcl-under-30"] }).row.safety.some(a => a.gate === "mitomycin-renal")).toBe(false);
  });

  it("warns, never holds, on vorasidenib with moderate or severe hepatic impairment, quoting Voranigo 5.1 and 8.7", () => {
    const gate = SAFETY_GATES.find(x => x.id === "vorasidenib-hepatic")!;
    expect(gate).toMatchObject({ dimension: "hepaticFunction", basis: VORASIDENIB_HEPATIC_BASIS });
    expect(VORASIDENIB_HEPATIC_BASIS).toContain("\"VORANIGO can cause hepatic transaminase elevations, which can lead to hepatic failure, hepatic necrosis, and autoimmune hepatitis.\"");
    expect(VORASIDENIB_HEPATIC_BASIS).toContain("(Child\u2011Pugh Class C) have not been studied.\"");
    expect(gate.match(["vorasidenib"], { cancer: "idh-mutant-glioma", values: ["severely-impaired"] })).toMatchObject({ severity: "warning", note: expect.stringMatching(/has not been studied/) });
    expect(gate.match(["vorasidenib"], { cancer: "idh-mutant-glioma", values: ["moderately-impaired"] })).toMatchObject({ severity: "warning", note: expect.stringMatching(/every 2 weeks/) });
    expect(gate.match(["temozolomide"], { cancer: "idh-mutant-glioma", values: ["severely-impaired"] })).toBeUndefined();
    const ids = w19Giving("vorasidenib");
    expect(ids.length).toBeGreaterThan(0);
    const found = w19Board(ids[0], { hepaticFunction: ["moderately-impaired"] }).row.safety.filter(a => a.gate === "vorasidenib-hepatic");
    expect(found).toMatchObject([{ severity: "warning", drugs: ["vorasidenib"] }]);
  });

  it("counts the alkylating agents, antimetabolites and antitumour antibiotics the red-team found missing as cytotoxic", () => {
    for (const d of ["busulfan", "melphalan", "bleomycin", "ifosfamide", "methotrexate", "dactinomycin", "topotecan", "procarbazine"]) expect(CYTOTOXIC, d).toContain(d);
  });
});

describe("Wave 21C: the labels that warn of severe or fatal haemorrhage", () => {
  it("warn on a high bleeding risk, quoting each label, and leave the anticoagulation gate to the labels that name anticoagulants", () => {
    expect(BLEEDING_HIGH_RISK_EXTRA).toEqual([
      "bevacizumab", "ramucirumab", "cabozantinib", "regorafenib", "lenvatinib", "sunitinib", "axitinib", "pazopanib", "vandetanib", "fruquintinib",
      "ponatinib", "dasatinib", "trastuzumab-emtansine", "avapritinib",
    ]);
    expect(BLEEDING_HIGH_RISK_LABELLED).toEqual([...BLEEDING_LABELLED, ...BLEEDING_HIGH_RISK_EXTRA]);
    expect(BLEEDING_HIGH_RISK_LABELLED).not.toContain("sorafenib");
    const gate = SAFETY_GATES.find(x => x.id === "bleeding-high-risk")!;
    for (const q of [
      "CABOMETYX can cause severe and fatal hemorrhages.",
      "Serious including fatal hemorrhagic events can occur with LENVIMA.",
      "FRUZAQLA can cause serious hemorrhagic events, which may be fatal.",
      "SPRYCEL can cause serious and fatal bleeding.",
      "Serious intracranial hemorrhage may occur with AYVAKIT treatment; fatal events occurred in less than 1% of patients.",
    ]) expect(gate.basis).toContain(q);
    for (const drug of BLEEDING_HIGH_RISK_EXTRA) {
      expect(gate.match([drug], { cancer: "colorectal-cancer", values: ["high"] }), drug).toMatchObject({ severity: "warning", drugs: [drug] });
      expect(gate.match([drug], { cancer: "colorectal-cancer", values: ["standard"] }), drug).toBeUndefined();
      const atom = contextSafetyFindings([drug], P({ cancer: "colorectal-cancer" }), { atoms: { bleedingRisk: "high", anticoagulation: "therapeutic" } });
      expect(atom.filter(f => f.gate === "bleeding-high-risk"), drug).toMatchObject([{ severity: "warning", drugs: [drug] }]);
      expect(atom.filter(f => f.gate === "bleeding-anticoagulation"), drug).toEqual([]);
    }
    expect(gate.match(["sorafenib"], { cancer: "hepatocellular-carcinoma", values: ["high"] })).toBeUndefined();
  });

  it("reaches the board for an option giving bevacizumab", () => {
    const ids = w19Giving("bevacizumab");
    expect(ids.length).toBeGreaterThan(0);
    const a = w19Board(ids[0], { bleedingRisk: ["high"] }).row.safety.find(x => x.gate === "bleeding-high-risk");
    expect(a).toMatchObject({ severity: "warning", dimension: "bleedingRisk" });
    expect(a!.drugs).toContain("bevacizumab");
  });
});

describe("Wave 22D: ibrutinib's hepatic dosing, the HEPZATO KIT, and a prophylactic anticoagulant with a BTK inhibitor", () => {
  const w22Alerts = (id: string, facts: Record<string, unknown>, gate: string) => w19Board(id, facts).row.safety.filter(a => a.gate === gate);
  // No schema dimension or option id in what the board prints (Eval v9, v9-no-internal-ids-on-board).
  const noIds = /\b(?:hepaticFunction|varicesBleedingRisk|bleedingRisk|cardiacFunction|cnsMetastasisStatus)\b|\bum-[a-z]|\bwm-[a-z]/;

  it("holds ibrutinib in severe hepatic impairment and warns with the label's doses otherwise, quoting the Imbruvica label", () => {
    for (const id of ["wm-ibrutinib", "wm-ibrutinib-rituximab"]) {
      const severe = w19Board(id, { hepaticFunction: ["severely-impaired"] });
      const [a, ...rest] = severe.row.safety.filter(x => x.gate === "ibrutinib-hepatic");
      expect(rest, id).toEqual([]);
      expect(a, id).toMatchObject({ severity: "hold", dimension: "hepaticFunction", drugs: ["ibrutinib"], deferredToModel: false });
      expect(a.detail, id).toMatch(/avoid ibrutinib in severe \(Child-Pugh C\) hepatic impairment/);
      expect(severe.board.contraindicated.find(c => c.option === id)?.severity, id).toBe("hold");
      const [m] = w22Alerts(id, { hepaticFunction: ["moderately-impaired"] }, "ibrutinib-hepatic");
      expect(m, id).toMatchObject({ severity: "warning", drugs: ["ibrutinib"] });
      expect(m.detail, id).toMatch(/140 mg daily in Child-Pugh A and 70 mg daily in Child-Pugh B/);
      expect(m.detail + m.basis, id).not.toMatch(noIds);
      expect(w22Alerts(id, { hepaticFunction: ["adequate"] }, "ibrutinib-hepatic"), id).toEqual([]);
    }
    // Only ibrutinib's label is read here; zanubrutinib is not gated on it.
    expect(w22Alerts("wm-zanubrutinib", { hepaticFunction: ["severely-impaired"] }, "ibrutinib-hepatic")).toEqual([]);
    for (const q of [
      "Avoid use of IMBRUVICA in patients with severe hepatic impairment (Child-Pugh class C).",
      "Reduce the recommended dose when administering IMBRUVICA to patients with mild or moderate hepatic impairment (Child-Pugh class A and B).",
      "The recommended dosage is 140 mg daily for patients with mild hepatic impairment (Child-Pugh class A).",
      "The recommended dosage is 70 mg daily for patients with moderate hepatic impairment (Child-Pugh class B).",
    ]) expect(IBRUTINIB_HEPATIC_BASIS).toContain(q);
    expect(IBRUTINIB_HEPATIC_BASIS).toContain("0dfd0279-ff17-4ea9-89be-9803c71bab44");
  });

  it("reads the HEPZATO KIT's contraindications on melphalan by percutaneous hepatic perfusion, by procedure and not by option id", () => {
    const uveal = model("uveal-melanoma-decision");
    const perfusion = uveal.options.filter(o => optionProcedures(o).includes("percutaneous-hepatic-perfusion")).map(o => o.id).sort();
    expect(perfusion).toEqual(["um-perfusion-after-treatment", "um-perfusion-alone", "um-perfusion-ipilimumab-nivolumab"]);
    const cases: [Record<string, string[]>, string, "contraindicated" | "hold"][] = [
      [{ hepaticFunction: ["severely-impaired"] }, "hepatic-perfusion-liver", "hold"],
      [{ varicesBleedingRisk: ["untreated-high-risk-or-recent-bleed"] }, "hepatic-perfusion-varices", "contraindicated"],
      [{ varicesBleedingRisk: ["unscreened"] }, "hepatic-perfusion-varices", "hold"],
      [{ anticoagulation: ["therapeutic"] }, "hepatic-perfusion-anticoagulation", "hold"],
      [{ bleedingRisk: ["high"] }, "hepatic-perfusion-bleeding", "hold"],
      [{ cardiacFunction: ["lvef-reduced"] }, "hepatic-perfusion-cardiac", "hold"],
      [{ cnsMetastasisStatus: ["active-untreated"] }, "hepatic-perfusion-cns", "contraindicated"],
      [{ cnsMetastasisStatus: ["active-progressing"] }, "hepatic-perfusion-cns", "contraindicated"],
      [{ cnsMetastasisStatus: ["leptomeningeal"] }, "hepatic-perfusion-cns", "hold"],
    ];
    for (const id of perfusion) {
      for (const [facts, gate, severity] of cases) {
        const { board, row } = w19Board(id, facts);
        const [a, ...rest] = row.safety.filter(x => x.gate === gate);
        expect(rest, `${id} ${gate}`).toEqual([]);
        expect(a, `${id} ${gate}`).toMatchObject({ severity, drugs: ["melphalan"], deferredToModel: false });
        expect(a.detail, `${id} ${gate}`).toMatch(/HEPZATO KIT label/);
        expect(a.detail + a.basis, `${id} ${gate}`).not.toMatch(noIds);
        expect(board.contraindicated.find(c => c.option === id)?.severity, `${id} ${gate}`).toBe(severity);
      }
      // What the label does not contraindicate is left alone.
      for (const facts of [{ anticoagulation: ["prophylactic"] }, { bleedingRisk: ["standard"] }, { cnsMetastasisStatus: ["stable-treated"] },
        { varicesBleedingRisk: ["screened-and-managed"] }, { hepaticFunction: ["adequate"] }, { cardiacFunction: ["lvef-preserved"] }]) {
        expect(w19Board(id, facts).row.safety.filter(x => x.gate.startsWith("hepatic-perfusion-")), `${id} ${JSON.stringify(facts)}`).toEqual([]);
      }
    }
    // Isolated hepatic perfusion gives melphalan in an open operation without the kit; the kit's label does not speak for it.
    for (const [facts] of cases) expect(w19Board("um-isolated-perfusion", facts).row.safety.filter(x => x.gate.startsWith("hepatic-perfusion-"))).toEqual([]);
  });

  it("asks for cytokine release syndrome monitoring before tebentafusp, from the Kimmtrak boxed warning", () => {
    for (const id of ["um-tebentafusp", "um-tebentafusp-later"]) {
      const s = w19Board(id).row.requiredScreens.find(x => (x.dimension as string) === "crsMonitoring")!;
      expect(s, id).toBeDefined();
      expect(s.drugs, id).toEqual(["tebentafusp"]);
      expect(s.detail, id).toMatch(/first three infusions .* at least 16 hours .* cytokine release syndrome \(CRS\)/);
      expect(s.basis, id).toContain("Monitor for at least 16 hours following first three infusions and then as clinically indicated");
      expect(s.sources, id).toEqual(["https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=24a49f57-d2fc-4ffe-9eb1-fe0460c6b067"]);
      // A standing precaution: it never changes the verdict or excludes the option.
      expect(w19Board(id).board.contraindicated.some(c => c.option === id), id).toBe(false);
    }
  });

  it("quotes the HEPZATO KIT label verbatim", () => {
    for (const q of [
      "Severe peri-procedural complications including hemorrhage, hepatocellular injury, and thromboembolic events may occur via hepatic intra-arterial administration of HEPZATO.",
      "Active intracranial metastases or brain lesions with a propensity to bleed",
      "Liver failure, portal hypertension, or known varices at risk for bleeding",
      "Uncorrectable coagulopathy",
      "worsening or new-onset congestive heart failure",
      "Discontinue anticoagulation with warfarin or other oral anticoagulants prior to the procedure; resume when hemostasis has been restored after the procedure, provided no bleeding complications have been observed.",
    ]) expect(HEPZATO_BASIS).toContain(q);
    expect(HEPZATO_BASIS).toContain("4f83c8f7-4cc0-4219-88d5-7cfddce91198");
  });

  it("warns on a prophylactic anticoagulant with each BTK inhibitor, not with pacritinib, and leaves a treatment dose to the therapeutic gate", () => {
    for (const drug of BTK_INHIBITORS) {
      const ids = w19Giving(drug);
      expect(ids.length, drug).toBeGreaterThan(0);
      const [a, ...rest] = w22Alerts(ids[0], { anticoagulation: ["prophylactic"] }, "bleeding-anticoagulation-prophylactic");
      expect(rest, drug).toEqual([]);
      expect(a, drug).toMatchObject({ severity: "warning", dimension: "anticoagulation", drugs: expect.arrayContaining([drug]) });
      expect(a.detail, drug).toMatch(/do not limit that to a treatment dose/);
      expect(w22Alerts(ids[0], { anticoagulation: ["therapeutic"] }, "bleeding-anticoagulation-prophylactic"), drug).toEqual([]);
      expect(w22Alerts(ids[0], { anticoagulation: ["prophylactic", "therapeutic"] }, "bleeding-anticoagulation-prophylactic"), drug).toEqual([]);
      expect(w22Alerts(ids[0], { anticoagulation: ["none"] }, "bleeding-anticoagulation-prophylactic"), drug).toEqual([]);
      // A warning, never an exclusion.
      expect(w19Board(ids[0], { anticoagulation: ["prophylactic"] }).board.contraindicated.some(c => c.option === ids[0]), drug).toBe(false);
    }
    const pacritinib = w19Giving("pacritinib")[0];
    expect(w22Alerts(pacritinib, { anticoagulation: ["prophylactic"] }, "bleeding-anticoagulation-prophylactic")).toEqual([]);
    const gate = SAFETY_GATES.find(x => x.id === "bleeding-anticoagulation-prophylactic")!;
    expect(gate.basis).toContain("Use of either anticoagulant or antiplatelet agents concomitantly with IMBRUVICA increases the risk of major hemorrhage.");
    expect(gate.basis).not.toContain("VONJO");
  });
});

describe("a treatment history the protocol barred", () => {
  it("prints KEYNOTE-A18's bar on prior definitive pelvic radiotherapy as a readable caveat", () => {
    const m = decisionModels.find(x => x.options.some(o => o.id === "gyn-a18"))!;
    const a18Patient = { cancer: "locally-advanced-cervical-cancer", cervicalFigo2014: ["iii-iva"], cnsMetastasisStatus: ["none"] } as Situation;
    const caveatsOf = (atoms: EvaluationContext["atoms"]) =>
      compareOptionsForBoard(g, m, a18Patient, { atoms }).options.find(o => o.id === "gyn-a18")?.caveats ?? [];
    const outside = caveatsOf({ priorDefinitivePelvicRadiotherapy: "given" }).filter(c => c.kind === "prior-therapy-outside");
    expect(outside).toHaveLength(1);
    expect(outside[0].detail).toMatch(/^Definitive pelvic radiotherapy already given for the cervical cancer is outside the enrolment of the trial/);
    expect(outside[0].detail).not.toMatch(/priorDefinitive|gyn-a18|undefined/);
    expect(caveatsOf({ ageYears: 48 }).some(c => c.kind === "prior-therapy-outside")).toBe(false);
  });
});
