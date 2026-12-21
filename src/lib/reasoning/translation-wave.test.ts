import { isDeepStrictEqual } from "node:util";
import type { NamedSlice } from "@/data/reasoning";
import { TRANSLATION_REVISIONS } from "@/data/reasoning/translation-revisions-2026-12";
import { TRANSLATION_WAVES } from "@/data/reasoning/translation-waves";
import { convexEdition } from "@/lib/convex-edition";
import { describe, expect, it } from "vitest";
import { ArgumentGraph, ClaimSchema, DefeaterSchema, type ArgumentData, type CitedResult } from "./argument";
import { assumptionStatus } from "./transferability";
import { applyTranslationWaves, defineTranslationWave, envelopeTranslation } from "./translation-wave";
import { unsourcedClaimNumbers } from "../../../scripts/reasoning/gate-diagnostics";

function baseGraph(): { data: ArgumentData; results: Map<string, CitedResult> } {
  const results = new Map<string, CitedResult>([
    [
      "r-flaura2-os",
      {
        pmid: "37937763",
        result: {
          id: "r-flaura2-os",
          cohort: "flaura2-itt",
          kind: "relative-effect",
          endpointType: "efficacy",
          endpoint: "overall survival",
          measure: "hazard-ratio",
          estimate: 0.75,
          confidenceInterval: { lower: 0.57, upper: 0.97, levelPercent: 95 },
          source: { quote: "HR 0.75 (95% CI 0.57 to 0.97)" },
        } as unknown as CitedResult["result"],
      },
    ],
  ]);

  const data: ArgumentData = {
    cohorts: [{ id: "flaura2-itt", description: "FLAURA2 ITT", trial: "flaura2" }],
    bindings: [
      {
        result: "r-flaura2-os",
        population: { cancer: "nsclc", clinicalStage: ["IV"], driverAlteration: ["egfr-sensitizing"] },
        endpoint: "overall-survival",
        intervention: ["osimertinib", "carboplatin", "pemetrexed"],
        comparator: ["osimertinib"],
      },
    ],
    claims: [
      {
        id: "flaura2-os",
        statement: "In FLAURA2, osimertinib plus platinum-pemetrexed improved overall survival over osimertinib alone (hazard ratio 0.75, 95% CI 0.57 to 0.97).",
        kind: "effect",
        situation: { cancer: "nsclc", clinicalStage: ["IV"], driverAlteration: ["egfr-sensitizing"] },
        outcome: { endpoint: "overall-survival" },
        intervention: ["osimertinib", "carboplatin", "pemetrexed"],
        comparator: ["osimertinib"],
        evidence: [
          { result: "r-flaura2-os", direction: "supports", inference: "randomized-comparison", applicability: {} },
        ],
        premises: [],
        searches: [],
      },
    ],
    defeaters: [],
    consumers: [],
    inputs: [],
  };
  return { data, results };
}

const protoQuote = (text: string) => ({
  quote: {
    label: "FLAURA2 protocol eligibility (NCT04035486)",
    url: "https://clinicaltrials.gov/study/NCT04035486",
    text,
    checkedOn: "2026-12-20",
  },
});

