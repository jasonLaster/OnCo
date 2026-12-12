import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

/** Initial entry criteria from ClinicalTrials.gov v2. M0 rules concern disease at entry.
 * List markers and Markdown escapes removed. A treatment-phase limit does not apply to surveillance. */
export const envelopesWave24GuMelHnscc: Wave16Envelope[] = [
  {
    cohortId: "rtog0815-itt", nctId: "NCT00936390",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    notes: {
      ecogMax: "The registry uses the Zubrod performance scale.",
    },
    unverified: {
      cns: "The bone scan rule concerns bone metastases only. The registry gives no separate brain metastasis rule.",
    },
    sources: [
      registry("NCT00936390", "inclusion", ["ageMin"], "Age ≥ 18"),
      registry("NCT00936390", "inclusion", ["ecogMax"], "Zubrod Performance Status 0-1"),
      registry("NCT00936390", "inclusion", ["unverified.cns"], "No evidence of bone metastases (M0) on bone scan within 60 days prior to registration."),
    ],
  },
  {
    cohortId: "eortc22961-itt", nctId: "NCT00003026",
    ecogMax: 2, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The registry allows any age and gives no numeric minimum.",
    },
    sources: [
      registry("NCT00003026", "inclusion", ["ecogMax"], "WHO 0-2"),
      registry("NCT00003026", "inclusion", ["cns"], "No distant metastases"),
      registry("NCT00003026", "inclusion", ["unverified.ageMin"], "Any age"),
    ],
  },
  {
    cohortId: "enzamet-itt", nctId: "NCT02446405",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 30, renalMinCrClExclusive: true,
    enrolled: {},
    notes: {
      ecogMax: "A score of 2 qualified only if metastatic prostate cancer caused the decline.",
    },
    unverified: {
      cns: "The registry summary gives no rule for brain metastases.",
    },
    sources: [
      registry("NCT02446405", "inclusion", ["ageMin"], "Male aged 18 or older with metastatic adenocarcinoma of the prostate"),
      registry("NCT02446405", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0-2. Patients with performance status 2 are only eligible if the decline in performance status is due to metastatic prostate cancer."),
      registry("NCT02446405", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "Adequate renal function: calculated creatinine clearance > 30 ml/min (Cockcroft-Gault)"),
    ],
  },
  {
    cohortId: "wave9h-ev303-itt", nctId: "NCT03924895",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The clearance range was one way to establish cisplatin ineligibility. People who declined cisplatin could also enter.",
    },
    sources: [
      registry("NCT03924895", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03924895", "inclusion", ["ecogMax"], "ECOG performance status of 0, 1, or 2"),
      registry("NCT03924895", "inclusion", ["cns"], "Clinically nonmetastatic bladder cancer determined by imaging"),
      registry("NCT03924895", "inclusion", ["unverified.renalMinCrCl"], "Ineligible for treatment with cisplatin, as defined by meeting at least one of the following criteria OR be eligible for treatment with cisplatin but decline treatment with cisplatin-based chemotherapy:"),
      registry("NCT03924895", "inclusion", ["unverified.renalMinCrCl"], "Impaired renal function with measured or calculated creatinine clearance (CrCl) 30 to 59 mL/min (calculated by Cockcroft-Gault method, Modification of Diet of Renal Disease [MDRD] equations, or measured by 24-hour urine collection)"),
    ],
  },
  {
    cohortId: "uro-im011-enrolled", nctId: "NCT04660344",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The ECOG limit applies only to the later treatment phase. No limit is given for surveillance.",
    },
    sources: [
      registry("NCT04660344", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04660344", "inclusion", ["cns"], "Absence of residual disease and absence of metastasis, as confirmed by a negative baseline computed tomography (CT) or magnetic resonance imaging (MRI) scan of the pelvis, abdomen, and chest no more than 4 weeks prior to enrollment"),
      registry("NCT04660344", "inclusion", ["unverified.ecogMax"], "Additional Inclusion Criteria for the Treatment Phase:"),
      registry("NCT04660344", "inclusion", ["unverified.ecogMax"], "Eastern cooperative oncology group (ECOG) performance status of ≤ 2"),
    ],
  },
  {
    cohortId: "uro-cm901", nctId: "NCT03036098",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The registry summary gives no rule for brain metastases.",
    },
    sources: [
      registry("NCT03036098", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03036098", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1"),
    ],
  },
  {
    cohortId: "tgct-te19-itt", nctId: "NCT00003014",
    ageMin: 16, cns: "excluded",
    enrolled: {},
    unverified: {
      renalMinCrCl: "The registry limits serum creatinine without giving a clearance threshold.",
      ecogMax: "The registry gives no ECOG or WHO performance status limit.",
    },
    sources: [
      registry("NCT00003014", "inclusion", ["ageMin"], "Age: 16 and over"),
      registry("NCT00003014", "inclusion", ["cns"], "Histologically confirmed stage I seminomatous germ cell tumor of the testis"),
      registry("NCT00003014", "inclusion", ["unverified.ecogMax"], "Performance status: Not specified"),
      registry("NCT00003014", "inclusion", ["unverified.renalMinCrCl"], "Renal: Creatinine less than 1.4 mg/dL"),
    ],
  },
  {
    cohortId: "tgct-111", nctId: "NCT01726374",
    ageMin: 16, cns: "excluded", renalMinCrCl: 50, renalMinCrClExclusive: true,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance status limit.",
    },
    sources: [
      registry("NCT01726374", "inclusion", ["ageMin"], "Men aged 16 years or over"),
      registry("NCT01726374", "inclusion", ["cns"], "Clinical stage 1 patients (normal AFP and HCG, or optimum marker decline approaching normal levels after orchidectomy AND no evidence of metastases on CT of chest, abdomen and pelvis)"),
      registry("NCT01726374", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive"], "Creatinine clearance > 50 ml/min"),
    ],
  },
  {
    cohortId: "checkmate-238-itt", nctId: "NCT02388906",
    ageMin: 15,
    enrolled: {},
    notes: {
      ageMin: "Sites that could not enrol minors required age 18 or older.",
    },
    unverified: {
      cns: "The registry excludes a history of carcinomatosis meningitis but gives no rule for resected brain metastases.",
      ecogMax: "The registry gives no ECOG or WHO performance status limit.",
    },
    sources: [
      registry("NCT02388906", "inclusion", ["ageMin"], "At least 15 years of age Except: where local regulations and/or institutional policies do not allow for subjects < 18 years of age (pediatric population) to participate. For those sites, the eligible subject population is ≥ 18 years of age"),
      registry("NCT02388906", "exclusion", ["unverified.cns"], "History of carcinomatosis meningitis"),
    ],
  },
  {
    cohortId: "keynote-716-itt", nctId: "NCT03553836",
    ageMin: 12, ecogMax: 1, cns: "excluded", kpsMin: 50,
    enrolled: {},
    notes: {
      ecogMax: "The protocol also allows Lansky scores of at least 50 through age 16 and Karnofsky scores of at least 50 above 16 and below 18.",
      kpsMin: "The Karnofsky alternative applies only above age 16 and below 18.",
    },
    sources: [
      registry("NCT03553836", "inclusion", ["ageMin"], "12 Years", "minimum age field"),
      registry("NCT03553836", "inclusion", ["ecogMax", "kpsMin"], "Has a performance status of 0 or 1 on the Eastern Cooperative Oncology Group (ECOG) Performance Scale or Lansky Play-Performance Scale (LPS) score ≥50 for participants ≤16 years old, or a Karnofsky Performance Scale (KPS) score ≥50 for participants >16 and <18 years old"),
      registry("NCT03553836", "inclusion", ["cns"], "Has no evidence of metastatic disease on imaging as determined by investigator"),
    ],
  },
  {
    cohortId: "hn-extreme", nctId: "NCT00122460",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance status limit.",
      cns: "The registry summary gives no rule for brain metastases.",
    },
    sources: [
      registry("NCT00122460", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "hn-rtog1016", nctId: "NCT01302834",
    ageMin: 18, ecogMax: 1, cns: "excluded", renalMinCrCl: 50, renalSerumCreatinineAlternative: "serum creatinine below 1.5 mg/dl within 2 weeks before registration",
    enrolled: {},
    notes: {
      ecogMax: "The registry uses the Zubrod performance scale.",
    },
    sources: [
      registry("NCT01302834", "inclusion", ["ageMin"], "Age ≥ 18;"),
      registry("NCT01302834", "inclusion", ["ecogMax"], "Zubrod Performance Status 0-1 within 2 weeks prior to registration"),
      registry("NCT01302834", "exclusion", ["cns"], "Distant metastasis or adenopathy below the clavicles;"),
      registry("NCT01302834", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine < 1.5 mg/dl within 2 weeks prior to registration or creatinine clearance (CCr) ≥ 50 ml/min within 2 weeks prior to registration determined by 24-hour collection or estimated by Cockcroft-Gault formula:"),
    ],
  },
  {
    cohortId: "hn-escalate", nctId: "NCT01874171",
    ecogMax: 2, cns: "excluded", renalMinCrCl: 60,
    enrolled: {},
    unverified: {
      ageMin: "The inclusion text requires age over 18, while the minimum age field includes 18.",
    },
    sources: [
      registry("NCT01874171", "inclusion", ["ecogMax"], "Medically fit (ECOG 0, 1 or 2)"),
      registry("NCT01874171", "exclusion", ["cns"], "Distant metastasis (i.e. AJCC TNM stage IVc disease)"),
      registry("NCT01874171", "inclusion", ["unverified.ageMin"], "18 Years", "minimum age field"),
      registry("NCT01874171", "inclusion", ["unverified.ageMin"], "Age > 18 years"),
      registry("NCT01874171", "exclusion", ["renalMinCrCl"], "Inadequate renal, haematological or liver functions [Absolute neutrophil count <1,500/mm3; platelet count <100,000/mm3; WBC <3,000/mm3; haemoglobin <9 g/dL. [Haemoglobin correction by transfusion permitted.] Bilirubin > 1.5 times upper limit of normal (ULN); alkaline phosphatase > 2.5 times ULN; AST and ALT > 2.5 times ULN. Creatinine > 1.5 mg/dL; Creatinine clearance < 60 mL/min]"),
    ],
  },
  {
    cohortId: "hn-k689", nctId: "NCT03765918",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT03765918", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03765918", "inclusion", ["ecogMax"], "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 performed within 10 days of randomization"),
      registry("NCT03765918", "exclusion", ["cns"], "Has radiographically detectable (even if asymptomatic and/or previously treated) central nervous system metastases and/or carcinomatous meningitis"),
    ],
  },
  {
    cohortId: "npc-gem2011-itt", nctId: "NCT01528618",
    ecogMax: 1, cns: "excluded",
    enrolled: {},
    unverified: {
      ageMin: "The inclusion text says older than 18, while the minimum age field includes 18.",
    },
    sources: [
      registry("NCT01528618", "inclusion", ["ecogMax"], "Performance status: 0-1(ECOG)"),
      registry("NCT01528618", "exclusion", ["cns"], "Patient with central nervous system metastasis"),
      registry("NCT01528618", "inclusion", ["unverified.ageMin"], "18 Years", "minimum age field"),
      registry("NCT01528618", "inclusion", ["unverified.ageMin"], "Elder than 18 years old are inclusive"),
    ],
  },
  {
    cohortId: "npc-kn122-itt", nctId: "NCT02611960",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "Active brain metastases were excluded. The summary gives no conditions for treated disease.",
    },
    sources: [
      registry("NCT02611960", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02611960", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT02611960", "exclusion", ["unverified.cns"], "Active central nervous system metastases and/or carcinomatous meningitis"),
    ],
  },
  {
    cohortId: "thy-estimabl2", nctId: "NCT01837745",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives a performance score without naming the scale.",
    },
    sources: [
      registry("NCT01837745", "inclusion", ["ageMin"], "Age >=18 years"),
      registry("NCT01837745", "exclusion", ["cns"], "Patient with known distant metastasis"),
      registry("NCT01837745", "inclusion", ["unverified.ecogMax"], "Performance status of 0 or 1"),
    ],
  },
  {
    cohortId: "thy-ion", nctId: "NCT01398085",
    ageMin: 16, ecogMax: 2, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "Both staging editions excluded distant metastases (M1).",
    },
    sources: [
      registry("NCT01398085", "inclusion", ["ageMin"], "Aged 16 or over"),
      registry("NCT01398085", "inclusion", ["ecogMax"], "WHO performance status 0 - 2, self-caring"),
      registry("NCT01398085", "exclusion", ["cns"], "M1"),
    ],
  },
  {
    cohortId: "thy-hilo", nctId: "NCT00415233",
    ageMin: 16, ageMax: 80, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT00415233", "inclusion", ["ageMin"], "16 Years", "minimum age field"),
      registry("NCT00415233", "inclusion", ["ageMax"], "80 Years", "maximum age field"),
      registry("NCT00415233", "inclusion", ["ecogMax"], "WHO performance status 0-2"),
      registry("NCT00415233", "inclusion", ["cns"], "T1-T3, Nx, N0, N1, M0 disease"),
    ],
  },
  {
    cohortId: "thy-decision", nctId: "NCT00984282",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance status limit.",
      cns: "The registry summary gives no rule for brain metastases.",
    },
    sources: [
      registry("NCT00984282", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "thy-cosmic-extended", nctId: "NCT03690388",
    ageMin: 16, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      cns: "The registry requires adequate treatment but gives no stability interval.",
    },
    sources: [
      registry("NCT03690388", "inclusion", ["ageMin"], "16 Years", "minimum age field"),
      registry("NCT03690388", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) of 0 or 1"),
      registry("NCT03690388", "exclusion", ["cns"], "Known brain metastases or cranial epidural disease unless adequately treated"),
    ],
  },
  {
    cohortId: "thy-exam", nctId: "NCT00704730",
    ageMin: 18, ecogMax: 2, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      cns: "Radiotherapy had to end at least 4 weeks before randomisation, with stability off steroids and anticonvulsants for at least 10 days.",
    },
    sources: [
      registry("NCT00704730", "inclusion", ["ageMin"], "The subject is at least 18 years old."),
      registry("NCT00704730", "inclusion", ["ecogMax"], "The subject has an ECOG (Eastern Cooperative Oncology Group) performance status ≤ 2."),
      registry("NCT00704730", "exclusion", ["cns"], "The subject has brain metastases or spinal cord compression, unless completed radiation therapy ≥ 4 weeks prior to randomization and stable without steroid and without anti-convulsant treatment for ≥ 10 days."),
    ],
  },
  {
    cohortId: "thy-zeta", nctId: "NCT00410761",
    ageMin: 18, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      cns: "Treatment had to precede the first dose by at least 4 weeks, with stability off steroids for 10 days.",
    },
    unverified: {
      ecogMax: "The registry gives no ECOG or WHO performance status limit.",
    },
    sources: [
      registry("NCT00410761", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00410761", "exclusion", ["cns"], "Brain metastases or spinal cord compression, unless treated at least 4 weeks before first dose and stable without steroid treatment for 10 days"),
    ],
  },
];
