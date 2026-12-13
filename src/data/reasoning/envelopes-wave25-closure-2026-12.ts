import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

/** ClinicalTrials.gov v2, 12 December 2026. Each excerpt is a contiguous substring of
 * eligibilityCriteria, including its Markdown escapes. Separate form ages are not quoted.
 * M0 and explicit bans on distant disease apply at entry. A missing or conditional rule
 * stays unverified when the board cannot express it. RTOG 1008 has no outcome cohort.
 */
export const envelopesWave25Closure: Wave16Envelope[] = [
  // Acute leukaemia and biliary tract cancer
  {
    cohortId: "aml-augment-kmt2ar-treated", nctId: "NCT04065399",
    ecogMax: 2, kpsMin: 50,
    enrolled: {},
    notes: {
      ecogMax: "Karnofsky or Lansky scores were alternatives.",
    },
    unverified: {
      ageMin: "The minimum is in days. The adult limit applies only to cohort 2D.",
      cns: "The exclusion concerns active CNS disease in acute leukaemia.",
    },
    sources: [
      registry("NCT04065399", "inclusion", ["ecogMax", "kpsMin"], "Eastern Cooperative Oncology Group (ECOG) performance status score 0-2 or Karnofsky/Lansky score ≥50."),
      registry("NCT04065399", "inclusion", ["unverified.ageMin"], "Male or female participants aged ≥30 days old. Participants intended to receive SNDX-5613 in combination with cobicistat must weigh ≥35 kilograms (kg). Participants in Cohort 2D must be ≥18 years of age and have a body weight ≥40 kg."),
      registry("NCT04065399", "exclusion", ["unverified.cns"], "Active central nervous system disease (cytologic, such as any blasts on cytospin, or radiographic)."),
    ],
  },
  {
    cohortId: "aml-paradigm", nctId: "NCT04801797",
    ageMin: 18, ecogMax: 2, kpsMin: 60, lvefMin: 50, lvefMinExclusive: true, renalMinCrCl: 30,
    enrolled: {},
    unverified: {
      cns: "The exclusion addresses symptoms attributed to CNS leukaemia.",
    },
    sources: [
      registry("NCT04801797", "inclusion", ["ageMin"], "Age ≥ 18 years"),
      registry("NCT04801797", "inclusion", ["ecogMax", "kpsMin"], "ECOG performance status ≤2 (Karnofsky ≥60%, see Appendix A)"),
      registry("NCT04801797", "inclusion", ["lvefMin", "lvefMinExclusive"], "Left ventricular ejection fraction \\> 50% as measured by echocardiogram or MUGA scan"),
      registry("NCT04801797", "inclusion", ["renalMinCrCl"], "Adequate renal function as defined by calculated creatinine clearance ≥ 30 mL/min (Cockcroft-Gault formula or measured by 24 hours urine collection)."),
      registry("NCT04801797", "exclusion", ["unverified.cns"], "Current clinical central nervous system (CNS) symptoms deemed by the investigator to be related to leukemic CNS involvement (no lumbar puncture required, clinical assessment per investigator's judgment is sufficient)."),
    ],
  },
  {
    cohortId: "btc-fight-all", nctId: "NCT02924376",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02924376", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 2."),
    ],
  },
  {
    cohortId: "btc-herizon", nctId: "NCT04466891",
    ageMin: 18, ecogMax: 1, lvefMin: 50, cns: "treated-stable-only",
    qtcFMaxMs: { male: 470, female: 470, exclusive: false },
    enrolled: {},
    notes: {
      ageMin: "Local age of adulthood rules also applied.",
    },
    sources: [
      registry("NCT04466891", "inclusion", ["ageMin"], "Male or female, ≥18 years of age (or the legal age of adulthood per country-specific regulations)."),
      registry("NCT04466891", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status ≤ 1."),
      registry("NCT04466891", "inclusion", ["lvefMin"], "Adequate cardiac function, as defined by left ventricular ejection fraction ≥ 50%."),
      registry("NCT04466891", "exclusion", ["cns"], "Untreated central nervous system (CNS) metastases, symptomatic CNS metastases, or radiation treatment for CNS metastases within 4 weeks of start of study treatment. Stable, treated brain metastases are allowed (defined as subjects who are off steroids and anticonvulsants and are neurologically stable with no evidence of radiographic progression for at least 4 weeks at the time of screening)."),
      registry("NCT04466891", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QTc Fridericia (QTcF) \\> 470 ms."),
    ],
  },

  // Axillary surgery, adjuvant treatment and HER2CLIMB
  {
    cohortId: "axrt-z1071", nctId: "NCT00881361",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT00881361", "inclusion", ["ageMin"], "≥ 18 years old"),
      registry("NCT00881361", "inclusion", ["ecogMax"], "ECOG/Zubrod Performance Status 0-1"),
      registry("NCT00881361", "inclusion", ["cns"], "Histologic diagnosis of invasive breast cancer, clinical stage T0-4 N1-2 M0 (excluding inflammatory breast cancer)."),
    ],
  },
  {
    cohortId: "axrt-insema", nctId: "NCT02466737",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    notes: {
      ageMin: "Age was assessed at diagnosis.",
    },
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT02466737", "inclusion", ["ageMin"], "Age at diagnosis at least 18 years"),
      registry("NCT02466737", "inclusion", ["cns"], "No clinical evidence for distant metastasis (M0)"),
    ],
  },
  {
    cohortId: "axrt-senomac", nctId: "NCT02240472",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT02240472", "inclusion", ["ageMin"], "Age ≥ 18 years"),
      registry("NCT02240472", "exclusion", ["cns"], "Metastases outside of the ipsilateral axilla"),
    ],
  },
  {
    cohortId: "axrt-sound", nctId: "NCT02167490",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "Any age was eligible.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT02167490", "exclusion", ["cns"], "synchronous distant metastases"),
      registry("NCT02167490", "inclusion", ["unverified.ageMin"], "any age"),
    ],
  },
  {
    cohortId: "igbc-acticca", nctId: "NCT02170090",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    notes: {
      phase: "These limits apply to postoperative treatment eligibility at randomisation.",
    },
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02170090", "inclusion", ["ageMin"], "Age ≥18 years"),
      registry("NCT02170090", "inclusion", ["ecogMax"], "ECOG 0-1"),
      registry("NCT02170090", "inclusion", ["notes.phase"], "All enrolled patients will postoperatively be assessed for eligibility for the treatment phase. Additionally patients not previously enrolled into the trial for whatever reason (e.g. incidental finding during surgery) will be evaluated for eligibility."),
    ],
  },
  {
    cohortId: "s1801-itt", nctId: "NCT03698019",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 30, renalMinCrClExclusive: true, cns: "excluded",
    enrolled: {},
    notes: {
      ecogMax: "The registry uses the Zubrod scale.",
    },
    sources: [
      registry("NCT03698019", "inclusion", ["ageMin"], "STEP 1 REGISTRATION (RANDOMIZATION): Patients must be \\>= 18 years of age"),
      registry("NCT03698019", "inclusion", ["ecogMax"], "STEP 1 REGISTRATION (RANDOMIZATION): Patients must have Zubrod performance status =\\< 2."),
      registry("NCT03698019", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "STEP 1 REGISTRATION (RANDOMIZATION): Patients must have adequate renal function as evidenced by calculated creatinine clearance \\> 30 mL/min. The creatinine level (mg/dL) used in the calculation must be obtained within 42 days prior to randomization."),
      registry("NCT03698019", "inclusion", ["cns"], "Patients with a history of brain metastases are not eligible."),
    ],
  },
  {
    cohortId: "mher2-climb", nctId: "NCT02614794",
    ecogMax: 1, lvefMin: 50, cns: "active-allowed",
    enrolled: {},
    notes: {
      cns: "Untreated or progressing lesions could qualify without an immediate need for local therapy. Size, steroid use and leptomeningeal disease also mattered.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02614794", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1"),
      registry("NCT02614794", "inclusion", ["lvefMin"], "Left ventricular ejection fraction (LVEF) ≥ 50%"),
      registry("NCT02614794", "inclusion", ["cns"], "Untreated brain metastases not needing immediate local therapy"),
      registry("NCT02614794", "inclusion", ["cns"], "Previously treated brain metastases not needing immediate local therapy"),
      registry("NCT02614794", "inclusion", ["cns"], "Brain metastases previously treated with local therapy may either be stable since treatment or may have progressed since prior local CNS therapy"),
      registry("NCT02614794", "exclusion", ["cns"], "Any untreated brain lesions \\> 2.0 cm in size, unless approved by medical monitor"),
      registry("NCT02614794", "exclusion", ["cns"], "Ongoing use of systemic corticosteroids for control of symptoms of brain metastases at a total daily dose of \\> 2 mg of dexamethasone (or equivalent)"),
      registry("NCT02614794", "exclusion", ["cns"], "Any brain lesion thought to require immediate local therapy. Patients who undergo local treatment for such lesions identified by screening contrast brain MRI may still be eligible for the study based on criteria described under CNS inclusion criteria"),
      registry("NCT02614794", "exclusion", ["cns"], "Known or suspected leptomeningeal disease (LMD)"),
    ],
  },

  // Prostate cancer, myelofibrosis and myeloma
  {
    cohortId: "card-itt", nctId: "NCT02485691",
    ecogMax: 2, cns: "excluded",
    enrolled: {},
    notes: {
      ecogMax: "A score of 2 had to be attributable to prostate cancer.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02485691", "exclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance status (ECOG PS) \\>2 (ECOG 2 must be related to prostate cancer, not to other comorbidities)."),
      registry("NCT02485691", "exclusion", ["cns"], "History of seizure, underlying brain injury with loss of consciousness, transient ischemic attack within the past 12 months, cerebral vascular accident, brain arteriovenous malformation, brain metastases, or the use of concomitant medications that may lower the seizure threshold."),
    ],
  },
  {
    cohortId: "stampede-abiraterone", nctId: "NCT00268476",
    ecogMax: 2, cns: "excluded",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The general requirement is an indexed GFR. The metformin comparison has separate rules.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT00268476", "inclusion", ["ecogMax"], "Fit for all protocol treatment and follow up, WHO performance status 0-2"),
      registry("NCT00268476", "exclusion", ["cns"], "Metastatic brain disease or leptomeningeal disease"),
      registry("NCT00268476", "inclusion", ["unverified.renalMinCrCl"], "Adequate renal function, defined as GFR ≥30ml/min/1.73m2"),
      registry("NCT00268476", "inclusion", ["unverified.renalMinCrCl"], "In addition to the general inclusion and general exclusion criteria the following comparison-specific inclusion criteria must be met to be eligible for randomisation to the \"metformin comparison\":"),
      registry("NCT00268476", "inclusion", ["unverified.renalMinCrCl"], "Equations that either estimate glomerular filtration rate (eGFR) or creatinine clearance (CrCl) may be used and the same threshold value applies. Where possible, HbA1c should be performed prior to commencing SOC docetaxel to reduce the likelihood of corticosteroid-related hyperglycaemia impacting on eligibility. All participants with abnormal baseline HbA1c (i.e. 6.5% or higher) should be informed and referred to their GP for further management."),
    ],
  },
  {
    cohortId: "therap-itt", nctId: "NCT03392428",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 40,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03392428", "inclusion", ["ageMin"], "Male aged 18 or older with metastatic adenocarcinoma of the prostate defined by:"),
      registry("NCT03392428", "inclusion", ["ecogMax"], "ECOG Performance status 0 to 2"),
      registry("NCT03392428", "inclusion", ["renalMinCrCl"], "Cr Cl ≥ 40mL/min (Cockcroft-Gault formula)"),
    ],
  },
  {
    cohortId: "mpn-jakarta2-itt", nctId: "NCT01523171",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      renalMinCrCl: "The exclusion concerns serum creatinine.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01523171", "inclusion", ["ageMin"], "Male and female subjects ≥18 years of age"),
      registry("NCT01523171", "exclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of \\>2 before the first dose of SAR302503 at Cycle 1 Day1"),
      registry("NCT01523171", "exclusion", ["unverified.renalMinCrCl"], "Serum creatinine \\>1.5 x Upper limit of normal (ULN)"),
    ],
  },
  {
    cohortId: "mm-magnetismm-a", nctId: "NCT04649359",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04649359", "inclusion", ["ecogMax"], "ECOG performance status ≤2"),
    ],
  },
  {
    cohortId: "mm-majestec", nctId: "NCT04557098",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion concerns active CNS or meningeal myeloma.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT04557098", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status score of 0 or 1"),
      registry("NCT04557098", "exclusion", ["unverified.cns"], "Known active central nervous system (CNS) involvement or exhibits clinical signs of meningeal involvement of multiple myeloma (MM)"),
    ],
  },

  // Ovarian and pancreatic cancer, primary CNS lymphoma
  {
    cohortId: "ovrec-dpt02-all", nctId: "NCT04482309",
    enrolled: {},
    notes: {
      disease: "The trial included an ovarian cancer cohort.",
    },
    unverified: {
      lvefMin: "The registry requires adequate cardiac function without an ejection fraction threshold.",
      renalMinCrCl: "The registry gives no numerical clearance threshold.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04482309", "inclusion", ["unverified.lvefMin", "unverified.renalMinCrCl"], "Has protocol- defined adequate organ function including cardiac, renal and hepatic function."),
      registry("NCT04482309", "inclusion", ["notes.disease"], "Cohort 5: Epithelial ovarian cancer"),
    ],
  },
  {
    cohortId: "ovrec-soraya", nctId: "NCT04296890",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion names untreated or symptomatic metastases. It gives no separate stability rule.",
    },
    sources: [
      registry("NCT04296890", "inclusion", ["ageMin"], "Female participants ≥ 18 years of age"),
      registry("NCT04296890", "inclusion", ["ecogMax"], "Participants must have an Eastern Cooperative Oncology Group Performance Status (ECOG PS) of 0 or 1"),
      registry("NCT04296890", "exclusion", ["unverified.cns"], "Participants with untreated or symptomatic central nervous system (CNS) metastases"),
    ],
  },
  {
    cohortId: "panc-alliance-chemo", nctId: "NCT02839343",
    ecogMax: 1, renalMinCrCl: 45, renalMinCrClExclusive: true,
    renalSerumCreatinineAlternative: "Creatinine at most 1.5 times the upper limit of normal.",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02839343", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1"),
      registry("NCT02839343", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "Calculated (calc.) creatinine clearance \\> 45 mL/min"),
      registry("NCT02839343", "inclusion", ["renalSerumCreatinineAlternative"], "Creatinine =\\< 1.5 x upper limit of normal (ULN) or"),
    ],
  },
  {
    cohortId: "panc-norpact", nctId: "NCT02919787",
    ecogMax: 2, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18. An inclusive minimum would change it.",
    },
    sources: [
      registry("NCT02919787", "exclusion", ["ecogMax"], "WHO performance score \\> 2 • Granulocyte count \\< 1500 per cubic millimetre"),
      registry("NCT02919787", "inclusion", ["cns"], "T1-3, Nx, M0 (UICC 7th version, 2010)"),
      registry("NCT02919787", "inclusion", ["unverified.ageMin"], "Age \\> 18 year and considered fit for major surgery"),
    ],
  },
  {
    cohortId: "panc-polo", nctId: "NCT02184195",
    enrolled: {},
    notes: {
      priorTherapy: "Maintenance required a germline BRCA mutation and no progression during first-line platinum treatment.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02184195", "inclusion", ["notes.priorTherapy"], "Documented mutation in gBRCA1 or gBRCA2 that is predicted to be deleterious or suspected deleterious"),
      registry("NCT02184195", "inclusion", ["notes.priorTherapy"], "Patients are on treatment with a first line platinum-based (cisplatin, carboplatin or oxaliplatin) regimen for metastatic pancreas cancer, have received a minimum of 16 weeks of continuous platinum treatment and have no evidence of progression based on investigator's opinion."),
    ],
  },
  {
    cohortId: "pcnsl-ielsg32", nctId: "NCT01011920",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ageMax: "The text includes ages through 70 while the registry maximum age field stops at 65.",
      ecogMax: "The limit depends on age.",
      cns: "The trial required primary CNS lymphoma. This does not establish a brain metastasis policy.",
    },
    sources: [
      registry("NCT01011920", "inclusion", ["ageMin", "unverified.ageMax", "unverified.ecogMax"], "Age 18-65 years (with ECOG Performance Status 0-3) or 66-70 (with ECOG Performance Status 0-2)."),
      registry("NCT01011920", "inclusion", ["unverified.cns"], "Disease exclusively localized into the central nervous system, CSF, cranial nerves or eyes."),
    ],
  },

  // Perioperative studies, including the INTerpath-001 melanoma cohort
  {
    cohortId: "a-brave-itt", nctId: "NCT02926196",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The inclusion criterion requires age over 18.",
    },
    sources: [
      registry("NCT02926196", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1"),
      registry("NCT02926196", "exclusion", ["cns"], "Stage IV breast cancer."),
      registry("NCT02926196", "inclusion", ["unverified.ageMin"], "Male or female subjects aged \\> 18 years"),
    ],
  },
  {
    cohortId: "bre12-158-secondary-analysis", nctId: "NCT02101385",
    ageMin: 18, ecogMax: 1, cns: "excluded", renalMinCrCl: 50,
    enrolled: {},
    unverified: {
      lvefMin: "The trial used the local normal range.",
    },
    sources: [
      registry("NCT02101385", "inclusion", ["ageMin"], "Age ≥ 18 years at the time of consent."),
      registry("NCT02101385", "inclusion", ["ecogMax"], "ECOG Performance Status 0 or 1 within 14 days prior to study registration."),
      registry("NCT02101385", "inclusion", ["cns"], "No stage IV (metastatic) disease, however no specific staging studies are required in the absence of symptoms or physical exam findings that would suggest distant disease."),
      registry("NCT02101385", "inclusion", ["renalMinCrCl"], "Calculated creatinine clearance of \\>/= 50 cc/min using the Cockcroft-Gault formula:"),
      registry("NCT02101385", "inclusion", ["unverified.lvefMin"], "Left ventricular ejection fraction within normal limits obtained within 30 days prior to study registration."),
    ],
  },
  {
    cohortId: "c-trak-tn-registered", nctId: "NCT03145961",
    ageMin: 16, ecogMax: 2, cns: "excluded",
    enrolled: {},
    notes: {
      phase: "Starting pembrolizumab required a further eligibility check.",
    },
    sources: [
      registry("NCT03145961", "inclusion", ["ageMin"], "Male or female patients ages 16 years or older."),
      registry("NCT03145961", "inclusion", ["ecogMax"], "ECOG performance status 0, 1 or 2."),
      registry("NCT03145961", "inclusion", ["cns"], "No evidence of distant metastatic disease or local recurrence on staging scans conducted at any time since initial diagnosis."),
      registry("NCT03145961", "inclusion", ["notes.phase"], "NB. Additional exclusion criteria apply to confirm eligibility to commence pembrolizumab treatment following randomisation."),
    ],
  },
  {
    cohortId: "calgb-40603-itt", nctId: "NCT00861705",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    notes: {
      ecogMax: "The registry uses the Zubrod scale.",
    },
    unverified: {
      lvefMin: "The trial used the institutional lower limit.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT00861705", "inclusion", ["ecogMax"], "Zubrod performance status 0-1"),
      registry("NCT00861705", "inclusion", ["cns"], "Clinical stage II-III invasive breast cancer with intent to perform surgical resection after neoadjuvant therapy; patients with inflammatory breast cancer are not eligible; staging to rule out metastatic disease is recommended for clinical stage III patients"),
      registry("NCT00861705", "inclusion", ["unverified.lvefMin"], "Patients must have a pretreatment multi gated acquisition (MUGA) scan or echocardiogram with a left ventricular ejection fraction (LVEF) above the institutional lower limit of normal"),
    ],
  },
  {
    cohortId: "ea1131-efficacy", nctId: "NCT02445391",
    ecogMax: 1, cns: "excluded", renalMinCrCl: 50, renalMinCrClExclusive: true,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02445391", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1 within 2 weeks prior to screening"),
      registry("NCT02445391", "inclusion", ["cns"], "Clinical stage II-III (American Joint Committee on Cancer \\[AJCC\\] 7th edition) at diagnosis, based on initial evaluation by clinical examination and/or breast imaging; no metastatic disease allowed"),
      registry("NCT02445391", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "Calculated creatinine clearance of \\> 50 mL/min using the Cockcroft-Gault formula"),
    ],
  },
  {
    cohortId: "gepardouze-atezolizumab", nctId: "NCT03281954",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 50, lvefMin: 55, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT03281954", "inclusion", ["ageMin"], "Patients must be ≥ 18 years old."),
      registry("NCT03281954", "inclusion", ["ecogMax"], "The ECOG performance status must be 0-1."),
      registry("NCT03281954", "inclusion", ["renalMinCrCl"], "Creatinine clearance ≥ 50 mL/min (see Section 7.2.1 for instructions regarding calculation of creatinine clearance) performed within 28 days prior to randomization."),
      registry("NCT03281954", "inclusion", ["lvefMin"], "LVEF assessment must be performed within 42 days prior to randomization. (LVEF assessment performed by echocardiogram is preferred; however, MUGA scan may be substituted based on institutional preferences.) The LVEF must be ≥ 55% regardless of the cardiac imaging facility's lower limit of normal."),
      registry("NCT03281954", "exclusion", ["cns"], "Definitive clinical or radiologic evidence of metastatic disease."),
    ],
  },
  {
    cohortId: "interpath-001-itt", nctId: "NCT05933577",
    enrolled: {},
    unverified: {
      cns: "The trial required no disease at consent but allowed resected stage IV melanoma. It gives no rule for previous brain metastases.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT05933577", "inclusion", ["unverified.cns"], "Has surgically resected and histologically/pathologically confirmed diagnosis of Stage IIB or IIC, III, or IV cutaneous melanoma"),
      registry("NCT05933577", "inclusion", ["unverified.cns"], "Is disease free at the time of providing documented consent for the study"),
      registry("NCT05933577", "exclusion", ["unverified.cns"], "Has cancer that has spread to other parts of the body and cannot be removed with surgery"),
    ],
  },
  {
    cohortId: "neopact-eligible", nctId: "NCT03639948",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03639948", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT03639948", "exclusion", ["cns"], "Participant has metastatic disease."),
    ],
  },
  {
    cohortId: "neotrip-atezolizumab", nctId: "NCT02620280",
    ageMin: 18, ecogMax: 1, cns: "excluded", lvefMin: 50,
    enrolled: {},
    sources: [
      registry("NCT02620280", "inclusion", ["ageMin"], "Female patients aged 18 years or older with early high-risk and locally advanced or inflammatory breast cancers"),
      registry("NCT02620280", "inclusion", ["ecogMax"], "ECOG performance status 0 or 1"),
      registry("NCT02620280", "exclusion", ["cns"], "Evidence of bilateral breast cancer or metastatic disease (M1)"),
      registry("NCT02620280", "exclusion", ["lvefMin"], "Baseline left ventricular ejection fraction (LVEF) \\< 50% by echocardiography or multi-gated scintigraphic scan (MUGA)"),
    ],
  },

  // Waldenström macroglobulinaemia
  {
    cohortId: "wm-venetoclax", nctId: "NCT02677324",
    ageMin: 18, renalMinCrCl: 50,
    enrolled: {},
    unverified: {
      ecogMax: "The registry states a strict upper bound without quoting an inclusive maximum.",
      cns: "The exclusion concerns CNS lymphoma.",
    },
    sources: [
      registry("NCT02677324", "inclusion", ["ageMin"], "Age ≥ 18 years."),
      registry("NCT02677324", "inclusion", ["renalMinCrCl"], "Creatinine clearance ≥50 ml/min"),
      registry("NCT02677324", "inclusion", ["unverified.ecogMax"], "ECOG performance status \\<2 (see Appendix A)."),
      registry("NCT02677324", "exclusion", ["unverified.cns"], "Known CNS lymphoma."),
    ],
  },
  {
    cohortId: "wm-bruin-all", nctId: "NCT03740529",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "Prior CNS lymphoma could qualify only under a cohort-specific exception with sponsor approval.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03740529", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) 0-2."),
      registry("NCT03740529", "exclusion", ["unverified.cns"], "Known central nervous system (CNS) involvement by systemic lymphoma. Patients with previous treatment for CNS involvement who are neurologically stable and without evidence of disease may be eligible and enrolled to phase 2 Cohort 7 if a compelling clinical rationale is provided by the Investigator and with documented Sponsor approval."),
    ],
  },

  // Salivary gland tumours
  {
    cohortId: "sgc-alliance", nctId: "NCT02749903",
    ageMin: 18, ecogMax: 1, cns: "excluded", renalMinCrCl: 30,
    renalSerumCreatinineAlternative: "Creatinine at most 1.5 times the upper limit of normal.",
    enrolled: {},
    sources: [
      registry("NCT02749903", "inclusion", ["ageMin"], "Age ≥ 18 years"),
      registry("NCT02749903", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status 0 or 1"),
      registry("NCT02749903", "inclusion", ["cns"], "No History of the following:\n\n   * prior brain metastases\n   * leptomeningeal disease"),
      registry("NCT02749903", "inclusion", ["renalMinCrCl"], "Calculated Creatinine Clearance ≥ 30 mL/min"),
      registry("NCT02749903", "inclusion", ["renalSerumCreatinineAlternative"], "Creatinine ≤ 1.5 x ULN Upper Limit of Normal (ULN) OR"),
    ],
  },
  {
    cohortId: "sgc-li", nctId: "NCT02675829",
    ageMin: 18, kpsMin: 70, lvefMin: 50,
    enrolled: {},
    unverified: {
      ecogMax: "The trial used Karnofsky performance status.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02675829", "inclusion", ["ageMin"], "Adults who are ≥18 years old."),
      registry("NCT02675829", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky Performance Status 70% or above."),
      registry("NCT02675829", "inclusion", ["lvefMin"], "Left ventricular ejection fraction (LVEF) ≥50% measured by echocardiogram (ECHO) or multiple gated acquisition scan (MUGA)."),
    ],
  },
  {
    cohortId: "sgc-len", nctId: "NCT02780310",
    ageMin: 18, renalMinCrCl: 60, cns: "asymptomatic-allowed",
    renalSerumCreatinineAlternative: "Serum creatinine at most 1.5 times the upper limit of normal.",
    enrolled: {},
    unverified: {
      ecogMax: "The registry states a strict upper bound without quoting an inclusive maximum.",
      kpsMin: "The Karnofsky floor is strict.",
    },
    sources: [
      registry("NCT02780310", "inclusion", ["ageMin"], "Age ≥ 18 years"),
      registry("NCT02780310", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine ≤ 1.5 x the ULN or calculated creatinine clearance ≥ 60 ml/min"),
      registry("NCT02780310", "exclusion", ["cns"], "Symptomatic metastatic brain or leptomeningeal tumors (asymptomatic or treated metastatic brain or leptomeningeal tumors are allowed)."),
      registry("NCT02780310", "inclusion", ["unverified.ecogMax", "unverified.kpsMin"], "ECOG performance status \\<2 (Karnofsky \\>60%)"),
    ],
  },
  {
    cohortId: "sgc-ho", nctId: "NCT01558661",
    ageMin: 18, ecogMax: 2, kpsMin: 60, renalMinCrCl: 60, cns: "excluded",
    renalSerumCreatinineAlternative: "Serum creatinine at most 1.5 times the upper limit of normal.",
    enrolled: {},
    sources: [
      registry("NCT01558661", "inclusion", ["ageMin"], "Male or female, age \\> or = to 18 years."),
      registry("NCT01558661", "inclusion", ["ecogMax", "kpsMin"], "ECOG performance status \\< or = to 2 (Karnofsky \\> or = to 60%, see Appendix A)."),
      registry("NCT01558661", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine \\< or = to 1.5 x ULN or calculated creatinine clearance \\> or = to 60 ml/min"),
      registry("NCT01558661", "exclusion", ["cns"], "Active seizure disorder or evidence of brain metastases, spinal cord compression, or carcinomatous meningitis."),
    ],
  },
  {
    cohortId: "sgc-kang", nctId: "NCT02859012",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion concerns disorders affecting consent or adherence.",
    },
    sources: [
      registry("NCT02859012", "inclusion", ["ageMin"], "18 years or older"),
      registry("NCT02859012", "inclusion", ["ecogMax"], "ECOG performance status 0, 1"),
      registry("NCT02859012", "exclusion", ["unverified.cns"], "A patient with history of uncontrolled seizures, central nervous system disorder or psychiatric disorders that are considered clinically significant by the investigator that would prohibit the understanding of informed consent or that may be considered to interfere with the compliance of the administration of the study medications."),
    ],
  },

  // Non-muscle-invasive bladder cancer
  {
    cohortId: "nmibc-swog", nctId: "NCT00445601",
    ecogMax: 1,
    enrolled: {},
    notes: {
      ecogMax: "The registry uses the Zubrod scale.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00445601", "inclusion", ["ecogMax"], "Zubrod performance status 0-1"),
    ],
  },
  {
    cohortId: "nmibc-eortc", nctId: "NCT00002990",
    ageMax: 85, ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00002990", "inclusion", ["ageMax"], "Age:\n\n* 85 and under"),
      registry("NCT00002990", "inclusion", ["ecogMax"], "WHO 0-2"),
    ],
  },
  {
    cohortId: "nmibc-potomac", nctId: "NCT03528694",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT03528694", "inclusion", ["ageMin"], "Aged at least 18 years"),
      registry("NCT03528694", "exclusion", ["cns"], "Evidence of muscle-invasive, locally advanced, metastatic, and/or extra vesical bladder cancer (ie, T2, T3, T4, and / or stage IV)"),
    ],
  },
  {
    cohortId: "nmibc-crest", nctId: "NCT04165317",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT04165317", "exclusion", ["cns"], "Evidence of muscle-invasive, locally advanced or metastatic urothelial cancer or concurrent extravesical, non-muscle invasive TCC of the urothelium"),
    ],
  },
  {
    cohortId: "nmibc-keynote", nctId: "NCT02625961",
    ecogMax: 2, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02625961", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0, 1, or 2"),
      registry("NCT02625961", "exclusion", ["cns"], "Centrally assessed muscle-invasive, locally advanced nonresectable, or metastatic urothelial carcinoma (i.e., T2, T3, T4, and / or stage IV)"),
    ],
  },
  {
    cohortId: "nmibc-gene", nctId: "NCT02773849",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT02773849", "inclusion", ["ageMin"], "Aged 18 years or older at the time of consent"),
      registry("NCT02773849", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) status 2 or less"),
      registry("NCT02773849", "exclusion", ["cns"], "Current or previous evidence of muscle invasive (muscularis propria) or metastatic disease presented at the screening visit. Examples of increased risk of metastatic disease included (but were not limited to):"),
    ],
  },
  {
    cohortId: "nmibc-quilt", nctId: "NCT03022825",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT03022825", "inclusion", ["ageMin"], "Male or female patients 18 years of age or older"),
      registry("NCT03022825", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0, 1, or 2"),
      registry("NCT03022825", "exclusion", ["cns"], "History of or evidence of muscle-invasive, locally advanced, metastatic and/or extravesical bladder cancer (inclusive of the prostatic urethra); or any other cancer within the past 5 years that is progressing or requires active treatment. Exceptions are adequately treated basal cell or squamous cell skin cancer that has undergone potentially curative therapy or in situ cervical cancer; and adequately treated stage I or II cancer or stable prostate cancer from which the patient is currently in complete remission, and is under active surveillance or hormone control."),
    ],
  },
  {
    cohortId: "nmibc-bond", nctId: "NCT04452591",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    notes: {
      ageMin: "Cohort C used the local age of majority where applicable.",
    },
    sources: [
      registry("NCT04452591", "inclusion", ["ageMin"], "Be ≥18 years of age (or legal age of majority in the jurisdiction) on day of signing informed consent."),
      registry("NCT04452591", "inclusion", ["ecogMax"], "Have Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 2."),
      registry("NCT04452591", "exclusion", ["cns"], "Has current or past history of muscle invasive (T2 or higher stage) or locally advanced (T3/T4, any N) or metastatic bladder cancer."),
    ],
  },

  // Additional breast, rectal, lymphoma and basket studies
  {
    cohortId: "impassion031-atezolizumab", nctId: "NCT03197935",
    ecogMax: 1, lvefMin: 53, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03197935", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT03197935", "inclusion", ["lvefMin"], "Baseline left ventricular ejection fraction (LVEF) greater than or equal to (\\>=) 53 percent (%) measured by echocardiogram (ECHO) or multiple-gated acquisition (MUGA) scans"),
      registry("NCT03197935", "inclusion", ["cns"], "Stage at presentation: cT2-cT4, cN0-cN3, cM0"),
      registry("NCT03197935", "exclusion", ["cns"], "Stage 4 (metastatic) breast cancer"),
    ],
  },
  {
    cohortId: "s1706-evaluable", nctId: "NCT03598257",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 51, cns: "excluded",
    enrolled: {},
    notes: {
      ecogMax: "The registry uses the Zubrod scale.",
    },
    sources: [
      registry("NCT03598257", "inclusion", ["ageMin"], "Patients must be \\>= 18 years of age"),
      registry("NCT03598257", "inclusion", ["ecogMax"], "Patients must have Zubrod performance status 0-2."),
      registry("NCT03598257", "inclusion", ["renalMinCrCl"], "Patients must have adequate renal function as evidenced by calculated creatinine clearance \\>= 51 mL/min by Cockcroft-Gault equation, within 28 days prior to registration."),
      registry("NCT03598257", "inclusion", ["cns"], "Patients must have inflammatory breast cancer without distant metastases."),
    ],
  },
  {
    cohortId: "ispy2-trial", nctId: "NCT01042379",
    ageMin: 18, ecogMax: 1, lvefMin: 50, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT01042379", "inclusion", ["ageMin"], "Age ≥18 years"),
      registry("NCT01042379", "inclusion", ["ecogMax"], "ECOG performance status 0-1"),
      registry("NCT01042379", "inclusion", ["lvefMin"], "No uncontrolled or severe cardiac disease. Baseline ejection fraction (by nuclear imaging or echocardiography) must by ≥ 50%"),
      registry("NCT01042379", "inclusion", ["cns"], "No clinical or imaging evidence of distant metastases by PA and Lateral CXR, Radionuclide Bone scan, and LFTs including total bilirubin, ALT, AST, and alkaline phosphatase"),
    ],
  },
  {
    cohortId: "opra-itt", nctId: "NCT02008656",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    notes: {
      ageMin: "Some Canadian provinces required age 19 for consent.",
    },
    sources: [
      registry("NCT02008656", "inclusion", ["ageMin"], "Age ≥ 18 years The minimum legal age of consent for select Canadian provinces is 19"),
      registry("NCT02008656", "inclusion", ["ecogMax"], "ECOG Performance status 0-2"),
      registry("NCT02008656", "inclusion", ["cns"], "No evidence of distant metastases"),
    ],
  },
  {
    cohortId: "axrt-ma20", nctId: "NCT00005957",
    ageMin: 16, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT00005957", "inclusion", ["ageMin"], "Age:\n\n* 16 and over"),
      registry("NCT00005957", "inclusion", ["ecogMax"], "ECOG 0-2"),
      registry("NCT00005957", "inclusion", ["cns"], "No evidence of T4, N2-3, or M1 disease prior to surgery"),
    ],
  },
  {
    cohortId: "axrt-eortc", nctId: "NCT00002851",
    ageMax: 75, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The registry leaves performance status unspecified.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT00002851", "inclusion", ["ageMax"], "Age:\n\n* 75 and under"),
      registry("NCT00002851", "inclusion", ["cns"], "Stage I/II/III (Tx, T0-3, N0-2) disease in one of the following categories or multifocal tumors if one of the foci is in agreement with the following:"),
      registry("NCT00002851", "inclusion", ["unverified.ecogMax"], "Performance status:\n\n* Not specified"),
    ],
  },
  {
    cohortId: "np30179-itt", nctId: "NCT03075696",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion concerns CNS lymphoma.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03075696", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT03075696", "exclusion", ["unverified.cns"], "Current or past history of central nervous system (CNS) lymphoma"),
    ],
  },
  {
    cohortId: "vul-checkmate-vv", nctId: "NCT02488759",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "Exclusion of active metastases alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT02488759", "inclusion", ["ageMin"], "Men and women of age 18 or older"),
      registry("NCT02488759", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT02488759", "exclusion", ["unverified.cns"], "Active brain metastases or leptomeningeal metastases"),
    ],
  },
  {
    cohortId: "vul-keynote158", nctId: "NCT02628067",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "Exclusion of active metastases alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02628067", "inclusion", ["ecogMax"], "Performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale within 3 days prior to first dose of pembrolizumab"),
      registry("NCT02628067", "exclusion", ["unverified.cns"], "Known active central nervous system (CNS) metastases and/or carcinomatous meningitis"),
    ],
  },
  {
    cohortId: "brt-lumina", nctId: "NCT01791829",
    ageMin: 55, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT01791829", "inclusion", ["ageMin", "cns"], "Female patient \\> or = 55 years of age with a new diagnosis of invasive carcinoma of the breast (ductal, tubular or mucinous only) with primary tumour \\< or =2cm on microscopic exam, with no evidence of metastatic disease;"),
    ],
  },
  {
    cohortId: "mcrc-mount-treated", nctId: "NCT03043313",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "Exclusion of active metastases alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03043313", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) of 0, 1, or 2"),
      registry("NCT03043313", "exclusion", ["unverified.cns"], "Subjects with known active CNS metastasis"),
    ],
  },
  {
    cohortId: "fresco-followup-cohort", nctId: "NCT02314819",
    ageMin: 18, ageMax: 75, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT02314819", "inclusion", ["ageMin", "ageMax"], "≥ 18 and ≤ 75 years of age , with ≥ 40Kg"),
      registry("NCT02314819", "inclusion", ["ecogMax"], "ECOG performance status of 0-1"),
      registry("NCT02314819", "exclusion", ["cns"], "Evidence of CNS metastasis"),
    ],
  },

  // Thoracic, lymphoid, thyroid and neuroendocrine studies
  {
    cohortId: "sclc-dellphi301-all", nctId: "NCT05060016",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      ageMin: "Local adult age rules applied.",
      cns: "Treated brain metastases had to meet further criteria. The summary gives no stability interval.",
    },
    sources: [
      registry("NCT05060016", "inclusion", ["ageMin"], "Male and female participants ≥ 18 years of age (or legal adult age within country) at the time of signing the informed consent."),
      registry("NCT05060016", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 1."),
      registry("NCT05060016", "inclusion", ["cns"], "Participants with treated brain metastases are eligible provided they meet defined criteria."),
      registry("NCT05060016", "exclusion", ["cns"], "Untreated or symptomatic brain metastases and leptomeningeal disease."),
    ],
  },
  {
    cohortId: "sclc-basket", nctId: "NCT02454972",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT02454972", "inclusion", ["ageMin"], "Age ≥ 18 years."),
      registry("NCT02454972", "inclusion", ["ecogMax"], "Performance status ≤ 2 \\[Eastern Cooperative Oncology Group (ECOG)\\]"),
      registry("NCT02454972", "exclusion", ["cns"], "Known central nervous system (CNS) involvement"),
    ],
  },
  {
    cohortId: "sclc-atlantis", nctId: "NCT02566993",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry excludes symptomatic, progressing or steroid-dependent disease without specifying whether prior local treatment was mandatory.",
    },
    sources: [
      registry("NCT02566993", "inclusion", ["ageMin"], "Adult patients ≥ 18 years"),
      registry("NCT02566993", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group Performance Status (ECOG PS) ≤ 2."),
      registry("NCT02566993", "exclusion", ["unverified.cns"], "Symptomatic or progressing or steroid requiring Central Nervous System (CNS) involvement disease at least four weeks prior to randomization"),
    ],
  },
  {
    cohortId: "iml-zuma5-enrolled", nctId: "NCT03105336",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The restriction concerns CNS involvement by lymphoma.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03105336", "inclusion", ["ecogMax"], "Individual has Eastern Cooperative Oncology Group (ECOG) performance status of 0-1 and adequate renal, hepatic, pulmonary, and cardiac function"),
      registry("NCT03105336", "inclusion", ["unverified.cns"], "Individual has no known presence or history of central nervous system (CNS) involvement by lymphoma."),
    ],
  },
  {
    cohortId: "iml-elara-enrolled", nctId: "NCT03568461",
    enrolled: {},
    unverified: {
      cns: "The exclusion covers active CNS involvement without stating an exception for treated disease.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT03568461", "exclusion", ["unverified.cns"], "Active CNS involvement by malignancy"),
    ],
  },
  {
    cohortId: "iml-mosun", nctId: "NCT02500407",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion concerns CNS lymphoma and other CNS disease.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02500407", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT02500407", "exclusion", ["unverified.cns"], "History of central nervous system (CNS) lymphoma or other CNS disease"),
    ],
  },
  {
    cohortId: "iml-zuma2-enrolled", nctId: "NCT02601313",
    renalMinCrCl: 60, lvefMin: 50,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02601313", "inclusion", ["renalMinCrCl"], "Creatinine clearance (as estimated by Cockcroft Gault) \\> or = to 60 mL/min"),
      registry("NCT02601313", "inclusion", ["lvefMin"], "Cardiac ejection fraction ≥ 50%, no evidence of pericardial effusion as determined by an echocardiogram (ECHO), and no clinically significant electrocardiogram (ECG) findings"),
    ],
  },
  {
    cohortId: "thy-libretto001-mtc", nctId: "NCT03157128",
    ecogMax: 2, qtcFMaxMs: { male: 470, female: 470, exclusive: false },
    enrolled: {},
    notes: {
      ecogMax: "Lansky scores were an alternative below age 16.",
    },
    unverified: {
      cns: "The registry specifies neurological, imaging and steroid stability without a universal prior treatment rule.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03157128", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) score of 0, 1, or 2 or Lansky Performance Score (LPS) greater than or equal to (≥) 40 percent (%) (age less than \\[\\<\\] 16 years) with no sudden deterioration 2 weeks prior to the first dose of study treatment"),
      registry("NCT03157128", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Clinically significant active cardiovascular disease or history of myocardial infarction within 6 months prior to planned start of LOXO-292 (selpercatinib) or prolongation of the QT interval corrected (QTcF) greater than (\\>) 470 milliseconds (msec)"),
      registry("NCT03157128", "exclusion", ["unverified.cns"], "Symptomatic primary CNS tumor, metastases, leptomeningeal carcinomatosis, or untreated spinal cord compression. Participants are eligible if neurological symptoms and CNS imaging are stable and steroid dose is stable for 14 days prior to the first dose of LOXO-292 (selpercatinib) and no CNS surgery or radiation has been performed for 28 days, 14 days if stereotactic radiosurgery (SRS)"),
    ],
  },
  {
    cohortId: "net-compete-enrolled", nctId: "NCT03049189",
    enrolled: {},
    unverified: {
      renalMinCrCl: "Organ dysfunction is a clinical exclusion without a numerical clearance limit.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03049189", "exclusion", ["unverified.renalMinCrCl"], "Clinically relevant renal, hepatic, cardiovascular, or haematological organ dysfunction, potentially interfering with the safety of the study treatments"),
    ],
  },
  {
    cohortId: "net-oclurandom-all", nctId: "NCT02230176",
    ageMin: 18, ecogMax: 2, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The registry uses GFR.",
      lvefMin: "The ejection fraction criterion concerns decompensated heart failure.",
    },
    sources: [
      registry("NCT02230176", "inclusion", ["ageMin"], "Age ≥ 18 years, no superior limit"),
      registry("NCT02230176", "inclusion", ["ecogMax"], "ECOG performance status 0-2 (appendix 9)"),
      registry("NCT02230176", "exclusion", ["cns"], "Brain metastases (unless these metastases have been treated and stabilized for at least 24 weeks, prior to enrolment in the study. Patients with a history of brain metastases must have a head CTscan with contrast or MRI to document stable disease prior to enrolment in the study.)"),
      registry("NCT02230176", "exclusion", ["unverified.renalMinCrCl"], "Severe renal (measured GFR according to MDRD \\<50ml/mn or nephrotic syndrome) or hepatic insufficiency (ALT / AST \\> 2.5 x ULN or ALT/AST \\>5 x ULN if liver function abnormalities are due to the underlying malignancy and/or total serum bilirubin \\> 2.5 x ULN)"),
      registry("NCT02230176", "exclusion", ["unverified.lvefMin"], "Decompensated heart failure (ejection fraction \\<45%), myocardial infarction, stroke, pulmonary embolism or revascularization procedure,unstable angina pectoris, uncontrolled cardiac arrhythmia, and clinically significant bradycardia during the last 12 months."),
    ],
  },
  {
    cohortId: "meso-pre", nctId: "NCT02899195",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 45,
    enrolled: {},
    notes: {
      renalMinCrCl: "The lower clearance range required a carboplatin regimen and review of the other criteria.",
    },
    unverified: {
      cns: "The restriction concerns symptomatic or uncontrolled disease requiring concurrent treatment.",
    },
    sources: [
      registry("NCT02899195", "inclusion", ["ageMin"], "Age ≥ 18 years."),
      registry("NCT02899195", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0-1."),
      registry("NCT02899195", "inclusion", ["renalMinCrCl"], "Serum creatinine clearance (CL)\\>60 mL/min by the Cockcroft-Gault formula or by 24-hour urine collection for determination of creatinine clearance. NOTE: Patients with a creatinine Cl ≥ 45 mL/min however ≤ 60 mL/min may be considered for enrollment provided they fulfill all other eligibility criteria, these subjects will receive pemetrexed carboplatin concurrent with durvalumab during the combination phase of treatment. Patients with a creatinine CL\\<45 mL/min should not be enrolled."),
      registry("NCT02899195", "inclusion", ["unverified.cns"], "Patients must not have symptomatic or uncontrolled brain metastases requiring concurrent treatment, inclusive of but not limited to surgery, radiation and/or corticosteroids (prednisone \\>10 mg or equivalent). Surgery, radiation and/or corticosteroids (any dose \\>10 mg prednisone equivalent) must have been completed ≥ 2 weeks prior to registration."),
    ],
  },

  // Acute lymphoblastic leukaemia, GIST and skin cancers
  {
    cohortId: "all-dalba", nctId: "NCT02744768",
    ageMin: 18, renalMinCrCl: 50, lvefMin: 45, qtcFMaxMs: { male: 450, female: 450, exclusive: false },
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives different ECOG and WHO limits and allows either scale.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02744768", "inclusion", ["ageMin"], "Age greater or equal to18 years,"),
      registry("NCT02744768", "inclusion", ["renalMinCrCl"], "Creatinine clearance equal or greater than 50 mL/min."),
      registry("NCT02744768", "exclusion", ["lvefMin"], "LVEF \\<45% as determined by MUGA scan or echocardiogram."),
      registry("NCT02744768", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QTc \\>450 msec on screening ECG (using the QTcF formula)."),
      registry("NCT02744768", "inclusion", ["unverified.ecogMax"], "ECOG Performance Status 0 or 1 and/or WHO performance status less or equal to 2."),
    ],
  },
  {
    cohortId: "all-zuma3-pooled", nctId: "NCT02614066",
    ecogMax: 1, renalMinCrCl: 60, lvefMin: 50,
    enrolled: {},
    unverified: {
      cns: "The restriction concerns CNS involvement by leukaemia.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02614066", "inclusion", ["ecogMax"], "Eastern cooperative oncology group (ECOG) performance status of 0 or 1"),
      registry("NCT02614066", "inclusion", ["renalMinCrCl"], "Creatinine clearance (as estimated by Cockcroft Gault) ≥ 60 cc/min"),
      registry("NCT02614066", "inclusion", ["lvefMin"], "Cardiac ejection fraction ≥ 50%, no evidence of pericardial effusion, and no clinically significant arrhythmias"),
      registry("NCT02614066", "exclusion", ["unverified.cns"], "Presence of CNS-3 disease or CNS-2 disease with neurological changes"),
    ],
  },
  {
    cohortId: "all-eliana-79", nctId: "NCT02435849",
    kpsMin: 50,
    enrolled: {},
    notes: {
      kpsMin: "Karnofsky applied from age 16. Younger participants used Lansky scores.",
    },
    unverified: {
      ecogMax: "The trial used Karnofsky or Lansky performance status.",
      cns: "The exclusion concerns active CNS involvement by malignancy.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02435849", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky (age ≥16 years) or Lansky (age \\< 16 years) performance status ≥ 50 at screening"),
      registry("NCT02435849", "exclusion", ["unverified.cns"], "Active CNS involvement by malignancy, defined by CNS-3 per NCCN guidelines."),
    ],
  },
  {
    cohortId: "gist-b2222", nctId: "NCT00237185",
    ageMin: 18, ecogMax: 3, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT00237185", "inclusion", ["ageMin"], "Men and non-pregnant women ≥18 years of age with the histopathologically documented diagnosis of malignant GIST that was unresectable and/or metastatic. Confirmation of KIT (CD117) expression via immunohistochemical analysis of tumor sample was also required"),
      registry("NCT00237185", "inclusion", ["ecogMax"], "Performance status ≤3 as defined by the Eastern Cooperative Oncology Group (ECOG) criteria, as well as a life expectancy ≥6 months and adequate end organ function defined as follows: Total bilirubin \\<1.5 times upper limit of normal (ULN), aspartate aminotransferase (SGOT) and alanine aminotransferase (SGPT) \\<2.5 x ULN (or \\<5 x ULN if hepatic metastases were present), creatinine \\<1.5 x ULN, absolute neutrophil count (ANC) \\>1.5 x 10\\^9/L, platelet count \\>100 x 10\\^9/L"),
      registry("NCT00237185", "exclusion", ["cns"], "Patients with known brain metastases"),
    ],
  },
  {
    cohortId: "gist-navigator-early-safety", nctId: "NCT02508532",
    ecogMax: 2, qtcFMaxMs: { male: 450, female: 450, exclusive: false }, renalMinCrCl: 40, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02508532", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0-2"),
      registry("NCT02508532", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QT interval corrected using Fridericia's formula (QTcF) \\>450 milliseconds"),
      registry("NCT02508532", "exclusion", ["renalMinCrCl", "cns"], "Estimated (Cockroft-Gault formula) or measured creatinine clearance \\<40 mL/min Brain malignancy or metastases to the brain"),
    ],
  },
  {
    cohortId: "csccm-emp-advanced", nctId: "NCT02760498",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02760498", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status ≤1"),
      registry("NCT02760498", "exclusion", ["unverified.cns"], "Untreated brain metastasis(es) that may be considered active"),
    ],
  },
  {
    cohortId: "csccm-kn629-all", nctId: "NCT03284424",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03284424", "inclusion", ["ecogMax"], "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1 within 10 days prior to the start of study treatment."),
      registry("NCT03284424", "exclusion", ["unverified.cns"], "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis."),
    ],
  },
  {
    cohortId: "csccm-neo", nctId: "NCT04154943",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT04154943", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT04154943", "inclusion", ["cns"], "Stage II to IV (M0) CSCC, for which surgery would be recommended in routine clinical practice. For stage II patients, lesion must be ≥3 cm at the longest diameter."),
      registry("NCT04154943", "exclusion", ["cns"], "Distant metastatic disease (M1), visceral and/or distant nodal"),
    ],
  },
  {
    cohortId: "csccm-ktr", nctId: "NCT04339062",
    ageMin: 18, ecogMax: 2, kpsMin: 60, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The renal criteria use creatinine or indexed GFR.",
    },
    sources: [
      registry("NCT04339062", "inclusion", ["ageMin"], "Age 18 years or older."),
      registry("NCT04339062", "inclusion", ["ecogMax", "kpsMin"], "Eastern Cooperative Oncology Group (ECOG) performance status ≤ 2 (Karnofsky ≥ 60%, see Appendix B)."),
      registry("NCT04339062", "exclusion", ["cns"], "Subject with known and untreated brain metastases should be excluded from this clinical trial because of their poor prognosis and because they often develop progressive neurologic dysfunction that would confound the evaluation of neurologic and other adverse events."),
      registry("NCT04339062", "exclusion", ["cns"], "Patients at least 4 weeks out from metastatic central nervous system (CNS) treatment are permitted to enroll, if they are asymptomatic, radiographically stable per the investigator, and on stable doses of anti-epileptic drugs (AEDs) and oral corticosteroids (for Cohort 1 only, the patient must be on 10 mg of prednisone daily equivalent dosing or less, see 3.2.2) at the time of enrollment."),
      registry("NCT04339062", "inclusion", ["unverified.renalMinCrCl"], "creatinine ≤ 1.5 × institutional upper limit of normal OR"),
      registry("NCT04339062", "inclusion", ["unverified.renalMinCrCl"], "estimated GFR ≥ 30 mL/min/1.73 m2 for participants with creatinine levels above institutional normal (CKD-EPI equation)."),
    ],
  },
  {
    cohortId: "csccm-jav-a", nctId: "NCT02155647",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    sources: [
      registry("NCT02155647", "inclusion", ["ageMin"], "Age 18 years and above"),
      registry("NCT02155647", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1"),
      registry("NCT02155647", "exclusion", ["cns"], "Participants with active central nervous system (CNS) metastases are excluded. Participants with a history of treated CNS metastases (by surgery or radiation therapy) are not eligible unless they have fully recovered from treatment, demonstrated no progression for at least 2 months, and do not require continued steroid therapy"),
    ],
  },
  {
    cohortId: "csccm-kn17", nctId: "NCT02267603",
    ecogMax: 1, renalMinCrCl: 30, cns: "treated-stable-only",
    renalSerumCreatinineAlternative: "Serum creatinine at most 2.5 times the upper limit of normal. The trial also allowed GFR.",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02267603", "inclusion", ["ecogMax"], "Have a performance status of =\\< 1 on the Eastern Cooperative Oncology Group (ECOG) performance scale"),
      registry("NCT02267603", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine =\\< 2.5 x ULN OR measured or calculated\\* creatinine clearance (CrCl) (glomerular filtration rate \\[GFR\\] can also be used in place of creatinine or creatinine clearance \\[CrCl\\]) \\>= 30 mL/min for subject with creatinine levels \\> 2.5 x institutional ULN"),
      registry("NCT02267603", "exclusion", ["cns"], "Patient has known active central nervous system (CNS) metastases and/or carcinomatous meningitis"),
      registry("NCT02267603", "exclusion", ["cns"], "Patients with previously treated brain metastases may participate provided they are stable (without evidence of progression by imaging for at least 4 weeks prior to the first dose of trial treatment and any neurologic symptoms have returned to baseline), have no evidence of new or enlarging brain metastases, and are not using steroids for at least 7 days prior to trial treatment"),
    ],
  },
  {
    cohortId: "csccm-pod", nctId: "NCT03599713",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03599713", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance status of 0 to 1."),
      registry("NCT03599713", "exclusion", ["cns"], "Known central nervous system (CNS) metastases and/or carcinomatous meningitis."),
    ],
  },
  {
    cohortId: "csccm-admec", nctId: "NCT02196961",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "The restriction concerns metastases present at entry.",
    },
    sources: [
      registry("NCT02196961", "inclusion", ["ageMin"], "Men and women, ≥ 18 years of age."),
      registry("NCT02196961", "inclusion", ["ecogMax"], "ECOG performance status 0 or 1."),
      registry("NCT02196961", "inclusion", ["cns"], "No currently present metastases (as confirmed by standard imaging studies (e.g. suggested by S2k guidelines))."),
    ],
  },

  // CML, nasopharyngeal and anal cancers, seminoma and sarcoma
  {
    cohortId: "cml-pace", nctId: "NCT01207440",
    ageMin: 18, ecogMax: 2, qtcFMaxMs: { male: 450, female: 470, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The exclusion concerns active CNS disease in leukaemia.",
    },
    sources: [
      registry("NCT01207440", "inclusion", ["ageMin"], "≥18 years old"),
      registry("NCT01207440", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status ≤ 2"),
      registry("NCT01207440", "inclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Normal QT Fridericia-corrected interval (QTcF) ≤450 ms for males and ≤470 ms for females"),
      registry("NCT01207440", "exclusion", ["unverified.cns"], "Have active Central Nervous System (CNS) disease"),
    ],
  },
  {
    cohortId: "cml-asciminib-t315i", nctId: "NCT02081378",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The radiation restriction concerns meningeal leukaemia and prophylaxis.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02081378", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 to 2"),
      registry("NCT02081378", "exclusion", ["unverified.cns"], "CNS irradiation for meningeal leukemia, except if radiotherapy occurred \\> 3 months previously. At least four weeks must have elapsed since prophylactic CNS irradiation given as part of a front-line therapy regimen for ALL"),
    ],
  },
  {
    cohortId: "cml-stim1", nctId: "NCT00478985",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00478985", "inclusion", ["ageMin"], "Patients must have reached their 18th birthday"),
    ],
  },
  {
    cohortId: "npc-polaris", nctId: "NCT02915432",
    ageMin: 18, ageMax: 75, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      renalMinCrCl: "Clearance thresholds and the serum creatinine alternative vary by cohort.",
    },
    sources: [
      registry("NCT02915432", "inclusion", ["ageMin", "ageMax"], "Males or females aged between 18 and 75 years old;"),
      registry("NCT02915432", "inclusion", ["ecogMax"], "ECOG score of 0-1;"),
      registry("NCT02915432", "exclusion", ["cns"], "Central nervous system metastasis with clinical symptoms (e.g. brain edema, hormone intervention required, or progression of brain metastasis) and/or carcinomatous meningitis. Subjects with prior treatment for brain or meningeal metastasis can be included if they have remained stable clinically for at least 2 months and systemic hormone treatment (Prednisone at a dose of \\> 10 mg/day or other equivalent hormone formulations) has been discontinued for more than 4 weeks;"),
      registry("NCT02915432", "inclusion", ["unverified.renalMinCrCl"], "Serum creatinine ≤ 1.5× upper limit of normal (ULN), or creatinine clearance \\> 50 mL/min (not applicable to cohort 5, 6, 7, and 8);"),
      registry("NCT02915432", "inclusion", ["unverified.renalMinCrCl"], "Other special inclusion criteria for cohort 5, 6, 7, and 8."),
      registry("NCT02915432", "inclusion", ["unverified.renalMinCrCl"], "Creatinine clearance rate \\> 60 mL/min, based on the predicted value of Cockcroft-Gault glomerular filtration rate:"),
    ],
  },
  {
    cohortId: "anal-scc-nci", nctId: "NCT02314169",
    ageMin: 18, ecogMax: 1, kpsMin: 80, renalMinCrCl: 50, cns: "treated-stable-only",
    renalSerumCreatinineAlternative: "Serum creatinine at most 1.5 times the upper limit of normal.",
    enrolled: {},
    sources: [
      registry("NCT02314169", "inclusion", ["ageMin"], "Patients must be of age \\>= 18 years at the time of study registration; because no dosing or adverse event data are currently available on the use of nivolumab in patients \\< 18 years of age, children are excluded from this study, but will be eligible for future pediatric trials"),
      registry("NCT02314169", "inclusion", ["ecogMax", "kpsMin"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1 (Karnofsky \\>= 80%)"),
      registry("NCT02314169", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine =\\< 1.5 x ULN OR creatinine clearance (CrCl) \\>= 50 mL/min (if using the Cockcroft-Gault formula)"),
      registry("NCT02314169", "inclusion", ["cns"], "Brain metastases are allowed if they have been adequately treated with radiotherapy or surgery and have been stable for at least three months prior to registration; eligible subjects should be neurologically asymptomatic; there is no magnetic resonance imaging (MRI) evidence of progression for a minimum of 4 weeks after treatment is complete and within 28 days prior to the first dose of nivolumab administration; there must also be no requirement for immunosuppressive doses of systemic corticosteroids (\\> 10 mg/day prednisone equivalents) for at least 2 weeks prior to study drug administration"),
    ],
  },
  {
    cohortId: "tgct-sems", nctId: "NCT02537548",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "Disease had to be isolated to retroperitoneal nodes.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02537548", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status =\\< 1"),
      registry("NCT02537548", "inclusion", ["cns"], "Pure seminoma after orchiectomy presenting with isolated retropreritoneal lymphadenopathy OR stage I pure seminoma with isolated retroperitoneal relapse. Relapse should be within 3 years"),
    ],
  },
  {
    cohortId: "tgct-sakk", nctId: "NCT01593241",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 50, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT01593241", "inclusion", ["ageMin"], "Age ≥ 18 years."),
      registry("NCT01593241", "inclusion", ["ecogMax"], "WHO performance status 0-2."),
      registry("NCT01593241", "inclusion", ["renalMinCrCl"], "Adequate renal function (calculated creatinine clearance ≥ 50 ml/min, according to the formula of Cockcroft-Gault)."),
      registry("NCT01593241", "inclusion", ["cns"], "Tumor stage at diagnosis or at relapse after primary active surveillance is pT1-4\\* cN1-2 cM0 according to UICC TNM 2009 is pT1-4 cN1-2 cM0 according to UICC TNM 2009."),
    ],
  },
  {
    cohortId: "bone-sarcoma-rego", nctId: "NCT02389244",
    kpsMin: 60, lvefMin: 50,
    enrolled: {},
    unverified: {
      ageMin: "The protocol includes children with osteosarcoma. The analysis here is limited to adults.",
      ecogMax: "The adult criterion gives a strict upper bound without quoting an inclusive maximum.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02389244", "inclusion", ["kpsMin", "unverified.ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status \\<2 (Karnofsky ≥60%) for adults patients;"),
      registry("NCT02389244", "exclusion", ["lvefMin"], "Left ventricular ejection fraction (LVEF) \\<50%"),
      registry("NCT02389244", "inclusion", ["unverified.ageMin"], "Age ≥10 years for osteosarcomas, Ewing sarcomas and chondrosarcomas (for chordomas, patients must be ≥18 years);"),
    ],
  },
  {
    cohortId: "bone-sarcoma-cabo-osteo", nctId: "NCT02243605",
    ageMin: 12, ecogMax: 1, cns: "treated-stable-only", qtcFMaxMs: { male: 500, female: 500, exclusive: false },
    enrolled: {},
    notes: {
      ageMin: "Only six centres could enrol patients aged 12 to 15.",
      qtcFMaxMs: "A high initial reading prompted repeat measurements and assessment of the average.",
    },
    unverified: {
      renalMinCrCl: "The clearance is indexed to body surface area.",
    },
    sources: [
      registry("NCT02243605", "inclusion", ["ageMin"], "Young patient age between 12 - 15 could be included in only 6 centers (Bordeaux, Lyon, Villejuif, Lille, Marseille and Paris)"),
      registry("NCT02243605", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status =\\< 1"),
      registry("NCT02243605", "exclusion", ["cns"], "Known brain metastases or cranial epidural disease unless adequately treated with radiotherapy and/or surgery (including radiosurgery) and stable for at least 2 weeks before the first dose of study treatment; eligible subjects must be neurologically asymptomatic and without corticosteroid treatment at the time of the start of study treatment"),
      registry("NCT02243605", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "The subject has a corrected QT interval calculated by the Fridericia formula (QTcF) \\> 500 ms within 28 days before treatment; note: if initial QTcF is found to be \\> 500 ms, two additional electrocardiograms (EKGs) separated by at least 3 minutes should be performed; if the average of these three consecutive results for QTcF is =\\< 500 ms, the subject meets eligibility in this regard"),
      registry("NCT02243605", "inclusion", ["unverified.renalMinCrCl"], "Creatinine =\\< 1.5 x ULN OR creatinine clearance \\>= 50 mL/min/1.73 m\\^2 for patients with creatinine levels above institutional normal (Cockcroft formula)"),
    ],
  },

  // Uveal melanoma and lymphomas
  {
    cohortId: "um-gem", nctId: "NCT02626962",
    ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
    },
    sources: [
      registry("NCT02626962", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 to 1;"),
      registry("NCT02626962", "exclusion", ["cns"], "Active brain metastases or leptomeningeal metastases. Subjects with brain metastases are eligible if these have been treated and there is no magnetic resonance imaging (MRI) evidence of progression for at least 8 weeks after treatment is complete and within 28 days prior to first dose of study drug administration. There must also be no requirement for immunosuppressive doses of systemic corticosteroids (\\> 10 mg/day prednisone equivalents) for at least 2 weeks prior to study drug administration."),
      registry("NCT02626962", "inclusion", ["unverified.ageMin"], "Age\\>18 years;"),
    ],
  },
  {
    cohortId: "um-chopin", nctId: "NCT04283890",
    ageMin: 18, ageMax: 75, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The WHO ceiling is given as a Roman numeral.",
    },
    sources: [
      registry("NCT04283890", "inclusion", ["ageMin", "ageMax"], "Age between 18-75 yrs"),
      registry("NCT04283890", "exclusion", ["cns"], "Cerebral or meningeal metastasized uveal melanoma"),
      registry("NCT04283890", "inclusion", ["unverified.ecogMax"], "World Health Organization (WHO) Performance Status 0 or I"),
    ],
  },
  {
    cohortId: "tcl-nlg-enrolled", nctId: "NCT00791947",
    ageMin: 18, ageMax: 67, lvefMin: 45,
    enrolled: {},
    notes: {
      ageMax: "Entry above 60 was at the treating physician’s discretion.",
    },
    unverified: {
      ecogMax: "The exclusion names grade 4 without quoting an inclusive maximum.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00791947", "inclusion", ["ageMin", "ageMax"], "Age 18-60 years. Patients in the age range 61-67 years may be included in this protocol at discretion of the treating physician."),
      registry("NCT00791947", "exclusion", ["lvefMin"], "Patients with severe cardiac (i.e. severe heart failure requiring symptomatic treatment or a cardiac ejection fraction of less than 45%), pulmonary, neurologic, psychiatric, renal, hepatic or metabolic disease."),
      registry("NCT00791947", "exclusion", ["unverified.ecogMax"], "WHO Performance Status grade 4 (Appendix II)"),
    ],
  },
  {
    cohortId: "tcl-propel-enrolled", nctId: "NCT00364923",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT00364923", "inclusion", ["ageMin"], "≥ 18 years of age."),
      registry("NCT00364923", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status ≤ 2."),
      registry("NCT00364923", "exclusion", ["cns"], "Patient has, or history of, brain metastases or central nervous system (CNS) disease."),
    ],
  },
  {
    cohortId: "tcl-romidepsin-enrolled", nctId: "NCT00426764",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The restriction concerns CNS lymphoma.",
      lvefMin: "The lower limit depends on the imaging method.",
    },
    sources: [
      registry("NCT00426764", "inclusion", ["ageMin"], "Age ≥18 years;"),
      registry("NCT00426764", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0-2;"),
      registry("NCT00426764", "exclusion", ["unverified.cns"], "Known central nervous system (CNS) lymphoma \\[computed tomography (CT) or magnetic resonance imaging (MRI) scans are required only if brain metastasis is suspected clinically\\];"),
      registry("NCT00426764", "exclusion", ["unverified.lvefMin"], "Congestive heart failure (CHF) that meets New York Heart Association (NYHA) Class II to IV definitions and/or ejection fraction \\<40% by MUGA scan or \\<50% by echocardiogram and/or MRI;"),
    ],
  },
  {
    cohortId: "tcl-belief-enrolled", nctId: "NCT00865969",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT00865969", "inclusion", ["ageMin"], "Age ≥ 18 years."),
      registry("NCT00865969", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0-2."),
      registry("NCT00865969", "exclusion", ["unverified.cns"], "Symptomatic or untreated central nervous system (CNS) metastases."),
    ],
  },
  {
    cohortId: "tcl-vorinostat", nctId: "NCT00091559",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
      renalMinCrCl: "The criterion gives no numerical clearance threshold.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00091559", "inclusion", ["unverified.ageMin"], "Age: over 18 years of age"),
      registry("NCT00091559", "inclusion", ["unverified.renalMinCrCl"], "Patients also require adequate heart, liver, and kidney function."),
    ],
  },
  {
    cohortId: "pcnsl-ielsg20", nctId: "NCT00210314",
    ageMin: 18, ageMax: 75, renalMinCrCl: 60,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives a strict upper bound without quoting an inclusive maximum.",
      cns: "Primary CNS lymphoma is distinct from brain metastases.",
      lvefMin: "The registry says VEF without specifying the left ventricle.",
    },
    sources: [
      registry("NCT00210314", "inclusion", ["ageMin", "ageMax"], "Age 18 - 75 years."),
      registry("NCT00210314", "inclusion", ["renalMinCrCl", "unverified.lvefMin"], "Adequate bone marrow (PLT \\> 100000 mm3, Hb ≥ 9 g/dl, ANC ≥ 2.000 mm3), renal (creatinine clearance ≥ 60 mL/min), cardiac (VEF ≥ 50%), and hepatic function (total serum bilirubin \\< 3 mg/dL, AST/ALT and gGT \\< 2 per upper normal limit value)."),
      registry("NCT00210314", "inclusion", ["unverified.ecogMax"], "ECOG performance status \\< 3"),
      registry("NCT00210314", "inclusion", ["unverified.cns"], "Disease exclusively localized into the central nervous system, cranial nerves or eyes."),
    ],
  },
  {
    cohortId: "pcnsl-precis", nctId: "NCT00863460",
    renalMinCrCl: 60,
    enrolled: {},
    unverified: {
      ageMin: "The inclusion and exclusion lists differ at the age endpoints.",
      ageMax: "The upper endpoint is strict in the inclusion list.",
      cns: "Primary CNS lymphoma is distinct from brain metastases.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT00863460", "exclusion", ["renalMinCrCl"], "Renal insufficiency or creatinin clearance \\< 60 ml/min"),
      registry("NCT00863460", "inclusion", ["unverified.ageMin", "unverified.ageMax"], "Age \\> 18 and \\< 60 ans."),
      registry("NCT00863460", "exclusion", ["unverified.ageMin", "unverified.ageMax"], "Age \\< 18 or \\> 60 ans"),
      registry("NCT00863460", "inclusion", ["unverified.cns"], "Histopathologically or cytologically proven diagnostic of Primary CNS lymphoma"),
    ],
  },
  {
    cohortId: "pcnsl-alliance", nctId: "NCT01511562",
    ageMin: 18, ageMax: 75, renalMinCrCl: 50,
    enrolled: {},
    unverified: {
      kpsMin: "The Karnofsky floor depends on age.",
      ecogMax: "The trial used age-dependent Karnofsky criteria.",
      cns: "Primary CNS lymphoma is distinct from brain metastases.",
    },
    sources: [
      registry("NCT01511562", "inclusion", ["ageMin", "ageMax"], "Age- Patients must be between the ages of 18 and 75 years."),
      registry("NCT01511562", "inclusion", ["renalMinCrCl"], "Required Initial Laboratory Values: ANC ≥ 1500/mcL, AST and ALT \\< 2 x upper limit of normal (ULN), total bilirubin ≤ 3 mg/dL, creatinine clearance ≥ 50 mL/min, platelet count ≥ 100,000/mcL"),
      registry("NCT01511562", "inclusion", ["unverified.kpsMin", "unverified.ecogMax"], "Karnofsky Performance Scale - Patients must measure Karnofsky Performance Scale ≥ 30 (≥ 50 for patients ages 60-70)."),
      registry("NCT01511562", "inclusion", ["unverified.cns"], "Documentation of Disease: Diagnosis of primary CNS diffuse large B-cell lymphoma confirmed by one of the following: brain biopsy or resection, cerebrospinal fluid and vitreous fluid."),
    ],
  },
  {
    cohortId: "pcnsl-rtog", nctId: "NCT01399372",
    ageMin: 18,
    enrolled: {},
    unverified: {
      kpsMin: "The Karnofsky threshold depends on the cause of the neurological deficit.",
      ecogMax: "The trial used Karnofsky performance status.",
      renalMinCrCl: "The clearance threshold is indexed to body surface area.",
      cns: "Primary CNS lymphoma is distinct from brain metastases.",
    },
    sources: [
      registry("NCT01399372", "inclusion", ["ageMin"], "Age ≥ 18"),
      registry("NCT01399372", "inclusion", ["unverified.kpsMin", "unverified.ecogMax"], "Karnofsky performance status (KPS) equal to 50 or higher, with the following exception"),
      registry("NCT01399372", "inclusion", ["unverified.kpsMin", "unverified.ecogMax"], "Patients with KPS 30 to 50 are eligible if the reason for the poor performance status is neurologic deficit from primary central nervous system (CNS) lymphoma. (Patients with KPS 30 to 50 due to reasons other than primary CNS lymphoma are ineligible. Patients with KPS under 30 for any reason are ineligible)"),
      registry("NCT01399372", "inclusion", ["unverified.renalMinCrCl"], "Calculated creatinine clearance (CrCl) \\> 50cc/min/1.73m2, using the Cockcroft-Gault equation, as follows:"),
      registry("NCT01399372", "inclusion", ["unverified.cns"], "B-cell non-Hodgkin's lymphoma(NHL) involving the brain, as demonstrated by contrast-enhanced Magnetic resonance imaging (MRI) and histologic confirmation by one of the following within 6 weeks prior to registration:"),
    ],
  },
  {
    cohortId: "pcnsl-anocef", nctId: "NCT00503594",
    ageMin: 60, kpsMin: 40, renalMinCrCl: 40, renalMinCrClExclusive: true,
    enrolled: {},
    unverified: {
      ecogMax: "The trial used Karnofsky performance status.",
      cns: "Primary CNS lymphoma is distinct from brain metastases.",
    },
    sources: [
      registry("NCT00503594", "inclusion", ["ageMin"], "Age ≥ 60 years"),
      registry("NCT00503594", "inclusion", ["kpsMin", "unverified.ecogMax"], "KPS 40 or higher"),
      registry("NCT00503594", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "Leucocytes\\>3.500/mm3, platelets\\>130.000/mm3, Bilirubin \\< 2 mg, transaminases \\< 2.5 N), creatinine \\< 150 μM/l, creatinine clearance \\> 40 ml/min"),
      registry("NCT00503594", "inclusion", ["unverified.cns"], "primary central nervous system lymphoma histologically confirmed by brain biopsy, CSF cytology or vitrectomy"),
    ],
  },
  {
    cohortId: "pcnsl-iloc", nctId: "NCT02542514",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "Primary CNS lymphoma is distinct from brain metastases.",
    },
    sources: [
      registry("NCT02542514", "inclusion", ["ageMin"], "Aged 18 years and older."),
      registry("NCT02542514", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0, 1 or 2."),
      registry("NCT02542514", "inclusion", ["unverified.cns"], "Histologically confirmed diagnosis of PCNSL or cytologically proven diagnosis of IOL or lymphomatous meningitis of B-cell type. In case of CNS lymphoma relapse or refractory PCNSL, cerebral biopsies are not required if imaging reveals typical images of PCNSL. In case of isolated IOL relapse, vitrectomy is not required if i) vitrectomy was part of the initial diagnosis workout, and ii) ocular examination and dosage of IL-10 in the anterior chamber of the eye performed at relapse or progression are highly in favour of IOL relapse (\\> 50 pg/ml in aqueous humor or 400 pg/ml in vitreous)."),
    ],
  },

  // Kaposi sarcoma, thymic and gestational trophoblastic tumours, penile cancer
  {
    cohortId: "ks-kaart-itt", nctId: "NCT00380770",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00380770", "inclusion", ["ecogMax"], "ECOG performance status 0-2"),
      registry("NCT00380770", "inclusion", ["unverified.ageMin"], "Adults \\> 18 years"),
    ],
  },
  {
    cohortId: "ks-pom-full", nctId: "NCT01495598",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 45,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01495598", "inclusion", ["ageMin"], "Age greater than or equal to 18 Years."),
      registry("NCT01495598", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status less than or equal to 2"),
      registry("NCT01495598", "inclusion", ["renalMinCrCl"], "Estimated or measured creatinine clearance greater than or equal to 45mL/minute"),
    ],
  },
  {
    cohortId: "ks-delyon-itt", nctId: "NCT03469804",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      renalMinCrCl: "The registry calls this clearance but specifies an MDRD calculation.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03469804", "inclusion", ["ageMin"], "Be ≥ 18 years of age on day of signing informed consent."),
      registry("NCT03469804", "inclusion", ["ecogMax"], "Have a performance status of 0 or 1 on the ECOG Performance Scale."),
      registry("NCT03469804", "inclusion", ["unverified.renalMinCrCl"], "Hematological : Absolute neutrophil count (ANC) ≥1,000/mm3, Platelets ≥100,000 / mm3, Hemoglobin ≥ 9 g/dL Renal: Calculated creatinine clearance ≥40 mL/min (using Modification of diet in renal disease (MDRD) formula) Hepatic: AST (SGOT) and ALT (SGPT) ≤ 2.5xULN, serum total bilirubin ≤ 1.5xULN OR direct bilirubin ≤ ULN for subjects with total bilirubin levels \\>1.5xULN."),
    ],
  },
  {
    cohortId: "ks-zer-itt", nctId: "NCT03219671",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
      ecogMax: "The registry gives a strict upper bound without quoting an inclusive maximum.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03219671", "inclusion", ["unverified.ageMin"], "Age \\> 18"),
      registry("NCT03219671", "inclusion", ["unverified.ecogMax"], "ECOG PS \\< 2"),
    ],
  },
  {
    cohortId: "tet-lemma-safety", nctId: "NCT00010257",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00010257", "inclusion", ["ageMin"], "Age 18 and over"),
      registry("NCT00010257", "inclusion", ["ecogMax"], "ECOG Performance Status 0-1"),
    ],
  },
  {
    cohortId: "tet-thomas-treated", nctId: "NCT01621568",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      kpsMin: "The Karnofsky floor is strict.",
      renalMinCrCl: "The clearance threshold is indexed to body surface area.",
      cns: "Baseline imaging must show no brain metastases, yet the exclusion list allows some previously treated stable disease.",
    },
    sources: [
      registry("NCT01621568", "inclusion", ["ageMin"], "3.1.5 Age greater than or equal to 18 years."),
      registry("NCT01621568", "inclusion", ["ecogMax", "unverified.kpsMin"], "3.1.6 Eastern Cooperative Oncology Group (ECOG) performance status less than or equal to 2 (Karnofsky \\> 50 percent)"),
      registry("NCT01621568", "inclusion", ["unverified.renalMinCrCl"], "creatinine clearance greater than or equal to 60 mL/min/1.73 m(2) for patients with creatinine levels above institutional normal."),
      registry("NCT01621568", "inclusion", ["unverified.cns"], "3.1.12 Absence of brain metastases as confirmed by imaging of the brain by magnetic resonance imaging (MRI) or computed tomography (CT) brain with contrast performed at baseline screening"),
      registry("NCT01621568", "exclusion", ["unverified.cns"], "3.2.3 Patients with symptomatic brain metastases will be excluded from trial secondary to poor prognosis. However, patients who have had treatment for their brain metastasis and whose brain disease has remained stable for 3 months without steroid therapy may be enrolled."),
    ],
  },
  {
    cohortId: "tet-zucali", nctId: "NCT02049047",
    ecogMax: 2, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      cns: "Entry after treatment depended on stability off steroids and investigator review.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02049047", "inclusion", ["ecogMax"], "Performance status (ECOG)\\<=2"),
      registry("NCT02049047", "exclusion", ["cns"], "Patients with symptomatic brain metastases. However, patients who have had treatment for their brain metastases and whose brain metastatic disease status has remained stable for at least 3 months without steroids may be enrolled at the discretion of the investigator."),
    ],
  },
  {
    cohortId: "tet-octreotide", nctId: "NCT00003283",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00003283", "inclusion", ["ageMin", "ecogMax"], "Age: 18 and over Performance status: ECOG 0-1"),
    ],
  },
  {
    cohortId: "gtn-osborne", nctId: "NCT00003702",
    enrolled: {},
    unverified: {
      ecogMax: "The registry uses the GOG scale. No ECOG conversion was made.",
      cns: "The registry lists metastatic sites as one route into the trial without a general brain metastasis rule.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT00003702", "inclusion", ["unverified.ecogMax"], "Performance status - GOG 0-2"),
      registry("NCT00003702", "inclusion", ["unverified.cns"], "Histologically proven low-risk gestational trophoblastic neoplasia (persistent hydatidiform mole or choriocarcinoma), defined as 1 of the following:"),
      registry("NCT00003702", "inclusion", ["unverified.cns"], "Metastases to vagina, parametria, or lung (if no single pulmonary lesion is greater than 2 cm)"),
    ],
  },
  {
    cohortId: "gtn-schink", nctId: "NCT01535053",
    enrolled: {},
    unverified: {
      ecogMax: "The registry uses the GOG scale. No ECOG conversion was made.",
      cns: "The metastasis restriction is specific to choriocarcinoma.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT01535053", "exclusion", ["unverified.ecogMax"], "Patients with Gynecologic Oncology Group (GOG) performance status of 3 or 4"),
      registry("NCT01535053", "inclusion", ["unverified.cns"], "Histologically proven non-metastatic choriocarcinoma OR"),
      registry("NCT01535053", "inclusion", ["unverified.cns"], "Histologically proven metastatic choriocarcinoma if the metastatic site(s) is restricted to one (or more) of the following: vagina, parametrium, or lung"),
    ],
  },
  {
    cohortId: "gtn-jiang", nctId: "NCT04562558",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The registry uses the GOG scale. No ECOG conversion was made.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT04562558", "inclusion", ["cns"], "Stage I - III disease"),
      registry("NCT04562558", "inclusion", ["unverified.ecogMax"], "Performance status - GOG 0-2"),
    ],
  },
  {
    cohortId: "gtn-you", nctId: "NCT03135769",
    ecogMax: 2, renalMinCrCl: 30, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
    },
    sources: [
      registry("NCT03135769", "inclusion", ["ecogMax", "unverified.ageMin"], "Woman older than 18 years - Patients with Eastern Cooperative Oncology Group (ECOG) performance status ≤ 2"),
      registry("NCT03135769", "inclusion", ["renalMinCrCl"], "Calculated creatinine clearance \\>= 30 ml/min according to the Cockcroft-Gault formula (or local institutional standard method)"),
      registry("NCT03135769", "exclusion", ["cns"], "All subjects with brain metastases, except those meeting the following criteria:"),
      registry("NCT03135769", "exclusion", ["cns"], "Brain metastases that have been treated locally and are clinically stable for at least 2 weeks prior to enrollment"),
      registry("NCT03135769", "exclusion", ["cns"], "No on-going neurological symptoms that are related to the brain localization of the disease (sequelae that are a consequence of the treatment of the brain metastases are acceptable)"),
      registry("NCT03135769", "exclusion", ["cns"], "Subjects with brain metastases must be either off steroids except a stable or decreasing dose of \\<10mg daily prednisone (or equivalent)"),
    ],
  },
  {
    cohortId: "pscc-tip", nctId: "NCT00512096",
    ageMin: 14, ecogMax: 2, renalMinCrCl: 40, cns: "excluded",
    enrolled: {},
    unverified: {
      lvefMin: "The threshold applies only with a history of significant coronary disease.",
    },
    sources: [
      registry("NCT00512096", "inclusion", ["ageMin", "ecogMax"], "Age \\>/= 14 years of age. Life expectancy greater than or equal to 6 months. PS \\</= 2 (ECOG)."),
      registry("NCT00512096", "inclusion", ["renalMinCrCl"], "Patients must have adequate physiologic reserve as evidenced by: absolute neutrophil count (ANC) \\>/= 1,500/mm3(superscript) and platelet count \\>/= 100,000/mm3. Transaminases \\</= 2 times the upper limit of normal. Conjugated bilirubin \\</= 1.5mg/dL. Creatinine clearance (either calculated or measured) of \\>/= 40ml/minute."),
      registry("NCT00512096", "exclusion", ["cns"], "Distant metastasis (TNM stage M1, i.e., lung, bone, other visceral sites, lymph node metastasis above the aortic bifurcation)."),
      registry("NCT00512096", "inclusion", ["unverified.lvefMin"], "No evidence of active ischemia on the EKG and, for patients with significant prior coronary artery disease history, an ejection fraction of more than 40%. No evidence of severe conduction abnormalities on EKG."),
    ],
  },
  {
    cohortId: "pscc-basket", nctId: "NCT02721732",
    ecogMax: 1, renalMinCrCl: 60, cns: "treated-stable-only",
    renalSerumCreatinineAlternative: "Serum creatinine at most 1.5 times the upper limit of normal. The protocol also allowed GFR.",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02721732", "inclusion", ["ecogMax"], "Have a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) performance scale"),
      registry("NCT02721732", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine OR measured or calculated creatinine clearance (glomerular filtration rate \\[GFR\\] can also be used in place of creatinine or creatinine clearance \\[CrCl\\]) =\\< 1.5 X upper limit of normal (ULN) OR \\>= 60 mL/min for subject with creatinine levels \\> 1.5 X institutional ULN (performed within 28 days of treatment initiation)"),
      registry("NCT02721732", "exclusion", ["cns"], "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis; subjects with previously treated brain metastases may participate provided they are stable (without evidence of progression by imaging for at least four weeks prior to the first dose of trial treatment and any neurologic symptoms have returned to baseline), have no evidence of new or enlarging brain metastases, and are not using steroids for at least 7 days prior to trial treatment; this exception does not include carcinomatous meningitis which is excluded regardless of clinical stability"),
    ],
  },
  {
    cohortId: "pscc-orpheus", nctId: "NCT04231981",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 30, cns: "treated-stable-only",
    renalSerumCreatinineAlternative: "Serum creatinine at most 1.5 times the upper limit of normal. The protocol also allowed GFR.",
    enrolled: {},
    sources: [
      registry("NCT04231981", "inclusion", ["ageMin"], "Male patients ≥ 18 years of age at the time of signing ICF."),
      registry("NCT04231981", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status (PS) 0-1."),
      registry("NCT04231981", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Renal: Serum creatinine ≤ 1.5 x ULN; alternately measured or calculated creatinine clearance ≥30 mL/min with creatinine levels \\>1.5 × institutional ULN (glomerular filtration rate \\[GFR\\] can also be used in place of creatinine or creatinine clearance)."),
      registry("NCT04231981", "exclusion", ["cns"], "Known active uncontrolled or symptomatic Central Nervous System (CNS) metastases, carcinomatous meningitis, or leptomeningeal disease as indicated by clinical symptoms, cerebral edema, and/or progressive growth. Patients with a history of CNS metastases or cord compression are eligible if they have been definitively treated (e.g., radiotherapy, stereotactic surgery) and are clinically stable off anticonvulsants and steroids for at least 4 weeks before randomization."),
    ],
  },
  {
    cohortId: "pscc-pericles", nctId: "NCT03686332",
    ecogMax: 1, renalMinCrCl: 30, renalMinCrClExclusive: true, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
    },
    sources: [
      registry("NCT03686332", "inclusion", ["ecogMax"], "World Health Organisation (WHO) performance status of 0 or 1."),
      registry("NCT03686332", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "Serum creatinine clearance \\>30 mL/min by calculation with the Cockcroft-Gault formula (Cockcroft and Gault 1976) or by 24-hour urine collection measurement."),
      registry("NCT03686332", "exclusion", ["cns"], "Brain metastases or leptomeningeal disease. Inclusion of patients with brain metastases is allowed if patients have been adequately treated, are not symptomatic and show no signs of progression on brain imaging 28 days after completion of treatment (including surgery, radiotherapy or treatment with systemic corticosteroids)."),
      registry("NCT03686332", "inclusion", ["unverified.ageMin"], "Age \\> 18 years at time of study entry."),
    ],
  },

  // Article cohorts — breast cancer
  {
    cohortId: "wave11i-impassion030-itt", nctId: "NCT03498716",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT03498716", "inclusion", ["cns"], "Non-metastatic operable Stage II-III breast cancer"),
    ],
  },
  {
    cohortId: "lehmann-response-cohort", nctId: "NCT01560663",
    ageMin: 18, ageMax: 75,
    enrolled: {},
    unverified: {
      ecogMax: "The strict limit gives no inclusive maximum in digits.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01560663", "inclusion", ["ageMin", "ageMax"], "Age 18-75 years."),
      registry("NCT01560663", "inclusion", ["unverified.ecogMax"], "Adequate performance status (ECOG \\<2)."),
    ],
  },
  {
    cohortId: "paired-biopsies-cohort", nctId: "NCT01815242",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The strict limit gives no inclusive maximum in digits.",
    },
    sources: [
      registry("NCT01815242", "inclusion", ["ageMin"], "Female patients, age at diagnosis 18 years and above (consider patients at 70 years and above for ADAPT Elderly)"),
      registry("NCT01815242", "inclusion", ["cns"], "No clinical evidence for distant metastasis (M0)"),
      registry("NCT01815242", "inclusion", ["unverified.ecogMax"], "Performance Status ECOG \\< 1 or KI \\> 80 %"),
    ],
  },
  {
    cohortId: "durvalumab-signature-cohort", nctId: "NCT02489448",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The age is written in words rather than digits.",
      renalMinCrCl: "The clearance criterion is written as an upper limit.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT02489448", "inclusion", ["cns"], "Newly diagnosed histologically confirmed stage I-III, ER, PR and HER2 negative invasive breast cancer as defined by the ASCO CAP guidelines for whom systemic chemotherapy would be indicated based on physician judgment following standard NCCN practice guidelines."),
      registry("NCT02489448", "inclusion", ["unverified.ageMin"], "Eighteen years of age or older on the day of signing informed consent."),
      registry("NCT02489448", "inclusion", ["unverified.renalMinCrCl"], "serum creatinine \\< 1.5 x ULN or serum creatinine clearance \\< 50mL/min"),
    ],
  },
  {
    cohortId: "nacatrine-cohort", nctId: "NCT02978495",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The strict limit gives no inclusive maximum in digits.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02978495", "inclusion", ["cns"], "Stage II or III;"),
      registry("NCT02978495", "inclusion", ["unverified.ecogMax"], "Performance Status ECOG \\<2 or Karnofsky \\>50%;"),
    ],
  },
  {
    cohortId: "genotyped-brca-cohort", nctId: "NCT00567554",
    kpsMin: 80, cns: "excluded", renalMinCrCl: 60,
    renalSerumCreatinineAlternative: "The protocol also allowed a serum creatinine result within its specified limits.",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
      ecogMax: "The trial used Karnofsky performance status.",
    },
    sources: [
      registry("NCT00567554", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky Performance status index at least 80%;"),
      registry("NCT00567554", "exclusion", ["cns"], "Evidence of distant metastasis;"),
      registry("NCT00567554", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Hematology: Absolute neutrophil count (ANC) ≥ 2.0 x 10e9/L platelets ≥ 100 x 10e9/L, Hemoglobin ≥ 10 g/dL (≥ 6.2 mmol/L) Hepatic function: Total bilirubin \\< 1 x UNL ASAT (SGOT) and ALAT (SGPT)≤ 2.5 x UNL Alkaline phosphatase ≤ 5 UNL. Patients with ASAT and / or ALAT \\> 1.5 x UNL associated with alkaline phosphatase \\> 2.5 x UNL are not eligible for the study; Renal function: Creatinine ≤ 175 µmol/L (2 mg/dL) \\< 1,25 UNL (or the calculated creatinine clearance ≥ 60 mL/min) Urine dipstick for proteinuria \\< 2+. Patients discovered to have ≥2+ proteinuria on dipstick urinalysis should undergo a 24 hour urine collection and must demonstrate ≤1 g of protein in 24 hours"),
      registry("NCT00567554", "inclusion", ["unverified.ageMin"], "Age older than 18 years;"),
    ],
  },
  {
    cohortId: "pembrolizumab-pooled-cohort", nctId: "NCT02622074",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02622074", "inclusion", ["ecogMax"], "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1."),
    ],
  },
  {
    cohortId: "kornelia-response-orr-cohort", nctId: "NCT04061863",
    ageMin: 20, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    sources: [
      registry("NCT04061863", "inclusion", ["ageMin"], "Age 20 years or older"),
      registry("NCT04061863", "inclusion", ["ecogMax"], "ECOG performance status(PS) 0 or 1"),
      registry("NCT04061863", "exclusion", ["cns"], "Known central nervous system (CNS) disease, except for those subjects with treated brain metastasis who are stable for at least 1 month, having no evidence of progression or hemorrhage after treatment and no ongoing requirement for corticosteroids, as ascertained by clinical examination and brain imaging (magnetic resonance imaging \\[MRI\\] or computed tomography \\[CT\\]) during the screening period"),
    ],
  },
  {
    cohortId: "artemis-response-pcr-cohort", nctId: "NCT02276443",
    ecogMax: 2, lvefMin: 50,
    enrolled: {},
    unverified: {
      renalMinCrCl: "The clearance is indexed to body surface area.",
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02276443", "exclusion", ["ecogMax"], "Patients with Zubrod performance status of \\> 2"),
      registry("NCT02276443", "inclusion", ["lvefMin"], "Patients must have left ventricular ejection fraction (LVEF) \\>= 50% by multi gated acquisition scan (MUGA) or echocardiogram (ECHO) within 12 weeks prior to starting adriamycin"),
      registry("NCT02276443", "inclusion", ["unverified.renalMinCrCl"], "Creatinine within 1.5 X the upper limits of normal OR creatinine clearance \\> 60 mL/min/1.73 m\\^2 for patients with creatinine levels above institutional normal"),
    ],
  },
  {
    cohortId: "adjuvant-rna-ae-cohort", nctId: "NCT02316457",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02316457", "inclusion", ["ageMin"], "Female patients, ≥ 18 years of age"),
      registry("NCT02316457", "inclusion", ["ecogMax"], "ECOG performance status (PS) 0-1"),
    ],
  },
  {
    cohortId: "pearl-neo-pcr-cohort", nctId: "NCT03366844",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03366844", "inclusion", ["ecogMax"], "ECOG performance status score of 0 or 1"),
      registry("NCT03366844", "inclusion", ["cns"], "No indication of distant metastases"),
    ],
  },
  {
    cohortId: "everolimus-neo-pcr-cohort", nctId: "NCT00930930",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT00930930", "inclusion", ["ageMin"], "Patient must be ≥ 18 years of age."),
      registry("NCT00930930", "inclusion", ["ecogMax"], "ECOG performance status 0-1."),
      registry("NCT00930930", "exclusion", ["cns"], "Evidence of distant metastatic disease (i.e. lung, liver, bone, brain, etc.)"),
    ],
  },
  {
    cohortId: "olaparib-primary-orr-cohort", nctId: "NCT02624973",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
    },
    sources: [
      registry("NCT02624973", "inclusion", ["ecogMax"], "WHO performance status 0-1"),
      registry("NCT02624973", "inclusion", ["cns"], "Distant metastasis not suspected. Patients will undergo radiology exams during screening phase, after signing the informed consent."),
      registry("NCT02624973", "inclusion", ["unverified.ageMin"], "Age \\>18 years"),
    ],
  },
  {
    cohortId: "p56-bre-all", nctId: "NCT01074970",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT01074970", "inclusion", ["cns"], "Must have histologically or cytologically confirmed triple negative (ER-/PR-/HER2-) invasive breast cancer, stage I-III at diagnosis (AJCC 6th edition) based on initial evaluation by clinical examination and/or breast imaging. NOTE: Patients with ER+ and/or PR+ may enroll ONLY if they are known carriers of a deleterious mutation in BRCA1 or BRCA2. Patients with HER2+ tumors may not enroll regardless of BRCA status."),
      registry("NCT01074970", "inclusion", ["unverified.ageMin"], "Age \\> 18 years at the time of consent."),
    ],
  },
  {
    cohortId: "impassion130-itt", nctId: "NCT02425891",
    ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      cns: "The registry specifies treated asymptomatic metastases without giving a stability interval.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02425891", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance status of 0 or 1"),
      registry("NCT02425891", "exclusion", ["cns"], "Known central nervous system (CNS) disease, except for treated asymptomatic CNS metastases"),
    ],
  },
  {
    cohortId: "p09-br-violette-itt", nctId: "NCT03330847",
    ageMin: 18, ecogMax: 1, qtcFMaxMs: { male: 450, female: 470, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT03330847", "inclusion", ["ageMin"], "Male or female ≥18 years of age."),
      registry("NCT03330847", "inclusion", ["ecogMax"], "ECOG PS 0-1 within 28 days of randomisation."),
      registry("NCT03330847", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Mean resting corrected QTc interval using the Fridericia formula (QTcF) \\>470 msec/female patients and \\>450 msec for male patients (as calculated per institutional standards) obtained from 3 ECGs performed 2-5 minutes apart at study entry, or congenital long QT syndrome."),
      registry("NCT03330847", "exclusion", ["unverified.cns"], "Patients with symptomatic uncontrolled brain metastases."),
    ],
  },
  {
    cohortId: "cape-immune-orr-cohort", nctId: "NCT02734290",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    sources: [
      registry("NCT02734290", "inclusion", ["ageMin"], "Be 18 years of age on day of signing informed consent."),
      registry("NCT02734290", "inclusion", ["ecogMax"], "Have a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale."),
      registry("NCT02734290", "exclusion", ["cns"], "Has known active central nervous system (CNS) metastases and/or carcinomatous meningitis. Subjects with previously treated brain metastases may participate provided they are stable (without evidence of progression by imaging for at least four weeks prior to the first dose of trial treatment and any neurologic symptoms have returned to baseline), have no evidence of new or enlarging brain metastases, and are not using steroids for at least 7 days prior to trial treatment. This exception does not include carcinomatous meningitis which is excluded regardless of clinical stability."),
    ],
  },
  {
    cohortId: "tonic-specimens-orr-cohort", nctId: "NCT02499367",
    ageMin: 18, ecogMax: 1, cns: "asymptomatic-allowed",
    enrolled: {},
    sources: [
      registry("NCT02499367", "inclusion", ["ageMin"], "18 years or older"),
      registry("NCT02499367", "inclusion", ["ecogMax"], "WHO performance status of 0 or 1"),
      registry("NCT02499367", "inclusion", ["cns"], "Subjects with brain metastases are eligible if these are not symptomatic. Subjects who received prior treatment for brain metastases should be free of progression on magnetic resonance imaging (MRI) for at least 4 weeks after treatment is completed and prior to first dose of study drug administration. There must also be no requirement for immunosuppressive doses of systemic corticosteroids (\\> 10 mg/day prednisone equivalents) for at least 2 weeks prior to study drug administration."),
    ],
  },
  {
    cohortId: "chemo-pembro-met-os-cohort", nctId: "NCT03121352",
    ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03121352", "inclusion", ["ecogMax"], "ECOG Performance Status 0-1"),
      registry("NCT03121352", "exclusion", ["cns"], "Subjects with radiographically stable treated brain metastases are eligible but must not have been on steroid therapy for at least 4 weeks"),
    ],
  },
  {
    cohortId: "future-guided-pfs-cohort", nctId: "NCT04395989",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT04395989", "inclusion", ["ecogMax"], "ECOG Performance Status of 0-1"),
      registry("NCT04395989", "exclusion", ["unverified.cns"], "Symptomatic, untreated, or actively progressing CNS metastases"),
    ],
  },
  {
    cohortId: "cmet-basket-pfs-cohort", nctId: "NCT03060356",
    ecogMax: 1, lvefMin: 40, lvefMinExclusive: true, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
    },
    sources: [
      registry("NCT03060356", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Clinical Performance Status 0 or 1"),
      registry("NCT03060356", "inclusion", ["lvefMin", "lvefMinExclusive"], "Cardiac ejection fraction of \\>40% as measured by resting echocardiogram"),
      registry("NCT03060356", "exclusion", ["cns"], "Symptomatic or untreated CNS metastases. Pts with previously treated CNS metastases are eligible if lesions are radiographically/clinically stable without requirement of steroids within 4 weeks prior to treatment"),
      registry("NCT03060356", "inclusion", ["unverified.ageMin"], "Males or female patients age \\> 18 years old"),
    ],
  },
  {
    cohortId: "copper-depletion-efs-cohort", nctId: "NCT00195091",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The strict limit gives no inclusive maximum in digits.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00195091", "inclusion", ["ageMin"], "Because no dosing or adverse event data are currently available on the use of TM in patients \\< 18 years of age, children are excluded from this study."),
      registry("NCT00195091", "inclusion", ["unverified.ecogMax"], "ECOG performance status \\< 1"),
    ],
  },
  {
    cohortId: "p38-match-all", nctId: "NCT03182634",
    ageMin: 18, ecogMax: 2, cns: "treated-stable-only",
    enrolled: {},
    sources: [
      registry("NCT03182634", "inclusion", ["ageMin"], "Aged ≥ 18 years old."),
      registry("NCT03182634", "inclusion", ["ecogMax"], "ECOG performance status ≤ 2."),
      registry("NCT03182634", "exclusion", ["cns"], "Uncontrolled CNS disease (brain metastases or leptomeningeal disease). Patients with prior diagnosis of CNS metastases must be stable by clinical assessment having ceased steroids after prior treatment."),
    ],
  },
  {
    cohortId: "b26-persephone", nctId: "NCT00712140",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT00712140", "inclusion", ["ecogMax"], "ECOG performance status 0-1"),
      registry("NCT00712140", "inclusion", ["cns"], "No evidence of metastatic disease"),
    ],
  },
  {
    cohortId: "p25-br-tqb-all", nctId: "NCT06198751",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT06198751", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status score: 0-1; expected survival of more than 3 months;"),
      registry("NCT06198751", "inclusion", ["cns"], "Clinical stage at the time of visit is T0-4, N1-3, M0 or T2-4, N0, M0;"),
    ],
  },
  {
    cohortId: "p25-br-kn-itt", nctId: "NCT06747338",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT06747338", "inclusion", ["ageMin"], "Aged \\>= 18 years;"),
      registry("NCT06747338", "inclusion", ["ecogMax"], "ECOG PS 0-1;"),
      registry("NCT06747338", "inclusion", ["cns"], "Histologically and cytologically confirmed primary invasive carcinoma of the breast with early (T2-3, N0-1, M0) or locally advanced stage (T2-3, N2-3, M0; T4, any N, M0) (AJCC 8th Edition);"),
    ],
  },
  {
    cohortId: "p31-biosim-itt", nctId: "NCT04957212",
    ageMin: 18, ageMax: 70, ecogMax: 1, cns: "excluded", lvefMin: 55,
    enrolled: {},
    sources: [
      registry("NCT04957212", "inclusion", ["ageMin", "ageMax"], "Female patients aged 18-70 years."),
      registry("NCT04957212", "inclusion", ["ecogMax"], "Performance status ECOG ≤ 1"),
      registry("NCT04957212", "inclusion", ["cns"], "Diagnosed with locally advanced (T2-3, N2-3, M0 or T4a-c, any N, M0), inflammatory (T4d, any N, M0) or operable (T2-3, N0-1, M0), invasive breast cancer."),
      registry("NCT04957212", "inclusion", ["lvefMin"], "Baseline LVEF ≥ 55% measured by echocardiography."),
    ],
  },
  {
    cohortId: "b25-nala", nctId: "NCT01808573",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01808573", "inclusion", ["ageMin"], "Aged ≥18 years at signing of informed consent."),
    ],
  },
  {
    cohortId: "b25-climb", nctId: "NCT05132582",
    ecogMax: 1, cns: "asymptomatic-allowed",
    enrolled: {},
    notes: {
      cns: "Untreated lesions had to be asymptomatic without an immediate need for local therapy.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT05132582", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1"),
      registry("NCT05132582", "inclusion", ["cns"], "Untreated brain metastases which are asymptomatic not needing immediate local treatment and, if identified on prior brain imaging, without evidence of progression since starting first-line induction therapy with trastuzumab, pertuzumab, and taxane"),
      registry("NCT05132582", "inclusion", ["cns"], "Previously treated brain metastases which are asymptomatic"),
      registry("NCT05132582", "inclusion", ["cns"], "Brain metastases previously treated with local therapy must not have progressed since treatment"),
      registry("NCT05132582", "exclusion", ["cns"], "Symptomatic brain metastasis after CNS-directed local therapy"),
      registry("NCT05132582", "exclusion", ["cns"], "Progression of brain metastases since starting first line trastuzumab, pertuzumab, and taxane"),
    ],
  },
  {
    cohortId: "p33-tuxedo-itt", nctId: "NCT04752059",
    ageMin: 18, lvefMin: 50,
    enrolled: {},
    unverified: {
      cns: "The study required newly diagnosed or progressing brain metastases. A general requirement for brain metastases would also admit stable disease.",
      ecogMax: "The strict limit gives no inclusive maximum in digits.",
    },
    sources: [
      registry("NCT04752059", "inclusion", ["ageMin"], "Age ≥18 years"),
      registry("NCT04752059", "inclusion", ["lvefMin"], "Patient must be able to tolerate therapy, and have adequate cardiac function (defined by baseline left ventricular ejection fraction ≥50%) Adequate bone-marrow, liver and kidney function"),
      registry("NCT04752059", "inclusion", ["unverified.cns"], "Newly diagnosed brain metastases or brain metastases progressing after prior local therapy"),
      registry("NCT04752059", "inclusion", ["unverified.ecogMax"], "KPS \\>70%, ECOG \\<2"),
    ],
  },

  // Article cohorts — thoracic cancer
  {
    cohortId: "thoracic-calgb-itt", nctId: "NCT00499330",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00499330", "inclusion", ["ageMin"], "Age ≥ 18 years"),
      registry("NCT00499330", "inclusion", ["ecogMax"], "ECOG performance status of 0-2."),
    ],
  },
  {
    cohortId: "wave9h-cm77t-itt", nctId: "NCT04025879",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT04025879", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status of ≤ 1"),
      registry("NCT04025879", "inclusion", ["cns"], "No brain metastasis"),
    ],
  },
  {
    cohortId: "tracerx-plasma-cohort", nctId: "NCT01888601",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The performance scale is not specified.",
    },
    sources: [
      registry("NCT01888601", "inclusion", ["ageMin", "cns"], "Patients ≥18 years of age, with early stage IIA-IIIB disease (according to TNM 8th edition) who are eligible for primary surgery. Patients with a radiological staging of IB (N0) who could be upstaged to IIA-IIIB following surgery (due to the presence of possible nodal involvement on the pre-operative scan) may also be included, but will be withdrawn if post-surgical staging remains IB."),
      registry("NCT01888601", "inclusion", ["unverified.ecogMax"], "Performance status 0 or 1"),
    ],
  },
  {
    cohortId: "perioperative-durvalumab-cohort", nctId: "NCT05061550",
    ecogMax: 1, cns: "excluded", qtcFMaxMs: { male: 470, female: 470, exclusive: true },
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT05061550", "inclusion", ["ecogMax"], "WHO or Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1."),
      registry("NCT05061550", "inclusion", ["cns"], "Newly diagnosed NSCLC patients with resectable disease (Stage IIA to Stage IIIB)."),
      registry("NCT05061550", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QTcF (QT interval corrected by Fridericia's formula) interval ≥ 470 ms."),
    ],
  },
  {
    cohortId: "p30-tg-kn", nctId: "NCT02220894",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02220894", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1"),
      registry("NCT02220894", "exclusion", ["cns"], "Known central nervous system metastases and/or carcinomatous meningitis"),
    ],
  },
  {
    cohortId: "p30-tg-tr", nctId: "NCT04395677",
    ageMin: 18, ecogMax: 1, cns: "asymptomatic-allowed",
    enrolled: {},
    sources: [
      registry("NCT04395677", "inclusion", ["ageMin"], "≥ 18 years of age"),
      registry("NCT04395677", "inclusion", ["ecogMax"], "ECOG Performance Status: 0 or 1"),
      registry("NCT04395677", "inclusion", ["cns"], "The patient with brain metastases is either asymptomatic, or neurologically stable for at least 2 weeks prior to study entry"),
    ],
  },
  {
    cohortId: "wave9h-poseidon-itt", nctId: "NCT03164616",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The registry requires stability without specifying whether local treatment was mandatory.",
    },
    sources: [
      registry("NCT03164616", "inclusion", ["ageMin"], "Aged at least 18 years."),
      registry("NCT03164616", "inclusion", ["ecogMax"], "World Health Organization (WHO)/Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1."),
      registry("NCT03164616", "exclusion", ["unverified.cns"], "Brain metastases or spinal cord compression unless the patient's condition is stable and off steroids."),
    ],
  },
  {
    cohortId: "ft25-compel-itt", nctId: "NCT04765059",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04765059", "inclusion", ["ecogMax"], "World Health Organization performance status of 0 to 1 at screening with no clinically significant deterioration in the previous 2 weeks."),
    ],
  },
  {
    cohortId: "ft26-mystic-itt", nctId: "NCT02453282",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    sources: [
      registry("NCT02453282", "inclusion", ["ageMin"], "Aged at least 18 years"),
      registry("NCT02453282", "inclusion", ["ecogMax"], "World Health Organization (WHO) Performance Status of 0 or 1"),
      registry("NCT02453282", "exclusion", ["cns"], "Brain metastases or spinal cord compression unless asymptomatic, treated and stable (not requiring steroids)"),
    ],
  },
  {
    cohortId: "ft26-exalt3-itt", nctId: "NCT02767804",
    ecogMax: 2, cns: "asymptomatic-allowed", renalMinCrCl: 50, renalMinCrClExclusive: true,
    qtcFMaxMs: { male: 450, female: 470, exclusive: false },
    renalSerumCreatinineAlternative: "Creatinine below 1.5 times the upper limit of normal.",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
    },
    sources: [
      registry("NCT02767804", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status (PS) score of 0 to 2. (see Appendix A)"),
      registry("NCT02767804", "inclusion", ["cns"], "Brain metastases allowed if asymptomatic at study baseline. Patients with untreated brain metastases must not be on corticosteroids. If patients have neurological symptoms or signs due to CNS metastases, patients need to complete whole brain radiation or focal treatment at least 14 days before start of study treatment and be asymptomatic on stable or decreasing doses of corticosteroids at baseline."),
      registry("NCT02767804", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive", "renalSerumCreatinineAlternative"], "Creatinine \\< 1.5 x ULN. If \\>1.5 x ULN, patient may still be eligible if calculated creatinine clearance \\>50 mL/min (0.83mL/s) as calculated by the Cockcroft-Gault method."),
      registry("NCT02767804", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QTcF interval \\>450 ms for men and \\>470 ms for women, symptomatic bradycardia \\<45 beats per minute or other significant ECG abnormalities in the investigator's opinion."),
      registry("NCT02767804", "inclusion", ["unverified.ageMin"], "Patients must be \\>18 years-of-age."),
    ],
  },
  {
    cohortId: "ft26-exclaim2-itt", nctId: "NCT04129502",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04129502", "inclusion", ["ageMin"], "Male or female adult patients (aged 18 years or older)"),
      registry("NCT04129502", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1"),
    ],
  },
  {
    cohortId: "ftp02-s1400i-itt", nctId: "NCT02785952",
    enrolled: {},
    notes: {
      protocol: "Entry also required the common Lung-MAP screening and registration criteria.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02785952", "inclusion", ["notes.protocol"], "Patients must meet all SCREENING/PRE-SCREENING and SUB-STUDY REGISTRATION COMMON ELIGIBILITY CRITERIA as specified in S1400: Phase II/III Biomarker-Driven Master Protocol for Previously Treated Squamous Cell Lung Cancer (Lung-Map)"),
    ],
  },
  {
    cohortId: "luminosity-high-stop-cohort", nctId: "NCT03539536",
    ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      cns: "Definitive treatment was required. The registry gives no stability interval.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03539536", "inclusion", ["ecogMax"], "Have an Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 to 1."),
      registry("NCT03539536", "inclusion", ["cns"], "Metastases to the central nervous system (CNS) are eligible only after definitive therapy (such as surgery or radiotherapy) is provided within the protocol."),
    ],
  },
  {
    cohortId: "p12-tg-jun-itt", nctId: "NCT02152631",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The registry requires stability without specifying whether local treatment was mandatory.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02152631", "inclusion", ["ecogMax"], "Have a performance status (PS) of 0 to 1 on the Eastern Cooperative Oncology Group (ECOG) scale."),
      registry("NCT02152631", "exclusion", ["unverified.cns"], "Have the presence of unstable central nervous system (CNS) metastasis. History of CNS metastasis or stable CNS metastases is allowed (no longer requiring active therapy such as steroid medications). Participants with a history of CNS metastases must have a brain scan (for example, magnetic resonance imaging \\[MRI\\]) within 28 days of randomization to document stability, even if there have been no changes in symptoms."),
    ],
  },
  {
    cohortId: "p12-tg-s18-eligible", nctId: "NCT03971474",
    ecogMax: 1, renalMinCrCl: 50, cns: "treated-stable-only",
    renalSerumCreatinineAlternative: "Serum creatinine at most the institutional upper limit of normal.",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03971474", "inclusion", ["ecogMax"], "Patients must have Zubrod performance status 0-1 documented within 28 days prior to sub-study randomization"),
      registry("NCT03971474", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine =\\< the IULN OR calculated creatinine clearance \\>= 50 mL/min using the Cockcroft-Gault formula. This specimen must have been drawn and processed within 28 days prior to sub-study randomization"),
      registry("NCT03971474", "inclusion", ["cns"], "Patients must have a CT or MRI scan of the brain to evaluate for central nervous system (CNS) disease within 42 days prior to sub-study randomization. Patient must not have leptomeningeal disease, spinal cord compression or brain metastases unless: (1) metastases have been locally treated and have remained clinically controlled and asymptomatic for at least 14 days following treatment, and prior to sub-study randomization, AND (2) patient has no residual neurological dysfunction and has been off corticosteroids for at least seven days prior to sub-study randomization"),
    ],
  },
  {
    cohortId: "p21-unr-glory-treated", nctId: "NCT04270591",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 50, lvefMin: 50, qtcFMaxMs: { male: 460, female: 460, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04270591", "inclusion", ["ageMin"], "Male and female patients ≥ 18 years of age (or having reached the age of majority according to local laws and regulations, if the age is \\> 18 years)."),
      registry("NCT04270591", "inclusion", ["ecogMax"], "ECOG Performance Status (PS): 0-1."),
      registry("NCT04270591", "inclusion", ["renalMinCrCl"], "Creatinine clearance (calculated\\* or measured value\\*\\*) ≥ 50 mL/min"),
      registry("NCT04270591", "exclusion", ["lvefMin"], "Left ventricular ejection fraction (LVEF) \\< 50%;"),
      registry("NCT04270591", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Fridericia's corrected QT interval (QTcF) \\> 460 ms on ECG conducted during screening;"),
    ],
  },
  {
    cohortId: "blood-tmb-pfs-cohort", nctId: "NCT03178552",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03178552", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status 0-2"),
      registry("NCT03178552", "exclusion", ["unverified.cns"], "Symptomatic, untreated CNS metastases"),
    ],
  },
  {
    cohortId: "tepotinib-pooled-orr-cohort", nctId: "NCT02864992",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT02864992", "inclusion", ["ageMin"], "Male or female, greater than or equal to (\\>=) 18 years of age (or have reached the age of majority according to local laws and regulations)"),
      registry("NCT02864992", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group Performance Status (ECOG PS) of 0 or 1"),
      registry("NCT02864992", "exclusion", ["unverified.cns"], "Participants with symptomatic brain metastases who are neurologically unstable"),
      registry("NCT02864992", "exclusion", ["unverified.cns"], "Participants who have brain metastasis as the only measurable lesion"),
    ],
  },
  {
    cohortId: "cevumeran-lung-orr-cohort", nctId: "NCT03289962",
    ecogMax: 1, renalMinCrCl: 50,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03289962", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT03289962", "inclusion", ["renalMinCrCl"], "Measured or calculated creatinine clearance \\>=50 milliliters per minute (mL/min) on the basis of the Cockcroft-Gault glomerular filtration rate estimation"),
      registry("NCT03289962", "exclusion", ["unverified.cns"], "Primary central nervous system (CNS) malignancy, untreated CNS metastases, or active CNS metastases (progressing or requiring corticosteroids for symptomatic control)"),
    ],
  },
  {
    cohortId: "p16-tg-aen", nctId: "NCT03849768",
    ageMin: 18, ecogMax: 1, qtcFMaxMs: { male: 470, female: 470, exclusive: false }, lvefMin: 40,
    lvefMinExclusive: true, renalMinCrCl: 50,
    renalSerumCreatinineAlternative: "Serum creatinine at most 1.5 times the upper limit of normal.",
    enrolled: {},
    unverified: {
      cns: "The registry requires stability without specifying whether local treatment was mandatory.",
    },
    sources: [
      registry("NCT03849768", "inclusion", ["ageMin"], "Male or female, age at least 18 years."),
      registry("NCT03849768", "inclusion", ["ecogMax"], "A WHO performance status equal to 0-1 with no deterioration over the previous 2 weeks and a minimum life expectancy of 12 weeks."),
      registry("NCT03849768", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Mean resting corrected QT interval (QTc) \\> 470 ms obtained from 3 electrocardiograms (ECGs), using the screening clinic's ECG machine and Fridericia's formula for QT interval correction (QTcF)."),
      registry("NCT03849768", "exclusion", ["lvefMin", "lvefMinExclusive"], "Left ventricular ejection fraction (LVEF) ≤ 40%."),
      registry("NCT03849768", "exclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Creatinine \\> 1.5 × ULN concurrent with creatinine clearance \\< 50 mL/min (measured or calculated by the Cockcroft-Gault equation); confirmation of creatinine clearance is only required when creatinine is \\> 1.5 × ULN."),
      registry("NCT03849768", "exclusion", ["unverified.cns"], "Spinal cord compression or brain metastases unless asymptomatic, stable, and not requiring steroids for at least 2 weeks prior to start of study treatment."),
    ],
  },
  {
    cohortId: "p16-tg-pres", nctId: "NCT05671510",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT05671510", "inclusion", ["ageMin"], "Adult (≥ 18 years), all genders, capable of signing informed consent."),
      registry("NCT05671510", "inclusion", ["ecogMax"], "ECOG score of 0 or 1."),
      registry("NCT05671510", "exclusion", ["unverified.cns"], "Patients who have symptomatic brain metastasis. Palliative radiotherapy or radiosurgery to brain metastasis within 14 days of the first dose of study drug."),
    ],
  },
  {
    cohortId: "p23-tg-ch-all", nctId: "NCT02609776",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "Eligibility for small untreated lesions depended on the combination cohort.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02609776", "inclusion", ["ecogMax"], "Participant must have Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1"),
      registry("NCT02609776", "exclusion", ["unverified.cns"], "Participants with untreated brain metastases. Participants with definitively, locally-treated metastases that are clinically stable and asymptomatic for at least 2 weeks and who are off or receiving low-dose corticosteroid treatment (\\<=10 mg prednisone or equivalent) for at least 2 weeks prior to study treatment are eligible. Exception: participants with asymptomatic, untreated brain metastases, each less than 1 cm in diameter, may be eligible for Amivantamab and lazertinib combination therapy in the Part 1 Combination Dose Escalation or Part 2 Combination Expansion Cohort E"),
    ],
  },
  {
    cohortId: "p23-tg-tr", nctId: "NCT04484142",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT04484142", "inclusion", ["ageMin"], "Adults ≥18 years (if the legal age of consent is \\>18 years old, then follow local regulatory requirements)"),
      registry("NCT04484142", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance status (ECOG PS) of 0 - 1 at screening."),
      registry("NCT04484142", "exclusion", ["unverified.cns"], "Has spinal cord compression or clinically active central nervous system metastases, defined as untreated and symptomatic, or requiring therapy with corticosteroids or anticonvulsants to control associated symptoms. Participants with clinically inactive brain metastases may be included in the study."),
    ],
  },
  {
    cohortId: "p37-lung-itt", nctId: "NCT04644237",
    ageMin: 18, ecogMax: 1, lvefMin: 50, qtcFMaxMs: { male: 450, female: 470, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT04644237", "inclusion", ["ageMin"], "Men or women ≥18 years, follow local regulatory requirements if the legal age of the consent for study participation is \\>18 years"),
      registry("NCT04644237", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance status 0 to 1"),
      registry("NCT04644237", "inclusion", ["lvefMin"], "Left ventricular ejection fraction ≥ 50% within 28 days before randomization Resection and core needle biopsy are acceptable - Adequate organ function as specified in protocol within 14 days before randomization"),
      registry("NCT04644237", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Corrected QT interval (QTcF) prolongation \\> 470 msec (females) or \\>450 msec (males) based on average of the triplicate12-lead electrocardiogram at screening"),
      registry("NCT04644237", "exclusion", ["unverified.cns"], "Spinal cord compression or clinically active central nervous system metastases, defined as untreated and symptomatic, or requiring therapy with corticosteroids or anticonvulsants to control associated symptoms"),
    ],
  },
  {
    cohortId: "p44-m-p", nctId: "NCT02716116",
    ageMin: 18, ecogMax: 1, qtcFMaxMs: { male: 450, female: 470, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "Some cohorts required active CNS disease and others excluded it.",
    },
    sources: [
      registry("NCT02716116", "inclusion", ["ageMin"], "Male or female adult participants (aged 18 years or older, or as defined per local regulations)."),
      registry("NCT02716116", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 to 1."),
      registry("NCT02716116", "inclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Normal QT interval on screening electrocardiogram (ECG), defined as QT interval corrected (Fridericia) (QTcF) of less than or equal to (≤ ) 450 millisecond (ms) in males or ≤ 470 ms in females."),
      registry("NCT02716116", "inclusion", ["unverified.cns"], "Have either previously untreated intracranial CNS metastases or previously treated intracranial CNS metastases with radiologically documented new or progressing CNS lesions."),
      registry("NCT02716116", "exclusion", ["unverified.cns"], "Have known active brain metastases (have either previously untreated intracranial CNS metastases or previously treated intracranial CNS metastases with radiologically documented new or progressing CNS lesions). Brain metastases are allowed if they have been treated with surgery and/or radiation and have been stable without requiring corticosteroids to control symptoms within 7 days before the first dose of TAK-788, and have no evidence of new or enlarging brain metastases."),
    ],
  },
  {
    cohortId: "p44-h-enrolled", nctId: "NCT04619004",
    ageMin: 18, renalMinCrCl: 30,
    renalSerumCreatinineAlternative: "Serum creatinine at most 1.5 times the upper limit of normal.",
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT04619004", "inclusion", ["ageMin"], "Male or female participants aged ≥18 years (follow local regulatory requirements if the legal age of consent for study participation is \\>18 years old)."),
      registry("NCT04619004", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine (SCr) or creatinine clearance (CrCl): SCr ≤1.5 × upper limit of normal (ULN), OR CrCl ≥30 mL/min as calculated using the Cockcroft-Gault equation or measured CrCl"),
      registry("NCT04619004", "exclusion", ["unverified.cns"], "Evidence of clinically active spinal cord compression or brain metastases."),
    ],
  },
  {
    cohortId: "p53-h-treated", nctId: "NCT03334617",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT03334617", "inclusion", ["ageMin"], "At least 18 years of age at the time of signing the informed consent form."),
      registry("NCT03334617", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group/World Health Organization (ECOG/WHO) performance status of 0 to 1, and a minimum life expectancy of 12 weeks."),
      registry("NCT03334617", "exclusion", ["unverified.cns"], "Participant has spinal cord compression or symptomatic brain metastases."),
    ],
  },
  {
    cohortId: "p21-unr-kn-eff", nctId: "NCT03725059",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03725059", "inclusion", ["ecogMax"], "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1, as assessed within 10 days prior to initiation of study treatment."),
    ],
  },

  // Article cohorts — breast, colorectal and genitourinary studies
  {
    cohortId: "b26-monarch2", nctId: "NCT02107703",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02107703", "inclusion", ["ecogMax"], "Have a performance status ≤1 on the Eastern Cooperative Oncology Group (ECOG) scale"),
      registry("NCT02107703", "exclusion", ["cns"], "Have clinical evidence or history of central nervous system metastasis"),
    ],
  },
  {
    cohortId: "p01-tb01-itt", nctId: "NCT05104866",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 30, lvefMin: 50, qtcFMaxMs: { male: 470, female: 470, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The registry requires stability without specifying whether local treatment was mandatory.",
    },
    sources: [
      registry("NCT05104866", "inclusion", ["ageMin"], "Age • Participant must be ≥ 18 years at the time of screening."),
      registry("NCT05104866", "inclusion", ["ecogMax"], "ECOG PS of 0 or 1, with no deterioration over the previous 2 weeks prior to day of first dosing."),
      registry("NCT05104866", "inclusion", ["renalMinCrCl"], "Calculated creatinine clearance: ≥ 30 mL/min as calculated using the Cockcroft-Gault equation (using actual body weight)."),
      registry("NCT05104866", "inclusion", ["lvefMin"], "LVEF ≥ 50% by either an echocardiogram or MUGA within 28 days of first dosing."),
      registry("NCT05104866", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Mean resting corrected QTcF interval \\> 470 ms , obtained from triplicate ECGs performed at screening."),
      registry("NCT05104866", "inclusion", ["unverified.cns"], "Participants with a history of previously treated neoplastic spinal cord compression, or clinically inactive brain metastases, who require no treatment with corticosteroids or anticonvulsants, may be included in the study, if they have recovered from the acute toxic effect of radiotherapy. A minimum of 2 weeks must have elapsed between the end of radiotherapy and study enrolment."),
    ],
  },
  {
    cohortId: "p17-br-acelera-itt", nctId: "NCT04576455",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT04576455", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status 0-1"),
      registry("NCT04576455", "exclusion", ["unverified.cns"], "Known active uncontrolled or symptomatic CNS metastases, carcinomatous meningitis, or leptomeningeal disease"),
    ],
  },
  {
    cohortId: "p17-br-bright-itt", nctId: "NCT05077449",
    ageMin: 18, ageMax: 75, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The registry requires stability without specifying whether local treatment was mandatory.",
    },
    sources: [
      registry("NCT05077449", "inclusion", ["ageMin", "ageMax"], "Female patients aged ≥18 years and ≤75 years old;"),
      registry("NCT05077449", "inclusion", ["ecogMax"], "Patient has an Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1;"),
      registry("NCT05077449", "exclusion", ["unverified.cns"], "Patient with visceral crisis, inflammatory breast cancer, or brain metastases, except for patient with stable brain metastases;"),
    ],
  },
  {
    cohortId: "p38-kat-mono", nctId: "NCT04606446",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    notes: {
      ageMin: "Japan and South Korea had higher minimum ages.",
    },
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04606446", "inclusion", ["ageMin"], "Female or male patients aged ≥ 18 years (Japan ≥ 20 years) (South Korea ≥ 19 years)."),
      registry("NCT04606446", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status PS 0 or 1"),
    ],
  },
  {
    cohortId: "colofol-frequency-os-cohort", nctId: "NCT00225641",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMax: "The upper age limit is strict.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT00225641", "inclusion", ["cns"], "Tumour stage: II-III (Tany N1-2 M0, T3-4NanyM0, Dukes´ B - C)"),
      registry("NCT00225641", "inclusion", ["unverified.ageMax"], "Age \\< 75 years"),
    ],
  },
  {
    cohortId: "p49-asp", nctId: "NCT01038583",
    enrolled: {},
    unverified: {
      ageMin: "The minimum age depended on the population group.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01038583", "inclusion", ["unverified.ageMin"], "African American and Hispanic persons age 65 or older"),
      registry("NCT01038583", "inclusion", ["unverified.ageMin"], "Any person from another ethnic minority group and Caucasian persons age 70 or older"),
    ],
  },
  {
    cohortId: "wave9h-stellar-itt", nctId: "NCT02533271",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02533271", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group(ECOG) performance score ≤ 1;"),
      registry("NCT02533271", "exclusion", ["cns"], "Distant metastases;"),
    ],
  },
  {
    cohortId: "rectal-sequencing-cohort", nctId: "NCT02363374",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT02363374", "inclusion", ["ageMin"], "Aged at least 18 years. No upper age limit."),
      registry("NCT02363374", "inclusion", ["ecogMax"], "WHO/ECOG (World Health Organisation/Eastern Cooperative Oncology Group) Performance Status ≤ 1"),
      registry("NCT02363374", "exclusion", ["cns"], "Distant metastases (to be excluded by CT scan of the thorax and abdomen)"),
    ],
  },
  {
    cohortId: "biopsy-omission-ibtr-cohort", nctId: "NCT02945579",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "Minimum ages vary by cohort or site.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT02945579", "exclusion", ["cns"], "Clinical or pathologic evidence for distant metastases."),
      registry("NCT02945579", "inclusion", ["unverified.ageMin"], "Age 40 years or older. This age cutoff is justified because breast cancers in women under the age of 40 are known to have a significantly higher risk of IBTR presumably due to underlying biologic differences \\[124, 125\\]."),
      registry("NCT02945579", "inclusion", ["unverified.ageMin"], "Age 30 years or older if HER2 positive. Age 50 or older if HER2 negative (triple negative)."),
    ],
  },
  {
    cohortId: "bcc-bolt-all", nctId: "NCT01327053",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The registry gives no numerical creatinine clearance floor.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01327053", "inclusion", ["unverified.renalMinCrCl"], "Patients with adequate bone marrow, liver, and renal function"),
    ],
  },
  {
    cohortId: "p11-rare-eri", nctId: "NCT00833417",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00833417", "inclusion", ["ageMin"], "Men and women ≥ 18 years of age."),
    ],
  },
  {
    cohortId: "pace-b-itt", nctId: "NCT01584258",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01584258", "inclusion", ["ageMin"], "Men aged ≥18 years at randomisation"),
      registry("NCT01584258", "inclusion", ["ecogMax"], "WHO performance status 0 - 2"),
    ],
  },
  {
    cohortId: "prostate-mri-guidance-qol-cohort", nctId: "NCT04384770",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT04384770", "exclusion", ["cns"], "Patients with any evidence of distant metastases. Note, evidence of lymphadenopathy below the level of the renal arteries can be deemed loco regional per the discretion of the investigator"),
    ],
  },
  {
    cohortId: "aglatimagene-rt-dfs-cohort", nctId: "NCT01436968",
    ecogMax: 2, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT01436968", "inclusion", ["ecogMax"], "ECOG Performance Status 0-2"),
      registry("NCT01436968", "exclusion", ["cns"], "Regional lymph node involvement or distant metastases"),
    ],
  },
  {
    cohortId: "embark-monotherapy-os-cohort", nctId: "NCT02319837",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT02319837", "exclusion", ["cns"], "Prior or present evidence of distant metastatic disease as assessed by radiographic imaging;"),
      registry("NCT02319837", "exclusion", ["cns"], "Known or suspected brain metastasis or active leptomeningeal disease;"),
    ],
  },
  {
    cohortId: "biopsy-strategy-ae-cohort", nctId: "NCT02936258",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02936258", "inclusion", ["ageMin"], "Men at least 18 years of age referred with clinical suspicion of prostate cancer who have been advised to have a prostate biopsy;"),
    ],
  },
  {
    cohortId: "dktk-imaging-ae-cohort", nctId: "NCT03362359",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03362359", "inclusion", ["ageMin"], "Male ≥ 18 years of age."),
    ],
  },
  {
    cohortId: "staging-before-rt-pfs-cohort", nctId: "NCT04457245",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT04457245", "inclusion", ["ageMin"], "Adult male 18 years or older"),
      registry("NCT04457245", "exclusion", ["cns"], "Extra-pelvic metastasis (M1 disease) on any imaging or biopsy done before randomization"),
    ],
  },
  {
    cohortId: "wave9h-splash-lead-in", nctId: "NCT04647526",
    ageMin: 18, ecogMax: 1, cns: "excluded", lvefMin: 50,
    enrolled: {},
    unverified: {
      renalMinCrCl: "The renal criteria do not give a single clearance floor.",
    },
    sources: [
      registry("NCT04647526", "inclusion", ["ageMin"], "Male aged 18 years or older."),
      registry("NCT04647526", "inclusion", ["ecogMax"], "ECOG performance status 0 to 1."),
      registry("NCT04647526", "exclusion", ["cns"], "Known presence of central nervous system metastases."),
      registry("NCT04647526", "exclusion", ["lvefMin"], "Recent myocardial infarction or arterial thrombotic events (in the past 6 months) or unstable angina (in the past 3 months), bradycardia or left ventricular ejection fraction measurement of \\< 50%."),
      registry("NCT04647526", "inclusion", ["unverified.renalMinCrCl"], "i. Serum/plasma creatinine ≤1.5 × ULN or creatinine clearance ≥50 mL/min based on Cockcroft-Gault formula (for patients in France, serum/plasma creatinine ≤1.5 × ULN or CrCl ≥60 mL/min based on Cockcroft-Gault formula)."),
    ],
  },
  {
    cohortId: "magnitude-hrr-positive", nctId: "NCT03748641",
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT03748641", "exclusion", ["unverified.cns"], "Symptomatic brain metastases"),
    ],
  },
  {
    cohortId: "p22-gu-prevail-itt", nctId: "NCT01212991",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT01212991", "exclusion", ["cns"], "Known or suspected brain metastasis or active leptomeningeal disease"),
    ],
  },
  {
    cohortId: "p22-gu-triton-itt", nctId: "NCT02975934",
    ageMin: 18,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT02975934", "inclusion", ["ageMin"], "Be 18 years old at the time the informed consent is signed"),
      registry("NCT02975934", "exclusion", ["unverified.cns"], "Symptomatic and/or untreated central nervous system metastases"),
    ],
  },
  {
    cohortId: "amplitude-repair-rpfs-cohort", nctId: "NCT04497844",
    enrolled: {},
    notes: {
      disease: "Entry depended on the disease criteria quoted here.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04497844", "inclusion", ["notes.disease"], "Must have appropriate deleterious homologous recombination repair (HRR) gene alteration"),
      registry("NCT04497844", "inclusion", ["notes.disease"], "Metastatic disease as documented by conventional imaging with computed tomography (CT) or magnetic resonance imaging (MRI) (for soft tissue lesions) or 99mTc bone scan (for bone lesions). Participants with a single bone lesion on Technetium-99m (99mTc) bone scan with no other non-nodal metastatic disease must have confirmation of bone metastasis by CT or MRI. Participants with lymph node-only disease are not eligible"),
    ],
  },
  {
    cohortId: "aranote-primary-rpfs-cohort", nctId: "NCT04736199",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04736199", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status (PS) of 0, 1 or 2"),
    ],
  },
  {
    cohortId: "deutenzalutamide-trial-rpfs-cohort", nctId: "NCT03851640",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT03851640", "inclusion", ["ageMin"], "Males aged ≥18 years at screening and voluntary to participate in the study and sign the informed consent form."),
      registry("NCT03851640", "inclusion", ["ecogMax"], "ECOG performance status score of 0-2."),
      registry("NCT03851640", "exclusion", ["cns"], "Patients with brain or central nervous system metastases are known (if a brain or central nervous system metastasis is suspected, a CT/MRI scan of the head is required)"),
    ],
  },
  {
    cohortId: "psma-occult-dm-cohort", nctId: "NCT02981368",
    enrolled: {},
    notes: {
      disease: "Entry depended on the disease criteria quoted here.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02981368", "inclusion", ["notes.disease"], "Histologically confirmed adenocarcinoma of the prostate."),
    ],
  },
  {
    cohortId: "oriole-composite-prog-cohort", nctId: "NCT02680587",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02680587", "inclusion", ["ecogMax"], "Patient must have an Eastern Cooperative Oncology Group (ECOG) performance status ≤ 2."),
    ],
  },

  // Article cohorts — pancreatic, ovarian and CNS studies
  {
    cohortId: "halo301-itt", nctId: "NCT02715804",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 40, cns: "excluded",
    renalSerumCreatinineAlternative: "Serum creatinine at most 2 mg/dL.",
    enrolled: {},
    sources: [
      registry("NCT02715804", "inclusion", ["ageMin"], "Age ≥18 years."),
      registry("NCT02715804", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1."),
      registry("NCT02715804", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine ≤2.0 milligrams/deciliter (mg/dL) or calculated creatinine clearance ≥40 milliliters/minute (mL/min)."),
      registry("NCT02715804", "exclusion", ["cns"], "Known central nervous system involvement or brain metastases."),
    ],
  },
  {
    cohortId: "p10-gi-act-itt", nctId: "NCT03678883",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 30,
    enrolled: {},
    notes: {
      phase: "These are the pancreatic cancer criteria for Part 3, arm B.",
    },
    unverified: {
      cns: "The trial allowed some slowly progressing disease under treatment and medication restrictions.",
    },
    sources: [
      registry("NCT03678883", "inclusion", ["ageMin"], "Is aged ≥ 18 years"),
      registry("NCT03678883", "inclusion", ["ecogMax"], "Has Eastern Co-operative Oncology Group (ECOG) PS 0 or 1"),
      registry("NCT03678883", "inclusion", ["renalMinCrCl"], "e. Adequate bone marrow function: absolute neutrophil count (ANC) ≥ 500/mL; hemoglobin ≥ 8.5 g/dL, platelets ≥ 75,000/mL f. Adequate liver function: transaminases (aspartate aminotransferase/ alanine aminotransferase, AST/ALT) and alkaline phosphatase ≤ 3 (≤ 10 X the upper limit of normal (ULN) in the setting of liver metastasis or infiltration with malignant cells) x ULN; bilirubin ≤ 1.5 x ULN Adequate renal function: creatinine clearance ≥ 30 mL/min (Cockcroft and Gault)"),
      registry("NCT03678883", "exclusion", ["unverified.cns"], "Has symptomatic rapidly progressive brain metastases or leptomeningeal involvement as assessed by CT scan or MRI. Patients with stable brain metastases or leptomeningeal disease or slowly progressive disease are eligible provided that they have not required new treatments for this disease in a 28-day period before the first dose of study drug, and anticonvulsants and steroids are at a stable dose for a period of 14 days prior to the first dose of study drug"),
      registry("NCT03678883", "inclusion", ["notes.phase"], "Part 3 ARMB Inclusion Criteria: Patient -"),
      registry("NCT03678883", "inclusion", ["notes.phase"], "Has pathologically confirmed metastatic pancreatic cancer AND is previously untreated with systemic agents in the recurrence/metastatic setting."),
    ],
  },
  {
    cohortId: "p18-gi-not-safety", nctId: "NCT02395016",
    ageMin: 18, ageMax: 75, kpsMin: 60, renalMinCrCl: 60, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The protocol uses Karnofsky performance status.",
    },
    sources: [
      registry("NCT02395016", "inclusion", ["ageMin", "ageMax"], "Age:18-75 years old"),
      registry("NCT02395016", "inclusion", ["kpsMin", "unverified.ecogMax"], "KPS≥60"),
      registry("NCT02395016", "inclusion", ["renalMinCrCl"], "Aspartate transaminase（AST）/aminotransferase（ALT）≤2.5×ULN，AST /ALT≤5×ULN（if liver metastases）；Total bilirubin≤2×ULN，Total bilirubin≤3×ULN（if liver metastases）；Absolute neutrophil count≥1.5×109/L；Blood platelet≥100×109/L；Hemoglobin≥90 g/L；Creatinine clearance≥60ml/min"),
      registry("NCT02395016", "exclusion", ["cns"], "The brain metastasis or leptomeningeal metastasis."),
    ],
  },
  {
    cohortId: "duo-o-itt", nctId: "NCT03737643",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    notes: {
      ageMin: "The registry text breaks off while describing a country-specific condition for Japan.",
    },
    sources: [
      registry("NCT03737643", "inclusion", ["ageMin"], "Patients must be aged ≥18 years of age. For patients enrolled in Japan that are aged \\<20 year"),
      registry("NCT03737643", "inclusion", ["ecogMax"], "ECOG performance status 0-1"),
      registry("NCT03737643", "exclusion", ["cns"], "Patients with known brain metastases"),
    ],
  },
  {
    cohortId: "weekly-paclitaxel-cohort", nctId: "NCT01167712",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The trial used the GOG scale.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT01167712", "exclusion", ["cns"], "Patients with history or evidence upon physical examination of central nervous system (CNS) disease, including primary brain tumor, seizures not controlled with standard medical therapy, any brain metastases, or history of cerebrovascular accident (CVA, stroke), transient ischemic attack (TIA) or subarachnoid hemorrhage within six months of the first date of treatment on this study"),
      registry("NCT01167712", "inclusion", ["unverified.ecogMax"], "Patients must have a GOG performance status of 0, 1, or 2"),
    ],
  },
  {
    cohortId: "p49-uk", nctId: "NCT00058032",
    ageMin: 50, ageMax: 74,
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00058032", "inclusion", ["ageMin", "ageMax"], "Age\n\n* 50 to 74"),
    ],
  },
  {
    cohortId: "gbm-cm143-itt", nctId: "NCT02017717",
    kpsMin: 70,
    enrolled: {},
    unverified: {
      ecogMax: "The protocol uses Karnofsky performance status.",
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02017717", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky performance score of 70 or higher"),
    ],
  },
  {
    cohortId: "p28-hgg", nctId: "NCT02684058",
    enrolled: {},
    notes: {
      disease: "Entry depended on the disease criteria quoted here.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02684058", "inclusion", ["notes.disease"], "Diagnosis of BRAF V600 mutant High Grade glioma that had relapsed, progressed or failed to respond to frontline therapy"),
    ],
  },
  {
    cohortId: "p28-firefly", nctId: "NCT04775485",
    enrolled: {},
    notes: {
      disease: "Entry depended on the disease criteria quoted here.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04775485", "inclusion", ["notes.disease"], "Low Grade Glioma \\& Low-Grade Glioma Extension: a relapsed or progressive LGG with documented known activating BRAF alteration."),
    ],
  },
  {
    cohortId: "p48-bio", nctId: "NCT02233049",
    enrolled: {},
    unverified: {
      ageMin: "The age floor is in months.",
      ageMax: "The upper age limit is strict.",
      kpsMin: "The Karnofsky or Lansky limit is strict.",
      renalMinCrCl: "The clearance is indexed to body surface area.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02233049", "inclusion", ["unverified.ageMin", "unverified.ageMax"], "Age \\> 6 months and \\< 25 years. For children below the age of 3 years, inclusion in the study and medical decisions should be discussed with the coordinating investigator."),
      registry("NCT02233049", "inclusion", ["unverified.kpsMin"], "Karnofsky performance status scale or Lansky Play Scale \\> 50%. The PS should not take the neurologic deficit per se into account. NB: Children and young adults with a worse performance status due to glioma-related motor paresis can be included."),
      registry("NCT02233049", "inclusion", ["unverified.renalMinCrCl"], "Serum creatinine \\< 1,5 X ULN for age. If serum creatinine \\> 1,5 ULN, creatinine clearance must be \\> 70 ml/min/1,73 m² (EDTA radioisotope GFR or 24 hours urines collection)"),
    ],
  },
  {
    cohortId: "p48-bc", nctId: "NCT04185038",
    ageMin: 1, ageMax: 26, kpsMin: 60,
    enrolled: {},
    unverified: {
      ecogMax: "The registry uses Lansky or Karnofsky scores.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04185038", "inclusion", ["ageMin", "ageMax"], "Age ≥ 1 and ≤ 26 years"),
      registry("NCT04185038", "inclusion", ["kpsMin", "unverified.ecogMax"], "Lansky or Karnofsky score ≥ 60"),
    ],
  },
  {
    cohortId: "p48-gd", nctId: "NCT04196413",
    ageMin: 2, ageMax: 60, kpsMin: 60, lvefMin: 45, renalMinCrCl: 60,
    renalSerumCreatinineAlternative: "Creatinine within institutional age norms.",
    enrolled: {},
    notes: {
      kpsMin: "Younger participants used Lansky scores.",
    },
    unverified: {
      ecogMax: "ECOG was an alternative only above age 16.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04196413", "inclusion", ["ageMin", "ageMax"], "Age: Greater than or equal to 2 year of age and less than or equal to 60 years of age."),
      registry("NCT04196413", "inclusion", ["kpsMin", "unverified.ecogMax"], "Subjects \\> 16 years of age: Karnofsky ≥ 60% OR Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1; Subjects ≤ 16 years of age: Lansky scale ≥ 60%."),
      registry("NCT04196413", "inclusion", ["lvefMin"], "Cardiac ejection fraction ≥ 45%, no evidence of physiologically significant pericardial effusion as determined by an ECHO, and no clinically significant ECG findings"),
      registry("NCT04196413", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "\\- Creatinine within institutional norms for age (i.e.\n\n   ≤ 2 mg/dL in adults or according to table below in children \\<18 years) OR creatinine clearance (as estimated by Cockcroft Gault Equation) ≥ 60 mL/min"),
    ],
  },
  {
    cohortId: "p57-onc-all", nctId: "NCT03416530",
    ageMin: 2, kpsMin: 50,
    enrolled: {},
    notes: {
      kpsMin: "The protocol switches between Lansky and Karnofsky by age.",
    },
    unverified: {
      ecogMax: "The protocol uses Karnofsky performance status.",
      renalMinCrCl: "The clearance is indexed to body surface area.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03416530", "inclusion", ["ageMin"], "2 to less than 19 years of age."),
      registry("NCT03416530", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky ≥ 50 for patients ≥ 16 years of age, and Lansky ≥ 50 for patients \\< 16 years of age. For Arm F, Karnofsky ≥ 60 for patients ≥ 16 years of age, and Lansky ≥ 60 for patients \\< 16 years of age"),
      registry("NCT03416530", "inclusion", ["unverified.renalMinCrCl"], "Creatinine clearance or radioisotope glomerular filtration rate (GFR) ≥ 70mL/min/1.73 m2 or normal serum creatinine based on age as shown below or GFR \\> 70ml/min/1.73m\\^2: Age \\< 5 years: 0.8 mg/dL maximum Age 5 to \\< 10 years: 1.0 mg/dL maximum Age 10 to \\< 15 years: 1.2 mg/dL maximum Age \\> 15 years: 1.5 mg/dL maximum"),
    ],
  },
  {
    cohortId: "p57-advl-all", nctId: "NCT01922076",
    kpsMin: 50,
    enrolled: {},
    notes: {
      kpsMin: "The protocol switches between Lansky and Karnofsky by age.",
    },
    unverified: {
      ecogMax: "The protocol uses Karnofsky performance status.",
      renalMinCrCl: "The clearance is indexed to body surface area.",
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01922076", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky \\>= 50% for patients \\> 16 years of age and Lansky \\>= 50 for patients =\\< 16 years of age; patients who are unable to walk because of paralysis, but who are up in a wheelchair, will be considered ambulatory for the purpose of assessing the performance score"),
      registry("NCT01922076", "inclusion", ["unverified.renalMinCrCl"], "Creatinine clearance or radioisotope glomerular filtration rate (GFR) \\>= 70 mL/min/1.73 m\\^2 or"),
    ],
  },

  // Article cohorts — melanoma, renal and blood cancers
  {
    cohortId: "p29-til", nctId: "NCT02360579",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 40, cns: "treated-stable-only", lvefMin: 45,
    enrolled: {},
    notes: {
      ageMin: "Enrolment over age 70 required medical monitor consultation.",
    },
    sources: [
      registry("NCT02360579", "inclusion", ["ageMin"], "Patients must be ≥ 18 years of age at the time of consent. Enrollment of patients \\> 70 years of age may be allowed after consultation with the Medical Monitor"),
      registry("NCT02360579", "inclusion", ["ecogMax"], "Patients must have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 and an estimated life expectancy of ≥ 3 months"),
      registry("NCT02360579", "inclusion", ["renalMinCrCl"], "Estimated creatinine clearance (eCrCl) ≥ 40 mL/min using the Cockcroft-Gault formula"),
      registry("NCT02360579", "exclusion", ["cns"], "Patients with symptomatic and/or untreated brain metastases (of any size and any number)"),
      registry("NCT02360579", "exclusion", ["cns"], "Patients with definitively treated brain metastases may be considered for Enrollment, and must be stable for ≥ 14 days prior to beginning the NMA LD preconditioning regimen"),
      registry("NCT02360579", "exclusion", ["lvefMin"], "Patients who have a left ventricular ejection fraction (LVEF) \\< 45% or New York Heart Association (NYHA) functional classification \\> Class 1"),
    ],
  },
  {
    cohortId: "cm76k-itt", nctId: "NCT04099251",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04099251", "inclusion", ["ecogMax"], "ECOG 0 or 1."),
    ],
  },
  {
    cohortId: "rel098-itt", nctId: "NCT05002569",
    ageMin: 12,
    enrolled: {},
    unverified: {
      ecogMax: "Performance limits depend on cohort or age.",
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT05002569", "inclusion", ["ageMin", "unverified.ecogMax"], "Participants ≥ 18 years of age must have an Eastern Cooperative Oncology Group (ECOG) performance status of ≤ 1. Adolescent participants between 12 and \\< 18 years of age must have a Lansky/Karnofsky performance score ≥ 80%"),
      registry("NCT05002569", "exclusion", ["unverified.cns"], "Untreated/unresected CNS metastases or leptomeningeal metastases"),
    ],
  },
  {
    cohortId: "masterkey265-itt", nctId: "NCT02263508",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT02263508", "inclusion", ["ageMin"], "Age ≥ 18 years with histologically confirmed diagnosis of melanoma and stage IIIB to IVM1c for whom surgery is not recommended."),
      registry("NCT02263508", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1."),
      registry("NCT02263508", "exclusion", ["unverified.cns"], "Subjects must not have clinically active cerebral metastases."),
    ],
  },
  {
    cohortId: "p04-gu-pivotal-itt", nctId: "NCT02938299",
    ageMin: 18, ecogMax: 1, cns: "excluded", lvefMin: 50, lvefMinExclusive: true,
    enrolled: {},
    sources: [
      registry("NCT02938299", "inclusion", ["ageMin"], "Males or females, age ≥ 18 years."),
      registry("NCT02938299", "inclusion", ["ecogMax"], "ECOG Performance Status/WHO Performance Status ≤ 1."),
      registry("NCT02938299", "exclusion", ["cns"], "Evidence of distant metastases at screening."),
      registry("NCT02938299", "exclusion", ["lvefMin", "lvefMinExclusive"], "LVEF ≤ 50% and/or abnormalities observed during baseline ECG and Echocardiogram investigations that are considered as clinically significant by the investigator."),
    ],
  },
  {
    cohortId: "p04-gu-ignyte", nctId: "NCT03767348",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03767348", "inclusion", ["ecogMax"], "Have an Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0-1."),
      registry("NCT03767348", "exclusion", ["unverified.cns"], "Uncontrolled/untreated brain metastasis"),
    ],
  },
  {
    cohortId: "p07-gu-cm915-itt", nctId: "NCT03068455",
    enrolled: {},
    unverified: {
      ecogMax: "The registry describes activity without quoting a numerical score.",
      cns: "The trial allowed some prior CNS surgery without specifying a general policy for brain metastases.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03068455", "inclusion", ["unverified.ecogMax"], "Must have full activity or, if limited, must be able to walk and carry out activities such as light house work or office work"),
      registry("NCT03068455", "inclusion", ["unverified.cns"], "Completely surgically resected stage IIIb/c/d or stage IV melanoma within 12 weeks of participation in study."),
      registry("NCT03068455", "inclusion", ["unverified.cns"], "No prior anti-cancer treatment for melanoma (except surgery for the melanoma lesion(s) and/or except for adjuvant radiation therapy (RT) after neurosurgical resection for central nervous system (CNS) lesions)"),
    ],
  },
  {
    cohortId: "melanoma-personalised-rfs-cohort", nctId: "NCT03897881",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03897881", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status 0 or 1"),
      registry("NCT03897881", "inclusion", ["cns"], "Disease free at study entry (after surgery) with no loco-regional relapse or distant metastasis and no clinical evidence of brain metastases"),
    ],
  },
  {
    cohortId: "p41-mel", nctId: "NCT02320058",
    cns: "required",
    enrolled: {},
    notes: {
      cns: "Both cohorts required measurable brain metastases without prior irradiation of the qualifying lesion.",
    },
    unverified: {
      ecogMax: "Performance limits depend on cohort or age.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02320058", "inclusion", ["cns"], "Cohort A (asymptomatic patients): At least 1 measurable brain metastasis ≥ 0.5 cm in and ≤ 3 cm in longest diameter that has not been previously irradiated. No clinical requirement for local intervention (surgery, radiosurgery, corticosteroid therapy) or other systemic therapy"),
      registry("NCT02320058", "inclusion", ["cns"], "Cohort B (symptomatic patients): Subjects with neurologic signs and symptoms related to metastatic brain lesions are eligibile. Subjects must have at least 1 measurable brain metastasis ≥ 0.5 cm in and ≤ 3 cm in longest diameter that has not been previously irradiated. No immediate requirement (within 3 weeks prior to first treatment) for local intervention (surgery, radiosurgery, corticosteroid therapy). Steroid use is permitted as defined in the protocol."),
      registry("NCT02320058", "inclusion", ["unverified.ecogMax"], "Cohort A (asymptomatic): ECOG performance status ≤1 Cohort B (symptomatic): ECOG performance status ≤2"),
    ],
  },
  {
    cohortId: "p47-dyp", nctId: "NCT05415072",
    enrolled: {},
    unverified: {
      ageMin: "Minimum ages vary by cohort or site.",
      ecogMax: "Performance limits depend on cohort or age.",
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT05415072", "inclusion", ["unverified.ageMin"], "Patients in the dose escalation part must be ≥ 18 years of age at the time of informed consent (ICF) signature. In the phase II part, patients ≥ 12 years of age at the time of informed consent may be eligible for enrollment (not applicable in countries where enrollment is restricted by the local health authority to patients ≥ 18 years of age). Patients must have a minimum weight of 40 kg."),
      registry("NCT05415072", "inclusion", ["unverified.ecogMax"], "ECOG performance status ≤ 1 for patients ≥ 18 years of age; Karnofsky performance status ≥ 70 for patients ≥ 16 and \\< 18 years of age; Lansky performance status ≥ 70 for patients ≥ 12 and \\< 16 years of age"),
      registry("NCT05415072", "exclusion", ["unverified.cns"], "Active brain metastases, i.e. symptomatic brain metastases or known leptomeningeal disease."),
    ],
  },
  {
    cohortId: "wave9h-cosmic313-itt", nctId: "NCT03937219",
    kpsMin: 70, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      ecogMax: "The protocol uses Karnofsky performance status.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03937219", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky Performance Status (KPS) ≥ 70%."),
      registry("NCT03937219", "exclusion", ["cns"], "Known brain metastases or cranial epidural disease unless adequately treated with radiotherapy and stable for at least 4 weeks prior to randomization."),
    ],
  },
  {
    cohortId: "p59-ndi-all", nctId: "NCT05128487",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT05128487", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0-1"),
      registry("NCT05128487", "exclusion", ["unverified.cns"], "Central nervous system (CNS) malignant disease not previously treated, active leptomeningeal disease, uncontrolled symptomatic CNS involvement, or CNS malignant disease requiring steroid or other therapeutic intervention"),
    ],
  },
  {
    cohortId: "dlbcl-echelon3", nctId: "NCT04404283",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04404283", "inclusion", ["ecogMax"], "An Eastern Cooperative Oncology Group (ECOG) performance status score of 0 to 2"),
    ],
  },
  {
    cohortId: "car-nk-lymphoma-cr-cohort", nctId: "NCT03056339",
    ageMin: 7, ageMax: 80, renalMinCrCl: 60, lvefMin: 50,
    enrolled: {},
    unverified: {
      ecogMax: "The protocol uses Karnofsky performance status.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03056339", "inclusion", ["ageMin", "ageMax"], "7-80 years of age."),
      registry("NCT03056339", "inclusion", ["renalMinCrCl", "lvefMin"], "Adequate organ function: a. Renal: Creatinine clearance (as estimated by Cockcroft Gault) \\>/= 60 cc/min. b. Hepatic: ALT/AST \\</= 2.5 x ULN or \\</= 5 x ULN if documented liver metastases, Total bilirubin \\</= 1.5 mg/dL, except in subjects with Gilbert's Syndrome in whom total bilirubin must be \\</= 3.0 mg/dL. c. Cardiac: Cardiac ejection fraction \\>/= 50%, no evidence of pericardial effusion as determined by an ECHO or MUGA, and no clinically significant ECG findings. d. Pulmonary: No clinically significant pleural effusion, baseline oxygen saturation \\> 92% on room air."),
      registry("NCT03056339", "inclusion", ["unverified.ecogMax"], "Karnofsky/Lansky Performance Scale \\> 70."),
    ],
  },
  {
    cohortId: "p15-heme-interb-expanded", nctId: "NCT01516580",
    enrolled: {},
    unverified: {
      ageMin: "The minimum is in months.",
      ageMax: "The upper age limit is strict.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01516580", "inclusion", ["unverified.ageMin", "unverified.ageMax"], "6 months to less than 18 years of age at the time of consent."),
    ],
  },
  {
    cohortId: "p34-heme-kn-second", nctId: "NCT02576990",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The restriction concerns CNS involvement by a blood cancer.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02576990", "inclusion", ["ecogMax"], "Performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale"),
      registry("NCT02576990", "exclusion", ["unverified.cns"], "Known clinically active central nervous system involvement"),
    ],
  },
  {
    cohortId: "p42-heme-ep-treated", nctId: "NCT04663347",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04663347", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) PS score of 0, 1 or 2"),
    ],
  },

  // Article cohorts — gynaecological, urothelial and myeloma studies
  {
    cohortId: "ft25-portec-eligible", nctId: "NCT00411138",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      renalMinCrCl: "The renal criteria do not give a single clearance floor.",
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00411138", "inclusion", ["ecogMax"], "WHO-performance status 0-2"),
      registry("NCT00411138", "exclusion", ["unverified.renalMinCrCl"], "Creatinine clearance ≤ 60 ml/min (Cockroft) or ≤ 50 ml/min (EDTA clearance, or measured creatinine clearance)"),
    ],
  },
  {
    cohortId: "p26-garnet-treated", nctId: "NCT02715284",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "Performance limits depend on cohort or age.",
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT02715284", "inclusion", ["ageMin"], "Participant is at least 18 years of age."),
      registry("NCT02715284", "inclusion", ["unverified.ecogMax"], "Participant has an Eastern Cooperative Oncology Group (ECOG) performance status of \\<= 2 for Part 1 and \\<= 1 for Part 2."),
      registry("NCT02715284", "exclusion", ["unverified.cns"], "Participant has a known uncontrolled CNS metastasis and/or carcinomatous meningitis."),
    ],
  },
  {
    cohortId: "p61-ke", nctId: "NCT03675256",
    ageMin: 15, ageMax: 20,
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03675256", "inclusion", ["ageMin", "ageMax"], "Age 15 to 20 years"),
    ],
  },
  {
    cohortId: "p55-sgn-all", nctId: "NCT04579380",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04579380", "inclusion", ["ecogMax"], "Have Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1"),
    ],
  },
  {
    cohortId: "p14-gu-sun-c1", nctId: "NCT04640623",
    ecogMax: 2, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT04640623", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status Grade 0, 1, or 2"),
      registry("NCT04640623", "exclusion", ["cns"], "Presence or history of histologically confirmed, muscle-invasive, locally advanced, nonresectable, or metastatic urothelial carcinoma (that is, T2, T3, T4, and/or Stage IV)"),
    ],
  },
  {
    cohortId: "p59-uc", nctId: "NCT04561362",
    enrolled: {},
    notes: {
      disease: "Entry depended on the disease criteria quoted here.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04561362", "inclusion", ["notes.disease"], "Patients must have measurable disease per RECIST 1.1."),
    ],
  },
  {
    cohortId: "p08-heme-ifm2009-itt", nctId: "NCT01191060",
    ageMin: 18, ageMax: 65, kpsMin: 60, cns: "excluded", lvefMin: 40,
    enrolled: {},
    unverified: {
      ecogMax: "The strict limit gives no inclusive maximum in digits.",
      renalMinCrCl: "The renal criteria do not give a single clearance floor.",
    },
    sources: [
      registry("NCT01191060", "inclusion", ["ageMin", "ageMax"], "Age between 18 and 65 years at the time of signing the informed consent document."),
      registry("NCT01191060", "inclusion", ["kpsMin", "unverified.ecogMax"], "ECOG performance status \\<2 (Karnofsky ≥ 60%)"),
      registry("NCT01191060", "exclusion", ["cns"], "Participants with known brain metastases"),
      registry("NCT01191060", "exclusion", ["lvefMin"], "Participant must not demonstrate with clinical signs of heart or coronary failure, or evidence of LVEF \\< 40%. Participant must not have with myocardial infarction within 6 months prior to enrollment or have New York Heart Association (NYHA Appendix VII) Class III or IV heart failure, uncontrolled angina, severe uncontrolled ventricular arrhythmias, or electrocardiographic evidence of acute ischemia or active conduction system abnormalities. Prior to study entry, any ECG abnormality at screening has to be documented by the investigator as not medically relevant."),
      registry("NCT01191060", "exclusion", ["unverified.renalMinCrCl"], "Renal insufficiency, defined as serum creatinine \\> 2.5 mg/dl and/or creatinine clearance \\< \\<40 60 ml/min (actual or calculated). The Cockgroft-Gault formula should be used for calculating creatinine clearance values, and may be located in Section 4.2"),
    ],
  },
  {
    cohortId: "p24-heme-legend-treated", nctId: "NCT03090659",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT03090659", "exclusion", ["cns"], "Patients with CNS metastases or symptomatic CNS involvement (including cranial neuropathies or mass lesions and spinal cord compression)."),
    ],
  },
  {
    cohortId: "p32-heme-zevor-infused", nctId: "NCT03975907",
    ageMin: 18, ageMax: 75, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT03975907", "inclusion", ["ageMin", "ageMax"], "Age ≥ 18 years and ≤ 75 years, male or female"),
      registry("NCT03975907", "inclusion", ["ecogMax"], "ECOG performance score 0-1；"),
      registry("NCT03975907", "exclusion", ["cns"], "Patients have central nervous system (CNS) metastases or CNS involvement (including cranial neuropathies or mass lesions and leptomeningeal disease). Patients with history of spinal cord compression from MM are eligible provided spinal cord compression has been treated with surgery or radiation at least 28 days prior to study entry"),
    ],
  },
  {
    cohortId: "p51-hbi-treated", nctId: "NCT04720313",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT04720313", "inclusion", ["ageMin"], "≥18 years of age"),
      registry("NCT04720313", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 - 2"),
    ],
  },

  // Article cohorts — local treatment, GI and basket studies
  {
    cohortId: "p35-liv-treated", nctId: "NCT05724563",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 40,
    enrolled: {},
    unverified: {
      cns: "The CNS exclusion depends on symptoms, intervention needs and meningeal involvement.",
    },
    sources: [
      registry("NCT05724563", "inclusion", ["ageMin"], "Age ≥ 18 years"),
      registry("NCT05724563", "inclusion", ["ecogMax"], "ECOG Performance score of 0-1"),
      registry("NCT05724563", "inclusion", ["renalMinCrCl"], "9g. Calculated creatinine clearance (CrCl) ≥ 40 mL/min. CrCl can be calculated using the Cockroft-Gault method."),
      registry("NCT05724563", "exclusion", ["unverified.cns"], "If a participant has symptomatic or clinically active brain metastases including leptomeningeal disease, they must be excluded if:"),
      registry("NCT05724563", "exclusion", ["unverified.cns"], "Has evidence of progression by neurologic symptoms"),
      registry("NCT05724563", "exclusion", ["unverified.cns"], "Has metastatic brain lesions that require immediate intervention."),
      registry("NCT05724563", "exclusion", ["unverified.cns"], "Has carcinomatous meningitis, regardless of clinical stability"),
    ],
  },
  {
    cohortId: "b25-targit", nctId: "NCT00983684",
    ageMin: 45, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT00983684", "inclusion", ["ageMin"], "Age 45 years or older"),
      registry("NCT00983684", "inclusion", ["cns"], "Operable invasive breast cancer (T1 and small T2, N0-1, M0) confirmed by cytological or histological examination"),
    ],
  },
  {
    cohortId: "p01-b39-itt", nctId: "NCT00103181",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT00103181", "inclusion", ["ageMin"], "Age\n\n* 18 and over"),
      registry("NCT00103181", "inclusion", ["cns"], "Stage 0, I, or II disease"),
    ],
  },
  {
    cohortId: "p31-sabr-itt", nctId: "NCT01446744",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "Eligibility depends on the number, distribution and surgical needs of brain lesions.",
    },
    sources: [
      registry("NCT01446744", "inclusion", ["ageMin"], "Age 18 or older"),
      registry("NCT01446744", "inclusion", ["ecogMax"], "ECOG performance status 0-1"),
      registry("NCT01446744", "exclusion", ["unverified.cns"], "Patients with 1-3 brain metastasis and no disease elsewhere (these patients should not be randomized but treated with stereotactic radiotherapy as per results of randomized trials)"),
      registry("NCT01446744", "exclusion", ["unverified.cns"], "Dominant brain metastasis requiring surgical decompression"),
    ],
  },
  {
    cohortId: "roman-randomized", nctId: "NCT03689712",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03689712", "inclusion", ["ageMin"], "Age 18 years or older"),
      registry("NCT03689712", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status ≤ 2"),
    ],
  },
  {
    cohortId: "r302-itt", nctId: "NCT03430843",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03430843", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 prior to randomization"),
    ],
  },
  {
    cohortId: "ror-basket-ae-cohort", nctId: "NCT02706392",
    kpsMin: 70, lvefMin: 45, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      lvefMin: "A cardiologist had to clear patients with an ejection fraction of 45 to 49%.",
    },
    unverified: {
      ecogMax: "The protocol uses Karnofsky performance status.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02706392", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky performance status \\>= 70%"),
      registry("NCT02706392", "inclusion", ["kpsMin", "kpsMin"], "Karnofsky performance status of \\>= 70%"),
      registry("NCT02706392", "exclusion", ["lvefMin"], "Significant cardiovascular abnormalities as defined by any one of the following: congestive heart failure, clinically significant hypotension, symptomatic coronary artery disease, or a documented ejection fraction of \\< 45%; any patient with an ejection fraction (EF) of 45-49% must receive clearance by a cardiologist to be eligible for the trial"),
      registry("NCT02706392", "exclusion", ["cns"], "Untreated central nervous system (CNS) metastases and/or carcinomatous meningitis; subjects with previously treated brain metastases may participate provided they are stable (without evidence of progression by imaging for at least four weeks prior to enrollment and any neurologic symptoms have returned to baseline), have no evidence of new or enlarging brain metastases"),
    ],
  },
  {
    cohortId: "p15-heme-resonate2-itt", nctId: "NCT01722487",
    ageMin: 65, ecogMax: 2, renalMinCrCl: 30,
    enrolled: {},
    notes: {
      ageMin: "People aged 65 to 70 also needed a qualifying comorbidity.",
    },
    unverified: {
      cns: "The restriction concerns CNS involvement by a blood cancer.",
    },
    sources: [
      registry("NCT01722487", "inclusion", ["ageMin"], "Males or females of 65 years of age or greater. Patients between the ages of 65 and 70 years of age must have 1 or more of the following comorbidities that may preclude the use of frontline chemo-immunotherapy with fludarabine, cyclophosphamide, or rituximab:"),
      registry("NCT01722487", "inclusion", ["ecogMax"], "ECOG performance status of 0-2"),
      registry("NCT01722487", "inclusion", ["renalMinCrCl"], "Adequate renal function, defined as estimated creatinine clearance ≥ 30 mL/min using the Cockcroft-Gault equation"),
      registry("NCT01722487", "exclusion", ["unverified.cns"], "Known involvement of the central nervous system by lymphoma or leukemia"),
    ],
  },
  {
    cohortId: "chronos-molecular", nctId: "NCT03227926",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 50, renalMinCrClExclusive: true, lvefMin: 45,
    qtcFMaxMs: { male: 480, female: 480, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT03227926", "inclusion", ["ageMin"], "Age ≥ 18 years;"),
      registry("NCT03227926", "inclusion", ["ecogMax"], "ECOG performance status ≤ 2;"),
      registry("NCT03227926", "exclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "serum creatinine \\> 1.5 x ULN and/or creatinine clearance ≤ 50 mL/min calculated according to Cockroft-Gault;"),
      registry("NCT03227926", "exclusion", ["lvefMin"], "congestive heart failure requiring treatment (NYHA grade ≥ 2), Left ventricular ejection fraction (LVEF) \\< 45% as determined by Multigated acquisition (MUGA) scan or echocardiogram;"),
      registry("NCT03227926", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QTcF \\> 480 msec;"),
      registry("NCT03227926", "exclusion", ["unverified.cns"], "Symptomatic or untreated leptomeningeal disease and symptomatic brain metastasis;"),
    ],
  },
  {
    cohortId: "anchor-itt", nctId: "NCT04854668",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT04854668", "inclusion", ["ecogMax"], "1\\. Understood and Signed an informed consent form. 2. Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1；Life expectancy≥ 3 months."),
      registry("NCT04854668", "exclusion", ["unverified.cns"], "Has symptomatic brain metastases or control of symptoms \\< 2 month. 4.Has participated in other anticancer drug clinical trials within 4 weeks. 5.According to the judgement of the researchers, there are other factors that may lead to the termination of the study."),
    ],
  },
  {
    cohortId: "p10-gi-col-lead", nctId: "NCT04068610",
    ageMin: 18, ecogMax: 1, qtcFMaxMs: { male: 470, female: 470, exclusive: true },
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
    },
    sources: [
      registry("NCT04068610", "inclusion", ["ageMin"], "Age ≥ 18 years at the time of screening."),
      registry("NCT04068610", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1."),
      registry("NCT04068610", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Mean QT interval corrected for heart rate using Fridericia's formula (QTcF) ≥ 470 ms."),
      registry("NCT04068610", "exclusion", ["unverified.cns"], "Untreated central nervous system (CNS) metastases."),
    ],
  },
  {
    cohortId: "redos-cohort", nctId: "NCT02368886",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02368886", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1"),
    ],
  },
  {
    cohortId: "velo-rechallenge-cohort", nctId: "NCT05468892",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT05468892", "inclusion", ["ecogMax"], "ECOG Performance Status 0-1"),
      registry("NCT05468892", "inclusion", ["unverified.ageMin"], "Male or female patients \\> 18 years of age"),
    ],
  },
  {
    cohortId: "checkmate142-cohort", nctId: "NCT02060188",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02060188", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1"),
      registry("NCT02060188", "exclusion", ["unverified.cns"], "Active brain metastases or leptomeningeal metastases are not allowed"),
    ],
  },
  {
    cohortId: "vaccine-mss-ae-cohort", nctId: "NCT03639714",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT03639714", "inclusion", ["ageMin"], "18 years of age or older"),
      registry("NCT03639714", "inclusion", ["ecogMax"], "ECOG Performance Status 0 or 1"),
      registry("NCT03639714", "exclusion", ["cns"], "Patients with known central nervous system (CNS) metastases and/or carcinomatous meningitis"),
    ],
  },
  {
    cohortId: "p35-ami-treated", nctId: "NCT05379595",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT05379595", "inclusion", ["ecogMax"], "Participant must have Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1"),
      registry("NCT05379595", "exclusion", ["unverified.cns"], "Participant with symptomatic or untreated brain metastasis"),
    ],
  },
  {
    cohortId: "p43-mono", nctId: "NCT04585035",
    qtcFMaxMs: { male: 480, female: 480, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT04585035", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Subject has corrected QT interval using Fridericia's formula (QTcF) prolongation at rest, where the mean QTc interval is \\> 480 msec based on triplicate measurements of electrocardiogram (ECG)."),
      registry("NCT04585035", "exclusion", ["unverified.cns"], "Subject with unstable or progressive central nervous system (CNS) metastases."),
    ],
  },

  // Article cohorts — haematology, thoracic and gynaecological studies
  {
    cohortId: "mds-1102-registered", nctId: "NCT02016781",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      ageMin: "The age range uses decimal bounds. The quotation retains both endpoints.",
      kpsMin: "The alternative Karnofsky floor is strict.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02016781", "inclusion", ["ecogMax", "unverified.kpsMin"], "Karnofsky performance status \\> 70 or Eastern Cooperative Oncology Group (ECOG) ≤ 1."),
      registry("NCT02016781", "inclusion", ["unverified.ageMin"], "Age 50.0-75.0 years."),
    ],
  },
  {
    cohortId: "aml-morpho-itt", nctId: "NCT02997202",
    kpsMin: 70, lvefMin: 40, qtcFMaxMs: { male: 450, female: 450, exclusive: false },
    enrolled: {},
    unverified: {
      ecogMax: "The protocol uses Karnofsky performance status.",
      cns: "The restriction concerns CNS involvement by a blood cancer.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02997202", "exclusion", ["kpsMin", "unverified.ecogMax"], "Participant has Karnofsky performance status score \\< 70% ."),
      registry("NCT02997202", "inclusion", ["lvefMin"], "Participant has left ventricular ejection fraction at rest ≥ 40%."),
      registry("NCT02997202", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Participant has a Fridericia-corrected QT interval (QTcF) \\> 450 msec (average of triplicate determinations) per central read."),
      registry("NCT02997202", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Participant has a QTcF interval \\> 450 msec (average of triplicate determinations) by central read."),
      registry("NCT02997202", "inclusion", ["unverified.cns"], "Participant has confirmed, morphologically documented AML in CR1. For the purposes of registration, CR1 will be defined as \\< 5% blasts in the BM with no morphologic characteristics of acute leukemia (e.g., Auer Rods) in the BM with no evidence of extramedullary disease such as central nervous system involvement or granulocytic sarcoma."),
      registry("NCT02997202", "inclusion", ["unverified.cns"], "Participant has confirmed ongoing morphologically documented AML in CR1. For the purposes of randomization, CR1 will be defined as \\< 5% blasts with no morphologic characteristics of acute leukemia (e.g., Auer Rods) in the BM with no evidence of extramedullary disease such as central nervous system involvement or granulocytic sarcoma."),
    ],
  },
  {
    cohortId: "p05-heme-aaml1031-analysis", nctId: "NCT01371981",
    enrolled: {},
    unverified: {
      ecogMax: "The protocol permits any performance status.",
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01371981", "inclusion", ["unverified.ecogMax"], "Patients with any performance status are eligible for enrollment"),
    ],
  },
  {
    cohortId: "p34-heme-aml-treated", nctId: "NCT02677922",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The restriction concerns CNS involvement by a blood cancer.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02677922", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0, 1 or 2"),
      registry("NCT02677922", "exclusion", ["unverified.cns"], "Has or is suspected of having central nervous system (CNS) leukemia. Evaluation of cerebrospinal fluid is only required if CNS involvement by leukemia is suspected during screening"),
    ],
  },
  {
    cohortId: "p49-rock", nctId: "NCT03640481",
    ageMin: 12, kpsMin: 60,
    enrolled: {},
    notes: {
      kpsMin: "The protocol switches between Lansky and Karnofsky by age.",
    },
    unverified: {
      ecogMax: "The protocol uses Karnofsky performance status.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03640481", "inclusion", ["ageMin"], "Male and female subjects at least 12 years of age who have had allogenic hematopoietic cell transplant (HCT)."),
      registry("NCT03640481", "inclusion", ["kpsMin", "unverified.ecogMax"], "Karnofsky Performance Score of ≥ 60 (if aged 16 years or older); Lansky Performance Score of ≥ 60 (if aged \\< 16 years)"),
    ],
  },
  {
    cohortId: "trinity-cohort", nctId: "NCT02674568",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    sources: [
      registry("NCT02674568", "inclusion", ["ageMin"], "Adult aged 18 years or older"),
      registry("NCT02674568", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT02674568", "inclusion", ["cns"], "Subjects with a history of central nervous system (CNS) metastases must have documentation of stable or improved status based on brain imaging for at least 2 weeks after completion of definitive treatment and within 2 weeks prior to first dose of study drug, off or on a stable dose of corticosteroids"),
    ],
  },
  {
    cohortId: "ftp02-ramp201-combo", nctId: "NCT04625270",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion alone does not establish eligibility after treatment.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT04625270", "inclusion", ["ecogMax"], "An Eastern Cooperative Group (ECOG) performance status ≤ 1."),
      registry("NCT04625270", "exclusion", ["unverified.cns"], "Symptomatic brain metastases requiring steroids or other interventions"),
    ],
  },
  {
    cohortId: "icon-relapse-os-cohort", nctId: "NCT00532194",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 50, renalMinCrClExclusive: true,
    renalSerumCreatinineAlternative: "Serum creatinine at most 1.5 times the upper limit of normal.",
    enrolled: {},
    unverified: {
      cns: "The exclusion refers to history or suspicion as well as unstable untreated disease.",
    },
    sources: [
      registry("NCT00532194", "inclusion", ["ageMin"], "Females aged \\>= 18 years with previous histologically proven diagnosis of"),
      registry("NCT00532194", "inclusion", ["ecogMax"], "ECOG performance status 0-1"),
      registry("NCT00532194", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive", "renalSerumCreatinineAlternative"], "Serum creatinine ≤ 1.5 ULN or calculated creatinine clearance \\> 50 ml/min"),
      registry("NCT00532194", "exclusion", ["unverified.cns"], "History or clinical suspicion of brain metastases or spinal cord compression. CT/MRI of the brain is mandatory in the case of suspected brain metastases. Spinal MRI is mandatory in the case of suspected spinal cord compression. Patients with unstable, untreated brain or meningeal metastases are not eligible."),
    ],
  },
  {
    cohortId: "p53-m-treated", nctId: "NCT04969887",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The renal criteria do not give a single clearance floor.",
    },
    sources: [
      registry("NCT04969887", "inclusion", ["ageMin"], "Men and women, \\> or = to 18 years of age"),
      registry("NCT04969887", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of ≤1"),
      registry("NCT04969887", "exclusion", ["cns"], "Active brain metastases or leptomeningeal metastases. Subjects with brain metastases are eligible if these have been treated and there is no magnetic resonance imaging (MRI except where contraindicated in which CT scan is acceptable) evidence of progression for at least 8 weeks after treatment is complete and within 28 days prior to first dose of study drug administration. Cases should be discussed with the medical monitor. There must also be no requirement for immunosuppressive doses of systemic corticosteroids (\\> 10 mg/day prednisone equivalents) for at least 2 weeks prior to study drug administration."),
      registry("NCT04969887", "inclusion", ["unverified.renalMinCrCl"], "Serum creatinine \\< or = to 1.5 x ULN or creatinine clearance (CrCl) 40 mL/min (using the Cockcroft-Gault formula)"),
    ],
  },
  {
    cohortId: "iml-prima", nctId: "NCT00140582",
    enrolled: {},
    unverified: {
      ageMin: "The criterion requires age over 18.",
      ecogMax: "The strict limit gives no inclusive maximum in digits.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00140582", "inclusion", ["unverified.ageMin"], "Age must be \\> 18 years."),
      registry("NCT00140582", "inclusion", ["unverified.ecogMax"], "Performance status \\< 2 on the ECOG scale (see appendix E)."),
    ],
  },
  {
    cohortId: "p08-heme-ahod1331-itt", nctId: "NCT02166463",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The clearance is indexed to body surface area.",
      lvefMin: "Shortening fraction provided a separate route.",
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02166463", "inclusion", ["unverified.renalMinCrCl"], "Creatinine clearance or radioisotope glomerular filtration rate (GFR) \\>= 70 mL/min/1.73 m\\^2 or a serum creatinine based on age/gender as follows (performed within 14 days prior to enrollment):"),
      registry("NCT02166463", "inclusion", ["unverified.lvefMin"], "Shortening fraction of \\>= 27% by echocardiogram, or ejection fraction of \\>= 50% by radionuclide angiogram"),
    ],
  },
  {
    cohortId: "p32-heme-checkmate-treated", nctId: "NCT02181738",
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The restriction concerns CNS involvement by a blood cancer.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02181738", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1"),
      registry("NCT02181738", "exclusion", ["unverified.cns"], "Known central nervous system lymphoma"),
    ],
  },

  // Article cohorts — rare tumours, paediatrics and lymphomas
  {
    cohortId: "p19-rare-dart", nctId: "NCT02834013",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 50, cns: "treated-stable-only",
    enrolled: {},
    sources: [
      registry("NCT02834013", "inclusion", ["ageMin"], "Patients must be \\>= 18 years of age"),
      registry("NCT02834013", "inclusion", ["ecogMax"], "Patients must have a Zubrod performance status of 0-2"),
      registry("NCT02834013", "inclusion", ["renalMinCrCl"], "Creatinine clearance (CrCl) \\>= 50 mL/min., as estimated by the Cockcroft and Gault formula; estimated creatinine clearance is based on actual body weight (within 28 days prior to registration)"),
      registry("NCT02834013", "inclusion", ["cns"], "Patients with brain metastases or primary brain tumors must have completed treatment, surgery or radiation therapy \\>= 28 days prior to registration and have stable disease at time of registration; these patients must also have a CT or MRI of the brain to evaluate for CNS disease within 42 days prior to registration to S1609; metastatic brain parenchymal disease must have been treated and patient must be off steroids for 7 days prior to registration"),
    ],
  },
  {
    cohortId: "p40-arcs-itt", nctId: "NCT02610140",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      lvefMin: "The local lower limit was an alternative.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT02610140", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group Performance Status (ECOG PS) of 0 or 1"),
      registry("NCT02610140", "exclusion", ["cns"], "Brain metastases, meningeal tumours or other metastases in the central nervous system"),
      registry("NCT02610140", "inclusion", ["unverified.lvefMin"], "Left ventricular ejection fraction (LVEF) ≥ 50% or the lower limit of normal (LLN) according to local institution ranges of normality."),
    ],
  },
  {
    cohortId: "all-r3-analysis", nctId: "NCT00967057",
    enrolled: {},
    notes: {
      disease: "Entry depended on the disease criteria quoted here.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00967057", "inclusion", ["notes.disease"], "Diagnosis of acute lymphoblastic leukemia (ALL) meeting 1 of the following criteria:\n\n  * In first relapse after treatment\n\n    * Has not yet received chemotherapy or radiotherapy for the first relapse\n  * Primary refractory disease"),
    ],
  },
  {
    cohortId: "all-esphall-randomised", nctId: "NCT00287105",
    ageMin: 1, ageMax: 17,
    enrolled: {},
    notes: {
      ageMax: "The quoted age range applies at diagnosis. The registry age field extends to 18.",
    },
    unverified: {
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00287105", "inclusion", ["ageMin", "ageMax"], "Children and adolescents aged 1 to 17 years at diagnostic"),
    ],
  },
  {
    cohortId: "p08-heme-aall1731-itt", nctId: "NCT03914625",
    enrolled: {},
    unverified: {
      ageMin: "The minimum is in days.",
      ageMax: "The age ceiling depends on the diagnosis and Down syndrome status.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03914625", "inclusion", ["unverified.ageMin", "unverified.ageMax"], "Patients must be \\>= 365 days and \\< 10 years of age (B-ALL patients without DS)."),
      registry("NCT03914625", "inclusion", ["unverified.ageMin", "unverified.ageMax"], "Patients must be \\>= 365 days and =\\< 31 years of age (B-ALL patients with DS)."),
      registry("NCT03914625", "inclusion", ["unverified.ageMin", "unverified.ageMax"], "Patients must be \\>= 365 days and =\\< 31 years of age (B-LLy patients with or without DS)."),
    ],
  },
  {
    cohortId: "p13-rare-defi", nctId: "NCT03785964",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03785964", "inclusion", ["ecogMax"], "Participant has an Eastern Cooperative Oncology Group (ECOG) performance status ≤ 2 at screening."),
    ],
  },
  {
    cohortId: "p11-rare-ck", nctId: "NCT03212404",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03212404", "inclusion", ["ageMin"], "Male or female subjects aged greater than or equal to 18 years."),
      registry("NCT03212404", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1 at trial entry and an estimated life expectancy of at least 3 months"),
    ],
  },
  {
    cohortId: "p40-anbl-eligible", nctId: "NCT01767194",
    ecogMax: 2,
    enrolled: {},
    notes: {
      ecogMax: "The protocol assessed corresponding Karnofsky or Lansky scores by age.",
    },
    unverified: {
      renalMinCrCl: "The clearance is indexed to body surface area.",
      lvefMin: "Shortening fraction provided a separate route.",
      cns: "Previous CNS disease required no evidence of disease at entry.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT01767194", "inclusion", ["ecogMax"], "Patients must have a performance status corresponding to Eastern Cooperative Oncology Group (ECOG) scores of 0, 1 or 2; use Karnofsky for patients \\> 16 years of age and Lansky for patients =\\< 16 years of age"),
      registry("NCT01767194", "inclusion", ["unverified.renalMinCrCl"], "Creatinine clearance or estimated radioisotope glomerular filtration rate (GFR) \\>= 70 mL/min/1.73 m\\^2 or"),
      registry("NCT01767194", "inclusion", ["unverified.lvefMin"], "Shortening fraction of \\>= 27% by echocardiogram (ECHO) OR"),
      registry("NCT01767194", "inclusion", ["unverified.lvefMin"], "Ejection fraction \\>= 50% by ECHO or gated radionuclide study"),
      registry("NCT01767194", "inclusion", ["unverified.cns"], "Patients with a history of central nervous system (CNS) disease must have no clinical or radiological evidence of CNS disease at the time of study enrollment"),
    ],
  },
  {
    cohortId: "atll-mlsg15", nctId: "NCT01173887",
    enrolled: {},
    unverified: {
      ecogMax: "The performance scale is not specified.",
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01173887", "inclusion", ["unverified.ecogMax"], "Subjects with a performance status of 0 to 2"),
    ],
  },
  {
    cohortId: "atll-phillips", nctId: "NCT01626664",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT01626664", "inclusion", ["ageMin"], "Males and female subjects ≥ 18 years of age"),
      registry("NCT01626664", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status score of ≤ 2 at study entry"),
      registry("NCT01626664", "exclusion", ["cns"], "Clinical evidence of central nervous system (CNS) involvement or metastasis. In subjects suspected of having CNS disease, an MRI of the brain and/or lumbar puncture should be done to confirm;"),
    ],
  },
  {
    cohortId: "p15-heme-study201-itt", nctId: "NCT00168064",
    enrolled: {},
    notes: {
      disease: "Entry depended on the disease criteria quoted here.",
    },
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      ecogMax: "The eligibility text gives no ECOG or WHO performance limit.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00168064", "inclusion", ["notes.disease"], "Patients with mycosis fungoides confirmed by a skin biopsy"),
    ],
  },
  {
    cohortId: "p24-heme-orient-treated", nctId: "NCT03228836",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The restriction concerns CNS involvement by a blood cancer.",
      ageMin: "The eligibility text gives no minimum age in years.",
    },
    sources: [
      registry("NCT03228836", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group Performance Status (ECOG PS) scores of 0-2."),
      registry("NCT03228836", "exclusion", ["unverified.cns"], "Patients with primary or secondary central nervous system (CNS) lymphoma."),
    ],
  },
  {
    cohortId: "p42-heme-atl-treated", nctId: "NCT04102150",
    ageMin: 20, ecogMax: 2, qtcFMaxMs: { male: 470, female: 470, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The restriction concerns CNS involvement by a blood cancer.",
    },
    sources: [
      registry("NCT04102150", "inclusion", ["ageMin"], "Aged ≥20 years or older at the time of signing the informed consent"),
      registry("NCT04102150", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) of 0-2"),
      registry("NCT04102150", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QT interval corrected using Fridericia's method (QTcF) \\>470 ms"),
      registry("NCT04102150", "exclusion", ["unverified.cns"], "A presence of central nervous system involvement at the time of screening tests"),
    ],
  },
  {
    cohortId: "p39-dxd-fih", nctId: "NCT02564900",
    ecogMax: 1, lvefMin: 50,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02564900", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance status( PS) of 0 or 1."),
      registry("NCT02564900", "inclusion", ["lvefMin"], "Left Ventricular Ejection Fraction (LVEF) ≥ 50%"),
    ],
  },
  {
    cohortId: "p39-dxd-ddi", nctId: "NCT03383692",
    ecogMax: 1, lvefMin: 50,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT03383692", "inclusion", ["ecogMax"], "Has an Eastern Cooperative Oncology Group performance status (ECOG PS) score of 0 or 1"),
      registry("NCT03383692", "inclusion", ["lvefMin"], "Has a left ventricular ejection fraction (LVEF) ≥ 50%"),
    ],
  },
  {
    cohortId: "p41-laro-phase-one", nctId: "NCT02122913",
    ecogMax: 2,
    enrolled: {},
    unverified: {
      ageMin: "The eligibility text gives no minimum age in years.",
      cns: "The eligibility text gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02122913", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) score of 0, 1 or 2 and a life expectancy of at least 3 months"),
    ],
  },
];