describe("defineTranslationWave & envelopeTranslation", () => {
  it("builds valid, assumption-audited, contested enrolment-envelope translation claims across all five axes", () => {
    const { data, results } = baseGraph();
    const premiseSituation = data.claims[0]!.situation;

    const wave = defineTranslationWave({
      wave: "test-envelope-wave",
      slices: {
        "metastatic-nsclc": [
          envelopeTranslation({
            id: "flaura2-ecog2-translation",
            criterion: "ecog",
            premiseSituation,
            premiseClaimId: "flaura2-os",
            outcome: { endpoint: "overall-survival" },
            intervention: ["osimertinib", "carboplatin", "pemetrexed"],
            comparator: ["osimertinib"],
            statement:
              "Applying FLAURA2's overall survival benefit (hazard ratio 0.75) to patients with ECOG performance status 2 assumes the relative effect persists despite poorer baseline fitness.",
            assumptionStatement:
              "The relative overall survival effect of adding platinum-pemetrexed to osimertinib holds in patients with ECOG performance status 2.",
            protocolExclusionStatement: "FLAURA2 restricted enrolment to WHO performance status 0 or 1.",
            protocolBasis: protoQuote("World Health Organization performance status of 0 to 1."),
          }),
          envelopeTranslation({
            id: "flaura2-active-cns-translation",
            criterion: "cns",
            premiseSituation,
            premiseClaimId: "flaura2-os",
            outcome: { endpoint: "overall-survival" },
            intervention: ["osimertinib", "carboplatin", "pemetrexed"],
            comparator: ["osimertinib"],
            statement:
              "Extending FLAURA2's survival benefit to patients with active or progressing brain metastases requires extrapolating beyond patients with stable or asymptomatic CNS disease.",
            assumptionStatement:
              "The direction of benefit from adding platinum-pemetrexed to osimertinib holds in active or progressing CNS metastases.",
            protocolExclusionStatement: "FLAURA2 excluded symptomatic unstable brain metastases.",
            protocolBasis: protoQuote("Patients with symptomatic unstable brain metastases were excluded."),
          }),
          envelopeTranslation({
            id: "flaura2-renal-translation",
            criterion: "renal",
            premiseSituation,
            premiseClaimId: "flaura2-os",
            outcome: { endpoint: "overall-survival" },
            intervention: ["osimertinib", "carboplatin", "pemetrexed"],
            comparator: ["osimertinib"],
            statement:
              "Applying FLAURA2's survival benefit to patients with moderate renal impairment assumes pemetrexed-platinum tolerability and relative efficacy hold below the trial's renal clearance threshold.",
            assumptionStatement:
              "Relative survival benefit holds in patients with moderate renal impairment despite pemetrexed renal clearance limits.",
            protocolExclusionStatement: "FLAURA2 required adequate renal clearance for pemetrexed and platinum.",
            protocolBasis: protoQuote("Creatinine clearance >= 45 mL/min required for carboplatin-pemetrexed."),
          }),
          envelopeTranslation({
            id: "flaura2-age-translation",
            criterion: "age",
            premiseSituation,
            premiseClaimId: "flaura2-os",
            outcome: { endpoint: "overall-survival" },
            intervention: ["osimertinib", "carboplatin", "pemetrexed"],
            comparator: ["osimertinib"],
            statement:
              "Applying FLAURA2's survival benefit to older adults assumes the relative effect is maintained despite competing risks and chemotherapy toxicity.",
            assumptionStatement: "Relative survival benefit holds in older adults aged 70 or older.",
            protocolExclusionStatement: "Older adults are underrepresented in combination chemotherapy arms.",
            protocolBasis: protoQuote("Enrolled population median age 61 years."),
          }),
          envelopeTranslation({
            id: "flaura2-cardiac-translation",
            criterion: "cardiac",
            premiseSituation,
            premiseClaimId: "flaura2-os",
            outcome: { endpoint: "overall-survival" },
            intervention: ["osimertinib", "carboplatin", "pemetrexed"],
            comparator: ["osimertinib"],
            statement:
              "Applying FLAURA2's survival benefit to patients with reduced left ventricular ejection fraction assumes benefit outweighs heightened cardiac risk outside the trial envelope.",
            assumptionStatement: "Treatment benefit persists in patients with reduced LVEF.",
            protocolExclusionStatement: "Trial protocol excluded patients with reduced left ventricular ejection fraction.",
            protocolBasis: protoQuote("LVEF >= 50% required at baseline."),
          }),
        ],
      },
    });

    expect(wave.claimCount).toBe(5);
    expect(wave.defeaterCount).toBe(5);

    const parsedClaims = wave.slices["metastatic-nsclc"]!.claims.map(c => ClaimSchema.parse(c));
    const parsedDefeaters = wave.slices["metastatic-nsclc"]!.defeaters.map(d => DefeaterSchema.parse(d));
    const g = new ArgumentGraph(
      { ...data, claims: [...data.claims, ...parsedClaims], defeaters: [...data.defeaters, ...parsedDefeaters] },
      results,
    );

    // Every envelope translation must pass assumptionAudit with zero issues and zero unsourced numbers.
    expect(g.assumptionAudit()).toEqual([]);
    for (const c of parsedClaims) {
      expect(unsourcedClaimNumbers(g, c)).toEqual([]);
      const ref = { claim: c.id, assumption: c.assumptions![0]!.id };
      expect(assumptionStatus(g, ref)).toBe("contested");
    }
  });

  it("applies waves to slices idempotently and rejects unknown slices or duplicate ids", () => {
    const wave = defineTranslationWave({
      wave: "idempotent-wave",
      slices: {
        "metastatic-nsclc": [
          {
            id: "t-one",
            statement: "Carries premise across performance status.",
            situation: { cancer: "nsclc", performanceStatus: ["2"] },
            premises: ["p-1"],
            assumptions: [
              {
                id: "a-1",
                kind: "effect-homogeneity",
                statement: "Effect holds in ECOG 2.",
                bridges: ["performanceStatus"],
                carries: "relative-effect",
                failsTo: "smaller-effect",
                defeater: { statement: "Trial excluded ECOG 2.", basis: protoQuote("ECOG 0-1 only.") },
              },
            ],
          },
        ],
      },
    });

    const baseSlices = [
      ["metastatic-nsclc", { claims: [], defeaters: [], bindings: [], cohorts: [], consumers: [], inputs: [], decisions: [] }],
    ] as const;

    const once = applyTranslationWaves(baseSlices, [wave]);
    expect(once[0]![1].claims).toHaveLength(1);
    expect(once[0]![1].defeaters).toHaveLength(1);

    // Applying a second time (e.g. after promotion into Convex edition) produces no duplicates.
    const twice = applyTranslationWaves(once, [wave]);
    expect(twice[0]![1].claims).toHaveLength(1);
    expect(twice[0]![1].defeaters).toHaveLength(1);

    expect(() =>
      applyTranslationWaves(baseSlices, [
        defineTranslationWave({
          wave: "bad-slice",
          slices: {
            "nonexistent-slice": [
              {
                id: "t-bad",
                statement: "Bad slice.",
                situation: { cancer: "nsclc" },
                premises: ["p-1"],
                assumptions: [
                  {
                    id: "a-1",
                    kind: "mechanism",
                    statement: "Mechanism holds.",
                    bridges: ["cancer"],
                    carries: "direction-only",
                    failsTo: "source-does-not-apply",
                  },
                ],
              },
            ],
          },
        }),
      ]),
    ).toThrow(/unknown slice/);
  });
});

