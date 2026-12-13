import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

/** ClinicalTrials.gov v2, 12 December 2026. Quotes retain the eligibilityCriteria
 * text and Markdown escapes. Separate age fields are labelled explicitly.
 * Keep alternative tests, age at diagnosis and limits in months in their original terms.
 */
export const envelopesWave26Closure: Wave16Envelope[] = [
  // Cancer of unknown primary and penile cancer
  {
    cohortId: "cup-fudan", nctId: "NCT03278600",
    ecogMax: 2,
    enrolled: {},
    notes: {
      organFunction: "The registry requires adequate organ function without giving numerical limits.",
    },
    unverified: {
      cns: "The exclusion covers symptomatic brain metastases. It gives no treatment or stability conditions.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03278600", "inclusion", ["ecogMax", "notes.organFunction"], "Eastern Cooperative Oncology Group performance status of 0 to 2; no previous systemic therapy; measurable or evaluable disease (RECIST); and adequate organ function."),
      registry("NCT03278600", "exclusion", ["unverified.cns"], "carcinoma limited to single site which can be potentially cured by surgery of radiotherapy.patients with symptomatic brain metastases, active clinical severe infection"),
    ],
  },
  // The all-treated HERCULES parent already carries its own ECOG quotation.
  {
    cohortId: "pscc-hercules-efficacy", nctId: "NCT04224740",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    notes: {
      organFunction: "The eligibility text refers to a separate table for organ function limits.",
      leptomeningeal: "The protocol excluded carcinomatous meningitis.",
    },
    unverified: {
      cns: "The exclusion specifies known symptomatic uncontrolled CNS metastases. It gives no general rule for other brain metastases.",
    },
    sources: [
      registry("NCT04224740", "inclusion", ["ageMin"], "Male participants who are at least 18 years of age on the day of signing informed consent will be enrolled in this study."),
      registry("NCT04224740", "inclusion", ["ecogMax"], "Have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1. Evaluation of ECOG is to be performed within 7 days prior to the date of enrollment."),
      registry("NCT04224740", "inclusion", ["notes.organFunction"], "Have adequate organ function (see Table 1). Specimens must be collected within 10 days prior to the start of study treatment."),
      registry("NCT04224740", "exclusion", ["unverified.cns", "notes.leptomeningeal"], "Has known symptomatic uncontrolled CNS metastases and/or carcinomatous meningitis."),
    ],
  },

  // Neuroblastoma
  {
    cohortId: "nbl-infants", nctId: "NCT00445718",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMax: "The limit is in months when the mass was first identified.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG limit.",
    },
    sources: [
      registry("NCT00445718", "inclusion", ["cns"], "Disease limited to the adrenal gland"),
      registry("NCT00445718", "inclusion", ["cns"], "No evidence of positive contralateral or ipsilateral lymph nodes or other spread outside the adrenal gland by CT scan or MRI"),
      registry("NCT00445718", "inclusion", ["unverified.ageMax"], "No more than 6 months of age on the date the mass is first identified"),
    ],
  },
  {
    cohortId: "nbl-p9641", nctId: "NCT00003119",
    ageMax: 20,
    enrolled: {},
    notes: {
      disease: "The study required histologically proven low-risk neuroblastoma and excluded ganglioneuroma.",
      age: "The registry maximumAge field says “21 Years”, but the study-wide eligibility rule says “Under 21”. That makes 20 the oldest eligible age in completed years. The stage 2A or 2B criteria also name age 20.",
    },
    unverified: {
      renalMinCrCl: "The renal test was creatinine relative to normal.",
      lvefMin: "Shortening fraction and ejection fraction were alternatives.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00003119", "inclusion", ["notes.disease"], "Histologically proven low-risk neuroblastoma (excluding ganglioneuroma)"),
      registry("NCT00003119", "inclusion", ["ageMax", "notes.age"], "Age:\n\n* Under 21"),
      registry("NCT00003119", "inclusion", ["ageMax"], "INSS stage 2A or 2B tumor with nonamplified MYCN with any Shimada histology in patients ages 1 to 20 years"),
      registry("NCT00003119", "inclusion", ["notes.age"], "21 Years", "maximum age field"),
      registry("NCT00003119", "inclusion", ["unverified.ecogMax"], "Performance status:\n\n* Not specified"),
      registry("NCT00003119", "inclusion", ["unverified.renalMinCrCl"], "Creatinine less than 1.5 times normal"),
      registry("NCT00003119", "inclusion", ["unverified.lvefMin"], "Shortening fraction greater than 27% by echocardiogram OR\n* Ejection fraction greater than 47% by radionuclide angiogram"),
    ],
  },
  {
    cohortId: "nbl-anbl0531", nctId: "NCT00499616",
    enrolled: {},
    notes: {
      disease: "The study required newly diagnosed intermediate-risk disease.",
    },
    unverified: {
      ageMax: "Age limits varied by stage and tumour biology. Some groups had limits in days.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00499616", "inclusion", ["notes.disease"], "Histologically confirmed neuroblastoma, ganglioneuroblastoma, or ganglioneuroma/maturing subtype\n\n  * Newly diagnosed disease\n  * Intermediate-risk disease"),
      registry("NCT00499616", "inclusion", ["unverified.ageMax"], "International Neuroblastoma Staging System (INSS) stage 2A/2B; \\< 50% resected or biopsy only; ≤ 12 years of age; MYCN-not amplified (NA); any histology and ploidy; normal 1p and 11q"),
      registry("NCT00499616", "inclusion", ["unverified.ageMax"], "INSS stage 3; age 365 to \\< 547 days; MYCN-NA; UH; any ploidy; any 1p and 11q"),
      registry("NCT00499616", "inclusion", ["unverified.ageMax"], "INSS stage 4; age 365 to \\< 547 days; MYCN-NA; FH; DI \\> 1; any 1p and 11q"),
    ],
  },
  {
    cohortId: "nbl-eligible", nctId: "NCT00567567",
    enrolled: {},
    notes: {
      hepatic: "The protocol limited liver enzyme levels relative to the upper limit for age.",
    },
    unverified: {
      ageMin: "Some groups qualified regardless of age. Other age rules depended on stage and tumour biology.",
      renalMinCrCl: "The clearance comparison sign appears as a question mark. The protocol also allowed other renal tests.",
      lvefMin: "Shortening fraction was an alternative to left ventricular ejection fraction.",
      ecogMax: "The eligibility text gives no ECOG limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00567567", "inclusion", ["unverified.ageMin"], "Patients with newly diagnosed neuroblastoma with International Neuroblastoma Staging System (INSS) stage 4 disease are eligible with the following:\n\n    * MYCN amplification (i.e., greater than four-fold increase in MYCN signals as compared to reference signals), regardless of age or additional biologic features\n    * Age \\> 18 months (i.e., \\> 547 days) regardless of biologic features\n    * Age 12-18 months (i.e., 365-547 days) with none of the following three favorable biologic features (i.e., non-amplified MYCN, favorable pathology, and deoxyribonucleic acid \\[DNA\\] index \\> 1)"),
      registry("NCT00567567", "inclusion", ["unverified.renalMinCrCl"], "Creatinine clearance or radioisotope glomerular filtration rate ? 70mL/min OR serum creatinine based on age/gender as follows:"),
      registry("NCT00567567", "inclusion", ["notes.hepatic"], "Aspartate aminotransferase (AST) or alanine aminotransferase (ALT) \\< 10 times ULN for age"),
      registry("NCT00567567", "inclusion", ["unverified.lvefMin"], "Shortening fraction \\>= 27% by echocardiogram (ECHO) OR left ventricular ejection fraction (LVEF) \\>= 50% by radionuclide angiogram"),
    ],
  },
  {
    cohortId: "nbl-anbl0032", nctId: "NCT00026312",
    ageMax: 30, kpsMin: 50,
    enrolled: {},
    unverified: {
      ecogMax: "The trial used Lansky or Karnofsky scores.",
      renalMinCrCl: "The clearance threshold was indexed to body surface area. GFR or serum creatinine could also qualify.",
      lvefMin: "Ejection fraction applied only if shortening fraction was abnormal.",
      cns: "The protocol addresses seizures and CNS toxicity without giving a brain metastasis rule.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT00026312", "inclusion", ["ageMax"], "30 Years", "maximum age field"),
      registry("NCT00026312", "inclusion", ["kpsMin", "unverified.ecogMax"], "Patients must have a Lansky or Karnofsky performance scale score of \\>= 50% and patients must have a life expectancy of \\>= 2 months"),
      registry("NCT00026312", "inclusion", ["unverified.renalMinCrCl"], "Creatinine clearance or radioisotope glomerular filtration rate (GFR) \\>= 70 mL/min/1.73 m\\^2 or a serum creatinine based on age/gender as follows:"),
      registry("NCT00026312", "inclusion", ["unverified.lvefMin"], "Shortening fraction of \\>= 27% by echocardiogram, or if shortening fraction abnormal, ejection fraction of \\>= 55% by gated radionuclide study or echocardiogram; note: the echocardiogram or gated radionuclide study must be performed within 4 weeks prior to enrollment"),
      registry("NCT00026312", "inclusion", ["unverified.cns"], "Patients with seizure disorder may be enrolled if on anticonvulsants and well-controlled; central nervous system (CNS) toxicity \\< grade 2"),
    ],
  },
  {
    cohortId: "nbl-matched", nctId: "NCT02395666",
    enrolled: {},
    notes: {
      disease: "The study required remission for eflornithine recipients. The matched comparison also includes external controls.",
    },
    unverified: {
      ageMin: "The age range refers to diagnosis.",
      ageMax: "The upper limit applies at diagnosis.",
      ecogMax: "The protocol gives a Lansky exclusion only.",
      renalMinCrCl: "The protocol refers to serum creatinine by age and sex.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02395666", "inclusion", ["unverified.ageMin", "unverified.ageMax"], "Age: 0-21 years at the time of diagnosis."),
      registry("NCT02395666", "inclusion", ["notes.disease"], "Disease Status: Neuroblastoma that is in remission"),
      registry("NCT02395666", "inclusion", ["unverified.renalMinCrCl"], "Serum creatinine based on age/gender"),
      registry("NCT02395666", "exclusion", ["unverified.ecogMax"], "Lansky score \\< 60%"),
    ],
  },

  // Brain tumours and hepatoblastoma
  {
    cohortId: "p79-bt11", nctId: "NCT00003459",
    kpsMin: 60,
    enrolled: {},
    unverified: {
      ageMin: "The lower age limit is in months.",
      ecogMax: "The protocol used Karnofsky scores.",
      cns: "The study required a primary brain stem glioma.",
      renalMinCrCl: "The protocol specifies creatinine concentration and tolerance of sodium.",
      lvefMin: "The cardiac exclusions give no ejection fraction threshold.",
    },
    sources: [
      registry("NCT00003459", "inclusion", ["unverified.cns"], "Histologically confirmed (except if medically contraindicated) brain stem glioma that is unlikely to respond to existing therapy and for which no curative therapy exists."),
      registry("NCT00003459", "inclusion", ["unverified.ageMin"], "6 months or greater"),
      registry("NCT00003459", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky 60-100%"),
      registry("NCT00003459", "inclusion", ["unverified.renalMinCrCl"], "Creatinine no greater than 2.5 mg/dL\n* No history of renal conditions that contraindicate high dosages of sodium"),
      registry("NCT00003459", "inclusion", ["unverified.lvefMin"], "No severe heart disease\n* No uncontrolled hypertension\n* No history of congestive heart failure\n* No other cardiovascular conditions that contraindicate high dosages of sodium"),
    ],
  },
  {
    cohortId: "p86-cre", nctId: "NCT01393912",
    ageMax: 21, kpsMin: 40,
    enrolled: {},
    notes: {
      kpsMin: "Karnofsky applied above age 16. Younger participants and those aged 16 used Lansky.",
    },
    unverified: {
      ageMin: "The minimum age is in months.",
      ecogMax: "The protocol specified age-dependent performance scales.",
      renalMinCrCl: "Either age-based serum creatinine or an indexed GFR could qualify.",
      cns: "The study concerns primary gliomas and excludes metastases outside the CNS.",
    },
    sources: [
      registry("NCT01393912", "inclusion", ["unverified.ageMin", "ageMax"], "Age must be ≥ 18 months and \\< or equal to 21 years"),
      registry("NCT01393912", "inclusion", ["kpsMin", "notes.kpsMin", "unverified.ecogMax"], "Lansky (for research participants ≤ 16 years) or Karnofsky (for research participants \\> 16 years) performance score ≥ 40 at the time of study enrollment"),
      registry("NCT01393912", "inclusion", ["unverified.renalMinCrCl"], "Renal: Normal serum creatinine concentration based on age as shown below or glomerular filtration rate (GFR) \\> 70 ml/min/1.73m\\^2"),
      registry("NCT01393912", "inclusion", ["unverified.cns"], "Diagnosis of DIPG or high-grade glioma originating from the brainstem."),
      registry("NCT01393912", "exclusion", ["unverified.cns"], "Metastatic disease outside the CNS."),
    ],
  },
  {
    cohortId: "p86-ind", nctId: "NCT02502708",
    ageMin: 3, ageMax: 21,
    enrolled: {},
    notes: {
      cardiac: "The protocol gives a QTc exclusion without naming the correction formula.",
    },
    unverified: {
      kpsMin: "The score had to exceed the quoted value. An inclusive minimum would admit the boundary.",
      ecogMax: "The protocol used Lansky or Karnofsky scores.",
      cns: "The trial allowed spread of a primary brain tumour. This does not establish a rule for brain metastases from another cancer.",
    },
    sources: [
      registry("NCT02502708", "inclusion", ["ageMin", "ageMax"], "Age: 3-21 years."),
      registry("NCT02502708", "inclusion", ["unverified.cns"], "Group 1 or Group 3: histologically proven initial diagnosis of primary malignant brain tumor, with no known curative treatment options."),
      registry("NCT02502708", "inclusion", ["unverified.cns"], "Patients with metastatic disease are eligible for enrollment."),
      registry("NCT02502708", "inclusion", ["unverified.kpsMin", "unverified.ecogMax"], "Lansky or Karnofsky performance status score must be \\> 50%."),
      registry("NCT02502708", "exclusion", ["notes.cardiac"], "Patients with baseline QTc interval of more than 470 msec at study entry, and patients with congenital long QTc syndrome."),
    ],
  },
  {
    cohortId: "p87-p-all", nctId: "NCT02274987",
    ageMax: 25, kpsMin: 50,
    enrolled: {},
    notes: {
      kpsMin: "Karnofsky applied from age 16. The trial used Lansky for younger children.",
    },
    unverified: {
      ecogMax: "The protocol specified age-dependent performance scales.",
      renalMinCrCl: "Clearance and GFR were indexed to body surface area. Serum creatinine was another route.",
      cns: "The exclusion of disseminated disease concerns a primary pontine glioma.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02274987", "inclusion", ["unverified.cns"], "Diagnosis: Patients with newly diagnosed DIPG, defined as tumors with a pontine epicenter and diffuse involvement of the pons who undergo a biopsy are eligible. Patients with disseminated disease are not eligible, and MRI of the spine must be performed if disseminated disease is suspected by the treating physician."),
      registry("NCT02274987", "inclusion", ["ageMax"], "Age ≤ 25 years"),
      registry("NCT02274987", "inclusion", ["kpsMin", "notes.kpsMin", "unverified.ecogMax"], "Karnofsky score ≥ 50 for patients ≥ 16 years of age and Lansky score ≥ 50 for patients ≤15 years of age. Patients who are unable to walk because of paralysis but who are up in a wheelchair, will be considered ambulatory for the purpose of assessing the performance score ."),
      registry("NCT02274987", "inclusion", ["unverified.renalMinCrCl"], "Creatinine clearance or radioisotope glomerular filtration rate (GFR) ≥ 70ml/min/1.73 m 2 OR a serum creatinine within normal limits based on age/gender as follows:"),
    ],
  },
  {
    cohortId: "p87-s-all", nctId: "NCT00077389",
    enrolled: {},
    notes: {
      disease: "The study required histologically confirmed hepatoblastoma.",
    },
    unverified: {
      ageMax: "The eligibility text gives a strict upper age limit.",
      renalMinCrCl: "The renal threshold is for glomerular filtration rate.",
      lvefMin: "The protocol accepted either shortening fraction or ejection fraction.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00077389", "inclusion", ["notes.disease"], "Histologically confirmed hepatoblastoma"),
      registry("NCT00077389", "inclusion", ["unverified.ageMax"], "Age\n\n* Under 18"),
      registry("NCT00077389", "inclusion", ["unverified.ecogMax"], "Performance status\n\n* Not specified"),
      registry("NCT00077389", "inclusion", ["unverified.renalMinCrCl"], "Glomerular filtration rate ≥ 60 mL/min"),
      registry("NCT00077389", "inclusion", ["unverified.lvefMin"], "Shortening fraction ≥ 29% OR\n* Ejection fraction ≥ 40%"),
    ],
  },

  // Solid tumours
  {
    cohortId: "p68-roar-atc", nctId: "NCT02034110",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    notes: {
      cns: "In the thyroid cohort, any brain metastases had to be treated, stable and asymptomatic. The protocol describes an exception for stable steroid use.",
      leptomeningeal: "Previously treated, stable leptomeningeal disease could qualify under separate imaging, symptom and steroid conditions.",
    },
    unverified: {
      cns: "The board would exclude all leptomeningeal disease under the treated and stable brain metastasis rule. The protocol allowed exceptions.",
      lvefMin: "The institutional lower limit took precedence over the numerical fallback.",
    },
    sources: [
      registry("NCT02034110", "inclusion", ["ageMin"], "Age: \\>=18 years of age at the time of providing informed consent."),
      registry("NCT02034110", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status: 0, 1 or 2."),
      registry("NCT02034110", "exclusion", ["unverified.cns", "notes.cns"], "Presence of brain metastases (except for subjects in the WHO Grade 1 or 2 or 3 or 4 glioma histology cohorts) that are symptomatic or untreated or not stable for \\>=3 months (must be documented by imaging) or requiring corticosteroids. Subjects on a stable dose of corticosteroids \\>14 days and have not required treatment with enzyme-inducing anticonvulsants for \\>30 days prior to enrollment can be enrolled with approval of the Medical Monitor"),
      registry("NCT02034110", "exclusion", ["unverified.cns", "notes.leptomeningeal"], "Presence of symptomatic or untreated leptomeningeal or spinal cord compression. Subjects who have been previously treated for these conditions and have stable CNS disease (documented by consecutive imaging studies) for \\>60 days, are asymptomatic and currently not taking corticosteroids, or have been on a stable dose of corticosteroids for at least 30 days prior to enrollment, are permitted"),
      registry("NCT02034110", "exclusion", ["unverified.lvefMin"], "left ventricular ejection fraction (LVEF) below the institutional LLN. If a LLN does not exist at an institution, then use LVEF \\<50%"),
    ],
  },
  {
    cohortId: "p71-g-itt", nctId: "NCT03907852",
    ageMin: 18, ecogMax: 1, lvefMin: 45, lvefMinExclusive: true,
    enrolled: {},
    notes: {
      organFunction: "The registry refers to the clinical protocol for laboratory limits.",
    },
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03907852", "inclusion", ["ageMin"], "Patient is at least 18 years of age at the time the Informed Consent is signed."),
      registry("NCT03907852", "inclusion", ["ecogMax"], "Patient has an Eastern Cooperative Oncology Group performance status 0 or 1."),
      registry("NCT03907852", "inclusion", ["lvefMin", "lvefMinExclusive"], "Patient has a left ventricular ejection fraction \\> 45% as measured by resting echocardiogram, with no clinically significant pericardial effusion."),
      registry("NCT03907852", "inclusion", ["notes.organFunction"], "Patient must have adequate organ function as indicated by the laboratory values in the clinical protocol"),
    ],
  },
  {
    cohortId: "p71-h-ss", nctId: "NCT05435248",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      organFunction: "The exclusion for serious organ dysfunction gives no numerical cutoffs.",
    },
    sources: [
      registry("NCT05435248", "inclusion", ["ageMin"], "Men or women greater than or equal to 18 years."),
      registry("NCT05435248", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status: 0\\~1."),
      registry("NCT05435248", "exclusion", ["notes.organFunction"], "Inadequate bone marrow reserve or serious organ dysfunction."),
      registry("NCT05435248", "exclusion", ["cns"], "Known and untreated, or active central nervous system metastases."),
    ],
  },
  {
    cohortId: "p72-nrg-rtog-9408", nctId: "NCT00002597",
    kpsMin: 70, cns: "excluded",
    enrolled: {},
    notes: {
      hepatic: "The trial limited alanine aminotransferase relative to the upper normal limit.",
    },
    unverified: {
      ecogMax: "The protocol used Karnofsky scores.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT00002597", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky performance status ≥ 70."),
      registry("NCT00002597", "inclusion", ["notes.hepatic"], "Alanine Aminotransferase (ALT) within 2x upper normal limits."),
      registry("NCT00002597", "exclusion", ["cns"], "Evidence of distant metastasis. (M1)"),
    ],
  },
  {
    cohortId: "p80-k-all", nctId: "NCT03785249",
    enrolled: {},
    notes: {
      disease: "The trial required an unresectable or metastatic solid tumour with a KRAS G12C mutation.",
      organFunction: "The registry requires adequate organ function without giving numerical limits.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03785249", "inclusion", ["notes.disease"], "Histologically confirmed diagnosis of a solid tumor malignancy with KRAS G12C mutation"),
      registry("NCT03785249", "inclusion", ["notes.disease"], "Unresectable or metastatic disease"),
      registry("NCT03785249", "inclusion", ["notes.organFunction"], "Adequate organ function"),
    ],
  },

  // Screening and emergency treatment
  {
    cohortId: "p67-g-all", nctId: "NCT05611632",
    ageMin: 50, ageMax: 77,
    enrolled: {},
    notes: {
      age: "The age range applied when records were extracted to identify potential participants.",
    },
    unverified: {
      ecogMax: "The eligibility text gives no ECOG limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT05611632", "inclusion", ["ageMin", "ageMax", "notes.age"], "Participants must be at 50-77 years of age, inclusive, at the time of data extraction from NHS datasets or GP records used to identify potential participants; and"),
    ],
  },
  {
    cohortId: "p87-c-all", nctId: "NCT02328872",
    enrolled: {},
    unverified: {
      ageMin: "The linked registration describes the main Compass trial. The cohort comes from the pilot.",
      ageMax: "The main trial excluded current pilot participants. Its age range cannot establish the pilot limits.",
      ecogMax: "The eligibility text gives no ECOG limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02328872", "inclusion", ["unverified.ageMin", "unverified.ageMax"], "Australian residents with a cervix, aged 25-69 years who are attending for routine cervical screening. (Note: since April 2016 recruitment has been confined to the younger strata, i.e. women age-eligible for HPV vaccination aged at least 25 and born on or after 1st July 1980, as the recruitment target of the older cohort was met)."),
      registry("NCT02328872", "inclusion", ["unverified.ageMin", "unverified.ageMax"], "Participants may have been previously enrolled in the Compass Pilot but must have been discharged to routine screening. Women may also be in follow-up management for a previous abnormality or unsatisfactory cytology."),
      registry("NCT02328872", "exclusion", ["unverified.ageMin", "unverified.ageMax"], "Currently enrolled in the Compass Pilot Study."),
    ],
  },
  {
    cohortId: "p80-u-all", nctId: "NCT01432301",
    enrolled: {},
    notes: {
      indication: "The registered study covered overdose or early severe toxicity.",
      timing: "The start window belongs to this registration. The pooled report includes more than one study.",
    },
    unverified: {
      cns: "The CNS criterion describes toxicity after drug exposure.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG limit.",
    },
    sources: [
      registry("NCT01432301", "inclusion", ["notes.indication", "unverified.cns"], "The patient received a fluorouracil or capecitabine overdose (regardless of the presence of symptoms) or\n* The patient is exhibiting early-onset, severe or life-threatening toxicity affecting the cardiac or central nervous system, and/or early-onset, unusually severe adverse reactions (e.g., gastrointestinal toxicity and/or neutropenia) within 96 hours following the end of fluorouracil or capecitabine administration"),
      registry("NCT01432301", "inclusion", ["notes.timing"], "Able to start treatment with uridine triacetate within 96 hours after the end of fluorouracil or capecitabine administration"),
    ],
  },
];
