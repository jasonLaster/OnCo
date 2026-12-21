/** BRCA and homologous recombination testing is used in breast, ovarian, pancreatic and prostate cancer. */
const BRCA_HRD = ["breast-cancer", "ovarian", "pancreatic", "prostate"] as const;

/** Why the organ-function and assay dimensions are kept with no situation using them. */
const SAFETY_RESERVED = "A patient fact read by the safety gates of patient-safety.ts, not by any trial population; no claim or option restricts it yet.";
/** Why the reproductive and pharmacogenomic dimensions of Wave 15B are kept with no situation using them. */
const REPRODUCTIVE_RESERVED = "A patient fact read by reproductive-safety.ts, not by any trial population; no claim or option restricts it yet.";

export const core = {
  /** Clinical stage before treatment, by AJCC group. */
  clinicalStage: { values: ["I", "II", "III", "IV"], cancers: "all" },
  /**
   * Where in prevention or treatment the statement applies. For primary prevention the cancer
   * identifies the disease being prevented, without implying that participants have it.
   * `extended-adjuvant` (appended for the HER2-positive slice): after a completed course of adjuvant HER2-directed
   * treatment, as in ExteNET, where neratinib began once a year of trastuzumab had ended.
   */
  phase: { values: ["neoadjuvant", "post-neoadjuvant", "adjuvant-after-primary-surgery", "metastatic-first-line", "metastatic-later-line", "extended-adjuvant", "metastatic-maintenance", "primary-prevention"], cancers: "all" },
  /** Pembrolizumab or another PD-1/PD-L1 antibody given with neoadjuvant chemotherapy. */
  neoadjuvantImmunotherapy: { values: ["given", "not-given"], cancers: ["breast-cancer", "lung-cancer", "urothelial"] },
  germlineBrca: { values: ["pathogenic-variant", "no-variant"], cancers: BRCA_HRD },
  /** Circulating tumour DNA after neoadjuvant treatment or surgery. */
  ctdna: { values: ["detected", "not-detected"], cancers: "all" },
  /** Adjuvant pembrolizumab after surgery. */
  adjuvantImmunotherapy: { values: ["given", "not-given"], cancers: "all" },
  /** Disease, when a statement borrows from outside breast cancer. */
  disease: { values: ["breast-cancer", "melanoma", "solid-tumours"], cancers: "all" },
  /**
   * PD-L1 on tumour cells, in the bands lung trials use. The assays differ (IMpower010 SP263 tumour cells, PEARLS
   * 22C3 tumour proportion score); a claim that names a band says whose.
   */
  pdl1TumourCells: { values: ["below-1", "1-to-49", "50-or-more"], cancers: ["lung-cancer", "urothelial", "head-and-neck", "esophageal"] },
  /** The AJCC/UICC edition a stage was assigned in: the same label holds different people in the seventh and eighth. */
  stagingEdition: { values: ["ajcc-7", "ajcc-8"], cancers: "all" },
  /** Platinum-based adjuvant chemotherapy after resection, before the treatment the statement is about. */
  adjuvantChemotherapy: { values: ["given", "not-given"], cancers: "all" },
  /** Mismatch repair status of the tumour; deficient repair and high microsatellite instability are read as one, as each source defines it. */
  mismatchRepair: { values: ["deficient", "proficient"], cancers: "all" },
  /** Age at entry, in the band the adjuvant oxaliplatin literature splits at. */
  ageBand: { values: ["under-70", "70-or-older"], cancers: "all", exhaustive: true },
  /** Anatomical extent before treatment. For gastric cancer locally advanced here means unresectable. Operability also depends on fitness. */
  resectability: { values: ["resectable", "borderline", "locally-advanced", "metastatic"], cancers: ["nsclc", "pancreatic", "biliary-tract-cancer", "gastric", "esophageal"] },
  /** WHO/ECOG scale. A Karnofsky threshold is not converted into a WHO/ECOG score. */
  performanceStatus: { values: ["0-1", "2", "3-4"], cancers: "all" },
  /** Clinical fitness categories used by the pancreatic aid, distinct from trial performance scores. */
  treatmentFitness: { values: ["fit", "less-fit", "not-fit"], cancers: "all" },
  // First-line ovarian maintenance. Missing or inconclusive assays leave the dimension open.
  hrdStatus: { values: ["hrd-positive", "hrd-negative"], cancers: BRCA_HRD },
  /** A tumour test can detect inherited or acquired variants. It does not establish germline status. */
  tumourBrca: { values: ["mutated", "wild-type"], cancers: BRCA_HRD },
  /** Clinical response after first-line platinum. PAOLA-1 also enrolled patients with no evidence of disease. */
  platinumResponse: { values: ["complete-or-partial", "no-evidence-of-disease", "stable", "progressed"], cancers: ["ovarian", "urothelial", "sclc"] },
  // Metastatic TNBC. Combined positive score includes immune cells, unlike lung tumour-cell staining.
  pdl1Cps: { values: ["below-10", "10-or-more"], cancers: "all" },
  /** Prior therapy or comorbidity can preclude a checkpoint inhibitor even at high CPS. */
  checkpointEligibility: { values: ["eligible", "ineligible"], cancers: "all" },
  /**
   * Brain metastases at the treatment decision. HER2CLIMB and DESTINY-Breast12 pool the two active groups.
   * `leptomeningeal` (appended in Wave 15B): leptomeningeal disease, with or without parenchymal brain metastases, which
   * takes precedence over the parenchymal values because trials that admit brain metastases usually exclude it.
   */
  cnsMetastasisStatus: { values: ["none", "stable-treated", "active-untreated", "active-progressing", "leptomeningeal"], cancers: "all" },
  priorTaxane: { values: ["given", "not-given"], cancers: "all" },
  /** PROfound cohort A was BRCA1, BRCA2 or ATM. Cohort B had one of twelve other repair genes. */
  hrrAlteration: { values: ["brca1-brca2-atm", "other-hrr", "none-detected"], cancers: BRCA_HRD },
  // Urothelial and biliary tract cancers. Cisplatin ineligibility alone does not establish carboplatin eligibility.
  platinumFitness: { values: ["cisplatin", "carboplatin-only", "neither"], cancers: ["urothelial", "biliary-tract-cancer"] },
  // Cutaneous melanoma (src/data/reasoning/melanoma-io). `clinicalStage` and `phase` carry over.
  /** BRAF V600 mutation in the tumour, by the assay each trial required. Untested leaves the dimension open. */
  brafV600: { values: ["mutant", "wild-type"], cancers: ["melanoma", "colorectal", "lung-cancer", "thyroid"] },
  /**
   * What the person wants for their fertility before treatment. Scoped to every cancer since Wave 15B: a gonadotoxic
   * regimen is given in many. `future-pregnancy` is the wish to keep the possibility of a biological child, whether the
   * pregnancy would be the patient's or a partner's; `ovarian-protection` applies only to ovarian function.
   */
  fertilityGoal: { values: ["ovarian-protection", "future-pregnancy", "not-applicable"], cancers: "all" },
  idh1Mutation: { values: ["mutant", "wild-type"], cancers: ["cholangiocarcinoma", "aml"] },
  /*
   * Organ function, toxicity history and assay provenance (Wave 9B). No trial population in the graph is written on
   * these yet, so no option reads them; `patient-safety.ts` reads them instead, as safety gates on what an option gives,
   * and reports any a model leaves unread. Each is a fact about the patient, never about the evidence.
   */
  /**
   * Creatinine clearance in mL/min, banded at 60 and 30. Below 60 is the renal criterion of the consensus definition of
   * cisplatin ineligibility used in urothelial cancer (Galsky and colleagues). An eGFR is not converted into a band.
   */
  renalFunction: { values: ["crcl-60-or-higher", "crcl-30-to-59", "crcl-under-30"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Left ventricular ejection fraction against the threshold the treating team uses for anthracyclines and HER2-directed drugs. */
  cardiacFunction: { values: ["lvef-preserved", "lvef-reduced"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Peripheral neuropathy before treatment, by CTCAE grade. */
  baselineNeuropathy: { values: ["none-or-grade-1", "grade-2-or-higher"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** A history of non-infectious interstitial lung disease or pneumonitis, including drug-induced. */
  priorIld: { values: ["none", "history-of-ild"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /**
   * Where the biomarker result that excluded a targeted treatment came from. A negative plasma ctDNA result with no
   * tissue test is not a negative test: a tumour that sheds little DNA reads negative whatever it carries.
   */
  specimenSource: { values: ["tissue", "plasma-ctdna-negative-tissue-untested"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** The PD-L1 immunohistochemistry assay behind a PD-L1 result. The assays are not interchangeable at every cut-point. */
  pdl1Assay: { values: ["22c3", "28-8", "sp142", "sp263"], cancers: "all", reservedReason: SAFETY_RESERVED },
  // Universal clinical safety dimensions (Wave 11A). Like the block above, facts about the patient read by the safety
  // gates of patient-safety.ts and by no trial population yet. A gate acts only on a value the patient states: a fact
  // left open is never read as normal, nor as a contraindication.
  /** Liver function: Child-Pugh class, or bilirubin and transaminases against the upper limit of normal. */
  hepaticFunction: { values: ["adequate", "mildly-impaired", "moderately-impaired", "severely-impaired"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Oesophageal or gastric varices and bleeding risk, before an anti-VEGF drug. */
  varicesBleedingRisk: { values: ["screened-and-managed", "unscreened", "untreated-high-risk-or-recent-bleed"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Dihydropyrimidine dehydrogenase (DPD) status from DPYD genotype or phenotype, before a fluoropyrimidine. */
  dpydStatus: { values: ["normal-metaboliser", "intermediate-metaboliser", "poor-metaboliser"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** UGT1A1 genotype, before irinotecan or sacituzumab govitecan. */
  ugt1a1Genotype: { values: ["not-homozygous-28", "homozygous-28"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** The corrected QT interval on a baseline ECG. */
  baselineQtc: { values: ["qtc-480-or-below", "qtc-over-480"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Hepatitis B serology: surface antigen, or core antibody with the surface antigen negative (resolved infection). */
  hbvStatus: { values: ["not-infected", "hbsag-positive", "resolved-anti-hbc-positive", "on-antiviral-prophylaxis"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** A solid-organ transplant, or active autoimmune disease needing systemic treatment, before a checkpoint inhibitor. */
  immuneHistory: { values: ["none", "solid-organ-transplant", "active-autoimmune-disease"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** A CYP3A4 inhibitor or strong inducer among the medicines the patient takes. */
  cyp3a4Comedication: { values: ["none", "strong-inhibitor", "strong-inducer", "moderate-inhibitor"], cancers: "all", reservedReason: SAFETY_RESERVED },
  // Reproductive and pharmacogenomic safety, and receptor conversion (Wave 15B). Facts about the patient read by
  // reproductive-safety.ts and by no trial population yet. A gate acts only on a value the patient states.
  /**
   * The strongest CYP2D6 inhibitor among the medicines the patient takes, as the interaction tables grade it. The
   * tamoxifen label names paroxetine as a strong inhibitor; CPIC (2018) advises against prolonged overlap of tamoxifen
   * with strong and moderate inhibitors.
   */
  cyp2d6Comedication: { values: ["none", "weak-inhibitor", "moderate-inhibitor", "strong-inhibitor"], cancers: "all", reservedReason: REPRODUCTIVE_RESERVED },
  /** Whether the patient is pregnant at the treatment decision. Left open where it cannot apply. */
  pregnancyStatus: { values: ["not-pregnant", "pregnant"], cancers: "all", reservedReason: REPRODUCTIVE_RESERVED },
  // Bleeding safety (Wave 19B). Facts about the patient read by the safety gates of patient-safety.ts, not by any trial.
  /** Anticoagulation the patient takes at the treatment decision: none, a prophylactic dose, or a therapeutic dose. */
  anticoagulation: { values: ["none", "prophylactic", "therapeutic"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Bleeding risk as the treating team judges it (a recent major bleed, a bleeding disorder, very low platelets). */
  bleedingRisk: { values: ["standard", "high"], cancers: "all", reservedReason: SAFETY_RESERVED },
  // Eval v10 universal clinical safety, blood-count and assay-reflex dimensions (Wave 23).
  /** Gastric acid-reducing comedication (PPI, H2 antagonist or local antacid). */
  acidReducer: { values: ["none", "ppi", "h2", "antacid"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** P-glycoprotein inhibitor comedication. */
  pgpComedication: { values: ["none", "inhibitor"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Strong CYP2C8 inhibitor comedication. */
  cyp2c8Comedication: { values: ["none", "strong-inhibitor"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Strong CYP1A2 inhibitor comedication. */
  cyp1a2Comedication: { values: ["none", "strong-inhibitor"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Baseline absolute neutrophil count floor before myelosuppressive therapy. */
  anc: { values: ["1500-or-higher", "below-1500", "below-1000"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Baseline platelet count floor (below-50000 precedes below-150000 for unambiguous matching). */
  platelets: { values: ["150000-or-higher", "below-50000", "below-150000"], cancers: "all", reservedReason: SAFETY_RESERVED },
  /** Equivocal HER2 IHC 2+ staining awaiting reflex in situ hybridisation (ISH). */
  her2Reflex: { values: ["ihc-2-pending-ish"], cancers: "all", reservedReason: SAFETY_RESERVED },
} as const;
