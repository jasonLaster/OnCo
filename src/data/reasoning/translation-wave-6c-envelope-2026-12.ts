import { defineTranslationWave, envelopeTranslation, type EnvelopeTranslationSpec } from "@/lib/reasoning/translation-wave";

const populations = {
  ecog: "people with ECOG 2",
  cns: "people with untreated or progressing brain metastases",
  age: "adults aged seventy or older",
  renal: "people with moderate renal impairment outside the trial’s renal criteria",
  cardiac: "people with reduced left ventricular ejection fraction outside the trial’s cardiac criteria",
};

type Bound = {
  criterion: keyof typeof populations;
  quote: { label: string; url: string; text: string; checkedOn: string };
  population?: string;
  eligibility?: string;
};

type Premise = Pick<EnvelopeTranslationSpec, "premiseClaimId" | "premiseSituation" | "outcome" | "intervention" | "comparator" | "regimen">;

function translate(bounds: Bound[], finding: string, premise: Premise, descriptive = false) {
  return bounds.map(({ criterion, quote, eligibility, population = populations[criterion] }) => {
    const claim = envelopeTranslation({
      ...premise,
      id: `${premise.premiseClaimId}-to-${criterion}`,
      criterion,
      carries: "direction-only",
      failsTo: "source-does-not-apply",
      statement: `${eligibility ? eligibility + " " : ""}It is uncertain whether ${finding} applies to ${population}.`,
      assumptionStatement: descriptive
        ? `For ${population}, the observation would still be informative without predicting an individual outcome or a benefit over another treatment.`
        : `For ${population}, the treatment comparison would point in the same direction as in the trial.`,
      protocolExclusionStatement: eligibility
        ? `${eligibility} ${quote.label} states “${quote.text}”`
        : `The trial’s eligibility criteria limit what we can infer for ${population}. ${quote.label} states “${quote.text}”`,
      protocolBasis: { quote },
    });

    // AEWS0031 studied localised disease. Brain metastases also change the setting at diagnosis.
    if (criterion === "cns" && premise.premiseClaimId === "bone-sarcoma-interval-efs") {
      claim.situation = { ...claim.situation, boneSarcomaSetting: ["metastatic-at-diagnosis"] };
      return {
        ...claim,
        assumptions: claim.assumptions.map(a => ({
          ...a,
          bridges: [...a.bridges, "boneSarcomaSetting"],
          statement: "The direction of the scheduling comparison would persist from localised disease to disease with active brain metastases at diagnosis.",
        })),
      };
    }
    return claim;
  });
}


