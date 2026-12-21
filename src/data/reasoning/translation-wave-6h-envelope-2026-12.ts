import { defineTranslationWave, envelopeTranslation, type EnvelopeTranslationSpec } from "@/lib/reasoning/translation-wave";

type Bound = Pick<EnvelopeTranslationSpec, "criterion" | "targetValues"> & {
  population: string;
  quote: { label: string; url: string; text: string; checkedOn: string };
};

function translate(
  bounds: Bound[],
  finding: string,
  premise: Pick<EnvelopeTranslationSpec, "premiseClaimId" | "premiseSituation" | "outcome" | "intervention" | "comparator">,
  descriptive = false,
) {
  return bounds.map(({ population, quote, ...axis }) => {
    return envelopeTranslation({
      ...premise,
      ...axis,
      id: `${premise.premiseClaimId}-to-${axis.criterion}`,
      statement: `It is uncertain whether ${finding} to ${population}.`,
      assumptionStatement: descriptive
        ? `For ${population}, the observation remains informative without predicting an outcome rate or comparing treatments.`
        : `For ${population}, the comparison would show a similar pattern of outcomes, although the size of the difference could change.`,
      carries: "direction-only",
      failsTo: "source-does-not-apply",
      protocolExclusionStatement: `The study’s eligibility criteria limit what we can infer for ${population}. The source states “${quote.text}”`,
      protocolBasis: { quote },
    });
  });
}

