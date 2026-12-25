import { describe, expect, it } from "vitest";
import type { DecisionCardRow, DecisionSituationQuestion } from "../api";
import { evaluateCardAgainstFilters, explainCardIneligibility } from "./decisionReportModel";

function makeCard(
  decisionId: string,
  optionId: string,
  branches: Record<string, string | string[]>[],
): DecisionCardRow {
  return {
    cardKey: `${decisionId}/${optionId}`,
    decisionId,
    optionId,
    sliceId: decisionId,
    label: optionId,
    shortName: optionId,
    studyLabel: "Trial",
    comparisonLabel: "vs Control",
    comparisonMode: "controlled",
    tier: "moderate",
    tierDisplay: "moderate",
    tierRule: "strongest-argument-for",
    cardSummary: { text: "Summary", claims: [] },
    detailNarrative: { text: "Detail", claims: [] },
    branches,
    appliesTo: [],
    intervention: [],
    requiresPrior: [],
    conflictsWith: [],
    claims: [],
    openDefeaters: [],
    papers: [],
    trials: [],
    quotes: [],
    hasAuthoredNarrative: false,
  };
}

const ANAL_SCC_QUESTIONS: DecisionSituationQuestion[] = [
  {
    id: "setting",
    label: "What has your team diagnosed?",
    options: [
      { value: "hsil", label: "Anal HSIL without invasive cancer", cancer: "anal-hsil-precursor" },
      {
        value: "local",
        label: "Anal squamous cell cancer, stage I, II or III, before treatment",
        cancer: "localised-anal-cancer",
        set: { clinicalStage: ["I", "II", "III"] },
      },
      {
        value: "operable",
        label: "Cancer that came back locally and can be removed by surgery",
        cancer: "metastatic-anal-cancer",
        set: { analExtent: ["operable-local-recurrence"] },
      },
      {
        value: "recurrent",
        label: "Cancer that came back locally and cannot be removed by surgery",
        cancer: "metastatic-anal-cancer",
        set: { analExtent: ["inoperable-local-recurrence"] },
      },
      {
        value: "metastatic",
        label: "Cancer that has spread to distant organs",
        cancer: "metastatic-anal-cancer",
        set: { analExtent: ["metastatic"] },
      },
    ],
  },
  {
    id: "anchor",
    label: "For HSIL, do you match the ANCHOR study group?",
    unknownValue: "unknown",
    options: [
      { value: "yes", label: "Yes, all of these apply", set: { analHsilPopulation: ["hiv-age-35-plus-biopsy-confirmed"] } },
      { value: "no", label: "No, I fall outside that group", set: { analHsilPopulation: ["outside-anchor"] } },
      { value: "unknown", label: "Not known or I have invasive cancer" },
    ],
  },
];

const GYN_CERVICAL_QUESTIONS: DecisionSituationQuestion[] = [
  {
    id: "setting",
    label: "Where you are in treatment",
    options: [
      {
        value: "locally-advanced",
        label: "Newly diagnosed, locally advanced, chemoradiotherapy planned",
        cancer: "locally-advanced-cervical-cancer",
      },
      {
        value: "recurrent-first",
        label: "Come back or spread, no treatment for it yet",
        cancer: "recurrent-metastatic-cervical-cancer",
        set: { phase: ["metastatic-first-line"] },
      },
      {
        value: "recurrent-later",
        label: "Come back or spread, after treatment for it",
        cancer: "recurrent-metastatic-cervical-cancer",
        set: { phase: ["metastatic-later-line"] },
      },
    ],
  },
  {
    id: "figo2014",
    label: "FIGO stage, 2014 edition",
    unknownValue: "unknown",
    options: [
      { value: "ib2-iib-node-positive", label: "IB2 to IIB, with lymph nodes involved", set: { cervicalFigo2014: ["ib2-iib-node-positive"] } },
      { value: "iii-iva", label: "III to IVA", set: { cervicalFigo2014: ["iii-iva"] } },
      { value: "other", label: "Another stage", set: { cervicalFigo2014: ["other"] } },
      { value: "unknown", label: "Not known, or another edition" },
    ],
  },
];