const keynote355Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02819518, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02819518",
    text: "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1, as assessed within 10 days prior to the start of study drug.",
    checkedOn: "2026-12-12",
  },
};
const keynote355Cns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT02819518, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02819518",
    text: "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis. Participants with previously treated brain metastases may participate provided they have stable brain metastases and did not receive chemotherapy for metastatic breast cancer.",
    checkedOn: "2026-12-12",
  },
};
const ascent04Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT05382286, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05382286",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status score of 0 or 1.",
    checkedOn: "2026-12-12",
  },
};
const ascent03Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT05382299, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05382299",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const tropionBreast02Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT05374512, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05374512",
    text: "ECOG PS 0 or 1 with no deterioration over the previous 2 weeks prior to baseline or day of first dosing.",
    checkedOn: "2026-12-12",
  },
};
const olympiadEcog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02000622, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02000622",
    text: "ECOG performance status 0-1.",
    checkedOn: "2026-12-12",
  },
};
const olympiadCns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT02000622, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02000622",
    text: "Untreated and/or uncontrolled brain metastases.",
    checkedOn: "2026-12-12",
  },
};
const embracaCns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT01945775, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01945775",
    text: "Exception: Adequately treated brain metastases documented by baseline CT or MRI scan that has not progressed since previous scans and that does not require corticosteroids (except prednisone ≤ 5 mg/day or equivalent) for management of CNS symptoms. A repeat CT or MRI following the identification of CNS metastases (obtained at least 2 weeks after definitive therapy) must document adequately treated brain metastases.",
    checkedOn: "2026-12-12",
  },
};
const ascentEcog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02574455, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02574455",
    text: "Eastern Cooperative Oncology Group (ECOG) performance score of 0 or 1.",
    checkedOn: "2026-12-12",
  },
};
const ascentCns: Bound = {
  criterion: "cns",
  population: "people with brain metastases who fall outside the trial’s stated criteria",
  eligibility: "ASCENT allowed people with treated brain metastases that were not progressing if they had been off high-dose steroids for at least four weeks.",
  quote: {
    label: "ClinicalTrials.gov NCT02574455, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02574455",
    text: "Participants with treated, non-progressive brain metastases, off high-dose steroids (>20 mg prednisone or equivalent) for at least 4 weeks can be enrolled in the trial.",
    checkedOn: "2026-12-12",
  },
};
const ascentRenal: Bound = {
  criterion: "renal",
  quote: {
    label: "ClinicalTrials.gov NCT02574455, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02574455",
    text: "Adequate renal and hepatic function (creatinine clearance [CrCL] > 60 mL/min, bilirubin ≤ 1.5 institutional upper limit of normal [IULN], aspartate aminotransferase [AST] and alanine aminotransferase [ALT] ≤ 2.5 x IULN or ≤ 5 x IULN if known liver metastases and serum albumin ≥3 g/dL).",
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
    checkedOn: "2026-12-12",
  },
};
const keynote048Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02358031, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02358031",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};
const checkmate141Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02105636, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02105636",
    text: "Men and women ≥ 18 years of age with an Eastern Cooperative Oncology Group (ECOG) performance status ≤ 1",
    checkedOn: "2026-12-12",
  },
};
const keynote040Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02252042, inclusion criteria",
    url: "https://clinicaltrials.gov/study/NCT02252042",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-17",
  },
};
const rtog1016Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT01302834, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01302834",
    text: "Zubrod Performance Status 0-1 within 2 weeks prior to registration",
    checkedOn: "2026-12-12",
  },
};
const rtog1016Renal: Bound = {
  criterion: "renal",
  quote: {
    label: "ClinicalTrials.gov NCT01302834, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01302834",
    text: "Serum creatinine < 1.5 mg/dl within 2 weeks prior to registration or creatinine clearance (CCr) ≥ 50 ml/min within 2 weeks prior to registration determined by 24-hour collection or estimated by Cockcroft-Gault formula:",
    checkedOn: "2026-12-12",
  },
};
const deEscalateRenal: Bound = {
  criterion: "renal",
  quote: {
    label: "ClinicalTrials.gov NCT01874171, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01874171",
    text: "Inadequate renal, haematological or liver functions [Absolute neutrophil count <1,500/mm3; platelet count <100,000/mm3; WBC <3,000/mm3; haemoglobin <9 g/dL. [Haemoglobin correction by transfusion permitted.] Bilirubin > 1.5 times upper limit of normal (ULN); alkaline phosphatase > 2.5 times ULN; AST and ALT > 2.5 times ULN. Creatinine > 1.5 mg/dL; Creatinine clearance < 60 mL/min]",
    checkedOn: "2026-12-12",
  },
};
const keynote689Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03765918, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03765918",
    text: "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 performed within 10 days of randomization",
    checkedOn: "2026-12-12",
  },
};
const keynote689Cns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT03765918, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03765918",
    text: "Has radiographically detectable (even if asymptomatic and/or previously treated) central nervous system metastases and/or carcinomatous meningitis",
    checkedOn: "2026-12-12",
  },
};
const announceCns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT02451943, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02451943",
    text: "Active central nervous system (CNS) or leptomeningeal metastasis (brain metastasis) at the time of randomization. Participants with a history of a CNS metastasis previously treated with curative intent (for example, stereotactic radiation or surgery) that have not progressed on follow-up imaging, have been asymptomatic for at least 60 days and are not receiving systemic corticosteroids and or/anticonvulsants, are eligible. Participants with signs or symptoms of neurological compromise should have appropriate radiographic imaging performed before randomization to rule out brain metastasis.",
    checkedOn: "2026-12-12",
  },
};
const announceCardiac: Bound = {
  criterion: "cardiac",
  quote: {
    label: "ClinicalTrials.gov NCT02451943, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02451943",
    text: "Left ventricular ejection fraction (LVEF) ≥50% assessed within 28 days prior to randomization.",
    checkedOn: "2026-12-12",
  },
};
const eortc62012Cns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT00061984, disease characteristics",
    url: "https://clinicaltrials.gov/study/NCT00061984",
    text: "No known or symptomatic CNS metastases",
    checkedOn: "2026-12-12",
  },
};
const lms04Cns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT02997358, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02997358",
    text: "Known cerebral metastasis",
    checkedOn: "2026-12-12",
  },
};
const paletteCns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT00753688, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00753688",
    text: "No leptomeningeal or brain metastases, normal bone marrow, liver, renal and cardiac functions;",
    checkedOn: "2026-12-12",
  },
};
const sar3007Cns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT01343277, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01343277",
    text: "Known central nervous system metastasis",
    checkedOn: "2026-12-12",
  },
};
const eribulin309Cns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT01327885, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01327885",
    text: "8. Subjects with known central nervous system metastases.",
    checkedOn: "2026-12-12",
  },
};
const eribulin309Renal: Bound = {
  criterion: "renal",
  quote: {
    label: "ClinicalTrials.gov NCT01327885, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01327885",
    text: "7. Adequate renal function defined as calculated creatinine clearance greater than 50 mL/min per the Cockroft and Gault formula.",
    checkedOn: "2026-12-12",
  },
};
const nct04044768Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT04044768, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04044768",
    text: "ECOG Performance Status of 0 or1.",
    checkedOn: "2026-12-12",
  },
};
const gem2012NpcAge: Bound = {
  criterion: "age",
  quote: {
    label: "ClinicalTrials.gov NCT01872962, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01872962",
    text: "Age > 65 or < 18.",
    checkedOn: "2026-12-12",
  },
};
const gem2012NpcRenal: Bound = {
  criterion: "renal",
  quote: {
    label: "ClinicalTrials.gov NCT01872962, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01872962",
    text: "Adequate renal function: creatinine clearance ≥ 60 ml/min.",
    checkedOn: "2026-12-12",
  },
};
const continuumEcog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03700476, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03700476",
    text: "Eastern Cooperative Oncology Group performance status ≤1.",
    checkedOn: "2026-12-12",
  },
};
const continuumRenal: Bound = {
  criterion: "renal",
  quote: {
    label: "ClinicalTrials.gov NCT03700476, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03700476",
    text: "Adequate renal function: creatinine clearance rate ≥ 60 ml/min (Cockcroft-Gault formula).",
    checkedOn: "2026-12-12",
  },
};
const dipperEcog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03427827, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03427827",
    text: "Eastern Cooperative Oncology Group performance status ≤1.",
    checkedOn: "2026-12-12",
  },
};
const dipperAge: Bound = {
  criterion: "age",
  quote: {
    label: "ClinicalTrials.gov NCT03427827, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03427827",
    text: "Age > 65 or < 18.",
    checkedOn: "2026-12-12",
  },
};
const dipperRenal: Bound = {
  criterion: "renal",
  quote: {
    label: "ClinicalTrials.gov NCT03427827, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03427827",
    text: "Adequate renal function: creatinine clearance rate ≥ 60 ml/min (Cockcroft-Gault formula).",
    checkedOn: "2026-12-12",
  },
};
const gem20110714Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT01528618, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01528618",
    text: "Performance status: 0-1(ECOG)",
    checkedOn: "2026-12-12",
  },
};
const gem20110714Cns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT01528618, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01528618",
    text: "Patient with central nervous system metastasis",
    checkedOn: "2026-12-12",
  },
};
const captain1stEcog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03707509, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03707509",
    text: "Has a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Status",
    checkedOn: "2026-12-12",
  },
};
const rationale309Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT03924986, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03924986",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status ≤ 1",
    checkedOn: "2026-12-12",
  },
};
const rationale309Cns: Bound = {
  criterion: "cns",
  population: "people with uncontrolled, untreated brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03924986, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03924986",
    text: "Active leptomeningeal disease or uncontrolled, untreated brain metastasis",
    checkedOn: "2026-12-12",
  },
};
const polaris02Ecog: Bound = {
  criterion: "ecog",
  quote: {
    label: "ClinicalTrials.gov NCT02915432, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02915432",
    text: "ECOG score of 0-1;",
    checkedOn: "2026-12-12",
  },
};
const polaris02Cns: Bound = {
  criterion: "cns",
  population: "people with symptomatic untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02915432, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02915432",
    text: "Central nervous system metastasis with clinical symptoms (e.g. brain edema, hormone intervention required, or progression of brain metastasis) and/or carcinomatous meningitis. Subjects with prior treatment for brain or meningeal metastasis can be included if they have remained stable clinically for at least 2 months and systemic hormone treatment (Prednisone at a dose of \\> 10 mg/day or other equivalent hormone formulations) has been discontinued for more than 4 weeks;",
    checkedOn: "2026-12-12",
  },
};
const euramos1Age: Bound = {
  criterion: "age",
  quote: {
    label: "ClinicalTrials.gov NCT00134030, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT00134030",
    text: "40 Years",
    checkedOn: "2026-12-12",
  },
};
const euramos1Renal: Bound = {
  criterion: "renal",
  quote: {
    label: "ClinicalTrials.gov NCT00134030, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00134030",
    text: "Creatinine clearance ≥ 70 mL/min",
    checkedOn: "2026-12-12",
  },
};
const euramos1Cardiac: Bound = {
  criterion: "cardiac",
  quote: {
    label: "ClinicalTrials.gov NCT00134030, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00134030",
    text: "Ejection fraction ≥ 50% by radionuclide angiogram",
    checkedOn: "2026-12-12",
  },
};
const regoboneCardiac: Bound = {
  criterion: "cardiac",
  quote: {
    label: "ClinicalTrials.gov NCT02389244, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02389244",
    text: "Left ventricular ejection fraction (LVEF) \\<50%",
    checkedOn: "2026-12-12",
  },
};
const caboneCns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT02243605, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02243605",
    text: "Known brain metastases or cranial epidural disease unless adequately treated with radiotherapy and/or surgery (including radiosurgery) and stable for at least 2 weeks before the first dose of study treatment; eligible subjects must be neurologically asymptomatic and without corticosteroid treatment at the time of the start of study treatment",
    checkedOn: "2026-12-12",
  },
};
const aews0031Age: Bound = {
  criterion: "age",
  quote: {
    label: "ClinicalTrials.gov NCT00006734, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00006734",
    text: "50 and under at diagnosis",
    checkedOn: "2026-12-12",
  },
};
const aews0031Cns: Bound = {
  criterion: "cns",
  quote: {
    label: "ClinicalTrials.gov NCT00006734, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00006734",
    text: "No CNS involvement",
    checkedOn: "2026-12-12",
  },
};
const euroEwing2012Age: Bound = {
  criterion: "age",
  quote: {
    label: "Euro Ewing 2012, Table 1, randomisation 1",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6969439/",
    text: "Age of more than 2 years and less than 50 years",
    checkedOn: "2026-12-12",
  },
};
const int0091Age: Bound = {
  criterion: "age",
  quote: {
    label: "ClinicalTrials.gov NCT00002516, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00002516",
    text: "PATIENT CHARACTERISTICS: Age: Not over 35",
    checkedOn: "2026-12-12",
  },
};
const aews1031Age: Bound = {
  criterion: "age",
  quote: {
    label: "ClinicalTrials.gov NCT01231906, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT01231906",
    text: "50 Years",
    checkedOn: "2026-12-12",
  },
};


