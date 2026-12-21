import { defineTranslationWave, envelopeTranslation, type EnvelopeTranslationSpec } from "@/lib/reasoning/translation-wave";

type Premise = Pick<EnvelopeTranslationSpec, "premiseClaimId" | "premiseSituation" | "outcome" | "intervention" | "comparator" | "regimen">;
type Bound = {
  criterion: "ecog" | "age" | "cns" | "renal" | "cardiac";
  population: string;
  quote: { label: string; url: string; text: string; checkedOn: string };
  alternative?: string;
  untreatedOnly?: boolean;
};

function translate(bounds: Bound[], finding: string, premise: Premise, descriptive = false) {
  return bounds.map(({ criterion, population, quote, alternative, untreatedOnly }) => {
    const claim = envelopeTranslation({
      ...premise,
      id: `${premise.premiseClaimId}-to-${criterion}`,
      criterion,
      ...(untreatedOnly ? { targetValues: ["active-untreated"] } : {}),
      carries: "direction-only",
      failsTo: "source-does-not-apply",
      statement: `It is uncertain whether ${finding} applies to ${population}.`,
      assumptionStatement: descriptive
        ? `For ${population}, the observed outcome would still inform expectations without predicting a rate or a comparative benefit.`
        : `For ${population}, the comparison would show a similar pattern without necessarily matching the size of the observed difference.`,
      protocolExclusionStatement: `The eligibility rule limits the evidence for ${population}. ${quote.label} states ${alternative ? `“${alternative}” ` : ""}“${quote.text}”`,
      protocolBasis: { quote },
    });
    // TRIANGLE's frontline group embeds its age ceiling. Keep transplant fitness
    // in the population wording while crossing the age-specific category.
    if (criterion !== "age") return claim;
    const group = claim.situation.cancer === "mantle-cell-lymphoma" ? "mclFrontlineGroup"
      : claim.situation.cancer === "hodgkin-lymphoma" ? "chlAge" : undefined;
    if (!group) return claim;
    if (group === "mclFrontlineGroup") {
      claim.situation = { ...claim.situation, mclFrontlineGroup: ["other"] };
    }
    return {
      ...claim,
      assumptions: claim.assumptions.map(a => ({ ...a, bridges: [...a.bridges, group] })),
    };
  });
}

const boundRectalDmmrEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04165772, inclusion criteria",
    url: "https://clinicaltrials.gov/study/NCT04165772",
    text: "ECOG performance status of 0 or 1.",
    checkedOn: "2026-12-17",
  },
};

const boundGbmCetegOsAge: Bound = {
  criterion: "age",
  population: "adults older than seventy",
  quote: {
    label: "ClinicalTrials.gov NCT01149109, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT01149109",
    text: "70 Years",
    checkedOn: "2026-12-17",
  },
};

const boundKeynote590Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03189719, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03189719",
    text: "Eastern Cooperative Group (ECOG) performance status of 0 to 1",
    checkedOn: "2026-12-12",
  },
};

const boundAgileCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT03173248, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03173248",
    text: "Have clinical symptoms suggestive of active central nervous system (CNS) leukemia or known CNS leukemia.",
    checkedOn: "2026-12-12",
  },
};

const boundVialeCCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT03069352, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03069352",
    text: "Participant has known central nervous system (CNS) involvement with AML.",
    checkedOn: "2026-12-12",
  },
};

const boundRatifyAge: Bound = {
  criterion: "age",
  population: "adults aged seventy or older",
  quote: {
    label: "ClinicalTrials.gov NCT00651261, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00651261",
    text: "Age ≥ 18 and < 60 years",
    checkedOn: "2026-12-12",
  },
};

const boundQuantumFirstCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT02668653, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02668653",
    text: "History of known CNS leukemia, including cerebrospinal fluid positive for AML blasts; lumbar puncture is recommended for participants with symptoms of CNS leukemia to rule out extramedullary CNS involvement;",
    checkedOn: "2026-12-12",
  },
};

const boundQuantumFirstRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment outside the trial’s clearance limit",
  quote: {
    label: "ClinicalTrials.gov NCT02668653, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02668653",
    text: "Creatinine clearance >50 mL/min, as calculated with the modified Cockcroft Gault equation",
    checkedOn: "2026-12-12",
  },
};

const boundCpx351301Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the trial threshold",
  quote: {
    label: "ClinicalTrials.gov NCT01696084, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01696084",
    text: "Cardiac ejection fraction ≥ 50% by echocardiography or MUGA",
    checkedOn: "2026-12-12",
  },
};

const boundQuazarAml001Cns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by leukaemia",
  quote: {
    label: "ClinicalTrials.gov NCT01757535, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01757535",
    text: "Proven central nervous system (CNS) leukemia",
    checkedOn: "2026-12-12",
  },
};

const boundRtog0617Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT00533949, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00533949",
    text: "Zubrod Performance Status 0-1;",
    checkedOn: "2026-12-12",
  },
};

const boundRtog0617Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who met neither the serum creatinine nor the clearance requirement",
  quote: {
    label: "ClinicalTrials.gov NCT00533949, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00533949",
    text: "Serum creatinine within normal institutional limits or creatinine clearance ≥60 ml/min;",
    checkedOn: "2026-12-12",
  },
};

const boundMirasolEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04209855, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04209855",
    text: "Participant must have an Eastern Cooperative Oncology Group Performance Status (ECOG PS) of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundMirasolCns: Bound = {
  criterion: "cns",
  population: "people with untreated brain metastases",
  untreatedOnly: true,
  quote: {
    label: "ClinicalTrials.gov NCT04209855, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04209855",
    text: "Participants with untreated or symptomatic central nervous system (CNS) metastases",
    checkedOn: "2026-12-12",
  },
};

const boundRosellaEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT05257408, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05257408",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1.",
    checkedOn: "2026-12-12",
  },
};

const boundRosellaCns: Bound = {
  criterion: "cns",
  population: "people with untreated brain metastases",
  untreatedOnly: true,
  quote: {
    label: "ClinicalTrials.gov NCT05257408, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT05257408",
    text: "Has any untreated or symptomatic central nervous system (CNS) metastases.",
    checkedOn: "2026-12-12",
  },
};

const boundDesktopIiiEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01166737, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01166737",
    text: "Performance status ECOG 0",
    checkedOn: "2026-12-12",
  },
};

const boundOreoEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03106987, inclusion criteria",
    url: "https://clinicaltrials.gov/study/NCT03106987",
    text: "Eastern Cooperative Oncology Group performance status 0-1",
    checkedOn: "2026-12-17",
  },
};

const boundGalliumCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT01332968, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01332968",
    text: "Central nervous system lymphoma, leptomeningeal lymphoma, or histological evidence of transformation to a high-grade or diffuse large B-cell lymphoma",
    checkedOn: "2026-12-12",
  },
};

const boundRelevanceCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT01476787, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01476787",
    text: "Presence or history of central nervous system involvement by lymphoma",
    checkedOn: "2026-12-12",
  },
};

const boundAugmentCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT01938001, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01938001",
    text: "Presence or history of central nervous system involvement by lymphoma.",
    checkedOn: "2026-12-12",
  },
};

const boundZuma5Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03105336, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03105336",
    text: "Individual has Eastern Cooperative Oncology Group (ECOG) performance status of 0-1 and adequate renal, hepatic, pulmonary, and cardiac function",
    checkedOn: "2026-12-12",
  },
};

const boundNct02500407Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02500407, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02500407",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundTriangleAge: Bound = {
  criterion: "age",
  population: "adults aged seventy or older who are fit for transplant",
  quote: {
    label: "ClinicalTrials.gov NCT02858258, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT02858258",
    text: "65 Years",
    checkedOn: "2026-12-12",
  },
};

const boundTriangleCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT02858258, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02858258",
    text: "Known CNS involvement of MCL",
    checkedOn: "2026-12-12",
  },
};

const boundShineCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT01776840, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01776840",
    text: "Known central nervous system lymphoma",
    checkedOn: "2026-12-12",
  },
};

const boundSympaticoCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT03112174, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03112174",
    text: "History or current evidence of central nervous system lymphoma.",
    checkedOn: "2026-12-12",
  },
};

const boundZuma2Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment outside the trial’s clearance limit",
  quote: {
    label: "ClinicalTrials.gov NCT02601313, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02601313",
    text: "Creatinine clearance (as estimated by Cockcroft Gault) \\> or = to 60 mL/min",
    checkedOn: "2026-12-12",
  },
};

const boundEortcH10Age: Bound = {
  criterion: "age",
  population: "adults older than seventy",
  quote: {
    label: "ClinicalTrials.gov NCT00433433, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT00433433",
    text: "70 Years",
    checkedOn: "2026-12-12",
  },
};

const boundSwogS1826Cns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT03907488, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03907488",
    text: "Patients must not have any known central nervous system lymphoma.",
    checkedOn: "2026-12-12",
  },
};

const boundHd21Age: Bound = {
  criterion: "age",
  population: "adults aged seventy or older",
  quote: {
    label: "ClinicalTrials.gov NCT02661503, maximum age field",
    url: "https://clinicaltrials.gov/study/NCT02661503",
    text: "60 Years",
    checkedOn: "2026-12-12",
  },
};

const boundEchelon1Cns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT01712490, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01712490",
    text: "Cerebral/meningeal disease, including signs and symptoms of progressive multifocalleukoencephalopathy (PML).",
    checkedOn: "2026-12-12",
  },
};

const boundRathlCns: Bound = {
  criterion: "cns",
  population: "people with active central nervous system involvement by lymphoma",
  quote: {
    label: "ClinicalTrials.gov NCT00678327, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00678327",
    text: "No CNS or meningeal involvement by lymphoma",
    checkedOn: "2026-12-12",
  },
};

const boundAetheraEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01100502, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01100502",
    text: "ECOG of 0 or 1",
    checkedOn: "2026-12-12",
  },
};

const boundKeynote204Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02684292, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02684292",
    text: "Has a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale.",
    checkedOn: "2026-12-12",
  },
};

const boundKeynote204Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02684292, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02684292",
    text: "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis. Participants with previously treated brain metastases may participate provided they are radiologically stable (i.e., without evidence of progression by repeat imaging), clinically stable and without requirement of steroid treatment for ≥14 days prior to the first dose of study drug.",
    checkedOn: "2026-12-12",
  },
};

const boundImadgistRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who met neither the serum creatinine nor the clearance requirement",
  alternative: "1) Serum creatinine ≤ 1.5 x ULN or",
  quote: {
    label: "ClinicalTrials.gov NCT02260505, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02260505",
    text: "2) creatinine clearance estimate ≥ 50 mL/min (as calculated according to Cockcroft-Gault formula or MDRD formula for patients > 65 years).",
    checkedOn: "2026-12-12",
  },
};

const boundNavigatorCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02508532, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02508532",
    text: "Estimated (Cockroft-Gault formula) or measured creatinine clearance \\<40 mL/min Brain malignancy or metastases to the brain",
    checkedOn: "2026-12-12",
  },
};

const boundNct03673501Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the trial threshold",
  quote: {
    label: "ClinicalTrials.gov NCT03673501, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03673501",
    text: "5. Left ventricular ejection fraction (LVEF) < 50% at screening.",
    checkedOn: "2026-12-12",
  },
};

const boundVoyagerEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03465722, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03465722",
    text: "4. Patients who have an Eastern Cooperative Oncology Group Performance Status (ECOG PS) of 0 to 1.",
    checkedOn: "2026-12-12",
  },
};

const boundVoyagerCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03465722, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03465722",
    text: "16. Patients who have metastases to the brain.",
    checkedOn: "2026-12-12",
  },
};

const boundInvictusRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who met neither the serum creatinine nor the clearance requirement",
  quote: {
    label: "ClinicalTrials.gov NCT03353753, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03353753",
    text: "Serum creatinine ≤1.5 x ULN or creatinine clearance ≥50 mL/min based on either urine collection or Cockcroft Gault estimation.",
    checkedOn: "2026-12-12",
  },
};

const boundInvictusCardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the trial threshold",
  quote: {
    label: "ClinicalTrials.gov NCT03353753, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03353753",
    text: "Left ventricular ejection fraction (LVEF) <50% at screening.",
    checkedOn: "2026-12-12",
  },
};