const destinyBreast05Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04622319, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04622319",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 at Screening.",
    checkedOn: "2026-12-12",
  },
};
const destinyBreast05Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the study threshold",
  quote: {
    label: "ClinicalTrials.gov NCT04622319, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04622319",
    text: "Left ventricular ejection fraction (LVEF) ≥50% within 28 days prior to randomization.",
    checkedOn: "2026-12-12",
  },
};
const katherineEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01772472, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01772472",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const katherineCardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the study threshold",
  quote: {
    label: "ClinicalTrials.gov NCT01772472, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01772472",
    text: "Screening Left ventricular ejection fraction (LVEF) \\>/= 50% on echocardiogram (ECHO) or multiple-gated acquisition (MUGA) after receiving neoadjuvant chemotherapy and no decrease in LVEF by more than 15% absolute points from the pre-chemotherapy LVEF. Or, if pre-chemotherapy LVEF was not assessed, the screening LVEF must be \\>/= 55% after completion of neoadjuvant chemotherapy.",
    checkedOn: "2026-12-12",
  },
};
const aphinityEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01358877, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01358877",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status less than or equal to (\\</=) 1",
    checkedOn: "2026-12-12",
  },
};
const aphinityCardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the study threshold",
  quote: {
    label: "ClinicalTrials.gov NCT01358877, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01358877",
    text: "Baseline left ventricular ejection fraction (LVEF) greater than or equal to (\\>/=) 55 percent (%) measured by echocardiogram (ECHO) or Multiple-Gated Acquisition (MUGA) Scan",
    checkedOn: "2026-12-12",
  },
};
const monaleesa2Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "MONALEESA-2, eligibility in the de novo disease report",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5847028/",
    text: "Patients were excluded if they had inflammatory breast cancer, central nervous system metastases, cardiac disease or Fridericia’s corrected QT interval (QTcF) > 450 ms, or impairment of gastrointestinal function that would have altered study drug absorption.",
    checkedOn: "2026-12-12",
  },
};
const capitello291Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the study threshold",
  quote: {
    label: "ClinicalTrials.gov NCT04305496, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04305496",
    text: "Cardiac ejection fraction outside institutional range of normal or <50% (whichever is higher) as measured by echocardiogram (or multiple-gated acquisition [MUGA] scan if an echocardiogram cannot be performed or is inconclusive)",
    checkedOn: "2026-12-12",
  },
};
const faktionCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT01992952, exclusion criteria",
    url: "https://clinicaltrials.gov/study/NCT01992952",
    text: "Known brain or leptomeningeal metastases",
    checkedOn: "2026-12-17",
  },
};
const capitello291Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04305496, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04305496",
    text: "ECOG/WHO PS: 0-1",
    checkedOn: "2026-12-12",
  },
};
const capitello291Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT04305496, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04305496",
    text: "Spinal cord compression or brain metastases unless asymptomatic, treated and stable and not requiring steroids up to 4 weeks before study treatment initiation",
    checkedOn: "2026-12-12",
  },
};
const postmonarchCns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT05169567, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05169567",
    text: "Have symptomatic or untreated central nervous system metastasis",
    checkedOn: "2026-12-12",
  },
};
const destinyBreast04Cns: Bound = {
  criterion: "cns",
  population: "people with clinically active central nervous system metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03734029, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03734029",
    text: "Has spinal cord compression or clinically active central nervous system metastases",
    checkedOn: "2026-12-17",
  },
};
const destinyBreast06Cns: Bound = {
  criterion: "cns",
  population: "people with clinically active central nervous system metastases",
  quote: {
    label: "ClinicalTrials.gov NCT04494425, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04494425",
    text: "Patients with spinal cord compression or clinically active central nervous system metastases",
    checkedOn: "2026-12-12",
  },
};
const tropics02Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03901339, protocol, page 9",
    url: "https://cdn.clinicaltrials.gov/large-docs/39/NCT03901339/Prot_000.pdf#page=9",
    text: "Has known active central nervous system metastases and/or carcinomatous meningitis.",
    checkedOn: "2026-12-12",
  },
};
const tropics02Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "TROPiCS-02, overall survival report, Methods",
    url: "https://www.thelancet.com/article/S014067362301245X/pdf",
    text: "Other eligibility criteria required patients to be 18 years or older, have an Eastern Cooperative Oncology Group performance status of 0 or 1, and to have at least one measurable target lesion per Response Evaluation Criteria in Solid Tumours (RECIST version 1.1).",
    checkedOn: "2026-12-12",
  },
};
const checkmate8hwEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04008030, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04008030",
    text: "Eastern cooperative oncology group (ECOG) performance status lower than or equal to 1",
    checkedOn: "2026-12-12",
  },
};
const paradigmCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02394795, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02394795",
    text: "Known brain metastasis or strongly suspected of brain metastasis",
    checkedOn: "2026-12-12",
  },
};
const paradigmEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02394795, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02394795",
    text: "ECOG performance status (PS) of 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const tribe2Cns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02339116, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02339116",
    text: "Untreated brain metastases or spinal cord compression or primary brain tumours History or evidence upon physical examination of CNS disease unless adequately treated",
    checkedOn: "2026-12-12",
  },
};
const breakwaterEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04607421, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04607421",
    text: "ECOG PS 0-1",
    checkedOn: "2026-12-12",
  },
};
const raiseEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01183780, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01183780",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) of 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const raiseCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT01183780, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01183780",
    text: "Known leptomeningeal disease or brain metastases or uncontrolled spinal cord compression (currently or in the past)",
    checkedOn: "2026-12-12",
  },
};
const codebreak300Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT05198934, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05198934",
    text: "Active brain metastases. Participants who have had brain metastases resected or have received radiation therapy ending at least 4 weeks prior to study day 1 are eligible if they meet all of the following criteria: a) residual neurological symptoms grade ≤2; b) on stable doses of dexamethasone or equivalent for at least 2 weeks, if applicable; and c) follow-up magnetic resonance imaging (MRI) performed within 28 days of day 1 shows no progression or new lesions appearing.",
    checkedOn: "2026-12-12",
  },
};
const sunlightEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04737187, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04737187",
    text: "Eastern Cooperative Oncology Group performance status (ECOG PS) 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const fresco2Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04322539, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04322539",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0-1;",
    checkedOn: "2026-12-12",
  },
};
const fresco2Cns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with untreated brain metastases without documented stability on imaging",
  quote: {
    label: "ClinicalTrials.gov NCT04322539, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04322539",
    text: "Brain metastases and/or spinal cord compression untreated with surgery and/or radiotherapy, and without clinical imaging evidence of stable disease for 14 days or longer; participants requiring steroids within 4 weeks prior to start of study treatment are excluded;",
    checkedOn: "2026-12-12",
  },
};
const fresco2Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment whose creatinine clearance falls outside the study limit",
  quote: {
    label: "ClinicalTrials.gov NCT04322539, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04322539",
    text: "Serum creatinine >1.5 × ULN or creatinine clearance <60 mL/min. Creatinine clearance can either be measured in a 24-hour urine collection or estimated by the Cockroft-Gault equation.",
    checkedOn: "2026-12-12",
  },
};
const fresco2Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the study threshold",
  quote: {
    label: "ClinicalTrials.gov NCT04322539, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04322539",
    text: "Clinically significant cardiovascular disease, including but not limited to acute myocardial infarction or coronary artery bypass surgery within 6 months prior to enrollment, severe or unstable angina pectoris, New York Heart Association Class III/IV congestive heart failure, ventricular arrhythmias requiring treatment, or left ventricular ejection fraction (LVEF) <50% by echocardiogram;",
    checkedOn: "2026-12-12",
  },
};
const nct03690388Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03690388, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03690388",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) of 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const nct03690388Cns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03690388, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03690388",
    text: "Known brain metastases or cranial epidural disease unless adequately treated",
    checkedOn: "2026-12-12",
  },
};
const examCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00704730, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00704730",
    text: "The subject has brain metastases or spinal cord compression, unless completed radiation therapy ≥ 4 weeks prior to randomization and stable without steroid and without anti-convulsant treatment for ≥ 10 days.",
    checkedOn: "2026-12-12",
  },
};
const zetaCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00410761, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00410761",
    text: "Brain metastases or spinal cord compression, unless treated at least 4 weeks before first dose and stable without steroid treatment for 10 days",
    checkedOn: "2026-12-12",
  },
};
const nct04971226Cns: Bound = {
  criterion: "cns",
  population: "people with confirmed active central nervous system infiltration by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT04971226, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04971226",
    text: "Known cytopathologically confirmed CNS infiltration (in absence of suspicion of CNS involvement, lumbar puncture not required).",
    checkedOn: "2026-12-12",
  },
};
const study111Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment whose creatinine clearance falls outside the study limit",
  quote: {
    label: "ClinicalTrials.gov NCT01726374, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01726374",
    text: "Creatinine clearance > 50 ml/min",
    checkedOn: "2026-12-12",
  },
};
const sakk0110Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment whose creatinine clearance falls outside the study limit",
  quote: {
    label: "ClinicalTrials.gov NCT01593241, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01593241",
    text: "Adequate renal function (calculated creatinine clearance ≥ 50 ml/min, according to the formula of Cockcroft-Gault).",
    checkedOn: "2026-12-12",
  },
};
const deWitBepCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ISRCTN35399995, inclusion criteria",
    url: "https://www.isrctn.com/pdf/ISRCTN35399995",
    text: "No liver bone or brain mets",
    checkedOn: "2026-12-12",
  },
};
const getug13Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment whose creatinine clearance falls outside the study limit",
  quote: {
    label: "ClinicalTrials.gov NCT00104676, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00104676",
    text: "Creatinine clearance > 60 mL/min",
    checkedOn: "2026-12-12",
  },
};
const imcgp100Study202Cns: Bound = {
  criterion: "cns",
  targetValues: ["active-untreated"],
  population: "people with untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03070392, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03070392",
    text: "Presence of symptomatic or untreated central nervous system (CNS) metastases, or CNS metastases that require doses of corticosteroids within the prior 3 weeks to study Day 1. Participants with brain metastases are eligible if lesions have been treated with localized therapy and there is no evidence of PD for at least 4 weeks by magnetic resonance imaging (MRI) prior to the first dose of study drug",
    checkedOn: "2026-12-12",
  },
};
const imcgp100Study202Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03070392, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03070392",
    text: "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1 at Screening",
    checkedOn: "2026-12-12",
  },
};
const scandiumEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01785316, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01785316",
    text: "ECOG performance status of 0 or 1.",
    checkedOn: "2026-12-12",
  },
};
const chopinCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT04283890, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04283890",
    text: "Cerebral or meningeal metastasized uveal melanoma",
    checkedOn: "2026-12-12",
  },
};
const nct02678572Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02678572, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02678572",
    text: "Patients must have an ECOG PS of 0-1 at screening and on the day prior to treatment.",
    checkedOn: "2026-12-12",
  },
};
const nct02678572Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02678572, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02678572",
    text: "Patients with brain metastases or presence of other intracranial lesions at risk for bleeding by history or baseline radiologic imaging.",
    checkedOn: "2026-12-12",
  },
};
const gem1402Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02626962, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02626962",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 to 1;",
    checkedOn: "2026-12-12",
  },
};
const firmactRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment whose creatinine clearance falls outside the study limit",
  quote: {
    label: "ClinicalTrials.gov NCT00094497, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00094497",
    text: "Renal insufficiency (serum creatinine ≥2 mg/dl or creatinine clearance ≤ 50 ml/min)",
    checkedOn: "2026-12-12",
  },
};
const alliancea091404Cns: Bound = {
  criterion: "cns",
  targetValues: ["active-progressing"],
  population: "people with a history of brain metastases that are now progressing",
  quote: {
    label: "ClinicalTrials.gov NCT02749903, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02749903",
    text: "No History of the following:\n\n   * prior brain metastases\n   * leptomeningeal disease",
    checkedOn: "2026-12-12",
  },
};
const sgcLenvatinibRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who meet neither the serum creatinine nor the clearance criterion",
  quote: {
    label: "ClinicalTrials.gov NCT02780310, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02780310",
    text: "Serum creatinine ≤ 1.5 x the ULN or calculated creatinine clearance ≥ 60 ml/min",
    checkedOn: "2026-12-12",
  },
};
const hoAxitinibCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT01558661, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01558661",
    text: "Active seizure disorder or evidence of brain metastases, spinal cord compression, or carcinomatous meningitis.",
    checkedOn: "2026-12-12",
  },
};
const hoAxitinibRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who meet neither the serum creatinine nor the clearance criterion",
  quote: {
    label: "ClinicalTrials.gov NCT01558661, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01558661",
    text: "Serum creatinine \\< or = to 1.5 x ULN or calculated creatinine clearance \\> or = to 60 ml/min",
    checkedOn: "2026-12-12",
  },
};
const kangAxitinibEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02859012, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02859012",
    text: "ECOG performance status 0, 1",
    checkedOn: "2026-12-12",
  },
};
const p9641Age: Bound = {
  criterion: "age",
  population: "adults aged seventy or older",
  quote: {
    label: "ClinicalTrials.gov NCT00003119, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00003119",
    text: "Age:\n\n* Under 21",
    checkedOn: "2026-12-12",
  },
};
const anbl0032Age: Bound = {
  criterion: "age",
  population: "adults aged seventy or older",
  quote: {
    label: "ClinicalTrials.gov NCT00026312, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT00026312",
    text: "30 Years",
    checkedOn: "2026-12-12",
  },
};

