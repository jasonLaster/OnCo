import { defineTranslationWave, envelopeTranslation, type EnvelopeTranslationSpec } from "@/lib/reasoning/translation-wave";

// Keep the protocol wording and source check date from each resolved cohort.
// A general exclusion of distant disease is not a separate CNS restriction.
type Bound = { criterion: "ecog" | "cns"; trial: string; eligibility?: string; quote: {
  label: string; url: string; text: string; checkedOn: string;
} };

function translate(
  bounds: Bound[],
  finding: string,
  premise: Pick<EnvelopeTranslationSpec, "premiseClaimId" | "premiseSituation" | "outcome" | "intervention" | "comparator" | "regimen">,
  singleArm = false,
) {
  return bounds.map(({ criterion, trial, eligibility, quote }) => {
    const ecog = criterion === "ecog";
    const group = ecog ? "people with ECOG 2"
      : eligibility ? "people with brain metastases who fall outside the trial’s stated criteria"
      : "people with untreated or progressing brain metastases";
    const scope = ecog ? "a similar relative effect" : "the same direction of effect";
    return envelopeTranslation({
      ...premise,
      id: `${premise.premiseClaimId}-to-${criterion}`,
      criterion,
      carries: singleArm || !ecog ? "direction-only" : "relative-effect",
      failsTo: singleArm || !ecog ? "source-does-not-apply" : "smaller-effect",
      statement: eligibility
        ? `${eligibility} It is uncertain whether ${finding} applies to ${group}.`
        : `${trial} leaves it uncertain whether ${finding} can guide expectations for ${group}.`,
      assumptionStatement: singleArm
        ? `Applying ${finding} to ${group} assumes the observation remains informative without predicting a rate or a benefit over another treatment.`
        : `Applying ${finding} to ${group} assumes ${scope} in this group.`,
      protocolExclusionStatement: eligibility
        ? `${eligibility} The eligibility criteria state “${quote.text}”`
        : `${trial} did not directly test this assumption for ${group}. The eligibility criteria state “${quote.text}”`,
      protocolBasis: { quote },
    });
  });
}