export const translationWave6eEnvelope = defineTranslationWave({
  wave: "translation-wave-6e-envelope-2026-12",
  slices: {
    "rectal-neoadjuvant": [
      ...translate([boundRectalDmmrEcog],
        "the clinical complete response seen with dostarlimab in mismatch repair-deficient rectal cancer", {
          premiseClaimId: "rectal-dmmr-response",
          premiseSituation: {"cancer": "colorectal", "clinicalStage": ["II", "III"], "phase": ["neoadjuvant"], "primarySite": ["rectum"], "mismatchRepair": ["deficient"]},
          outcome: {"endpoint": "clinical-complete-response", "timeOrigin": "end-of-neoadjuvant-therapy"},
          intervention: ["dostarlimab"],
          comparator: [],
          regimen: "dostarlimab-monotherapy",
        }, true),
      ...translate([boundRectalDmmrEcog],
        "the sustained clinical complete responses seen with dostarlimab in rectal cancer", {
          premiseClaimId: "rectal-dmmr-sustained",
          premiseSituation: {"cancer": "colorectal", "clinicalStage": ["II", "III"], "phase": ["neoadjuvant"], "primarySite": ["rectum"], "mismatchRepair": ["deficient"]},
          outcome: {"endpoint": "clinical-complete-response", "timeOrigin": "end-of-neoadjuvant-therapy"},
          intervention: ["dostarlimab"],
          comparator: [],
          regimen: "dostarlimab-monotherapy",
        }, true),
    ],
    "glioblastoma-mgmt": [
      ...translate([boundGbmCetegOsAge],
        "the survival comparison of lomustine plus temozolomide with standard temozolomide in CeTeG", {
          premiseClaimId: "gbm-ceteg-os",
          premiseSituation: {"cancer": "glioblastoma", "mgmtMethylation": ["methylated"], "gbmSetting": ["initial"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["lomustine", "temozolomide"],
          comparator: ["temozolomide"],
          regimen: "lomustine and temozolomide schedule versus standard chemoradiation",
        }),
    ],
    "oesophageal-treatment": [
      ...translate([boundKeynote590Ecog],
        "the survival advantage of adding pembrolizumab in squamous cancer with a positive combined score", {
          premiseClaimId: "oes-key-positive-os",
          premiseSituation: {"cancer": "esophageal", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "oesophagealHistology": ["squamous"], "oesophagealCps": ["1-to-9", "10-or-more"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
          comparator: ["cisplatin", "fluorouracil"],
        }),
      ...translate([boundKeynote590Ecog],
        "the survival advantage of adding pembrolizumab in squamous cancer with a combined positive score of at least ten", {
          premiseClaimId: "oes-key-sq-high-os",
          premiseSituation: {"cancer": "esophageal", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "oesophagealHistology": ["squamous"], "oesophagealCps": ["10-or-more"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
          comparator: ["cisplatin", "fluorouracil"],
        }),
      ...translate([boundKeynote590Ecog],
        "the delay in progression or death with pembrolizumab in squamous cancer", {
          premiseClaimId: "oes-key-sq-pfs",
          premiseSituation: {"cancer": "esophageal", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "oesophagealHistology": ["squamous"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
          comparator: ["cisplatin", "fluorouracil"],
        }),
      ...translate([boundKeynote590Ecog],
        "the survival benefit of adding pembrolizumab to chemotherapy in squamous cancer", {
          premiseClaimId: "oes-key-sq-os",
          premiseSituation: {"cancer": "esophageal", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "oesophagealHistology": ["squamous"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
          comparator: ["cisplatin", "fluorouracil"],
        }),
      ...translate([boundKeynote590Ecog],
        "the survival benefit of pembrolizumab across histologies with a combined positive score of at least ten", {
          premiseClaimId: "oes-key-high-os",
          premiseSituation: {"cancer": "esophageal", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "oesophagealCps": ["10-or-more"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
          comparator: ["cisplatin", "fluorouracil"],
        }),
      ...translate([boundKeynote590Ecog],
        "the delay in progression or death with pembrolizumab across histologies with a combined positive score of at least ten", {
          premiseClaimId: "oes-key-high-pfs",
          premiseSituation: {"cancer": "esophageal", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "oesophagealCps": ["10-or-more"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
          comparator: ["cisplatin", "fluorouracil"],
        }),
      ...translate([boundKeynote590Ecog],
        "the inconclusive survival comparison for pembrolizumab in squamous cancer with a combined positive score below one", {
          premiseClaimId: "oes-key-low-os",
          premiseSituation: {"cancer": "esophageal", "phase": ["metastatic-first-line"], "resectability": ["locally-advanced", "metastatic"], "oesophagealHistology": ["squamous"], "oesophagealCps": ["below-1"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab", "cisplatin", "fluorouracil"],
          comparator: ["cisplatin", "fluorouracil"],
        }),
    ],
    "aml-mds-treatment": [
      ...translate([boundAgileCns],
        "the event-free survival benefit of adding ivosidenib to azacitidine", {
          premiseClaimId: "aml-agile-efs",
          premiseSituation: {"cancer": "aml", "treatmentFitness": ["less-fit", "not-fit"], "idh1Mutation": ["mutant"], "amlSetting": ["newly-diagnosed"]},
          outcome: {"endpoint": "event-free-survival", "timeOrigin": "randomization"},
          intervention: ["ivosidenib", "azacitidine"],
          comparator: ["azacitidine"],
        }),
      ...translate([boundAgileCns],
        "the overall survival benefit of adding ivosidenib to azacitidine", {
          premiseClaimId: "aml-agile-os",
          premiseSituation: {"cancer": "aml", "treatmentFitness": ["less-fit", "not-fit"], "idh1Mutation": ["mutant"], "amlSetting": ["newly-diagnosed"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["ivosidenib", "azacitidine"],
          comparator: ["azacitidine"],
        }),
      ...translate([boundVialeCCns],
        "the higher remission rate with venetoclax plus low-dose cytarabine", {
          premiseClaimId: "aml-viale-c-remission",
          premiseSituation: {"cancer": "aml", "treatmentFitness": ["less-fit", "not-fit"], "amlSetting": ["newly-diagnosed"]},
          outcome: {"endpoint": "complete-response"},
          intervention: ["venetoclax", "cytarabine"],
          comparator: ["cytarabine"],
        }),
      ...translate([boundVialeCCns],
        "the longer event-free survival with venetoclax plus low-dose cytarabine", {
          premiseClaimId: "aml-viale-c-efs",
          premiseSituation: {"cancer": "aml", "treatmentFitness": ["less-fit", "not-fit"], "amlSetting": ["newly-diagnosed"]},
          outcome: {"endpoint": "event-free-survival", "timeOrigin": "randomization"},
          intervention: ["venetoclax", "cytarabine"],
          comparator: ["cytarabine"],
        }),
      ...translate([boundRatifyAge],
        "the event-free survival benefit of adding midostaurin to chemotherapy", {
          premiseClaimId: "aml-ratify-efs",
          premiseSituation: {"cancer": "aml", "treatmentFitness": ["fit"], "amlSetting": ["newly-diagnosed"], "flt3Status": ["itd-positive", "tkd-only"]},
          outcome: {"endpoint": "event-free-survival", "timeOrigin": "randomization"},
          intervention: ["midostaurin", "cytarabine-7-3"],
          comparator: ["cytarabine-7-3"],
        }),
      ...translate([boundRatifyAge],
        "the consistency of the midostaurin benefit across mutation subtypes", {
          premiseClaimId: "aml-ratify-subtypes",
          premiseSituation: {"cancer": "aml", "treatmentFitness": ["fit"], "amlSetting": ["newly-diagnosed"], "flt3Status": ["itd-positive", "tkd-only"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["midostaurin", "cytarabine-7-3"],
          comparator: ["cytarabine-7-3"],
        }),
      ...translate([boundQuantumFirstCns, boundQuantumFirstRenal],
        "the overall survival benefit of adding quizartinib to chemotherapy", {
          premiseClaimId: "aml-quantum-first-os",
          premiseSituation: {"cancer": "aml", "treatmentFitness": ["fit"], "amlSetting": ["newly-diagnosed"], "flt3Status": ["itd-positive"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["quizartinib", "cytarabine-7-3"],
          comparator: ["cytarabine-7-3"],
        }),
      ...translate([boundCpx351301Cardiac],
        "the overall survival advantage of CPX-351 over standard induction", {
          premiseClaimId: "aml-cpx-351-os",
          premiseSituation: {"cancer": "aml", "treatmentFitness": ["fit"], "amlSetting": ["newly-diagnosed"], "amlOrigin": ["high-risk-or-secondary"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["cpx-351"],
          comparator: ["cytarabine-7-3"],
        }),
      ...translate([boundCpx351301Cardiac],
        "the higher remission rate with CPX-351 versus standard induction", {
          premiseClaimId: "aml-cpx-351-remission",
          premiseSituation: {"cancer": "aml", "treatmentFitness": ["fit"], "amlSetting": ["newly-diagnosed"], "amlOrigin": ["high-risk-or-secondary"]},
          outcome: {"endpoint": "complete-response"},
          intervention: ["cpx-351"],
          comparator: ["cytarabine-7-3"],
        }),
      ...translate([boundQuazarAml001Cns],
        "the overall survival benefit of oral azacitidine maintenance", {
          premiseClaimId: "aml-quazar-os",
          premiseSituation: {"cancer": "aml", "amlSetting": ["first-remission"], "amlTransplantCandidate": ["not-candidate"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["azacitidine"],
          comparator: [],
          regimen: "oral-azacitidine-maintenance",
        }),
      ...translate([boundQuazarAml001Cns],
        "the relapse-free survival benefit of oral azacitidine maintenance", {
          premiseClaimId: "aml-quazar-rfs",
          premiseSituation: {"cancer": "aml", "amlSetting": ["first-remission"], "amlTransplantCandidate": ["not-candidate"]},
          outcome: {"endpoint": "recurrence-free-survival", "timeOrigin": "randomization"},
          intervention: ["azacitidine"],
          comparator: [],
          regimen: "oral-azacitidine-maintenance",
        }),
    ],
    "nsclc-stage3": [
      ...translate([boundRtog0617Ecog, boundRtog0617Renal],
        "the shorter survival with higher-dose radiation during concurrent chemoradiotherapy", {
          premiseClaimId: "siii-dose-os",
          premiseSituation: {"cancer": "nsclc", "clinicalStage": ["III"], "nsclcCrt": ["planning-concurrent"], "resectability": ["locally-advanced"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: [{"kind": "radiotherapy", "id": "thoracic-radiotherapy", "qualifier": "74-gy"}, "carboplatin", "paclitaxel"],
          comparator: [{"kind": "radiotherapy", "id": "thoracic-radiotherapy", "qualifier": "60-gy"}, "carboplatin", "paclitaxel"],
        }),
    ],
    "ovarian-recurrent": [
      ...translate([boundMirasolEcog, boundMirasolCns],
        "the longer progression-free survival with mirvetuximab soravtansine versus chemotherapy", {
          premiseClaimId: "ovrec-mirasol-pfs",
          premiseSituation: {"cancer": "platinum-resistant-ovarian-cancer", "ovarianGrade": ["high-grade"], "folateReceptorAlpha": ["high"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["mirvetuximab-soravtansine"],
          comparator: [{"kind": "strategy", "id": "investigator-choice-single-agent-chemotherapy"}],
        }),
      ...translate([boundRosellaEcog, boundRosellaCns],
        "the progression-free survival benefit of adding relacorilant to nab-paclitaxel", {
          premiseClaimId: "ovrec-rosella-pfs",
          premiseSituation: {"cancer": "platinum-resistant-ovarian-cancer", "priorBevacizumab": ["given"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["relacorilant", "nab-paclitaxel"],
          comparator: ["nab-paclitaxel"],
        }),
      ...translate([boundDesktopIiiEcog],
        "the survival benefit of surgery before chemotherapy at first platinum-sensitive relapse", {
          premiseClaimId: "ovrec-desktop3-os",
          premiseSituation: {"cancer": "platinum-sensitive-ovarian-cancer"},
          outcome: {"endpoint": "overall-survival"},
          intervention: [{"kind": "procedure", "id": "secondary-cytoreductive-surgery"}, {"kind": "strategy", "id": "platinum-based-combination-chemotherapy"}],
          comparator: [{"kind": "strategy", "id": "platinum-based-combination-chemotherapy"}],
        }),
      ...translate([boundOreoEcog],
        "the longer progression-free survival with olaparib retreatment in the group without a BRCA mutation", {
          premiseClaimId: "ovrec-oreo-pfs-nonbrca",
          premiseSituation: {"cancer": "platinum-sensitive-ovarian-cancer", "tumourBrca": ["wild-type"], "priorParpInhibitor": ["exposed"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["olaparib"],
          comparator: [],
        }),
      ...translate([boundOreoEcog],
        "the longer progression-free survival with olaparib retreatment in the group with a BRCA mutation", {
          premiseClaimId: "ovrec-oreo-pfs-brca",
          premiseSituation: {"cancer": "platinum-sensitive-ovarian-cancer", "tumourBrca": ["mutated"], "priorParpInhibitor": ["exposed"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["olaparib"],
          comparator: [],
        }),
    ],
    "indolent-mantle-lymphoma": [
      ...translate([boundGalliumCns],
        "the delay in progression or death with obinutuzumab-based versus rituximab-based treatment", {
          premiseClaimId: "iml-gallium-pfs",
          premiseSituation: {"cancer": "follicular-lymphoma", "flSetting": ["advanced-untreated-needing-treatment"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["obinutuzumab", {"kind": "strategy", "id": "fl-investigator-choice-chemotherapy"}],
          comparator: ["rituximab", {"kind": "strategy", "id": "fl-investigator-choice-chemotherapy"}],
        }),
      ...translate([boundRelevanceCns],
        "the similar overall survival estimates with rituximab plus lenalidomide or chemotherapy", {
          premiseClaimId: "iml-relevance-os",
          premiseSituation: {"cancer": "follicular-lymphoma", "flSetting": ["advanced-untreated-needing-treatment"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["lenalidomide", "rituximab"],
          comparator: ["rituximab", {"kind": "strategy", "id": "fl-investigator-choice-chemotherapy"}],
        }),
      ...translate([boundAugmentCns],
        "the progression-free survival benefit of adding lenalidomide to rituximab in AUGMENT", {
          premiseClaimId: "iml-augment-pfs",
          premiseSituation: {"cancer": "follicular-lymphoma", "flSetting": ["relapsed-after-one-line", "relapsed-after-two-or-more-lines"], "flRituximab": ["previously-treated-not-refractory"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["lenalidomide", "rituximab"],
          comparator: ["rituximab"],
        }),
      ...translate([boundAugmentCns],
        "the overall survival advantage of adding lenalidomide to rituximab in AUGMENT", {
          premiseClaimId: "iml-augment-os",
          premiseSituation: {"cancer": "follicular-lymphoma", "flSetting": ["relapsed-after-one-line", "relapsed-after-two-or-more-lines"], "flRituximab": ["previously-treated-not-refractory"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["lenalidomide", "rituximab"],
          comparator: ["rituximab"],
        }),
      ...translate([boundZuma5Ecog],
        "the objective responses seen with axicabtagene ciloleucel in indolent lymphoma", {
          premiseClaimId: "iml-zuma5-orr",
          premiseSituation: {"cancer": "follicular-lymphoma", "performanceStatus": ["0-1"], "flSetting": ["relapsed-after-two-or-more-lines"], "flPriorChemoimmunotherapy": ["anti-cd20-and-alkylator"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["axicabtagene-ciloleucel"],
          comparator: [],
        }, true),
      ...translate([boundZuma5Ecog],
        "the lymphoma-specific progression-free survival observed with axicabtagene ciloleucel in follicular lymphoma", {
          premiseClaimId: "iml-zuma5-fl-lymphoma-pfs",
          premiseSituation: {"cancer": "follicular-lymphoma", "performanceStatus": ["0-1"], "flSetting": ["relapsed-after-two-or-more-lines"], "flPriorChemoimmunotherapy": ["anti-cd20-and-alkylator"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["axicabtagene-ciloleucel"],
          comparator: [],
        }, true),
      ...translate([boundNct02500407Ecog],
        "the complete responses seen with mosunetuzumab in follicular lymphoma", {
          premiseClaimId: "iml-mosun-cr",
          premiseSituation: {"cancer": "follicular-lymphoma", "performanceStatus": ["0-1"], "flSetting": ["relapsed-after-two-or-more-lines"]},
          outcome: {"endpoint": "complete-response"},
          intervention: ["mosunetuzumab"],
          comparator: [],
        }, true),
      ...translate([boundTriangleAge, boundTriangleCns],
        "the inconclusive evidence for better failure-free survival from adding transplant to ibrutinib-based treatment", {
          premiseClaimId: "iml-triangle-ai-i",
          premiseSituation: {"cancer": "mantle-cell-lymphoma", "clinicalStage": ["II", "III", "IV"], "performanceStatus": ["0-1", "2"], "mclLine": ["first-line"], "mclFrontlineGroup": ["age-18-to-65-transplant-fit"]},
          outcome: {"endpoint": "event-free-survival"},
          intervention: ["ibrutinib", {"kind": "strategy", "id": "alternating-r-chop-and-high-dose-cytarabine"}, {"kind": "procedure", "id": "autologous-stem-cell-transplant"}],
          comparator: ["ibrutinib", {"kind": "strategy", "id": "alternating-r-chop-and-high-dose-cytarabine"}],
        }),
      ...translate([boundTriangleAge, boundTriangleCns],
        "the longer overall survival with ibrutinib without transplant versus transplant without ibrutinib", {
          premiseClaimId: "iml-triangle-i-a-os",
          premiseSituation: {"cancer": "mantle-cell-lymphoma", "clinicalStage": ["II", "III", "IV"], "performanceStatus": ["0-1", "2"], "mclLine": ["first-line"], "mclFrontlineGroup": ["age-18-to-65-transplant-fit"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["ibrutinib", {"kind": "strategy", "id": "alternating-r-chop-and-high-dose-cytarabine"}],
          comparator: [{"kind": "strategy", "id": "alternating-r-chop-and-high-dose-cytarabine"}, {"kind": "procedure", "id": "autologous-stem-cell-transplant"}],
        }),
      ...translate([boundTriangleAge, boundTriangleCns],
        "the failure-free survival benefit of adding ibrutinib to immunochemotherapy and transplant", {
          premiseClaimId: "iml-triangle-ai-a",
          premiseSituation: {"cancer": "mantle-cell-lymphoma", "clinicalStage": ["II", "III", "IV"], "performanceStatus": ["0-1", "2"], "mclLine": ["first-line"], "mclFrontlineGroup": ["age-18-to-65-transplant-fit"]},
          outcome: {"endpoint": "event-free-survival"},
          intervention: ["ibrutinib", {"kind": "strategy", "id": "alternating-r-chop-and-high-dose-cytarabine"}, {"kind": "procedure", "id": "autologous-stem-cell-transplant"}],
          comparator: [{"kind": "strategy", "id": "alternating-r-chop-and-high-dose-cytarabine"}, {"kind": "procedure", "id": "autologous-stem-cell-transplant"}],
        }),
      ...translate([boundTriangleAge, boundTriangleCns],
        "the overall survival benefit of adding ibrutinib to immunochemotherapy and transplant", {
          premiseClaimId: "iml-triangle-ai-a-os",
          premiseSituation: {"cancer": "mantle-cell-lymphoma", "clinicalStage": ["II", "III", "IV"], "performanceStatus": ["0-1", "2"], "mclLine": ["first-line"], "mclFrontlineGroup": ["age-18-to-65-transplant-fit"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["ibrutinib", {"kind": "strategy", "id": "alternating-r-chop-and-high-dose-cytarabine"}, {"kind": "procedure", "id": "autologous-stem-cell-transplant"}],
          comparator: [{"kind": "strategy", "id": "alternating-r-chop-and-high-dose-cytarabine"}, {"kind": "procedure", "id": "autologous-stem-cell-transplant"}],
        }),
      ...translate([boundShineCns],
        "the progression-free survival benefit of adding ibrutinib to bendamustine and rituximab", {
          premiseClaimId: "iml-shine-pfs",
          premiseSituation: {"cancer": "mantle-cell-lymphoma", "performanceStatus": ["0-1"], "mclLine": ["first-line"], "mclFrontlineGroup": ["age-65-or-older-without-planned-transplant"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["ibrutinib", "bendamustine", "rituximab"],
          comparator: ["bendamustine", "rituximab"],
        }),
      ...translate([boundSympaticoCns],
        "the progression-free survival benefit of adding venetoclax to ibrutinib", {
          premiseClaimId: "iml-sympatico-pfs",
          premiseSituation: {"cancer": "mantle-cell-lymphoma", "performanceStatus": ["0-1", "2"], "mclLine": ["relapsed-refractory"], "mclPriorTargeted": ["no-btk-or-bcl2-inhibitor"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["ibrutinib", "venetoclax"],
          comparator: ["ibrutinib"],
        }),
      ...translate([boundZuma2Renal],
        "the objective responses seen with brexucabtagene autoleucel after BTK inhibition", {
          premiseClaimId: "iml-zuma2-orr",
          premiseSituation: {"cancer": "mantle-cell-lymphoma", "mclLine": ["relapsed-refractory"], "mclPriorTargeted": ["covalent-btk-inhibitor", "covalent-btk-and-bcl2-inhibitors"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["brexucabtagene-autoleucel"],
          comparator: [],
        }, true),
    ],
    "hodgkin-lymphoma": [
      ...translate([boundEortcH10Age],
        "the uncertainty about preserving progression-free survival when omitting radiation after a negative interim PET in the unfavourable risk group", {
          premiseClaimId: "chl-h10-u",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "clinicalStage": ["I", "II"], "chlSetting": ["eortc-unfavourable"], "chlAge": ["71-75", "over-75"], "chlPetAfterAbvd": ["negative"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["doxorubicin", "vinblastine", "dacarbazine", "bleomycin"],
          comparator: ["doxorubicin", "vinblastine", "dacarbazine", "bleomycin", {"kind": "radiotherapy", "id": "involved-node"}],
        }),
      ...translate([boundEortcH10Age],
        "the progression-free survival benefit of switching to escalated BEACOPP after a positive interim PET", {
          premiseClaimId: "chl-h10-pos",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "clinicalStage": ["I", "II"], "chlSetting": ["eortc-favourable", "eortc-unfavourable"], "chlAge": ["71-75", "over-75"], "chlPetAfterAbvd": ["positive"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: [{"kind": "strategy", "id": "switch-to-escalated-beacopp"}, {"kind": "radiotherapy", "id": "involved-node"}],
          comparator: ["doxorubicin", "vinblastine", "dacarbazine", "bleomycin", {"kind": "radiotherapy", "id": "involved-node"}],
        }),
      ...translate([boundSwogS1826Cns],
        "the progression-free survival advantage of nivolumab over brentuximab vedotin with AVD", {
          premiseClaimId: "chl-swog-pfs",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "clinicalStage": ["III", "IV"], "chlSetting": ["advanced-untreated"], "chlAge": ["12-14", "15", "16-17", "18-60", "61-70", "71-75", "over-75"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["nivolumab", "doxorubicin", "vinblastine", "dacarbazine"],
          comparator: ["brentuximab-vedotin", "doxorubicin", "vinblastine", "dacarbazine"],
        }),
      ...translate([boundHd21Age],
        "the longer progression-free survival with BrECADD versus escalated BEACOPP", {
          premiseClaimId: "chl-hd21-pfs",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "clinicalStage": ["III", "IV"], "chlSetting": ["advanced-untreated"], "chlAge": ["61-70", "71-75", "over-75"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: [{"kind": "strategy", "id": "pet-guided-brecadd"}],
          comparator: [{"kind": "strategy", "id": "pet-guided-escalated-beacopp"}],
        }),
      ...translate([boundEchelon1Cns],
        "the overall survival benefit of brentuximab vedotin plus AVD versus ABVD", {
          premiseClaimId: "chl-echelon-os",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "clinicalStage": ["III", "IV"], "performanceStatus": ["0-1", "2"], "chlSetting": ["advanced-untreated"], "chlAge": ["18-60", "61-70", "71-75", "over-75"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["brentuximab-vedotin", "doxorubicin", "vinblastine", "dacarbazine"],
          comparator: ["doxorubicin", "vinblastine", "dacarbazine", "bleomycin"],
        }),
      ...translate([boundEchelon1Cns],
        "the progression-free survival benefit of brentuximab vedotin plus AVD versus ABVD", {
          premiseClaimId: "chl-echelon-pfs",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "clinicalStage": ["III", "IV"], "performanceStatus": ["0-1", "2"], "chlSetting": ["advanced-untreated"], "chlAge": ["18-60", "61-70", "71-75", "over-75"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["brentuximab-vedotin", "doxorubicin", "vinblastine", "dacarbazine"],
          comparator: ["doxorubicin", "vinblastine", "dacarbazine", "bleomycin"],
        }),
      ...translate([boundRathlCns],
        "the similar overall survival estimates with and without bleomycin after a negative interim PET", {
          premiseClaimId: "chl-rathl-os",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "clinicalStage": ["III", "IV"], "chlSetting": ["advanced-after-abvd"], "chlAge": ["18-60", "61-70", "71-75", "over-75"], "chlPetAfterAbvd": ["negative"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["doxorubicin", "vinblastine", "dacarbazine", "bleomycin"],
          comparator: ["doxorubicin", "vinblastine", "dacarbazine"],
        }),
      ...translate([boundRathlCns],
        "the similar progression-free survival estimates with and without bleomycin after a negative interim PET", {
          premiseClaimId: "chl-rathl-pfs",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "clinicalStage": ["III", "IV"], "chlSetting": ["advanced-after-abvd"], "chlAge": ["18-60", "61-70", "71-75", "over-75"], "chlPetAfterAbvd": ["negative"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["doxorubicin", "vinblastine", "dacarbazine", "bleomycin"],
          comparator: ["doxorubicin", "vinblastine", "dacarbazine"],
        }),
      ...translate([boundAetheraEcog],
        "the progression-free survival advantage of brentuximab vedotin consolidation over placebo", {
          premiseClaimId: "chl-aethera-pfs",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "performanceStatus": ["0-1"], "chlSetting": ["high-risk-post-asct"], "chlAge": ["18-60", "61-70", "71-75", "over-75"], "chlPriorBv": ["none"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["brentuximab-vedotin"],
          comparator: [],
        }),
      ...translate([boundKeynote204Ecog, boundKeynote204Cns],
        "the longer progression-free survival with pembrolizumab versus brentuximab vedotin", {
          premiseClaimId: "chl-keynote-pfs",
          premiseSituation: {"cancer": "hodgkin-lymphoma", "performanceStatus": ["0-1"], "chlSetting": ["relapse-after-asct", "relapsed-asct-ineligible"], "chlAge": ["18-60", "61-70", "71-75", "over-75"], "chlPriorCheckpoint": ["none"], "chlPriorBv": ["none", "responded"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["pembrolizumab"],
          comparator: ["brentuximab-vedotin"],
        }),
    ],
    "gist-treatment": [
      ...translate([boundImadgistRenal],
        "the disease-free survival benefit of extending adjuvant imatinib in high-risk GIST", {
          premiseClaimId: "gist-imadgist-dfs",
          premiseSituation: {"cancer": "gist", "gistSetting": ["after-three-adjuvant-years"]},
          outcome: {"endpoint": "disease-free-survival"},
          intervention: [{"kind": "drug", "id": "imatinib", "qualifier": "six-years"}],
          comparator: [{"kind": "drug", "id": "imatinib", "qualifier": "three-years"}],
        }),
      ...translate([boundNavigatorCns],
        "the objective responses seen with avapritinib in the PDGFRA mutation subgroup", {
          premiseClaimId: "gist-navigator-response",
          premiseSituation: {"cancer": "gist", "gistGenotype": ["pdgfra-d842v"], "gistSetting": ["advanced-first-line", "after-imatinib", "after-imatinib-sunitinib", "after-imatinib-sunitinib-regorafenib"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["avapritinib"],
          comparator: [],
        }, true),
      ...translate([boundNavigatorCns],
        "the progression-free survival observed with avapritinib in the PDGFRA mutation subgroup", {
          premiseClaimId: "gist-navigator-pfs",
          premiseSituation: {"cancer": "gist", "gistGenotype": ["pdgfra-d842v"], "gistSetting": ["advanced-first-line", "after-imatinib", "after-imatinib-sunitinib", "after-imatinib-sunitinib-regorafenib"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["avapritinib"],
          comparator: [],
        }, true),
      ...translate([boundNct03673501Cardiac],
        "the longer progression-free survival with sunitinib versus ripretinib in the KIT exon nine subgroup", {
          premiseClaimId: "gist-intrigue-exon9",
          premiseSituation: {"cancer": "gist", "gistGenotype": ["kit-exon-9"], "gistSetting": ["after-imatinib"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["ripretinib"],
          comparator: ["sunitinib"],
        }),
      ...translate([boundNct03673501Cardiac],
        "the exploratory progression-free survival advantage of sunitinib over ripretinib in the KIT exon eleven plus exon thirteen or fourteen subgroup", {
          premiseClaimId: "gist-intrigue-pocket",
          premiseSituation: {"cancer": "gist", "gistGenotype": ["kit-exon-11"], "gistSetting": ["after-imatinib"], "gistResistance": ["exon-13-14-only"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["ripretinib"],
          comparator: ["sunitinib"],
        }),
      ...translate([boundNct03673501Cardiac],
        "the exploratory progression-free survival advantage of ripretinib over sunitinib in the KIT exon eleven plus exon seventeen or eighteen subgroup", {
          premiseClaimId: "gist-intrigue-loop",
          premiseSituation: {"cancer": "gist", "gistGenotype": ["kit-exon-11"], "gistSetting": ["after-imatinib"], "gistResistance": ["exon-17-18-only"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["ripretinib"],
          comparator: ["sunitinib"],
        }),
      ...translate([boundVoyagerEcog, boundVoyagerCns],
        "the inconclusive evidence for superior progression-free survival with avapritinib versus regorafenib", {
          premiseClaimId: "gist-voyager-pfs",
          premiseSituation: {"cancer": "gist", "gistSetting": ["after-imatinib-sunitinib", "after-imatinib-sunitinib-regorafenib"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["avapritinib"],
          comparator: ["regorafenib"],
        }),
      ...translate([boundInvictusRenal, boundInvictusCardiac],
        "the progression-free survival benefit of ripretinib versus placebo", {
          premiseClaimId: "gist-invictus-pfs",
          premiseSituation: {"cancer": "gist", "gistSetting": ["after-imatinib-sunitinib-regorafenib"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["ripretinib"],
          comparator: [],
        }),
    ],
  },
});