export const translationWave6hEnvelope = defineTranslationWave({
  wave: "translation-wave-6h-envelope-2026-12",
  slices: {
    "her2-residual": [
      ...translate([destinyBreast05Ecog, destinyBreast05Cardiac],
        "the overall comparison of trastuzumab deruxtecan with trastuzumab emtansine applies after dual blockade", {
          premiseClaimId: "her2-tdxd-after-dual-blockade",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"], "neoadjuvantHer2Therapy": ["dual"]},
          outcome: {endpoint: "invasive-disease-free-survival"},
          intervention: ["trastuzumab-deruxtecan"],
          comparator: ["trastuzumab-emtansine"],
        }),
      ...translate([katherineEcog, katherineCardiac],
        "the reduction in invasive disease or death with trastuzumab emtansine versus trastuzumab applies", {
          premiseClaimId: "her2-tdm1-idfs-residual",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"], "neoadjuvantHer2Therapy": ["single", "dual"]},
          outcome: {endpoint: "invasive-disease-free-survival"},
          intervention: ["trastuzumab-emtansine"],
          comparator: ["trastuzumab"],
        }),
      ...translate([katherineEcog, katherineCardiac],
        "the evidence for trastuzumab emtansine after dual blockade applies", {
          premiseClaimId: "her2-tdm1-effect-after-dual-blockade",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"], "neoadjuvantHer2Therapy": ["dual"]},
          outcome: {endpoint: "invasive-disease-free-survival"},
          intervention: ["trastuzumab-emtansine"],
          comparator: ["trastuzumab"],
        }),
      ...translate([aphinityEcog, aphinityCardiac],
        "the reduction in invasive events from adding pertuzumab after surgery for node-positive disease applies", {
          premiseClaimId: "her2-pertuzumab-node-positive-not-residual",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"], residualNodes: ["ypn-positive"], "neoadjuvantHer2Therapy": ["single", "dual"]},
          outcome: {endpoint: "invasive-disease-free-survival"},
          intervention: ["pertuzumab"],
        }),
    ],
    "metastatic-hrpos": [
      ...translate([monaleesa2Cns],
        "the survival benefit of adding ribociclib to letrozole applies", {
          premiseClaimId: "mhrpos-ribociclib-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["ribociclib"],
        }),
      ...translate([capitello291Cardiac],
        "the delay in progression or death from adding capivasertib to fulvestrant applies", {
          premiseClaimId: "mhrpos-capivasertib-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], "pi3kAktPten": ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["capivasertib", "fulvestrant"],
          comparator: ["fulvestrant"],
        }),
      ...translate([faktionCns],
        "the adjusted survival finding for capivasertib in the expanded FAKTION subgroup applies", {
          premiseClaimId: "p09-br-faktion-expanded-positive-os-adjusted-claim",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], "pi3kAktPten": ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"], menopausalStatus: ["postmenopausal"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["capivasertib", "fulvestrant"],
          comparator: ["fulvestrant"],
        }),
      ...translate([capitello291Ecog, capitello291Cns, capitello291Cardiac],
        "the early survival finding for capivasertib in the pathway-altered group applies", {
          premiseClaimId: "p155-cap-altered-os-claim",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], "pi3kAktPten": ["pik3ca-mutated", "akt1-or-pten-without-pik3ca"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["capivasertib", "fulvestrant"],
          comparator: ["fulvestrant"],
        }),
      ...translate([postmonarchCns],
        "the delay in progression or death from adding abemaciclib to fulvestrant after prior CDK inhibition applies", {
          premiseClaimId: "mhrpos-switch-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["abemaciclib", "fulvestrant"],
          comparator: ["fulvestrant"],
        }),
      ...translate([destinyBreast04Cns],
        "the survival advantage of trastuzumab deruxtecan over chemotherapy applies", {
          premiseClaimId: "mhrpos-tdxd-low-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], "her2LowStatus": ["her2-low"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["trastuzumab-deruxtecan"],
        }),
      ...translate([destinyBreast06Cns],
        "the exploratory finding on progression-free survival with trastuzumab deruxtecan before chemotherapy applies", {
          premiseClaimId: "mhrpos-tdxd-ultralow-before-chemo",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], "her2LowStatus": ["her2-ultralow"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["trastuzumab-deruxtecan"],
        }),
      ...translate([destinyBreast04Cns],
        "the gain in progression-free survival with trastuzumab deruxtecan after chemotherapy applies", {
          premiseClaimId: "mhrpos-tdxd-low-after-chemo",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], "her2LowStatus": ["her2-low"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["trastuzumab-deruxtecan"],
        }),
      ...translate([tropics02Cns],
        "the delay in progression or death with sacituzumab govitecan versus chemotherapy applies", {
          premiseClaimId: "mhrpos-sg-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["sacituzumab-govitecan"],
        }),
      ...translate([tropics02Ecog],
        "the survival benefit of sacituzumab govitecan over chemotherapy applies", {
          premiseClaimId: "mhrpos-sg-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["sacituzumab-govitecan"],
        }),
    ],
    "metastatic-colorectal": [
      ...translate([checkmate8hwEcog],
        "the progression-free survival advantage of first-line nivolumab plus ipilimumab over chemotherapy applies", {
          premiseClaimId: "mcrc-cm-first-pfs",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-first-line"], mismatchRepair: ["deficient"], checkpointEligibility: ["eligible"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["nivolumab", "ipilimumab"],
          comparator: [{kind: "strategy", id: "chemotherapy-with-or-without-targeted-therapy"}],
        }),
      ...translate([checkmate8hwEcog],
        "the gain in progression-free survival from adding ipilimumab to nivolumab applies", {
          premiseClaimId: "mcrc-cm-all-pfs",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-first-line", "metastatic-later-line"], mismatchRepair: ["deficient"], checkpointEligibility: ["eligible"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["nivolumab", "ipilimumab"],
          comparator: ["nivolumab"],
        }),
      ...translate([paradigmCns],
        "the survival advantage of panitumumab over bevacizumab with chemotherapy for left-sided tumours applies", {
          premiseClaimId: "mcrc-left-os",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-first-line"], primarySide: ["left"], rasStatus: ["wild-type"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["panitumumab", "folfox"],
          comparator: ["bevacizumab", "folfox"],
        }),
      ...translate([paradigmEcog, paradigmCns],
        "the progression-free survival finding favouring bevacizumab over panitumumab for right-sided tumours applies", {
          premiseClaimId: "mcrc-right-pfs",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-first-line"], primarySide: ["right"], rasStatus: ["wild-type"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["panitumumab", "folfox"],
          comparator: ["bevacizumab", "folfox"],
        }),
      ...translate([tribe2Cns],
        "the finding favouring upfront FOLFOXIRI with planned reintroduction through the second progression applies", {
          premiseClaimId: "mcrc-tribe-pfs",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-first-line"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["folfoxiri", "bevacizumab"],
          comparator: ["folfox", "folfiri", "bevacizumab"],
        }),
      ...translate([breakwaterEcog],
        "the gain in progression-free survival with first-line encorafenib, cetuximab and chemotherapy applies", {
          premiseClaimId: "mcrc-breakwater-pfs",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-first-line"], rasStatus: ["wild-type"], brafStatus: ["v600e"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["encorafenib", "cetuximab", "folfox"],
          comparator: [{kind: "strategy", id: "chemotherapy-with-or-without-bevacizumab"}],
        }),
      ...translate([raiseEcog, raiseCns],
        "the survival gain from adding ramucirumab to FOLFIRI applies", {
          premiseClaimId: "mcrc-raise-os",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-later-line"], priorCrcLines: ["one"], crcRaiseProgression: ["meets"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["ramucirumab", "folfiri"],
          comparator: ["folfiri"],
        }),
      ...translate([codebreak300Cns],
        "the gain in progression-free survival with sotorasib plus panitumumab applies", {
          premiseClaimId: "mcrc-code-pfs",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-later-line"], rasStatus: ["kras-g12c"], "priorKrasG12c": ["none"], crcChemoRefractory: ["yes"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["sotorasib", "panitumumab"],
          comparator: [{kind: "strategy", id: "trifluridine-tipiracil-or-regorafenib"}],
        }),
      ...translate([sunlightEcog],
        "the delay in progression or death from adding bevacizumab to trifluridine-tipiracil applies", {
          premiseClaimId: "mcrc-sunlight-pfs",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-later-line"], priorCrcLines: ["one", "two"], crcChemoRefractory: ["yes"], crcSalvage: ["neither"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["trifluridine-tipiracil", "bevacizumab"],
          comparator: ["trifluridine-tipiracil"],
        }),
      ...translate([fresco2Ecog, fresco2Cns, fresco2Renal, fresco2Cardiac],
        "the survival benefit of fruquintinib over placebo after prior salvage therapy applies", {
          premiseClaimId: "mcrc-fresco-os",
          premiseSituation: {cancer: "colorectal", phase: ["metastatic-later-line"], priorCrcLines: ["two", "three-or-more"], crcChemoRefractory: ["yes"], crcSalvage: ["after-trifluridine-tipiracil", "after-regorafenib", "after-both"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["fruquintinib"],
        }),
    ],
    "thyroid-treatment": [
      ...translate([nct03690388Ecog, nct03690388Cns],
        "the survival estimate favouring cabozantinib in the trial allowing crossover applies", {
          premiseClaimId: "thy-cosmic-os",
          premiseSituation: {cancer: "thyroid", thyroidHistology: ["differentiated"], raiRefractory: ["refractory"], thyroidPriorTki: ["given"], thyroidDiseaseCourse: ["progressive-or-symptomatic"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["cabozantinib"],
        }),
      ...translate([examCns],
        "the gain in progression-free survival with cabozantinib in medullary thyroid cancer applies", {
          premiseClaimId: "thy-exam-pfs",
          premiseSituation: {cancer: "medullary-thyroid-cancer", thyroidDiseaseCourse: ["progressive-or-symptomatic"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["cabozantinib"],
        }),
      ...translate([zetaCns],
        "the gain in progression-free survival with vandetanib applies", {
          premiseClaimId: "thy-zeta-pfs",
          premiseSituation: {cancer: "medullary-thyroid-cancer"},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["vandetanib"],
        }),
      ...translate([examCns],
        "the exploratory survival finding for cabozantinib in the RET mutation subgroup applies", {
          premiseClaimId: "thy-exam-os-m918t",
          premiseSituation: {cancer: "medullary-thyroid-cancer", thyroidDiseaseCourse: ["progressive-or-symptomatic"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["cabozantinib"],
        }),
    ],
    "cml-treatment": [
      ...translate([nct04971226Cns],
        "the higher major molecular response rate with asciminib versus preselected imatinib applies", {
          premiseClaimId: "cml-asc4first-imatinib",
          premiseSituation: {cancer: "cml-chronic-phase", cmlSetting: ["newly-diagnosed"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["asciminib"],
          comparator: ["imatinib"],
        }),
    ],
    "testicular-gct": [
      ...translate([study111Renal],
        "the observation on recurrence after adjuvant BEP for high-risk non-seminoma applies", {
          premiseClaimId: "tgct-111-recurrence-2y",
          premiseSituation: {cancer: "non-seminoma", tgctSetting: ["stage-i"], tgctLvi: ["present"]},
          outcome: {endpoint: "time-to-recurrence"},
          intervention: ["bleomycin", "etoposide", "cisplatin"],
        }, true),
      ...translate([sakk0110Renal],
        "the observation on progression-free survival after carboplatin and involved-node radiotherapy applies", {
          premiseClaimId: "tgct-sakk-pfs-3y",
          premiseSituation: {cancer: "seminoma", tgctSetting: ["stage-iia-iib"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["carboplatin", {kind: "radiotherapy", id: "involved-node-radiotherapy"}],
        }, true),
      ...translate([deWitBepCns],
        "the similar progression-free survival observed with shorter and longer courses of BEP in the good-prognosis group applies", {
          premiseClaimId: "tgct-dewit-pfs-2y",
          premiseSituation: {cancer: "testicular", tgctSetting: ["metastatic-first-line"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["bleomycin", "etoposide", "cisplatin"],
          comparator: ["bleomycin", "etoposide", "cisplatin"],
        }),
      ...translate([getug13Renal],
        "the delay in progression with dose-dense chemotherapy versus BEP for slowly falling markers applies", {
          premiseClaimId: "tgct-getug13-pfs-5y-hr",
          premiseSituation: {cancer: "non-seminoma", tgctSetting: ["metastatic-first-line"], tgctIgcccg: ["poor"], tgctMarkerDecline: ["unfavourable"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["paclitaxel", "bleomycin", "etoposide", "cisplatin", "oxaliplatin", "ifosfamide"],
          comparator: ["bleomycin", "etoposide", "cisplatin"],
        }),
      ...translate([getug13Renal],
        "the lower use of subsequent high-dose chemotherapy with stem cell support after dose-dense treatment applies", {
          premiseClaimId: "tgct-getug13-salvage-hdct",
          premiseSituation: {cancer: "non-seminoma", tgctSetting: ["metastatic-first-line"], tgctIgcccg: ["poor"], tgctMarkerDecline: ["unfavourable"]},
          outcome: {endpoint: "treatment-received"},
          intervention: ["paclitaxel", "bleomycin", "etoposide", "cisplatin", "oxaliplatin", "ifosfamide"],
          comparator: ["bleomycin", "etoposide", "cisplatin"],
        }),
    ],
    "uveal-melanoma": [
      ...translate([imcgp100Study202Cns],
        "the overall survival benefit of tebentafusp over investigator’s choice applies", {
          premiseClaimId: "um-202-os",
          premiseSituation: {cancer: "uveal-melanoma", umSetting: ["metastatic"], "umHlaA0201": ["positive"], umPriorTherapy: ["untreated"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["tebentafusp"],
          comparator: [{kind: "strategy", id: "investigators-choice"}],
        }),
      ...translate([imcgp100Study202Ecog, imcgp100Study202Cns],
        "the progression-free survival benefit of tebentafusp over investigator’s choice applies", {
          premiseClaimId: "um-202-pfs",
          premiseSituation: {cancer: "uveal-melanoma", umSetting: ["metastatic"], "umHlaA0201": ["positive"], umPriorTherapy: ["untreated"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["tebentafusp"],
          comparator: [{kind: "strategy", id: "investigators-choice"}],
        }),
      ...translate([scandiumEcog],
        "the higher tumour response rate with isolated hepatic perfusion versus best alternative care applies", {
          premiseClaimId: "um-scandium-orr",
          premiseSituation: {cancer: "uveal-melanoma", performanceStatus: ["0-1"], umSetting: ["metastatic"], umLiverSpread: ["liver-only"], umLiverInvolvement: ["half-or-less"], umPriorTherapy: ["untreated"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["melphalan", {kind: "procedure", id: "isolated-hepatic-perfusion"}],
          comparator: [{kind: "strategy", id: "best-alternative-care"}],
        }),
      ...translate([chopinCns],
        "the gain in progression-free survival from adding ipilimumab and nivolumab to hepatic perfusion applies", {
          premiseClaimId: "um-chopin-pfs",
          premiseSituation: {cancer: "uveal-melanoma", performanceStatus: ["0-1"], umSetting: ["metastatic"], umLiverSpread: ["liver-only", "liver-predominant"], umLiverInvolvement: ["half-or-less"], umPriorTherapy: ["untreated"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["melphalan", {kind: "procedure", id: "percutaneous-hepatic-perfusion"}, "ipilimumab", "nivolumab"],
          comparator: ["melphalan", {kind: "procedure", id: "percutaneous-hepatic-perfusion"}],
        }),
      ...translate([nct02678572Ecog, nct02678572Cns],
        "the observation of tumour shrinkage with melphalan by percutaneous hepatic perfusion applies", {
          premiseClaimId: "um-focus-orr",
          premiseSituation: {cancer: "uveal-melanoma", umSetting: ["metastatic"], umLiverSpread: ["liver-only", "liver-predominant"], umLiverInvolvement: ["half-or-less"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["melphalan", {kind: "procedure", id: "percutaneous-hepatic-perfusion"}],
        }, true),
      ...translate([gem1402Ecog],
        "the survival observation with first-line nivolumab and ipilimumab applies", {
          premiseClaimId: "um-gem-os",
          premiseSituation: {cancer: "uveal-melanoma", performanceStatus: ["0-1"], umSetting: ["metastatic"], umPriorTherapy: ["untreated"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["nivolumab", "ipilimumab"],
        }, true),
    ],
    "adrenocortical-carcinoma": [
      ...translate([firmactRenal],
        "the higher tumour response rate with EDP-mitotane versus streptozocin-mitotane applies", {
          premiseClaimId: "acc-firmact-orr",
          premiseSituation: {cancer: "adrenocortical", accSetting: ["advanced-first-line"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["etoposide", "doxorubicin", "cisplatin", "mitotane"],
          comparator: ["streptozocin", "mitotane"],
        }),
    ],
    "salivary-gland": [
      ...translate([alliancea091404Cns],
        "the observation of confirmed responses with enzalutamide alone applies", {
          premiseClaimId: "sgc-enza",
          premiseSituation: {cancer: "salivary-gland", salivarySetting: ["duct", "other-non-acc"], salivaryAr: ["positive"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["enzalutamide"],
        }, true),
      ...translate([sgcLenvatinibRenal],
        "the observation of partial responses with lenvatinib applies", {
          premiseClaimId: "sgc-len",
          premiseSituation: {cancer: "salivary-gland", salivarySetting: ["acc-progressive", "acc-symptoms"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["lenvatinib"],
        }, true),
      ...translate([hoAxitinibCns, hoAxitinibRenal],
        "the observation of partial responses with axitinib in the Ho study applies", {
          premiseClaimId: "sgc-axi",
          premiseSituation: {cancer: "salivary-gland", salivarySetting: ["acc-progressive", "acc-symptoms"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["axitinib"],
        }, true),
      ...translate([kangAxitinibEcog],
        "the progression-free survival finding for axitinib versus observation applies", {
          premiseClaimId: "sgc-kang",
          premiseSituation: {cancer: "salivary-gland", salivarySetting: ["acc-progressive"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["axitinib"],
          comparator: [{kind: "observation", id: "active-surveillance"}],
        }),
    ],
    "neuroblastoma-treatment": [
      ...translate([p9641Age],
        "the survival observation in the low-risk study, which included children who needed chemotherapy, applies", {
          premiseClaimId: "nbl-surgery",
          premiseSituation: {cancer: "neuroblastoma", nblSetting: ["local"]},
          outcome: {endpoint: "overall-survival"},
          intervention: [{kind: "procedure", id: "maximally-safe-resection"}],
        }, true),
      ...translate([anbl0032Age],
        "the gain in event-free survival from adding antibody therapy and cytokines to isotretinoin applies", {
          premiseClaimId: "nbl-antibody",
          premiseSituation: {cancer: "neuroblastoma", nblSetting: ["high"], nblPhase: ["immunotherapy"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["dinutuximab", "sargramostim", "isotretinoin", "aldesleukin"],
          comparator: ["isotretinoin"],
        }),
      ...translate([anbl0032Age],
        "the survival difference favouring immunotherapy plus isotretinoin, tested without adjustment for interim analyses, applies", {
          premiseClaimId: "ossafe-anbl0032-os-test",
          premiseSituation: {cancer: "neuroblastoma", nblSetting: ["high"], nblPhase: ["immunotherapy"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["dinutuximab", "sargramostim", "isotretinoin", "aldesleukin"],
          comparator: ["isotretinoin"],
        }),
    ],
  },
});
