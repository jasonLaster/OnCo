import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

/** Study entry criteria, including for cohorts defined by a later analysis.
 * The corpus classifies G-PCNSL-SG-1 and UKALL14 as phase 3. The registry
 * lists phase 4 for the former and leaves phase blank for the latter.
 * Use the registry age fields unless the criteria qualify those limits.
 */
export const envelopesWave24Heme: Wave16Envelope[] = [
  {
    cohortId: "cll-cll17", nctId: "NCT04608318",
    ageMin: 18,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
      renalMinCrCl: "The criterion specifies GFR, waives calculation for normal creatinine and permits reassessment after hydration.",
    },
    sources: [
      registry("NCT04608318", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04608318", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group Performance Status (ECOG) performance status 0-2."),
      registry("NCT04608318", "inclusion", ["unverified.renalMinCrCl"], "GFR >30ml/min directly measured with 24hr urine collection, calculated according to the modified formula of Cockcroft and Gault (for men: GFR ≈ ((140 - age) x bodyweight)/ (72 x creatinine), for women x 0, 85) or an equally accurate method."),
      registry("NCT04608318", "inclusion", ["unverified.renalMinCrCl"], "a. For patients with creatinine values within the normal range the calculation of the clearance is not necessary. Dehydrated patients with an estimated creatinine clearance less than 30 ml/min may be eligible if a repeat estimate after adequate hydration is > 30 ml/min."),
    ],
  },
  {
    cohortId: "cll-bruin-322", nctId: "NCT04965493",
    ageMin: 18,
    ecogMax: 2,
    cns: "excluded",
    renalMinCrCl: 30,
    enrolled: {},
    sources: [
      registry("NCT04965493", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04965493", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status 0-2"),
      registry("NCT04965493", "exclusion", ["cns"], "Central nervous system (CNS) involvement"),
      registry("NCT04965493", "inclusion", ["renalMinCrCl"], "Estimated creatinine clearance ≥30 milliliters per minute (mL/min)"),
    ],
  },
  {
    cohortId: "chl-hd10", nctId: "NCT00265018",
    ageMin: 16,
    ageMax: 75,
    enrolled: {},
    unverified: {
      ecogMax: "The exclusion reads below WHO grade 2. It does not establish a maximum.",
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT00265018", "inclusion", ["ageMin"], "16 Years", "minimum age field"),
      registry("NCT00265018", "inclusion", ["ageMax"], "75 Years", "maximum age field"),
      registry("NCT00265018", "exclusion", ["unverified.ecogMax"], "Activity index (WHO) < grade 2"),
    ],
  },
  {
    cohortId: "chl-hd16", nctId: "NCT00736320",
    ageMin: 18,
    ageMax: 75,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT00736320", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00736320", "inclusion", ["ageMax"], "75 Years", "maximum age field"),
      registry("NCT00736320", "exclusion", ["ecogMax"], "Activity index (WHO) > 2"),
    ],
  },
  {
    cohortId: "chl-h10", nctId: "NCT00433433",
    ageMin: 15,
    ageMax: 70,
    ecogMax: 3,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT00433433", "inclusion", ["ageMin"], "15 Years", "minimum age field"),
      registry("NCT00433433", "inclusion", ["ageMax"], "70 Years", "maximum age field"),
      registry("NCT00433433", "inclusion", ["ecogMax"], "WHO performance status 0-3"),
    ],
  },
  {
    cohortId: "chl-rathl", nctId: "NCT00678327",
    ageMin: 18,
    ecogMax: 3,
    cns: "excluded",
    enrolled: {},
    unverified: {
      lvefMin: "The ejection fraction limit depends on a history of ischaemic heart disease or hypertension.",
    },
    sources: [
      registry("NCT00678327", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00678327", "inclusion", ["ecogMax"], "ECOG performance status 0-3"),
      registry("NCT00678327", "inclusion", ["cns"], "No CNS or meningeal involvement by lymphoma"),
      registry("NCT00678327", "inclusion", ["unverified.lvefMin"], "LVEF ≥ 50% (in patients with a significant history of ischemic heart disease or hypertension)"),
    ],
  },
  {
    cohortId: "chl-aethera", nctId: "NCT01100502",
    ageMin: 18,
    ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT01100502", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01100502", "inclusion", ["ecogMax"], "ECOG of 0 or 1"),
    ],
  },
  {
    cohortId: "iml-relevance", nctId: "NCT01476787",
    ageMin: 18,
    ecogMax: 2,
    cns: "excluded",
    renalMinCrCl: 30,
    enrolled: {},
    sources: [
      registry("NCT01476787", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01476787", "inclusion", ["ecogMax"], "Eastern Cooperative oncology group performance status 0-2"),
      registry("NCT01476787", "exclusion", ["cns"], "Presence or history of central nervous system involvement by lymphoma"),
      registry("NCT01476787", "exclusion", ["renalMinCrCl"], "creatinine clearance of < 30 mL/min"),
    ],
  },
  {
    cohortId: "iml-echo", nctId: "NCT02972840",
    ageMin: 65,
    ecogMax: 2,
    qtcFMaxMs: { male: 480, female: 480, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT02972840", "inclusion", ["ageMin"], "65 Years", "minimum age field"),
      registry("NCT02972840", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of ≤ 2."),
      registry("NCT02972840", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Significant cardiovascular disease such as uncontrolled or symptomatic arrhythmias, congestive heart failure, or myocardial infarction within 6 months of first dose of study drug, or any Class 3 or 4 cardiac disease as defined by the New York Heart Association Functional Classification, or corrected QT interval (QTc) > 480 msec (calculated using Friderica's formula: QT/RR0.33) at screening. Exception: Subjects with controlled, asymptomatic atrial fibrillation during screening are allowed to enroll on study."),
    ],
  },
  {
    cohortId: "tcl-act", nctId: "NCT00725231",
    ageMin: 61,
    ageMax: 80,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT00725231", "inclusion", ["ageMin"], "61 Years", "minimum age field"),
      registry("NCT00725231", "inclusion", ["ageMax"], "80 Years", "maximum age field"),
      registry("NCT00725231", "inclusion", ["ecogMax"], "performance status ECOG 0-2"),
    ],
  },
  {
    cohortId: "tcl-lumiere", nctId: "NCT01482962",
    ageMin: 18,
    ecogMax: 2,
    cns: "excluded",
    lvefMin: 40,
    enrolled: {},
    sources: [
      registry("NCT01482962", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01482962", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0-2"),
      registry("NCT01482962", "exclusion", ["cns"], "Known central nervous system lymphoma"),
      registry("NCT01482962", "exclusion", ["lvefMin"], "Cardiac condition as specified in study protocol, including left ventricular ejection fraction (LVEF) <40%"),
    ],
  },
  {
    cohortId: "tcl-oracle", nctId: "NCT03593018",
    ageMin: 18,
    ecogMax: 3,
    cns: "excluded",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The registry lists two renal measures and an exception for impairment related to lymphoma.",
    },
    sources: [
      registry("NCT03593018", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03593018", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 to 3"),
      registry("NCT03593018", "exclusion", ["cns"], "Clinical evidence of central nervous system involvement by lymphoma. Patients with suspicion of central nervous system (CNS) involvement must undergo neurologic evaluation and CT/MRI of head and lumbar puncture to exclude CNS disease."),
      registry("NCT03593018", "exclusion", ["unverified.renalMinCrCl"], "Impaired renal function (MDRD formula or Cockcroft-Gault Creatinine Clearance < 30 ml/min) or impaired liver function tests (Serum total bilirubin level > 2.0 mg/dl [34 µmol/L] (except in case of Gilbert's Syndrome, or documented liver or pancreatic involvement by lymphoma), Serum transaminases (AST or ALT) > 3 upper normal limits) unless they are related to the lymphoma."),
    ],
  },
  {
    cohortId: "pcnsl-g-first", nctId: "NCT00153530",
    renalMinCrCl: 50,
    renalMinCrClExclusive: true,
    enrolled: {},
    notes: {
      renalMinCrCl: "Normal serum creatinine was also required.",
    },
    unverified: {
      ageMin: "The criteria say over 18 but the registry minimum is 18. An inclusive minimum would obscure the difference.",
      ecogMax: "The Karnofsky rule depends on the cause of disability and gives no single ECOG ceiling.",
      cns: "Primary CNS lymphoma was required. This does not describe a brain metastasis policy.",
    },
    sources: [
      registry("NCT00153530", "inclusion", ["unverified.ageMin"], "Aged > 18 years"),
      registry("NCT00153530", "inclusion", ["unverified.ageMin"], "18 Years", "minimum age field"),
      registry("NCT00153530", "exclusion", ["unverified.ecogMax"], "Severe diseases in other organs which would make performing intensive chemotherapy impossible; Karnofsky index > 50% due to previous diseases other than PCNSL. Karnofsky > 30 will be accepted only due to the PCNSL."),
      registry("NCT00153530", "inclusion", ["unverified.cns"], "Histologically or cytologically/immunocytologically confirmed primary non-Hodgkin's lymphoma of the CNS."),
      registry("NCT00153530", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "Adequate bone marrow reserve with a peripheral granulocyte count of > 1,500/µl and thrombocyte count of > 100,000/µl; bilirubin in the normal range; GOT of < three times the upper normal limit and adequate renal function with a creatinine clearance of > 50 ml/min and serum creatinine in the normal range."),
    ],
  },
  {
    cohortId: "aml-viale-c", nctId: "NCT03069352",
    ageMin: 18,
    cns: "excluded",
    renalMinCrCl: 30,
    enrolled: {},
    notes: {
      ageMin: "Younger adults had to meet an additional criterion for being unfit for intensive induction.",
    },
    unverified: {
      ecogMax: "The ECOG limit is 2 from age 75 and 3 at ages 18 to 74.",
    },
    sources: [
      registry("NCT03069352", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03069352", "inclusion", ["unverified.ecogMax"], "of 0 to 2 for subjects ≥ 75 years of age OR"),
      registry("NCT03069352", "inclusion", ["unverified.ecogMax"], "of 0 to 3 for subjects between 18 to 74 years of age"),
      registry("NCT03069352", "inclusion", ["notes.ageMin"], "≥ 18 to 74 years of age and fulfill at least one criteria associated with lack of fitness for intensive induction chemotherapy:"),
      registry("NCT03069352", "exclusion", ["cns"], "Participant has known central nervous system (CNS) involvement with AML."),
      registry("NCT03069352", "inclusion", ["renalMinCrCl"], "Participant must have adequate renal function as demonstrated by a creatinine clearance ≥ 30 mL/min; calculated by the Cockcroft Gault formula or measured by 24-hour urine collection."),
    ],
  },
  {
    cohortId: "aml-cpx-351", nctId: "NCT01696084",
    ageMin: 60,
    ageMax: 75,
    ecogMax: 2,
    lvefMin: 50,
    enrolled: {},
    notes: {
      ageMin: "Age was assessed at AML diagnosis.",
    },
    unverified: {
      cns: "The exclusion concerns active CNS leukaemia. The registry does not specify eligibility after treatment.",
    },
    sources: [
      registry("NCT01696084", "inclusion", ["ageMin", "ageMax"], "Age 60-75 years at the time of diagnosis of AML"),
      registry("NCT01696084", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0-2"),
      registry("NCT01696084", "exclusion", ["unverified.cns"], "Clinical evidence of active CNS leukemia"),
      registry("NCT01696084", "inclusion", ["lvefMin"], "Cardiac ejection fraction ≥ 50% by echocardiography or MUGA"),
    ],
  },
  {
    cohortId: "all-a2820", nctId: "NCT04722848",
    ageMin: 18,
    ecogMax: 2,
    renalMinCrCl: 50,
    lvefMin: 45,
    qtcFMaxMs: { male: 450, female: 450, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The CNS leukaemia restriction applies at the start of blinatumomab.",
    },
    sources: [
      registry("NCT04722848", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04722848", "inclusion", ["ecogMax"], "WHO performance status less or equal to 2."),
      registry("NCT04722848", "inclusion", ["unverified.cns"], "No evidence of CNS leukemia at blinatumomab start."),
      registry("NCT04722848", "inclusion", ["renalMinCrCl"], "Creatinine clearance equal or greater than 50 mL/min."),
      registry("NCT04722848", "exclusion", ["lvefMin"], "LVEF <45% as determined by MUGA scan or echocardiogram."),
      registry("NCT04722848", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QTc >450 msec on screening ECG (using the QTcF formula)."),
    ],
  },
  {
    cohortId: "all-ukall14", nctId: "NCT01085617",
    ageMin: 25,
    ageMax: 65,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT01085617", "inclusion", ["ageMin"], "25 Years", "minimum age field"),
      registry("NCT01085617", "inclusion", ["ageMax"], "65 Years", "maximum age field"),
    ],
  },
  {
    cohortId: "all-aall0434", nctId: "NCT00408005",
    ageMin: 1,
    ageMax: 30,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The CNS3 exclusion applies to the lymphoma group. It cannot be applied to the leukaemia cohort.",
    },
    sources: [
      registry("NCT00408005", "inclusion", ["ageMin"], "1 Year", "minimum age field"),
      registry("NCT00408005", "inclusion", ["ageMax"], "30 Years", "maximum age field"),
      registry("NCT00408005", "exclusion", ["unverified.cns"], "For T-NHL patients the following additional exclusion criteria apply:"),
      registry("NCT00408005", "exclusion", ["unverified.cns"], "CNS3-positive or testicular involvement"),
    ],
  },
  {
    cohortId: "mpn-comfort-2-itt", nctId: "NCT00934544",
    ageMin: 18,
    ecogMax: 3,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT00934544", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00934544", "inclusion", ["ecogMax"], "Subjects with an ECOG performance status of 0, 1, 2 or 3"),
    ],
  },
  {
    cohortId: "mpn-manifest-2-itt", nctId: "NCT04603495",
    ageMin: 18,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT04603495", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04603495", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status ≤ 2"),
    ],
  },
  {
    cohortId: "mpn-jakarta-itt", nctId: "NCT01437787",
    ageMin: 18,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT01437787", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01437787", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance status of 0, 1, or 2 at study entry."),
    ],
  },
  {
    cohortId: "mpn-persist-2-safety", nctId: "NCT02055781",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT02055781", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "mpn-cyto-pv-itt", nctId: "NCT01645124",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT01645124", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "mpn-proud-pv-12m", nctId: "NCT01949805",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT01949805", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "mpn-response-2-itt", nctId: "NCT02038036",
    ageMin: 18,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT02038036", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02038036", "inclusion", ["ecogMax"], "Confirmed diagnosis of PV according to the 2008 World Health Organization criteria, Non-palpable spleen, Phlebotomy dependent, Resistant to or intolerant of hydroxyurea, ECOG performance status of 0, 1 or 2."),
    ],
  },
  {
    cohortId: "mpn-verify-itt", nctId: "NCT05210790",
    ageMin: 18,
    ecogMax: 2,
    enrolled: {},
    notes: {
      ageMin: "A higher local age of consent takes precedence.",
    },
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
      renalMinCrCl: "The cutoff is an indexed filtration rate rather than creatinine clearance.",
    },
    sources: [
      registry("NCT05210790", "inclusion", ["ageMin"], "Male and female participants aged 18 (or the minimum country specific age of consent if greater than [>]18) years or older."),
      registry("NCT05210790", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0, 1 or 2."),
      registry("NCT05210790", "exclusion", ["unverified.renalMinCrCl"], "Estimated glomerular filtration rate (eGFR) <15 milliliters per minute per 1.73 square meters (mL/min/1.73 m^2)"),
    ],
  },
  {
    cohortId: "cml-iris", nctId: "NCT00006343",
    ageMin: 18,
    ageMax: 70,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT00006343", "inclusion", ["ageMin", "ageMax", "ecogMax"], "Age: 18 to 70 Performance status: ECOG 0-2"),
    ],
  },
  {
    cohortId: "cml-bfore", nctId: "NCT02130557",
    ageMin: 18,
    cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT02130557", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02130557", "exclusion", ["cns"], "Any past or current Central Nervous System (CNS) involvement, including leptomeningeal leukemia."),
    ],
  },
  {
    cohortId: "cml-euro-ski-interim", nctId: "NCT01596114",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT01596114", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "cml-dasision", nctId: "NCT00481247",
    ageMin: 18,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT00481247", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00481247", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group Performance Status score of 0-2"),
    ],
  },
  {
    cohortId: "polargo-itt", nctId: "NCT04182204",
    ageMin: 18,
    ecogMax: 2,
    cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT04182204", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04182204", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0,1 or 2"),
      registry("NCT04182204", "exclusion", ["cns"], "Primary or secondary central nervous system (CNS) lymphoma"),
    ],
  },
  {
    cohortId: "mm-cassiopeia", nctId: "NCT02541383",
    ageMin: 18,
    ageMax: 65,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT02541383", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02541383", "inclusion", ["ageMax"], "65 Years", "maximum age field"),
      registry("NCT02541383", "inclusion", ["ecogMax"], "Have a confirmed diagnosis and eligible for high dose chemotherapy and autologous stem cell transplantation, and an Eastern Cooperative Oncology Group (ECOG) performance status score of 0,1 or 2"),
    ],
  },
  {
    cohortId: "dreamm-7-itt", nctId: "NCT04246047",
    ageMin: 18,
    ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific CNS involvement rule.",
    },
    sources: [
      registry("NCT04246047", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04246047", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 2."),
    ],
  },
  {
    cohortId: "mds-aza-001", nctId: "NCT00071799",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry excludes metastatic disease without defining a CNS rule for myelodysplastic syndromes.",
      renalMinCrCl: "The registry specifies a serum creatinine limit only.",
    },
    sources: [
      registry("NCT00071799", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00071799", "exclusion", ["unverified.cns"], "Metastatic disease;"),
      registry("NCT00071799", "inclusion", ["unverified.renalMinCrCl"], "Have serum creatinine levels less than or equal to 1.5 times the upper limit of normal"),
    ],
  },
];