const rubyEcog: Bound = {
  trial: "RUBY", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03981796, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03981796",
    text: "Participant has an ECOG performance status of 0 or 1.",
    checkedOn: "2026-12-12",
  },
};
const nrgGy018Keynote868Cns: Bound = {
  trial: "NRG-GY018", criterion: "cns",
  eligibility: "NRG-GY018 allowed people with treated brain metastases if follow-up scans showed no progression, they were clinically stable and they had been off steroids for at least four weeks before the second registration step.",
  quote: {
    label: "ClinicalTrials.gov NCT03914612, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03914612",
    text: "Patients with treated brain metastases are eligible if follow-up brain imaging after central nervous system (CNS)-directed therapy shows no evidence of progression, and they have been off steroids for at least 4 weeks prior to Step 2 registration and remain clinically stable.",
    checkedOn: "2026-12-12",
  },
};
const duoEEcog: Bound = {
  trial: "DUO-E", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT04269200, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04269200",
    text: "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 within 7 days of starting study treatment.",
    checkedOn: "2026-12-12",
  },
};
const duoECns: Bound = {
  trial: "DUO-E", criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT04269200, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04269200",
    text: "Brain metastases or spinal cord compression.",
    checkedOn: "2026-12-12",
  },
};
const keynote775Ecog: Bound = {
  trial: "KEYNOTE-775", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03517449, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03517449",
    text: "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 within 7 days of starting study treatment.",
    checkedOn: "2026-12-12",
  },
};
const keynote826Ecog: Bound = {
  trial: "KEYNOTE-826", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03635567, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03635567",
    text: "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1 within 14 days prior to randomization",
    checkedOn: "2026-12-12",
  },
};
const keynote826Cns: Bound = {
  trial: "KEYNOTE-826", criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT03635567, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03635567",
    text: "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis. Participants with known brain metastases may participate provided that the brain metastases have been previously treated (except with chemotherapy) and are radiographically stable.",
    checkedOn: "2026-12-12",
  },
};
const keynoteA18Ecog: Bound = {
  trial: "KEYNOTE-A18", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT04221945, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04221945",
    text: "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 within 7 days prior to the first dose of study treatment",
    checkedOn: "2026-12-12",
  },
};
const interlaceEcog: Bound = {
  trial: "INTERLACE", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT01566240, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01566240",
    text: "ECOG performance status 0 - 1",
    checkedOn: "2026-12-12",
  },
};
const cPostEcog: Bound = {
  trial: "C-POST", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03969004, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03969004",
    text: "Eastern Cooperative Oncology Group performance status (ECOG PS) ≤1",
    checkedOn: "2026-12-12",
  },
};
const neoadjuvantCemiplimabCsccEcog: Bound = {
  trial: "The neoadjuvant cemiplimab trial", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT04154943, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04154943",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const empowerCscc1Ecog: Bound = {
  trial: "EMPOWER-CSCC-1", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02760498, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02760498",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status ≤1",
    checkedOn: "2026-12-12",
  },
};
const keynote629Ecog: Bound = {
  trial: "KEYNOTE-629", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03284424, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03284424",
    text: "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1 within 10 days prior to the start of study treatment.",
    checkedOn: "2026-12-12",
  },
};
const admecOEcog: Bound = {
  trial: "ADMEC-O", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02196961, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02196961",
    text: "ECOG performance status 0 or 1.",
    checkedOn: "2026-12-12",
  },
};
const javelinMerkel200PartBEcog: Bound = {
  trial: "JAVELIN Merkel Part B", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02155647, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02155647",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1",
    checkedOn: "2026-12-17",
  },
};
const javelinMerkel200PartBCns: Bound = {
  trial: "JAVELIN Merkel Part B", criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT02155647, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02155647",
    text: "Participants with active central nervous system (CNS) metastases are excluded. Participants with a history of treated CNS metastases (by surgery or radiation therapy) are not eligible unless they have fully recovered from treatment, demonstrated no progression for at least 2 months, and do not require continued steroid therapy",
    checkedOn: "2026-12-17",
  },
};
const keynote017Ecog: Bound = {
  trial: "KEYNOTE-017", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02267603, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02267603",
    text: "Have a performance status of =\\< 1 on the Eastern Cooperative Oncology Group (ECOG) performance scale",
    checkedOn: "2026-12-12",
  },
};
const keynote017Cns: Bound = {
  trial: "KEYNOTE-017", criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT02267603, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02267603",
    text: "Patient has known active central nervous system (CNS) metastases and/or carcinomatous meningitis",
    checkedOn: "2026-12-12",
  },
};
const pod1um201Ecog: Bound = {
  trial: "POD1UM-201", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03599713, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03599713",
    text: "Eastern Cooperative Oncology Group performance status of 0 to 1.",
    checkedOn: "2026-12-12",
  },
};
const pod1um201Cns: Bound = {
  trial: "POD1UM-201", criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT03599713, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03599713",
    text: "Known central nervous system (CNS) metastases and/or carcinomatous meningitis.",
    checkedOn: "2026-12-12",
  },
};
const javelinMerkel200PartAEcog: Bound = {
  trial: "JAVELIN Merkel Part A", criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02155647, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02155647",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1",
    checkedOn: "2026-12-12",
  },
};
const javelinMerkel200PartACns: Bound = {
  trial: "JAVELIN Merkel Part A", criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT02155647, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02155647",
    text: "Participants with active central nervous system (CNS) metastases are excluded. Participants with a history of treated CNS metastases (by surgery or radiation therapy) are not eligible unless they have fully recovered from treatment, demonstrated no progression for at least 2 months, and do not require continued steroid therapy",
    checkedOn: "2026-12-12",
  },
};

