const COLORECTAL = ["colorectal"] as const;
const GALLBLADDER = ["gallbladder"] as const;
const HCC = ["hcc"] as const;

export const gi = {
  // The colon-adjuvant slice uses colorectal throughout and narrows by primarySite.
  // Parent links only affect comparisons when the caller supplies the cancer map.
  /** Where the primary tumour was, for trials that enrolled colon and rectal cancer together (SCOT, QUASAR). */
  primarySite: { values: ["colon", "rectum"], cancers: COLORECTAL },
  /**
   * The pathologic risk group inside stage III colon cancer that the IDEA collaboration defined and NICE NG151 names:
   * T1 to T3 with N1, against T4, N2 or both. The duration of oxaliplatin turns on it; stage alone cannot tell them apart.
   */
  stageIIIRiskGroup: { values: ["t1-3-n1", "t4-or-n2"], cancers: COLORECTAL },
  /**
   * Stage II disease with or without a clinicopathologic high-risk feature (T4, obstruction or perforation, fewer than
   * 12 nodes examined, lymphovascular or perineural invasion, poor differentiation), as each source defines it.
   */
  stageIIRisk: { values: ["high-risk", "low-risk"], cancers: COLORECTAL },
  // Primary location uses PARADIGM's split. An unreported side or biomarker stays unset.
  primarySide: { values: ["left", "right"], cancers: COLORECTAL },
  rasStatus: { values: ["wild-type", "kras-g12c", "other-mutant"], cancers: COLORECTAL },
  // brafV600 alone cannot distinguish V600E from another V600 substitution, or exclude non-V600 variants.
  brafStatus: { values: ["wild-type", "v600e", "other-mutant"], cancers: COLORECTAL },
  her2Status: { values: ["amplified", "not-amplified"], cancers: COLORECTAL },
  priorCrcLines: { values: ["one", "two", "three-or-more"], cancers: COLORECTAL },
  // MOUNTAINEER also required anti-VEGF therapy and, for dMMR, checkpoint inhibition unless contraindicated.
  crcMountaineerPrior: { values: ["meets", "outside"], cancers: COLORECTAL },
  // RAISE required progression during or within six months of first-line bevacizumab, oxaliplatin and a fluoropyrimidine.
  crcRaiseProgression: { values: ["meets", "outside"], cancers: COLORECTAL },
  crcTripletFitness: { values: ["meets-tribe2", "outside"], cancers: COLORECTAL },
  priorRafMekEgfr: { values: ["none", "given"], cancers: COLORECTAL },
  priorKrasG12c: { values: ["none", "given"], cancers: COLORECTAL },
  // Progression or intolerance after fluoropyrimidine, oxaliplatin and irinotecan.
  crcChemoRefractory: { values: ["yes", "no"], cancers: COLORECTAL },
  // FRESCO-2 required prior standard therapies and progression or intolerance on either salvage agent.
  crcSalvage: { values: ["neither", "after-trifluridine-tipiracil", "after-regorafenib", "after-both"], cancers: COLORECTAL },
  // Rectal trial criteria overlap. Meeting one set does not imply meeting or failing either of the others.
  rectalRapidoRisk: { values: ["high-on-mri", "other"], cancers: COLORECTAL },
  rectalProdige23: { values: ["eligible", "outside-criteria"], cancers: COLORECTAL },
  rectalProspect: { values: ["eligible", "outside-criteria"], cancers: COLORECTAL },
  /** Clinical restaging after neoadjuvant therapy, before any decision to defer surgery. */
  rectalResponse: { values: ["complete", "near-complete", "incomplete"], cancers: COLORECTAL },
  /** Pathologic stage III at resection, split by preoperative exposure for NG151 1.3.15. */
  rectalStageIIIPreop: { values: ["none", "short-course-rt-alone", "long-course-crt", "tnt"], cancers: COLORECTAL },
  /** Obstructive jaundice affects drainage before surgery or chemotherapy. */
  obstructiveJaundice: { values: ["yes", "no"], cancers: ["pancreatic", "biliary-tract-cancer"] },
  /** Largest visible polyp, in the whole-millimetre bands of the joint European guideline. */
  polypSizeBand: { values: ["le5", "6to9", "ge10"], cancers: GALLBLADDER, exhaustive: true },
  /** Age over 60, PSC, Asian ethnicity or sessile morphology (including focal wall thickening over 4 mm). */
  polypRiskFactors: { values: ["none", "one-or-more", "uncertain"], cancers: GALLBLADDER },
  /** Reaching 10 mm takes precedence over growth by 2 mm during the two-year surveillance period. */
  polypGrowth: { values: ["first", "stable-before-two-years", "stable-at-two-years", "grew-2mm-in-two-years", "reached-10", "gone"], cancers: GALLBLADDER },
  polypSymptoms: { values: ["unexplained-biliary", "absent-or-explained"], cancers: GALLBLADDER },
  polypSurgery: { values: ["fit-and-accepts", "fit-undecided", "unsuitable-or-declined"], cancers: GALLBLADDER },
  /** Incidental gallbladder cancer. The duct margin belongs to the index specimen, even after completion surgery. */
  gallbladderT: { values: ["tis", "t1a", "t1b", "t2", "t3", "t4", "tx"], cancers: GALLBLADDER },
  cysticDuctMargin: { values: ["clear", "involved", "unknown"], cancers: GALLBLADDER },
  gallbladderOperation: { values: ["after-cholecystectomy", "after-definitive-resection"], cancers: GALLBLADDER },
  /** The aid combines vessel and nerve invasion. A positive answer does not identify which was present. */
  gallbladderInvasion: { values: ["present", "absent", "unknown"], cancers: GALLBLADDER },
  gallbladderSpill: { values: ["intact", "bag", "perforated", "unknown"], cancers: GALLBLADDER },
  /** Gastric scoring. ToGA also admitted amplified tumours with little protein expression. */
  gastricHer2: { values: ["negative", "ihc-3", "ihc-2-ish-positive", "ihc-0-1-fish-positive"], cancers: ["gastric"] },
  /** The breast CPS split at ten cannot distinguish the gastric trial populations. */
  gastricCps: { values: ["below-1", "1-to-4", "5-to-9", "10-or-more"], cancers: ["gastric"] },
  /** Moderate or strong membranous CLDN18 staining in at least 75% of tumour cells. */
  cldn182: { values: ["positive", "negative"], cancers: ["gastric"] },
  // Unresectable HCC need not be metastatic. Ablation need not involve surgery.
  hccSetting: { values: ["unresectable-first-line", "high-risk-after-resection", "high-risk-after-ablation", "tace-eligible", "other"], cancers: HCC },
  childPugh: { values: ["a", "b7", "b8-9", "c"], cancers: HCC },
  // IMbrave150 required endoscopy, management of varices and no variceal bleed in the previous six months.
  hccVarices: { values: ["screened-and-managed", "unscreened", "untreated-high-risk", "recent-variceal-bleed"], cancers: HCC },
  // Time since the most recent gastrointestinal bleed, including non-variceal events.
  hccGiBleeding: { values: ["within-28-days", "over-28-days-to-six-months", "over-six-to-twelve-months", "none-within-year"], cancers: HCC },
  // Prior advanced disease treatment at progression. GemCis with immunotherapy
  // belongs to other gemcitabine regimens, outside the ABC-06 comparison.
  biliaryProgression: { values: ["gemcis-alone", "other-gemcitabine", "fluorouracil-without-gemcitabine", "other", "none"], cancers: ["biliary-tract-cancer"] },
  priorBiliaryLines: { values: ["one", "two", "three-or-more"], cancers: ["biliary-tract-cancer"] },
  fgfr2Alteration: { values: ["fusion-or-rearrangement", "other", "none"], cancers: ["cholangiocarcinoma"] },
  // The HERIZON trial required amplification in addition to tumour staining.
  biliaryHer2: { values: ["amplified-ihc-3-plus", "amplified-ihc-2-plus", "other"], cancers: ["biliary-tract-cancer"] },
  priorIdhInhibitor: { values: ["given", "none"], cancers: ["cholangiocarcinoma"] },
  priorSelectiveFgfrInhibitor: { values: ["given", "none"], cancers: ["cholangiocarcinoma"] },
  priorHer2Targeted: { values: ["given", "none"], cancers: ["biliary-tract-cancer", "colorectal"] },
  oesophagealHistology: { values: ["adenocarcinoma", "squamous", "other"], cancers: ["esophageal"] },
  /** CheckMate 577 required chemoradiation before surgery and residual cancer despite clear margins. */
  oesophagealPretreatment: { values: ["chemoradiation", "chemotherapy", "none"], cancers: ["esophageal"] },
  oesophagealMargins: { values: ["r0", "involved"], cancers: ["esophageal"] },
  oesophagealPathology: { values: ["residual", "complete-response"], cancers: ["esophageal"] },
  /** The combined positive score includes immune cells. Tumour-cell staining has its own scale. */
  oesophagealCps: { values: ["below-1", "1-to-9", "10-or-more"], cancers: ["esophageal"] },
  /** Tumour area positivity, a separate assay used for tislelizumab. */
  oesophagealTap: { values: ["below-5", "5-or-more"], cancers: ["esophageal"] },
  // A negative molecular test and an untested tumour are different. Omit gistGenotype until tested.
  gistGenotype: { values: ["kit-exon-11", "kit-exon-9", "pdgfra-d842v", "kit-pdgfra-wild-type"], cancers: ["gist"] },
  gistSetting: { values: ["resected-high-risk", "after-three-adjuvant-years", "advanced-first-line", "after-imatinib", "after-imatinib-sunitinib", "after-imatinib-sunitinib-regorafenib"], cancers: ["gist"] },
  // Additional resistance mutations detected in circulating tumour DNA after imatinib.
  gistResistance: { values: ["exon-17-18-only", "exon-13-14-only", "other-or-mixed"], cancers: ["gist"] },
  // The advanced anal cancer subtype includes local recurrence. NCI9673 required metastases.
  analExtent: { values: ["inoperable-local-recurrence", "metastatic", "operable-local-recurrence"], cancers: ["anal"] },
  /** Earlier checkpoint therapy matters when considering another PD-1 antibody. */
  analPriorPd1: { values: ["none", "given"], cancers: ["anal"] },
  /** ANCHOR studied biopsy-confirmed anal HSIL in people living with HIV aged at least 35. */
  analHsilPopulation: { values: ["hiv-age-35-plus-biopsy-confirmed", "outside-anchor"], cancers: ["anal"] },
} as const;
