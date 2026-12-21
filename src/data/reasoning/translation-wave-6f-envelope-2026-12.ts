import { defineTranslationWave, envelopeTranslation, type EnvelopeTranslationSpec } from "@/lib/reasoning/translation-wave";

type Bound = Pick<EnvelopeTranslationSpec, "criterion" | "targetValues"> & {
  population: string;
  eligibility?: string;
  crossesStage?: boolean;
  quote: { label: string; url: string; text: string; checkedOn: string };
};

function translate(
  bounds: Bound[],
  finding: string,
  premise: Pick<EnvelopeTranslationSpec, "premiseClaimId" | "premiseSituation" | "outcome" | "intervention" | "comparator">,
  descriptive = false,
) {
  return bounds.map(({ population, eligibility, quote, crossesStage, ...axis }) => {
    const claim = envelopeTranslation({
      ...premise,
      ...axis,
      id: `${premise.premiseClaimId}-to-${axis.criterion}`,
      statement: `${eligibility ? eligibility + " " : ""}It is uncertain whether ${finding} applies to ${population}.`,
      assumptionStatement: descriptive
        ? `Using this observation for ${population} assumes that the outcome with this treatment remains informative without predicting a rate or comparing treatments.`
        : `Applying this comparison to ${population} assumes that the pattern of treatment effects is similar, without assuming the same size of effect.`,
      carries: "direction-only",
      failsTo: "source-does-not-apply",
      protocolExclusionStatement: eligibility
        ? `${eligibility} The source states “${quote.text}”`
        : `The protocol limits what we can infer for ${population}. The source states “${quote.text}”`,
      protocolBasis: { quote },
    });
    // S1801’s premise describes stage III. Active brain metastases also cross that stage boundary.
    if (crossesStage) {
      return { ...claim, assumptions: claim.assumptions.map(a => ({ ...a, bridges: [...a.bridges, "clinicalStage" as const] })) };
    }
    return claim;
  });
}

