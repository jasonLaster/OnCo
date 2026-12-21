const HEAD_NECK = ["head-and-neck"] as const;

export const headNeck = {
  // Head and neck squamous cell carcinoma. KEYNOTE-048 cuts the PD-L1 combined positive score at 1 and 20,
  // KEYNOTE-689 at 1 and 10. Four bands let each trial's population be written as a union of them.
  hnsccCps: { values: ["below-1", "1-to-9", "10-to-19", "20-or-more"], cancers: HEAD_NECK },
  /** Progression within six months of platinum, as CheckMate 141 and KEYNOTE-040 enrolled; not-refractory is the first-line population. */
  hnsccPlatinumStatus: { values: ["refractory", "not-refractory"], cancers: HEAD_NECK },
  /** Primary treatment route for locally advanced disease: surgery first, or radiotherapy-based treatment without surgery. */
  hnsccPathway: { values: ["surgery-based", "definitive-radiotherapy"], cancers: HEAD_NECK },
  /** Whether cisplatin can be given with radiotherapy. Both de-escalation trials enrolled people who could receive it. */
  hnsccCisplatinFitness: { values: ["eligible", "ineligible"], cancers: HEAD_NECK },
  /** De-ESCALaTE enrolled only never-smokers or lifetime smokers under 10 pack-years; RTOG 1016 split at 10 and enrolled both. */
  hnsccSmokingRisk: { values: ["under-10-pack-years", "10-or-more-pack-years"], cancers: HEAD_NECK },
  // Nasopharyngeal carcinoma (src/data/reasoning/nasopharyngeal-carcinoma).
  /** Where nasopharyngeal carcinoma stands: before curative treatment, after it with a year of more to decide, or recurrent or metastatic. */
  npcSetting: { values: ["locoregionally-advanced-untreated", "after-induction-chemoradiotherapy", "recurrent-or-metastatic", "other"], cancers: ["nasopharyngeal"] },
  /** The tumour and node groups the trials drew: N2-3 or T4N1 (CONTINUUM, DIPPER), and T3N1, which GEM2012 also enrolled. */
  npcRiskGroup: { values: ["n2-3-or-t4n1", "t3n1", "other"], cancers: ["nasopharyngeal"] },
  /** Systemic therapy already given for recurrent or metastatic disease, not as part of curative treatment. */
  npcPriorSystemic: { values: ["none", "platinum"], cancers: ["nasopharyngeal"] },
  /** Whether a PD-1 or PD-L1 antibody has been given at any stage. */
  npcPriorPd1: { values: ["none", "given"], cancers: ["nasopharyngeal"] },
  // Salivary carcinoma. Local pathology, metastatic histology and tempo come from the team.
  // Keep AR and HER2 independent so that a dual-positive tumour can surface both discussions.
  salivarySetting: { values: ["resectable", "high-risk", "close", "resected-acc", "duct", "secretory", "other-non-acc",
    "acc-lung", "acc-progressive", "acc-symptoms", "other"], cancers: ["salivary-gland"] },
  salivaryAr: { values: ["positive", "negative"], cancers: ["salivary-gland"] },
  salivaryHer2: { values: ["ihc", "amplified", "both", "negative"], cancers: ["salivary-gland"] },
  salivaryNtrk: { values: ["fusion", "absent"], cancers: ["salivary-gland"] },
  salivaryPrior: { values: ["no-alternative", "other"], cancers: ["salivary-gland"] },
} as const;
