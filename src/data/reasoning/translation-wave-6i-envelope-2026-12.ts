import { defineTranslationWave, envelopeTranslation, type EnvelopeTranslationSpec } from "@/lib/reasoning/translation-wave";

// GLOW used CAPOX. The shared SPOTLIGHT/GLOW trial page also covers a different protocol.
const protocol = {
  label: "ClinicalTrials.gov NCT03653507, eligibility criteria",
  url: "https://clinicaltrials.gov/study/NCT03653507",
  checkedOn: "2026-12-21",
};

const bounds = [
  {
    criterion: "ecog",
    population: "people with ECOG 2",
    text: "Subject has ECOG performance status 0 or 1.",
  },
  {
    criterion: "cns",
    population: "people with untreated or progressing brain metastases",
    text: "Subject has a history of central nervous system (CNS) metastases and/or carcinomatous meningitis from gastric/GEJ cancer..",
  },
] as const;

function translate(
  premiseClaimId: string,
  outcome: EnvelopeTranslationSpec["outcome"],
  finding: string,
) {
  return bounds.map(({ criterion, population, text }) =>
    envelopeTranslation({
      id: `${premiseClaimId}-to-${criterion}`,
      criterion,
      premiseClaimId,
      premiseSituation: {
        cancer: "gastric",
        phase: ["metastatic-first-line"],
        resectability: ["locally-advanced", "metastatic"],
        gastricHer2: ["negative"],
        cldn182: ["positive"],
      },
      outcome,
      intervention: ["zolbetuximab", "capox"],
      comparator: ["capox"],
      statement: `It is uncertain whether adding zolbetuximab to CAPOX would help ${population} ${finding}, as it did in GLOW.`,
      assumptionStatement: `For ${population}, adding zolbetuximab to CAPOX would still help people ${finding}, although the size of the benefit could change.`,
      carries: "direction-only",
      failsTo: "source-does-not-apply",
      protocolExclusionStatement: `GLOW excluded ${population}. The source states “${text}”`,
      protocolBasis: { quote: { ...protocol, text } },
    }),
  );
}

export const translationWave6iEnvelope = defineTranslationWave({
  wave: "translation-wave-6i-envelope-2026-12",
  slices: {
    "gastric-gej-treatment": [
      ...translate("gge-glow-os", { endpoint: "overall-survival", timeOrigin: "randomization" },
        "live longer"),
      ...translate("gge-glow-pfs", { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        "live longer without the cancer getting worse"),
    ],
  },
});