describe("published translation revisions", () => {
  const wave = TRANSLATION_WAVES[0]!;
  const [name, slice] = Object.entries(wave.slices)[0]!;
  const published = {
    claims: slice.claims.map(c => ({ ...c, statement: "Published claim." })),
    defeaters: slice.defeaters.map(d => ({ ...d, statement: "Published defeater." })),
  };
  const revision = { kind: "claim", id: slice.claims[1]!.id, reason: "Correct wording." } as const;
  const single = { ...wave, slices: { [name]: slice } };

  it("replaces only listed claims and defeaters at their published positions", () => {
    const reversed = { claims: [...published.claims].reverse(), defeaters: [...published.defeaters].reverse() };
    const updated = applyTranslationWaves([[name, reversed] as const], [single], [
      revision,
      { kind: "defeater", id: slice.defeaters[0]!.id, reason: "Correct wording." },
    ])[0]![1];
    expect(updated.claims).toEqual(reversed.claims.map(c => c.id === revision.id ? slice.claims[1] : c));
    expect(updated.defeaters).toEqual(reversed.defeaters.map(d => d.id === slice.defeaters[0]!.id ? slice.defeaters[0] : d));
    expect(reversed.claims.every(c => c.statement === "Published claim.")).toBe(true);
  });

  it("rejects revisions missing from either the edition or the waves", () => {
    expect(() => applyTranslationWaves([[name, { ...published, claims: [] }] as const], [single], [revision]))
      .toThrow(/missing from edition/);
    expect(() => applyTranslationWaves([[name, published] as const], [], [revision])).toThrow(/missing from waves/);
  });

  it("lists exactly the published records whose JSON differs from the registered waves", () => {
    const edition = new Map(convexEdition()!.graph.slices as unknown as readonly NamedSlice[]);
    const differences: string[] = [];
    for (const wave of TRANSLATION_WAVES) {
      for (const [name, slice] of Object.entries(wave.slices)) {
        const base = edition.get(name)!;
        for (const [kind, plural] of [["claim", "claims"], ["defeater", "defeaters"]] as const) {
          const records = new Map(base[plural].map(row => [row.id, row] as const));
          for (const row of slice[plural]) {
            const published = records.get(row.id);
            if (published && !isDeepStrictEqual(JSON.parse(JSON.stringify(row)), JSON.parse(JSON.stringify(published)))) {
              differences.push(`${kind}:${row.id}`);
            }
          }
        }
      }
    }
    expect(differences.sort()).toEqual(TRANSLATION_REVISIONS.map(r => `${r.kind}:${r.id}`).sort());
  });
});
