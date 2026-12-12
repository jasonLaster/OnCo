import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

// ClinicalTrials.gov v2, checked 2026-12-12. Ages are completed years. Omit
// form ceilings of 99 or 130 and preserve conditional criteria in the quotes.
// Stage alone rules out brain metastases only where disease must be localized.
export const envelopesWave24ThoracicBreastGynae: Wave16Envelope[] = [
  {
    cohortId: "sclc-convert-all", nctId: "NCT00433563",
    ageMin: 18, cns: "excluded", enrolled: {},
    unverified: {
      ecogMax: "ECOG 2 required investigator approval for potentially reversible symptoms from bulky or obstructive disease. A single ceiling loses that condition.",
      renalMinCrCl: "Low calculated clearance prompted EDTA testing. The registry gives no final threshold for that route.",
    },
    sources: [
      registry("NCT00433563", "inclusion", ["ageMin"], "Either sex, age ≥18 years"),
      registry("NCT00433563", "inclusion", ["cns"], "Limited stage disease (Veterans Administration Lung Cancer Study Group) ie patients whose disease can be encompassed within a radical radiation portal."),
      registry("NCT00433563", "inclusion", ["unverified.ecogMax"], "Performance status ECOG grade 0-1. Patients with PS 2 whose general condition is explained by obstructive/bulky disease likely to improve after the first cycle of chemotherapy can be included at the discretion of the local investigator. Patients with PS 2 as a result of comorbid conditions will be excluded."),
      registry("NCT00433563", "inclusion", ["unverified.renalMinCrCl"], "Normal serum creatinine and calculated creatinine clearance >50 ml/min. If calculated creatinine clearance is <50 ml/mn according to the Cockroft and Gault formula, an EDTA clearance should be performed"),
    ],
  },
  {
    cohortId: "sclc-imforte-induction", nctId: "NCT05091567",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT05091567", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT05091567", "inclusion", ["ecogMax"], "ECOG PS of 0 or 1"),
      registry("NCT05091567", "exclusion", ["cns"], "Presence or history of CNS metastases"),
    ],
  },
  {
    cohortId: "sclc-slotman", nctId: "NCT00016211",
    ageMin: 18, ageMax: 75, ecogMax: 2, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT00016211", "inclusion", ["ageMin", "ageMax"], "18 to 75"),
      registry("NCT00016211", "inclusion", ["ecogMax"], "WHO 0-2"),
      registry("NCT00016211", "inclusion", ["cns"], "No brain or leptomeningeal metastases"),
    ],
  },
  {
    cohortId: "sclc-dellphi304", nctId: "NCT05740566",
    ageMin: 18, ecogMax: 1, cns: "asymptomatic-allowed", enrolled: {},
    notes: {
      ageMin: "The local age of adulthood applies where higher.",
      cns: "The registry mentions exceptions for symptomatic disease without specifying them.",
    },
    sources: [
      registry("NCT05740566", "inclusion", ["ageMin"], "Age ≥ 18 years (or legal adult age within country, whichever is older) at the time of signing the informed consent."),
      registry("NCT05740566", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) PS of 0 or 1."),
      registry("NCT05740566", "exclusion", ["cns"], "Symptomatic central nervous system (CNS) metastases with exceptions defined in the protocol."),
      registry("NCT05740566", "exclusion", ["cns"], "Diagnosis or evidence of leptomeningeal disease."),
    ],
  },
  {
    cohortId: "meso-maps", nctId: "NCT00651456",
    ageMin: 18, ageMax: 75, ecogMax: 2, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT00651456", "inclusion", ["ageMin"], "At least 18 years of age, less than 76 years of age"),
      registry("NCT00651456", "inclusion", ["ageMax"], "75 Years", "maximum age field"),
      registry("NCT00651456", "inclusion", ["ecogMax"], "ECOG Performance status 0-2"),
      registry("NCT00651456", "exclusion", ["cns"], "Brain metastasis"),
    ],
  },
  {
    cohortId: "meso-mars", nctId: "NCT02040272",
    ageMin: 16, cns: "excluded", enrolled: {},
    unverified: {
      ecogMax: "The exclusion starts at ECOG 2. Its upper eligible score is not stated directly.",
      lvefMin: "The ejection fraction criterion applied only if an echocardiogram was performed.",
    },
    sources: [
      registry("NCT02040272", "inclusion", ["ageMin"], "16 years of age or over"),
      registry("NCT02040272", "inclusion", ["cns"], "Disease confined to one hemi-thorax based on CT assessment"),
      registry("NCT02040272", "exclusion", ["unverified.ecogMax"], "Severe shortness of breath (this is defined as an Eastern Cooperative Oncology Group (ECOG) status ≥ 2, or if lung function tests are performed: pre-operative forced expiratory volume after one second (FEV1) or transfer factor of the lung for carbon monoxide (TLco) less than 20%)"),
      registry("NCT02040272", "exclusion", ["unverified.lvefMin"], "Severe heart failure (this is defined as NYHA III or IV or if an echocardiogram is performed an ejection fraction less than 30%)"),
    ],
  },
  {
    cohortId: "meso-beat", nctId: "NCT03762018",
    ecogMax: 1, enrolled: {},
    notes: { ecogMax: "The registry gives the range. The trial report identifies the performance scale as ECOG." },
    unverified: {
      ageMin: "The criteria require age above 18 while the registry minimum is 18.",
      cns: "The registry does not specify a brain metastasis policy.",
    },
    sources: [
      registry("NCT03762018", "inclusion", ["unverified.ageMin"], "18 Years", "minimum age field"),
      registry("NCT03762018", "inclusion", ["unverified.ageMin"], "Age >18 years"),
      registry("NCT03762018", "inclusion", ["ecogMax"], "Performance Status 0-1"),
      {
        supports: ["notes.ecogMax"], checkedOn: "2026-12-12",
        label: "BEAT-meso, abstract, Results", url: "https://pubmed.ncbi.nlm.nih.gov/39814199/",
        text: "Sixty-five percent had an Eastern Cooperative Oncology Group (ECOG) performance status of 1 and 78% had epithelioid histology.",
      },
    ],
  },
  {
    cohortId: "meso-vog", nctId: "NCT00005636",
    ageMin: 18, cns: "excluded", enrolled: {},
    kpsMin: 70,
    renalMinCrCl: 45,
    unverified: {
      ecogMax: "The trial used the Karnofsky scale.",
    },
    sources: [
      registry("NCT00005636", "inclusion", ["ageMin"], "Age: 18 and over"),
      registry("NCT00005636", "inclusion", ["cns"], "No brain metastases"),
      registry("NCT00005636", "inclusion", ["kpsMin"], "Performance status: Karnofsky 70-100%"),
      registry("NCT00005636", "inclusion", ["renalMinCrCl"], "Renal: Creatinine clearance at least 45 mL/min"),
    ],
  },
  {
    cohortId: "meso-confirm", nctId: "NCT03063450",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only", enrolled: {},
    renalMinCrCl: 50,
    renalMinCrClExclusive: true,
    renalSerumCreatinineAlternative: "Serum creatinine of ≤ 1.5 X ULN",
    sources: [
      registry("NCT03063450", "inclusion", ["ageMin"], "Age ≥18 years"),
      registry("NCT03063450", "inclusion", ["ecogMax"], "ECOG PS 0-1"),
      registry("NCT03063450", "exclusion", ["cns"], "Patients with untreated, symptomatic CNS metastases are excluded. Participants are eligible if CNS metastases are adequately treated and participants are neurologically returned to baseline (except for residual signs or symptoms related to the CNS treatment) for at least 2 weeks prior to treatment assignment. In addition, participants must be either off corticosteroids, or on a stable or decreasing dose of <=10 mg daily prednisone (or equivalent) for at least 2 weeks prior to treatment."),
      registry("NCT03063450", "exclusion", ["cns"], "Patients with carcinomatous meningitis are excluded."),
      registry("NCT03063450", "inclusion", ["renalMinCrCl", "renalMinCrClExclusive", "renalSerumCreatinineAlternative"], "Serum creatinine of ≤ 1.5 X ULN or creatinine clearance (CrCl) > 50 mL/minute (using Cockcroft/Gault formula)"),
    ],
  },
  {
    cohortId: "siii-five-all", nctId: "NCT03706690",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT03706690", "inclusion", ["ageMin"], "Age≥18 years"),
      registry("NCT03706690", "inclusion", ["ecogMax"], "World Health Organization (WHO) PS of 0 or 1;"),
      registry("NCT03706690", "inclusion", ["cns"], "Documented NSCLC and present with locally advanced, unresectable (Stage III) disease;"),
    ],
  },
  {
    cohortId: "siii-gem", nctId: "NCT03728556",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    qtcFMaxMs: { male: 480, female: 480, exclusive: false },
    sources: [
      registry("NCT03728556", "inclusion", ["ageMin"], "≥ 18 years of age on the day of signing ICF."),
      registry("NCT03728556", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group(ECOG) Perfomance Status (PS) of 0 or 1."),
      registry("NCT03728556", "inclusion", ["cns"], "Have histologically confirmed locally advanced/unresectable stage III non-small cell lung cancer."),
      registry("NCT03728556", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "QTc interval > 480 msec on the screening electrocardiogram (ECG) (as calculated by Fridericia formula)."),
    ],
  },
  {
    cohortId: "bsurg-amaros", nctId: "NCT00014612",
    cns: "excluded", enrolled: {},
    unverified: {
      ageMin: "The registry allows any age.",
      ecogMax: "The registry does not specify an ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT00014612", "inclusion", ["cns"], "No metastatic disease"),
      registry("NCT00014612", "inclusion", ["unverified.ageMin"], "Any age"),
    ],
  },
  {
    cohortId: "bsurg-z0011", nctId: "NCT00003855",
    ageMin: 18, cns: "excluded", enrolled: {},
    unverified: {
      ecogMax: "The registry prints =2, which does not establish an inclusive range from 0 to 2.",
    },
    sources: [
      registry("NCT00003855", "inclusion", ["ageMin"], "Patient must be at least 18 years of age."),
      registry("NCT00003855", "inclusion", ["cns"], "Patient's clinical stage must be documented as tumor size less than 5 cm, with no palpable nodes and no evidence of metastatic disease (T1 or T2 N0 M0; see appendices for staging criteria) and the tumor documented as amenable to lumpectomy."),
      registry("NCT00003855", "inclusion", ["unverified.ecogMax"], "Patient must have ECOG/Zubrod status =2, as documented in patient's medical record."),
    ],
  },
  {
    cohortId: "axrt-b51", nctId: "NCT01872975",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT01872975", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01872975", "inclusion", ["ecogMax"], "The patient must have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT01872975", "exclusion", ["cns"], "Definitive clinical or radiologic evidence of metastatic disease"),
    ],
  },
  {
    cohortId: "brt-eortc", nctId: "NCT02295033",
    ageMax: 70, ecogMax: 2, cns: "excluded", enrolled: {},
    unverified: {
      ageMin: "The registry gives only an upper age limit.",
    },
    sources: [
      registry("NCT02295033", "inclusion", ["ageMax"], "70 Years", "maximum age field"),
      registry("NCT02295033", "exclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance scale more than 2"),
      registry("NCT02295033", "inclusion", ["cns"], "Histologically documented invasive adenocarcinoma (any subtype) of the breast with clinical stage T1-2 (0-5 cm) and pathologic stage N0-1, M0 disease"),
    ],
  },
  {
    cohortId: "sysucc-001-capecitabine-arm", nctId: "NCT01112826",
    ageMin: 18, ageMax: 70, cns: "excluded", enrolled: {},
    unverified: {
      ecogMax: "The registry does not specify an ECOG or WHO performance limit.",
    },
    sources: [
      registry("NCT01112826", "inclusion", ["ageMin"], "Patients must be >=18 years of age;"),
      registry("NCT01112826", "inclusion", ["ageMax"], "70 Years", "maximum age field"),
      registry("NCT01112826", "inclusion", ["cns"], "Chest, abdominal, bone imaging performed with 3 months prior to randomization must not reveal the presence of distant spread;"),
    ],
  },
  {
    cohortId: "geicam-ciboma-adjuvant", nctId: "NCT00130533",
    ageMin: 18, ageMax: 70, cns: "excluded", enrolled: {},
    kpsMin: 80,
    renalMinCrCl: 60,
    unverified: {
      ecogMax: "The trial used the Karnofsky scale.",
    },
    sources: [
      registry("NCT00130533", "inclusion", ["ageMin", "ageMax"], "Age >= 18 and <= 70 years old."),
      registry("NCT00130533", "inclusion", ["cns"], "Patients must not present evidence of metastatic disease."),
      registry("NCT00130533", "inclusion", ["kpsMin"], "Performance status (Karnofsky index) >= 80."),
      registry("NCT00130533", "inclusion", ["renalMinCrCl"], "creatinine <= 175 µmol/l (2 mg/dl)."),
      registry("NCT00130533", "inclusion", ["renalMinCrCl"], "creatinine clearance >= 60 ml/min."),
    ],
  },
  {
    cohortId: "brightness-itt", nctId: "NCT02032277",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT02032277", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02032277", "inclusion", ["ecogMax"], "ECOG Performance status of 0 to 1."),
      registry("NCT02032277", "inclusion", ["cns"], "Histologically confirmed invasive breast cancer by core needle or incisional biopsy (excisional biopsy is not allowed). Clinical stage T2-3 N0-2 or T1 N1-2 by physical exam or radiologic studies."),
      {
        supports: ["cns"], checkedOn: "2026-12-12",
        label: "PubMed 29501363, abstract, Methods", url: "https://pubmed.ncbi.nlm.nih.gov/29501363/",
        text: "Patients aged 18 years and older with previously untreated histologically or cytologically confirmed clinical stage II-III triple-negative breast cancer, who were candidates for potentially curative surgery and had an Eastern Cooperative Oncology Group performance status of 0 or 1,",
      },
    ],
  },
  {
    cohortId: "geparsixto-tnbc", nctId: "NCT01426880",
    ageMin: 18, cns: "excluded", enrolled: {},
    kpsMin: 80,
    lvefMin: 55,
    lvefMinExclusive: true,
    unverified: {
      ecogMax: "The trial used the Karnofsky scale.",
      renalMinCrCl: "The clearance threshold applies only within a specified serum creatinine range.",
    },
    sources: [
      registry("NCT01426880", "inclusion", ["ageMin"], "Age ≥ 18 years."),
      registry("NCT01426880", "inclusion", ["kpsMin"], "Karnofsky Performance status index ≥ 80%."),
      registry("NCT01426880", "inclusion", ["lvefMin", "lvefMinExclusive"], "Normal cardiac function must be confirmed by ECG and cardiac ultrasound (LVEF or shortening fraction) within 3 months prior to randomization. LVEF must be above 55%."),
      registry("NCT01426880", "inclusion", ["unverified.renalMinCrCl"], "Proteinuria: Urine dipstick for proteinuria < 2+. Patients discovered to have ≥ 2+ proteinuria on dipstick urinalysis should undergo a 24-hour urine collection and must demonstrate ≤ 1 g of protein in 24 hours. If creatinine is between 140 - 175 umol/L (1.6-2.0 mg/dL), the creatinine clearance (calculated or measured) should be ≥ 45 mL/min."),
      {
        supports: ["cns"], checkedOn: "2026-12-12",
        label: "PubMed 24794243, abstract, Methods", url: "https://pubmed.ncbi.nlm.nih.gov/24794243/",
        text: "Patients with previously untreated, non-metastatic, stage II-III, triple-negative breast cancer and HER2-positive breast cancer were enrolled.",
      },
    ],
  },
  {
    cohortId: "mher2-db12-brain", nctId: "NCT04739761",
    ageMin: 18, ecogMax: 1, cns: "required", enrolled: {},
    lvefMin: 50,
    notes: {
      cns: "Only the cohort with brain metastases is described here. Neurological stability and the lesion restrictions still applied.",
    },
    sources: [
      registry("NCT04739761", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04739761", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance status 0-1"),
      registry("NCT04739761", "inclusion", ["cns"], "Progression-free Survival (PFS) Rate at 12 Months in Cohort 2 (Participants With Brain Metastasis at Baseline)", "primary outcome, cohort 2"),
      registry("NCT04739761", "inclusion", ["cns"], "Participant must have either: no evidence of BM, or untreated BM on screening contrast brain magnetic resonance imaging/ computed tomography (MRI/CT) scan, not needing immediate local therapy or previously-treated stable or progressing BM"),
      registry("NCT04739761", "inclusion", ["cns"], "Participants with BMs must be neurologically stable"),
      registry("NCT04739761", "exclusion", ["cns"], "Known or suspected leptomeningeal disease"),
      registry("NCT04739761", "exclusion", ["cns"], "Based on screening contrast brain MRI/CT scan, participants must not have any of the following: any untreated brain lesions > 2.0 cm in size; ongoing use of systemic corticosteroids for control of symptoms of BMs; any brain lesion thought to require immediate local therapy; have poorly controlled (> 1/week) generalized or complex partial seizures, or manifest neurologic progression due to BMs not withstanding CNS-directed therapy"),
      registry("NCT04739761", "inclusion", ["lvefMin"], "Left ventricular ejection fraction ≥ 50% within 28 days before enrollment"),
    ],
  },
  {
    cohortId: "penelope-b-itt", nctId: "NCT01864746",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    renalMinCrCl: 60,
    unverified: {
      qtcFMaxMs: "The registry does not name the QT correction formula.",
    },
    sources: [
      registry("NCT01864746", "inclusion", ["ageMin"], "Age at diagnosis at least 18 years."),
      registry("NCT01864746", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1."),
      registry("NCT01864746", "inclusion", ["cns"], "No clinical evidence for locoregional or distant relapse during or after preoperative chemotherapy. Local progression during chemotherapy is not an exclusion criterion."),
      registry("NCT01864746", "exclusion", ["renalMinCrCl"], "Inadequate organ function immediate prior to randomization including: Hemoglobin <10g/dL (100g/L); ANC < 2000/mm³ (< 2.0 x 109/L); Platelets <100,000/mm³ (< 100 x 109/L); AST or ALT >1.5 x upper limit of normal (ULN); alkaline phosphatase > 2.5 x ULN, total serum bilirubin > 1.25 x ULN; serum creatinine >1.25 x ULN or estimated creatinine clearance < 60 mL/min as calculated using the method standard for the institution; severe and relevant co-morbidity that would interact with the participation in the study"),
      registry("NCT01864746", "exclusion", ["unverified.qtcFMaxMs"], "QTc >480 msec"),
    ],
  },
  // The combined trial record also owns ICON7. This registration covers GOG-0218 only.
  {
    cohortId: "gog218-itt", nctId: "NCT00262847",
    ageMin: 18, cns: "excluded", enrolled: {},
    unverified: {
      ecogMax: "The registry specifies GOG performance status.",
    },
    sources: [
      registry("NCT00262847", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00262847", "exclusion", ["cns"], "Patients with history or evidence upon physical examination of central nervous system (CNS) disease, including primary brain tumor, seizures not controlled with standard medical therapy, any brain metastases, or history of cerebrovascular accident (CVA, stroke), transient ischemic attack (TIA) or subarachnoid hemorrhage within six months of the first date of treatment on this study"),
      registry("NCT00262847", "inclusion", ["unverified.ecogMax"], "Patients with a GOG Performance Status of 0, 1, or 2"),
    ],
  },
  {
    cohortId: "ovrec-rosella", nctId: "NCT05257408",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only", enrolled: {},
    unverified: {
      renalMinCrCl: "The registry indexes clearance to body surface area.",
    },
    sources: [
      registry("NCT05257408", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT05257408", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status 0 or 1."),
      registry("NCT05257408", "exclusion", ["cns"], "Has any untreated or symptomatic central nervous system (CNS) metastases."),
      registry("NCT05257408", "inclusion", ["unverified.renalMinCrCl"], "Has adequate organ function meeting the following laboratory-test criteria: Absolute neutrophil count (ANC) ≥1500 cells/mm^3, Platelet count ≥100,000/mm^3, Hemoglobin ≥9 g/dL, Aspartate aminotransferase (AST) or alanine aminotransferase (ALT) ≤2.5 × upper limit of normal (ULN), or ≤5 × ULN in context of liver metastases, Total bilirubin ≤1.5 × ULN, and Albumin ≥3 g/dL, and creatinine clearance >40 mL/min/1.73 m^2 (measured or estimated)."),
    ],
  },
  {
    cohortId: "ovrec-desktop3", nctId: "NCT01166737",
    ageMin: 18, ecogMax: 0, enrolled: {},
    unverified: {
      cns: "The registry excludes unresectable metastases without a separate brain metastasis rule.",
    },
    sources: [
      registry("NCT01166737", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01166737", "inclusion", ["ecogMax"], "Performance status ECOG 0"),
      registry("NCT01166737", "exclusion", ["unverified.cns"], "Radiological signs suggesting metastases not accessible to surgical removal (i.e. complete resection is deemed impossible)"),
    ],
  },
  {
    cohortId: "ovrec-solo2", nctId: "NCT01874353",
    ageMin: 18, ecogMax: 1, enrolled: {},
    unverified: {
      cns: "The registry does not specify a brain metastasis policy.",
    },
    sources: [
      registry("NCT01874353", "inclusion", ["ageMin"], "Patients must be ≥ 18 years of age."),
      {
        supports: ["ecogMax"], checkedOn: "2026-12-12",
        label: "PubMed 28754483, abstract, Methods", url: "https://pubmed.ncbi.nlm.nih.gov/28754483/",
        text: "Eligible patients were aged 18 years or older with an Eastern Cooperative Oncology Group performance status at baseline of 0-1 and histologically confirmed, relapsed, high-grade serous ovarian cancer or high-grade endometrioid cancer, including primary peritoneal or fallopian tube cancer.",
      },
    ],
  },
  {
    cohortId: "gyn-a18", nctId: "NCT04221945",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT04221945", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04221945", "inclusion", ["ecogMax"], "Has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 within 7 days prior to the first dose of study treatment"),
      registry("NCT04221945", "exclusion", ["cns"], "Has evidence of metastatic disease per RECIST 1.1 including lymph nodes above the first lumbar vertebra (L1) cephalad body, in the inguinal region"),
    ],
  },
  {
    cohortId: "gyn-interlace", nctId: "NCT01566240",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    unverified: {
      renalMinCrCl: "The protocol specifies GFR by measurement method. It gives no creatinine clearance threshold.",
    },
    sources: [
      registry("NCT01566240", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01566240", "inclusion", ["ecogMax"], "ECOG performance status 0 - 1"),
      registry("NCT01566240", "exclusion", ["cns"], "Evidence of distant metastasis i.e. any non-nodal metastasis beyond the pelvis"),
      registry("NCT01566240", "inclusion", ["unverified.renalMinCrCl"], "Adequate renal function, defined as a GFR ≥ 60 ml/min calculated using the Wright equation (or ≥ 50 ml/min for radioisotope GFR assessment)"),
    ],
  },
  {
    cohortId: "gyn-k775", nctId: "NCT03517449",
    ageMin: 18, ecogMax: 1, enrolled: {},
    unverified: {
      cns: "Unstable brain metastases were excluded. The registry does not say whether stable disease had to be treated.",
      qtcFMaxMs: "The registry does not name the QT correction formula.",
      lvefMin: "Each institution used its own normal range.",
    },
    sources: [
      registry("NCT03517449", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03517449", "inclusion", ["ecogMax"], "Has Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1 within 7 days of starting study treatment."),
      registry("NCT03517449", "exclusion", ["unverified.cns"], "Has unstable central nervous system (CNS) metastases."),
      registry("NCT03517449", "exclusion", ["unverified.qtcFMaxMs"], "Prolongation of corrected QT (QTc) interval to >480 milliseconds (ms)."),
      registry("NCT03517449", "exclusion", ["unverified.lvefMin"], "Left ventricular ejection fraction (LVEF) below the institutional normal range as determined by multigated acquisition scan (MUGA) or echocardiogram (ECHO)."),
    ],
  },
  {
    cohortId: "ovrec-aurelia", nctId: "NCT00976911",
    ageMin: 18, ecogMax: 2, enrolled: {},
    notes: {
      ecogMax: "The registry spells ECOG as EOCG.",
    },
    unverified: {
      cns: "The registry does not specify a brain metastasis policy.",
    },
    sources: [
      registry("NCT00976911", "inclusion", ["ageMin"], "female patients, >/=18 years of age"),
      registry("NCT00976911", "inclusion", ["ecogMax"], "EOCG performance status of 0-2"),
    ],
  },
];