const nataleeN0Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03701334, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03701334",
    text: "Patient has an Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1.",
    checkedOn: "2026-12-12"
  }
};
const nataleeN0Cardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the trial threshold",
  quote: {
    label: "ClinicalTrials.gov NCT03701334, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03701334",
    text: "Left Ventricular Ejection Fraction (LVEF) \\< 50% as determined by Multiple Gated acquisition (MUGA) scan or echocardiogram (ECHO) (testing not mandatory)",
    checkedOn: "2026-12-12"
  }
};
const p82ScotLowCapoxEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT00749450, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00749450",
    text: "WHO performance status 0-1",
    checkedOn: "2026-12-12"
  }
};
const axrtB51Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01872975, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01872975",
    text: "The patient must have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12"
  }
};
const latitudeCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT01715285, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01715285",
    text: "Known brain metastasis",
    checkedOn: "2026-12-12"
  }
};
const stampedeAbirateroneCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00268476, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00268476",
    text: "Metastatic brain disease or leptomeningeal disease",
    checkedOn: "2026-12-12"
  }
};
const archesCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02677896, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02677896",
    text: "Subject has known or suspected brain metastasis or active leptomeningeal disease.",
    checkedOn: "2026-12-12"
  }
};
const titanCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02489318, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02489318",
    text: "Known brain metastases",
    checkedOn: "2026-12-12"
  }
};
const arasensHighVolumeEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02799602, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02799602",
    text: "An Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12"
  }
};
const peace1DocetaxelRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who meet none of the permitted kidney function criteria",
  quote: {
    label: "ClinicalTrials.gov NCT01957436, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01957436",
    text: "Renal function: Serum creatinine < 1.5 x ULN or a calculated creatinine clearance ≥ 60 mL/min,",
    checkedOn: "2026-12-12"
  }
};
const treatedCnsEligibility = "People with central nervous system metastases had to have received treatment, be neurologically stable and have no symptoms. They could not be taking corticosteroids to maintain neurological function.";
const psmaforeCns: Bound = {
  criterion: "cns",
  population: "people with central nervous system metastases who fall outside the trial’s stated criteria",
  eligibility: treatedCnsEligibility,
  quote: {
    label: "ClinicalTrials.gov NCT04689828, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04689828",
    text: "Participants with a history of CNS metastases who are neurologically unstable, symptomatic, or receiving corticosteroids for the purpose of maintaining neurologic integrity. Participants with CNS metastases are eligible if received therapy (surgery, radiotherapy, gamma knife), asymptomatic and neurologically stable without corticosteroids. Participants with epidural disease, canal disease and prior cord involvement are eligible if those areas have been treated, are stable, and not neurologically impaired.",
    checkedOn: "2026-12-12"
  }
};
const cardCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02485691, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02485691",
    text: "History of seizure, underlying brain injury with loss of consciousness, transient ischemic attack within the past 12 months, cerebral vascular accident, brain arteriovenous malformation, brain metastases, or the use of concomitant medications that may lower the seizure threshold.",
    checkedOn: "2026-12-12"
  }
};
const profoundCohortACns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02987543, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02987543",
    text: "Subjects with known brain metastases.",
    checkedOn: "2026-12-12"
  }
};
const visionCns: Bound = {
  criterion: "cns",
  population: "people with central nervous system metastases who fall outside the trial’s stated criteria",
  eligibility: treatedCnsEligibility,
  quote: {
    label: "ClinicalTrials.gov NCT03511664, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03511664",
    text: "Patients with a history of Central Nervous System (CNS) metastases must have received therapy (surgery, radiotherapy, gamma knife) and be neurologically stable, asymptomatic, and not receiving corticosteroids for the purposes of maintaining neurologic integrity. Patients with epidural disease, canal disease and prior cord involvement are eligible if those areas have been treated, are stable, and not neurologically impaired. For patients with parenchymal CNS metastasis (or a history of CNS metastasis), baseline and subsequent radiological imaging must include evaluation of the brain (MRI preferred or CT with contrast).",
    checkedOn: "2026-12-12"
  }
};
const psmaforeEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04689828, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04689828",
    text: "Participants must have an ECOG performance status of 0 to 1.",
    checkedOn: "2026-12-12"
  }
};
const paolaHrdCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02477644, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02477644",
    text: "E-19. History or clinical suspicion of brain metastases or spinal cord compression. CT/MRI of the brain is mandatory (within 4 weeks prior to randomization) in case of suspected brain metastases. Spinal MRI is mandatory (within 4 weeks prior to randomization) in case of suspected spinal cord compression.",
    checkedOn: "2026-12-12"
  }
};
const paolaHrdRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who do not meet the trial’s kidney function criteria",
  quote: {
    label: "ClinicalTrials.gov NCT02477644, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02477644",
    text: "Serum creatinine ≤ 1.25 x institutional ULN and creatinine clearance \\> 50 mL/min.",
    checkedOn: "2026-12-12"
  }
};
const paolaBrcaEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02477644, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02477644",
    text: "I-9. Eastern Cooperative Oncology Group (ECOG) performance status 0-1.",
    checkedOn: "2026-12-12"
  }
};
const athenaMonoCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03522246, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03522246",
    text: "Known central nervous system brain metastases",
    checkedOn: "2026-12-12"
  }
};
const gog218ThroughoutCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00262847, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00262847",
    text: "Patients with history or evidence upon physical examination of central nervous system (CNS) disease, including primary brain tumor, seizures not controlled with standard medical therapy, any brain metastases, or history of cerebrovascular accident (CVA, stroke), transient ischemic attack (TIA) or subarachnoid hemorrhage within six months of the first date of treatment on this study",
    checkedOn: "2026-12-12"
  }
};
const icon7HighCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT00483782, inclusion criteria",
    url: "https://clinicaltrials.gov/study/NCT00483782",
    text: "No history or clinical suspicion of brain metastases or spinal cord compression",
    checkedOn: "2026-12-17"
  }
};
const nadinaNeoadjuvantArmEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04949113, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04949113",
    text: "World Health Organization (WHO) Performance Status 0 or 1;",
    checkedOn: "2026-12-12"
  }
};
const s1801Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  crossesStage: true,
  quote: {
    label: "ClinicalTrials.gov NCT03698019, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03698019",
    text: "Patients with a history of brain metastases are not eligible.",
    checkedOn: "2026-12-12"
  }
};
const keynote054Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02362594, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02362594",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12"
  }
};
const keynote716Ecog: Bound = {
  criterion: "ecog",
  population: "adults with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03553836, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03553836",
    text: "Has a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale or Lansky Play-Performance Scale (LPS) score ≥50 for participants ≤16 years old, or a Karnofsky Performance Scale (KPS) score ≥50 for participants >16 and <18 years old",
    checkedOn: "2026-12-12"
  }
};
const dreamseqEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02224781, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02224781",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status: 0 or 1",
    checkedOn: "2026-12-12"
  }
};
const checkmate067BrafMutantEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT01844505, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01844505",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1",
    checkedOn: "2026-12-12"
  }
};
const secombitEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02631447, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02631447",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1;",
    checkedOn: "2026-12-12"
  }
};
const secombitCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02631447, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02631447",
    text: "Active brain metastases. Subjects with brain metastases are eligible if these have been treated and there is no magnetic resonance imaging (MRI) evidence of progression for at least 4 weeks after treatment is complete",
    checkedOn: "2026-12-12"
  }
};
const secombitRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who meet none of the permitted kidney function criteria",
  quote: {
    label: "ClinicalTrials.gov NCT02631447, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02631447",
    text: "Adequate renal function: serum creatinine ≤ 1.5 mg/dL OR creatinine clearance ≥ 60 mL/min in males and ≥ 50 mL/min in females",
    checkedOn: "2026-12-12"
  }
};
const secombitCardiac: Bound = {
  criterion: "cardiac",
  population: "people with reduced left ventricular ejection fraction below the trial threshold",
  quote: {
    label: "ClinicalTrials.gov NCT02631447, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02631447",
    text: "left ventricular ejection fraction (LVEF) ≥ 50%",
    checkedOn: "2026-12-12"
  }
};
const uroNiagaraEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03732677, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03732677",
    text: "ECOG performance status of 0 or 1",
    checkedOn: "2026-12-12"
  }
};
const uroCm901Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03036098, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03036098",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1",
    checkedOn: "2026-12-12"
  }
};
const netNetter2Cns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03972488, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03972488",
    text: "Known brain metastases, unless these metastases have been treated and stabilized for at least 24 weeks, prior to screening in the study. Patients with a history of brain metastases must have a head CT or MRI with contrast to document stable disease prior to randomization in the study.",
    checkedOn: "2026-12-12"
  }
};
const netNetter1PrimaryCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT01578239, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01578239",
    text: "Known brain metastases, unless these metastases have been treated and stabilized for at least 24 weeks, prior to enrollment in the study. Patients with a history of brain metastases must have a head CT with contrast to document stable disease prior to randomization in the study.",
    checkedOn: "2026-12-12"
  }
};
const netNetter1ResponseRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who do not meet the trial’s kidney function criteria",
  quote: {
    label: "ClinicalTrials.gov NCT01578239, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01578239",
    text: "Either serum creatinine >150 µmol/L (>1.7 mg/dL), or creatinine clearance <50 mL/min calculated by the Cockroft Gault method, eventually confirmed by measured creatinine clearance (or measured glomerular filtration rate (GFR) using plasma clearance methods, not gamma camera-based) <50 mL/min (the measured creatinine clearance / GFR is required only as confirmatory exam).",
    checkedOn: "2026-12-12"
  }
};
const netOclurandomCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02230176, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02230176",
    text: "Brain metastases (unless these metastases have been treated and stabilized for at least 24 weeks, prior to enrolment in the study. Patients with a history of brain metastases must have a head CTscan with contrast or MRI to document stable disease prior to enrolment in the study.)",
    checkedOn: "2026-12-12"
  }
};
const netCabinetPCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03375320, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03375320",
    text: "No brain metastases or cranial epidural disease unless adequately treated, stable, and off steroid support for at least 4 weeks prior to registration",
    checkedOn: "2026-12-12"
  }
};
const pcnslIelsg20Renal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who do not meet the trial’s kidney function criteria",
  quote: {
    label: "ClinicalTrials.gov NCT00210314, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00210314",
    text: "Adequate bone marrow (PLT \\> 100000 mm3, Hb ≥ 9 g/dl, ANC ≥ 2.000 mm3), renal (creatinine clearance ≥ 60 mL/min), cardiac (VEF ≥ 50%), and hepatic function (total serum bilirubin \\< 3 mg/dL, AST/ALT and gGT \\< 2 per upper normal limit value).",
    checkedOn: "2026-12-12"
  }
};
const pcnslPrecisRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who do not meet the trial’s kidney function criteria",
  quote: {
    label: "ClinicalTrials.gov NCT00863460, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT00863460",
    text: "Renal insufficiency or creatinin clearance \\< 60 ml/min",
    checkedOn: "2026-12-12"
  }
};
const pcnslAllianceRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who do not meet the trial’s kidney function criteria",
  quote: {
    label: "ClinicalTrials.gov NCT01511562, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT01511562",
    text: "Required Initial Laboratory Values: ANC ≥ 1500/mcL, AST and ALT \\< 2 x upper limit of normal (ULN), total bilirubin ≤ 3 mg/dL, creatinine clearance ≥ 50 mL/min, platelet count ≥ 100,000/mcL",
    checkedOn: "2026-12-12"
  }
};
const ksDelyonEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03469804, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03469804",
    text: "Have a performance status of 0 or 1 on the ECOG Performance Scale.",
    checkedOn: "2026-12-12"
  }
};
const psccHerculesEfficacyEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04224740, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04224740",
    text: "Have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1. Evaluation of ECOG is to be performed within 7 days prior to the date of enrollment.",
    checkedOn: "2026-12-12"
  }
};
const psccOrpheusEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT04231981, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04231981",
    text: "Eastern Cooperative Oncology Group (ECOG) Performance Status (PS) 0-1.",
    checkedOn: "2026-12-12"
  }
};
const psccOrpheusCns: Bound = {
  criterion: "cns",
  population: "people with uncontrolled or symptomatic active brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT04231981, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT04231981",
    text: "Known active uncontrolled or symptomatic Central Nervous System (CNS) metastases, carcinomatous meningitis, or leptomeningeal disease as indicated by clinical symptoms, cerebral edema, and/or progressive growth. Patients with a history of CNS metastases or cord compression are eligible if they have been definitively treated (e.g., radiotherapy, stereotactic surgery) and are clinically stable off anticonvulsants and steroids for at least 4 weeks before randomization.",
    checkedOn: "2026-12-12"
  }
};
const psccPericlesEvaluableEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT03686332, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03686332",
    text: "World Health Organisation (WHO) performance status of 0 or 1.",
    checkedOn: "2026-12-12"
  }
};
const psccPericlesEvaluableCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT03686332, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT03686332",
    text: "Brain metastases or leptomeningeal disease. Inclusion of patients with brain metastases is allowed if patients have been adequately treated, are not symptomatic and show no signs of progression on brain imaging 28 days after completion of treatment (including surgery, radiotherapy or treatment with systemic corticosteroids).",
    checkedOn: "2026-12-12"
  }
};
const psccBasketMsiEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02721732, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02721732",
    text: "Have a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) performance scale",
    checkedOn: "2026-12-12"
  }
};
const psccBasketMsiCns: Bound = {
  criterion: "cns",
  population: "people with untreated or progressing brain metastases",
  quote: {
    label: "ClinicalTrials.gov NCT02721732, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02721732",
    text: "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis; subjects with previously treated brain metastases may participate provided they are stable (without evidence of progression by imaging for at least four weeks prior to the first dose of trial treatment and any neurologic symptoms have returned to baseline), have no evidence of new or enlarging brain metastases, and are not using steroids for at least 7 days prior to trial treatment; this exception does not include carcinomatous meningitis which is excluded regardless of clinical stability",
    checkedOn: "2026-12-12"
  }
};
const psccBasketMsiRenal: Bound = {
  criterion: "renal",
  population: "people with moderate renal impairment who meet none of the permitted kidney function criteria",
  quote: {
    label: "ClinicalTrials.gov NCT02721732, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02721732",
    text: "Serum creatinine OR measured or calculated creatinine clearance (glomerular filtration rate \\[GFR\\] can also be used in place of creatinine or creatinine clearance \\[CrCl\\]) =\\< 1.5 X upper limit of normal (ULN) OR \\>= 60 mL/min for subject with creatinine levels \\> 1.5 X institutional ULN (performed within 28 days of treatment initiation)",
    checkedOn: "2026-12-12"
  }
};
const vulKeynote158Ecog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02628067, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02628067",
    text: "Performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale within 3 days prior to first dose of pembrolizumab",
    checkedOn: "2026-12-12"
  }
};
const vulCheckmateVvEcog: Bound = {
  criterion: "ecog",
  population: "people with ECOG 2",
  quote: {
    label: "ClinicalTrials.gov NCT02488759, eligibility criteria",
    url: "https://clinicaltrials.gov/study/NCT02488759",
    text: "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1",
    checkedOn: "2026-12-12"
  }
};

