const PROSTATE = ["prostate"] as const;
const RCC = ["rcc"] as const;
const UROTHELIAL = ["urothelial"] as const;

export const gu = {
  /** Cambridge Prognostic Group assigned by the team (NG131 table 1). Other risk systems stay unclassified here. */
  prostateCpg: { values: ["1", "2", "3", "4", "5"], cancers: PROSTATE },
  /** The aid distinguishes declining immediate treatment from ruling out curative treatment altogether. */
  radicalTreatment: { values: ["considering", "prefer-avoid", "not-suitable"], cancers: PROSTATE },
  // A study requiring castration resistance but no specific metastatic status
  // can include both resistant states without including hormone-sensitive disease.
  prostateDiseaseState: { values: ["mhspc", "mcrpc", "nmcrpc"], cancers: PROSTATE },
  /** CHAARTED volume: visceral metastases or four or more bone metastases with one beyond the spine and pelvis. */
  metastaticVolume: { values: ["high", "low"], cancers: PROSTATE },
  /** Metastatic at first diagnosis, or after earlier treatment of localised disease. */
  mhspcPresentation: { values: ["de-novo", "metachronous"], cancers: PROSTATE },
  /** LATITUDE high risk: two or more of Gleason 8 or more, three or more bone lesions, measurable visceral metastasis. */
  latitudeRisk: { values: ["high", "low"], cancers: PROSTATE },
  /** Abiraterone, enzalutamide, apalutamide or darolutamide already given, in any setting. */
  priorArpi: { values: ["given", "not-given"], cancers: PROSTATE },
  /** How soon the last androgen receptor pathway inhibitor failed. CARD required 12 months or less. */
  arpiProgression: { values: ["within-12-months", "after-12-months"], cancers: PROSTATE },
  /** PSMA PET as each trial read it. VISION used 68Ga-PSMA-11. TheraP also excluded FDG-discordant disease. */
  psmaPet: { values: ["positive", "negative"], cancers: PROSTATE },
  /** Pathology after radical resection. Positive nodes take precedence over local stage. */
  urothelialPathology: { values: ["t2-n0", "t3-4a-or-node-positive", "other"], cancers: UROTHELIAL },
  /** The CheckMate 274 residual-disease route specifically required cisplatin before surgery. */
  urothelialNac: { values: ["cisplatin-based", "other-platinum", "non-platinum", "none"], cancers: UROTHELIAL },
  urothelialMargins: { values: ["negative", "microscopic-positive"], cancers: UROTHELIAL },
  /** When no neoadjuvant cisplatin was given, trials differed on why adjuvant cisplatin was omitted. */
  adjuvantCisplatin: { values: ["ineligible-or-declined", "omitted-by-clinician", "planned"], cancers: UROTHELIAL },
  /** JAVELIN used the trial SP263 definition, distinct from tumour-cell staining in CheckMate 274. */
  javelinPdL1: { values: ["positive", "negative"], cancers: UROTHELIAL },
  /** Separate induction chemotherapy from first-line combinations containing a checkpoint inhibitor. */
  urothelialFirstLine: { values: ["gemcitabine-platinum-alone", "ev-pembrolizumab", "nivolumab-gemcitabine-cisplatin", "other"], cancers: UROTHELIAL },
  /*
   * Added for renal cell carcinoma (src/data/reasoning/rcc-treatment). First-line trials report the same comparison
   * separately by IMDC risk group, and the adjuvant trials differ in which histologies they admitted.
   */
  /** IMDC (Heng) prognostic group at the start of first-line systemic treatment: no, one or two, or three or more risk factors. */
  imdcRisk: { values: ["favorable", "intermediate", "poor"], cancers: RCC },
  /** Histology of the tumour: clear-cell, or any other (papillary, chromophobe, unclassified), which the first-line and adjuvant trials largely excluded. */
  rccHistology: { values: ["clear-cell", "non-clear-cell"], cancers: RCC },
  // KEYNOTE-426, Fig. 4 (PMID 40750932). Each signature needs evaluable tumour RNA.
  // The T-cell profile uses the first tertile and the angiogenesis score uses the median.
  rccTCellInflamedGep: { values: ["low", "non-low"], cancers: RCC },
  rccAngiogenesisSignature: { values: ["below-median", "at-or-above-median"], cancers: RCC },
  // Testicular germ cell tumours (src/data/reasoning/testicular-gct).
  /** Where a testicular germ cell tumour stands: stage I after orchidectomy, small-volume stage II, metastatic before chemotherapy, or relapsed after it. */
  tgctSetting: { values: ["stage-i", "stage-iia-iib", "metastatic-first-line", "relapsed", "other"], cancers: ["testicular"] },
  /** Lymphovascular invasion in the removed testicle, which sorts stage I non-seminoma by relapse risk. */
  tgctLvi: { values: ["present", "absent"], cancers: ["testicular"] },
  /** Retroperitoneal node size in stage II, as SEMS drew it. */
  tgctNodeSize: { values: ["1-to-3cm", "larger"], cancers: ["testicular"] },
  /** IGCCCG prognostic group of metastatic disease. */
  tgctIgcccg: { values: ["good", "intermediate", "poor"], cancers: ["testicular"] },
  /** Fall in alpha-fetoprotein and hCG after one cycle of BEP, as GETUG 13 read it. */
  tgctMarkerDecline: { values: ["favourable", "unfavourable"], cancers: ["testicular"] },
  /** Whether bleomycin can be given safely (lungs, kidney function, age), as the treating team judges. */
  tgctBleomycin: { values: ["suitable", "unsuitable"], cancers: ["testicular"] },
  /** Best response to first-line chemotherapy, which the second-line TIP study selected on. */
  tgctFirstLineResponse: { values: ["complete-response", "other"], cancers: ["testicular"] },
  // Use the treating team's risk and BCG classification. A recurrence alone cannot establish unresponsiveness.
  nmibcRisk: { values: ["low", "intermediate", "high", "very-high", "other"], cancers: ["non-muscle-invasive-bladder-cancer"] },
  nmibcBcgStatus: { values: ["naive", "unresponsive-cis", "unresponsive-papillary", "other"], cancers: ["non-muscle-invasive-bladder-cancer"] },
  nmibcSurgery: { values: ["considering", "declined", "unfit"], cancers: ["non-muscle-invasive-bladder-cancer"] },
  nmibcInstillation: { values: ["safe", "avoid"], cancers: ["non-muscle-invasive-bladder-cancer"] },
  // The cancer id distinguishes chest from retroperitoneum. Only a small localised
  // retroperitoneal seminoma has the separate radiotherapy discussion.
  egctCourse: { values: ["workup", "first", "residual", "salvage", "other"], cancers: ["extragonadal-germ-cell-tumour"] },
  egctHistology: { values: ["seminoma", "nonseminoma", "other"], cancers: ["extragonadal-germ-cell-tumour"] },
  egctRisk: { values: ["good", "good-local", "intermediate", "poor"], cancers: ["extragonadal-germ-cell-tumour"] },
  egctBleomycin: { values: ["suitable", "avoid"], cancers: ["extragonadal-germ-cell-tumour"] },
  // Penile SCC. The primary tumour and the groins are separate decisions even at the same visit.
  penileHistology: { values: ["squamous", "other"], cancers: ["penile"] },
  penileSetting: { values: ["superficial", "invasive-glans", "extensive", "cn0-low", "cn0-intermediate", "cn0-high",
    "mobile", "bulky-mobile", "fixed-or-pelvic", "unresectable", "metastatic", "other"], cancers: ["penile"] },
  penilePrior: { values: ["none", "platinum", "platinum-and-checkpoint", "other"], cancers: ["penile"] },
  penileMarker: { values: ["msi-high-or-dmmr", "tmb-high", "neither"], cancers: ["penile"] },
} as const;
