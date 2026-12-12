import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

/** Wave 23. Registry criteria apply at study entry unless a later step is named.
 * CNS leukaemia and primary brain tumours are distinct from brain metastases.
 * Form maxima of 100 and 120 without a corresponding protocol limit are omitted.
 */
export const envelopesWave23MyeloidCnsSarcoma: Wave16Envelope[] = [
  {
    cohortId: "aml-viale-a", nctId: "NCT02993523",
    ageMin: 18, renalMinCrCl: 30,
    enrolled: {},
    notes: {
      renalMinCrCl: "The renal criterion specifies Cockcroft Gault or a timed urine collection. The separate comorbidity range describes fitness for induction.",
    },
    unverified: {
      ecogMax: "The ECOG ceiling was 2 from age 75 and 3 at ages 18 to 74. A single ceiling would misstate eligibility.",
      cns: "Active CNS disease was excluded. The registry does not define eligibility after treatment.",
    },
    sources: [
      registry("NCT02993523", "inclusion", ["ageMin"], "Participant must be >= 18 years of age."),
      registry("NCT02993523", "inclusion", ["unverified.ecogMax"], "0 to 2 for Participants >= 75 years of age or"),
      registry("NCT02993523", "inclusion", ["unverified.ecogMax"], "0 to 3 for Participants >= 18 to 74 years of age."),
      registry("NCT02993523", "inclusion", ["renalMinCrCl"], "Participant must have adequate renal function as demonstrated by a creatinine >= 30 mL/min; calculated by the Cockcroft Gault formula or measured by 24 hours urine collection."),
      registry("NCT02993523", "exclusion", ["unverified.cns"], "Participant has known active central nervous system (CNS) involvement with AML."),
    ],
  },
  {
    cohortId: "aml-agile", nctId: "NCT03173248",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "The exclusion concerns known CNS leukaemia or symptoms suggesting active disease.",
    },
    sources: [
      registry("NCT03173248", "inclusion", ["ageMin"], "Be ≥ 18 years of age and meet at least 1 of the following criteria defining ineligibility for intensive induction chemotherapy (IC)"),
      registry("NCT03173248", "inclusion", ["ecogMax"], "Have an ECOG PS score of 0 to 2."),
      registry("NCT03173248", "exclusion", ["cns"], "Have clinical symptoms suggestive of active central nervous system (CNS) leukemia or known CNS leukemia."),
    ],
  },
  {
    cohortId: "aml-ratify", nctId: "NCT00651261",
    ageMin: 18, ageMax: 59,
    enrolled: {},
    notes: {
      ageMax: "The protocol requires age under 60. The registry reports the maximum in completed years.",
    },
    unverified: {
      ecogMax: "The registry does not give an ECOG or WHO performance limit.",
      cns: "The exclusion depends on blasts in cerebrospinal fluid, which the brain metastasis categories cannot capture.",
    },
    sources: [
      registry("NCT00651261", "inclusion", ["ageMin", "notes.ageMax"], "Age ≥ 18 and < 60 years"),
      registry("NCT00651261", "inclusion", ["ageMax"], "59 Years", "maximum age field"),
      registry("NCT00651261", "inclusion", ["unverified.cns"], "Patients whose CSF is positive for AML blasts are not eligible."),
    ],
  },
  {
    cohortId: "aml-quazar", nctId: "NCT01757535",
    ageMin: 55, ecogMax: 3, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "The exclusion concerns proven CNS leukaemia.",
    },
    sources: [
      registry("NCT01757535", "inclusion", ["ageMin"], "Male or female participants ≥ 55 years of age"),
      registry("NCT01757535", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status - 0, 1, 2, 3"),
      registry("NCT01757535", "exclusion", ["cns"], "Proven central nervous system (CNS) leukemia"),
    ],
  },
  {
    cohortId: "aml-admiral", nctId: "NCT02421939",
    ageMin: 18, ecogMax: 2,
    qtcFMaxMs: { male: 450, female: 450, exclusive: false },
    enrolled: {},
    unverified: {
      renalMinCrCl: "The alternative to serum creatinine uses estimated glomerular filtration rate.",
      lvefMin: "The ejection fraction exception concerns severe heart failure. It is not a general entry threshold.",
      cns: "Active CNS disease was excluded. The registry does not define eligibility after treatment.",
    },
    sources: [
      registry("NCT02421939", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02421939", "inclusion", ["ecogMax"], "Participant has an Eastern Cooperative Oncology Group (ECOG) performance status ≤ 2."),
      registry("NCT02421939", "inclusion", ["unverified.renalMinCrCl"], "Serum creatinine ≤ 1.5 x ULN or an estimated glomerular filtration rate of > 50 mL/min as calculated by the Modification of Diet in Renal Disease equation."),
      registry("NCT02421939", "exclusion", ["unverified.cns"], "Participant has clinically active central nervous system leukemia."),
      registry("NCT02421939", "exclusion", ["unverified.lvefMin"], "Participant has congestive heart failure New York Heart Association (NYHA) class 3 or 4, or Participant with a history of congestive heart failure NYHA class 3 or 4 in the past, unless a screening echocardiogram performed within 3 months prior to study entry results in a left ventricular ejection fraction that is ≥ 45%."),
      registry("NCT02421939", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Participants with mean of triplicate Fridericia-corrected QT interval (QTcF) > 450 ms at Screening based on central reading."),
    ],
  },
  {
    cohortId: "all-e1910", nctId: "NCT02003222",
    ageMin: 30, ecogMax: 3, ageMax: 70,
    enrolled: {},
    notes: {
      ecogMax: "The entry ceiling was 3. Intensification and randomisation required 0 to 2.",
    },
    unverified: {
      lvefMin: "The cardiac criterion allows several alternatives to resting ejection fraction.",
      cns: "The requirement for negative cerebrospinal fluid applies before intensification, after entry.",
    },
    sources: [
      registry("NCT02003222", "inclusion", ["ageMin", "ageMax"], "Age >= 30 years and =< 70 years"),
      registry("NCT02003222", "inclusion", ["ecogMax"], "ECOG performance score 0-3"),
      registry("NCT02003222", "inclusion", ["notes.ecogMax"], "ECOG performance status 0-2"),
      registry("NCT02003222", "inclusion", ["unverified.cns"], "Patient must be CNS (cerebrospinal fluid [CSF]) negative for leukemia"),
      registry("NCT02003222", "inclusion", ["notes.ecogMax"], "Patients must have an ECOG performance status of 0-2"),
      registry("NCT02003222", "inclusion", ["unverified.lvefMin"], "Patient must have a normal cardiac ejection fraction by pretreatment multigated acquisition scan (MUGA) or echocardiogram within 4 weeks prior to registration (resting ejection fraction >= 40% or >= 5% increase with exercise), shortening fraction by echocardiogram >= 24%, or to within the normal range of values for the institution"),
    ],
  },
  {
    cohortId: "all-phallcon", nctId: "NCT03589326",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The exclusion concerns clinical manifestations of CNS involvement. The registry does not specify a rule for treated disease.",
    },
    sources: [
      registry("NCT03589326", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03589326", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of <=2."),
      registry("NCT03589326", "exclusion", ["unverified.cns"], "Clinical manifestations of CNS or extramedullary involvement with ALL other than lymphadenopathy or hepatosplenomegaly."),
    ],
  },
  {
    cohortId: "all-tower", nctId: "NCT02013167",
    ageMin: 18, ecogMax: 2, cns: "excluded", renalMinCrCl: 60,
    enrolled: {},
    sources: [
      registry("NCT02013167", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02013167", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status ≤ 2"),
      registry("NCT02013167", "exclusion", ["cns"], "Current relevant central nervous system (CNS) pathology or known or suspected CNS involvement"),
      registry("NCT02013167", "exclusion", ["renalMinCrCl"], "Abnormal laboratory values (alanine or aspartate transaminase [ALT or AST] or alkaline phosphatase [ALP] ≥ 5 × upper limit of normal [ULN]; total bilirubin or creatinine ≥ 1.5 × ULN), or calculated creatinine clearance < 60 mL/min."),
    ],
  },
  {
    cohortId: "all-inovate", nctId: "NCT01564784",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry does not give an ECOG or WHO performance limit.",
      cns: "Active CNS disease was excluded. The registry does not define eligibility after treatment.",
    },
    sources: [
      registry("NCT01564784", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01564784", "exclusion", ["unverified.cns"], "Active Central Nervous System [CNS] disease"),
    ],
  },
  {
    cohortId: "mpn-comfort-1-itt", nctId: "NCT00952289",
    ageMin: 18, ecogMax: 3,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS disease rule.",
    },
    sources: [
      registry("NCT00952289", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00952289", "inclusion", ["ecogMax"], "Subjects with an Eastern Cooperative Oncology Group (ECOG) performance status of 0, 1, 2 or 3"),
    ],
  },
  {
    cohortId: "mpn-simplify-1-itt", nctId: "NCT01969838",
    ageMin: 18, renalMinCrCl: 45,
    enrolled: {},
    unverified: {
      ecogMax: "The registry does not give an ECOG or WHO performance limit.",
      cns: "The registry gives no specific CNS disease rule.",
    },
    sources: [
      registry("NCT01969838", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01969838", "inclusion", ["renalMinCrCl"], "Calculated creatinine clearance (CrCL) of ≥ 45 mL/min"),
    ],
  },
  {
    cohortId: "mpn-momentum-itt", nctId: "NCT04173494",
    ageMin: 18, renalMinCrCl: 30,
    enrolled: {},
    unverified: {
      qtcFMaxMs: "The QTcF exclusion has an exception for bundle branch block.",
      ecogMax: "The registry does not give an ECOG or WHO performance limit.",
      cns: "The registry gives no specific CNS disease rule.",
    },
    sources: [
      registry("NCT04173494", "inclusion", ["ageMin"], "Age >= 18 years."),
      registry("NCT04173494", "inclusion", ["renalMinCrCl"], "Calculated creatinine clearance (CCr) >= 30 milliliter per minute (mL/min) according to Cockcroft-Gault."),
      registry("NCT04173494", "exclusion", ["unverified.qtcFMaxMs"], "QT Interval Corrected Using Fridericia's Formula (QTcF) interval > 500 millisecond (msec), unless attributed to bundle branch block."),
    ],
  },
  {
    cohortId: "mpn-response-itt", nctId: "NCT01243944",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS disease rule.",
    },
    sources: [
      registry("NCT01243944", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01243944", "inclusion", ["ecogMax"], "Participants with an Eastern Cooperative Oncology Group (ECOG) performance status of 0, 1 or 2"),
    ],
  },
  {
    cohortId: "cml-enestnd", nctId: "NCT00471497",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry does not give an ECOG or WHO performance limit.",
      cns: "The registry gives no specific CNS disease rule.",
    },
    sources: [
      registry("NCT00471497", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "cml-ascembl", nctId: "NCT03106779",
    ageMin: 18, cns: "excluded",
    qtcFMaxMs: { male: 450, female: 460, exclusive: true },
    enrolled: {},
    notes: {
      cns: "The screening rule excludes extramedullary leukaemia apart from enlargement of the liver or spleen.",
    },
    unverified: {
      ecogMax: "The registry does not give an ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT03106779", "inclusion", ["ageMin"], "Male or female patients with a diagnosis of CML-CP ≥ 18 years of age"),
      registry("NCT03106779", "inclusion", ["cns"], "No evidence of extramedullary leukemic involvement, with the exception of hepatosplenomegaly"),
      registry("NCT03106779", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QTcF at screening ≥450 msec (male patients), ≥460 msec (female patients)"),
    ],
  },
  {
    cohortId: "gbm-stupp", nctId: "NCT00006353",
    ageMin: 18, ecogMax: 2, ageMax: 70,
    enrolled: {},
    unverified: {
      cns: "This is a primary brain tumour. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00006353", "inclusion", ["ageMin", "ageMax", "ecogMax"], "Age: 18 to 70 Performance status: WHO 0-2"),
    ],
  },
  {
    cohortId: "gbm-perry", nctId: "NCT00482677",
    ageMin: 65, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "This is a primary brain tumour. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00482677", "inclusion", ["ageMin"], "65 Years", "minimum age field"),
      registry("NCT00482677", "inclusion", ["ecogMax"], "ECOG performance status 0-2"),
    ],
  },
  {
    cohortId: "gbm-ef", nctId: "NCT00916409",
    kpsMin: 70,
    enrolled: {},
    unverified: {
      ageMin: "The minimum age field says 18 but the eligibility text requires age over 18.",
      ecogMax: "The registry uses Karnofsky performance status.",
      cns: "This is a primary brain tumour. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00916409", "inclusion", ["unverified.ageMin"], "18 Years", "minimum age field"),
      registry("NCT00916409", "inclusion", ["unverified.ageMin"], "> 18 years of age."),
      registry("NCT00916409", "inclusion", ["kpsMin"], "Karnofsky scale ≥ 70"),
    ],
  },
  {
    cohortId: "gist-ssg", nctId: "NCT00116935",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "The trial excluded metastatic GIST at any site.",
    },
    sources: [
      registry("NCT00116935", "inclusion", ["ageMin"], "Age 18 or older"),
      registry("NCT00116935", "inclusion", ["ecogMax"], "Performance status 0, 1, or 2 (ECOG)"),
      registry("NCT00116935", "exclusion", ["cns"], "Inoperable or metastatic GIST"),
    ],
  },
  {
    cohortId: "gist-invictus", nctId: "NCT03353753",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 50, renalSerumCreatinineAlternative: "Serum creatinine ≤1.5 x ULN", lvefMin: 50,
    qtcFMaxMs: { male: 450, female: 470, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "Active CNS disease was excluded. The registry does not define eligibility after treatment.",
    },
    sources: [
      registry("NCT03353753", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03353753", "inclusion", ["ecogMax"], "ECOG PS of 0 to 2 at screening."),
      registry("NCT03353753", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine ≤1.5 x ULN or creatinine clearance ≥50 mL/min based on either urine collection or Cockcroft Gault estimation."),
      registry("NCT03353753", "exclusion", ["unverified.cns"], "Patient has known active central nervous system metastases."),
      registry("NCT03353753", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "12-lead electrocardiogram (ECG) demonstrating QT interval corrected by Fridericia's formula >450 ms in males or >470 ms in females at screening or history of long QT interval corrected syndrome."),
      registry("NCT03353753", "exclusion", ["lvefMin"], "Left ventricular ejection fraction (LVEF) <50% at screening."),
    ],
  },
  {
    cohortId: "sts-palette", nctId: "NCT00753688",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The minimum age field says 18 but the eligibility text requires age over 18.",
    },
    sources: [
      registry("NCT00753688", "inclusion", ["unverified.ageMin"], "18 Years", "minimum age field"),
      registry("NCT00753688", "inclusion", ["unverified.ageMin"], "Age > 18 years"),
      registry("NCT00753688", "inclusion", ["ecogMax"], "WHO PS 0-1;"),
      registry("NCT00753688", "inclusion", ["cns"], "No leptomeningeal or brain metastases, normal bone marrow, liver, renal and cardiac functions;"),
    ],
  },
  {
    cohortId: "net-clarinet", nctId: "NCT00353496",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry does not give an ECOG or WHO performance limit.",
      cns: "The registry gives no specific CNS disease rule.",
    },
    sources: [
      registry("NCT00353496", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "net-netter1", nctId: "NCT01578239",
    ageMin: 18, kpsMin: 60, cns: "treated-stable-only", renalMinCrCl: 50,
    enrolled: {},
    notes: {
      cns: "Treatment and stability for at least 24 weeks were required, with a contrast head CT before randomisation.",
      renalMinCrCl: "Serum creatinine was a separate exclusion. The registry describes confirmatory measurement of clearance or filtration rate.",
    },
    unverified: {
      ecogMax: "The registry uses Karnofsky performance status.",
    },
    sources: [
      registry("NCT01578239", "inclusion", ["ageMin"], "Patients ≥18 years of age."),
      registry("NCT01578239", "inclusion", ["kpsMin"], "Karnofsky Performance Score (KPS)>=60."),
      registry("NCT01578239", "exclusion", ["renalMinCrCl"], "Either serum creatinine >150 µmol/L (>1.7 mg/dL), or creatinine clearance <50 mL/min calculated by the Cockroft Gault method, eventually confirmed by measured creatinine clearance (or measured glomerular filtration rate (GFR) using plasma clearance methods, not gamma camera-based) <50 mL/min (the measured creatinine clearance / GFR is required only as confirmatory exam)."),
      registry("NCT01578239", "exclusion", ["cns"], "Known brain metastases, unless these metastases have been treated and stabilized for at least 24 weeks, prior to enrollment in the study. Patients with a history of brain metastases must have a head CT with contrast to document stable disease prior to randomization in the study."),
    ],
  },
  {
    cohortId: "net-cabinet", nctId: "NCT03375320",
    ageMin: 18, ecogMax: 2, cns: "treated-stable-only", renalMinCrCl: 45, renalSerumCreatinineAlternative: "Creatinine =< 1.5 mg/dL",
    qtcFMaxMs: { male: 500, female: 500, exclusive: false },
    enrolled: {},
    notes: {
      cns: "Treated, stable disease required at least 4 weeks off steroid support before registration.",
    },
    sources: [
      registry("NCT03375320", "inclusion", ["ageMin"], "Age >= 18 years"),
      registry("NCT03375320", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status: 0-2"),
      registry("NCT03375320", "inclusion", ["cns"], "No brain metastases or cranial epidural disease unless adequately treated, stable, and off steroid support for at least 4 weeks prior to registration"),
      registry("NCT03375320", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Creatinine =< 1.5 mg/dL OR creatinine clearance >= 45 mL/min"),
      registry("NCT03375320", "inclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QT interval corrected for heart rate using Fridericia's formula (QTcF) =< 500 msec"),
    ],
  },
  {
    cohortId: "ks-a5264-itt", nctId: "NCT01352117",
    ageMin: 18, kpsMin: 60,
    enrolled: {},
    notes: {
      kpsMin: "The entry threshold applies to step 1. Step 2 allowed a lower score.",
    },
    unverified: {
      ecogMax: "The registry uses Karnofsky performance status.",
      cns: "The registry gives no specific CNS disease rule.",
    },
    sources: [
      registry("NCT01352117", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01352117", "inclusion", ["kpsMin"], "Karnofsky performance score >= 60 within 30 days prior to entry."),
      registry("NCT01352117", "inclusion", ["notes.kpsMin"], "Karnofsky Performance Score >= 50."),
    ],
  },
  {
    cohortId: "ks-a5263-etoposide", nctId: "NCT01435018",
    ageMin: 18, kpsMin: 60,
    enrolled: {},
    notes: {
      kpsMin: "The entry threshold applies to step 1. Step 2 allowed a lower score.",
    },
    unverified: {
      ecogMax: "The registry uses Karnofsky performance status.",
      cns: "The registry gives no specific CNS disease rule.",
    },
    sources: [
      registry("NCT01435018", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01435018", "inclusion", ["kpsMin"], "Karnofsky performance status >= 60 within 28 days prior to entry."),
      registry("NCT01435018", "inclusion", ["notes.kpsMin"], "Karnofsky performance status >=50 within 28 days prior to Step 2"),
    ],
  },
];
