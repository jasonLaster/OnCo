import { enrolmentEnvelopesWave15 } from "./enrolment-envelopes-wave15";
import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

// Ten cohorts already carry the same registry criteria and, in some cases, published
// enrolment data. Rechecked against ClinicalTrials.gov v2 on 2026-12-12. Keep the
// observations in Wave 15 where percentages can be derived from cited counts.
// Only registry fields belong to this protocol update.
function rechecked(cohortId: string, nctId: string): Wave16Envelope {
  const row = enrolmentEnvelopesWave15.find(r => r.cohortId === cohortId && r.nctId === nctId);
  if (!row) throw new Error(`Missing thoracic protocol for ${cohortId} (${nctId})`);
  return {
    ...row,
    enrolled: {},
    notes: row.notes?.cns ? { cns: row.notes.cns } : undefined,
    sources: row.sources.filter(s => s.url === `https://clinicaltrials.gov/study/${nctId}`).map(s => s.label.endsWith(", minimum age field")
      ? registry(nctId, "inclusion", ["ageMin"], s.text, "minimum age field")
      : s),
  };
}

const flaura = rechecked("flaura-itt", "NCT02296125");

// Where entry requires nonmetastatic disease, that stage rules out brain metastases.
// Registry maximum-age form values are not stated as limits in the criteria.
export const envelopesWave23Thoracic: Wave16Envelope[] = [
  {
    cohortId: "adaura-itt", nctId: "NCT02511106",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT02511106", "inclusion", ["ageMin"], "Male or female, aged at least 18 years."),
      registry("NCT02511106", "inclusion", ["ecogMax"], "World Health Organization Performance Status of 0 to 1."),
      registry("NCT02511106", "inclusion", ["cns"], "Patients must be classified post-operatively as Stage IB, II or IIIA on the basis of pathologic criteria."),
      registry("NCT02511106", "inclusion", ["cns"], "MRI or CT scan of the brain must be done prior to surgery as it is considered standard of care."),
    ],
  },
  {
    cohortId: "wave9h-laura-itt", nctId: "NCT03521154",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT03521154", "inclusion", ["ageMin"], "Male or female aged at least 18 years."),
      registry("NCT03521154", "inclusion", ["ecogMax"], "World Health Organization (WHO) performance status of 0 or 1."),
      registry("NCT03521154", "inclusion", ["cns"], "Patients with histologically documented NSCLC of predominantly non-squamous Pathology who present with locally advanced, unresectable (Stage III) disease (according to Version 8 of the International Association for the Study of Lung Cancer [IASLC] Staging Manual in Thoracic Oncology)."),
    ],
  },
  {
    cohortId: "alina-itt", nctId: "NCT03456076",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT03456076", "inclusion", ["ageMin"], "Age ≥18 years"),
      registry("NCT03456076", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group Performance Status of Grade 0 or 1"),
      registry("NCT03456076", "inclusion", ["cns"], "Complete resection of histologically confirmed Stage IB (tumor ≥ 4 cm) to Stage IIIA (T2-3 N0, T1-3 N1, T1-3 N2, T4 N0-1) NSCLC as per Union Internationale Contre le Cancer / American Joint Committee on Cancer, 7th edition, with negative margins, at 4-12 weeks before enrollment"),
    ],
  },
  {
    cohortId: "impower010-itt", nctId: "NCT02486718",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT02486718", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02486718", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT02486718", "inclusion", ["cns"], "Histological or cytological diagnosis of Stage IB (tumors greater than or equal to [>/=] 4 centimeters [cm])-IIIA (T2-3 N0, T1-3 N1, T1-3 N2, T4 N0-1) NSCLC (per the Union Internationale Contre le Cancer staging system (UICC)/American Joint Committee on Cancer staging system (AJCC) staging system, 7th edition; Detterbeck et al. 2009)"),
    ],
  },
  {
    cohortId: "checkmate-816-concurrent", nctId: "NCT02998528",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT02998528", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02998528", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status of 0-1"),
      registry("NCT02998528", "inclusion", ["cns"], "Early stage IB-IIIA, operable non-small cell lung cancer, confirmed in tissue"),
    ],
  },
  {
    cohortId: "keynote-671-itt", nctId: "NCT03425643",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT03425643", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03425643", "inclusion", ["ecogMax"], "Have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1 within 10 days of randomization."),
      registry("NCT03425643", "inclusion", ["cns"], "Have previously untreated and pathologically confirmed resectable Stage II, IIIA, or IIIB (N2) NSCLC."),
    ],
  },
  {
    cohortId: "aegean-randomized", nctId: "NCT03800134",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT03800134", "inclusion", ["ageMin"], "Age ≥18 years"),
      registry("NCT03800134", "inclusion", ["ecogMax"], "World Health Organization (WHO)/ECOG PS of 0 or 1 at enrollment"),
      registry("NCT03800134", "exclusion", ["cns"], "Patients who have brain metastases or spinal cord compression"),
    ],
  },
  {
    cohortId: "wave9h-pacific-itt", nctId: "NCT02125461",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT02125461", "inclusion", ["ageMin"], "Age at least 18 years."),
      registry("NCT02125461", "inclusion", ["ecogMax"], "World Health Organisation (WHO) Performance Status of 0 to 1."),
      registry("NCT02125461", "inclusion", ["cns"], "Documented evidence of NSCLC (locally advanced, unresectable, Stage III)"),
    ],
  },
  {
    ...flaura,
    qtcFMaxMs: { male: 470, female: 470, exclusive: false },
    sources: [
      ...flaura.sources,
      registry("NCT02296125", "exclusion", ["qtcFMaxMs.male", "qtcFMaxMs.female"], "Mean resting corrected QT interval (QTc) >470 msec, obtained from 3 ECGs, using the screening clinic ECG machine-derived QTcF value."),
    ],
  },
  {
    ...rechecked("flaura2-itt", "NCT04035486"),
    notes: { ageMin: "In Japan, the minimum age was 20 years." },
  },
  rechecked("mariposa-comparison", "NCT04487080"),
  rechecked("alex-itt", "NCT02075840"),
  {
    cohortId: "crown-lorlatinib-safety", nctId: "NCT03052608",
    ageMin: 18, ecogMax: 2, cns: "asymptomatic-allowed", enrolled: {},
    sources: [
      registry("NCT03052608", "inclusion", ["ageMin"], "Age ≥18 years ."),
      registry("NCT03052608", "inclusion", ["ecogMax"], "ECOG PS 0, 1, or 2."),
      registry("NCT03052608", "inclusion", ["cns"], "Histologically or cytologically confirmed diagnosis of locally advanced or metastatic ALK-positive NSCLC; at least 1 extracranial measurable target lesion not previously irradiated. CNS metastases allowed if asymptomatic and not currently requiring corticosteroid treatment."),
    ],
  },
  rechecked("keynote-024-itt", "NCT02142738"),
  {
    cohortId: "persee-itt", nctId: "NCT04547504",
    ageMin: 18, ecogMax: 1, cns: "asymptomatic-allowed", enrolled: {},
    notes: { ageMin: "The age requirement applied at diagnosis." },
    unverified: { renalMinCrCl: "The clearance requirement depends on which platinum drug is used. A single threshold cannot represent both regimens." },
    sources: [
      registry("NCT04547504", "inclusion", ["ageMin"], "Age 18 years or older at diagnosis."),
      registry("NCT04547504", "inclusion", ["ecogMax"], "An Eastern Cooperative Oncology Group (ECOG) performance status (PS) ≤1."),
      registry("NCT04547504", "inclusion", ["cns"], "Patients with brain metastases at inclusion are accepted, provided that these metastases are asymptomatic, or symptomatic but treated (surgery or radiotherapy without or with corticosteroids ≤10 mg/day), and that they are stable on the day of inclusion."),
      registry("NCT04547504", "exclusion", ["cns"], "Untreated and unstable symptomatic brain metastases."),
      registry("NCT04547504", "exclusion", ["cns"], "Leptomeningeal disease."),
      registry("NCT04547504", "inclusion", ["unverified.renalMinCrCl"], "Normal renal function: calculated creatinine clearance (CrCl, using local formula) of at least 60 mL/min for cisplatin or 45 ml/mn for carboplatin"),
    ],
  },
  rechecked("checkmate-9la-itt", "NCT03215706"),
  {
    cohortId: "siii-dose", nctId: "NCT00533949",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    renalMinCrCl: 60,
    renalSerumCreatinineAlternative: "Serum creatinine within normal institutional limits",
    notes: { ecogMax: "The registry calls this scale Zubrod performance status." },
    sources: [
      registry("NCT00533949", "inclusion", ["ageMin"], "Age ≥ 18;"),
      registry("NCT00533949", "inclusion", ["ecogMax"], "Zubrod Performance Status 0-1;"),
      registry("NCT00533949", "inclusion", ["cns"], "Stage III A or B disease, including no distant metastases, based upon the following minimum diagnostic workup are acceptable:"),
      registry("NCT00533949", "inclusion", ["cns"], "An MRI of the brain with contrast (or CT with contrast if MRI is medically contraindicated) within 6 weeks prior to registration; Note: The use of intravenous contrast is required for the MRI or CT. An MRI without contrast is only permitted if the patient has a contrast allergy."),
      registry("NCT00533949", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine within normal institutional limits or creatinine clearance ≥60 ml/min;"),
    ],
  },
  rechecked("keynote-407-itt", "NCT02775435"),
  ...["checkmate-227-positive", "checkmate-227-negative"].map((cohortId): Wave16Envelope => ({
    cohortId, nctId: "NCT02477826",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only", enrolled: {},
    notes: { cns: "The exclusion names untreated disease. The registry gives no required period of stability after treatment." },
    sources: [
      registry("NCT02477826", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02477826", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status of ≤ 1"),
      registry("NCT02477826", "exclusion", ["cns"], "Subjects with untreated Central nervous system (CNS) metastases are excluded"),
    ],
  })),
  {
    cohortId: "siii-initial", nctId: "NCT03519971",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT03519971", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03519971", "inclusion", ["ecogMax"], "World Health Organisation (WHO) performance status 0-1"),
      registry("NCT03519971", "inclusion", ["cns"], "Locally advanced, unresectable (Stage III) NSCLC"),
      registry("NCT03519971", "exclusion", ["cns"], "History of another primary malignancy / leptomeningeal carcinomatosis / active primary immunodeficiency"),
    ],
  },
  {
    cohortId: "keynote-091-itt", nctId: "NCT02504372",
    ageMin: 18, ecogMax: 1, cns: "excluded", enrolled: {},
    sources: [
      registry("NCT02504372", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02504372", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status 0-1"),
      registry("NCT02504372", "inclusion", ["cns"], "Union for International Cancer Control (UICC) v7 Stage IB with T ≥ 4 cm, II-IIIA NSCLC after complete surgical resection with resection margins proved microscopically free of disease (R0). Carcinoma in situ can be present at the bronchial margin"),
      registry("NCT02504372", "exclusion", ["cns"], "Evidence of disease at clinical examination and/or baseline radiological assessment as documented by contrast enhanced chest/upper abdomen CT scan, brain CT/MRI and clinical examination"),
    ],
  },
  rechecked("sclc-adriatic-all", "NCT03703297"),
  rechecked("sclc-impower", "NCT02763579"),
  rechecked("sclc-caspian-all", "NCT03043872"),
  {
    cohortId: "meso-cm", nctId: "NCT02899299",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only", enrolled: {},
    notes: { cns: "The exclusion names untreated disease. The registry gives no required period of stability after treatment." },
    sources: [
      registry("NCT02899299", "inclusion", ["ageMin"], "Males and Females at least 18 years of age"),
      registry("NCT02899299", "inclusion", ["ecogMax"], "ECOG Performance status of 0 or 1"),
      registry("NCT02899299", "exclusion", ["cns"], "Active, untreated central nervous system (CNS) metastasis"),
    ],
  },
  {
    cohortId: "meso-kn", nctId: "NCT02784171",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only", enrolled: {},
    renalMinCrCl: 50,
    renalSerumCreatinineAlternative: "Serum creatinine < 1.25 x ULN",
    unverified: { lvefMin: "The ejection fraction threshold applies only to patients with a significant cardiac history." },
    sources: [
      registry("NCT02784171", "inclusion", ["ageMin"], "Age ≥ 18 years."),
      registry("NCT02784171", "inclusion", ["ecogMax"], "ECOG performance status 0 or 1."),
      registry("NCT02784171", "exclusion", ["cns"], "Patients with known active central nervous system (CNS) metastases and/or carcinomatous meningitis. Subjects with previously treated brain metastases may participate provided they are stable (without evidence of progression by imaging for at least four weeks prior to the first dose of trial treatment and any neurologic symptoms have returned to baseline), have no evidence of new or enlarging brain metastases, and are not using steroids for at least 7 days prior to trial treatment. This exception does not include carcinomatous meningitis which is excluded regardless of clinical stability."),
      registry("NCT02784171", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine < 1.25 x ULN or Creatinine clearance ≥ 50 mL/min"),
      registry("NCT02784171", "exclusion", ["unverified.lvefMin"], "Patients who have experienced untreated and/or uncontrolled cardiovascular conditions and/or have symptomatic cardiac dysfunction including cardiac ventricular arrhythmias requiring medication, history of 2nd or 3rd degree atrioventricular conduction defects) or who have had unstable angina congestive heart failure or myocardial infarction within the previous year. Patients with a significant cardiac history, this includes hypertension, even if controlled, should have a LVEF ≥ 50%."),
    ],
  },
];
