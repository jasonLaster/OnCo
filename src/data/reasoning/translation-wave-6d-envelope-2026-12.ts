import { defineTranslationWave, envelopeTranslation, type EnvelopeTranslationSpec } from "@/lib/reasoning/translation-wave";

type Bound = Pick<EnvelopeTranslationSpec, "criterion" | "targetValues"> & {
  population: string;
  quote: { label: string; url: string; text: string; checkedOn: string };
};

function translate(
  bounds: Bound[],
  finding: string,
  premise: Pick<EnvelopeTranslationSpec, "premiseClaimId" | "premiseSituation" | "outcome" | "intervention" | "comparator">,
  singleArm = false,
) {
  return bounds.map(({ population, quote, ...axis }) => {
    const claim = envelopeTranslation({
      ...premise,
      ...axis,
      id: `${premise.premiseClaimId}-to-${axis.criterion}`,
      statement: `It is uncertain whether ${finding} applies to ${population}.`,
      assumptionStatement: singleArm
        ? `Using this observation for ${population} assumes that the outcome on this regimen remains informative without predicting a rate or comparing treatments.`
        : `Applying this comparison to ${population} assumes that the pattern of treatment effects is similar, without assuming the same size of effect.`,
      carries: "direction-only",
      failsTo: "source-does-not-apply",
      protocolExclusionStatement: `The protocol limits what we can infer for ${population}. The registry states “${quote.text}”`,
      protocolBasis: { quote },
    });
    // ALL also encodes age in disease-specific bands. Carry both gaps together.
    if (axis.criterion === "age") {
      return { ...claim, assumptions: claim.assumptions.map(a => ({ ...a, bridges: [...a.bridges, "allAge" as const] })) };
    }
    return claim;
  });
}

const flauraEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02296125, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02296125",
    text: "World Health Organization Performance Status of 0 to 1 with no clinically significant deterioration over the previous 2 weeks",
    checkedOn: "2026-12-12",
  },
};
const flaura2Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04035486, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04035486",
    text: "WHO PS of 0 to 1 at screening with no clinically significant deterioration in the previous 2 weeks.",
    checkedOn: "2026-12-12",
  },
};
const flaura2Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment",
  quote: {
    label: "ClinicalTrials.gov NCT04035486, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04035486",
    text: "Creatinine clearance <60 mL/min calculated by Cockcroft and Gault equation or 24 hour urine collection",
    checkedOn: "2026-12-12",
  },
};
const keynote024189Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02142738, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02142738",
    text: "Performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Status",
    checkedOn: "2026-12-12",
  },
};
const keynote024189Cns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02142738, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02142738",
    text: "Has untreated central nervous system (CNS) metastases and/or carcinomatous meningitis",
    checkedOn: "2026-12-12",
  },
};
const nct04547504Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04547504, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04547504",
    text: "An Eastern Cooperative Oncology Group (ECOG) performance status (PS) ≤1.",
    checkedOn: "2026-12-12",
  },
};
const keynote407Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02775435, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02775435",
    text: "Has a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Status.",
    checkedOn: "2026-12-12",
  },
};
const keynote407Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02775435, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02775435",
    text: "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis.",
    checkedOn: "2026-12-12",
  },
};
const checkmate227Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02477826, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02477826",
    text: "Eastern Cooperative Oncology Group (ECOG) Performance Status of ≤ 1",
    checkedOn: "2026-12-12",
  },
};
const checkmate227Cns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02477826, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02477826",
    text: "Subjects with untreated Central nervous system (CNS) metastases are excluded",
    checkedOn: "2026-12-12",
  },
};
const checkmate9laEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03215706, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03215706",
    text: "Eastern Cooperative Oncology Group (ECOG) Performance Status of ≤ 1",
    checkedOn: "2026-12-12",
  },
};
const checkmate9laCns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03215706, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03215706",
    text: "Participants with untreated CNS metastases are excluded. Participants are eligible if CNS metastases are adequately treated and participants are neurologically returned to baseline (except for residual signs or symptoms related to the CNS treatment) for at least 2 weeks prior to first treatment",
    checkedOn: "2026-12-12",
  },
};
const flot4Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who meet neither the serum creatinine nor the clearance criterion",
  quote: {
    label: "ClinicalTrials.gov NCT01216644, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01216644",
    text: "Serum creatinin ≤ 1.5x of normal value, or Creatinin-Clearance > 50 ml/min",
    checkedOn: "2026-12-12",
  },
};
const flot4Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction outside the protocol limit",
  quote: {
    label: "ClinicalTrials.gov NCT01216644, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01216644",
    text: "Ejection fraction > 50% in echocardiography before start of therapy",
    checkedOn: "2026-12-12",
  },
};
const matterhornEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04592913, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04592913",
    text: "World Health Organization (WHO)/ECOG performance status of 0 or 1 at enrollment.",
    checkedOn: "2026-12-12",
  },
};
const keynote859Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03675737, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03675737",
    text: "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 within 3 days prior to the start of study intervention",
    checkedOn: "2026-12-12",
  },
};
const spotlightGlowEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03504397, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03504397",
    text: "Subject has ECOG performance status 0 to 1.",
    checkedOn: "2026-12-12",
  },
};
const spotlightGlowCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03504397, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03504397",
    text: "Subject has a history of central nervous system metastases and/or carcinomatous meningitis from gastric/GEJ cancer.",
    checkedOn: "2026-12-12",
  },
};
const keynote811Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03615326, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03615326",
    text: "Has a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale within 3 days prior to the first dose of trial treatment",
    checkedOn: "2026-12-12",
  },
};
const cll13GaiaRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who do not meet the renal eligibility criteria",
  quote: {
    label: "ClinicalTrials.gov NCT02950051, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02950051",
    text: "Creatinine clearance ≥70ml/min directly measured with 24hr urine collection or calculated according to the modified formula of Cockcroft and Gault (for men: GFR ≈ ((140 - age) x bodyweight) / (72 x creatinine), for women x 0, 85). For patients with creatinine values within the normal range the calculation of the clearance is not necessary. Dehydrated patients with an estimated creatinine clearance less than 70 ml/min may be eligible if a repeat estimate after adequate hydration is \\> 70 ml/min",
    checkedOn: "2026-12-12",
  },
};
const glowCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT03462719, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03462719",
    text: "Central nervous system (CNS) involvement or suspected Richter's syndrome",
    checkedOn: "2026-12-12",
  },
};
const elevateTnCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT02475681, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02475681",
    text: "Known CNS lymphoma or leukemia.",
    checkedOn: "2026-12-12",
  },
};
const sequoiaCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT03336333, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03336333",
    text: "Known central nervous system involvement by leukemia or lymphoma",
    checkedOn: "2026-12-12",
  },
};
const alpineCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT03734016, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03734016",
    text: "Known central nervous system involvement by leukemia or lymphoma",
    checkedOn: "2026-12-12",
  },
};
const nct02477696Cns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT02477696, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02477696",
    text: "Known CNS lymphoma or leukemia.",
    checkedOn: "2026-12-12",
  },
};
const muranoCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT02005471, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02005471",
    text: "Transformation of CLL to aggressive non-Hodgkin lymphoma or central nervous system (CNS) involvement by CLL",
    checkedOn: "2026-12-12",
  },
};
const muranoEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02005471, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02005471",
    text: "Eastern Cooperative Oncology Group (ECOG) performance score of less than or equal to (\\</=) 1",
    checkedOn: "2026-12-12",
  },
};
const nct04965493Cns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT04965493, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04965493",
    text: "Central nervous system (CNS) involvement",
    checkedOn: "2026-12-12",
  },
};
const checkmate743Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02899299, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02899299",
    text: "ECOG Performance status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const checkmate743Cns: Bound = {
  criterion: "cns",
  population: "people with active, untreated central nervous system metastases",
  targetValues: ["active-untreated"],
  quote: {
    label: "ClinicalTrials.gov NCT02899299, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02899299",
    text: "Active, untreated central nervous system (CNS) metastasis",
    checkedOn: "2026-12-12",
  },
};
const keynote483Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02784171, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02784171",
    text: "Patients with known active central nervous system (CNS) metastases and/or carcinomatous meningitis. Subjects with previously treated brain metastases may participate provided they are stable (without evidence of progression by imaging for at least four weeks prior to the first dose of trial treatment and any neurologic symptoms have returned to baseline), have no evidence of new or enlarging brain metastases, and are not using steroids for at least 7 days prior to trial treatment. This exception does not include carcinomatous meningitis which is excluded regardless of clinical stability.",
    checkedOn: "2026-12-12",
  },
};
const keynote483Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who meet neither the serum creatinine nor the clearance criterion",
  quote: {
    label: "ClinicalTrials.gov NCT02784171, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02784171",
    text: "Serum creatinine < 1.25 x ULN or Creatinine clearance ≥ 50 mL/min",
    checkedOn: "2026-12-12",
  },
};
const keynote483Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02784171, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02784171",
    text: "ECOG performance status 0 or 1.",
    checkedOn: "2026-12-12",
  },
};
const nct00005636Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00005636, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00005636",
    text: "No brain metastases",
    checkedOn: "2026-12-12",
  },
};
const mapsCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00651456, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00651456",
    text: "Brain metastasis",
    checkedOn: "2026-12-12",
  },
};
const beatMesoEcog: Bound = {
  criterion: "ecog",
  population: "people with a performance status above one",
  quote: {
    label: "ClinicalTrials.gov NCT03762018, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03762018",
    text: "Performance Status 0-1",
    checkedOn: "2026-12-12",
  },
};
const nct03063450Cns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with symptomatic untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03063450, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03063450",
    text: "Patients with untreated, symptomatic CNS metastases are excluded. Participants are eligible if CNS metastases are adequately treated and participants are neurologically returned to baseline (except for residual signs or symptoms related to the CNS treatment) for at least 2 weeks prior to treatment assignment. In addition, participants must be either off corticosteroids, or on a stable or decreasing dose of <=10 mg daily prednisone (or equivalent) for at least 2 weeks prior to treatment.",
    checkedOn: "2026-12-12",
  },
};
const nct03063450Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who meet neither the serum creatinine nor the clearance criterion",
  quote: {
    label: "ClinicalTrials.gov NCT03063450, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03063450",
    text: "Serum creatinine of ≤ 1.5 X ULN or creatinine clearance (CrCl) > 50 mL/minute (using Cockcroft/Gault formula)",
    checkedOn: "2026-12-12",
  },
};
const e1910Age: Bound = {
  criterion: "age",
  population: "adults older than seventy",
  quote: {
    label: "ClinicalTrials.gov NCT02003222, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02003222",
    text: "Age >= 30 years and =< 70 years",
    checkedOn: "2026-12-12",
  },
};
const gimemaAll2820Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment below the clearance threshold",
  quote: {
    label: "ClinicalTrials.gov NCT04722848, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04722848",
    text: "Creatinine clearance equal or greater than 50 mL/min.",
    checkedOn: "2026-12-12",
  },
};
const dAlbaRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment below the clearance threshold",
  quote: {
    label: "ClinicalTrials.gov NCT02744768, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02744768",
    text: "Creatinine clearance equal or greater than 50 mL/min.",
    checkedOn: "2026-12-12",
  },
};
const towerCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT02013167, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02013167",
    text: "Current relevant central nervous system (CNS) pathology or known or suspected CNS involvement",
    checkedOn: "2026-12-12",
  },
};
const towerRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment",
  quote: {
    label: "ClinicalTrials.gov NCT02013167, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02013167",
    text: "Abnormal laboratory values (alanine or aspartate transaminase [ALT or AST] or alkaline phosphatase [ALP] ≥ 5 × upper limit of normal [ULN]; total bilirubin or creatinine ≥ 1.5 × ULN), or calculated creatinine clearance < 60 mL/min.",
    checkedOn: "2026-12-12",
  },
};
const zuma3Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02614066, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02614066",
    text: "Eastern cooperative oncology group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const zuma3Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment",
  quote: {
    label: "ClinicalTrials.gov NCT02614066, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02614066",
    text: "Creatinine clearance (as estimated by Cockcroft Gault) ≥ 60 cc/min",
    checkedOn: "2026-12-12",
  },
};
const zuma3Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction outside the protocol limit",
  quote: {
    label: "ClinicalTrials.gov NCT02614066, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02614066",
    text: "Cardiac ejection fraction ≥ 50%, no evidence of pericardial effusion, and no clinically significant arrhythmias",
    checkedOn: "2026-12-12",
  },
};
const aall0434Age: Bound = {
  criterion: "age",
  population: "adults aged seventy or older",
  quote: {
    label: "ClinicalTrials.gov NCT00408005, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT00408005",
    text: "30 Years",
    checkedOn: "2026-12-12",
  },
};