export const translationWave6cEnvelope = defineTranslationWave({
  wave: "translation-wave-6c-envelope-2026-12",
  slices: {
    "metastatic-tnbc": [
      ...translate([keynote355Cns],
        "the progression-free survival benefit of adding pembrolizumab to chemotherapy in the high combined positive score group", {
          premiseClaimId: "mtnbc-keynote-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], pdl1Cps: ["10-or-more"], checkpointEligibility: ["eligible"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["pembrolizumab"],
        }),
      ...translate([keynote355Ecog, keynote355Cns],
        "the overall survival finding for pembrolizumab among participants enrolled in Asia", {
          premiseClaimId: "mtnbc-keynote-355-asia-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["pembrolizumab"],
        }),
      ...translate([keynote355Ecog, keynote355Cns],
        "the overall survival benefit of adding pembrolizumab to chemotherapy in the high combined positive score group", {
          premiseClaimId: "mtnbc-keynote-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], pdl1Cps: ["10-or-more"], checkpointEligibility: ["eligible"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["pembrolizumab"],
        }),
      ...translate([ascent04Ecog],
        "the progression-free survival advantage of sacituzumab govitecan over chemotherapy alongside pembrolizumab", {
          premiseClaimId: "mtnbc-ascent-04-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], pdl1Cps: ["10-or-more"], checkpointEligibility: ["eligible"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["sacituzumab-govitecan", "pembrolizumab"],
          comparator: ["pembrolizumab"],
        }),
      ...translate([ascent03Ecog],
        "the progression-free survival advantage of sacituzumab govitecan over chemotherapy when immunotherapy was unsuitable", {
          premiseClaimId: "mtnbc-ascent-03-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], checkpointEligibility: ["ineligible"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["sacituzumab-govitecan"],
        }),
      ...translate([tropionBreast02Ecog],
        "the progression-free survival advantage of datopotamab deruxtecan over chemotherapy", {
          premiseClaimId: "mtnbc-tropion-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], checkpointEligibility: ["ineligible"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["datopotamab-deruxtecan"],
        }),
      ...translate([tropionBreast02Ecog],
        "the overall survival advantage of datopotamab deruxtecan over chemotherapy", {
          premiseClaimId: "mtnbc-tropion-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line"], checkpointEligibility: ["ineligible"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["datopotamab-deruxtecan"],
        }),
      ...translate([olympiadEcog, olympiadCns],
        "the progression-free survival benefit of olaparib over chemotherapy in the wider germline BRCA population", {
          premiseClaimId: "mtnbc-olympiad-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line", "metastatic-later-line"], germlineBrca: ["pathogenic-variant"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["olaparib"],
        }),
      ...translate([embracaCns],
        "the progression-free survival benefit of talazoparib over chemotherapy in the wider germline BRCA population", {
          premiseClaimId: "mtnbc-embraca-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-first-line", "metastatic-later-line"], germlineBrca: ["pathogenic-variant"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["talazoparib"],
        }),
      ...translate([ascentEcog, ascentCns, ascentRenal],
        "the progression-free survival benefit of sacituzumab govitecan over chemotherapy in the group without brain metastases", {
          premiseClaimId: "mtnbc-ascent-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["sacituzumab-govitecan"],
        }),
      ...translate([ascentEcog, ascentCns],
        "the overall survival benefit of sacituzumab govitecan over chemotherapy in the group without brain metastases", {
          premiseClaimId: "mtnbc-ascent-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["sacituzumab-govitecan"],
        }),
      ...translate([ascentEcog, ascentCns, ascentRenal],
        "the overall survival benefit of sacituzumab govitecan over chemotherapy in the final analysis including participants with brain metastases", {
          premiseClaimId: "mtnbc-ascent-final-os",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["sacituzumab-govitecan"],
        }),
      ...translate([destinyBreast04Cns],
        "the exploratory progression-free survival finding favouring trastuzumab deruxtecan over chemotherapy in the hormone receptor-negative subgroup", {
          premiseClaimId: "mtnbc-db04-pfs",
          premiseSituation: {cancer: "breast-cancer", receptorStatus: ["triple-negative"], clinicalStage: ["IV"], phase: ["metastatic-later-line"], her2Expression: ["low"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["trastuzumab-deruxtecan"],
        }),
    ],
    "hnscc-treatment": [
      ...translate([keynote048Ecog],
        "the survival advantage of pembrolizumab alone over cetuximab with chemotherapy at a combined positive score of twenty or more", {
          premiseClaimId: "hn-k048-mono-cps20",
          premiseSituation: {cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line"], hnsccCps: ["20-or-more"], hnsccPlatinumStatus: ["not-refractory"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab"],
          comparator: ["cetuximab", "cisplatin", "carboplatin", "fluorouracil"],
        }),
      ...translate([keynote048Ecog],
        "the survival advantage of pembrolizumab alone over cetuximab with chemotherapy at a combined positive score of one or more", {
          premiseClaimId: "hn-k048-mono-cps1",
          premiseSituation: {cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line"], hnsccCps: ["1-to-9", "10-to-19", "20-or-more"], hnsccPlatinumStatus: ["not-refractory"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab"],
          comparator: ["cetuximab", "cisplatin", "carboplatin", "fluorouracil"],
        }),
      ...translate([keynote048Ecog],
        "the survival advantage of pembrolizumab with chemotherapy over cetuximab with chemotherapy at a combined positive score of twenty or more", {
          premiseClaimId: "hn-k048-combo-cps20",
          premiseSituation: {cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line"], hnsccCps: ["20-or-more"], hnsccPlatinumStatus: ["not-refractory"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "carboplatin", "fluorouracil"],
          comparator: ["cetuximab", "cisplatin", "carboplatin", "fluorouracil"],
        }),
      ...translate([keynote048Ecog],
        "the survival advantage of pembrolizumab with chemotherapy over cetuximab with chemotherapy at a combined positive score of one or more", {
          premiseClaimId: "hn-k048-combo-cps1",
          premiseSituation: {cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line"], hnsccCps: ["1-to-9", "10-to-19", "20-or-more"], hnsccPlatinumStatus: ["not-refractory"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "carboplatin", "fluorouracil"],
          comparator: ["cetuximab", "cisplatin", "carboplatin", "fluorouracil"],
        }),
      ...translate([keynote048Ecog],
        "the post hoc survival finding for pembrolizumab with chemotherapy at combined positive scores from one to nineteen", {
          premiseClaimId: "hn-k048-combo-cps119",
          premiseSituation: {cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line"], hnsccCps: ["1-to-9", "10-to-19"], hnsccPlatinumStatus: ["not-refractory"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "carboplatin", "fluorouracil"],
          comparator: ["cetuximab", "cisplatin", "carboplatin", "fluorouracil"],
        }),
      ...translate([checkmate141Ecog],
        "the survival benefit of nivolumab over standard treatment after platinum", {
          premiseClaimId: "hn-cm141-os",
          premiseSituation: {cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line", "metastatic-later-line"], hnsccPlatinumStatus: ["refractory"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["nivolumab"],
          comparator: ["methotrexate", "docetaxel", "cetuximab"],
        }),
      ...translate([checkmate141Ecog],
        "the survival benefit of nivolumab over standard treatment in the subgroup with positive tumour PD-L1 expression", {
          premiseClaimId: "hn-cm141-pdl1-pos",
          premiseSituation: {cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line", "metastatic-later-line"], pdl1TumourCells: ["1-to-49", "50-or-more"], hnsccPlatinumStatus: ["refractory"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["nivolumab"],
          comparator: ["methotrexate", "docetaxel", "cetuximab"],
        }),
      ...translate([keynote040Ecog],
        "the survival benefit of pembrolizumab over standard single-agent treatment", {
          premiseClaimId: "hn-k040-os",
          premiseSituation: {cancer: "recurrent-metastatic-hnscc", phase: ["metastatic-first-line", "metastatic-later-line"], hnsccPlatinumStatus: ["refractory"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab"],
          comparator: ["methotrexate", "docetaxel", "cetuximab"],
        }),
      ...translate([rtog1016Ecog, rtog1016Renal],
        "the overall survival comparison that failed to show cetuximab was non-inferior to cisplatin during radiotherapy", {
          premiseClaimId: "hn-rtog-os",
          premiseSituation: {cancer: "hpv-positive-oropharyngeal-cancer", hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["cetuximab", {kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "70 Gy in 35 fractions"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "70 Gy in 35 fractions"}],
        }),
      ...translate([rtog1016Ecog, rtog1016Renal],
        "the lower progression-free survival with cetuximab than with cisplatin during radiotherapy", {
          premiseClaimId: "hn-rtog-pfs",
          premiseSituation: {cancer: "hpv-positive-oropharyngeal-cancer", hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"]},
          outcome: {endpoint: "progression-free-survival", timeOrigin: "randomization"},
          intervention: ["cetuximab", {kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "70 Gy in 35 fractions"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "70 Gy in 35 fractions"}],
        }),
      ...translate([rtog1016Ecog, rtog1016Renal],
        "the higher risk of locoregional failure with cetuximab than with cisplatin during radiotherapy", {
          premiseClaimId: "hn-rtog-lrf",
          premiseSituation: {cancer: "hpv-positive-oropharyngeal-cancer", hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"]},
          outcome: {endpoint: "locoregional-recurrence", timeOrigin: "randomization"},
          intervention: ["cetuximab", {kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "70 Gy in 35 fractions"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "70 Gy in 35 fractions"}],
        }),
      ...translate([deEscalateRenal],
        "the survival advantage of cisplatin over cetuximab during radiotherapy in low-risk disease", {
          premiseClaimId: "hn-escalate-os",
          premiseSituation: {cancer: "hpv-positive-oropharyngeal-cancer", hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"], hnsccSmokingRisk: ["under-10-pack-years"]},
          outcome: {endpoint: "overall-survival", timeOrigin: "randomization"},
          intervention: ["cetuximab", {kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "70 Gy in 35 fractions"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "70 Gy in 35 fractions"}],
        }),
      ...translate([keynote689Cns],
        "the event-free survival benefit of perioperative pembrolizumab at a combined positive score of ten or more", {
          premiseClaimId: "hn-k689-cps10",
          premiseSituation: {cancer: "head-and-neck", phase: ["neoadjuvant"], hnsccCps: ["10-to-19", "20-or-more"], hnsccPathway: ["surgery-based"]},
          outcome: {endpoint: "event-free-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", {kind: "strategy", id: "surgery-with-adjuvant-radiotherapy"}],
          comparator: [{kind: "strategy", id: "surgery-with-adjuvant-radiotherapy"}],
        }),
      ...translate([keynote689Ecog, keynote689Cns],
        "the event-free survival benefit of perioperative pembrolizumab at a combined positive score of one or more", {
          premiseClaimId: "hn-k689-cps1",
          premiseSituation: {cancer: "head-and-neck", phase: ["neoadjuvant"], hnsccCps: ["1-to-9", "10-to-19", "20-or-more"], hnsccPathway: ["surgery-based"]},
          outcome: {endpoint: "event-free-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", {kind: "strategy", id: "surgery-with-adjuvant-radiotherapy"}],
          comparator: [{kind: "strategy", id: "surgery-with-adjuvant-radiotherapy"}],
        }),
      ...translate([keynote689Ecog, keynote689Cns],
        "the overall trial finding of improved event-free survival with perioperative pembrolizumab", {
          premiseClaimId: "hn-k689-total",
          premiseSituation: {cancer: "head-and-neck", phase: ["neoadjuvant"], hnsccPathway: ["surgery-based"]},
          outcome: {endpoint: "event-free-survival", timeOrigin: "randomization"},
          intervention: ["pembrolizumab", {kind: "strategy", id: "surgery-with-adjuvant-radiotherapy"}],
          comparator: [{kind: "strategy", id: "surgery-with-adjuvant-radiotherapy"}],
        }),
    ],
    "soft-tissue-sarcoma": [
      ...translate([announceCns, announceCardiac],
        "the lack of demonstrated overall survival benefit from adding olaratumab to doxorubicin", {
          premiseClaimId: "sts-announce-os",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["leiomyosarcoma", "synovial-sarcoma", "undifferentiated-pleomorphic-sarcoma", "malignant-peripheral-nerve-sheath-tumour", "liposarcoma", "high-grade-myxoid-liposarcoma"], stsSetting: ["advanced-first-line"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["doxorubicin", "olaratumab"],
          comparator: ["doxorubicin"],
        }),
      ...translate([eortc62012Cns],
        "the response advantage of adding ifosfamide to doxorubicin", {
          premiseClaimId: "sts-eortc-response",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["leiomyosarcoma", "synovial-sarcoma", "undifferentiated-pleomorphic-sarcoma", "malignant-peripheral-nerve-sheath-tumour", "liposarcoma", "high-grade-myxoid-liposarcoma"], stsSetting: ["advanced-first-line"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["doxorubicin", "ifosfamide"],
          comparator: ["doxorubicin"],
        }),
      ...translate([eortc62012Cns],
        "the progression-free survival benefit of adding ifosfamide to doxorubicin", {
          premiseClaimId: "sts-eortc-pfs",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["leiomyosarcoma", "synovial-sarcoma", "undifferentiated-pleomorphic-sarcoma", "malignant-peripheral-nerve-sheath-tumour", "liposarcoma", "high-grade-myxoid-liposarcoma"], stsSetting: ["advanced-first-line"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["doxorubicin", "ifosfamide"],
          comparator: ["doxorubicin"],
        }),
      ...translate([lms04Cns],
        "the overall survival finding for doxorubicin with trabectedin followed by trabectedin maintenance", {
          premiseClaimId: "sts-lms-os",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["leiomyosarcoma"], stsSetting: ["advanced-first-line"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["doxorubicin", {kind: "drug", id: "trabectedin", qualifier: "combination-then-maintenance"}],
          comparator: ["doxorubicin"],
        }),
      ...translate([lms04Cns],
        "the progression-free survival finding for doxorubicin with trabectedin followed by trabectedin maintenance", {
          premiseClaimId: "sts-lms-pfs",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["leiomyosarcoma"], stsSetting: ["advanced-first-line"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["doxorubicin", {kind: "drug", id: "trabectedin", qualifier: "combination-then-maintenance"}],
          comparator: ["doxorubicin"],
        }),
      ...translate([paletteCns],
        "the progression-free survival benefit of pazopanib over placebo", {
          premiseClaimId: "sts-palette-pfs",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["leiomyosarcoma", "synovial-sarcoma", "undifferentiated-pleomorphic-sarcoma", "malignant-peripheral-nerve-sheath-tumour"], stsSetting: ["advanced-after-chemotherapy", "advanced-after-anthracycline-and-another"], stsAngiogenesisInhibitor: ["naive"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["pazopanib"],
        }),
      ...translate([sar3007Cns],
        "the progression-free survival benefit of trabectedin over dacarbazine", {
          premiseClaimId: "sts-trab-pfs",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["leiomyosarcoma", "liposarcoma", "high-grade-myxoid-liposarcoma"], stsSetting: ["advanced-after-anthracycline-and-another"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["trabectedin"],
          comparator: ["dacarbazine"],
        }),
      ...translate([eribulin309Cns, eribulin309Renal],
        "the overall survival benefit of eribulin over dacarbazine in liposarcoma or leiomyosarcoma", {
          premiseClaimId: "sts-eri-os",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["leiomyosarcoma", "liposarcoma", "high-grade-myxoid-liposarcoma"], stsSetting: ["advanced-after-anthracycline-and-another"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["eribulin"],
          comparator: ["dacarbazine"],
        }),
      ...translate([eribulin309Cns, eribulin309Renal],
        "the overall survival benefit of eribulin over dacarbazine in the liposarcoma subgroup", {
          premiseClaimId: "sts-eri-lipo-os",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["liposarcoma", "high-grade-myxoid-liposarcoma"], stsSetting: ["advanced-after-anthracycline-and-another"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["eribulin"],
          comparator: ["dacarbazine"],
        }),
      ...translate([eribulin309Cns, eribulin309Renal],
        "the progression-free survival benefit of eribulin over dacarbazine in the liposarcoma subgroup", {
          premiseClaimId: "sts-eri-lipo-pfs",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["liposarcoma", "high-grade-myxoid-liposarcoma"], stsSetting: ["advanced-after-anthracycline-and-another"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["eribulin"],
          comparator: ["dacarbazine"],
        }),
      ...translate([nct04044768Ecog],
        "the response observed with afami-cel in synovial sarcoma", {
          premiseClaimId: "sts-spear-response",
          premiseSituation: {cancer: "sarcoma", stsHistology: ["synovial-sarcoma"], stsSetting: ["advanced-after-chemotherapy", "advanced-after-anthracycline-and-another"], stsHla: ["eligible-a02"], stsMageA4: ["positive"], stsPriorBackbone: ["anthracycline-or-ifosfamide"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["afamitresgene-autoleucel"],
        }, true),
    ],
    "nasopharyngeal-carcinoma": [
      ...translate([gem2012NpcAge, gem2012NpcRenal],
        "the recurrence-free survival benefit of gemcitabine and cisplatin before chemoradiotherapy", {
          premiseClaimId: "npc-gem2012-rfs-hr",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["locoregionally-advanced-untreated"], npcRiskGroup: ["n2-3-or-t4n1", "t3n1"]},
          outcome: {endpoint: "recurrence-free-survival"},
          intervention: ["gemcitabine", "cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy"}],
        }),
      ...translate([gem2012NpcAge, gem2012NpcRenal],
        "the overall survival benefit of induction chemotherapy before chemoradiotherapy", {
          premiseClaimId: "npc-gem2012-os-hr",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["locoregionally-advanced-untreated"], npcRiskGroup: ["n2-3-or-t4n1", "t3n1"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["gemcitabine", "cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy"}],
          comparator: ["cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy"}],
        }),
      ...translate([continuumEcog, continuumRenal],
        "the event-free survival benefit of adding sintilimab to induction chemotherapy and chemoradiotherapy", {
          premiseClaimId: "npc-cont-efs-hr",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["locoregionally-advanced-untreated"], npcRiskGroup: ["n2-3-or-t4n1"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["sintilimab", "gemcitabine", "cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy"}],
          comparator: ["gemcitabine", "cisplatin", {kind: "radiotherapy", id: "definitive-radiotherapy"}],
        }),
      ...translate([dipperEcog, dipperAge, dipperRenal],
        "the event-free survival benefit of camrelizumab over observation after chemoradiotherapy", {
          premiseClaimId: "npc-dipper-efs-hr",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["after-induction-chemoradiotherapy"], npcRiskGroup: ["n2-3-or-t4n1"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["camrelizumab"],
          comparator: [{kind: "observation", id: "observation"}],
        }),
      ...translate([gem20110714Ecog, gem20110714Cns],
        "the progression-free survival advantage of gemcitabine over fluorouracil alongside cisplatin", {
          premiseClaimId: "npc-gem2011-pfs-hr",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["none"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["gemcitabine", "cisplatin"],
          comparator: ["fluorouracil", "cisplatin"],
        }),
      ...translate([gem20110714Ecog, gem20110714Cns],
        "the overall survival advantage of gemcitabine over fluorouracil alongside cisplatin", {
          premiseClaimId: "npc-gem2011-os-hr",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["none"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["gemcitabine", "cisplatin"],
          comparator: ["fluorouracil", "cisplatin"],
        }),
      ...translate([captain1stEcog],
        "the progression-free survival benefit of adding camrelizumab to gemcitabine and cisplatin", {
          premiseClaimId: "npc-cap-pfs-hr",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["none"], npcPriorPd1: ["none"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["camrelizumab", "gemcitabine", "cisplatin"],
          comparator: ["gemcitabine", "cisplatin"],
        }),
      ...translate([rationale309Ecog, rationale309Cns],
        "the progression-free survival benefit of adding tislelizumab to gemcitabine and cisplatin", {
          premiseClaimId: "npc-r309-pfs-hr",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["none"], npcPriorPd1: ["none"]},
          outcome: {endpoint: "progression-free-survival"},
          intervention: ["tislelizumab", "gemcitabine", "cisplatin"],
          comparator: ["gemcitabine", "cisplatin"],
        }),
      ...translate([polaris02Ecog, polaris02Cns],
        "the response observed with toripalimab after chemotherapy", {
          premiseClaimId: "npc-polaris-orr",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["platinum"], npcPriorPd1: ["none"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["toripalimab"],
        }, true),
      ...translate([polaris02Ecog, polaris02Cns],
        "the overall survival observed with toripalimab after chemotherapy", {
          premiseClaimId: "npc-polaris-os",
          premiseSituation: {cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["platinum"], npcPriorPd1: ["none"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["toripalimab"],
        }, true),
    ],
    "bone-sarcoma": [
      ...translate([euramos1Age, euramos1Renal],
        "the lack of demonstrated event-free survival benefit from adding ifosfamide and etoposide to MAP after a poor response", {
          premiseClaimId: "bone-sarcoma-mapie-efs",
          premiseSituation: {cancer: "osteosarcoma", boneSarcomaSetting: ["localised-after-map-and-surgery"], osteosarcomaResponse: ["at-least-10-percent-viable"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["methotrexate", "doxorubicin", "cisplatin", "ifosfamide", "etoposide"],
          comparator: ["methotrexate", "doxorubicin", "cisplatin"],
        }),
      ...translate([euramos1Age, euramos1Renal, euramos1Cardiac],
        "the early overall survival comparison of MAPIE with MAP after a poor response", {
          premiseClaimId: "ossafe-euramos-mapie-os-hr",
          premiseSituation: {cancer: "osteosarcoma", osteosarcomaResponse: ["at-least-10-percent-viable"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["methotrexate", "doxorubicin", "cisplatin", "ifosfamide", "etoposide"],
          comparator: ["methotrexate", "doxorubicin", "cisplatin"],
        }),
      ...translate([euramos1Age, euramos1Renal, euramos1Cardiac],
        "the lack of clear event-free survival benefit from maintenance interferon after a good response to MAP", {
          premiseClaimId: "bone-sarcoma-ifn-efs",
          premiseSituation: {cancer: "osteosarcoma", boneSarcomaSetting: ["localised-after-map-and-surgery"], osteosarcomaResponse: ["under-10-percent-viable"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["methotrexate", "doxorubicin", "cisplatin", "peginterferon-alfa-2b"],
          comparator: ["methotrexate", "doxorubicin", "cisplatin"],
        }),
      ...translate([euramos1Age, euramos1Renal, euramos1Cardiac],
        "the overall survival comparison of maintenance interferon with MAP alone", {
          premiseClaimId: "bone-sarcoma-ifn-os-hr",
          premiseSituation: {cancer: "osteosarcoma", osteosarcomaResponse: ["under-10-percent-viable"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["methotrexate", "doxorubicin", "cisplatin", "peginterferon-alfa-2b"],
          comparator: ["methotrexate", "doxorubicin", "cisplatin"],
        }),
      ...translate([regoboneCardiac],
        "the disease control finding for regorafenib versus placebo", {
          premiseClaimId: "bone-sarcoma-rego-control",
          premiseSituation: {cancer: "osteosarcoma", performanceStatus: ["0-1"], boneSarcomaSetting: ["progressive-metastatic-after-chemotherapy"], boneSarcomaAge: ["adult"]},
          outcome: {endpoint: "clinical-progression"},
          intervention: ["regorafenib"],
        }),
      ...translate([caboneCns],
        "the partial response finding with cabozantinib in osteosarcoma", {
          premiseClaimId: "bone-sarcoma-cabo-osteo-orr",
          premiseSituation: {cancer: "osteosarcoma", performanceStatus: ["0-1"], boneSarcomaSetting: ["progressive-metastatic-after-chemotherapy"], boneSarcomaAge: ["12-to-17", "adult"]},
          outcome: {endpoint: "objective-response"},
          intervention: ["cabozantinib"],
        }, true),
      ...translate([aews0031Age, aews0031Cns],
        "the event-free survival finding for interval-compressed chemotherapy in localised Ewing sarcoma", {
          premiseClaimId: "bone-sarcoma-interval-efs",
          premiseSituation: {cancer: "ewing-sarcoma", boneSarcomaSetting: ["localised-at-diagnosis"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["vincristine", "doxorubicin", "cyclophosphamide", "ifosfamide", "etoposide"],
          comparator: ["vincristine", "doxorubicin", "cyclophosphamide", "ifosfamide", "etoposide", {kind: "strategy", id: "three-week-interval"}],
        }),
      ...translate([euroEwing2012Age],
        "the event-free survival comparison of VDC/IE with VIDE", {
          premiseClaimId: "bone-sarcoma-euro-efs",
          premiseSituation: {cancer: "ewing-sarcoma", boneSarcomaSetting: ["localised-at-diagnosis", "metastatic-at-diagnosis"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["vincristine", "doxorubicin", "cyclophosphamide", "ifosfamide", "etoposide"],
          comparator: ["vincristine", "ifosfamide", "doxorubicin", "etoposide"],
        }),
      ...translate([int0091Age],
        "the event-free survival finding for alternating ifosfamide and etoposide in nonmetastatic Ewing sarcoma", {
          premiseClaimId: "bone-sarcoma-int-efs",
          premiseSituation: {cancer: "ewing-sarcoma", boneSarcomaSetting: ["localised-at-diagnosis"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["vincristine", "doxorubicin", "cyclophosphamide", "dactinomycin", "ifosfamide", "etoposide"],
          comparator: ["vincristine", "doxorubicin", "cyclophosphamide", "dactinomycin"],
        }),
      ...translate([int0091Age],
        "the overall survival finding for alternating ifosfamide and etoposide in nonmetastatic Ewing sarcoma", {
          premiseClaimId: "bone-sarcoma-int-os",
          premiseSituation: {cancer: "ewing-sarcoma", boneSarcomaSetting: ["localised-at-diagnosis"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["vincristine", "doxorubicin", "cyclophosphamide", "dactinomycin", "ifosfamide", "etoposide"],
          comparator: ["vincristine", "doxorubicin", "cyclophosphamide", "dactinomycin"],
        }),
      ...translate([aews1031Age],
        "the lack of clear event-free survival improvement with additional vincristine, topotecan and cyclophosphamide cycles", {
          premiseClaimId: "bone-sarcoma-vtc-efs",
          premiseSituation: {cancer: "ewing-sarcoma", boneSarcomaSetting: ["localised-at-diagnosis"]},
          outcome: {endpoint: "event-free-survival"},
          intervention: ["vincristine", "doxorubicin", "cyclophosphamide", "ifosfamide", "etoposide", "topotecan"],
          comparator: ["vincristine", "doxorubicin", "cyclophosphamide", "ifosfamide", "etoposide"],
        }),
      ...translate([aews1031Age],
        "the overall survival comparison of topotecan-containing and standard chemotherapy", {
          premiseClaimId: "bone-sarcoma-vtc-os",
          premiseSituation: {cancer: "ewing-sarcoma", boneSarcomaSetting: ["localised-at-diagnosis"]},
          outcome: {endpoint: "overall-survival"},
          intervention: ["vincristine", "doxorubicin", "cyclophosphamide", "ifosfamide", "etoposide", "topotecan"],
          comparator: ["vincristine", "doxorubicin", "cyclophosphamide", "ifosfamide", "etoposide"],
        }),
    ],
  },
});
