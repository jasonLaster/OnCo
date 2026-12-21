import { translationHotspotSkips } from "@/data/reasoning/translation-hotspot-skips";
import { argumentGraph, decisionModels, reasoningSlices } from "@/data/reasoning";
import { translationPairSkips } from "@/data/reasoning/translation-pair-skips";
import { envelopeGraph } from "./tumor-board";
import { describe, expect, it } from "vitest";
import { ArgumentGraph, type ArgumentData, type CitedResult } from "./argument";
import type { DecisionModel } from "./decision";
import { discoverTranslationCandidates, envelopeSourceNamesAxis, excludedEnvelopeAxes, isProcessOptionLabel, optionsCanCoapply } from "./translation-candidates";

const quote = {
  label: "Protocol",
  url: "https://clinicaltrials.gov/study/NCT00000001",
  text: "ECOG 0-1, age 18-70, brain metastases excluded, CrCl >= 60 mL/min, LVEF >= 50%.",
  checkedOn: "2026-12-20",
};

const search = (ongoingTrials?: string[]) => [
  {
    registry: "clinicaltrials.gov" as const,
    query: "drug-a vs drug-b",
    url: "https://clinicaltrials.gov/",
    on: "2026-12-20",
    found: ongoingTrials?.length ?? 0,
    reading: "No completed randomized trial found.",
    ...(ongoingTrials ? { ongoingTrials } : {}),
  },
];

