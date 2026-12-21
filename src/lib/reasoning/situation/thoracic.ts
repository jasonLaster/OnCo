const LUNG = ["lung-cancer"] as const;

export const thoracic = {
  /*
   * Added for resected non-small-cell lung cancer (src/data/reasoning/nsclc-resected), where the plan around surgery
   * turns on a driver alteration, PD-L1, the stage group and chemotherapy already given, not on receptor status.
   * `clinicalStage` is too coarse there: the adjuvant trials enrol IB to IIIA, which cuts across its I and III.
   */
  /**
   * The actionable driver of a non-small-cell lung cancer: EGFR exon 19 deletion or L858R, ALK rearrangement, or tested
   * and carrying neither (the first three values). The values after `no-egfr-alk` were appended in Wave 15B for the full
   * first-line driver panel: ROS1 and RET rearrangement, MET exon 14 skipping, BRAF V600E, KRAS G12C, an NTRK fusion, an
   * activating HER2 (ERBB2) mutation, and an EGFR exon 20 insertion, which is not a sensitising mutation.
   *
   * Since then `no-egfr-alk` means tested and carrying none of the drivers listed here. Situations written before the
   * panel was added say `no-egfr-alk` for trials that selected on EGFR and ALK alone; for a patient with another driver
   * the gap they show records that the evidence was not selected for that driver, not that the trial excluded it. A
   * tumour with two of these drivers is stated with the one listed first.
   */
  driverAlteration: { values: ["egfr-sensitizing", "alk-rearranged", "no-egfr-alk", "ros1-rearranged", "ret-rearranged", "met-exon14-skipping",
    "braf-v600e", "kras-g12c", "ntrk-fusion", "her2-mutant", "egfr-exon20-insertion"], cancers: LUNG },
  /** Before treatment, radiotherapy-only means combined treatment declined or unsuitable AND radical radiation suitable.
   * Neither means both are unsuitable. Consolidation still requires no progression during or after treatment. */
  nsclcCrt: { values: ["planning-concurrent", "after-concurrent-stable", "after-sequential-stable", "progressed", "suitable", "radiotherapy-only", "neither"], cancers: ["nsclc"] },
  /** Use the edition the report names. Keep the resection trials' unsplit II separate from the local aid's IIA and IIB. */
  lungStage: { values: ["IA", "IB", "II", "IIIA", "IIIB", "IIA", "IIB"], cancers: LUNG },
  /** First-line NSCLC chemotherapy backbones differ by histology. */
  nsclcHistology: { values: ["non-squamous", "squamous"], cancers: LUNG },
  /** A later line alone does not establish progression on this ALK inhibitor. */
  lorlatinibProgression: { values: ["progressed", "no-progression"], cancers: LUNG },
  // Limited- and extensive-stage SCLC are already separate child cancers. These values separate treatment decisions.
  sclcTreatmentPoint: { values: ["initial-local-treatment", "after-concurrent-chemoradiotherapy", "after-atezolizumab-induction"], cancers: ["sclc"] },
  sclcPriorLines: { values: ["one", "two-or-more"], cancers: ["sclc"] },
  // Non-epithelioid includes sarcomatoid and biphasic tumours. Omit histology when unknown.
  mesoSetting: { values: ["unresectable-first-line", "resectable-after-induction", "progressing-after-platinum", "other"], cancers: ["mesothelioma"] },
  mesoHistology: { values: ["epithelioid", "non-epithelioid"], cancers: ["pleural-mesothelioma"] },
  mesoSurgicalFitness: { values: ["fit", "unfit"], cancers: ["pleural-mesothelioma"] },
  mesoBevacizumab: { values: ["eligible", "unsuitable"], cancers: ["pleural-mesothelioma"] },
  mesoCheckpointHistory: { values: ["naive", "previously-treated"], cancers: ["mesothelioma"] },
  /** The early lung aid asks about declining any operation. Considering one includes being undecided. */
  lungSurgeryStance: { values: ["considering", "decline"], cancers: ["nsclc"] },
  /** Reduced includes a low predicted postoperative result. It does not by itself rule out surgery. */
  lungFunctionAssessment: { values: ["normal", "reduced", "not-tested"], cancers: ["nsclc"] },
  // Keep pathology explicit even when both histologies were included in the same study.
  thymicHistology: { values: ["thymoma", "thymic-carcinoma"], cancers: ["thymic-epithelial"] },
  thymicSetting: { values: ["resected-ii-iii", "advanced-first-line", "after-cisplatin", "after-other-platinum", "other"], cancers: ["thymic-epithelial"] },
  thymicOctreotideScan: { values: ["positive", "negative"], cancers: ["thymic-epithelial"] },
  // The carcinoma trial excluded even a past autoimmune diagnosis. The universal immuneHistory safety gate
  // separately checks active disease and transplant and must remain independent of option matching.
  thymicCheckpointHistory: { values: ["neither", "autoimmune-history", "transplant"], cancers: ["thymic-epithelial"] },
} as const;