export const translationWave6dEnvelope = defineTranslationWave({
  wave: "translation-wave-6d-envelope-2026-12",
  slices: {
    "metastatic-nsclc": [
      ...translate([flauraEcog],
        "the progression-free survival advantage of osimertinib over gefitinib or erlotinib in FLAURA", {
          premiseClaimId: "mnsclc-flaura-pfs",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["egfr-sensitizing"], "nsclcHistology": ["non-squamous"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["osimertinib"],
          comparator: ["gefitinib", "erlotinib"],
        }),
      ...translate([flauraEcog],
        "the early survival signal favouring osimertinib over gefitinib or erlotinib in FLAURA", {
          premiseClaimId: "mnsclc-flaura-os-early",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["egfr-sensitizing"], "nsclcHistology": ["non-squamous"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["osimertinib"],
          comparator: ["gefitinib", "erlotinib"],
        }),
      ...translate([flauraEcog],
        "the overall survival advantage of osimertinib over gefitinib or erlotinib in FLAURA", {
          premiseClaimId: "mnsclc-flaura-os",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["egfr-sensitizing"], "nsclcHistology": ["non-squamous"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["osimertinib"],
          comparator: ["gefitinib", "erlotinib"],
        }),
      ...translate([flaura2Ecog, flaura2Renal],
        "the delay in progression or death with chemotherapy added to osimertinib in FLAURA2", {
          premiseClaimId: "mnsclc-flaura2-pfs",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["egfr-sensitizing"], "nsclcHistology": ["non-squamous"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["osimertinib", "pemetrexed", "carboplatin", "cisplatin"],
          comparator: ["osimertinib"],
        }),
      ...translate([keynote024189Ecog, keynote024189Cns],
        "the progression-free survival advantage of pembrolizumab over chemotherapy in KEYNOTE-024", {
          premiseClaimId: "mnsclc-keynote-024-pfs",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["no-egfr-alk"], "pdl1TumourCells": ["50-or-more"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab"],
          comparator: ["carboplatin", "cisplatin", "gemcitabine", "pemetrexed", "paclitaxel"],
        }),
      ...translate([keynote024189Ecog, keynote024189Cns],
        "the overall survival advantage of pembrolizumab over chemotherapy in KEYNOTE-024", {
          premiseClaimId: "mnsclc-keynote-024-os",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["no-egfr-alk"], "pdl1TumourCells": ["50-or-more"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab"],
          comparator: ["carboplatin", "cisplatin", "gemcitabine", "pemetrexed", "paclitaxel"],
        }),
      ...translate([nct04547504Ecog],
        "the uncertain survival effect of adding chemotherapy to pembrolizumab in PERSEE", {
          premiseClaimId: "mnsclc-persee-os",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["no-egfr-alk"], "pdl1TumourCells": ["50-or-more"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "carboplatin", "cisplatin", "pemetrexed", "paclitaxel"],
          comparator: ["pembrolizumab"],
        }),
      ...translate([keynote407Ecog, keynote407Cns],
        "the survival advantage of adding pembrolizumab to chemotherapy for squamous disease in KEYNOTE-407", {
          premiseClaimId: "mnsclc-keynote-407-os",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["no-egfr-alk"], "nsclcHistology": ["squamous"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "carboplatin", "paclitaxel", "nab-paclitaxel"],
          comparator: ["carboplatin", "paclitaxel", "nab-paclitaxel"],
        }),
      ...translate([checkmate227Ecog, checkmate227Cns],
        "the survival advantage of nivolumab plus ipilimumab over chemotherapy in the PD-L1-positive group in CheckMate 227", {
          premiseClaimId: "mnsclc-checkmate-227-positive",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["no-egfr-alk"], "pdl1TumourCells": ["1-to-49", "50-or-more"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["nivolumab", "ipilimumab"],
          comparator: ["carboplatin", "cisplatin", "gemcitabine", "pemetrexed", "paclitaxel"],
        }),
      ...translate([checkmate227Ecog, checkmate227Cns],
        "the survival advantage of nivolumab plus ipilimumab over chemotherapy in the PD-L1-negative group in CheckMate 227", {
          premiseClaimId: "mnsclc-checkmate-227-negative",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["no-egfr-alk"], "pdl1TumourCells": ["below-1"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["nivolumab", "ipilimumab"],
          comparator: ["carboplatin", "cisplatin", "gemcitabine", "pemetrexed", "paclitaxel"],
        }),
      ...translate([checkmate9laEcog, checkmate9laCns],
        "the survival advantage of nivolumab and ipilimumab with short-course chemotherapy over chemotherapy alone in CheckMate 9LA", {
          premiseClaimId: "mnsclc-checkmate-9la-os",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["IV"], "phase": ["metastatic-first-line"], "driverAlteration": ["no-egfr-alk"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["nivolumab", "ipilimumab", "carboplatin", "cisplatin", "pemetrexed", "paclitaxel"],
          comparator: ["carboplatin", "cisplatin", "pemetrexed", "paclitaxel"],
        }),
    ],
    "gastric-gej-treatment": [
      ...translate([flot4Renal, flot4Cardiac],
        "the survival advantage of perioperative FLOT over ECF or ECX in FLOT4", {
          premiseClaimId: "gge-flot-os",
          premiseSituation: {"cancer": "gastric", "phase": ["neoadjuvant"], "resectability": ["resectable"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["flot"],
          comparator: ["epirubicin", "cisplatin", "fluorouracil", "capecitabine"],
        }),
      ...translate([matterhornEcog],
        "the improvement in event-free survival with durvalumab added to perioperative FLOT in MATTERHORN", {
          premiseClaimId: "gge-mh-efs",
          premiseSituation: {"cancer": "gastric", "clinicalStage": ["II", "III", "IV"], "phase": ["neoadjuvant"], "resectability": ["resectable"]},
          outcome: {"endpoint": "event-free-survival", "timeOrigin": "randomization"},
          intervention: ["durvalumab", "flot"],
          comparator: ["flot"],
        }),
      ...translate([keynote859Ecog],
        "the survival benefit of adding pembrolizumab to chemotherapy in the PD-L1-positive group in KEYNOTE-859", {
          premiseClaimId: "gge-k859-one-os",
          premiseSituation: {"cancer": "gastric", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "gastricHer2": ["negative"], "gastricCps": ["1-to-4", "5-to-9", "10-or-more"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "fluorouracil", "capox"],
          comparator: ["cisplatin", "fluorouracil", "capox"],
        }),
      ...translate([keynote859Ecog],
        "the survival benefit of adding pembrolizumab to chemotherapy in the high PD-L1 subgroup in KEYNOTE-859", {
          premiseClaimId: "gge-k859-high-os",
          premiseSituation: {"cancer": "gastric", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "gastricHer2": ["negative"], "gastricCps": ["10-or-more"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "fluorouracil", "capox"],
          comparator: ["cisplatin", "fluorouracil", "capox"],
        }),
      ...translate([spotlightGlowEcog, spotlightGlowCns],
        "the survival benefit of adding zolbetuximab to modified FOLFOX in SPOTLIGHT", {
          premiseClaimId: "gge-spot-os",
          premiseSituation: {"cancer": "gastric", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "gastricHer2": ["negative"], "cldn182": ["positive"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["zolbetuximab", "folfox"],
          comparator: ["folfox"],
        }),
      ...translate([spotlightGlowEcog, spotlightGlowCns],
        "the delay in progression or death with zolbetuximab added to modified FOLFOX in SPOTLIGHT", {
          premiseClaimId: "gge-spot-pfs",
          premiseSituation: {"cancer": "gastric", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "gastricHer2": ["negative"], "cldn182": ["positive"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["zolbetuximab", "folfox"],
          comparator: ["folfox"],
        }),
      ...translate([keynote811Ecog],
        "the inconclusive survival comparison of trastuzumab and chemotherapy with or without pembrolizumab in PD-L1-negative disease in KEYNOTE-811", {
          premiseClaimId: "gge-k811-low-os",
          premiseSituation: {"cancer": "gastric", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "gastricHer2": ["ihc-3", "ihc-2-ish-positive"], "gastricCps": ["below-1"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "trastuzumab", "cisplatin", "fluorouracil", "capox"],
          comparator: ["trastuzumab", "cisplatin", "fluorouracil", "capox"],
        }),
      ...translate([keynote811Ecog],
        "the exploratory survival signal favouring pembrolizumab added to trastuzumab and chemotherapy in KEYNOTE-811", {
          premiseClaimId: "gge-k811-one-os",
          premiseSituation: {"cancer": "gastric", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "gastricHer2": ["ihc-3", "ihc-2-ish-positive"], "gastricCps": ["1-to-4", "5-to-9", "10-or-more"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "trastuzumab", "cisplatin", "fluorouracil", "capox"],
          comparator: ["trastuzumab", "cisplatin", "fluorouracil", "capox"],
        }),
      ...translate([keynote811Ecog],
        "the delay in progression or death with pembrolizumab added to trastuzumab and chemotherapy in KEYNOTE-811", {
          premiseClaimId: "gge-k811-one-pfs",
          premiseSituation: {"cancer": "gastric", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "gastricHer2": ["ihc-3", "ihc-2-ish-positive"], "gastricCps": ["1-to-4", "5-to-9", "10-or-more"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "trastuzumab", "cisplatin", "fluorouracil", "capox"],
          comparator: ["trastuzumab", "cisplatin", "fluorouracil", "capox"],
        }),
    ],
    "cll-treatment": [
      ...translate([cll13GaiaRenal],
        "the progression-free survival advantage of venetoclax, obinutuzumab and ibrutinib over chemoimmunotherapy in GAIA/CLL13", {
          premiseClaimId: "cll-cll13-giv-pfs",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["fit-for-chemoimmunotherapy"], "cllTp53Status": ["intact"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["venetoclax", "obinutuzumab", "ibrutinib"],
          comparator: ["fludarabine", "cyclophosphamide", "rituximab", "bendamustine"],
        }),
      ...translate([cll13GaiaRenal],
        "the longer progression-free survival with ibrutinib added to venetoclax and obinutuzumab in GAIA/CLL13", {
          premiseClaimId: "cll-cll13-giv-vs-gv",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["fit-for-chemoimmunotherapy"], "cllTp53Status": ["intact"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["venetoclax", "obinutuzumab", "ibrutinib"],
          comparator: ["venetoclax", "obinutuzumab"],
        }),
      ...translate([glowCns],
        "the higher survival observed with ibrutinib and venetoclax versus chlorambucil and obinutuzumab in GLOW", {
          premiseClaimId: "cll-glow-os",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["older-or-comorbid"], "cllTp53Status": ["intact"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["ibrutinib", "venetoclax"],
          comparator: ["obinutuzumab", "chlorambucil"],
        }),
      ...translate([elevateTnCns],
        "the delay in progression or death with obinutuzumab added to acalabrutinib in ELEVATE-TN", {
          premiseClaimId: "cll-elevate-tn-ao-vs-a",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["older-or-comorbid"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["acalabrutinib", "obinutuzumab"],
          comparator: ["acalabrutinib"],
        }),
      ...translate([elevateTnCns],
        "the survival advantage of acalabrutinib over chlorambucil when each was combined with obinutuzumab in ELEVATE-TN", {
          premiseClaimId: "cll-elevate-tn-ao-os",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["older-or-comorbid"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["acalabrutinib", "obinutuzumab"],
          comparator: ["obinutuzumab", "chlorambucil"],
        }),
      ...translate([elevateTnCns],
        "the progression-free survival advantage of acalabrutinib over obinutuzumab and chlorambucil in ELEVATE-TN", {
          premiseClaimId: "cll-elevate-tn-a-pfs",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["older-or-comorbid"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["acalabrutinib"],
          comparator: ["obinutuzumab", "chlorambucil"],
        }),
      ...translate([elevateTnCns],
        "the progression-free survival benefit of acalabrutinib with or without obinutuzumab in unmutated IGHV disease in ELEVATE-TN", {
          premiseClaimId: "cll-elevate-tn-uighv",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["older-or-comorbid"], "cllIghvStatus": ["unmutated"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["acalabrutinib"],
          comparator: ["obinutuzumab", "chlorambucil"],
        }),
      ...translate([elevateTnCns],
        "the progression-free survival benefit of acalabrutinib with or without obinutuzumab in the high-risk genetic subgroup in ELEVATE-TN", {
          premiseClaimId: "cll-elevate-tn-tp53",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["older-or-comorbid"], "cllTp53Status": ["del17p-or-tp53-mutated"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["acalabrutinib"],
          comparator: ["obinutuzumab", "chlorambucil"],
        }),
      ...translate([sequoiaCns],
        "the progression-free survival advantage of zanubrutinib over bendamustine and rituximab in unmutated IGHV disease in SEQUOIA", {
          premiseClaimId: "cll-sequoia-unmutated",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["older-or-comorbid"], "cllTp53Status": ["intact"], "cllIghvStatus": ["unmutated"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["zanubrutinib"],
          comparator: ["bendamustine", "rituximab"],
        }),
      ...translate([sequoiaCns],
        "the progression-free survival estimate on zanubrutinib in the high-risk genetic subgroup in SEQUOIA", {
          premiseClaimId: "cll-sequoia-tp53",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["older-or-comorbid"], "cllTp53Status": ["del17p-or-tp53-mutated"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["zanubrutinib"],
          comparator: [],
        }, true),
      ...translate([cll13GaiaRenal],
        "the lack of a clear survival difference between venetoclax with obinutuzumab and chemoimmunotherapy in GAIA/CLL13", {
          premiseClaimId: "cll-cll13-gv-os",
          premiseSituation: {"cancer": "cll", "cllLine": ["first-line"], "cllFitness": ["fit-for-chemoimmunotherapy"], "cllTp53Status": ["intact"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["venetoclax", "obinutuzumab"],
          comparator: ["fludarabine", "cyclophosphamide", "rituximab", "bendamustine"],
        }),
      ...translate([alpineCns],
        "the progression-free survival advantage of zanubrutinib over ibrutinib in the high-risk genetic subgroup in ALPINE", {
          premiseClaimId: "cll-alpine-tp53",
          premiseSituation: {"cancer": "cll", "cllLine": ["relapsed-refractory"], "cllTp53Status": ["del17p-or-tp53-mutated"], "cllPriorTargeted": ["targeted-therapy-naive", "venetoclax-exposed"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["zanubrutinib"],
          comparator: ["ibrutinib"],
        }),
      ...translate([alpineCns],
        "the higher response rate with zanubrutinib than with ibrutinib in ALPINE", {
          premiseClaimId: "cll-alpine-orr",
          premiseSituation: {"cancer": "cll", "cllLine": ["relapsed-refractory"], "cllPriorTargeted": ["targeted-therapy-naive", "venetoclax-exposed"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["zanubrutinib"],
          comparator: ["ibrutinib"],
        }),
      ...translate([nct02477696Cns],
        "the finding of non-inferiority for acalabrutinib versus ibrutinib on progression-free survival in ELEVATE-RR", {
          premiseClaimId: "cll-elevate-rr-pfs",
          premiseSituation: {"cancer": "cll", "cllLine": ["relapsed-refractory"], "cllPriorTargeted": ["targeted-therapy-naive", "venetoclax-exposed"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["acalabrutinib"],
          comparator: ["ibrutinib"],
        }),
      ...translate([nct02477696Cns],
        "the inconclusive overall survival comparison of acalabrutinib and ibrutinib in ELEVATE-RR", {
          premiseClaimId: "cll-elevate-rr-os",
          premiseSituation: {"cancer": "cll", "cllLine": ["relapsed-refractory"], "cllPriorTargeted": ["targeted-therapy-naive", "venetoclax-exposed"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["acalabrutinib"],
          comparator: ["ibrutinib"],
        }),
      ...translate([muranoCns],
        "the delay in progression or death with venetoclax versus bendamustine alongside rituximab in MURANO", {
          premiseClaimId: "cll-murano-pfs",
          premiseSituation: {"cancer": "cll", "cllLine": ["relapsed-refractory"], "cllPriorTargeted": ["targeted-therapy-naive", "btk-inhibitor-exposed"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["venetoclax", "rituximab"],
          comparator: ["bendamustine", "rituximab"],
        }),
      ...translate([muranoCns],
        "the higher overall survival with venetoclax versus bendamustine alongside rituximab in MURANO", {
          premiseClaimId: "cll-murano-os",
          premiseSituation: {"cancer": "cll", "cllLine": ["relapsed-refractory"], "cllPriorTargeted": ["targeted-therapy-naive", "btk-inhibitor-exposed"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["venetoclax", "rituximab"],
          comparator: ["bendamustine", "rituximab"],
        }),
      ...translate([muranoEcog, muranoCns],
        "the progression-free survival advantage of venetoclax over bendamustine alongside rituximab in the deletion subgroup in MURANO", {
          premiseClaimId: "cll-murano-17p",
          premiseSituation: {"cancer": "cll", "cllLine": ["relapsed-refractory"], "cllTp53Status": ["del17p-or-tp53-mutated"], "cllPriorTargeted": ["targeted-therapy-naive", "btk-inhibitor-exposed"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["venetoclax", "rituximab"],
          comparator: ["bendamustine", "rituximab"],
        }),
      ...translate([nct04965493Cns],
        "the progression-free survival benefit of adding pirtobrutinib to venetoclax and rituximab after prior BTK inhibition in BRUIN CLL-322", {
          premiseClaimId: "cll-bruin-322-prior-btk",
          premiseSituation: {"cancer": "cll", "cllLine": ["relapsed-refractory"], "cllPriorTargeted": ["btk-inhibitor-exposed"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["pirtobrutinib", "venetoclax", "rituximab"],
          comparator: ["venetoclax", "rituximab"],
        }),
    ],
    "pleural-mesothelioma": [
      ...translate([checkmate743Ecog, checkmate743Cns],
        "the survival advantage of nivolumab and ipilimumab over chemotherapy in non-epithelioid disease in CheckMate 743", {
          premiseClaimId: "meso-cm-non",
          premiseSituation: {"cancer": "pleural-mesothelioma", "performanceStatus": ["0-1"], "mesoSetting": ["unresectable-first-line"], "mesoHistology": ["non-epithelioid"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["nivolumab", "ipilimumab"],
          comparator: [{"kind": "strategy", "id": "cisplatin-or-carboplatin"}, "pemetrexed"],
        }),
      ...translate([checkmate743Ecog, checkmate743Cns],
        "the apparent variation by histology in the survival benefit of nivolumab and ipilimumab over chemotherapy in CheckMate 743", {
          premiseClaimId: "meso-cm-histology",
          premiseSituation: {"cancer": "pleural-mesothelioma", "performanceStatus": ["0-1"], "mesoSetting": ["unresectable-first-line"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["nivolumab", "ipilimumab"],
          comparator: [{"kind": "strategy", "id": "cisplatin-or-carboplatin"}, "pemetrexed"],
        }),
      ...translate([keynote483Cns, keynote483Renal],
        "the survival benefit of adding pembrolizumab to platinum and pemetrexed in KEYNOTE-483", {
          premiseClaimId: "meso-kn-os",
          premiseSituation: {"cancer": "pleural-mesothelioma", "performanceStatus": ["0-1"], "mesoSetting": ["unresectable-first-line"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["pembrolizumab", {"kind": "strategy", "id": "cisplatin-or-carboplatin"}, "pemetrexed"],
          comparator: [{"kind": "strategy", "id": "cisplatin-or-carboplatin"}, "pemetrexed"],
        }),
      ...translate([keynote483Ecog, keynote483Cns, keynote483Renal],
        "the exploratory survival benefit of adding pembrolizumab to chemotherapy in non-epithelioid disease in KEYNOTE-483", {
          premiseClaimId: "meso-kn-non",
          premiseSituation: {"cancer": "pleural-mesothelioma", "performanceStatus": ["0-1"], "mesoSetting": ["unresectable-first-line"], "mesoHistology": ["non-epithelioid"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["pembrolizumab", {"kind": "strategy", "id": "cisplatin-or-carboplatin"}, "pemetrexed"],
          comparator: [{"kind": "strategy", "id": "cisplatin-or-carboplatin"}, "pemetrexed"],
        }),
      ...translate([nct00005636Cns],
        "the survival benefit of adding pemetrexed to cisplatin in the Vogelzang trial", {
          premiseClaimId: "meso-vog-os",
          premiseSituation: {"cancer": "pleural-mesothelioma", "performanceStatus": ["0-1", "2"], "mesoSetting": ["unresectable-first-line"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["cisplatin", "pemetrexed"],
          comparator: ["cisplatin"],
        }),
      ...translate([nct00005636Cns],
        "the longer time to progression with pemetrexed added to cisplatin in the Vogelzang trial", {
          premiseClaimId: "meso-vog-ttp",
          premiseSituation: {"cancer": "pleural-mesothelioma", "performanceStatus": ["0-1", "2"], "mesoSetting": ["unresectable-first-line"]},
          outcome: {"endpoint": "clinical-progression"},
          intervention: ["cisplatin", "pemetrexed"],
          comparator: ["cisplatin"],
        }),
      ...translate([mapsCns],
        "the survival benefit of adding bevacizumab to cisplatin and pemetrexed in MAPS", {
          premiseClaimId: "meso-maps-os",
          premiseSituation: {"cancer": "pleural-mesothelioma", "performanceStatus": ["0-1", "2"], "mesoSetting": ["unresectable-first-line"], "mesoBevacizumab": ["eligible"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["bevacizumab", "cisplatin", "pemetrexed"],
          comparator: ["cisplatin", "pemetrexed"],
        }),
      ...translate([beatMesoEcog],
        "the variation by histology in the survival effect of adding atezolizumab to bevacizumab and chemotherapy in BEAT-meso", {
          premiseClaimId: "meso-beat-interaction",
          premiseSituation: {"cancer": "pleural-mesothelioma", "performanceStatus": ["0-1"], "mesoSetting": ["unresectable-first-line"], "mesoBevacizumab": ["eligible"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["atezolizumab", "bevacizumab", "carboplatin", "pemetrexed"],
          comparator: ["bevacizumab", "carboplatin", "pemetrexed"],
        }),
      ...translate([beatMesoEcog],
        "the delay in progression or death with atezolizumab added to bevacizumab and chemotherapy in BEAT-meso", {
          premiseClaimId: "meso-beat-pfs",
          premiseSituation: {"cancer": "pleural-mesothelioma", "performanceStatus": ["0-1"], "mesoSetting": ["unresectable-first-line"], "mesoBevacizumab": ["eligible"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["atezolizumab", "bevacizumab", "carboplatin", "pemetrexed"],
          comparator: ["bevacizumab", "carboplatin", "pemetrexed"],
        }),
      ...translate([nct03063450Cns, nct03063450Renal],
        "the progression-free survival advantage of nivolumab over placebo after platinum treatment in CONFIRM", {
          premiseClaimId: "meso-confirm-pfs",
          premiseSituation: {"cancer": "mesothelioma", "performanceStatus": ["0-1"], "mesoSetting": ["progressing-after-platinum"], "mesoCheckpointHistory": ["naive"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["nivolumab"],
          comparator: [],
        }),
    ],
    "all-treatment": [
      ...translate([e1910Age],
        "the survival benefit of adding blinatumomab to consolidation chemotherapy in E1910", {
          premiseClaimId: "all-e1910-os",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["consolidation"], "allLineage": ["b-cell"], "allPhStatus": ["ph-negative"], "allMrd": ["negative"], "allAge": ["over-70"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["blinatumomab", {"kind": "strategy", "id": "consolidation-chemotherapy"}],
          comparator: [{"kind": "strategy", "id": "consolidation-chemotherapy"}],
        }),
      ...translate([e1910Age],
        "the higher relapse-free survival with blinatumomab added to consolidation chemotherapy in E1910", {
          premiseClaimId: "all-e1910-rfs",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["consolidation"], "allLineage": ["b-cell"], "allPhStatus": ["ph-negative"], "allMrd": ["negative"], "allAge": ["over-70"]},
          outcome: {"endpoint": "recurrence-free-survival"},
          intervention: ["blinatumomab", {"kind": "strategy", "id": "consolidation-chemotherapy"}],
          comparator: [{"kind": "strategy", "id": "consolidation-chemotherapy"}],
        }),
      ...translate([gimemaAll2820Renal],
        "the event-free survival advantage of ponatinib and blinatumomab over imatinib and chemotherapy in GIMEMA ALL2820", {
          premiseClaimId: "all-a2820-efs",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["newly-diagnosed"], "allLineage": ["b-cell"], "allPhStatus": ["ph-positive"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "event-free-survival"},
          intervention: ["ponatinib", "blinatumomab"],
          comparator: ["imatinib", {"kind": "strategy", "id": "frontline-chemotherapy"}],
        }),
      ...translate([gimemaAll2820Renal],
        "the higher survival without measurable residual disease with ponatinib and blinatumomab versus imatinib and chemotherapy in GIMEMA ALL2820", {
          premiseClaimId: "all-a2820-mrdfree",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["newly-diagnosed"], "allLineage": ["b-cell"], "allPhStatus": ["ph-positive"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "mrd-negativity"},
          intervention: ["ponatinib", "blinatumomab"],
          comparator: ["imatinib", {"kind": "strategy", "id": "frontline-chemotherapy"}],
        }),
      ...translate([dAlbaRenal],
        "the molecular response observed with blinatumomab after dasatinib in D-ALBA", {
          premiseClaimId: "all-dalba-molresp",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["newly-diagnosed"], "allLineage": ["b-cell"], "allPhStatus": ["ph-positive"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "mrd-negativity"},
          intervention: ["dasatinib", "blinatumomab"],
          comparator: [],
        }, true),
      ...translate([dAlbaRenal],
        "the overall survival observed with dasatinib and glucocorticoids followed by blinatumomab in D-ALBA", {
          premiseClaimId: "all-dalba-os",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["newly-diagnosed"], "allLineage": ["b-cell"], "allPhStatus": ["ph-positive"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["dasatinib", "blinatumomab"],
          comparator: [],
        }, true),
      ...translate([dAlbaRenal],
        "the disease-free survival observed with dasatinib and glucocorticoids followed by blinatumomab in D-ALBA", {
          premiseClaimId: "all-dalba-dfs",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["newly-diagnosed"], "allLineage": ["b-cell"], "allPhStatus": ["ph-positive"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "disease-free-survival"},
          intervention: ["dasatinib", "blinatumomab"],
          comparator: [],
        }, true),
      ...translate([towerCns, towerRenal],
        "the survival advantage of blinatumomab over chemotherapy in TOWER", {
          premiseClaimId: "all-tower-os",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["relapsed-refractory"], "allLineage": ["b-cell"], "allPhStatus": ["ph-negative"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["blinatumomab"],
          comparator: [{"kind": "strategy", "id": "salvage-chemotherapy"}],
        }),
      ...translate([towerCns, towerRenal],
        "the higher rate of complete remission with full blood count recovery on blinatumomab versus chemotherapy in TOWER", {
          premiseClaimId: "all-tower-cr",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["relapsed-refractory"], "allLineage": ["b-cell"], "allPhStatus": ["ph-negative"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "complete-response"},
          intervention: ["blinatumomab"],
          comparator: [{"kind": "strategy", "id": "salvage-chemotherapy"}],
        }),
      ...translate([zuma3Ecog, zuma3Renal, zuma3Cardiac],
        "the remission rate observed after brexucabtagene autoleucel in ZUMA-3", {
          premiseClaimId: "all-zuma3-cr",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["relapsed-refractory"], "allLineage": ["b-cell"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "complete-response"},
          intervention: ["brexucabtagene-autoleucel"],
          comparator: [],
        }, true),
      ...translate([zuma3Cardiac],
        "the median survival observed after brexucabtagene autoleucel in ZUMA-3", {
          premiseClaimId: "all-zuma3-os",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["relapsed-refractory"], "allLineage": ["b-cell"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["brexucabtagene-autoleucel"],
          comparator: [],
        }, true),
      ...translate([zuma3Ecog, zuma3Renal, zuma3Cardiac],
        "the long-term survival observed after brexucabtagene autoleucel across pooled phases in ZUMA-3", {
          premiseClaimId: "all-zuma3-os-5y",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["relapsed-refractory"], "allLineage": ["b-cell"], "allAge": ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["brexucabtagene-autoleucel"],
          comparator: [],
        }, true),
      ...translate([aall0434Age],
        "the disease-free survival benefit of adding nelarabine for T-cell disease in AALL0434", {
          premiseClaimId: "all-aall0434-dfs",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["newly-diagnosed"], "allLineage": ["t-cell"], "allAge": ["66-to-70", "over-70"]},
          outcome: {"endpoint": "disease-free-survival"},
          intervention: ["nelarabine", {"kind": "strategy", "id": "augmented-bfm-chemotherapy"}],
          comparator: [{"kind": "strategy", "id": "augmented-bfm-chemotherapy"}],
        }),
      ...translate([aall0434Age],
        "the lower frequency of central nervous system relapse with nelarabine in AALL0434", {
          premiseClaimId: "all-aall0434-cns",
          premiseSituation: {"cancer": "all-leukemia", "allSetting": ["newly-diagnosed"], "allLineage": ["t-cell"], "allAge": ["66-to-70", "over-70"]},
          outcome: {"endpoint": "cns-recurrence"},
          intervention: ["nelarabine", {"kind": "strategy", "id": "augmented-bfm-chemotherapy"}],
          comparator: [{"kind": "strategy", "id": "augmented-bfm-chemotherapy"}],
        }),
    ],
  },
});