export const translationWave6fEnvelope = defineTranslationWave({
  wave: "translation-wave-6f-envelope-2026-12",
  slices: {
    "hr-positive-cdk46": [
      ...translate([nataleeN0Ecog, nataleeN0Cardiac],
        "NATALEE’s invasive disease-free survival finding for ribociclib in high-risk node-negative disease", {
          premiseClaimId: "hrpos-ribociclib-idfs-node-negative",
          premiseSituation: {"cancer": "breast-cancer", "receptorStatus": ["hr-positive-her2-negative"], "phase": ["post-neoadjuvant", "adjuvant-after-primary-surgery"], "axillaryNodes": ["none"]},
          outcome: {"endpoint": "invasive-disease-free-survival"},
          intervention: ["ribociclib"],
          comparator: [],
        }),
      ...translate([nataleeN0Ecog, nataleeN0Cardiac],
        "NATALEE’s overall survival comparison for ribociclib", {
          premiseClaimId: "hrpos-ribociclib-os-stage-ii-iii",
          premiseSituation: {"cancer": "breast-cancer", "receptorStatus": ["hr-positive-her2-negative"], "clinicalStage": ["II", "III"], "phase": ["post-neoadjuvant", "adjuvant-after-primary-surgery"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["ribociclib"],
          comparator: [],
        }),
    ],
    "colon-adjuvant": [
      ...translate([p82ScotLowCapoxEcog],
        "SCOT’s overall survival finding for shorter CAPOX in low-risk disease", {
          premiseClaimId: "pool82-claim-p82-scot-low-capox",
          premiseSituation: {"cancer": "colorectal", "clinicalStage": ["III"], "phase": ["adjuvant-after-primary-surgery"], "primarySite": ["colon"], "stageIIIRiskGroup": ["t1-3-n1"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["oxaliplatin", "capecitabine"],
          comparator: ["oxaliplatin", "capecitabine"],
        }),
      ...translate([p82ScotLowCapoxEcog],
        "SCOT’s overall survival comparison of shorter and longer CAPOX courses", {
          premiseClaimId: "pool82-claim-p82-scot-capox-hr",
          premiseSituation: {"cancer": "colorectal", "clinicalStage": ["II", "III"], "phase": ["adjuvant-after-primary-surgery"], "primarySite": ["colon", "rectum"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["oxaliplatin", "capecitabine"],
          comparator: ["oxaliplatin", "capecitabine"],
        }),
    ],
    "breast-axilla-nodal-rt": [
      ...translate([axrtB51Ecog],
        "the invasive recurrence comparison with and without regional nodal irradiation in B-51", {
          premiseClaimId: "axrt-b51",
          premiseSituation: {"cancer": "breast-cancer", "clinicalStage": ["II", "III"], "phase": ["post-neoadjuvant"], "baselineNodalStatus": ["cN1"], "postNeoadjuvantPathNodes": ["ypN0", "ypN-itc"], "breastB51Criteria": ["meets"], "breastProcedure": ["conservation", "mastectomy"]},
          outcome: {"endpoint": "invasive-breast-cancer-recurrence-free-interval"},
          intervention: [],
          comparator: [],
        }),
    ],
    "metastatic-prostate": [
      ...translate([latitudeCns],
        "the survival benefit of adding abiraterone and prednisone in LATITUDE", {
          premiseClaimId: "mprost-latitude-os",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mhspc"], "mhspcPresentation": ["de-novo"], "latitudeRisk": ["high"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["abiraterone"],
          comparator: [],
        }),
      ...translate([stampedeAbirateroneCns],
        "the survival benefit of adding abiraterone and prednisolone in STAMPEDE", {
          premiseClaimId: "mprost-stampede-abiraterone-os",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mhspc"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["abiraterone"],
          comparator: [],
        }),
      ...translate([archesCns],
        "the survival finding for enzalutamide in the post hoc ARCHES analysis", {
          premiseClaimId: "mprost-arches-os",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mhspc"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["enzalutamide"],
          comparator: [],
        }),
      ...translate([titanCns],
        "the survival benefit of adding apalutamide in TITAN", {
          premiseClaimId: "mprost-titan-os",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mhspc"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["apalutamide"],
          comparator: [],
        }),
      ...translate([arasensHighVolumeEcog],
        "the survival finding for darolutamide in the high-volume ARASENS subgroup", {
          premiseClaimId: "mprost-arasens-high-volume",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mhspc"], "metastaticVolume": ["high"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["darolutamide", "docetaxel"],
          comparator: ["docetaxel"],
        }),
      ...translate([peace1DocetaxelRenal],
        "the delay in radiographic progression or death with abiraterone in PEACE-1", {
          premiseClaimId: "mprost-peace1-rpfs",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mhspc"], "mhspcPresentation": ["de-novo"]},
          outcome: {"endpoint": "radiographic-progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["abiraterone", "docetaxel"],
          comparator: ["docetaxel"],
        }),
      ...translate([psmaforeCns],
        "the inconclusive overall survival comparison in PSMAfore", {
          premiseClaimId: "mprost-psmafore-os",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mcrpc"], "priorArpi": ["given"], "priorTaxane": ["not-given"], "psmaPet": ["positive"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pluvicto"],
          comparator: ["abiraterone", "enzalutamide"],
        }),
      ...translate([cardCns],
        "the delay in imaging-based progression or death with cabazitaxel in CARD", {
          premiseClaimId: "mprost-card-rpfs",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mcrpc"], "priorArpi": ["given"], "priorTaxane": ["given"], "arpiProgression": ["within-12-months"]},
          outcome: {"endpoint": "radiographic-progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["cabazitaxel"],
          comparator: ["abiraterone", "enzalutamide"],
        }),
      ...translate([profoundCohortACns],
        "the imaging-based progression-free survival benefit of olaparib in PROfound", {
          premiseClaimId: "mprost-profound-rpfs",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mcrpc"], "priorArpi": ["given"], "hrrAlteration": ["brca1-brca2-atm"]},
          outcome: {"endpoint": "radiographic-progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["olaparib"],
          comparator: ["abiraterone", "enzalutamide"],
        }),
      ...translate([profoundCohortACns],
        "the overall survival benefit of olaparib in PROfound", {
          premiseClaimId: "mprost-profound-os",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mcrpc"], "priorArpi": ["given"], "hrrAlteration": ["brca1-brca2-atm"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["olaparib"],
          comparator: ["abiraterone", "enzalutamide"],
        }),
      ...translate([visionCns],
        "the survival benefit of adding lutetium PSMA therapy in VISION", {
          premiseClaimId: "mprost-vision-os",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mcrpc"], "priorArpi": ["given"], "priorTaxane": ["given"], "psmaPet": ["positive"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["pluvicto"],
          comparator: [],
        }),
      ...translate([psmaforeEcog, psmaforeCns],
        "the delay in radiographic progression or death with lutetium PSMA therapy in PSMAfore", {
          premiseClaimId: "mprost-psmafore-rpfs",
          premiseSituation: {"cancer": "prostate", "prostateDiseaseState": ["mcrpc"], "priorArpi": ["given"], "priorTaxane": ["not-given"], "psmaPet": ["positive"]},
          outcome: {"endpoint": "radiographic-progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["pluvicto"],
          comparator: ["abiraterone", "enzalutamide"],
        }),
    ],
    "ovarian-maintenance": [
      ...translate([paolaHrdCns, paolaHrdRenal],
        "the progression-free survival finding for added olaparib in HRD-positive disease in PAOLA-1", {
          premiseClaimId: "ovarian-paola-pfs-hrd",
          premiseSituation: {"cancer": "ovarian", "clinicalStage": ["III", "IV"], "hrdStatus": ["hrd-positive"], "platinumResponse": ["complete-or-partial"], "firstLineBevacizumab": ["given"], "ovarianGrade": ["high-grade"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["olaparib", "bevacizumab"],
          comparator: ["bevacizumab"],
        }),
      ...translate([paolaBrcaEcog, paolaHrdRenal],
        "the exploratory survival finding for added olaparib in the PAOLA-1 tumour BRCA subgroup", {
          premiseClaimId: "ovarian-paola-os-brca",
          premiseSituation: {"cancer": "ovarian", "clinicalStage": ["III", "IV"], "hrdStatus": ["hrd-positive"], "tumourBrca": ["mutated"], "platinumResponse": ["complete-or-partial"], "firstLineBevacizumab": ["given"], "ovarianGrade": ["high-grade"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["olaparib", "bevacizumab"],
          comparator: ["bevacizumab"],
        }),
      ...translate([paolaBrcaEcog, paolaHrdCns],
        "the exploratory survival finding for added olaparib in the PAOLA-1 HRD-positive subgroup", {
          premiseClaimId: "ovarian-paola-os-hrd",
          premiseSituation: {"cancer": "ovarian", "clinicalStage": ["III", "IV"], "hrdStatus": ["hrd-positive"], "platinumResponse": ["complete-or-partial"], "firstLineBevacizumab": ["given"], "ovarianGrade": ["high-grade"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["olaparib", "bevacizumab"],
          comparator: ["bevacizumab"],
        }),
      ...translate([athenaMonoCns],
        "the delay in progression or death with maintenance rucaparib in ATHENA-MONO", {
          premiseClaimId: "ovarian-athena-mono-pfs",
          premiseSituation: {"cancer": "ovarian", "clinicalStage": ["III", "IV"], "platinumResponse": ["complete-or-partial"], "ovarianGrade": ["high-grade"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["rucaparib"],
          comparator: [],
        }),
      ...translate([gog218ThroughoutCns],
        "the delay in progression or death with continued bevacizumab in GOG-0218", {
          premiseClaimId: "ovarian-bev-pfs",
          premiseSituation: {"cancer": "ovarian", "clinicalStage": ["III", "IV"], "platinumResponse": ["complete-or-partial"], "ovarianGrade": ["high-grade"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["bevacizumab"],
          comparator: [],
        }),
      ...translate([icon7HighCns],
        "the exploratory survival finding for bevacizumab in the high-risk ICON7 subgroup", {
          premiseClaimId: "ovarian-bev-high-risk",
          premiseSituation: {"cancer": "ovarian", "clinicalStage": ["III", "IV"], "platinumResponse": ["complete-or-partial"], "ovarianGrade": ["high-grade"]},
          outcome: {"endpoint": "overall-survival", "timeOrigin": "randomization"},
          intervention: ["bevacizumab"],
          comparator: [],
        }),
    ],
    "melanoma-io": [
      ...translate([nadinaNeoadjuvantArmEcog],
        "the recurrence-free survival pattern after preoperative treatment in NADINA", {
          premiseClaimId: "mel-nadina-response-adapted",
          premiseSituation: {"cancer": "melanoma", "clinicalStage": ["III"], "phase": ["neoadjuvant"], "melanomaNodalPresentation": ["clinically-detected"], "melanomaPrimary": ["cutaneous", "unknown-primary"]},
          intervention: ["ipilimumab", "nivolumab"],
          comparator: [],
        }, true),
      ...translate([s1801Cns],
        "the event-free survival advantage of starting pembrolizumab before surgery in S1801", {
          premiseClaimId: "mel-s1801-efs",
          premiseSituation: {"cancer": "melanoma", "clinicalStage": ["IV"], "phase": ["neoadjuvant"], "melanomaNodalPresentation": ["clinically-detected"], "melanomaPrimary": ["cutaneous", "unknown-primary"]},
          outcome: {"endpoint": "event-free-survival"},
          intervention: ["pembrolizumab"],
          comparator: ["pembrolizumab"],
        }),
      ...translate([keynote054Ecog],
        "the recurrence-free survival finding for adjuvant pembrolizumab in KEYNOTE-054", {
          premiseClaimId: "mel-adjuvant-pembrolizumab-rfs",
          premiseSituation: {"cancer": "melanoma", "clinicalStage": ["III"], "phase": ["adjuvant-after-primary-surgery"], "melanomaPrimary": ["cutaneous", "unknown-primary"]},
          outcome: {"endpoint": "recurrence-free-survival"},
          intervention: ["pembrolizumab"],
          comparator: [],
        }),
      ...translate([keynote716Ecog],
        "the recurrence-free survival benefit of adjuvant pembrolizumab in KEYNOTE-716", {
          premiseClaimId: "melanoma-kn716-rfs",
          premiseSituation: {"cancer": "melanoma", "clinicalStage": ["II"], "phase": ["adjuvant-after-primary-surgery"], "melanomaPrimary": ["cutaneous"]},
          outcome: {"endpoint": "recurrence-free-survival", "timeOrigin": "randomization"},
          intervention: ["pembrolizumab"],
          comparator: [],
        }),
      ...translate([dreamseqEcog],
        "the survival advantage of starting with immunotherapy in DREAMseq", {
          premiseClaimId: "mel-dreamseq-io-first",
          premiseSituation: {"cancer": "melanoma", "clinicalStage": ["III", "IV"], "phase": ["metastatic-first-line"], "brafV600": ["mutant"], "melanomaPrimary": ["cutaneous", "unknown-primary"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["ipilimumab", "nivolumab"],
          comparator: ["dabrafenib", "trametinib"],
        }),
      ...translate([checkmate067BrafMutantEcog],
        "the descriptive survival comparison of combination therapy and nivolumab alone in BRAF-mutant melanoma in CheckMate-067", {
          premiseClaimId: "mel-nivo-ipi-vs-nivo-braf-mutant",
          premiseSituation: {"cancer": "melanoma", "clinicalStage": ["III", "IV"], "phase": ["metastatic-first-line"], "brafV600": ["mutant"], "melanomaPrimary": ["cutaneous", "unknown-primary"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["ipilimumab", "nivolumab"],
          comparator: ["nivolumab"],
        }, true),
      ...translate([checkmate067BrafMutantEcog],
        "the inconclusive survival comparison of combination therapy and nivolumab alone in CheckMate-067", {
          premiseClaimId: "mel-nivo-ipi-vs-nivo",
          premiseSituation: {"cancer": "melanoma", "clinicalStage": ["III", "IV"], "phase": ["metastatic-first-line"], "melanomaPrimary": ["cutaneous", "unknown-primary"]},
          outcome: {"endpoint": "overall-survival"},
          intervention: ["ipilimumab", "nivolumab"],
          comparator: ["nivolumab"],
        }, true),
      ...translate([secombitEcog, secombitCns, secombitRenal, secombitCardiac],
        "the survival pattern across treatment sequences in SECOMBIT", {
          premiseClaimId: "mel-secombit-sequences",
          premiseSituation: {"cancer": "melanoma", "clinicalStage": ["III", "IV"], "phase": ["metastatic-first-line"], "brafV600": ["mutant"], "melanomaPrimary": ["cutaneous", "unknown-primary"]},
          intervention: [],
          comparator: [],
        }, true),
    ],
    "urothelial-treatment": [
      ...translate([uroNiagaraEcog],
        "the event-free survival benefit of perioperative durvalumab in NIAGARA", {
          premiseClaimId: "uro-niagara-efs",
          premiseSituation: {"cancer": "muscle-invasive-bladder-cancer", "phase": ["neoadjuvant"], "platinumFitness": ["cisplatin"]},
          outcome: {"endpoint": "event-free-survival", "timeOrigin": "randomization"},
          intervention: ["durvalumab", "gemcitabine", "cisplatin"],
          comparator: ["gemcitabine", "cisplatin"],
        }),
      ...translate([uroCm901Ecog],
        "the delay in progression or death with nivolumab added to gemcitabine and cisplatin", {
          premiseClaimId: "uro-cm901-pfs",
          premiseSituation: {"cancer": "urothelial", "phase": ["metastatic-first-line"], "platinumFitness": ["cisplatin"]},
          outcome: {"endpoint": "progression-free-survival", "timeOrigin": "randomization"},
          intervention: ["nivolumab", "gemcitabine", "cisplatin"],
          comparator: ["gemcitabine", "cisplatin"],
        }),
    ],
    "neuroendocrine-treatment": [
      ...translate([netNetter2Cns],
        "the first-line progression-free survival finding for lutetium dotatate in NETTER-2", {
          premiseClaimId: "net-netter2-pfs",
          premiseSituation: {"cancer": "neuroendocrine", "netSetting": ["unresectable-first-line", "metastatic-first-line"], "netPrimary": ["pancreas", "midgut", "hindgut", "other-gastrointestinal"], "netGrade": ["grade-2", "grade-3"], "netKi67": ["10-through-20", "above-20-through-55"], "netSstr": ["positive"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["lutathera", {"kind": "drug", "id": "octreotide-lanreotide", "qualifier": "octreotide LAR"}],
          comparator: [{"kind": "drug", "id": "octreotide-lanreotide", "qualifier": "high-dose octreotide LAR"}],
        }),
      ...translate([netNetter1PrimaryCns],
        "the progression-free survival benefit of lutetium dotatate in NETTER-1", {
          premiseClaimId: "net-netter1-pfs",
          premiseSituation: {"cancer": "neuroendocrine", "netSetting": ["unresectable-progressive", "metastatic-progressive"], "netPrimary": ["midgut"], "netGrade": ["grade-1", "grade-2"], "netSstr": ["positive"], "netPriorOctreotide": ["progressed-on-fixed-dose-octreotide"], "netPriorPrrt": ["no-prrt-after-systemic-treatment"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["lutathera", {"kind": "drug", "id": "octreotide-lanreotide", "qualifier": "octreotide LAR"}],
          comparator: [{"kind": "drug", "id": "octreotide-lanreotide", "qualifier": "high-dose octreotide LAR"}],
        }),
      ...translate([netNetter1PrimaryCns, netNetter1ResponseRenal],
        "the tumour response comparison among evaluable participants in NETTER-1", {
          premiseClaimId: "net-netter1-response",
          premiseSituation: {"cancer": "neuroendocrine", "netSetting": ["unresectable-progressive", "metastatic-progressive"], "netPrimary": ["midgut"], "netGrade": ["grade-1", "grade-2"], "netSstr": ["positive"], "netPriorOctreotide": ["progressed-on-fixed-dose-octreotide"], "netPriorPrrt": ["no-prrt-after-systemic-treatment"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["lutathera", {"kind": "drug", "id": "octreotide-lanreotide", "qualifier": "octreotide LAR"}],
          comparator: [{"kind": "drug", "id": "octreotide-lanreotide", "qualifier": "high-dose octreotide LAR"}],
        }),
      ...translate([netOclurandomCns],
        "the progression-free survival observation for lutetium dotatate in OCLURANDOM", {
          premiseClaimId: "net-oclurandom-dotatate-pfs",
          premiseSituation: {"cancer": "neuroendocrine", "performanceStatus": ["0-1", "2"], "netSetting": ["metastatic-progressive"], "netPrimary": ["pancreas"], "netGrade": ["grade-1", "grade-2", "grade-3"], "netSstr": ["positive"], "netPriorPrrt": ["no-prrt-after-systemic-treatment"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["lutathera"],
          comparator: [],
        }, true),
      ...translate([netCabinetPCns],
        "the progression-free survival benefit of cabozantinib in the pancreatic CABINET cohort", {
          premiseClaimId: "net-cabinet-p-pfs",
          premiseSituation: {"cancer": "neuroendocrine", "netSetting": ["unresectable-progressive", "metastatic-progressive"], "netPrimary": ["pancreas"], "netGrade": ["grade-1", "grade-2", "grade-3"], "netCabinetPrior": ["qualifying-prior-therapy"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["cabozantinib"],
          comparator: [],
        }),
      ...translate([netCabinetPCns],
        "the progression-free survival benefit of cabozantinib in the extrapancreatic CABINET cohort", {
          premiseClaimId: "net-cabinet-ep-pfs",
          premiseSituation: {"cancer": "neuroendocrine", "netSetting": ["unresectable-progressive", "metastatic-progressive"], "netPrimary": ["midgut", "hindgut", "other-gastrointestinal", "lung", "other-extrapancreatic", "unknown-primary"], "netGrade": ["grade-1", "grade-2", "grade-3", "lung-carcinoid"], "netCabinetPrior": ["qualifying-prior-therapy"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["cabozantinib"],
          comparator: [],
        }),
    ],
    "pcnsl-treatment": [
      ...translate([pcnslIelsg20Renal],
        "the complete remission finding for cytarabine added to methotrexate in IELSG20", {
          premiseClaimId: "pcnsl-cytarabine-cr",
          premiseSituation: {"cancer": "primary-cns-lymphoma", "pcnslSetting": ["untreated"], "pcnslAge": ["18-59", "60", "61-64", "65", "66-70", "71-75"]},
          outcome: {"endpoint": "complete-response"},
          intervention: ["methotrexate", "cytarabine"],
          comparator: ["methotrexate"],
        }),
      ...translate([pcnslPrecisRenal],
        "the progression-free survival pattern after consolidation in PRECIS", {
          premiseClaimId: "pcnsl-precis-pfs",
          premiseSituation: {"cancer": "primary-cns-lymphoma", "pcnslSetting": ["consolidation"], "pcnslAge": ["18-59", "60"], "pcnslFitness": ["transplant-fit"], "pcnslInduction": ["r-mbvp-r-ara-c"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["thiotepa", "busulfan", "cyclophosphamide", {"kind": "procedure", "id": "autologous-stem-cell-transplant"}],
          comparator: [{"kind": "radiotherapy", "id": "whole-brain-radiotherapy", "qualifier": "40 Gy"}],
        }, true),
      ...translate([pcnslAllianceRenal],
        "the progression-free survival comparison from randomisation in Alliance-51101", {
          premiseClaimId: "pcnsl-alliance-pfs",
          premiseSituation: {"cancer": "primary-cns-lymphoma", "pcnslSetting": ["consolidation"], "pcnslAge": ["18-59", "60", "61-64", "65", "66-70", "71-75"], "pcnslFitness": ["transplant-fit"], "pcnslInduction": ["mtr-ara-c"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["carmustine", "thiotepa", {"kind": "procedure", "id": "autologous-stem-cell-transplant"}],
          comparator: ["etoposide", "cytarabine"],
        }),
      ...translate([pcnslAllianceRenal],
        "the progression-free survival pattern among consolidation completers in Alliance-51101", {
          premiseClaimId: "pcnsl-alliance-landmark",
          premiseSituation: {"cancer": "primary-cns-lymphoma", "pcnslSetting": ["consolidation"], "pcnslAge": ["18-59", "60", "61-64", "65", "66-70", "71-75"], "pcnslFitness": ["transplant-fit"], "pcnslInduction": ["mtr-ara-c"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["carmustine", "thiotepa", {"kind": "procedure", "id": "autologous-stem-cell-transplant"}],
          comparator: ["etoposide", "cytarabine"],
        }, true),
    ],
    "kaposi-sarcoma-treatment": [
      ...translate([ksDelyonEcog],
        "the response to pembrolizumab observed in classic or endemic Kaposi sarcoma", {
          premiseClaimId: "ks-delyon-orr",
          premiseSituation: {"cancer": "kaposi-sarcoma", "ksType": ["classic", "endemic"], "ksExtent": ["extensive"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["pembrolizumab"],
          comparator: [],
        }, true),
    ],
    "penile-cancer": [
      ...translate([psccHerculesEfficacyEcog],
        "the tumour response observed in the HERCULES efficacy group", {
          premiseClaimId: "pscc-hercules-response",
          premiseSituation: {"cancer": "penile", "penileHistology": ["squamous"], "penileSetting": ["unresectable", "metastatic"], "penilePrior": ["none"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["pembrolizumab", "fluorouracil"],
          comparator: [],
        }, true),
      ...translate([psccHerculesEfficacyEcog],
        "the progression-free survival observation in HERCULES", {
          premiseClaimId: "pscc-hercules-pfs",
          premiseSituation: {"cancer": "penile", "penileHistology": ["squamous"], "penileSetting": ["unresectable", "metastatic"], "penilePrior": ["none"]},
          outcome: {"endpoint": "progression-free-survival"},
          intervention: ["pembrolizumab", "fluorouracil"],
          comparator: [],
        }, true),
      ...translate([psccOrpheusEcog, psccOrpheusCns],
        "the partial response finding for retifanlimab in ORPHEUS", {
          premiseClaimId: "pscc-orpheus-response",
          premiseSituation: {"cancer": "penile", "penileHistology": ["squamous"], "penileSetting": ["unresectable", "metastatic"], "penilePrior": ["none", "platinum"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["retifanlimab"],
          comparator: [],
        }, true),
      ...translate([psccPericlesEvaluableEcog, psccPericlesEvaluableCns],
        "the response finding for atezolizumab with or without radiotherapy in PERICLES", {
          premiseClaimId: "pscc-pericles-response",
          premiseSituation: {"cancer": "penile", "penileHistology": ["squamous"], "penileSetting": ["unresectable", "metastatic"], "penilePrior": ["none", "platinum"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["atezolizumab", {"kind": "strategy", "id": "selective-radiotherapy"}],
          comparator: [],
        }, true),
      ...translate([psccBasketMsiEcog, psccBasketMsiCns, psccBasketMsiRenal],
        "the individual response to pembrolizumab reported in MSI-high penile cancer", {
          premiseClaimId: "pscc-basket",
          premiseSituation: {"cancer": "penile", "penileHistology": ["squamous"], "penileSetting": ["unresectable", "metastatic"], "penilePrior": ["platinum"], "penileMarker": ["msi-high-or-dmmr"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["pembrolizumab"],
          comparator: [],
        }, true),
    ],
    "vulvar-cancer": [
      ...translate([vulKeynote158Ecog],
        "the tumour response finding for pembrolizumab in previously treated vulvar cancer", {
          premiseClaimId: "vul-kn158-orr",
          premiseSituation: {"cancer": "vulvar", "vulvarHistology": ["squamous"], "vulvarSetting": ["recurrent-or-metastatic"], "vulvarPriorDrugTreatment": ["previous-drug-treatment"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["pembrolizumab"],
          comparator: [],
        }, true),
      ...translate([vulKeynote158Ecog],
        "the descriptive response pattern across PD-L1 groups in vulvar cancer in KEYNOTE-158", {
          premiseClaimId: "vul-kn158-pdl1",
          premiseSituation: {"cancer": "vulvar", "vulvarHistology": ["squamous"], "vulvarSetting": ["recurrent-or-metastatic"], "vulvarPriorDrugTreatment": ["previous-drug-treatment"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["pembrolizumab"],
          comparator: [],
        }, true),
      ...translate([vulCheckmateVvEcog],
        "the response finding for nivolumab in the small vaginal and vulvar cancer cohort", {
          premiseClaimId: "vul-cm358-orr",
          premiseSituation: {"cancer": "vulvar", "vulvarHistology": ["squamous"], "vulvarSetting": ["recurrent-or-metastatic"]},
          outcome: {"endpoint": "objective-response"},
          intervention: ["nivolumab"],
          comparator: [],
        }, true),
    ],
  },
});
