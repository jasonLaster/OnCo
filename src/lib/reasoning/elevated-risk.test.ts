import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateRule, type Rule } from "./criterion";
import type { EvaluationContext } from "./decision";
import { compareOptions } from "./reasoner";
import type { Situation } from "./situation";
import { situationToPatient } from "./trial-eligibility";

const g = argumentGraph();

function evaluateClaimElevatedRisk(claimId: string, situation: Situation, context: EvaluationContext = {}) {
  const claim = g.claims.get(claimId);
  expect(claim?.safetyProfile?.elevatedRiskWhen, `missing elevatedRiskWhen on ${claimId}`).toBeTruthy();
  const rule: Rule = {
    id: `safety-${claimId}`,
    subject: { kind: "option-limit", id: claimId },
    statedAs: "required",
    criterion: claim!.safetyProfile!.elevatedRiskWhen!,
    reach: { kind: "all" },
    source: { kind: "authored-judgement", note: `Safety elevatedRiskWhen for ${claimId}` },
    trust: "checked",
    lost: [],
  };
  const patient = situationToPatient(situation, g.cancerParents, context.patientFacts, context.atoms, context.priorLines);
  return evaluateRule(rule, patient).verdict;
}

/**
 * Audit 10 S3 regression & corpus audit for checked `elevatedRiskWhen` rules.
 *
 * Every checked `elevatedRiskWhen` rule in the pinned edition falls into exactly one bucket:
 * 1. `STATABLE_WITNESSES` (17 rules): fire from a statable `Situation` (and/or `context.priorLines` / `context.atoms`).
 * 2. `CHART_FINDING_ONLY` (6 rules): use a `finding` or `number` atom with no corresponding `Situation` dimension; fire via `patientFacts`.
 * 3. `CONVEX_TEXT_ATOM_QUEUED` (0 rules): all Edition 80 text-atom rewrites (A14–A22) landed.
 */
const STATABLE_WITNESSES: ReadonlyArray<{
  claimId: string;
  situation: Situation;
  context?: EvaluationContext;
  control: Situation;
  controlContext?: EvaluationContext;
}> = [
  {
    claimId: "nsclc-ild-pneumonitis",
    situation: { cancer: "nsclc", priorIld: ["history-of-ild"] },
    control: { cancer: "nsclc", priorIld: ["none"] },
  },
  {
    claimId: "csccm-sot-rejection",
    situation: { cancer: "cutaneous-scc", immuneHistory: ["solid-organ-transplant"] },
    control: { cancer: "cutaneous-scc", immuneHistory: ["none"] },
  },
  {
    claimId: "csccm-sot-graft-loss",
    situation: { cancer: "cutaneous-scc", immuneHistory: ["solid-organ-transplant"] },
    control: { cancer: "cutaneous-scc", immuneHistory: ["none"] },
  },
  {
    claimId: "ks-pembrolizumab-transplant",
    situation: { cancer: "kaposi-sarcoma", immuneHistory: ["solid-organ-transplant"] },
    control: { cancer: "kaposi-sarcoma", immuneHistory: ["none"] },
  },
  {
    claimId: "ks-nivolumab-transplant",
    situation: { cancer: "kaposi-sarcoma", immuneHistory: ["solid-organ-transplant"] },
    control: { cancer: "kaposi-sarcoma", immuneHistory: ["none"] },
  },
  {
    claimId: "tet-cho-t-immune",
    situation: { cancer: "thymic-epithelial", thymicHistology: ["thymoma"] },
    control: { cancer: "thymic-epithelial", thymicHistology: ["thymic-carcinoma"] },
  },
  {
    claimId: "ks-pomalidomide-pregnancy",
    situation: { cancer: "kaposi-sarcoma", pregnancyStatus: ["pregnant"] },
    control: { cancer: "kaposi-sarcoma", pregnancyStatus: ["not-pregnant"] },
  },
  {
    claimId: "colon-capox-diarrhoea-older",
    situation: { cancer: "colorectal", ageBand: ["70-or-older"] },
    control: { cancer: "colorectal", ageBand: ["under-70"] },
  },
  {
    claimId: "tgct-bleomycin-lung",
    situation: { cancer: "testicular-germ-cell", clinicalStage: ["IV"] },
    control: { cancer: "testicular-germ-cell", clinicalStage: ["I"] },
  },
  {
    claimId: "her2-tdm1-toxicity",
    situation: { cancer: "breast-cancer", neoadjuvantPlatinum: ["given"] },
    control: { cancer: "breast-cancer", neoadjuvantPlatinum: ["not-given"] },
  },
  {
    claimId: "olaparib-with-radiotherapy-skin",
    situation: { cancer: "breast-cancer", concurrentSystemicRt: ["olaparib"] },
    control: { cancer: "breast-cancer", concurrentSystemicRt: ["none"] },
  },
  {
    claimId: "hrpos-abemaciclib-toxicity",
    situation: { cancer: "breast-cancer" },
    context: { priorLines: [{ drug: "tamoxifen", outcome: "ongoing" }] },
    control: { cancer: "breast-cancer" },
    controlContext: { priorLines: [{ drug: "tamoxifen", outcome: "completed" }] },
  },
  {
    claimId: "acc-label-cabozantinib-inducer",
    situation: { cancer: "adrenocortical", cyp3a4Comedication: ["strong-inducer"] },
    control: { cancer: "adrenocortical", cyp3a4Comedication: ["none"] },
  },
  {
    claimId: "acc-label-cyp3a",
    situation: { cancer: "adrenocortical" },
    context: { priorLines: [{ drugClass: "cyp3a-substrates", outcome: "ongoing" }] },
    control: { cancer: "adrenocortical" },
    controlContext: { priorLines: [{ drugClass: "cyp3a-substrates", outcome: "completed" }] },
  },
  {
    claimId: "mpn-pacritinib-bleeding",
    situation: { cancer: "primary-myelofibrosis", mfPlatelets: ["below-50"] },
    control: { cancer: "primary-myelofibrosis", mfPlatelets: ["50-to-99"] },
  },
  {
    claimId: "ks-sirolimus-graft",
    situation: { cancer: "kaposi-sarcoma", ksGraft: ["liver"] },
    control: { cancer: "kaposi-sarcoma", ksGraft: ["kidney"] },
  },
  {
    claimId: "ks-paclitaxel-neutrophil",
    situation: { cancer: "kaposi-sarcoma", anc: ["below-1000"] },
    control: { cancer: "kaposi-sarcoma", anc: ["1500-or-higher"] },
  },
];

