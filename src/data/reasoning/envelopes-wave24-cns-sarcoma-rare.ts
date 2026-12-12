import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

// Registry eligibility, not observed baseline characteristics. The CNS field concerns
// brain metastases, not the primary glioma. Do not convert Karnofsky to ECOG.
export const envelopesWave24CnsSarcomaRare: Wave16Envelope[] = [
  {
    cohortId: "gbm-noa", nctId: "NCT01502241",
    enrolled: {},
    unverified: {
      ageMin: "The age field says 65 but the text requires age over 65.",
      ecogMax: "The registry uses Karnofsky performance status.",
      kpsMin: "The threshold is strictly above 60. An inclusive floor would admit a score of 60.",
      cns: "This trial studied primary brain tumours. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT01502241", "inclusion", ["unverified.ageMin"], "65 Years", "minimum age field"),
      registry("NCT01502241", "inclusion", ["unverified.ageMin"], "Age > 65"),
      registry("NCT01502241", "inclusion", ["unverified.kpsMin"], "Karnofsky performance score > 60%"),
    ],
  },
  {
    cohortId: "gbm-ava", nctId: "NCT00943826",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "This trial studied primary brain tumours. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00943826", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00943826", "inclusion", ["ecogMax"], "World Health Organization (WHO) performance status less than or equal to (<=2)"),
    ],
  },
  {
    cohortId: "gbm-cm498", nctId: "NCT02617589",
    ageMin: 18, kpsMin: 70,
    enrolled: {},
    unverified: {
      ecogMax: "The registry uses Karnofsky performance status.",
      cns: "This trial studied primary brain tumours. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT02617589", "inclusion", ["ageMin"], "Males and Females, age ≥ 18 years old"),
      registry("NCT02617589", "inclusion", ["kpsMin"], "Karnofsky performance status of ≥ 70 (able to care for self)"),
    ],
  },
  {
    cohortId: "gbm-cm548", nctId: "NCT02667587",
    ageMin: 18, kpsMin: 70,
    enrolled: {},
    unverified: {
      ecogMax: "The registry uses Karnofsky performance status.",
      cns: "This trial studied primary brain tumours. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT02667587", "inclusion", ["ageMin"], "Males and Females, age ≥ 18 years old"),
      registry("NCT02667587", "inclusion", ["kpsMin"], "Karnofsky performance status of ≥ 70 (able to take care of self)"),
    ],
  },
  {
    cohortId: "idhg-e22033-itt", nctId: "NCT00182819",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    notes: {
      ageMin: "Age 40 or older was one of several ways to establish a need for treatment.",
    },
    unverified: {
      cns: "This trial studied primary brain tumours. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00182819", "inclusion", ["ageMin"], "18 and over"),
      registry("NCT00182819", "inclusion", ["ecogMax"], "WHO 0-2"),
      registry("NCT00182819", "inclusion", ["notes.ageMin"], "Requires treatment, as determined by ≥ 1 of the following criteria:"),
      registry("NCT00182819", "inclusion", ["notes.ageMin"], "Age ≥ 40 years"),
    ],
  },
  {
    cohortId: "idhg-r9402-codel", nctId: "NCT00002569",
    ageMin: 18, kpsMin: 60,
    enrolled: {},
    unverified: {
      ecogMax: "The registry uses Karnofsky performance status.",
      cns: "This trial studied primary brain tumours. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00002569", "inclusion", ["ageMin"], "18 and over"),
      registry("NCT00002569", "inclusion", ["kpsMin"], "Karnofsky 60-100%"),
    ],
  },
  {
    cohortId: "idhg-r9802-all", nctId: "NCT00003375",
    ageMin: 18, kpsMin: 60,
    enrolled: {},
    unverified: {
      ecogMax: "The registry uses Karnofsky performance status.",
      cns: "This trial studied primary brain tumours. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00003375", "inclusion", ["ageMin"], "18 and over"),
      registry("NCT00003375", "inclusion", ["kpsMin"], "Karnofsky 60-100%"),
    ],
  },
  {
    cohortId: "idhg-codel-initial", nctId: "NCT00887146",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    notes: {
      population: "The current registration also covers low-grade gliomas. The cohort here is from the initial design.",
    },
    unverified: {
      cns: "This trial studied primary brain tumours. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00887146", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00887146", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) of 0, 1 or 2"),
      registry("NCT00887146", "inclusion", ["notes.population"], "Histological evidence of World Health Organization (WHO) grade III anaplastic glioma or WHO grade II low grade glioma with locally diagnosed combined 1p/19q loss and the presence of an either IDH1 or IDH2, both as established by a local or referenced laboratory qualified for the study"),
    ],
  },
  {
    cohortId: "gist-z9001", nctId: "NCT00041197",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT00041197", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00041197", "inclusion", ["ecogMax"], "Patient must have an ECOG/Zubrod performance status of =< 2"),
      registry("NCT00041197", "inclusion", ["cns"], "Patient must have a histologic diagnosis of primary GIST (without peritoneal or distant metastasis) that expresses Kit protein by immunohistochemistry and have tumor size >= 3cm in maximum dimension"),
    ],
  },
  {
    cohortId: "gist-imadgist", nctId: "NCT02260505",
    ageMin: 18, ecogMax: 2, cns: "excluded", renalMinCrCl: 50, renalSerumCreatinineAlternative: "Serum creatinine ≤ 1.5 x ULN",
    enrolled: {},
    sources: [
      registry("NCT02260505", "inclusion", ["ageMin"], "Age ≥ 18 years at the day of consenting to the study"),
      registry("NCT02260505", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0, 1 or 2"),
      registry("NCT02260505", "inclusion", ["cns"], "Documented macroscopically complete surgical R0 or R1 resection of primary GIST lesion with no evidence of residual lesions or metastases on the baseline CT-scan or MRI performed no more than 4 weeks before randomization."),
      registry("NCT02260505", "inclusion", ["renalMinCrCl"], "2) creatinine clearance estimate ≥ 50 mL/min (as calculated according to Cockcroft-Gault formula or MDRD formula for patients > 65 years)."),
      registry("NCT02260505", "inclusion", ["renalSerumCreatinineAlternative"], "1) Serum creatinine ≤ 1.5 x ULN or"),
    ],
  },
  {
    cohortId: "gist-s0033", nctId: "NCT00009906",
    ageMin: 15, ecogMax: 3, cns: "excluded",
    enrolled: {},
    notes: {
      ecogMax: "The registry calls this scale Zubrod performance status.",
    },
    sources: [
      registry("NCT00009906", "inclusion", ["ageMin"], "15 Years", "minimum age field"),
      registry("NCT00009906", "inclusion", ["ecogMax"], "Patient must have a Zubrod performance status of 0 - 3"),
      registry("NCT00009906", "inclusion", ["cns"], "Patient must not have known brain metastasis"),
    ],
  },
  {
    cohortId: "gist-eortc", nctId: "NCT00685828",
    ageMin: 18, ecogMax: 3, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT00685828", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00685828", "inclusion", ["ecogMax"], "WHO performance status 0-3"),
      registry("NCT00685828", "inclusion", ["cns"], "No known brain metastasis"),
    ],
  },
  {
    cohortId: "gist-sunitinib", nctId: "NCT00075218",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific brain metastasis rule.",
    },
    sources: [
      registry("NCT00075218", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "gist-intrigue", nctId: "NCT03673501",
    ageMin: 18, ecogMax: 2, lvefMin: 50, qtcFMaxMs: { male: 450, female: 470, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "Known active CNS metastases were excluded. The record does not say when treated disease could qualify.",
    },
    sources: [
      registry("NCT03673501", "inclusion", ["ageMin"], "1. Patients ≥ 18 years of age at the time of informed consent."),
      registry("NCT03673501", "inclusion", ["ecogMax"], "5. Eastern Cooperative Oncology Group (ECOG) Performance Score (PS) of ≤ 2 at screening."),
      registry("NCT03673501", "exclusion", ["unverified.cns"], "3. Patient has known active central nervous system metastases."),
      registry("NCT03673501", "exclusion", ["lvefMin"], "5. Left ventricular ejection fraction (LVEF) < 50% at screening."),
      registry("NCT03673501", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "8. 12-lead ECG demonstrating QT interval corrected (QTc) by Fridericia's formula > 450 ms in males or > 470 ms in females at screening or history of long QTc syndrome"),
    ],
  },
  {
    cohortId: "gist-grid", nctId: "NCT01271712",
    ageMin: 18, ecogMax: 1, cns: "asymptomatic-allowed",
    enrolled: {},
    sources: [
      registry("NCT01271712", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01271712", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0 or 1."),
      registry("NCT01271712", "exclusion", ["cns"], "Symptomatic metastatic brain or meningeal tumors."),
    ],
  },
  {
    cohortId: "gist-voyager", nctId: "NCT03465722",
    ageMin: 18, ecogMax: 1, cns: "excluded", qtcFMaxMs: { male: 450, female: 450, exclusive: false },
    enrolled: {},
    sources: [
      registry("NCT03465722", "inclusion", ["ageMin"], "1. Patients who are ≥ 18 years of age."),
      registry("NCT03465722", "inclusion", ["ecogMax"], "4. Patients who have an Eastern Cooperative Oncology Group Performance Status (ECOG PS) of 0 to 1."),
      registry("NCT03465722", "exclusion", ["cns"], "16. Patients who have metastases to the brain."),
      registry("NCT03465722", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "17. Patients who have a QT interval corrected using Fridericia's formula (QTcF) of > 450 msec."),
    ],
  },
  {
    cohortId: "sts-isg", nctId: "NCT01710176",
    cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The age field says 18 but the text requires age over 18.",
      ecogMax: "The registry requires ECOG below 1. It does not give an inclusive maximum.",
      lvefMin: "The record says FE without specifying a left ventricular measurement.",
    },
    sources: [
      registry("NCT01710176", "inclusion", ["unverified.ageMin"], "18 Years", "minimum age field"),
      registry("NCT01710176", "inclusion", ["unverified.ageMin"], "5. Age > 18 years."),
      registry("NCT01710176", "inclusion", ["unverified.ecogMax"], "6. ECOG performance status <1."),
      registry("NCT01710176", "exclusion", ["cns"], "2. Distant metastasis."),
      registry("NCT01710176", "inclusion", ["unverified.lvefMin"], "9. Adequate cardiac function (FE >50%)."),
    ],
  },
  {
    cohortId: "sts-announce", nctId: "NCT02451943",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only", lvefMin: 50,
    enrolled: {},
    unverified: {
      qtcFMaxMs: "The registry uses the Bazett correction.",
    },
    sources: [
      registry("NCT02451943", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02451943", "inclusion", ["ecogMax"], "Performance status 0-1 on the Eastern Cooperative Oncology Group (ECOG) scale."),
      registry("NCT02451943", "exclusion", ["cns"], "Active central nervous system (CNS) or leptomeningeal metastasis (brain metastasis) at the time of randomization. Participants with a history of a CNS metastasis previously treated with curative intent (for example, stereotactic radiation or surgery) that have not progressed on follow-up imaging, have been asymptomatic for at least 60 days and are not receiving systemic corticosteroids and or/anticonvulsants, are eligible. Participants with signs or symptoms of neurological compromise should have appropriate radiographic imaging performed before randomization to rule out brain metastasis."),
      registry("NCT02451943", "inclusion", ["lvefMin"], "Left ventricular ejection fraction (LVEF) ≥50% assessed within 28 days prior to randomization."),
      registry("NCT02451943", "exclusion", ["unverified.qtcFMaxMs"], "The participant has a QT interval calculated using Bazett's formula (QTcB) interval of >450 milliseconds (msec) for males and >470 msec for females on screening electrocardiogram (ECG)."),
    ],
  },
  {
    cohortId: "bone-sarcoma-int", nctId: "NCT00002516",
    ageMax: 35,
    enrolled: {},
    unverified: {
      ageMin: "The criteria give only an upper age limit.",
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific brain metastasis rule.",
    },
    sources: [
      registry("NCT00002516", "inclusion", ["ageMax"], "PATIENT CHARACTERISTICS: Age: Not over 35"),
    ],
  },
  {
    cohortId: "bone-sarcoma-interval", nctId: "NCT00006734",
    ageMax: 50, cns: "excluded",
    enrolled: {},
    notes: {
      ageMax: "The age limit applies at diagnosis.",
    },
    unverified: {
      ageMin: "The criteria give only an upper age limit.",
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      renalMinCrCl: "Isotope filtration rate can satisfy the threshold instead of creatinine clearance.",
      lvefMin: "Shortening fraction is an alternative to radionuclide ejection fraction.",
    },
    sources: [
      registry("NCT00006734", "inclusion", ["ageMax"], "50 and under at diagnosis"),
      registry("NCT00006734", "inclusion", ["cns"], "No CNS involvement"),
      registry("NCT00006734", "inclusion", ["unverified.renalMinCrCl"], "Creatinine normal for age"),
      registry("NCT00006734", "inclusion", ["unverified.renalMinCrCl"], "Creatinine clearance or isotope glomerular filtration rate at least 75 mL/min"),
      registry("NCT00006734", "inclusion", ["unverified.lvefMin"], "Shortening fraction at least 28% by echocardiography OR"),
      registry("NCT00006734", "inclusion", ["unverified.lvefMin"], "Ejection fraction at least 55% by radionuclide angiogram"),
    ],
  },
  {
    cohortId: "sts-trab", nctId: "NCT01343277",
    ageMin: 15, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT01343277", "inclusion", ["ageMin"], "15 Years", "minimum age field"),
      registry("NCT01343277", "inclusion", ["ecogMax"], "ECOG Performance Status score of 0 or 1"),
      registry("NCT01343277", "exclusion", ["cns"], "Known central nervous system metastasis"),
    ],
  },
  {
    cohortId: "sts-eri", nctId: "NCT01327885",
    ageMin: 18, ecogMax: 2, cns: "excluded", renalMinCrCl: 50, renalMinCrClExclusive: true,
    enrolled: {},
    unverified: {
      qtcFMaxMs: "The registry does not name a correction formula.",
    },
    sources: [
      registry("NCT01327885", "inclusion", ["ageMin"], "13. Males or females aged greater than or equal to 18 years at the time of informed consent."),
      registry("NCT01327885", "inclusion", ["ecogMax"], "6. Eastern Cooperative Oncology Group, performance status of 0, 1 or 2."),
      registry("NCT01327885", "exclusion", ["cns"], "8. Subjects with known central nervous system metastases."),
      registry("NCT01327885", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "7. Adequate renal function defined as calculated creatinine clearance greater than 50 mL/min per the Cockroft and Gault formula."),
      registry("NCT01327885", "exclusion", ["unverified.qtcFMaxMs"], "7. Subjects with a high probability of Long QT Syndrome or QTc interval prolongation of more than or equal to 501 msec on at least two separate ECGs, following correction of any electrolyte imbalance."),
    ],
  },
  {
    cohortId: "sts-strass", nctId: "NCT01344018",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The registry calls for normal clearance without a number.",
    },
    sources: [
      registry("NCT01344018", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01344018", "inclusion", ["ecogMax"], "WHO performance status 0-2"),
      registry("NCT01344018", "inclusion", ["cns"], "No metastatic disease"),
      registry("NCT01344018", "inclusion", ["unverified.renalMinCrCl"], "Calculated creatinine clearance normal"),
    ],
  },
  {
    cohortId: "net-promid", nctId: "NCT00171873",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry uses Karnofsky performance status.",
      kpsMin: "The threshold is strictly above 60. An inclusive floor would admit a score of 60.",
      cns: "The registry gives no specific brain metastasis rule.",
    },
    sources: [
      registry("NCT00171873", "inclusion", ["ageMin"], "Age ≥ 18"),
      registry("NCT00171873", "inclusion", ["unverified.kpsMin"], "Karnofsky-index > 60"),
    ],
  },
  {
    cohortId: "net-netter2", nctId: "NCT03972488",
    kpsMin: 60, cns: "treated-stable-only", renalMinCrCl: 40, qtcFMaxMs: { male: 450, female: 470, exclusive: false },
    enrolled: {},
    unverified: {
      ageMin: "The minimum age field says 18. The criteria allow age 15 or older with weight over 40 kg.",
      ecogMax: "The registry uses Karnofsky performance status.",
      lvefMin: "The ejection fraction threshold applies only with a history of heart failure.",
    },
    sources: [
      registry("NCT03972488", "inclusion", ["unverified.ageMin"], "18 Years", "minimum age field"),
      registry("NCT03972488", "inclusion", ["unverified.ageMin"], "Patients ≥ 15 years of age and a body weight of > 40 kg at screening"),
      registry("NCT03972488", "inclusion", ["kpsMin"], "Karnofsky Performance Score (KPS) ≥ 60"),
      registry("NCT03972488", "exclusion", ["cns"], "Known brain metastases, unless these metastases have been treated and stabilized for at least 24 weeks, prior to screening in the study. Patients with a history of brain metastases must have a head CT or MRI with contrast to document stable disease prior to randomization in the study."),
      registry("NCT03972488", "exclusion", ["renalMinCrCl"], "Creatinine clearance < 40 mL/min calculated by the Cockroft Gault method"),
      registry("NCT03972488", "exclusion", ["unverified.lvefMin"], "Uncontrolled congestive heart failure (NYHA II, III, IV). Patients with history of congestive heart failure who do not violate this exclusion criterion will undergo an evaluation of their cardiac ejection fraction prior to randomization via echocardiography. The results from an earlier assessment (not exceeding 30 days prior to randomization) may substitute the evaluation at the discretion of the Investigator, if no clinical worsening is noted. The patient's measured cardiac ejection fraction in these patients must be ≥40% before randomization."),
      registry("NCT03972488", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QTcF > 470 msec for females and QTcF > 450 msec for males or congenital long QT syndrome"),
    ],
  },
  {
    cohortId: "net-radiant3", nctId: "NCT00510068",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives a range of 0 to 2 without naming the scale.",
      cns: "The registry gives no specific brain metastasis rule.",
    },
    sources: [
      registry("NCT00510068", "inclusion", ["ageMin"], "5. Adult male or female patients ≥ 18 years of age"),
      registry("NCT00510068", "inclusion", ["unverified.ecogMax"], "4. Performance Status 0-2 : Ability to be out of bed most of the time"),
    ],
  },
  {
    cohortId: "net-radiant4", nctId: "NCT01524783",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific brain metastasis rule.",
    },
    sources: [
      registry("NCT01524783", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01524783", "inclusion", ["ecogMax"], "WHO performance status ≤1"),
    ],
  },
  {
    cohortId: "net-sun", nctId: "NCT00428597",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific brain metastasis rule.",
    },
    sources: [
      registry("NCT00428597", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "ks-northfelt-itt", nctId: "NCT00002318",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific brain metastasis rule.",
    },
    sources: [
      registry("NCT00002318", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "ks-stewart-itt", nctId: "NCT00002105",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The exclusion covers CNS symptoms without specifying a brain metastasis policy.",
    },
    sources: [
      registry("NCT00002105", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00002105", "exclusion", ["unverified.cns"], "Confusion, disorientation, CNS symptoms, or peripheral neuropathy."),
    ],
  },
  {
    cohortId: "ks-cianfrocca-itt", nctId: "NCT00003350",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The registry gives no specific brain metastasis rule.",
    },
    sources: [
      registry("NCT00003350", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00003350", "inclusion", ["ecogMax"], "ECOG performance status 0-2"),
    ],
  },
  {
    cohortId: "ks-gill-itt", nctId: "NCT00002093",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
      cns: "The registry gives no specific brain metastasis rule.",
    },
    sources: [
      registry("NCT00002093", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "um-coms", nctId: "NCT00000124",
    ageMin: 21, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT00000124", "inclusion", ["ageMin", "cns"], "Men and women eligible for the study must be age 21 or older, have primary choroidal melanoma in only one eye, and have no evidence of metastatic disease. Accurate estimation of tumor thickness by echography must also be possible."),
    ],
  },
  {
    cohortId: "acc-galacctic-itt", nctId: "NCT00924989",
    ageMin: 18, ecogMax: 2, qtcFMaxMs: { male: 450, female: 450, exclusive: false },
    enrolled: {},
    unverified: {
      cns: "The exclusion depends on symptoms, stability, steroid use, risk and recent radiation. It does not map to a single category.",
    },
    sources: [
      registry("NCT00924989", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00924989", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) <= 2"),
      registry("NCT00924989", "exclusion", ["unverified.cns"], "Symptomatic brain metastases that are not stable, require steroids, are potentially life threatening, or that have required radiation within 28 days prior to randomization."),
      registry("NCT00924989", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Significant cardiac diseases includes second/third degree heart block; clinically significant ischemic heart disease; mean QTcF interval > 450 msec at screening;"),
    ],
  },
];
