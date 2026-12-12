import { registry, type Wave16Envelope } from "./enrolment-envelopes-schema";

/** ClinicalTrials.gov v2, initial enrolment only. Registry Markdown escapes removed.
 * Exclusion of active disease alone does not establish how treated disease was assessed.
 * Registry age placeholders of 100 and 130 years are not protocol limits. */
export const envelopesWave23GuMelanomaHnscc: Wave16Envelope[] = [
  {
    cohortId: "protect-itt", nctId: "NCT02044172",
    ageMin: 50, ageMax: 69,
    enrolled: {},
    unverified: {
      ecogMax: "The registry summary gives no ECOG or WHO performance status limit.",
      cns: "The registry eligibility summary gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02044172", "inclusion", ["ageMin"], "50 Years", "minimum age field"),
      registry("NCT02044172", "inclusion", ["ageMax"], "69 Years", "maximum age field"),
    ],
  },
  {
    cohortId: "pivot-itt", nctId: "NCT00007644",
    ageMax: 75, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "The required disease extent or imaging ruled out distant disease at entry.",
    },
    unverified: {
      ageMin: "The registry gives an upper age limit only.",
      ecogMax: "The registry summary gives no ECOG or WHO performance status limit.",
    },
    sources: [
      registry("NCT00007644", "inclusion", ["ageMax"], "Age 75 years or younger"),
      registry("NCT00007644", "inclusion", ["cns"], "Patients with clinically localized CAP"),
    ],
  },
  {
    cohortId: "arches-itt", nctId: "NCT02677896",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT02677896", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02677896", "inclusion", ["ecogMax"], "Subject has an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1."),
      registry("NCT02677896", "exclusion", ["cns"], "Subject has known or suspected brain metastasis or active leptomeningeal disease."),
    ],
  },
  {
    cohortId: "titan-itt", nctId: "NCT02489318",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT02489318", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02489318", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group Performance Status (ECOG PS) grade of 0 or 1"),
      registry("NCT02489318", "exclusion", ["cns"], "Known brain metastases"),
    ],
  },
  {
    cohortId: "chaarted-itt", nctId: "NCT00309985",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 30,
    enrolled: {},
    notes: {
      ecogMax: "A score of 2 qualified only if metastatic prostate cancer caused the decline.",
    },
    unverified: {
      cns: "The registry eligibility summary gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT00309985", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT00309985", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0-2"),
      registry("NCT00309985", "inclusion", ["ecogMax"], "PS 2 eligible only if decline in PS is due to metastatic prostate cancer"),
      registry("NCT00309985", "inclusion", ["renalMinCrCl"], "Creatinine clearance ≥ 30 mL/min"),
    ],
  },
  {
    cohortId: "arasens-itt", nctId: "NCT02799602",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The registry eligibility summary gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT02799602", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02799602", "inclusion", ["ecogMax"], "An Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
    ],
  },
  {
    cohortId: "latitude-itt", nctId: "NCT01715285",
    ageMin: 18, ecogMax: 2, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT01715285", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01715285", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status grade of 0, 1 or 2"),
      registry("NCT01715285", "exclusion", ["cns"], "Known brain metastasis"),
    ],
  },
  {
    cohortId: "peace1-itt", nctId: "NCT01957436",
    ageMin: 18, ageMax: 80, ecogMax: 2, renalMinCrCl: 60, renalSerumCreatinineAlternative: "serum creatinine below 1.5 times the upper limit of normal",
    enrolled: {},
    notes: {
      ecogMax: "The usual limit was 1. A score of 2 was allowed only for bone pain.",
    },
    unverified: {
      lvefMin: "The exclusion refers to cardiac ejection fraction in a heart disease criterion and does not specify a left ventricular measurement.",
      cns: "The registry eligibility summary gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01957436", "inclusion", ["ageMin", "ageMax"], "Male aged ≥ 18 years old and ≤ 80 years old ,"),
      registry("NCT01957436", "inclusion", ["ecogMax"], "Patients with ECOG ≤ 1 (patient with PS 2 due to bone pain can be accrued in the trial),"),
      registry("NCT01957436", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Renal function: Serum creatinine < 1.5 x ULN or a calculated creatinine clearance ≥ 60 mL/min,"),
      registry("NCT01957436", "exclusion", ["unverified.lvefMin"], "Clinically known significant heart disease in the past 6 months as evidenced by myocardial infarction, or arterial thrombotic events, severe or unstable angina, or New York Heart association (NYHA) Class II-IV heart disease or cardiac ejection fraction measurement of < 50% at baseline,"),
    ],
  },
  {
    cohortId: "psmafore-itt", nctId: "NCT04689828",
    ageMin: 18, ecogMax: 1, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      cns: "Treated disease had to be asymptomatic and neurologically stable without steroids to maintain neurological function.",
    },
    unverified: {
      renalMinCrCl: "The registry uses indexed estimated glomerular filtration rate, not creatinine clearance.",
    },
    sources: [
      registry("NCT04689828", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04689828", "inclusion", ["ecogMax"], "Participants must have an ECOG performance status of 0 to 1."),
      registry("NCT04689828", "inclusion", ["unverified.renalMinCrCl"], "eGFR >= 50 mL/min/1.73m2 using the Modification of Diet in Renal Disease (MDRD) equation."),
      registry("NCT04689828", "exclusion", ["cns"], "Participants with a history of CNS metastases who are neurologically unstable, symptomatic, or receiving corticosteroids for the purpose of maintaining neurologic integrity. Participants with CNS metastases are eligible if received therapy (surgery, radiotherapy, gamma knife), asymptomatic and neurologically stable without corticosteroids. Participants with epidural disease, canal disease and prior cord involvement are eligible if those areas have been treated, are stable, and not neurologically impaired."),
    ],
  },
  {
    cohortId: "profound-cohort-a", nctId: "NCT02987543",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    unverified: {
      ecogMax: "The registry summary gives no ECOG or WHO performance status limit.",
    },
    sources: [
      registry("NCT02987543", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02987543", "exclusion", ["cns"], "Subjects with known brain metastases."),
    ],
  },
  {
    cohortId: "vision-itt", nctId: "NCT03511664",
    ageMin: 18, ecogMax: 2, renalMinCrCl: 50, renalSerumCreatinineAlternative: "serum or plasma creatinine at most 1.5 times the upper limit of normal", cns: "treated-stable-only",
    enrolled: {},
    notes: {
      cns: "Treated disease had to be asymptomatic and neurologically stable without steroids to maintain neurological function.",
    },
    sources: [
      registry("NCT03511664", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03511664", "inclusion", ["ecogMax"], "Patients must have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 2."),
      registry("NCT03511664", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum/plasma creatinine =< 1.5 x ULN or creatinine clearance >= 50 mL/min"),
      registry("NCT03511664", "exclusion", ["cns"], "Patients with a history of Central Nervous System (CNS) metastases must have received therapy (surgery, radiotherapy, gamma knife) and be neurologically stable, asymptomatic, and not receiving corticosteroids for the purposes of maintaining neurologic integrity. Patients with epidural disease, canal disease and prior cord involvement are eligible if those areas have been treated, are stable, and not neurologically impaired. For patients with parenchymal CNS metastasis (or a history of CNS metastasis), baseline and subsequent radiological imaging must include evaluation of the brain (MRI preferred or CT with contrast)."),
    ],
  },
  {
    cohortId: "uro-niagara", nctId: "NCT03732677",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "The required disease extent or imaging ruled out distant disease at entry.",
    },
    sources: [
      registry("NCT03732677", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03732677", "inclusion", ["ecogMax"], "ECOG performance status of 0 or 1"),
      registry("NCT03732677", "exclusion", ["cns"], "Evidence of lymph node (N2-N3) or metastatic (M1) disease at time of screening."),
    ],
  },
  {
    cohortId: "uro-cm274", nctId: "NCT02632409",
    ageMin: 18, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "The required disease extent or imaging ruled out distant disease at entry.",
    },
    unverified: {
      ecogMax: "The registry summary gives no ECOG or WHO performance status limit.",
    },
    sources: [
      registry("NCT02632409", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02632409", "inclusion", ["cns"], "Must have disease free status as determined by imaging within 4 weeks of dosing"),
    ],
  },
  {
    cohortId: "uro-ev", nctId: "NCT04223856",
    ageMin: 18, ecogMax: 2,
    enrolled: {},
    unverified: {
      cns: "The exclusion covers active disease but gives no conditions for treated, stable brain metastases.",
    },
    sources: [
      registry("NCT04223856", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT04223856", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) Performance Status score of 0, 1, or 2"),
      registry("NCT04223856", "exclusion", ["unverified.cns"], "Active central nervous system (CNS) metastases"),
    ],
  },
  {
    cohortId: "uro-javelin", nctId: "NCT02603432",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry summary gives no ECOG or WHO performance status limit.",
      cns: "The exclusion covers symptomatic metastases requiring steroids. It does not resolve symptoms without steroids.",
    },
    sources: [
      registry("NCT02603432", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02603432", "exclusion", ["unverified.cns"], "Patients with known symptomatic central nervous system (CNS) metastases requiring steroids"),
    ],
  },
  {
    cohortId: "kn564-itt", nctId: "NCT03142334",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    sources: [
      registry("NCT03142334", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT03142334", "inclusion", ["ecogMax"], "Has an Eastern Cooperative Oncology Group Performance Status (ECOG PS) score of 0 or 1"),
      registry("NCT03142334", "exclusion", ["cns"], "Has pre-existing brain or bone metastatic lesions"),
    ],
  },
  {
    cohortId: "nadina-itt", nctId: "NCT04949113",
    ageMin: 16, ecogMax: 1, cns: "excluded",
    enrolled: {},
    notes: {
      ecogMax: "The protocol used WHO performance status.",
      cns: "The required disease extent or imaging ruled out distant disease at entry.",
    },
    sources: [
      registry("NCT04949113", "inclusion", ["ageMin"], "16 Years", "minimum age field"),
      registry("NCT04949113", "inclusion", ["ecogMax"], "World Health Organization (WHO) Performance Status 0 or 1;"),
      registry("NCT04949113", "exclusion", ["cns"], "Distantly metastasized melanoma;"),
    ],
  },
  {
    cohortId: "keynote-054-itt", nctId: "NCT02362594",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "The required disease extent or imaging ruled out distant disease at entry.",
    },
    sources: [
      registry("NCT02362594", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02362594", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT02362594", "inclusion", ["cns"], "Completely resected Stage III melanoma"),
    ],
  },
  {
    cohortId: "combi-ad-itt", nctId: "NCT01682083",
    ageMin: 18, ecogMax: 1, cns: "excluded",
    enrolled: {},
    notes: {
      cns: "The required disease extent or imaging ruled out distant disease at entry.",
    },
    sources: [
      registry("NCT01682083", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01682083", "inclusion", ["ecogMax"], "ECOG Performance Status of 0-1"),
      registry("NCT01682083", "exclusion", ["cns"], "Evidence of distant metastatic disease on Screening evaluation"),
    ],
  },
  {
    cohortId: "checkmate-067-itt", nctId: "NCT01844505",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion covers active disease but gives no conditions for treated, stable brain metastases.",
    },
    sources: [
      registry("NCT01844505", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT01844505", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status (PS) 0 or 1"),
      registry("NCT01844505", "exclusion", ["unverified.cns"], "Active brain metastases or leptomeningeal metastases"),
    ],
  },
  {
    cohortId: "dreamseq-itt", nctId: "NCT02224781",
    ageMin: 18, ecogMax: 1, renalMinCrCl: 40, renalSerumCreatinineAlternative: "serum creatinine at most 1.5 times the upper limit of normal", lvefMin: 45, lvefMinExclusive: true, cns: "treated-stable-only",
    enrolled: {},
    notes: {
      lvefMin: "The inclusion list rules out a left ventricular ejection fraction of 45% or less.",
      cns: "At first randomisation, surgery or stereotactic radiosurgery could qualify. Whole brain radiotherapy alone did not. Tiny or uncertain lesions needed investigator approval. Steroid rules differed at crossover.",
    },
    sources: [
      registry("NCT02224781", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02224781", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status: 0 or 1"),
      registry("NCT02224781", "inclusion", ["renalMinCrCl", "renalSerumCreatinineAlternative"], "Serum creatinine =< 1.5 x upper limit of normal (ULN) or serum creatinine clearance (CrCl) >= 40 ml/min (obtained within 4 weeks prior to randomization)"),
      registry("NCT02224781", "inclusion", ["lvefMin"], "Patients must not have a history of or evidence of cardiovascular risks including any of the following:"),
      registry("NCT02224781", "inclusion", ["lvefMin", "lvefMinExclusive"], "Left ventricular ejection fraction (LVEF) =< 45% on cardiac echocardiogram (echo) or multi gated acquisition scan (MUGA)"),
      registry("NCT02224781", "inclusion", ["cns"], "Patients are ineligible if they have any currently known active and definitive central nervous system (CNS) metastases; patients who have treated brain metastases (with either surgical resection or stereotactic radiosurgery [SRS]) could be eligible; patients must not have taken any steroids =< 10 days prior to randomization for the purpose of managing their brain metastases; repeat imaging after SRS or surgical resection is not required so long as baseline magnetic resonance imaging (MRI) is within 4 weeks of registration;"),
      registry("NCT02224781", "inclusion", ["cns"], "patients with multiple brain metastases treated with SRS (with [w] or without [w/o] whole-brain radiotherapy [WBRT]), are not an exclusion; patients with definitive CNS metastases treated with only WBRT are ineligible; patients with potential CNS metastases that are too small for treatment with either SRS or surgery (e.g. 1-2 mm) and/or are of uncertain etiology are potentially eligible, but need to be discussed with and approved by the study principal investigator (PI)"),
    ],
  },
  {
    cohortId: "relativity-047-itt", nctId: "NCT03470922",
    ageMin: 12,
    enrolled: {},
    unverified: {
      ecogMax: "The registry summary gives no ECOG or WHO performance status limit.",
      cns: "The exclusion covers active disease but gives no conditions for treated, stable brain metastases.",
    },
    sources: [
      registry("NCT03470922", "inclusion", ["ageMin"], "12 Years", "minimum age field"),
      registry("NCT03470922", "exclusion", ["unverified.cns"], "Participants must not have active brain metastases or leptomeningeal metastases"),
    ],
  },
  {
    cohortId: "hn-k048", nctId: "NCT02358031",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion covers active disease but gives no conditions for treated, stable brain metastases.",
    },
    sources: [
      registry("NCT02358031", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02358031", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1"),
      registry("NCT02358031", "exclusion", ["unverified.cns"], "Active central nervous system metastases and/or carcinomatous meningitis"),
    ],
  },
  {
    cohortId: "hn-cm141", nctId: "NCT02105636",
    ageMin: 18, ecogMax: 1,
    enrolled: {},
    unverified: {
      cns: "The exclusion covers active disease but gives no conditions for treated, stable brain metastases.",
    },
    sources: [
      registry("NCT02105636", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
      registry("NCT02105636", "inclusion", ["ecogMax"], "Men and women ≥ 18 years of age with an Eastern Cooperative Oncology Group (ECOG) performance status ≤ 1"),
      registry("NCT02105636", "exclusion", ["unverified.cns"], "Active brain metastases or leptomeningeal metastases are not allowed"),
    ],
  },
  {
    cohortId: "thy-select", nctId: "NCT01321554",
    ageMin: 18,
    enrolled: {},
    unverified: {
      ecogMax: "The registry summary gives no ECOG or WHO performance status limit.",
      cns: "The registry eligibility summary gives no brain metastasis rule.",
    },
    sources: [
      registry("NCT01321554", "inclusion", ["ageMin"], "18 Years", "minimum age field"),
    ],
  },
  {
    cohortId: "thy-libretto531", nctId: "NCT04211337",
    ageMin: 12, ecogMax: 2, cns: "asymptomatic-allowed",
    enrolled: {},
    notes: {
      ageMin: "The minimum was 18 unless local authorities permitted enrolment from age 12.",
      cns: "The exclusion covers symptomatic CNS metastases and leptomeningeal disease.",
    },
    unverified: {
      qtcFMaxMs: "The limit depends on repeat measurements and the intended control treatment.",
    },
    sources: [
      registry("NCT04211337", "inclusion", ["ageMin"], "At least 18 years of age (participants as young as 12 years of age will be allowed if permitted by local regulatory authorities)."),
      registry("NCT04211337", "inclusion", ["ecogMax"], "Eastern Cooperative Oncology Group performance status score of 0 to 2."),
      registry("NCT04211337", "exclusion", ["unverified.qtcFMaxMs"], "Clinically significant active cardiovascular disease or history of myocardial infarction within 6 months, history of Torsades de pointes, or prolongation of the QTcF >470 milliseconds on more than one electrocardiogram (ECG) during screening. Participants who are intended to receive vandetanib if randomized to the control arm are ineligible if QTcF is >450 milliseconds."),
      registry("NCT04211337", "exclusion", ["cns"], "Symptomatic central nervous system (CNS) metastases, leptomeningeal carcinomatosis, or untreated spinal cord compression."),
    ],
  },
];