const CHART_FINDING_ONLY: Readonly<Record<string, NonNullable<EvaluationContext["patientFacts"]>>> = {
  "mpn-fedratinib-encephalopathy": { facts: { "finding:thiamine-deficiency": { values: ["yes"] } } },
  "acc-label-adrenal": { facts: { "finding:pre-existing-adrenal-insufficiency": { values: ["yes"] } } },
  "thy-vandetanib-boxed-qt": { facts: { "finding:hypokalemia": { values: ["yes"] } } },
  "mst-explant": { facts: { "finding:postoperative-radiotherapy": { values: ["yes"] } } },
  "all-inovate-vod-hsct": { facts: { "finding:planned-allogeneic-hsct": { values: ["yes"] } } },
  "acc-label-levels": { facts: { [JSON.stringify(["mitotaneLevel", "mg/L"])]: { min: 25, max: 25 } } },
};

const CONVEX_TEXT_ATOM_QUEUED: readonly string[] = [];

describe("Audit 10 S3: elevatedRiskWhen projection and entailment", () => {
  it.each(STATABLE_WITNESSES)(
    "fires $claimId from a statable patient situation and stays off for control",
    ({ claimId, situation, context, control, controlContext }) => {
      expect(evaluateClaimElevatedRisk(claimId, situation, context)).toBe("met");
      expect(evaluateClaimElevatedRisk(claimId, control, controlContext)).not.toBe("met");
    },
  );

  it("bridges ageBand 70-or-older to ageYears >= 70 and lets explicit contextAtoms.ageYears override", () => {
    expect(evaluateClaimElevatedRisk("colon-capox-diarrhoea-older", { cancer: "colorectal", ageBand: ["70-or-older"] })).toBe("met");
    expect(evaluateClaimElevatedRisk("colon-capox-diarrhoea-older", { cancer: "colorectal", ageBand: ["under-70"] })).toBe("not-met");
    expect(
      evaluateClaimElevatedRisk("colon-capox-diarrhoea-older", { cancer: "colorectal", ageBand: ["70-or-older"] }, { atoms: { ageYears: 65 } }),
    ).toBe("not-met");
    expect(evaluateClaimElevatedRisk("tgct-bleomycin-lung", { cancer: "testicular-germ-cell", ageBand: ["70-or-older"] })).toBe("met");
  });

  it("fires solid-organ-transplant-recipient from ksGraft as well as immuneHistory", () => {
    expect(evaluateClaimElevatedRisk("ks-pembrolizumab-transplant", { cancer: "kaposi-sarcoma", ksGraft: ["kidney"] })).toBe("met");
    expect(evaluateClaimElevatedRisk("ks-nivolumab-transplant", { cancer: "kaposi-sarcoma", ksGraft: ["liver"] })).toBe("met");
  });

  it("elevates option tolerability end-to-end through compareOptions for statable situations", () => {
    const colonModel = decisionModels.find(m => m.id === "colon-adjuvant-decision")!;
    const colonOpt = colonModel.options.find(o => o.id === "opt-colon-capox-3m")!;
    const baseColon = [colonOpt.appliesTo].flat()[0] as Situation;
    const olderColon = compareOptions(g, colonModel, { ...baseColon, ageBand: ["70-or-older"] }).options.find(o => o.id === colonOpt.id)!;
    expect(olderColon.tolerability.standing).toBe("elevated-patient-risk");
    expect(olderColon.tolerability.patientRiskWitnesses).toContain("colon-capox-diarrhoea-older");

    const nsclcModel = decisionModels.find(m => m.id === "nsclc-early-local-decision")!;
    const nsclcOpt = nsclcModel.options.find(o => o.id === "nsclc-early-sublobar-or-sabr")!;
    const baseNsclc = [nsclcOpt.appliesTo].flat()[0] as Situation;
    const ildNsclc = compareOptions(g, nsclcModel, { ...baseNsclc, priorIld: ["history-of-ild"] }).options.find(o => o.id === nsclcOpt.id)!;
    expect(ildNsclc.tolerability.standing).toBe("elevated-patient-risk");
    expect(ildNsclc.tolerability.patientRiskWitnesses).toContain("nsclc-ild-pneumonitis");

    const csccModel = decisionModels.find(m => m.id === "cutaneous-scc-decision")!;
    const csccOpt = csccModel.options.find(o => o.id === "csccm-cemiplimab-advanced")!;
    const baseCscc = [csccOpt.appliesTo].flat()[0] as Situation;
    const sotCscc = compareOptions(g, csccModel, { ...baseCscc, immuneHistory: ["solid-organ-transplant"] }).options.find(o => o.id === csccOpt.id)!;
    expect(sotCscc.tolerability.standing).toBe("elevated-patient-risk");
    expect(sotCscc.tolerability.patientRiskWitnesses).toEqual(
      expect.arrayContaining(["csccm-sot-rejection", "csccm-sot-graft-loss"]),
    );
  });

  it("partitions every checked elevatedRiskWhen rule in the pinned edition with zero regressions", () => {
    const checkedIds = [...g.claims.values()]
      .filter(c => c.kind === "safety" && c.safetyProfile?.trust === "checked" && !c.safetyProfile.lost.length && c.safetyProfile.elevatedRiskWhen)
      .map(c => c.id)
      .sort();

    const statableIds = STATABLE_WITNESSES.map(w => w.claimId);
    const findingOnlyIds = Object.keys(CHART_FINDING_ONLY);
    const allAccounted = [...statableIds, ...findingOnlyIds, ...CONVEX_TEXT_ATOM_QUEUED].sort();

    expect(checkedIds).toEqual(allAccounted);
    expect(statableIds).toHaveLength(17);
    expect(findingOnlyIds).toHaveLength(6);
    expect(CONVEX_TEXT_ATOM_QUEUED).toHaveLength(0);

    // Chart-fact-only rules fire when the structured finding or number is supplied via patientFacts.
    for (const [claimId, patientFacts] of Object.entries(CHART_FINDING_ONLY)) {
      expect(
        evaluateClaimElevatedRisk(claimId, { cancer: "primary-myelofibrosis" }, { patientFacts }),
        claimId,
      ).toBe("met");
    }
    // Verify secondary structured branches added in A14, A17, and A22.
    expect(evaluateClaimElevatedRisk("mpn-pacritinib-bleeding", { cancer: "primary-myelofibrosis", platelets: ["below-50000"] })).toBe("met");
    expect(evaluateClaimElevatedRisk("tgct-bleomycin-lung", { cancer: "testicular-germ-cell", renalFunction: ["crcl-30-to-59"] })).toBe("met");
    expect(evaluateClaimElevatedRisk("tgct-bleomycin-lung", { cancer: "testicular-germ-cell" }, { atoms: { creatinineClearanceMlMin: 70 } })).toBe("met");
    expect(evaluateClaimElevatedRisk("acc-label-adrenal", { cancer: "adrenocortical" }, {
      patientFacts: { facts: { "finding:shock-severe-trauma-or-infection": { values: ["yes"] } } },
    })).toBe("met");
  });
});