function buildFixture() {
  const results = new Map<string, CitedResult>([
    [
      "res-a",
      {
        pmid: "10000001",
        result: {
          id: "res-a",
          cohort: "coh-a",
          kind: "relative-effect",
          endpointType: "efficacy",
          endpoint: "overall survival",
          measure: "hazard-ratio",
          estimate: 0.72,
          confidenceInterval: { lower: 0.58, upper: 0.89, levelPercent: 95 },
          source: { quote: "HR 0.72 (95% CI 0.58-0.89)" },
        } as unknown as CitedResult["result"],
      },
    ],
    [
      "res-b",
      {
        pmid: "10000002",
        result: {
          id: "res-b",
          cohort: "coh-b",
          kind: "relative-effect",
          endpointType: "efficacy",
          endpoint: "overall survival",
          measure: "hazard-ratio",
          estimate: 0.76,
          confidenceInterval: { lower: 0.61, upper: 0.95, levelPercent: 95 },
          source: { quote: "HR 0.76 (95% CI 0.61-0.95)" },
        } as unknown as CitedResult["result"],
      },
    ],
    [
      "res-empty-cmp",
      {
        pmid: "10000003",
        result: {
          id: "res-empty-cmp",
          cohort: "coh-c",
          kind: "relative-effect",
          endpointType: "efficacy",
          endpoint: "overall survival",
          measure: "hazard-ratio",
          estimate: 0.80,
          confidenceInterval: { lower: 0.65, upper: 0.98, levelPercent: 95 },
          source: { quote: "HR 0.80 (95% CI 0.65-0.98)" },
        } as unknown as CitedResult["result"],
      },
    ],
  ]);

  const data: ArgumentData = {
    cohorts: [
      {
        id: "coh-a",
        description: "Trial A cohort",
        trial: "trial-a",
        envelope: {
          ecogMax: 1,
          ageMin: 18,
          ageMax: 70,
          cns: "excluded",
          renalMinCrCl: 60,
          lvefMin: 50,
          sources: [quote],
        },
      },
      { id: "coh-b", description: "Trial B cohort", trial: "trial-b" },
      { id: "coh-c", description: "Trial C cohort", trial: "trial-c" },
    ],
    bindings: [
      {
        result: "res-a",
        population: { cancer: "nsclc", clinicalStage: ["IV"] },
        endpoint: "overall-survival",
        intervention: ["osimertinib"],
        comparator: ["gefitinib"],
      },
      {
        result: "res-b",
        population: { cancer: "nsclc", clinicalStage: ["IV"] },
        endpoint: "overall-survival",
        intervention: ["amivantamab"],
        comparator: ["gefitinib"],
      },
      {
        result: "res-empty-cmp",
        population: { cancer: "nsclc", clinicalStage: ["IV"] },
        endpoint: "overall-survival",
        intervention: ["lazertinib"],
        comparator: [],
      },
    ],
    claims: [
      {
        id: "claim-a-os",
        statement: "Osimertinib improved OS versus gefitinib (HR 0.72).",
        kind: "effect",
        situation: { cancer: "nsclc", clinicalStage: ["IV"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["osimertinib"],
        comparator: ["gefitinib"],
        evidence: [{ result: "res-a", direction: "supports", inference: "randomized-comparison", applicability: {} }],
        premises: [],
        searches: [],
      },
      {
        id: "claim-b-os",
        statement: "Amivantamab improved OS versus gefitinib (HR 0.76).",
        kind: "effect",
        situation: { cancer: "nsclc", clinicalStage: ["IV"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["amivantamab"],
        comparator: ["gefitinib"],
        evidence: [{ result: "res-b", direction: "supports", inference: "randomized-comparison", applicability: {} }],
        premises: [],
        searches: [],
      },
      {
        id: "claim-c-os",
        statement: "Lazertinib improved OS (HR 0.80).",
        kind: "effect",
        situation: { cancer: "nsclc", clinicalStage: ["IV"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["lazertinib"],
        comparator: [],
        evidence: [
          { result: "res-empty-cmp", direction: "supports", inference: "randomized-comparison", applicability: {} },
        ],
        premises: [],
        searches: [],
      },
      {
        id: "no-head-to-head-osi-ami",
        statement: "No randomized trial compares osimertinib directly against amivantamab.",
        kind: "absence",
        situation: { cancer: "nsclc", clinicalStage: ["IV"] },
        intervention: ["osimertinib"],
        comparator: ["amivantamab"],
        evidence: [],
        premises: [],
        searches: search(["NCT09999999"]),
      },
    ],
    defeaters: [],
    consumers: [],
    inputs: [],
  };

  const models: DecisionModel[] = [
    {
      id: "nsclc-stage4-decision",
      title: "Stage IV NSCLC",
      situation: { cancer: "nsclc", clinicalStage: ["IV"] },
      options: [
        {
          id: "opt-osi",
          label: "Osimertinib",
          intervention: ["osimertinib"],
          appliesTo: { cancer: "nsclc", clinicalStage: ["IV"] },
          argumentsFor: [{ claim: "claim-a-os", summary: "OS benefit" }],
          argumentsAgainst: [],
          uncertainties: ["no-head-to-head-osi-ami"],
          requiresPrior: [],
          conflictsWith: [],
        },
        {
          id: "opt-ami",
          label: "Amivantamab",
          intervention: ["amivantamab"],
          appliesTo: { cancer: "nsclc", clinicalStage: ["IV"] },
          argumentsFor: [{ claim: "claim-b-os", summary: "OS benefit" }],
          argumentsAgainst: [],
          uncertainties: ["no-head-to-head-osi-ami"],
          requiresPrior: [],
          conflictsWith: [],
        },
      ],
    },
  ];

  const sliceByClaim = new Map(data.claims.map(c => [c.id, "metastatic-nsclc"]));
  const sliceByModel = new Map([["nsclc-stage4-decision", "metastatic-nsclc"]]);
  return { g: new ArgumentGraph(data, results), data, results, models, sliceByClaim, sliceByModel };
}

describe("discoverTranslationCandidates", () => {
  it("finds unbridged absences (including those with ongoingTrials), competing pairs, envelope hotspots, and anchored pairs", () => {
    const { g, models, sliceByClaim, sliceByModel } = buildFixture();
    const report = discoverTranslationCandidates(g, models, { sliceByClaim, sliceByModel });

    expect(report.summary.slicesWithoutTranslations).toBe(1);
    expect(report.unbridgedAbsences).toHaveLength(1);
    expect(report.unbridgedAbsences[0]).toMatchObject({
      slice: "metastatic-nsclc",
      claimId: "no-head-to-head-osi-ami",
      hasOngoingTrials: true,
      ongoingTrials: ["NCT09999999"],
      decisionModels: ["nsclc-stage4-decision"],
    });
    expect(report.unbridgedAbsences[0]!.candidatePremises).toEqual(["claim-a-os", "claim-b-os"]);

    expect(report.competingOptionPairs).toHaveLength(1);
    expect(report.competingOptionPairs[0]).toMatchObject({
      optionA: "opt-osi",
      optionB: "opt-ami",
      sharedAbsenceIds: ["no-head-to-head-osi-ami"],
      triage: null,
    });
    expect(report.summary.competingOptionPairsOpen).toBe(1);
    expect(report.summary.competingOptionPairsProcessOption).toBe(0);
    expect(report.summary.competingOptionPairsNoLeadEvidence).toBe(0);

    // All 5 protocol bounds in coh-a (ecog<=1, age<=70, cns excluded, CrCl>=60, LVEF>=50) surface as hotspots.
    expect(report.envelopeHotspots).toHaveLength(5);
    expect(report.summary.envelopeHotspotsByCriterion).toEqual({
      ecog: 1,
      age: 1,
      cns: 1,
      renal: 1,
      cardiac: 1,
    });

    // claim-a-os and claim-b-os share comparator gefitinib -> anchored indirect pair; claim-c-os has empty comparator.
    expect(report.anchoredIndirectPairs).toHaveLength(1);
    expect(report.anchoredIndirectPairs[0]).toMatchObject({
      anchor: ["gefitinib"],
      interventionA: ["amivantamab"],
      interventionB: ["osimertinib"],
    });
    expect(report.summary.emptyComparatorRandomizedHrs).toBe(1);
  });

  it("suppresses candidates once a typed translation claim bridges the absence, option pair, and envelope axis", () => {
    const { data, results, models, sliceByClaim, sliceByModel } = buildFixture();
    data.claims.push(
      {
        id: "osi-vs-ami-indirect-translation",
        statement: "Comparing osimertinib against amivantamab rests on indirect comparison through gefitinib.",
        kind: "translation",
        situation: { cancer: "nsclc", clinicalStage: ["IV"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["osimertinib"],
        comparator: ["amivantamab"],
        premises: ["claim-a-os", "claim-b-os", "no-head-to-head-osi-ami"],
        evidence: [],
        searches: [],
        assumptions: [
          {
            id: "transitivity-via-gefitinib",
            kind: "effect-homogeneity",
            statement: "Relative effects against gefitinib are transitive across trials.",
            from: ["claim-a-os", "claim-b-os"],
            bridges: ["intervention", "comparator"],
            carries: "direction-only",
            failsTo: "unknown-direction",
            untestedPer: "no-head-to-head-osi-ami",
          },
        ],
      },
      {
        id: "osi-ecog2-translation",
        statement: "Applying osimertinib to ECOG 2 patients assumes the relative OS effect extends beyond ECOG 0-1.",
        kind: "translation",
        situation: { cancer: "nsclc", clinicalStage: ["IV"], performanceStatus: ["2"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["osimertinib"],
        comparator: ["gefitinib"],
        premises: ["claim-a-os"],
        evidence: [],
        searches: [],
        assumptions: [
          {
            id: "ecog-transfer",
            kind: "effect-homogeneity",
            statement: "Relative OS benefit holds in ECOG 2 despite trial exclusion.",
            from: ["claim-a-os"],
            bridges: ["performanceStatus"],
            carries: "relative-effect",
            failsTo: "smaller-effect",
          },
        ],
      },
    );
    sliceByClaim.set("osi-vs-ami-indirect-translation", "metastatic-nsclc");
    sliceByClaim.set("osi-ecog2-translation", "metastatic-nsclc");

    const g = new ArgumentGraph(data, results);
    const report = discoverTranslationCandidates(g, models, { sliceByClaim, sliceByModel });

    expect(report.unbridgedAbsences).toHaveLength(0);
    expect(report.competingOptionPairs).toHaveLength(0);
    expect(report.anchoredIndirectPairs).toHaveLength(0);
    // ECOG axis is now bridged, leaving the other 4 axes (age, cns, renal, cardiac).
    expect(report.envelopeHotspots).toHaveLength(4);
    expect(report.envelopeHotspots.some(h => h.criterion === "ecog")).toBe(false);
  });

  it("ignores non-overlapping decision options and permissive protocol envelopes", () => {
    const optA = {
      id: "a",
      label: "A",
      intervention: ["osimertinib"],
      appliesTo: { cancer: "nsclc", driverAlteration: ["egfr-sensitizing" as const] },
      argumentsFor: [],
      argumentsAgainst: [],
      uncertainties: [],
      requiresPrior: [],
      conflictsWith: [],
    };
    const optB = {
      id: "b",
      label: "B",
      intervention: ["alectinib"],
      appliesTo: { cancer: "nsclc", driverAlteration: ["alk-rearranged" as const] },
      argumentsFor: [],
      argumentsAgainst: [],
      uncertainties: [],
      requiresPrior: [],
      conflictsWith: [],
    };
    expect(optionsCanCoapply(optA, optB)).toBe(false);

    const permissive = excludedEnvelopeAxes({
      ecogMax: 2,
      ageMin: 18,
      cns: "active-allowed",
      renalMinCrCl: 30,
      lvefMin: 40,
      sources: [quote],
    });
    expect(permissive).toEqual([]);
  });
});

describe("isProcessOptionLabel", () => {
  it("catches process steps but not a drug that follows another therapy", () => {
    for (const l of ["Review the timing of postoperative radiotherapy", "Discuss whether to stop pembrolizumab", "Active surveillance with curative treatment still possible", "No radioactive iodine after total thyroidectomy"]) {
      expect(isProcessOptionLabel(l)).toBe(true);
    }
    for (const l of ["Sacituzumab govitecan following two to four metastatic chemotherapies", "Adjuvant tamoxifen with ovarian suppression", "Capivasertib plus fulvestrant after ribociclib"]) {
      expect(isProcessOptionLabel(l)).toBe(false);
    }
  });
});

describe("envelopeSourceNamesAxis", () => {
  it("accepts a source that names the axis and rejects stage-only wording for CNS", () => {
    expect(envelopeSourceNamesAxis("cns", [{ text: "Patients with untreated brain metastases were excluded." }])).toBe(true);
    expect(envelopeSourceNamesAxis("cns", [{ text: "Has previously untreated locally advanced non-metastatic (M0) TNBC" }, { text: "Metastatic disease or node-negative disease." }])).toBe(false);
    expect(envelopeSourceNamesAxis("ecog", [{ text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1" }])).toBe(true);
    expect(envelopeSourceNamesAxis("renal", [{ text: "Calculated creatinine clearance >= 30 mL/min" }])).toBe(true);
    expect(envelopeSourceNamesAxis("cardiac", [{ text: "Age >= 18 years" }])).toBe(false);
  });
});

describe("written pair skips", () => {
  it("keeps a reviewed pair out of drug-only coverage and open priority", () => {
    const { data, results, models } = buildFixture();
    data.claims.push({
      id: "other-decision",
      kind: "translation",
      statement: "The same drugs are compared at a different decision point.",
      situation: { cancer: "nsclc" },
      outcome: { endpoint: "overall-survival" },
      intervention: ["osimertinib"],
      comparator: ["amivantamab"],
      premises: ["claim-a-os"],
      evidence: [],
      searches: [],
      assumptions: [],
    });
    const g = new ArgumentGraph(data, results);
    const skip = translationPairSkips[0]!;
    const model = models[0]!;
    const reviewed = {
      ...model,
      options: model.options.map((o, i) => ({ ...o, id: i ? skip.optionB : skip.optionA })),
    };
    const baseline = discoverTranslationCandidates(g, [reviewed]);
    expect(baseline.summary.competingOptionPairsClosedByClaim).toBe(1);
    const report = discoverTranslationCandidates(g, [reviewed], {
      sliceByModel: new Map([[model.id, skip.slice]]),
    });
    expect(report.competingOptionPairs).toMatchObject([{ triage: "written-skip", skipReason: skip.reason }]);
    expect(report.summary.competingOptionPairsClosedByClaim).toBe(0);
    expect(report.summary.competingOptionPairsOpen).toBe(0);
    expect(report.summary.competingOptionPairsWrittenSkip).toBe(1);
  });

  it("resolves each unique, explained registry entry to a census pair", () => {
    const sliceByModel = new Map<string, string>();
    for (const { slice, decisionIds } of reasoningSlices) {
      for (const id of decisionIds) sliceByModel.set(id, slice);
    }
    const report = discoverTranslationCandidates(argumentGraph(), decisionModels, { sliceByModel });
    const key = ({ slice, optionA, optionB }: { slice: string; optionA: string; optionB: string }) =>
      JSON.stringify([slice, optionA, optionB]);
    const resolved = new Map(report.competingOptionPairs.filter(p => p.triage === "written-skip")
      .map(p => [key(p), p.skipReason]));
    expect(new Set(translationPairSkips.map(key)).size).toBe(translationPairSkips.length);
    expect(resolved.size).toBe(translationPairSkips.length);
    for (const entry of translationPairSkips) {
      expect(entry.reason.trim()).not.toBe("");
      expect(resolved.get(key(entry)), key(entry)).toBe(entry.reason);
    }
  });
});

describe("written hotspot skips", () => {
  it("applies a review only to the named axis when a source names it", () => {
    const { data, results, models } = buildFixture();
    const skip = translationHotspotSkips[0]!;
    data.claims[0]!.id = skip.premiseClaimId;
    models[0]!.options[0]!.argumentsFor[0]!.claim = skip.premiseClaimId;
    const census = () => discoverTranslationCandidates(new ArgumentGraph(data, results), models);
    const report = census();
    expect(report.envelopeHotspots.find(h => h.criterion === skip.criterion))
      .toMatchObject({ triage: "written-skip", skipReason: skip.reason });
    expect(report.summary.envelopeHotspotsWrittenSkip).toBe(1);
    expect(report.summary.envelopeHotspotsNoAxisQuote).toBe(0);
    expect(report.summary.envelopeHotspotsOpen).toBe(4);

    data.cohorts[0]!.envelope!.sources = [{ ...quote, text: "Stage III disease." }];
    const unquoted = census().envelopeHotspots.find(h => h.criterion === skip.criterion);
    expect(unquoted?.triage).toBe("no-axis-quote");
    expect(unquoted?.skipReason).toBeUndefined();
  });

  it("resolves every unique, explained review to an otherwise open hotspot", () => {
    const g = argumentGraph();
    const report = discoverTranslationCandidates(g, decisionModels, { envelopeGraph: envelopeGraph(g) });
    const key = ({ premiseClaimId, criterion }: { premiseClaimId: string; criterion: string }) =>
      JSON.stringify([premiseClaimId, criterion]);
    const resolved = new Map(report.envelopeHotspots.filter(h => h.triage === "written-skip")
      .map(h => [key(h), h.skipReason]));
    expect(new Set(translationHotspotSkips.map(key)).size).toBe(translationHotspotSkips.length);
    for (const entry of translationHotspotSkips) {
      expect(entry.reason.trim()).not.toBe("");
      expect(resolved.get(key(entry)), key(entry)).toBe(entry.reason);
    }
  });
});