export const translationWave6aEnvelope = defineTranslationWave({
  wave: "translation-wave-6a-envelope-2026-12",
  slices: {
    "gynae-endometrial-cervical": [
      ...translate([rubyEcog],
        "the progression-free survival advantage with dostarlimab in deficient repair or high microsatellite instability",
        {
          premiseClaimId: "gyn-ruby-d-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], mismatchRepair: ["deficient"], endometrialHistory: ["untreated", "adjuvant-6-to-under-12m", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["dostarlimab", "carboplatin", "paclitaxel"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "then-dostarlimab",
        }),
      ...translate([rubyEcog],
        "the interim overall survival estimate favouring dostarlimab in deficient repair or high microsatellite instability",
        {
          premiseClaimId: "gyn-ruby-d-os",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], mismatchRepair: ["deficient"], endometrialHistory: ["untreated", "adjuvant-6-to-under-12m", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["dostarlimab", "carboplatin", "paclitaxel"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "then-dostarlimab",
        }),
      ...translate([nrgGy018Keynote868Cns],
        "the progression-free survival advantage with pembrolizumab in deficient repair",
        {
          premiseClaimId: "gyn-gy018-d-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], mismatchRepair: ["deficient"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "carboplatin", "paclitaxel"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "then-pembrolizumab",
        }),
      ...translate([duoEEcog, duoECns],
        "the progression-free survival advantage with durvalumab followed by durvalumab maintenance",
        {
          premiseClaimId: "gyn-duo-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["durvalumab", "carboplatin", "paclitaxel"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "then-durvalumab",
        }),
      ...translate([duoEEcog, duoECns],
        "the exploratory progression-free survival finding favouring durvalumab in deficient repair",
        {
          premiseClaimId: "gyn-duo-d-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], mismatchRepair: ["deficient"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["durvalumab", "carboplatin", "paclitaxel"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "then-durvalumab",
        }),
      ...translate([duoEEcog, duoECns],
        "the interim overall survival estimate favouring durvalumab (also consistent with no difference)",
        {
          premiseClaimId: "gyn-duo-os",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["durvalumab", "carboplatin", "paclitaxel"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "then-durvalumab",
        }),
      ...translate([duoEEcog, duoECns],
        "the progression-free survival advantage with durvalumab followed by durvalumab and olaparib",
        {
          premiseClaimId: "gyn-duo-ola-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["durvalumab", "carboplatin", "paclitaxel", "olaparib"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "olaparib-only-during-durvalumab-maintenance",
        }),
      ...translate([duoEEcog, duoECns],
        "the exploratory progression-free survival finding favouring durvalumab with maintenance olaparib in deficient repair",
        {
          premiseClaimId: "gyn-duo-ola-d-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], mismatchRepair: ["deficient"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["durvalumab", "carboplatin", "paclitaxel", "olaparib"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "olaparib-only-during-durvalumab-maintenance",
        }),
      ...translate([duoEEcog, duoECns],
        "the interim overall survival estimate favouring durvalumab followed by durvalumab and olaparib",
        {
          premiseClaimId: "gyn-duo-ola-os",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["durvalumab", "carboplatin", "paclitaxel", "olaparib"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "olaparib-only-during-durvalumab-maintenance",
        }),
      ...translate([nrgGy018Keynote868Cns],
        "the progression-free survival advantage with pembrolizumab in proficient repair",
        {
          premiseClaimId: "gyn-gy018-p-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], mismatchRepair: ["proficient"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "carboplatin", "paclitaxel"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "then-pembrolizumab",
        }),
      ...translate([duoEEcog, duoECns],
        "the exploratory progression-free survival finding favouring durvalumab in proficient repair",
        {
          premiseClaimId: "gyn-duo-p-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], mismatchRepair: ["proficient"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["durvalumab", "carboplatin", "paclitaxel"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "then-durvalumab",
        }),
      ...translate([duoEEcog, duoECns],
        "the exploratory progression-free survival finding favouring durvalumab with maintenance olaparib in proficient repair",
        {
          premiseClaimId: "gyn-duo-ola-p-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-first-line"], mismatchRepair: ["proficient"], endometrialHistory: ["untreated", "adjuvant-at-least-12m"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["durvalumab", "carboplatin", "paclitaxel", "olaparib"],
          comparator: ["carboplatin", "paclitaxel"],
          regimen: "olaparib-only-during-durvalumab-maintenance",
        }),
      ...translate([keynote775Ecog],
        "the overall survival advantage of lenvatinib plus pembrolizumab over chemotherapy in proficient repair",
        {
          premiseClaimId: "gyn-k775-p-os",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-later-line"], mismatchRepair: ["proficient"], endometrialHistory: ["progression-after-platinum-no-prior-pd-or-vegf"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["lenvatinib", "pembrolizumab"],
          comparator: ["doxorubicin", "paclitaxel"],
          regimen: "versus-either-doxorubicin-or-paclitaxel",
        }),
      ...translate([keynote775Ecog],
        "the overall survival advantage of lenvatinib plus pembrolizumab over chemotherapy after platinum",
        {
          premiseClaimId: "gyn-k775-os",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-later-line"], endometrialHistory: ["progression-after-platinum-no-prior-pd-or-vegf"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["lenvatinib", "pembrolizumab"],
          comparator: ["doxorubicin", "paclitaxel"],
          regimen: "versus-either-doxorubicin-or-paclitaxel",
        }),
      ...translate([keynote775Ecog],
        "the progression-free survival finding favouring lenvatinib plus pembrolizumab over chemotherapy in proficient repair",
        {
          premiseClaimId: "gyn-k775-p-pfs",
          premiseSituation: {cancer: "advanced-recurrent-endometrial-cancer", phase: ["metastatic-later-line"], mismatchRepair: ["proficient"], endometrialHistory: ["progression-after-platinum-no-prior-pd-or-vegf"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["lenvatinib", "pembrolizumab"],
          comparator: ["doxorubicin", "paclitaxel"],
          regimen: "versus-either-doxorubicin-or-paclitaxel",
        }),
      ...translate([keynote826Ecog],
        "the overall survival advantage with pembrolizumab in the positive combined score subgroup",
        {
          premiseClaimId: "gyn-k826-positive-os",
          premiseSituation: {cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-first-line"], cervicalCps: ["1-or-more"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}, {kind: "strategy", id: "optional-bevacizumab"}],
          comparator: ["paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}, {kind: "strategy", id: "optional-bevacizumab"}],
        }),
      ...translate([keynote826Ecog, keynote826Cns],
        "the overall survival advantage with pembrolizumab in the full trial",
        {
          premiseClaimId: "gyn-k826-os",
          premiseSituation: {cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-first-line"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}, {kind: "strategy", id: "optional-bevacizumab"}],
          comparator: ["paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}, {kind: "strategy", id: "optional-bevacizumab"}],
        }),
      ...translate([keynote826Ecog, keynote826Cns],
        "the progression-free survival advantage with pembrolizumab in the positive combined score subgroup",
        {
          premiseClaimId: "gyn-k826-positive-pfs",
          premiseSituation: {cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-first-line"], cervicalCps: ["1-or-more"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}, {kind: "strategy", id: "optional-bevacizumab"}],
          comparator: ["paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}, {kind: "strategy", id: "optional-bevacizumab"}],
        }),
      ...translate([keynote826Ecog, keynote826Cns],
        "the exploratory survival finding favouring pembrolizumab in the test-positive subgroup receiving bevacizumab",
        {
          premiseClaimId: "gyn-k826-with-bev-os",
          premiseSituation: {cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-first-line"], cervicalCps: ["1-or-more"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}, "bevacizumab"],
          comparator: ["paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}, "bevacizumab"],
        }),
      ...translate([keynote826Ecog, keynote826Cns],
        "the exploratory survival finding favouring pembrolizumab in the test-positive subgroup receiving no bevacizumab",
        {
          premiseClaimId: "gyn-k826-without-bev-os",
          premiseSituation: {cancer: "recurrent-metastatic-cervical-cancer", phase: ["metastatic-first-line"], cervicalCps: ["1-or-more"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}],
          comparator: ["paclitaxel", {kind: "strategy", id: "cisplatin-or-carboplatin"}],
        }),
      ...translate([keynoteA18Ecog],
        "the progression-free survival advantage with pembrolizumab during and after chemoradiotherapy",
        {
          premiseClaimId: "gyn-a18-pfs",
          premiseSituation: {cancer: "locally-advanced-cervical-cancer", "cervicalFigo2014": ["ib2-iib-node-positive", "iii-iva"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "cisplatin", {kind: "radiotherapy", id: "external-beam-and-brachytherapy"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "external-beam-and-brachytherapy"}],
          regimen: "concurrent-then-maintenance-pembrolizumab",
        }),
      ...translate([keynoteA18Ecog],
        "the interim overall survival finding favouring pembrolizumab during and after chemoradiotherapy",
        {
          premiseClaimId: "gyn-a18-os",
          premiseSituation: {cancer: "locally-advanced-cervical-cancer", "cervicalFigo2014": ["ib2-iib-node-positive", "iii-iva"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "cisplatin", {kind: "radiotherapy", id: "external-beam-and-brachytherapy"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "external-beam-and-brachytherapy"}],
          regimen: "concurrent-then-maintenance-pembrolizumab",
        }),
      ...translate([interlaceEcog],
        "the progression-free survival advantage with induction chemotherapy before chemoradiotherapy",
        {
          premiseClaimId: "gyn-interlace-pfs",
          premiseSituation: {cancer: "locally-advanced-cervical-cancer", "cervicalFigo2008": ["ib1-node-positive", "ib2-iib", "iiib", "iva"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["carboplatin", "paclitaxel", "cisplatin", {kind: "radiotherapy", id: "external-beam-and-brachytherapy"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "external-beam-and-brachytherapy"}],
          regimen: "weekly-induction-before-chemoradiotherapy",
        }),
      ...translate([interlaceEcog],
        "the overall survival advantage with induction chemotherapy before chemoradiotherapy",
        {
          premiseClaimId: "gyn-interlace-os",
          premiseSituation: {cancer: "locally-advanced-cervical-cancer", "cervicalFigo2008": ["ib1-node-positive", "ib2-iib", "iiib", "iva"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["carboplatin", "paclitaxel", "cisplatin", {kind: "radiotherapy", id: "external-beam-and-brachytherapy"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "external-beam-and-brachytherapy"}],
          regimen: "weekly-induction-before-chemoradiotherapy",
        }),
    ],
    "cutaneous-scc-merkel": [
      ...translate([cPostEcog],
        "the reduction in locoregional recurrence with cemiplimab after surgery and radiotherapy",
        {
          premiseClaimId: "csccm-cpost-locoregional",
          premiseSituation: {cancer: "cutaneous-scc", csccSetting: ["high-risk-resected-irradiated"]},
          outcome: {endpoint: "locoregional-recurrence"},
          intervention: ["cemiplimab"],
        }),
      ...translate([cPostEcog],
        "the reduction in distant recurrence with cemiplimab after surgery and radiotherapy",
        {
          premiseClaimId: "csccm-cpost-distant",
          premiseSituation: {cancer: "cutaneous-scc", csccSetting: ["high-risk-resected-irradiated"]},
          outcome: {endpoint: "distant-metastasis"},
          intervention: ["cemiplimab"],
        }),
      ...translate([neoadjuvantCemiplimabCsccEcog],
        "the complete pathological responses seen with cemiplimab before surgery",
        {
          premiseClaimId: "csccm-neo-pcr",
          premiseSituation: {cancer: "cutaneous-scc", csccSetting: ["resectable-before-surgery"]},
          outcome: {endpoint: "pathologic-complete-response"},
          intervention: ["cemiplimab"],
        }, true),
      ...translate([neoadjuvantCemiplimabCsccEcog],
        "the event-free survival observed after preoperative cemiplimab",
        {
          premiseClaimId: "csccm-neo-efs-54m",
          premiseSituation: {cancer: "cutaneous-scc", csccSetting: ["resectable-before-surgery"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["cemiplimab"],
        }, true),
      ...translate([empowerCscc1Ecog],
        "the responses to cemiplimab in metastatic disease",
        {
          premiseClaimId: "csccm-emp-mets-orr",
          premiseSituation: {cancer: "cutaneous-scc", csccSetting: ["recurrent-or-metastatic"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["cemiplimab"],
        }, true),
      ...translate([empowerCscc1Ecog],
        "the responses to cemiplimab in locally advanced disease",
        {
          premiseClaimId: "csccm-emp-la-orr",
          premiseSituation: {cancer: "cutaneous-scc", csccSetting: ["locally-advanced-not-curable"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["cemiplimab"],
        }, true),
      ...translate([empowerCscc1Ecog],
        "the responses to cemiplimab in the pooled advanced disease cohorts",
        {
          premiseClaimId: "csccm-emp-final-orr",
          premiseSituation: {cancer: "cutaneous-scc", csccSetting: ["locally-advanced-not-curable", "recurrent-or-metastatic"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["cemiplimab"],
        }, true),
      ...translate([keynote629Ecog],
        "the responses to pembrolizumab in recurrent or metastatic disease",
        {
          premiseClaimId: "csccm-kn629-rm-orr",
          premiseSituation: {cancer: "cutaneous-scc", csccSetting: ["recurrent-or-metastatic"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["pembrolizumab"],
        }, true),
      ...translate([keynote629Ecog],
        "the responses to pembrolizumab in locally advanced disease",
        {
          premiseClaimId: "csccm-kn629-la-orr",
          premiseSituation: {cancer: "cutaneous-scc", csccSetting: ["locally-advanced-not-curable"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["pembrolizumab"],
        }, true),
      ...translate([admecOEcog],
        "the interim disease-free survival estimate favouring nivolumab over observation (also consistent with no difference)",
        {
          premiseClaimId: "csccm-admec-dfs",
          premiseSituation: {cancer: "merkel-cell-carcinoma", mccSetting: ["completely-resected"]},
          outcome: {endpoint: "disease-free-survival"},
          intervention: ["nivolumab"],
          comparator: [{kind: "observation", id: "observation"}],
        }),
      ...translate([javelinMerkel200PartBEcog, javelinMerkel200PartBCns],
        "the responses to first-line avelumab",
        {
          premiseClaimId: "csccm-jav-b-orr",
          premiseSituation: {cancer: "merkel-cell-carcinoma", mccSetting: ["metastatic"], mccPriorSystemic: ["none"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["avelumab"],
        }, true),
      ...translate([javelinMerkel200PartBEcog],
        "the overall survival observed with first-line avelumab",
        {
          premiseClaimId: "csccm-jav-b-os",
          premiseSituation: {cancer: "merkel-cell-carcinoma", mccSetting: ["metastatic"], mccPriorSystemic: ["none"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["avelumab"],
        }, true),
      ...translate([keynote017Ecog, keynote017Cns],
        "the responses to first-line pembrolizumab",
        {
          premiseClaimId: "csccm-kn17-orr",
          premiseSituation: {cancer: "merkel-cell-carcinoma", mccSetting: ["recurrent-locally-advanced", "metastatic"], mccPriorSystemic: ["none"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["pembrolizumab"],
        }, true),
      ...translate([keynote017Cns],
        "the overall survival observed with first-line pembrolizumab",
        {
          premiseClaimId: "csccm-kn17-os-3y",
          premiseSituation: {cancer: "merkel-cell-carcinoma", mccSetting: ["recurrent-locally-advanced", "metastatic"], mccPriorSystemic: ["none"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["pembrolizumab"],
        }, true),
      ...translate([pod1um201Ecog, pod1um201Cns],
        "the responses to first-line retifanlimab",
        {
          premiseClaimId: "csccm-pod-orr",
          premiseSituation: {cancer: "merkel-cell-carcinoma", mccSetting: ["recurrent-locally-advanced", "metastatic"], mccPriorSystemic: ["none"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["retifanlimab"],
        }, true),
      ...translate([pod1um201Ecog, pod1um201Cns],
        "the overall survival observed with first-line retifanlimab",
        {
          premiseClaimId: "csccm-pod-os-3y",
          premiseSituation: {cancer: "merkel-cell-carcinoma", mccSetting: ["recurrent-locally-advanced", "metastatic"], mccPriorSystemic: ["none"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["retifanlimab"],
        }, true),
      ...translate([javelinMerkel200PartAEcog, javelinMerkel200PartACns],
        "the responses to avelumab after chemotherapy",
        {
          premiseClaimId: "csccm-jav-a-orr",
          premiseSituation: {cancer: "merkel-cell-carcinoma", mccSetting: ["metastatic"], mccPriorSystemic: ["chemotherapy"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["avelumab"],
        }, true),
      ...translate([javelinMerkel200PartAEcog, javelinMerkel200PartACns],
        "the overall survival observed with avelumab after chemotherapy",
        {
          premiseClaimId: "csccm-jav-a-os",
          premiseSituation: {cancer: "merkel-cell-carcinoma", mccSetting: ["metastatic"], mccPriorSystemic: ["chemotherapy"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["avelumab"],
        }, true),
    ],
  },
});