describe("evaluateCardAgainstFilters cancer parity (Audit 01 S2)", () => {
  const hsilCard = makeCard("anal-scc-decision", "anal-scc-treat-hsil", [
    { cancer: "anal-hsil-precursor", analHsilPopulation: ["hiv-age-35-plus-biopsy-confirmed"] },
  ]);
  const localAnalCard = makeCard("anal-scc-decision", "anal-scc-mitomycin-crt", [
    { cancer: "localised-anal-cancer", clinicalStage: ["I", "II", "III"] },
  ]);
  const a18Card = makeCard("gyn-cervical-decision", "gyn-a18", [
    { cancer: "locally-advanced-cervical-cancer", cervicalFigo2014: ["ib2-iib-node-positive", "iii-iva"] },
  ]);

  it("marks anal-scc-treat-hsil ineligible when setting selects invasive/recurrent/metastatic anal cancer", () => {
    for (const setting of ["local", "operable", "recurrent", "metastatic"] as const) {
      expect(
        evaluateCardAgainstFilters(
          hsilCard,
          ANAL_SCC_QUESTIONS,
          { setting, anchor: "yes" },
          { cancer: "anal" },
        ),
        `setting=${setting} with reportSituation`,
      ).toBe("ineligible");

      expect(
        evaluateCardAgainstFilters(hsilCard, ANAL_SCC_QUESTIONS, { setting, anchor: "yes" }),
        `setting=${setting} without reportSituation`,
      ).toBe("ineligible");
    }

    expect(
      evaluateCardAgainstFilters(
        hsilCard,
        ANAL_SCC_QUESTIONS,
        { setting: "hsil", anchor: "yes" },
        { cancer: "anal" },
      ),
    ).toBe("applies");
  });

  it("handles cancer-only answer options that have no opt.set dimensions", () => {
    expect(
      evaluateCardAgainstFilters(hsilCard, ANAL_SCC_QUESTIONS, { setting: "hsil" }, { cancer: "anal" }),
    ).toBe("undetermined");
    expect(
      evaluateCardAgainstFilters(localAnalCard, ANAL_SCC_QUESTIONS, { setting: "hsil" }, { cancer: "anal" }),
    ).toBe("ineligible");
  });

  it("explains cancer mismatch when a card is ruled out by branch cancer", () => {
    const reasons = explainCardIneligibility(
      hsilCard,
      ANAL_SCC_QUESTIONS,
      { setting: "local", anchor: "yes" },
      { cancer: "anal" },
    );
    expect(reasons.some(r => r.kind === "situation-mismatch" && /cancer/i.test(r.reason))).toBe(true);
  });

  it("marks subtype-scoped branches undetermined when patient cancer is only the broader parent cancer", () => {
    // Audit 01 S2: gyn-cervical-decision/gyn-a18 (branch locally-advanced-cervical-cancer, patient cervical)
    expect(
      evaluateCardAgainstFilters(
        a18Card,
        GYN_CERVICAL_QUESTIONS,
        { figo2014: "iii-iva" },
        { cancer: "cervical" },
      ),
    ).toBe("undetermined");

    // 3-arg call without reportSituation also treats unanswered cancer-selecting question as undetermined.
    expect(
      evaluateCardAgainstFilters(a18Card, GYN_CERVICAL_QUESTIONS, { figo2014: "iii-iva" }),
    ).toBe("undetermined");

    // Answering the matching cancer subtype settles it to applies.
    expect(
      evaluateCardAgainstFilters(
        a18Card,
        GYN_CERVICAL_QUESTIONS,
        { setting: "locally-advanced", figo2014: "iii-iva" },
        { cancer: "cervical" },
      ),
    ).toBe("applies");

    // Answering a disjoint cancer subtype rules it out.
    expect(
      evaluateCardAgainstFilters(
        a18Card,
        GYN_CERVICAL_QUESTIONS,
        { setting: "recurrent-first", figo2014: "iii-iva" },
        { cancer: "cervical" },
      ),
    ).toBe("ineligible");

    // A contradicted non-cancer dimension still rules it out even when cancer is open.
    expect(
      evaluateCardAgainstFilters(
        a18Card,
        GYN_CERVICAL_QUESTIONS,
        { figo2014: "other" },
        { cancer: "cervical" },
      ),
    ).toBe("ineligible");
  });

  it("allows a branch on a parent cancer when the patient answered a subtype cancer, and respects custom cancerParents", () => {
    const parentBranchCard = makeCard("gyn-cervical-decision", "gyn-broad", [
      { cancer: "cervical", cervicalFigo2014: ["iii-iva"] },
    ]);
    expect(
      evaluateCardAgainstFilters(
        parentBranchCard,
        GYN_CERVICAL_QUESTIONS,
        { setting: "locally-advanced", figo2014: "iii-iva" },
        { cancer: "cervical" },
      ),
    ).toBe("applies");

    const customCard = makeCard("custom-decision", "custom-opt", [
      { cancer: "custom-subtype", clinicalStage: ["II"] },
    ]);
    const customQuestions: DecisionSituationQuestion[] = [
      {
        id: "stage",
        label: "Stage",
        options: [{ value: "II", label: "Stage II", set: { clinicalStage: ["II"] } }],
      },
    ];
    expect(
      evaluateCardAgainstFilters(
        customCard,
        customQuestions,
        { stage: "II" },
        { cancer: "custom-parent" },
        { "custom-subtype": "custom-parent" },
      ),
    ).toBe("undetermined");
    expect(
      evaluateCardAgainstFilters(
        customCard,
        customQuestions,
        { stage: "II" },
        { cancer: "custom-sibling" },
        { "custom-subtype": "custom-parent", "custom-sibling": "custom-parent" },
      ),
    ).toBe("ineligible");
  });
});
