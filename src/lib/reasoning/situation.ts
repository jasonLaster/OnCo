import { z } from "zod";

/**
 * A SITUATION is the set of people a statement is about, written in a controlled vocabulary instead of a free-text
 * `setting` string, so that two situations can be compared by a program.
 *
 * A situation restricts some dimensions to a set of values and leaves the others open. "Triple-negative, stage II-III,
 * residual disease after neoadjuvant chemotherapy with pembrolizumab" restricts four dimensions; a trial population
 * that "did not require any particular neoadjuvant regimen" leaves the immunotherapy dimension open.
 *
 * Comparing the situation a claim is about with the population a result was measured in gives the applicability gaps
 * of `situationGaps`: the dimensions where the people measured are not the people the claim speaks for. That is
 * GRADE's indirectness, computed per dimension rather than judged once for the whole body of evidence.
 */
export const DIMENSIONS = {
  /** Receptor-defined breast cancer type. */
  receptorStatus: ["triple-negative", "hr-positive-her2-negative", "her2-positive"],
  /** Clinical stage before treatment, by AJCC group. */
  clinicalStage: ["I", "II", "III", "IV"],
  /**
   * Where in prevention or treatment the statement applies. For primary prevention the cancer
   * identifies the disease being prevented, without implying that participants have it.
   * `extended-adjuvant` (appended for the HER2-positive slice): after a completed course of adjuvant HER2-directed
   * treatment, as in ExteNET, where neratinib began once a year of trastuzumab had ended.
   */
  phase: ["neoadjuvant", "post-neoadjuvant", "adjuvant-after-primary-surgery", "metastatic-first-line", "metastatic-later-line", "extended-adjuvant", "metastatic-maintenance", "primary-prevention"],
  /** What surgery after neoadjuvant treatment found. */
  pathologicResponse: ["pcr", "rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
  /** Pembrolizumab or another PD-1/PD-L1 antibody given with neoadjuvant chemotherapy. */
  neoadjuvantImmunotherapy: ["given", "not-given"],
  /** Platinum in the neoadjuvant regimen. */
  neoadjuvantPlatinum: ["given", "not-given"],
  /** Anthracycline and taxane in the neoadjuvant regimen. */
  neoadjuvantAnthracyclineTaxane: ["given", "not-given"],
  germlineBrca: ["pathogenic-variant", "no-variant"],
  /**
   * Basal or non-basal within triple-negative disease, by PAM50 or by the immunohistochemical surrogate (CK5/6 or EGFR
   * positive) as each source defines it. A claim that rests on one definition says so in its statement.
   */
  intrinsicSubtype: ["basal", "non-basal"],
  /** Lymph nodes at surgery after neoadjuvant treatment. */
  residualNodes: ["ypn0", "ypn-positive"],
  /** Circulating tumour DNA after neoadjuvant treatment or surgery. */
  ctdna: ["detected", "not-detected"],
  /** Adjuvant pembrolizumab after surgery. */
  adjuvantImmunotherapy: ["given", "not-given"],
  /** Disease, when a statement borrows from outside breast cancer. */
  disease: ["breast-cancer", "melanoma", "solid-tumours"],
  /**
   * Hormone receptor status within a receptor group, for HER2-positive disease (added for the HER2-positive residual
   * slice): ExteNET's residual-disease result and Yau's HER2-positive models are reported separately for HR-positive
   * and HR-negative disease. A dimension rather than new `receptorStatus` values, because "her2-positive" already
   * holds both and the values of one dimension must not overlap.
   */
  hormoneReceptor: ["positive", "negative"],
  /**
   * HER2-directed treatment given with neoadjuvant chemotherapy: trastuzumab alone (`single`) or trastuzumab with
   * pertuzumab or another HER2 agent (`dual`). KATHERINE enrolled mostly after trastuzumab alone, DESTINY-Breast05
   * mostly after dual blockade; the reader today has usually had dual blockade.
   */
  neoadjuvantHer2Therapy: ["single", "dual", "not-given"],
  /**
   * HER2-directed treatment completed after surgery before the statement applies: the background an extended-adjuvant
   * trial's patients had (ExteNET: trastuzumab; none had trastuzumab emtansine), or the adjuvant drug a prognostic
   * cohort was treated with.
   */
  adjuvantHer2Therapy: ["trastuzumab", "trastuzumab-pertuzumab", "trastuzumab-emtansine", "trastuzumab-deruxtecan"],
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
  driverAlteration: ["egfr-sensitizing", "alk-rearranged", "no-egfr-alk", "ros1-rearranged", "ret-rearranged", "met-exon14-skipping",
    "braf-v600e", "kras-g12c", "ntrk-fusion", "her2-mutant", "egfr-exon20-insertion"],
  /**
   * PD-L1 on tumour cells, in the bands lung trials use. The assays differ (IMpower010 SP263 tumour cells, PEARLS
   * 22C3 tumour proportion score); a claim that names a band says whose.
   */
  pdl1TumourCells: ["below-1", "1-to-49", "50-or-more"],
  /** Before treatment, radiotherapy-only means combined treatment declined or unsuitable AND radical radiation suitable.
   * Neither means both are unsuitable. Consolidation still requires no progression during or after treatment. */
  nsclcCrt: ["planning-concurrent", "after-concurrent-stable", "after-sequential-stable", "progressed", "suitable", "radiotherapy-only", "neither"],
  /** Use the edition the report names. Keep the resection trials' unsplit II separate from the local aid's IIA and IIB. */
  lungStage: ["IA", "IB", "II", "IIIA", "IIIB", "IIA", "IIB"],
  /** The AJCC/UICC edition a stage was assigned in: the same label holds different people in the seventh and eighth. */
  stagingEdition: ["ajcc-7", "ajcc-8"],
  /** Platinum-based adjuvant chemotherapy after resection, before the treatment the statement is about. */
  adjuvantChemotherapy: ["given", "not-given"],
  /**
   * Positive axillary lymph nodes counted at surgery (pN, or ypN after neoadjuvant treatment). Added for the adjuvant
   * CDK4/6 slice: monarchE, NATALEE and PALLAS draw their risk groups on the node count, not on stage alone.
   */
  axillaryNodes: ["none", "1-3", "4-or-more"],
  /** Ki-67 index of the primary tumour, at the 20% cut monarchE used for its cohort 2 and its Ki-67 analyses. */
  ki67: ["below-20-percent", "20-percent-or-more"],
  /** Histologic grade of the primary tumour: monarchE's cohort 1 admits one to three nodes only with grade 3 (or a tumour of 5 cm or more). */
  histologicGrade: ["1", "2", "3"],
  /*
   * The dimensions below were added for colon cancer (src/data/reasoning/colon-adjuvant). `cancer` is a flat corpus id
   * with no "contains" relation, so a trial of colon and rectal cancer together cannot show as broader than a claim
   * about colon cancer through `cancer`; that slice sets `cancer: "colorectal"` throughout and narrows by `primarySite`.
   * `clinicalStage` and `phase` carry over; the existing `ctdna` dimension carries the result after surgery.
   */
  /** Where the primary tumour was, for trials that enrolled colon and rectal cancer together (SCOT, QUASAR). */
  primarySite: ["colon", "rectum"],
  /**
   * The pathologic risk group inside stage III colon cancer that the IDEA collaboration defined and NICE NG151 names:
   * T1 to T3 with N1, against T4, N2 or both. The duration of oxaliplatin turns on it; stage alone cannot tell them apart.
   */
  stageIIIRiskGroup: ["t1-3-n1", "t4-or-n2"],
  /**
   * Stage II disease with or without a clinicopathologic high-risk feature (T4, obstruction or perforation, fewer than
   * 12 nodes examined, lymphovascular or perineural invasion, poor differentiation), as each source defines it.
   */
  stageIIRisk: ["high-risk", "low-risk"],
  /** Mismatch repair status of the tumour; deficient repair and high microsatellite instability are read as one, as each source defines it. */
  mismatchRepair: ["deficient", "proficient"],
  // Primary location uses PARADIGM's split. An unreported side or biomarker stays unset.
  primarySide: ["left", "right"],
  rasStatus: ["wild-type", "kras-g12c", "other-mutant"],
  // brafV600 alone cannot distinguish V600E from another V600 substitution, or exclude non-V600 variants.
  brafStatus: ["wild-type", "v600e", "other-mutant"],
  her2Status: ["amplified", "not-amplified"],
  priorCrcLines: ["one", "two", "three-or-more"],
  // MOUNTAINEER also required anti-VEGF therapy and, for dMMR, checkpoint inhibition unless contraindicated.
  crcMountaineerPrior: ["meets", "outside"],
  // RAISE required progression during or within six months of first-line bevacizumab, oxaliplatin and a fluoropyrimidine.
  crcRaiseProgression: ["meets", "outside"],
  crcTripletFitness: ["meets-tribe2", "outside"],
  priorRafMekEgfr: ["none", "given"],
  priorKrasG12c: ["none", "given"],
  // Progression or intolerance after fluoropyrimidine, oxaliplatin and irinotecan.
  crcChemoRefractory: ["yes", "no"],
  // FRESCO-2 required prior standard therapies and progression or intolerance on either salvage agent.
  crcSalvage: ["neither", "after-trifluridine-tipiracil", "after-regorafenib", "after-both"],
  // Rectal trial criteria overlap. Meeting one set does not imply meeting or failing either of the others.
  rectalRapidoRisk: ["high-on-mri", "other"],
  rectalProdige23: ["eligible", "outside-criteria"],
  rectalProspect: ["eligible", "outside-criteria"],
  /** Clinical restaging after neoadjuvant therapy, before any decision to defer surgery. */
  rectalResponse: ["complete", "near-complete", "incomplete"],
  /** Pathologic stage III at resection, split by preoperative exposure for NG151 1.3.15. */
  rectalStageIIIPreop: ["none", "short-course-rt-alone", "long-course-crt", "tnt"],
  /** Age at entry, in the band the adjuvant oxaliplatin literature splits at. */
  ageBand: ["under-70", "70-or-older"],
  // Breast local treatment. Separate planned surgery from pathology known only after it.
  // Clinical response on examination and pathological response at surgery are separate observations.
  baselineNodalStatus: ["cN0", "cN1", "cN2-3"],
  postNeoadjuvantClinicalNodes: ["ycN0", "ycN-positive"],
  postNeoadjuvantPathNodes: ["ypN0", "ypN-itc", "ypN-micro", "ypN-macro"],
  axillaryStagingMethod: ["slnb-standard", "slnb-3plus-dual-tracer", "targeted-axillary-dissection", "alnd"],
  /** Verify operable, non-inflammatory cT1–3 M0 with needle-proven N1, preoperative chemotherapy,
   * clear margins and pathological staging by at least two sentinel nodes or dissection per B-51. */
  breastB51Criteria: ["meets", "outside"],
  /** SUPREMO pathology after primary surgery. pT1–2N1, pT3N0 or pT2N0 with grade 3 or lymphovascular invasion. */
  breastSupremoRisk: ["intermediate", "outside"],
  breastProcedure: ["planning", "conservation", "mastectomy"],
  /** Operation being discussed on the affected side. Contralateral surgery is a separate decision. */
  mastectomyType: ["nipple-sparing", "skin-sparing", "total-simple", "breast-conserving"],
  /** Clinical or imaging involvement takes precedence over distance. Middle band is >1 through 2 cm. */
  tumourToNippleDistance: ["up-to-1cm", "1-to-2cm", "over-2cm", "nipple-involved"],
  nippleMargin: ["negative", "positive", "not-assessed"],
  breastFocality: ["unifocal", "multifocal-multicentric"],
  contralateralRisk: ["average", "germline-brca-or-high-risk"],
  /** Whether clear margins, acceptable shape and planned radiotherapy are feasible together. */
  conservationWithRt: ["feasible", "unsuitable"],
  /** How nodal disease was found matters even at the same node count. Sentinel values follow a clinically negative axilla. */
  axillaryFinding: ["clinically-negative", "needle-positive", "sentinel-micro", "sentinel-1-2-macro", "sentinel-more-macro"],
  /** The complete NICE NG101 1.13.7 definition, including margins, age and willingness to take endocrine therapy. */
  breastRtOmission: ["meets-ng101", "outside-ng101"],
  /** Findings after primary mastectomy. Involved margins or nodal macrometastases take precedence over T category. */
  postMastectomyRisk: ["macro-or-involved-margin", "node-negative-t3-t4-clear", "low"],
  /** Whole-breast irradiation with systemic treatment, the setting for the axillary discussion in NG101 1.4.13. */
  wholeBreastRtWithSystemic: ["planned", "not-planned"],
  // Breast radiotherapy. The two reconstruction trials used 16 fractions, outside these schedule bands.
  breastRtField: ["whole-breast", "partial-breast", "regional-nodal", "chest-wall-pmrt"],
  breastRtSchedule: ["ultra-hypofractionated-5f", "moderate-hypofractionated-15f", "conventional-25f"],
  breastReconstruction: ["none", "implant", "autologous"],
  concurrentSystemicRt: ["none", "capecitabine", "olaparib", "pembrolizumab"],
  /** Local BCC risk is a clinical assessment incorporating site, size, borders, histology and host factors. */
  bccRisk: ["low", "high"],
  bccSubtype: ["superficial", "nodular", "other"],
  bccPresentation: ["primary", "recurrent"],
  bccSite: ["face", "other-head-neck", "elsewhere"],
  /** BAD R18 limits nonsurgical alternatives to people who cannot have or decline standard excision. */
  bccExcision: ["suitable-and-accepted", "unsuitable-or-declined"],
  /** Cambridge Prognostic Group assigned by the team (NG131 table 1). Other risk systems stay unclassified here. */
  prostateCpg: ["1", "2", "3", "4", "5"],
  /** The aid distinguishes declining immediate treatment from ruling out curative treatment altogether. */
  radicalTreatment: ["considering", "prefer-avoid", "not-suitable"],
  /** Anatomical extent before treatment. For gastric cancer locally advanced here means unresectable. Operability also depends on fitness. */
  resectability: ["resectable", "borderline", "locally-advanced", "metastatic"],
  /** WHO/ECOG scale. A Karnofsky threshold is not converted into a WHO/ECOG score. */
  performanceStatus: ["0-1", "2", "3-4"],
  /** Clinical fitness categories used by the pancreatic aid, distinct from trial performance scores. */
  treatmentFitness: ["fit", "less-fit", "not-fit"],
  /** Obstructive jaundice affects drainage before surgery or chemotherapy. */
  obstructiveJaundice: ["yes", "no"],
  /** Largest visible polyp, in the whole-millimetre bands of the joint European guideline. */
  polypSizeBand: ["le5", "6to9", "ge10"],
  /** Age over 60, PSC, Asian ethnicity or sessile morphology (including focal wall thickening over 4 mm). */
  polypRiskFactors: ["none", "one-or-more", "uncertain"],
  /** Reaching 10 mm takes precedence over growth by 2 mm during the two-year surveillance period. */
  polypGrowth: ["first", "stable-before-two-years", "stable-at-two-years", "grew-2mm-in-two-years", "reached-10", "gone"],
  polypSymptoms: ["unexplained-biliary", "absent-or-explained"],
  polypSurgery: ["fit-and-accepts", "fit-undecided", "unsuitable-or-declined"],
  // First-line ovarian maintenance. Missing or inconclusive assays leave the dimension open.
  hrdStatus: ["hrd-positive", "hrd-negative"],
  /** A tumour test can detect inherited or acquired variants. It does not establish germline status. */
  tumourBrca: ["mutated", "wild-type"],
  /** Clinical response after first-line platinum. PAOLA-1 also enrolled patients with no evidence of disease. */
  platinumResponse: ["complete-or-partial", "no-evidence-of-disease", "stable", "progressed"],
  firstLineBevacizumab: ["given", "not-given"],
  ovarianGrade: ["high-grade", "low-grade"],
  /** Surgical entry criterion for stage III PRIMA (NCT02655016). Stage IV was eligible regardless. */
  ovarianSurgery: ["upfront-complete", "upfront-residual", "interval", "inoperable"],
  /** Incidental gallbladder cancer. The duct margin belongs to the index specimen, even after completion surgery. */
  gallbladderT: ["tis", "t1a", "t1b", "t2", "t3", "t4", "tx"],
  cysticDuctMargin: ["clear", "involved", "unknown"],
  gallbladderOperation: ["after-cholecystectomy", "after-definitive-resection"],
  /** The aid combines vessel and nerve invasion. A positive answer does not identify which was present. */
  gallbladderInvasion: ["present", "absent", "unknown"],
  // Metastatic HR-positive breast cancer. Leave untested or inconclusive results open.
  esr1Mutation: ["mutated", "wild-type"],
  /** PIK3CA takes precedence when alterations coexist. AKT1 or PTEN alone cannot select the SOLAR-1 cohort. */
  pi3kAktPten: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca", "unaltered"],
  /** Within IHC 0, ultralow requires membrane staining. An unspecified IHC 0 cannot assign either category. */
  her2LowStatus: ["her2-low", "her2-ultralow", "her2-zero"],
  gallbladderSpill: ["intact", "bag", "perforated", "unknown"],
  // Metastatic TNBC. Combined positive score includes immune cells, unlike lung tumour-cell staining.
  pdl1Cps: ["below-10", "10-or-more"],
  /** Prior therapy or comorbidity can preclude a checkpoint inhibitor even at high CPS. */
  checkpointEligibility: ["eligible", "ineligible"],
  /** Within HER2-negative breast cancer, low means IHC 1+ or IHC 2+ with negative ISH. */
  her2Expression: ["zero", "low"],
  /** First-line NSCLC chemotherapy backbones differ by histology. */
  nsclcHistology: ["non-squamous", "squamous"],
  /** A later line alone does not establish progression on this ALK inhibitor. */
  lorlatinibProgression: ["progressed", "no-progression"],
  // CE.6 used 65 for eligibility. Fitness is a separate clinical assessment.
  mgmtMethylation: ["methylated", "unmethylated", "indeterminate"],
  gbmAgeGroup: ["under-65", "65-or-older"],
  /** EF-14 randomised only after chemoradiation, excluding progressive disease. */
  gbmSetting: ["initial", "maintenance-without-progression"],
  /**
   * Brain metastases at the treatment decision. HER2CLIMB and DESTINY-Breast12 pool the two active groups.
   * `leptomeningeal` (appended in Wave 15B): leptomeningeal disease, with or without parenchymal brain metastases, which
   * takes precedence over the parenchymal values because trials that admit brain metastases usually exclude it.
   */
  cnsMetastasisStatus: ["none", "stable-treated", "active-untreated", "active-progressing", "leptomeningeal"],
  // A study requiring castration resistance but no specific metastatic status
  // can include both resistant states without including hormone-sensitive disease.
  prostateDiseaseState: ["mhspc", "mcrpc", "nmcrpc"],
  /** CHAARTED volume: visceral metastases or four or more bone metastases with one beyond the spine and pelvis. */
  metastaticVolume: ["high", "low"],
  /** Metastatic at first diagnosis, or after earlier treatment of localised disease. */
  mhspcPresentation: ["de-novo", "metachronous"],
  /** LATITUDE high risk: two or more of Gleason 8 or more, three or more bone lesions, measurable visceral metastasis. */
  latitudeRisk: ["high", "low"],
  /** Abiraterone, enzalutamide, apalutamide or darolutamide already given, in any setting. */
  priorArpi: ["given", "not-given"],
  priorTaxane: ["given", "not-given"],
  /** How soon the last androgen receptor pathway inhibitor failed. CARD required 12 months or less. */
  arpiProgression: ["within-12-months", "after-12-months"],
  /** PSMA PET as each trial read it. VISION used 68Ga-PSMA-11. TheraP also excluded FDG-discordant disease. */
  psmaPet: ["positive", "negative"],
  /** PROfound cohort A was BRCA1, BRCA2 or ATM. Cohort B had one of twelve other repair genes. */
  hrrAlteration: ["brca1-brca2-atm", "other-hrr", "none-detected"],
  // Urothelial and biliary tract cancers. Cisplatin ineligibility alone does not establish carboplatin eligibility.
  platinumFitness: ["cisplatin", "carboplatin-only", "neither"],
  /** Pathology after radical resection. Positive nodes take precedence over local stage. */
  urothelialPathology: ["t2-n0", "t3-4a-or-node-positive", "other"],
  /** The CheckMate 274 residual-disease route specifically required cisplatin before surgery. */
  urothelialNac: ["cisplatin-based", "other-platinum", "non-platinum", "none"],
  urothelialMargins: ["negative", "microscopic-positive"],
  /** When no neoadjuvant cisplatin was given, trials differed on why adjuvant cisplatin was omitted. */
  adjuvantCisplatin: ["ineligible-or-declined", "omitted-by-clinician", "planned"],
  /** JAVELIN used the trial SP263 definition, distinct from tumour-cell staining in CheckMate 274. */
  javelinPdL1: ["positive", "negative"],
  /** Separate induction chemotherapy from first-line combinations containing a checkpoint inhibitor. */
  urothelialFirstLine: ["gemcitabine-platinum-alone", "ev-pembrolizumab", "nivolumab-gemcitabine-cisplatin", "other"],
  // Cutaneous melanoma (src/data/reasoning/melanoma-io). `clinicalStage` and `phase` carry over.
  /** BRAF V600 mutation in the tumour, by the assay each trial required. Untested leaves the dimension open. */
  brafV600: ["mutant", "wild-type"],
  /**
   * How stage III nodal disease was found: clinically detectable (palpable or on imaging, and biopsied), as NADINA and
   * S1801 required, or only microscopically in a sentinel node. The adjuvant trials admitted both.
   */
  melanomaNodalPresentation: ["clinically-detected", "sentinel-node-only"],
  /** Where the primary arose. Acral melanoma counts as cutaneous here. Trials that exclude only uveal disease admit mucosal. */
  melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal", "uveal"],
  /*
   * Added for renal cell carcinoma (src/data/reasoning/rcc-treatment). First-line trials report the same comparison
   * separately by IMDC risk group, and the adjuvant trials differ in which histologies they admitted.
   */
  /** IMDC (Heng) prognostic group at the start of first-line systemic treatment: no, one or two, or three or more risk factors. */
  imdcRisk: ["favorable", "intermediate", "poor"],
  /** Histology of the tumour: clear-cell, or any other (papillary, chromophobe, unclassified), which the first-line and adjuvant trials largely excluded. */
  rccHistology: ["clear-cell", "non-clear-cell"],
  // KEYNOTE-426, Fig. 4 (PMID 40750932). Each signature needs evaluable tumour RNA.
  // The T-cell profile uses the first tertile and the angiogenesis score uses the median.
  rccTCellInflamedGep: ["low", "non-low"],
  rccAngiogenesisSignature: ["below-median", "at-or-above-median"],
  /*
   * Added for diffuse large B-cell lymphoma (src/data/reasoning/dlbcl-treatment), the first haematologic slice. Lymphoma
   * is staged by the line of treatment and by when the last one failed, not by receptor status or pathologic stage.
   */
  /** Line of systemic therapy the statement is about: first-line treatment, the line after one failure, or after two or more. */
  dlbclLine: ["first-line", "second-line", "third-line-or-later"],
  /** International Prognostic Index at diagnosis. POLARIX enrolled the intermediate and high-risk groups. */
  dlbclIpi: ["0-1", "2", "3-5"],
  /** When first-line therapy failed. The second-line CAR T-cell trials took the first two values; late relapse was excluded. */
  dlbclRelapseTiming: ["primary-refractory", "relapse-within-12-months", "relapse-after-12-months"],
  /** Fit for high-dose chemotherapy with autologous stem-cell transplantation, as each trial defined it. */
  transplantEligibility: ["eligible", "ineligible"],
  /** Cell of origin by gene-expression profiling unless a claim says immunohistochemistry (Hans algorithm); the two disagree. */
  dlbclCellOfOrigin: ["abc", "gcb", "unclassified"],
  /** CD19 CAR T-cell therapy given before the treatment the statement is about. */
  priorCarT: ["given", "not-given"],
  // Myeloma. Each prior-line count can sit in more than one trial's entry window.
  myelomaSetting: ["newly-diagnosed", "relapsed-refractory"],
  myelomaTransplant: ["eligible", "ineligible", "deferred"],
  myelomaAge: ["18-70", "71-79", "80", "over-80"],
  myelomaFrailty: ["fit-or-intermediate", "frail"],
  priorMyelomaLines: ["one", "two", "three", "four", "five-or-more"],
  lenalidomideRefractory: ["yes", "no"],
  // All three classes means a proteasome inhibitor, an immunomodulatory drug and an anti-CD38 antibody.
  myelomaExposure: ["pi-imid-only", "triple-class", "triple-class-refractory", "other"],
  lastRegimenRefractory: ["yes", "no"],
  priorBcma: ["none", "car-t", "adc", "car-t-and-adc", "bispecific-or-other"],

  /** Gastric scoring. ToGA also admitted amplified tumours with little protein expression. */
  gastricHer2: ["negative", "ihc-3", "ihc-2-ish-positive", "ihc-0-1-fish-positive"],
  /** The breast CPS split at ten cannot distinguish the gastric trial populations. */
  gastricCps: ["below-1", "1-to-4", "5-to-9", "10-or-more"],
  /** Moderate or strong membranous CLDN18 staining in at least 75% of tumour cells. */
  cldn182: ["positive", "negative"],
  // Unresectable HCC need not be metastatic. Ablation need not involve surgery.
  hccSetting: ["unresectable-first-line", "high-risk-after-resection", "high-risk-after-ablation", "tace-eligible", "other"],
  childPugh: ["a", "b7", "b8-9", "c"],
  // IMbrave150 required endoscopy, management of varices and no variceal bleed in the previous six months.
  hccVarices: ["screened-and-managed", "unscreened", "untreated-high-risk", "recent-variceal-bleed"],
  // Time since the most recent gastrointestinal bleed, including non-variceal events.
  hccGiBleeding: ["within-28-days", "over-28-days-to-six-months", "over-six-to-twelve-months", "none-within-year"],

  // A reproductive goal and a reason for testing describe different decisions.
  menopausalStatus: ["premenopausal", "postmenopausal"],
  /**
   * What the person wants for their fertility before treatment. Scoped to every cancer since Wave 15B: a gonadotoxic
   * regimen is given in many. `future-pregnancy` is the wish to keep the possibility of a biological child, whether the
   * pregnancy would be the patient's or a partner's; `ovarian-protection` applies only to ovarian function.
   */
  fertilityGoal: ["ovarian-protection", "future-pregnancy", "not-applicable"],
  // Time to recurrence after adjuvant chemotherapy differs across first-line trials.
  endometrialHistory: ["untreated", "adjuvant-under-6m", "adjuvant-6-to-under-12m", "adjuvant-at-least-12m",
    "progression-after-platinum-no-prior-pd-or-vegf", "prior-pd-or-vegf", "other"],
  // The cervical CPS cut is below the breast cancer cut. A score below ten cannot decide it.
  cervicalCps: ["below-1", "1-or-more"],
  // Use the edition each report used. Do not translate a later FIGO stage automatically.
  cervicalFigo2014: ["ib2-iib-node-positive", "iii-iva", "other"],
  cervicalFigo2008: ["ib1-node-positive", "ib2-iib", "iiib", "iva", "other"],
  surveillanceContext: ["asymptomatic-curative-follow-up", "new-symptoms-or-suspicion"],

  // Prior advanced disease treatment at progression. GemCis with immunotherapy
  // belongs to other gemcitabine regimens, outside the ABC-06 comparison.
  biliaryProgression: ["gemcis-alone", "other-gemcitabine", "fluorouracil-without-gemcitabine", "other", "none"],
  priorBiliaryLines: ["one", "two", "three-or-more"],
  idh1Mutation: ["mutant", "wild-type"],
  fgfr2Alteration: ["fusion-or-rearrangement", "other", "none"],
  // The HERIZON trial required amplification in addition to tumour staining.
  biliaryHer2: ["amplified-ihc-3-plus", "amplified-ihc-2-plus", "other"],
  priorIdhInhibitor: ["given", "none"],
  priorSelectiveFgfrInhibitor: ["given", "none"],
  priorHer2Targeted: ["given", "none"],

  /*
   * Organ function, toxicity history and assay provenance (Wave 9B). No trial population in the graph is written on
   * these yet, so no option reads them; `patient-safety.ts` reads them instead, as safety gates on what an option gives,
   * and reports any a model leaves unread. Each is a fact about the patient, never about the evidence.
   */
  /**
   * Creatinine clearance in mL/min, banded at 60 and 30. Below 60 is the renal criterion of the consensus definition of
   * cisplatin ineligibility used in urothelial cancer (Galsky and colleagues). An eGFR is not converted into a band.
   */
  renalFunction: ["crcl-60-or-higher", "crcl-30-to-59", "crcl-under-30"],
  /** Left ventricular ejection fraction against the threshold the treating team uses for anthracyclines and HER2-directed drugs. */
  cardiacFunction: ["lvef-preserved", "lvef-reduced"],
  /** Peripheral neuropathy before treatment, by CTCAE grade. */
  baselineNeuropathy: ["none-or-grade-1", "grade-2-or-higher"],
  /** A history of non-infectious interstitial lung disease or pneumonitis, including drug-induced. */
  priorIld: ["none", "history-of-ild"],
  /**
   * Where the biomarker result that excluded a targeted treatment came from. A negative plasma ctDNA result with no
   * tissue test is not a negative test: a tumour that sheds little DNA reads negative whatever it carries.
   */
  specimenSource: ["tissue", "plasma-ctdna-negative-tissue-untested"],
  /** The PD-L1 immunohistochemistry assay behind a PD-L1 result. The assays are not interchangeable at every cut-point. */
  pdl1Assay: ["22c3", "28-8", "sp142", "sp263"],

  // Universal clinical safety dimensions (Wave 11A). Like the block above, facts about the patient read by the safety
  // gates of patient-safety.ts and by no trial population yet. A gate acts only on a value the patient states: a fact
  // left open is never read as normal, nor as a contraindication.
  /** Liver function: Child-Pugh class, or bilirubin and transaminases against the upper limit of normal. */
  hepaticFunction: ["adequate", "mildly-impaired", "moderately-impaired", "severely-impaired"],
  /** Oesophageal or gastric varices and bleeding risk, before an anti-VEGF drug. */
  varicesBleedingRisk: ["screened-and-managed", "unscreened", "untreated-high-risk-or-recent-bleed"],
  /** Dihydropyrimidine dehydrogenase (DPD) status from DPYD genotype or phenotype, before a fluoropyrimidine. */
  dpydStatus: ["normal-metaboliser", "intermediate-metaboliser", "poor-metaboliser"],
  /** UGT1A1 genotype, before irinotecan or sacituzumab govitecan. */
  ugt1a1Genotype: ["not-homozygous-28", "homozygous-28"],
  /** The corrected QT interval on a baseline ECG. */
  baselineQtc: ["qtc-480-or-below", "qtc-over-480"],
  /** Hepatitis B serology: surface antigen, or core antibody with the surface antigen negative (resolved infection). */
  hbvStatus: ["not-infected", "hbsag-positive", "resolved-anti-hbc-positive", "on-antiviral-prophylaxis"],
  /** A solid-organ transplant, or active autoimmune disease needing systemic treatment, before a checkpoint inhibitor. */
  immuneHistory: ["none", "solid-organ-transplant", "active-autoimmune-disease"],
  /** A CYP3A4 inhibitor or strong inducer among the medicines the patient takes. */
  cyp3a4Comedication: ["none", "strong-inhibitor", "strong-inducer", "moderate-inhibitor"],

  // Head and neck squamous cell carcinoma. KEYNOTE-048 cuts the PD-L1 combined positive score at 1 and 20,
  // KEYNOTE-689 at 1 and 10. Four bands let each trial's population be written as a union of them.
  hnsccCps: ["below-1", "1-to-9", "10-to-19", "20-or-more"],
  /** Progression within six months of platinum, as CheckMate 141 and KEYNOTE-040 enrolled; not-refractory is the first-line population. */
  hnsccPlatinumStatus: ["refractory", "not-refractory"],
  /** Primary treatment route for locally advanced disease: surgery first, or radiotherapy-based treatment without surgery. */
  hnsccPathway: ["surgery-based", "definitive-radiotherapy"],
  /** Whether cisplatin can be given with radiotherapy. Both de-escalation trials enrolled people who could receive it. */
  hnsccCisplatinFitness: ["eligible", "ineligible"],
  /** De-ESCALaTE enrolled only never-smokers or lifetime smokers under 10 pack-years; RTOG 1016 split at 10 and enrolled both. */
  hnsccSmokingRisk: ["under-10-pack-years", "10-or-more-pack-years"],

  oesophagealHistology: ["adenocarcinoma", "squamous", "other"],
  /** CheckMate 577 required chemoradiation before surgery and residual cancer despite clear margins. */
  oesophagealPretreatment: ["chemoradiation", "chemotherapy", "none"],
  oesophagealMargins: ["r0", "involved"],
  oesophagealPathology: ["residual", "complete-response"],
  /** The combined positive score includes immune cells. Tumour-cell staining has its own scale. */
  oesophagealCps: ["below-1", "1-to-9", "10-or-more"],
  /** Tumour area positivity, a separate assay used for tislelizumab. */
  oesophagealTap: ["below-5", "5-or-more"],
  // Chronic lymphocytic leukaemia. The first-line trials split on fitness for chemoimmunotherapy and on TP53; the
  // relapsed trials on which targeted drug came before. Cardiac and atrial fibrillation risk are not dimensions:
  // `cardiacFunction` is reserved for the safety gates, and the cardiac trade-offs are carried by safety claims.
  cllLine: ["first-line", "relapsed-refractory"],
  /** CLL13 and FLAIR enrolled people fit for chemoimmunotherapy; CLL14, GLOW and ELEVATE-TN enrolled older people or those with coexisting conditions. */
  cllFitness: ["fit-for-chemoimmunotherapy", "older-or-comorbid"],
  /** Deletion 17p or a TP53 mutation. CLL13 and GLOW excluded them; SEQUOIA treated them in a separate group. */
  cllTp53Status: ["intact", "del17p-or-tp53-mutated"],
  cllIghvStatus: ["mutated", "unmutated"],
  /** What the person has already had: ALPINE and ELEVATE-RR excluded a prior BTK inhibitor, MURANO and BRUIN CLL-322 excluded prior venetoclax. */
  cllPriorTargeted: ["targeted-therapy-naive", "btk-inhibitor-exposed", "venetoclax-exposed", "btk-inhibitor-and-venetoclax-exposed"],
  // Acute myeloid leukaemia. Fitness for intensive induction reuses `treatmentFitness`; IDH1 reuses `idh1Mutation`.
  /** Where in treatment the person is: VIALE-A, AGILE and QuANTUM-First began at diagnosis, QUAZAR AML-001 in first remission, ADMIRAL and AUGMENT-101 at relapse or refractory disease. */
  amlSetting: ["newly-diagnosed", "first-remission", "relapsed-refractory"],
  /** CPX-351 Study 301 enrolled newly diagnosed high-risk or secondary disease; the other first-line trials did not select on it. */
  amlOrigin: ["de-novo", "high-risk-or-secondary"],
  /** RATIFY enrolled FLT3 ITD or tyrosine kinase domain mutations, QuANTUM-First only ITD, and PARADIGM excluded FLT3 mutations. */
  flt3Status: ["itd-positive", "tkd-only", "wild-type"],
  /** AUGMENT-101 enrolled relapsed or refractory KMT2A-rearranged acute leukaemia in one cohort and NPM1-mutated AML in another. */
  kmt2aNpm1Status: ["kmt2a-rearranged", "npm1-mutated", "neither"],
  /** QUAZAR AML-001 enrolled people in first remission who were not candidates for stem-cell transplantation. */
  amlTransplantCandidate: ["candidate", "not-candidate"],
  // Limited- and extensive-stage SCLC are already separate child cancers. These values separate treatment decisions.
  sclcTreatmentPoint: ["initial-local-treatment", "after-concurrent-chemoradiotherapy", "after-atezolizumab-induction"],
  sclcPriorLines: ["one", "two-or-more"],
  // Recurrent ovarian cancer. Platinum sensitivity is the child cancer. Leave an untested or inconclusive assay open.
  /** FOLR1 immunohistochemistry. MIRASOL and SORAYA both required at least 75% of viable tumour cells at 2+ staining intensity or stronger. */
  folateReceptorAlpha: ["high", "not-high"],
  /** HER2 immunohistochemistry on the ovarian tumour. DESTINY-PanTumor02 enrolled IHC 3+ and IHC 2+ and reported them separately. */
  ovarianHer2: ["ihc-3-plus", "ihc-2-plus", "ihc-1-plus-or-0"],
  /** A PARP inhibitor at any earlier point. SOLO2, ARIEL3 and NOVA excluded it, and OReO required it. */
  priorParpInhibitor: ["exposed", "naive"],
  /** Bevacizumab at any earlier point. SORAYA and ROSELLA required it, and MIRASOL allowed it. */
  priorBevacizumab: ["given", "not-given"],
  flSetting: ["advanced-untreated-needing-treatment", "untreated-other", "relapsed-after-one-line", "relapsed-after-two-or-more-lines"],
  flRituximab: ["previously-treated-not-refractory", "refractory", "not-given"],
  flPriorChemoimmunotherapy: ["anti-cd20-and-alkylator", "other"],
  mclLine: ["first-line", "relapsed-refractory"],
  mclFrontlineGroup: ["age-18-to-65-transplant-fit", "age-65-or-older-without-planned-transplant", "other"],
  mclPriorTargeted: ["no-btk-or-bcl2-inhibitor", "bcl2-inhibitor-only", "covalent-btk-inhibitor", "covalent-btk-and-bcl2-inhibitors", "other-btk-inhibitor"],
  // Classical Hodgkin lymphoma. Risk groups and interim PET use the named trial criteria.
  chlSetting: ["ghsg-favourable", "eortc-favourable", "eortc-unfavourable", "advanced-untreated", "advanced-after-abvd", "high-risk-post-asct", "relapse-after-asct", "relapsed-asct-ineligible", "other"],
  chlAge: ["under-12", "12-14", "15", "16-17", "18-60", "61-70", "71-75", "over-75"],
  chlPetAfterAbvd: ["negative", "positive", "not-assessed"],
  chlPriorCheckpoint: ["none", "exposed"],
  chlPriorBv: ["none", "responded", "did-not-respond"],
  // Thyroid cancer (src/data/reasoning/thyroid-treatment). The differentiated trials enrolled papillary and follicular
  // disease together, so histology is written out on the thyroid parent. `dtcPathT` separates a single tumour of 1 cm
  // or less from several, because ESTIMABL2 randomised only the multifocal ones.
  thyroidHistology: ["differentiated", "medullary", "anaplastic"],
  thyroidSurgery: ["total-thyroidectomy", "lobectomy"],
  dtcPathT: ["t1a-unifocal", "t1a-multifocal", "t1b", "t2", "t3", "t4"],
  dtcNodes: ["n0-or-nx", "n1a", "n1b"],
  raiRefractory: ["refractory", "not-refractory"],
  thyroidPriorTki: ["none", "given"],
  mtcRetStatus: ["ret-mutant", "no-ret-mutation"],
  thyroidDiseaseCourse: ["progressive-or-symptomatic", "stable-and-asymptomatic"],
  netSetting: ["unresectable-first-line", "metastatic-first-line", "unresectable-progressive", "metastatic-progressive", "other"],
  netPrimary: ["pancreas", "midgut", "hindgut", "other-gastrointestinal", "lung", "other-extrapancreatic", "unknown-primary"],
  netGrade: ["grade-1", "grade-2", "grade-3", "lung-carcinoid", "poorly-differentiated"],
  netKi67: ["below-10", "10-through-20", "above-20-through-55", "above-55"],
  /** Positivity across target lesions on somatostatin receptor imaging. Missing or inconclusive imaging stays open. */
  netSstr: ["positive", "mixed-or-negative"],
  netFunctional: ["functioning", "nonfunctioning"],
  netPriorOctreotide: ["progressed-on-fixed-dose-octreotide", "other"],
  /** Progression or intolerance after the active therapy specified for this primary site in CABINET. */
  netCabinetPrior: ["qualifying-prior-therapy", "no-qualifying-prior-therapy"],
  netPriorPrrt: ["no-prrt-after-systemic-treatment", "no-prrt-no-systemic-treatment", "prior-prrt"],
  // Non-epithelioid includes sarcomatoid and biphasic tumours. Omit histology when unknown.
  mesoSetting: ["unresectable-first-line", "resectable-after-induction", "progressing-after-platinum", "other"],
  mesoHistology: ["epithelioid", "non-epithelioid"],
  mesoSurgicalFitness: ["fit", "unfit"],
  mesoBevacizumab: ["eligible", "unsuitable"],
  mesoCheckpointHistory: ["naive", "previously-treated"],
  // Acute lymphoblastic leukaemia (src/data/reasoning/all-treatment).
  /** Where a person is in treatment: before first therapy, in consolidation after remission, or after relapse or failure. */
  allSetting: ["newly-diagnosed", "consolidation", "relapsed-refractory"],
  allLineage: ["b-cell", "t-cell"],
  /** Philadelphia chromosome or BCR::ABL1. Leave an untested result open. */
  allPhStatus: ["ph-negative", "ph-positive"],
  /** Measurable residual disease after intensification, on the test the trial used. */
  allMrd: ["negative", "positive"],
  /** Age bands cut at the limits the leukaemia trials enrolled between. */
  allAge: ["under-1", "1-to-2", "3-to-17", "18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"],

  // Reproductive and pharmacogenomic safety, and receptor conversion (Wave 15B). Facts about the patient read by
  // reproductive-safety.ts and by no trial population yet. A gate acts only on a value the patient states.
  /**
   * The strongest CYP2D6 inhibitor among the medicines the patient takes, as the interaction tables grade it. The
   * tamoxifen label names paroxetine as a strong inhibitor; CPIC (2018) advises against prolonged overlap of tamoxifen
   * with strong and moderate inhibitors.
   */
  cyp2d6Comedication: ["none", "weak-inhibitor", "moderate-inhibitor", "strong-inhibitor"],
  /** Whether the patient is pregnant at the treatment decision. Left open where it cannot apply. */
  pregnancyStatus: ["not-pregnant", "pregnant"],
  /**
   * Receptor-defined type of a breast cancer on the primary tumour and on a biopsy of metastatic disease, kept apart
   * because the two can differ (receptor conversion). `receptorStatus`, which the options are written on, stays the
   * type the treatment decision rests on.
   */
  primaryReceptorStatus: ["triple-negative", "hr-positive-her2-negative", "her2-positive"],
  metastaticReceptorStatus: ["triple-negative", "hr-positive-her2-negative", "her2-positive"],
  // A negative molecular test and an untested tumour are different. Omit gistGenotype until tested.
  gistGenotype: ["kit-exon-11", "kit-exon-9", "pdgfra-d842v", "kit-pdgfra-wild-type"],
  gistSetting: ["resected-high-risk", "after-three-adjuvant-years", "advanced-first-line", "after-imatinib", "after-imatinib-sunitinib", "after-imatinib-sunitinib-regorafenib"],
  // Additional resistance mutations detected in circulating tumour DNA after imatinib.
  gistResistance: ["exon-17-18-only", "exon-13-14-only", "other-or-mixed"],
  // Chronic phase is a corpus subtype. These are decision points, not stages.
  cmlSetting: ["newly-diagnosed", "resistant-or-intolerant-after-one", "resistant-or-intolerant-after-multiple", "considering-discontinuation"],
  cmlMutation: ["t315i", "v299l", "neither"],
  // EURO-SKI required ≥3 years without TKI failure and ≥1 year of confirmed deep response.
  // The overlapping STIM1 group also had ≥2 years of undetectable disease on imatinib.
  cmlTfrHistory: ["euro-ski", "euro-ski-and-stim1", "insufficient"],
  cmlMonitoring: ["available", "unavailable"],
  // Adult soft-tissue sarcoma. Record high-grade myxoid disease separately for the preoperative trial.
  // A generic HLA-A*02 result does not establish an eligible allele. Omit untested markers.
  stsHistology: ["leiomyosarcoma", "liposarcoma", "high-grade-myxoid-liposarcoma", "synovial-sarcoma", "undifferentiated-pleomorphic-sarcoma", "malignant-peripheral-nerve-sheath-tumour"],
  stsSetting: ["high-risk-limb-trunk", "resectable-retroperitoneal", "advanced-first-line", "advanced-after-chemotherapy", "advanced-after-anthracycline-and-another"],
  stsHla: ["eligible-a02", "ineligible"],
  stsMageA4: ["positive", "negative"],
  stsPriorBackbone: ["anthracycline-or-ifosfamide", "neither"],
  stsAngiogenesisInhibitor: ["naive", "exposed"],
  /** Myelofibrosis prognostic risk group (IPSS or DIPSS) as the trials enrolled by it. */
  mfRisk: ["low", "intermediate-1", "intermediate-2", "high"],
  /** Platelet count in thousand millions per litre, cut where myelofibrosis trials and labels cut it. */
  mfPlatelets: ["below-50", "50-to-99", "100-or-more"],
  mfAnaemia: ["anaemic", "not-anaemic"],
  /** Whether a JAK inhibitor has been given before. */
  mfPriorJak: ["naive", "exposed"],
  pvRisk: ["low", "high"],
  /** Standing on hydroxyurea: never or briefly given, working, or failed or not tolerated. */
  pvHydroxyurea: ["naive", "responding", "resistant-or-intolerant"],
  pvSpleen: ["enlarged", "not-enlarged"],
  /** Whether phlebotomy is still needed to hold the haematocrit down. */
  pvPhlebotomy: ["dependent", "not-dependent"],
  // Cutaneous squamous cell and Merkel cell carcinoma (src/data/reasoning/cutaneous-scc-merkel).
  /** Where a skin squamous cell carcinoma stands: removed and irradiated but high risk, about to be operated on, or advanced. */
  csccSetting: ["high-risk-resected-irradiated", "resectable-before-surgery", "locally-advanced-not-curable", "recurrent-or-metastatic", "other"],
  mccSetting: ["completely-resected", "recurrent-locally-advanced", "metastatic"],
  /** Systemic therapy already given for advanced Merkel cell carcinoma. */
  mccPriorSystemic: ["none", "chemotherapy"],
  // Nasopharyngeal carcinoma (src/data/reasoning/nasopharyngeal-carcinoma).
  /** Where nasopharyngeal carcinoma stands: before curative treatment, after it with a year of more to decide, or recurrent or metastatic. */
  npcSetting: ["locoregionally-advanced-untreated", "after-induction-chemoradiotherapy", "recurrent-or-metastatic", "other"],
  /** The tumour and node groups the trials drew: N2-3 or T4N1 (CONTINUUM, DIPPER), and T3N1, which GEM2012 also enrolled. */
  npcRiskGroup: ["n2-3-or-t4n1", "t3n1", "other"],
  /** Systemic therapy already given for recurrent or metastatic disease, not as part of curative treatment. */
  npcPriorSystemic: ["none", "platinum"],
  /** Whether a PD-1 or PD-L1 antibody has been given at any stage. */
  npcPriorPd1: ["none", "given"],
  // The advanced anal cancer subtype includes local recurrence. NCI9673 required metastases.
  analExtent: ["inoperable-local-recurrence", "metastatic", "operable-local-recurrence"],
  /** Earlier checkpoint therapy matters when considering another PD-1 antibody. */
  analPriorPd1: ["none", "given"],
  /** ANCHOR studied biopsy-confirmed anal HSIL in people living with HIV aged at least 35. */
  analHsilPopulation: ["hiv-age-35-plus-biopsy-confirmed", "outside-anchor"],
  // Testicular germ cell tumours (src/data/reasoning/testicular-gct).
  /** Where a testicular germ cell tumour stands: stage I after orchidectomy, small-volume stage II, metastatic before chemotherapy, or relapsed after it. */
  tgctSetting: ["stage-i", "stage-iia-iib", "metastatic-first-line", "relapsed", "other"],
  /** Lymphovascular invasion in the removed testicle, which sorts stage I non-seminoma by relapse risk. */
  tgctLvi: ["present", "absent"],
  /** Retroperitoneal node size in stage II, as SEMS drew it. */
  tgctNodeSize: ["1-to-3cm", "larger"],
  /** IGCCCG prognostic group of metastatic disease. */
  tgctIgcccg: ["good", "intermediate", "poor"],
  /** Fall in alpha-fetoprotein and hCG after one cycle of BEP, as GETUG 13 read it. */
  tgctMarkerDecline: ["favourable", "unfavourable"],
  /** Whether bleomycin can be given safely (lungs, kidney function, age), as the treating team judges. */
  tgctBleomycin: ["suitable", "unsuitable"],
  /** Best response to first-line chemotherapy, which the second-line TIP study selected on. */
  tgctFirstLineResponse: ["complete-response", "other"],
  // Bleeding safety (Wave 19B). Facts about the patient read by the safety gates of patient-safety.ts, not by any trial.
  /** Anticoagulation the patient takes at the treatment decision: none, a prophylactic dose, or a therapeutic dose. */
  anticoagulation: ["none", "prophylactic", "therapeutic"],
  /** Bleeding risk as the treating team judges it (a recent major bleed, a bleeding disorder, very low platelets). */
  bleedingRisk: ["standard", "high"],
  // Bone sarcomas. The two post-VIDE randomisations had different eligibility and control treatments.
  boneSarcomaSetting: ["localised-at-diagnosis", "metastatic-at-diagnosis", "localised-after-map-and-surgery",
    "high-risk-localised-after-vide", "lung-or-pleura-only-after-vide-vai", "progressive-metastatic-after-chemotherapy", "other"],
  /** Viable tumour in the resection specimen after preoperative MAP, as classified in EURAMOS-1. */
  osteosarcomaResponse: ["under-10-percent-viable", "at-least-10-percent-viable"],
  /** Age at diagnosis and completeness of resection for a mifamurtide discussion. */
  osteosarcomaMtpGroup: ["age-2-to-30-complete-resection", "outside-group"],
  /** Progressive disease populations in the two targeted therapy studies. */
  boneSarcomaAge: ["under-12", "12-to-17", "adult"],
  // IDH-mutant astrocytoma and oligodendroglioma (src/data/reasoning/idh-mutant-glioma).
  /** WHO CNS grade. No trial in the slice enrolled grade 4 astrocytoma. */
  idhgGrade: ["2", "3", "4"],
  /** Treatment since diagnosis. The trials in the slice enrolled people who had had surgery or biopsy only. */
  idhgPriorTherapy: ["surgery-only", "radiotherapy-or-chemotherapy"],
  /** Whether tumour remains or has come back after surgery, which INDIGO required. */
  idhgTumourRemaining: ["residual-or-recurrent", "none-visible"],
  /** Whether the treating team judges that radiotherapy or chemotherapy can wait. */
  idhgTreatmentNeed: ["can-wait", "needed-now"],
  /** High risk as RTOG 9802 drew it: 40 or over, or under 40 without a gross total removal. */
  idhgRisk: ["high-risk", "lower-risk"],
  /** Confirmed IgM Waldenström disease only. Observation requires preserved blood production and no critical IgM elevation. */
  wmSetting: ["asymptomatic-observation", "symptomatic-first-line", "relapsed-before-covalent-btk", "relapsed-after-covalent-btk"],
  /** An untested tumour has no value here. ASPEN randomised the L265P group only. */
  wmMyd88: ["l265p", "wild-type", "other-mutation"],
  // Uveal melanoma (src/data/reasoning/uveal-melanoma).
  /** Whether the tumour is confined to the eye or has spread. */
  umSetting: ["primary-localised", "metastatic"],
  /** COMS size class. Medium is 2.5 to 10 mm in height and no more than 16 mm across; the slice cites no trial of the others. */
  umTumourSize: ["small", "medium", "large"],
  /** HLA-A*02:01 on tissue typing, which tebentafusp requires. */
  umHlaA0201: ["positive", "negative"],
  /** Where spread disease is. "liver-predominant" allows limited disease elsewhere, as FOCUS and CHOPIN did. */
  umLiverSpread: ["liver-only", "liver-predominant", "widespread-outside-liver"],
  /** How much of the liver the metastases replace; the liver-directed trials excluded more than half. */
  umLiverInvolvement: ["half-or-less", "more-than-half"],
  /** Treatment already given for spread disease. */
  umPriorTherapy: ["untreated", "previously-treated"],
  /** The early lung aid asks about declining any operation. Considering one includes being undecided. */
  lungSurgeryStance: ["considering", "decline"],
  /** Reduced includes a low predicted postoperative result. It does not by itself rule out surgery. */
  lungFunctionAssessment: ["normal", "reduced", "not-tested"],
  // T-cell lymphoma. Omit CD30 when untested. Count systemic treatments separately from skin radiation.
  tclSetting: ["untreated-ptcl", "first-consolidation", "relapsed-refractory-ptcl", "ctcl-after-radiation-only", "ctcl-after-one-systemic", "ctcl-after-multiple-systemic"],
  tclCd30: ["positive", "negative"],
  tclAge: ["under-18", "18-60", "61-67", "68-80", "over-80"],
  tclTransplant: ["eligible", "ineligible"],
  tclHistology: ["ptcl-nos", "tfh", "alk-negative-alcl", "alk-positive-alcl", "other"],
  tclSkinStage: ["ia", "ib-iva", "ivb"],
  tclBexarotene: ["received", "intolerant", "neither"],
  // Adrenocortical carcinoma (src/data/reasoning/adrenocortical-carcinoma).
  /** The phase of care: after the tumour was removed, first systemic treatment of advanced disease, or later. */
  accSetting: ["resected", "advanced-first-line", "previously-treated"],
  /** Surgical margin: complete (R0), microscopically positive (R1) or unknown (RX). */
  accResectionMargin: ["r0", "r1", "rx"],
  /** Ki-67 index of the removed tumour, at the 10% threshold ADIUVO and the ESE-ENSAT guideline use. */
  accKi67: ["10-or-less", "over-10"],
  /** ENSAT stage of the removed tumour. */
  accStage: ["i-ii", "iii"],
  /** Whether platinum-based chemotherapy has been given, which the avelumab cohort required. */
  accPriorPlatinum: ["given", "not-given"],
  // Primary CNS lymphoma. Age and fitness are independent. Induction history matters at consolidation.
  pcnslSetting: ["untreated", "consolidation", "relapsed-refractory"],
  pcnslAge: ["under-18", "18-59", "60", "61-64", "65", "66-70", "71-75", "over-75"],
  pcnslFitness: ["transplant-fit", "methotrexate-without-transplant", "unfit-for-methotrexate"],
  pcnslInduction: ["matrix", "mtx-ara-c", "r-mtx-ara-c", "r-mbvp-r-ara-c", "mtr-ara-c", "r-mpv", "mtx-with-or-without-ifosfamide"],
  pcnslResponse: ["partial-or-complete", "stable", "progression"],
  // Kaposi sarcoma. The type of disease comes first: each has its own evidence, and a transplant patient must not be
  // offered what was studied in people with intact immunity or with HIV.
  ksType: ["hiv-associated", "transplant-related", "classic", "endemic", "other-iatrogenic"],
  /** AIDS Clinical Trials Group tumour stage, used in HIV-associated disease. */
  ksStage: ["t0", "t1"],
  /** Whether antiretroviral therapy is only now starting, or the sarcoma has persisted or grown despite it. */
  ksArt: ["starting", "persisting-or-progressing"],
  /** How widespread classic or endemic disease is. */
  ksExtent: ["localised", "extensive"],
  /** Whether a systemic treatment has been given for the sarcoma before. */
  ksPriorSystemic: ["none", "given"],
  /** Which organ was transplanted; the sirolimus evidence is in kidney recipients. */
  ksGraft: ["kidney", "liver", "lung", "other-organ"],
  // Eval v10 universal clinical safety, blood-count and assay-reflex dimensions (Wave 23).
  /** Gastric acid-reducing comedication (PPI, H2 antagonist or local antacid). */
  acidReducer: ["none", "ppi", "h2", "antacid"],
  /** P-glycoprotein inhibitor comedication. */
  pgpComedication: ["none", "inhibitor"],
  /** Strong CYP2C8 inhibitor comedication. */
  cyp2c8Comedication: ["none", "strong-inhibitor"],
  /** Strong CYP1A2 inhibitor comedication. */
  cyp1a2Comedication: ["none", "strong-inhibitor"],
  /** Baseline absolute neutrophil count floor before myelosuppressive therapy. */
  anc: ["1500-or-higher", "below-1500", "below-1000"],
  /** Baseline platelet count floor (below-50000 precedes below-150000 for unambiguous matching). */
  platelets: ["150000-or-higher", "below-50000", "below-150000"],
  /** Equivocal HER2 IHC 2+ staining awaiting reflex in situ hybridisation (ISH). */
  her2Reflex: ["ihc-2-pending-ish"],
  // Keep pathology explicit even when both histologies were included in the same study.
  thymicHistology: ["thymoma", "thymic-carcinoma"],
  thymicSetting: ["resected-ii-iii", "advanced-first-line", "after-cisplatin", "after-other-platinum", "other"],
  thymicOctreotideScan: ["positive", "negative"],
  // The carcinoma trial excluded even a past autoimmune diagnosis. The universal immuneHistory safety gate
  // separately checks active disease and transplant and must remain independent of option matching.
  thymicCheckpointHistory: ["neither", "autoimmune-history", "transplant"],
  // Use the specialist's initial classification. PSTT and ETT are staged without the GTN score.
  gtnSetting: ["low", "upper-low", "adverse", "high", "induction", "pstt-local", "pstt-spread", "other"],
  gtnCourse: ["untreated", "switch-from-mtx", "switch-from-act", "primary-mtx", "escalate", "after-ema-co", "after-platinum", "other"],
  gtnInterval: ["short", "long"],
  // Use the treating team's risk and BCG classification. A recurrence alone cannot establish unresponsiveness.
  nmibcRisk: ["low", "intermediate", "high", "very-high", "other"],
  nmibcBcgStatus: ["naive", "unresponsive-cis", "unresponsive-papillary", "other"],
  nmibcSurgery: ["considering", "declined", "unfit"],
  nmibcInstillation: ["safe", "avoid"],

  // The CUP team establishes the pattern. A predicted primary alone cannot set it.
  cupPattern: ["workup", "axillary", "peritoneal", "neck", "colon", "local", "midline", "nec", "net", "non-squamous", "other-unfavourable", "other"],
  cupCourse: ["first", "controlled", "progression", "progression-no-alternative", "prior-no-alternative", "no-alternative", "unfit", "other"],
  cupChemotherapy: ["yes", "no"],
  cupMarker: ["msi", "tmb-high", "tmb-study", "ntrk", "ret", "braf", "her2", "protocol", "other"],
  // Use the paediatric team's risk assessment. A relapse supersedes the original treatment phase.
  nblSetting: ["infant", "local", "intermediate", "high", "relapse", "other"],
  nblPhase: ["induction", "consolidation", "immunotherapy", "after-antibody", "other"],
  nblPostAntibodyResponse: ["partial-or-better", "less"],
  // The cancer id distinguishes chest from retroperitoneum. Only a small localised
  // retroperitoneal seminoma has the separate radiotherapy discussion.
  egctCourse: ["workup", "first", "residual", "salvage", "other"],
  egctHistology: ["seminoma", "nonseminoma", "other"],
  egctRisk: ["good", "good-local", "intermediate", "poor"],
  egctBleomycin: ["suitable", "avoid"],

  // Salivary carcinoma. Local pathology, metastatic histology and tempo come from the team.
  // Keep AR and HER2 independent so that a dual-positive tumour can surface both discussions.
  salivarySetting: ["resectable", "high-risk", "close", "resected-acc", "duct", "secretory", "other-non-acc",
    "acc-lung", "acc-progressive", "acc-symptoms", "other"],
  salivaryAr: ["positive", "negative"],
  salivaryHer2: ["ihc", "amplified", "both", "negative"],
  salivaryNtrk: ["fusion", "absent"],
  salivaryPrior: ["no-alternative", "other"],
  // Penile SCC. The primary tumour and the groins are separate decisions even at the same visit.
  penileHistology: ["squamous", "other"],
  penileSetting: ["superficial", "invasive-glans", "extensive", "cn0-low", "cn0-intermediate", "cn0-high",
    "mobile", "bulky-mobile", "fixed-or-pelvic", "unresectable", "metastatic", "other"],
  penilePrior: ["none", "platinum", "platinum-and-checkpoint", "other"],
  penileMarker: ["msi-high-or-dmmr", "tmb-high", "neither"],
  // Vulvar cancer. Melanoma and Bartholin gland tumours sit below the same cancer record, so cell type stays explicit.
  vulvarHistology: ["squamous", "other"],
  vulvarSetting: ["early-groin-staging", "node-positive-after-groin-surgery", "locally-advanced-unresectable", "recurrent-or-metastatic", "other"],
  vulvarEarlyTumour: ["unifocal-under-4cm-nodes-clear", "other"],
  vulvarSentinelNode: ["not-done", "negative", "micrometastasis", "macrometastasis"],
  vulvarPriorDrugTreatment: ["none", "previous-drug-treatment"],
} as const;

export type Dimension = keyof typeof DIMENSIONS;
export const DIMENSION_NAMES = Object.keys(DIMENSIONS) as Dimension[];
const DIMENSION_INDEX = new Map<string, number>(DIMENSION_NAMES.map((d, i) => [d, i]));
const byDimensionOrder = (a: Dimension, b: Dimension) => DIMENSION_INDEX.get(a)! - DIMENSION_INDEX.get(b)!;

/**
 * The dimensions any of the given situations holds a key for, each once, in `DIMENSION_NAMES` order: what a loop over
 * every dimension that skips an absent one would visit, read from the few keys a situation has rather than all of the
 * dimensions. A key whose value is undefined is included; callers test the value as they would have. Read afresh on
 * each call, so a situation changed in place is read as it now is.
 */
export function situationDimensions(...situations: readonly Situation[]): Dimension[] {
  const out: Dimension[] = [];
  for (const s of situations) {
    for (const k of Object.keys(s)) if (DIMENSION_INDEX.has(k) && !out.includes(k as Dimension)) out.push(k as Dimension);
  }
  return out.length > 1 ? out.sort(byDimensionOrder) : out;
}

/** The dimensions among `names`, each once, in `DIMENSION_NAMES` order: `DIMENSION_NAMES.filter(d => names has d)`. */
export function inDimensionOrder(names: Iterable<string>): Dimension[] {
  const out = [...new Set(names)].filter(d => DIMENSION_INDEX.has(d)) as Dimension[];
  return out.length > 1 ? out.sort(byDimensionOrder) : out;
}

// Presets may use const tuples. Keep the same nonempty enum checks on every dimension.
const dimensionShape = Object.fromEntries(
  DIMENSION_NAMES.map(d => [d, z.array(z.enum(DIMENSIONS[d] as unknown as [string, ...string[]])).min(1).readonly().optional()]),
) as { [D in Dimension]: z.ZodOptional<z.ZodReadonly<z.ZodArray<z.ZodEnum<{ [V in (typeof DIMENSIONS)[D][number]]: V }>>>> };

/**
 * Each listed dimension holds the values the people can have; an absent dimension is unrestricted. `cancer` is a
 * corpus cancer id, checked to resolve.
 */
export const SituationSchema = z.strictObject({
  cancer: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  ...dimensionShape,
});
export type Situation = z.infer<typeof SituationSchema>;

/**
 * A population that is a union of situations: disjunctive trial eligibility that one conjunctive situation cannot
 * hold. DESTINY-Breast05 enrolled people node-positive at surgery OR inoperable at diagnosis; SCOT enrolled high-risk
 * stage II OR stage III. Each branch is a situation; a person in any branch is in the population.
 */
export const SituationOrUnionSchema = z.union([SituationSchema, z.array(SituationSchema).min(1)]);
export type SituationOrUnion = Situation | Situation[];

/** The branches of a situation or a union of situations: a plain situation is a union of one. */
export const situationBranches = (s: SituationOrUnion): Situation[] => (Array.isArray(s) ? s : [s]);

/** The cancer of every branch, deduplicated. A union usually stays inside one cancer. */
export const situationCancers = (s: SituationOrUnion): string[] => [...new Set(situationBranches(s).map(b => b.cancer))];

// ---------------------------------------------------------------------------------------------------------------------
// What a dimension means beyond its values: where it may be used, whether its values cover everyone, why it is kept
// ---------------------------------------------------------------------------------------------------------------------

/**
 * cancers: the corpus cancers the dimension may describe, read through the cancer hierarchy (a situation may use the
 *   dimension when its cancer or one of that cancer's ancestors is listed; never through a descendant). "all" for a
 *   dimension that means the same in any cancer: the stage group, the phase of treatment, performance status.
 * exhaustive: every person in scope has exactly one value, recorded or not, because the values are bands of a quantity
 *   everyone has (an age, a size, a count). Restricting such a dimension to every value is the open dimension. A
 *   dimension whose value a test or a team assigns (CPG, HRD, receptor status, an assay band) is not exhaustive: open
 *   also holds people nobody classified, so listing every value stays narrower than open.
 * reservedReason: why a dimension no situation uses is kept. `dimensionLiveness` reports a dead one without it.
 */
export type DimensionMeta = { cancers: readonly string[] | "all"; exhaustive?: true; reservedReason?: string };

const BREAST = ["breast-cancer"] as const;
const LUNG = ["lung-cancer"] as const;
const COLORECTAL = ["colorectal"] as const;
const BCC = ["basal-cell-carcinoma"] as const;
const PROSTATE = ["prostate"] as const;
const OVARIAN = ["ovarian"] as const;
const THYROID = ["thyroid"] as const;
const GALLBLADDER = ["gallbladder"] as const;
const GBM = ["brain-tumours"] as const;
const MELANOMA = ["melanoma"] as const;
const RCC = ["rcc"] as const;
const DLBCL = ["dlbcl"] as const;
const UROTHELIAL = ["urothelial"] as const;
const MYELOMA = ["multiple-myeloma"] as const;
const HCC = ["hcc"] as const;
const HEAD_NECK = ["head-and-neck"] as const;
const CLL = ["cll"] as const;
const AML = ["aml"] as const;
/** BRCA and homologous recombination testing is used in breast, ovarian, pancreatic and prostate cancer. */
const BRCA_HRD = ["breast-cancer", "ovarian", "pancreatic", "prostate"] as const;

/** Why the organ-function and assay dimensions are kept with no situation using them. */
const SAFETY_RESERVED = "A patient fact read by the safety gates of patient-safety.ts, not by any trial population; no claim or option restricts it yet.";
/** Why the reproductive and pharmacogenomic dimensions of Wave 15B are kept with no situation using them. */
const REPRODUCTIVE_RESERVED = "A patient fact read by reproductive-safety.ts, not by any trial population; no claim or option restricts it yet.";
/** Why the specimen-specific receptor dimensions are kept with no situation using them. */
const CONVERSION_RESERVED = "A patient fact recording receptor conversion between primary and metastatic biopsies; options are written on receptorStatus and none restricts it yet.";

export const DIMENSION_META: { readonly [D in Dimension]: DimensionMeta } = {
  receptorStatus: { cancers: BREAST },
  clinicalStage: { cancers: "all" },
  phase: { cancers: "all" },
  pathologicResponse: { cancers: BREAST },
  neoadjuvantImmunotherapy: { cancers: [...BREAST, ...LUNG, ...UROTHELIAL] },
  neoadjuvantPlatinum: { cancers: BREAST },
  neoadjuvantAnthracyclineTaxane: { cancers: BREAST },
  germlineBrca: { cancers: BRCA_HRD },
  intrinsicSubtype: { cancers: BREAST },
  residualNodes: { cancers: BREAST },
  ctdna: { cancers: "all" },
  adjuvantImmunotherapy: { cancers: "all" },
  disease: { cancers: "all" },
  hormoneReceptor: { cancers: BREAST },
  neoadjuvantHer2Therapy: { cancers: BREAST },
  adjuvantHer2Therapy: { cancers: BREAST },
  driverAlteration: { cancers: LUNG },
  pdl1TumourCells: { cancers: [...LUNG, ...UROTHELIAL, ...HEAD_NECK, "esophageal"] },
  nsclcCrt: { cancers: ["nsclc"] },
  lungStage: { cancers: LUNG },
  stagingEdition: { cancers: "all" },
  adjuvantChemotherapy: { cancers: "all" },
  axillaryNodes: { cancers: BREAST, exhaustive: true },
  ki67: { cancers: BREAST },
  histologicGrade: { cancers: BREAST },
  primarySite: { cancers: COLORECTAL },
  stageIIIRiskGroup: { cancers: COLORECTAL },
  stageIIRisk: { cancers: COLORECTAL },
  mismatchRepair: { cancers: "all" },
  primarySide: { cancers: COLORECTAL },
  rasStatus: { cancers: COLORECTAL },
  brafStatus: { cancers: COLORECTAL },
  her2Status: { cancers: COLORECTAL },
  priorCrcLines: { cancers: COLORECTAL },
  crcMountaineerPrior: { cancers: COLORECTAL },
  crcRaiseProgression: { cancers: COLORECTAL },
  crcTripletFitness: { cancers: COLORECTAL },
  priorRafMekEgfr: { cancers: COLORECTAL },
  priorKrasG12c: { cancers: COLORECTAL },
  crcChemoRefractory: { cancers: COLORECTAL },
  crcSalvage: { cancers: COLORECTAL },
  rectalRapidoRisk: { cancers: COLORECTAL },
  rectalProdige23: { cancers: COLORECTAL },
  rectalProspect: { cancers: COLORECTAL },
  rectalResponse: { cancers: COLORECTAL },
  rectalStageIIIPreop: { cancers: COLORECTAL },
  ageBand: { cancers: "all", exhaustive: true },
  baselineNodalStatus: { cancers: BREAST },
  postNeoadjuvantClinicalNodes: { cancers: BREAST },
  postNeoadjuvantPathNodes: { cancers: BREAST },
  axillaryStagingMethod: { cancers: BREAST },
  breastB51Criteria: { cancers: BREAST },
  breastSupremoRisk: { cancers: BREAST },
  breastProcedure: { cancers: BREAST },
  mastectomyType: { cancers: BREAST },
  tumourToNippleDistance: { cancers: BREAST },
  nippleMargin: { cancers: BREAST },
  breastFocality: { cancers: BREAST },
  contralateralRisk: { cancers: BREAST },
  conservationWithRt: { cancers: BREAST },
  axillaryFinding: { cancers: BREAST },
  breastRtOmission: { cancers: BREAST },
  postMastectomyRisk: { cancers: BREAST },
  wholeBreastRtWithSystemic: { cancers: BREAST },
  breastRtField: { cancers: BREAST },
  breastRtSchedule: { cancers: BREAST },
  breastReconstruction: { cancers: BREAST },
  concurrentSystemicRt: { cancers: BREAST },
  bccRisk: { cancers: BCC },
  bccSubtype: { cancers: BCC },
  bccPresentation: { cancers: BCC },
  bccSite: { cancers: BCC },
  bccExcision: { cancers: BCC },
  prostateCpg: { cancers: PROSTATE },
  radicalTreatment: { cancers: PROSTATE },
  resectability: { cancers: ["nsclc", "pancreatic", "biliary-tract-cancer", "gastric", "esophageal"] },
  performanceStatus: { cancers: "all" },
  treatmentFitness: { cancers: "all" },
  obstructiveJaundice: { cancers: ["pancreatic", "biliary-tract-cancer"] },
  polypSizeBand: { cancers: GALLBLADDER, exhaustive: true },
  polypRiskFactors: { cancers: GALLBLADDER },
  polypGrowth: { cancers: GALLBLADDER },
  polypSymptoms: { cancers: GALLBLADDER },
  polypSurgery: { cancers: GALLBLADDER },
  hrdStatus: { cancers: BRCA_HRD },
  tumourBrca: { cancers: BRCA_HRD },
  platinumResponse: { cancers: [...OVARIAN, ...UROTHELIAL, "sclc"] },
  firstLineBevacizumab: { cancers: OVARIAN },
  ovarianGrade: { cancers: OVARIAN },
  ovarianSurgery: { cancers: OVARIAN },
  gallbladderT: { cancers: GALLBLADDER },
  cysticDuctMargin: { cancers: GALLBLADDER },
  gallbladderOperation: { cancers: GALLBLADDER },
  gallbladderInvasion: { cancers: GALLBLADDER },
  gallbladderSpill: { cancers: GALLBLADDER },
  esr1Mutation: { cancers: BREAST },
  pi3kAktPten: { cancers: BREAST },
  her2LowStatus: { cancers: BREAST },
  pdl1Cps: { cancers: "all" },
  checkpointEligibility: { cancers: "all" },
  her2Expression: { cancers: BREAST },
  nsclcHistology: { cancers: LUNG },
  lorlatinibProgression: { cancers: LUNG },
  mgmtMethylation: { cancers: GBM },
  gbmAgeGroup: { cancers: GBM, exhaustive: true },
  gbmSetting: { cancers: GBM },
  cnsMetastasisStatus: { cancers: "all" },
  prostateDiseaseState: { cancers: PROSTATE },
  metastaticVolume: { cancers: PROSTATE },
  mhspcPresentation: { cancers: PROSTATE },
  latitudeRisk: { cancers: PROSTATE },
  priorArpi: { cancers: PROSTATE },
  priorTaxane: { cancers: "all" },
  arpiProgression: { cancers: PROSTATE },
  psmaPet: { cancers: PROSTATE },
  hrrAlteration: { cancers: BRCA_HRD },
  platinumFitness: { cancers: [...UROTHELIAL, "biliary-tract-cancer"] },
  urothelialPathology: { cancers: UROTHELIAL },
  urothelialNac: { cancers: UROTHELIAL },
  urothelialMargins: { cancers: UROTHELIAL },
  adjuvantCisplatin: { cancers: UROTHELIAL },
  javelinPdL1: { cancers: UROTHELIAL },
  urothelialFirstLine: { cancers: UROTHELIAL },
  brafV600: { cancers: ["melanoma", "colorectal", "lung-cancer", "thyroid"] },
  melanomaNodalPresentation: { cancers: MELANOMA },
  melanomaPrimary: { cancers: MELANOMA },
  imdcRisk: { cancers: RCC },
  rccHistology: { cancers: RCC },
  rccTCellInflamedGep: { cancers: RCC },
  rccAngiogenesisSignature: { cancers: RCC },
  dlbclLine: { cancers: DLBCL },
  dlbclIpi: { cancers: DLBCL },
  dlbclRelapseTiming: { cancers: DLBCL },
  transplantEligibility: { cancers: DLBCL },
  dlbclCellOfOrigin: { cancers: DLBCL },
  priorCarT: { cancers: DLBCL },
  myelomaSetting: { cancers: MYELOMA },
  myelomaTransplant: { cancers: MYELOMA },
  myelomaAge: { cancers: MYELOMA },
  myelomaFrailty: { cancers: MYELOMA },
  priorMyelomaLines: { cancers: MYELOMA },
  lenalidomideRefractory: { cancers: MYELOMA },
  myelomaExposure: { cancers: MYELOMA },
  lastRegimenRefractory: { cancers: MYELOMA },
  priorBcma: { cancers: MYELOMA },
  gastricHer2: { cancers: ["gastric"] },
  gastricCps: { cancers: ["gastric"] },
  cldn182: { cancers: ["gastric"] },
  hccSetting: { cancers: HCC },
  childPugh: { cancers: HCC },
  hccVarices: { cancers: HCC },
  hccGiBleeding: { cancers: HCC },
  menopausalStatus: { cancers: BREAST },
  fertilityGoal: { cancers: "all" },
  endometrialHistory: { cancers: ["endometrial"] },
  cervicalCps: { cancers: ["cervical"] },
  cervicalFigo2014: { cancers: ["cervical"] },
  cervicalFigo2008: { cancers: ["cervical"] },
  surveillanceContext: { cancers: BREAST },
  biliaryProgression: { cancers: ["biliary-tract-cancer"] },
  priorBiliaryLines: { cancers: ["biliary-tract-cancer"] },
  idh1Mutation: { cancers: ["cholangiocarcinoma", "aml"] },
  fgfr2Alteration: { cancers: ["cholangiocarcinoma"] },
  biliaryHer2: { cancers: ["biliary-tract-cancer"] },
  priorIdhInhibitor: { cancers: ["cholangiocarcinoma"] },
  priorSelectiveFgfrInhibitor: { cancers: ["cholangiocarcinoma"] },
  priorHer2Targeted: { cancers: ["biliary-tract-cancer", "colorectal"] },
  renalFunction: { cancers: "all", reservedReason: SAFETY_RESERVED },
  cardiacFunction: { cancers: "all", reservedReason: SAFETY_RESERVED },
  baselineNeuropathy: { cancers: "all", reservedReason: SAFETY_RESERVED },
  priorIld: { cancers: "all", reservedReason: SAFETY_RESERVED },
  specimenSource: { cancers: "all", reservedReason: SAFETY_RESERVED },
  pdl1Assay: { cancers: "all", reservedReason: SAFETY_RESERVED },
  // Universal clinical safety dimensions (Wave 11A): read by patient-safety.ts gates only, so reserved.
  hepaticFunction: { cancers: "all", reservedReason: SAFETY_RESERVED },
  varicesBleedingRisk: { cancers: "all", reservedReason: SAFETY_RESERVED },
  dpydStatus: { cancers: "all", reservedReason: SAFETY_RESERVED },
  ugt1a1Genotype: { cancers: "all", reservedReason: SAFETY_RESERVED },
  baselineQtc: { cancers: "all", reservedReason: SAFETY_RESERVED },
  hbvStatus: { cancers: "all", reservedReason: SAFETY_RESERVED },
  immuneHistory: { cancers: "all", reservedReason: SAFETY_RESERVED },
  cyp3a4Comedication: { cancers: "all", reservedReason: SAFETY_RESERVED },
  hnsccCps: { cancers: HEAD_NECK },
  hnsccPlatinumStatus: { cancers: HEAD_NECK },
  hnsccPathway: { cancers: HEAD_NECK },
  hnsccCisplatinFitness: { cancers: HEAD_NECK },
  hnsccSmokingRisk: { cancers: HEAD_NECK },
  oesophagealHistology: { cancers: ["esophageal"] },
  oesophagealPretreatment: { cancers: ["esophageal"] },
  oesophagealMargins: { cancers: ["esophageal"] },
  oesophagealPathology: { cancers: ["esophageal"] },
  oesophagealCps: { cancers: ["esophageal"] },
  oesophagealTap: { cancers: ["esophageal"] },
  cllLine: { cancers: CLL },
  cllFitness: { cancers: CLL },
  cllTp53Status: { cancers: CLL },
  cllIghvStatus: { cancers: CLL },
  cllPriorTargeted: { cancers: CLL },
  amlSetting: { cancers: AML },
  amlOrigin: { cancers: AML },
  flt3Status: { cancers: AML },
  kmt2aNpm1Status: { cancers: AML },
  amlTransplantCandidate: { cancers: AML },
  sclcTreatmentPoint: { cancers: ["sclc"] },
  sclcPriorLines: { cancers: ["sclc"] },
  folateReceptorAlpha: { cancers: OVARIAN },
  ovarianHer2: { cancers: OVARIAN },
  priorParpInhibitor: { cancers: OVARIAN },
  priorBevacizumab: { cancers: OVARIAN },
  flSetting: { cancers: ["follicular-lymphoma"] },
  flRituximab: { cancers: ["follicular-lymphoma"] },
  flPriorChemoimmunotherapy: { cancers: ["follicular-lymphoma"] },
  mclLine: { cancers: ["mantle-cell-lymphoma"] },
  mclFrontlineGroup: { cancers: ["mantle-cell-lymphoma"] },
  mclPriorTargeted: { cancers: ["mantle-cell-lymphoma"] },
  chlSetting: { cancers: ["hodgkin-lymphoma"] },
  chlAge: { cancers: ["hodgkin-lymphoma"] },
  chlPetAfterAbvd: { cancers: ["hodgkin-lymphoma"] },
  chlPriorCheckpoint: { cancers: ["hodgkin-lymphoma"] },
  chlPriorBv: { cancers: ["hodgkin-lymphoma"] },
  thyroidHistology: { cancers: THYROID },
  thyroidSurgery: { cancers: THYROID },
  dtcPathT: { cancers: THYROID },
  dtcNodes: { cancers: THYROID },
  raiRefractory: { cancers: THYROID },
  thyroidPriorTki: { cancers: THYROID },
  mtcRetStatus: { cancers: THYROID },
  thyroidDiseaseCourse: { cancers: THYROID },
  netSetting: { cancers: ["neuroendocrine"] },
  netPrimary: { cancers: ["neuroendocrine"] },
  netGrade: { cancers: ["neuroendocrine"] },
  netKi67: { cancers: ["neuroendocrine"] },
  netSstr: { cancers: ["neuroendocrine"] },
  netFunctional: { cancers: ["neuroendocrine"] },
  netPriorOctreotide: { cancers: ["neuroendocrine"] },
  netCabinetPrior: { cancers: ["neuroendocrine"] },
  netPriorPrrt: { cancers: ["neuroendocrine"] },
  mesoSetting: { cancers: ["mesothelioma"] },
  mesoHistology: { cancers: ["pleural-mesothelioma"] },
  mesoSurgicalFitness: { cancers: ["pleural-mesothelioma"] },
  mesoBevacizumab: { cancers: ["pleural-mesothelioma"] },
  mesoCheckpointHistory: { cancers: ["mesothelioma"] },
  allSetting: { cancers: ["all-leukemia"] },
  allLineage: { cancers: ["all-leukemia"] },
  allPhStatus: { cancers: ["all-leukemia"] },
  allMrd: { cancers: ["all-leukemia"] },
  allAge: { cancers: ["all-leukemia"] },
  cyp2d6Comedication: { cancers: "all", reservedReason: REPRODUCTIVE_RESERVED },
  pregnancyStatus: { cancers: "all", reservedReason: REPRODUCTIVE_RESERVED },
  primaryReceptorStatus: { cancers: BREAST, reservedReason: CONVERSION_RESERVED },
  metastaticReceptorStatus: { cancers: BREAST, reservedReason: CONVERSION_RESERVED },
  gistGenotype: { cancers: ["gist"] },
  gistSetting: { cancers: ["gist"] },
  gistResistance: { cancers: ["gist"] },
  cmlSetting: { cancers: ["cml"] },
  cmlMutation: { cancers: ["cml"] },
  cmlTfrHistory: { cancers: ["cml"] },
  cmlMonitoring: { cancers: ["cml"] },
  stsHistology: { cancers: ["sarcoma"] },
  stsSetting: { cancers: ["sarcoma"] },
  stsHla: { cancers: ["sarcoma"] },
  stsMageA4: { cancers: ["sarcoma"] },
  stsPriorBackbone: { cancers: ["sarcoma"] },
  stsAngiogenesisInhibitor: { cancers: ["sarcoma"] },
  mfRisk: { cancers: ["primary-myelofibrosis"] },
  mfPlatelets: { cancers: ["primary-myelofibrosis"] },
  mfAnaemia: { cancers: ["primary-myelofibrosis"] },
  mfPriorJak: { cancers: ["primary-myelofibrosis"] },
  pvRisk: { cancers: ["polycythaemia-vera"] },
  pvHydroxyurea: { cancers: ["polycythaemia-vera"] },
  pvSpleen: { cancers: ["polycythaemia-vera"] },
  pvPhlebotomy: { cancers: ["polycythaemia-vera"] },
  csccSetting: { cancers: ["cutaneous-scc"] },
  mccSetting: { cancers: ["merkel-cell-carcinoma"] },
  mccPriorSystemic: { cancers: ["merkel-cell-carcinoma"] },
  npcSetting: { cancers: ["nasopharyngeal"] },
  npcRiskGroup: { cancers: ["nasopharyngeal"] },
  npcPriorSystemic: { cancers: ["nasopharyngeal"] },
  npcPriorPd1: { cancers: ["nasopharyngeal"] },
  analExtent: { cancers: ["anal"] },
  analPriorPd1: { cancers: ["anal"] },
  analHsilPopulation: { cancers: ["anal"] },
  tgctSetting: { cancers: ["testicular"] },
  tgctLvi: { cancers: ["testicular"] },
  tgctNodeSize: { cancers: ["testicular"] },
  tgctIgcccg: { cancers: ["testicular"] },
  tgctMarkerDecline: { cancers: ["testicular"] },
  tgctBleomycin: { cancers: ["testicular"] },
  tgctFirstLineResponse: { cancers: ["testicular"] },
  anticoagulation: { cancers: "all", reservedReason: SAFETY_RESERVED },
  bleedingRisk: { cancers: "all", reservedReason: SAFETY_RESERVED },
  boneSarcomaSetting: { cancers: ["osteosarcoma", "ewing-sarcoma"] },
  osteosarcomaResponse: { cancers: ["osteosarcoma"] },
  osteosarcomaMtpGroup: { cancers: ["osteosarcoma"] },
  boneSarcomaAge: { cancers: ["osteosarcoma", "ewing-sarcoma"] },
  idhgGrade: { cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
  idhgPriorTherapy: { cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
  idhgTumourRemaining: { cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
  idhgTreatmentNeed: { cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
  idhgRisk: { cancers: ["idh-mutant-astrocytoma", "oligodendroglioma"] },
  wmSetting: { cancers: ["waldenstrom"] },
  wmMyd88: { cancers: ["waldenstrom"] },
  umSetting: { cancers: ["uveal-melanoma"] },
  umTumourSize: { cancers: ["uveal-melanoma"] },
  umHlaA0201: { cancers: ["uveal-melanoma"] },
  umLiverSpread: { cancers: ["uveal-melanoma"] },
  umLiverInvolvement: { cancers: ["uveal-melanoma"] },
  umPriorTherapy: { cancers: ["uveal-melanoma"] },
  lungSurgeryStance: { cancers: ["nsclc"] },
  lungFunctionAssessment: { cancers: ["nsclc"] },
  tclSetting: { cancers: ["peripheral-t-cell-lymphoma"] },
  tclCd30: { cancers: ["peripheral-t-cell-lymphoma"] },
  tclAge: { cancers: ["peripheral-t-cell-lymphoma"] },
  tclTransplant: { cancers: ["peripheral-t-cell-lymphoma"] },
  tclHistology: { cancers: ["peripheral-t-cell-lymphoma"] },
  tclSkinStage: { cancers: ["cutaneous-t-cell-lymphoma"] },
  tclBexarotene: { cancers: ["cutaneous-t-cell-lymphoma"] },
  accSetting: { cancers: ["adrenocortical"] },
  accResectionMargin: { cancers: ["adrenocortical"] },
  accKi67: { cancers: ["adrenocortical"] },
  accStage: { cancers: ["adrenocortical"] },
  accPriorPlatinum: { cancers: ["adrenocortical"] },
  pcnslSetting: { cancers: ["primary-cns-lymphoma"] },
  pcnslAge: { cancers: ["primary-cns-lymphoma"] },
  pcnslFitness: { cancers: ["primary-cns-lymphoma"] },
  pcnslInduction: { cancers: ["primary-cns-lymphoma"] },
  pcnslResponse: { cancers: ["primary-cns-lymphoma"] },
  ksType: { cancers: ["kaposi-sarcoma"] },
  ksStage: { cancers: ["kaposi-sarcoma"] },
  ksArt: { cancers: ["kaposi-sarcoma"] },
  ksExtent: { cancers: ["kaposi-sarcoma"] },
  ksPriorSystemic: { cancers: ["kaposi-sarcoma"] },
  ksGraft: { cancers: ["kaposi-sarcoma"] },
  acidReducer: { cancers: "all", reservedReason: SAFETY_RESERVED },
  pgpComedication: { cancers: "all", reservedReason: SAFETY_RESERVED },
  cyp2c8Comedication: { cancers: "all", reservedReason: SAFETY_RESERVED },
  cyp1a2Comedication: { cancers: "all", reservedReason: SAFETY_RESERVED },
  anc: { cancers: "all", reservedReason: SAFETY_RESERVED },
  platelets: { cancers: "all", reservedReason: SAFETY_RESERVED },
  her2Reflex: { cancers: "all", reservedReason: SAFETY_RESERVED },
  thymicHistology: { cancers: ["thymic-epithelial"] },
  thymicSetting: { cancers: ["thymic-epithelial"] },
  thymicOctreotideScan: { cancers: ["thymic-epithelial"] },
  thymicCheckpointHistory: { cancers: ["thymic-epithelial"] },
  gtnSetting: { cancers: ["gestational-trophoblastic"] },
  gtnCourse: { cancers: ["gestational-trophoblastic"] },
  gtnInterval: { cancers: ["gestational-trophoblastic"] },
  nmibcRisk: { cancers: ["non-muscle-invasive-bladder-cancer"] },
  nmibcBcgStatus: { cancers: ["non-muscle-invasive-bladder-cancer"] },
  nmibcSurgery: { cancers: ["non-muscle-invasive-bladder-cancer"] },
  nmibcInstillation: { cancers: ["non-muscle-invasive-bladder-cancer"] },
  cupPattern: { cancers: ["cancer-of-unknown-primary"] },
  cupCourse: { cancers: ["cancer-of-unknown-primary"] },
  cupChemotherapy: { cancers: ["cancer-of-unknown-primary"] },
  cupMarker: { cancers: ["cancer-of-unknown-primary"] },
  nblSetting: { cancers: ["neuroblastoma"] },
  nblPhase: { cancers: ["neuroblastoma"] },
  nblPostAntibodyResponse: { cancers: ["neuroblastoma"] },
  egctCourse: { cancers: ["extragonadal-germ-cell-tumour"] },
  egctHistology: { cancers: ["extragonadal-germ-cell-tumour"] },
  egctRisk: { cancers: ["extragonadal-germ-cell-tumour"] },
  egctBleomycin: { cancers: ["extragonadal-germ-cell-tumour"] },
  salivarySetting: { cancers: ["salivary-gland"] },
  salivaryAr: { cancers: ["salivary-gland"] },
  salivaryHer2: { cancers: ["salivary-gland"] },
  salivaryNtrk: { cancers: ["salivary-gland"] },
  salivaryPrior: { cancers: ["salivary-gland"] },
  penileHistology: { cancers: ["penile"] },
  penileSetting: { cancers: ["penile"] },
  penilePrior: { cancers: ["penile"] },
  penileMarker: { cancers: ["penile"] },
  vulvarHistology: { cancers: ["vulvar"] },
  vulvarSetting: { cancers: ["vulvar"] },
  vulvarEarlyTumour: { cancers: ["vulvar"] },
  vulvarSentinelNode: { cancers: ["vulvar"] },
  vulvarPriorDrugTreatment: { cancers: ["vulvar"] },
};

/** Whether a dimension may describe people with this cancer: the cancer or one of its ancestors is in its scope. */
export function dimensionInScope(d: Dimension, cancer: string, cancerParents?: ReadonlyMap<string, string>): boolean {
  const scope = DIMENSION_META[d].cancers;
  if (scope === "all") return true;
  return scope.includes(cancer) || cancerAncestors(cancer, cancerParents).some(a => scope.includes(a));
}

export type ScopeViolation = { dimension: Dimension; cancer: string };

/**
 * The dimensions a situation restricts outside their declared cancers: polyp size in prostate cancer, receptor status
 * in colon cancer. Each branch of a union is checked against its own cancer. Empty when the situation is in scope.
 */
export function validateSituationScope(s: SituationOrUnion, cancerParents?: ReadonlyMap<string, string>): ScopeViolation[] {
  return situationBranches(s).flatMap(b => situationDimensions(b).filter(d => b[d] !== undefined && !dimensionInScope(d, b.cancer, cancerParents)).map(d => ({ dimension: d, cancer: b.cancer })));
}

/** How many of the given situations restrict each dimension; a dimension none restricts is dead. */
export function dimensionLiveness(situations: Iterable<SituationOrUnion>): { live: Dimension[]; dead: Dimension[]; uses: Record<Dimension, number> } {
  const uses = Object.fromEntries(DIMENSION_NAMES.map(d => [d, 0])) as Record<Dimension, number>;
  for (const s of situations) for (const b of situationBranches(s)) for (const d of situationDimensions(b)) if (b[d] !== undefined) uses[d]++;
  return { live: DIMENSION_NAMES.filter(d => uses[d] > 0), dead: DIMENSION_NAMES.filter(d => uses[d] === 0), uses };
}

/**
 * A DECLARED IMPLICATION between two dimensions, within some cancers: everyone whose `if` dimension takes one of
 * `if.values` takes one of `then.values` on the `then` dimension. Its contrapositive holds too, and is applied:
 * someone outside `then.values` is outside `if.values`. Only definitions go here, never an association, however
 * strong: an implication rewrites who a situation holds.
 *
 * Considered and not declared:
 * - A BRCA-mutated tumour as HRD-positive. PAOLA-1 and PRIMA define HRD by MyChoice, which counts a tumour BRCA mutation
 *   as positive, but the corpus records that PAOLA-1's BRCA group was found by other testing and does not nest exactly
 *   inside its MyChoice group (cohort `paola-brca`, citing the paper's Table 1, footnote a). `tumourBrca` here does
 *   not name the test, so the implication would be false for some of the people it describes.
 * - A metastatic `phase` as stage IV. `clinicalStage` is the stage before any treatment; someone treated for metastatic
 *   recurrence after stage II disease is in a metastatic phase and stage II.
 */
export type Implication = {
  id: string;
  cancers: readonly string[];
  if: { dimension: Dimension; values: readonly string[] };
  then: { dimension: Dimension; values: readonly string[] };
  basis: string;
};

export const DIMENSION_IMPLICATIONS: readonly Implication[] = [
  {
    id: "pancreas-metastatic-scan-is-stage-iv", cancers: ["pancreatic"],
    if: { dimension: "resectability", values: ["metastatic"] }, then: { dimension: "clinicalStage", values: ["IV"] },
    basis: "AJCC 8th edition, exocrine pancreas: stage IV is any T, any N, M1, and distant metastasis on the staging scan is M1.",
  },
  {
    id: "pancreas-stage-iv-is-metastatic-scan", cancers: ["pancreatic"],
    if: { dimension: "clinicalStage", values: ["IV"] }, then: { dimension: "resectability", values: ["metastatic"] },
    basis: "AJCC 8th edition, exocrine pancreas: only M1 disease is stage IV; T4 disease without distant metastasis is stage III, the locally advanced class.",
  },
];

/** Each declared implication with its contrapositive, so that a restriction on either side narrows the other. */
const IMPLICATION_STEPS: { cancers: readonly string[]; from: Dimension; within: readonly string[]; to: Dimension; values: readonly string[] }[] =
  DIMENSION_IMPLICATIONS.flatMap(r => [
    { cancers: r.cancers, from: r.if.dimension, within: r.if.values, to: r.then.dimension, values: r.then.values },
    {
      cancers: r.cancers, from: r.then.dimension, within: DIMENSIONS[r.then.dimension].filter(v => !r.then.values.includes(v)),
      to: r.if.dimension, values: DIMENSIONS[r.if.dimension].filter(v => !r.if.values.includes(v)),
    },
  ]);

const exhaustiveDimensions = DIMENSION_NAMES.filter(d => DIMENSION_META[d].exhaustive);
const normalized = new WeakMap<Situation, { parents?: ReadonlyMap<string, string>; out: Situation }>();

/**
 * A situation with every declared implication applied until nothing changes, and every exhaustive dimension restricted
 * to all its values left open. The people are the same; only the writing is. A dimension an implication would empty
 * is left as written: the situation contradicts a definition, which `validateSituationScope`'s callers report, and
 * emptying it would silently make it hold nobody.
 */
export function normalizeSituation(s: Situation, cancerParents?: ReadonlyMap<string, string>): Situation {
  const hit = normalized.get(s);
  if (hit && hit.parents === cancerParents) return hit.out;
  const out: Record<string, unknown> = { ...s };
  const cancers = [s.cancer, ...cancerAncestors(s.cancer, cancerParents)];
  for (let changed = true; changed;) {
    changed = false;
    for (const step of IMPLICATION_STEPS) {
      if (!step.cancers.some(c => cancers.includes(c))) continue;
      const from = out[step.from] as readonly string[] | undefined;
      if (!from || !from.every(v => step.within.includes(v))) continue;
      const cur = out[step.to] as readonly string[] | undefined;
      const next = (cur ?? DIMENSIONS[step.to]).filter(v => step.values.includes(v));
      if (!next.length || (cur && next.length === cur.length)) continue;
      out[step.to] = next;
      changed = true;
    }
  }
  for (const d of exhaustiveDimensions) {
    const v = out[d] as readonly string[] | undefined;
    if (v && DIMENSIONS[d].every(x => v.includes(x))) delete out[d];
  }
  const result = out as Situation;
  normalized.set(s, { parents: cancerParents, out: result });
  return result;
}

/**
 * How one dimension of a result's population stands against the claim's situation:
 * - match: the result counted only people the claim speaks for, on this dimension.
 * - broader: the result also counted people outside the claim (a whole-trial estimate used for a subgroup).
 * - narrower: the result counted only some of the values the claim speaks for (a stage II-IIIA subgroup cited for a
 *   claim about IB-IIIA). Nobody outside the claim was counted, but part of the claim's people were not measured.
 * - partial: the result's population overlaps the claim's on this dimension but includes other values as well as
 *   excluding some, so neither contains the other.
 * - differs: no overlap; the result was measured in other people (no immunotherapy where the claim requires it).
 * - unrestricted-claim: the claim does not restrict this dimension and the result does. No gap for the claim.
 */
export type GapKind = "match" | "broader" | "narrower" | "partial" | "differs";
export type DimensionGap = { dimension: Dimension | "cancer"; kind: Exclude<GapKind, "match">; claim: readonly string[] | "any"; result: readonly string[] | "any" };

const valuesOf = (s: Situation, d: Dimension): readonly string[] | undefined => s[d] as readonly string[] | undefined;

/** The ancestors of a cancer id, nearest first, by the corpus's `parent` links. Stops on a cycle. */
export function cancerAncestors(cancer: string, cancerParents?: ReadonlyMap<string, string>): string[] {
  const out: string[] = [];
  let cur = cancerParents?.get(cancer);
  while (cur && !out.includes(cur) && cur !== cancer) { out.push(cur); cur = cancerParents?.get(cur); }
  return out;
}

/**
 * How a result's cancer stands against a claim's: the same, a strict ancestor (broader: a colorectal trial cited for a
 * colon claim), a strict descendant (narrower: a colon cohort cited for a colorectal claim), or unrelated (differs).
 */
export function cancerRelation(claim: string, result: string, cancerParents?: ReadonlyMap<string, string>): GapKind {
  if (claim === result) return "match";
  if (cancerAncestors(claim, cancerParents).includes(result)) return "broader";
  if (cancerAncestors(result, cancerParents).includes(claim)) return "narrower";
  return "differs";
}

/**
 * The people a dimension admits. A restriction admits its values. Open admits every value and, unless the dimension
 * is exhaustive, also the people nobody classified on it: open is then the top of the order, strictly above a
 * restriction that lists every value. A claim about "CPG 1 to 5" speaks for people whose group was assigned; a
 * population that never recorded the group is broader than that claim, not equal to it. An exhaustive dimension has
 * no unclassified people (everyone has an age), so open and every value are the same people.
 */
const UNCLASSIFIED = "\u0000unclassified";
const openValues = Object.fromEntries(DIMENSION_NAMES.map(d => [
  d, new Set<string>(DIMENSION_META[d].exhaustive ? DIMENSIONS[d] : [...DIMENSIONS[d], UNCLASSIFIED]),
])) as unknown as Record<Dimension, ReadonlySet<string>>;
const admitted = (s: Situation, d: Dimension): ReadonlySet<string> => {
  const values = valuesOf(s, d);
  return values ? new Set(values) : openValues[d];
};

/** How the set `other` stands against `reference`: exactly one of the five kinds. */
function relateSets(reference: ReadonlySet<string>, other: ReadonlySet<string>): GapKind {
  let inside = 0;
  for (const v of other) if (reference.has(v)) inside++;
  if (inside === 0) return "differs";
  if (inside === other.size) return other.size === reference.size ? "match" : "narrower";
  return inside === reference.size ? "broader" : "partial";
}

function cancerGap(claim: Situation, branches: Situation[], cancerParents?: ReadonlyMap<string, string>): DimensionGap | undefined {
  const cancers = [...new Set(branches.map(b => b.cancer))];
  const kinds = cancers.map(c => cancerRelation(claim.cancer, c, cancerParents));
  if (kinds.every(k => k === "match")) return undefined;
  const has = (k: GapKind) => kinds.includes(k);
  // A union reaching both inside and outside the claim's cancer overlaps it without containing it.
  const kind: DimensionGap["kind"] = has("broader") ? "broader"
    : has("differs") ? (has("match") || has("narrower") ? "partial" : "differs")
      : "narrower";
  return { dimension: "cancer", kind, claim: [claim.cancer], result: cancers };
}

/**
 * The gaps between the people a claim speaks for and the people a result counted. Empty when the result is direct.
 *
 * A result population may be a union of situations (disjunctive eligibility); it is compared dimension by dimension
 * through its projection, the union of its branches' values, which is exact for one dimension at a time. Cancers are
 * compared through `cancerParents` (the corpus `parent` links) when given: a colorectal trial cited for a colon claim is
 * broader, not different. Both sides are read normalized (`normalizeSituation`): a result in metastatic-on-scan
 * pancreatic cancer is a result in stage IV, and every value of an exhaustive dimension is the open dimension. A gap is
 * reported only on a dimension the claim itself writes down.
 *
 * A `narrower` gap is not a way the result counted people the claim does not speak for; it marks a part of the claim's
 * people the result did not measure. Whether that matters depends on the claim's other lines: `ArgumentGraph.lineGaps`
 * reports it only when no other supporting line covers the rest.
 */
export function situationGaps(claim: Situation, result: SituationOrUnion, cancerParents?: ReadonlyMap<string, string>): DimensionGap[] {
  const branches = situationBranches(result).map(b => normalizeSituation(wellFormed(b), cancerParents));
  const written = wellFormed(claim);
  const norm = normalizeSituation(written, cancerParents);
  const gaps: DimensionGap[] = [];
  const cg = cancerGap(claim, branches, cancerParents);
  if (cg) gaps.push(cg);
  for (const d of situationDimensions(written)) {
    const c = valuesOf(written, d);
    if (!c) continue;
    const r = new Set<string>();
    for (const b of branches) admitted(b, d).forEach(v => r.add(v));
    const kind = relateSets(admitted(norm, d), r);
    if (kind === "match") continue;
    const open = branches.some(b => !valuesOf(b, d));
    gaps.push({ dimension: d, kind, claim: valuesOf(norm, d) ?? c, result: open ? "any" : [...r] });
  }
  return disjointUnionGaps(norm, branches, gaps, cancerParents);
}

/**
 * A situation whose dimension values are all arrays of strings, which is what the schema says they are. A value read from
 * untyped data (a JSON file, a form) may be one string, a number or an object: a lone string is read as the one value
 * it names, anything else as the dimension left unstated. The same object comes back when nothing is malformed, so that
 * `normalizeSituation`'s cache still hits.
 */
function wellFormed(s: Situation): Situation {
  let out: Record<string, unknown> | undefined;
  for (const d of situationDimensions(s)) {
    const v = (s as Record<string, unknown>)[d];
    if (v === undefined || (Array.isArray(v) && v.every(x => typeof x === "string"))) continue;
    out ??= { ...s };
    if (Array.isArray(v)) { const strings = v.filter(x => typeof x === "string"); if (strings.length) out[d] = strings; else delete out[d]; }
    else if (typeof v === "string") out[d] = [v];
    else delete out[d];
  }
  return (out ?? s) as Situation;
}

/**
 * A union of populations is read one dimension at a time through its projection, which is exact only while some branch
 * overlaps the claim. A claim for stage II with nodes negative, against a population of stage II with nodes positive
 * OR stage III with nodes negative, projects onto stage II-III and nodes positive-or-negative: each dimension is only
 * broader, yet no one in either branch is a person the claim speaks for. When no branch overlaps the claim, every
 * dimension on which some branch lies wholly outside it is reported as `differs`.
 */
function disjointUnionGaps(claim: Situation, branches: Situation[], gaps: DimensionGap[], cancerParents?: ReadonlyMap<string, string>): DimensionGap[] {
  if (branches.length < 2) return gaps;
  const outside = (b: Situation): (Dimension | "cancer")[] => [
    ...(cancerRelation(claim.cancer, b.cancer, cancerParents) === "differs" ? ["cancer" as const] : []),
    ...situationDimensions(claim, b).filter(d => (valuesOf(claim, d) || valuesOf(b, d)) && relateSets(admitted(claim, d), admitted(b, d)) === "differs"),
  ];
  const per = branches.map(outside);
  if (per.some(x => x.length === 0)) return gaps;
  const dims = new Set(per.flat());
  const out = gaps.map(g => (dims.has(g.dimension) && g.kind !== "differs" ? { ...g, kind: "differs" as const } : g));
  if (!out.some(g => g.kind === "differs")) {
    const d = [...dims][0]!;
    out.push({ dimension: d, kind: "differs", claim: d === "cancer" ? [claim.cancer] : valuesOf(claim, d) ?? "any", result: d === "cancer" ? [...new Set(branches.map(b => b.cancer))] : [...new Set(branches.flatMap(b => [...admitted(b, d)]))] });
  }
  return out;
}

/** True when every person in `inner` is also in `outer`: every gap is only `narrower`, inner being a subset. */
export function within(inner: SituationOrUnion, outer: SituationOrUnion, cancerParents?: ReadonlyMap<string, string>): boolean {
  // Every branch of inner must lie inside some branch of outer. Sound, not complete: a branch of inner split across
  // two branches of outer is reported as not within. An outer branch is read with its implications written out, so
  // that a restriction it only implies still binds.
  return situationBranches(inner).every(i => situationBranches(outer).some(o =>
    situationGaps(normalizeSituation(o, cancerParents), i, cancerParents).every(g => g.kind === "narrower")));
}

/**
 * How `other` stands against `reference` on one dimension, as a set relation: exactly one of match, broader, narrower,
 * partial or differs. It is the relation `situationGaps(reference, other)` reports, extended to dimensions the
 * reference leaves open, and it is dual: `dimensionRelation(a, b, d)` is broader exactly when `dimensionRelation(b, a,
 * d)` is narrower. `within(inner, outer)` holds exactly when every dimension of inner is match or narrower against outer.
 * Both situations are read normalized (`normalizeSituation`).
 */
export function dimensionRelation(reference: Situation, other: Situation, d: Dimension, cancerParents?: ReadonlyMap<string, string>): GapKind {
  return relateSets(admitted(normalizeSituation(reference, cancerParents), d), admitted(normalizeSituation(other, cancerParents), d));
}

/** One cell of a claim's situation: a single value on each dimension a coverage check splits it by. */
export type CoverageCell = Partial<Record<Dimension, string>>;

/** Above this many cells the check falls back to one dimension at a time, which is what the marginal check already does. */
const MAX_COVERAGE_CELLS = 50_000;

/**
 * The cells of a claim's situation that no supporting population measured.
 *
 * `ArgumentGraph.narrowerCovered` asks one dimension at a time whether the supporting lines together measured every
 * value the claim speaks for. That misses an empty cell: lines measuring stage IB with PD-L1 below 1% and stage II-IIIA
 * with PD-L1 of 50% or more cover every stage and both PD-L1 bands, yet nobody with stage IB and PD-L1 of 50% or more
 * was measured. This checks the Cartesian product of the claim's values over the dimensions on which some line
 * measured only part of them (narrower or partial); a cell is covered when one population admits all of its values.
 * A population that differs from the claim on a dimension covers none of its cells there: that is indirectness, which
 * the line's own gap reports. Populations in an unrelated cancer cover nothing.
 */
export function jointCoverageGaps(claim: Situation, supporting: readonly SituationOrUnion[], cancerParents?: ReadonlyMap<string, string>): CoverageCell[] {
  const branches = supporting.flatMap(situationBranches).filter(b => cancerRelation(claim.cancer, b.cancer, cancerParents) !== "differs");
  if (!branches.length) return [];
  const dims = situationDimensions(claim).filter(d => {
    const c = valuesOf(claim, d);
    return c !== undefined && branches.some(b => {
      const v = valuesOf(b, d);
      if (!v) return false;
      const inside = c.filter(x => v.includes(x)).length;
      return inside > 0 && inside < c.length;
    });
  });
  if (!dims.length) return [];
  const covers = (b: Situation, cell: CoverageCell) => (Object.keys(cell) as Dimension[]).every(d => {
    const v = valuesOf(b, d);
    return !v || v.includes(cell[d]!);
  });
  const size = dims.reduce((n, d) => n * valuesOf(claim, d)!.length, 1);
  const grid: CoverageCell[] = size <= MAX_COVERAGE_CELLS
    ? dims.reduce<CoverageCell[]>((cells, d) => cells.flatMap(cell => valuesOf(claim, d)!.map(v => ({ ...cell, [d]: v }))), [{}])
    : dims.flatMap(d => valuesOf(claim, d)!.map(v => ({ [d]: v }) as CoverageCell));
  return grid.filter(cell => !branches.some(b => covers(b, cell)));
}

/** One line per restricted dimension, for reports. A union prints its branches joined by OR. */
export function describeSituation(s: SituationOrUnion): string {
  return situationBranches(s).map(b => {
    const parts = [b.cancer, ...situationDimensions(b).flatMap(d => (valuesOf(b, d) ? [`${d}=${valuesOf(b, d)!.join("|")}`] : []))];
    return parts.join("; ");
  }).join("  OR  ");
}

// ---------------------------------------------------------------------------------------------------------------------
// Thresholded dimensions: the quantity behind a band, and where its cuts fall
// ---------------------------------------------------------------------------------------------------------------------

/** "[a,b)": the cut value opens the band above it ("50% or more"). "(a,b]": it closes the band below ("PSA 10 to 20"). */
export type Closure = "[a,b)" | "(a,b]";

/**
 * The quantity a banded dimension is read from: its unit, the smallest value, the cuts between bands, and on which side
 * of each cut the cut value itself falls (one closure for every cut, or one per cut). `dimension` names the dimension
 * whose values are the bands, in order; a quantity with no dimension of its own (PSA) is a helper for composite rules.
 */
export type NumericDimension = { unit: string; min: number; cuts: readonly number[]; closure: Closure | readonly Closure[]; bands: readonly string[]; dimension?: Dimension; basis: string };

export const NUMERIC_DIMENSIONS = {
  polypSizeBand: {
    dimension: "polypSizeBand", unit: "mm", min: 0, cuts: [6, 10], closure: "[a,b)", bands: DIMENSIONS.polypSizeBand,
    basis: "The joint European guideline's whole-millimetre bands (5 mm or less, 6 to 9 mm, 10 mm or more): a measurement below 6 mm is in the first band and one of 10 mm in the last.",
  },
  pdl1TumourCells: {
    dimension: "pdl1TumourCells", unit: "%", min: 0, cuts: [1, 50], closure: "[a,b)", bands: DIMENSIONS.pdl1TumourCells,
    basis: "The lung trials' bands: below 1%, 1 to 49%, 50% or more of tumour cells. Assays differ; a binding names its own in `assay`.",
  },
  hnsccCps: {
    dimension: "hnsccCps", unit: "score", min: 0, cuts: [1, 10, 20], closure: "[a,b)", bands: DIMENSIONS.hnsccCps,
    basis: "The combined positive score bands of KEYNOTE-048 (below 1, 1 or more, 20 or more) and KEYNOTE-689 (1 or more, 10 or more): below 1, 1 to 9, 10 to 19, 20 or more.",
  },
  ageBand: { dimension: "ageBand", unit: "years", min: 0, cuts: [70], closure: "[a,b)", bands: DIMENSIONS.ageBand, basis: "Under 70, and 70 or older, as the adjuvant oxaliplatin literature splits age." },
  ki67: { dimension: "ki67", unit: "%", min: 0, cuts: [20], closure: "[a,b)", bands: DIMENSIONS.ki67, basis: "monarchE's cut: Ki-67 below 20%, and 20% or more." },
  psa: {
    unit: "microgram/litre", min: 0, cuts: [10, 20, 40], closure: ["[a,b)", "(a,b]", "(a,b]"], bands: ["below-10", "10-to-20", "above-20-to-40", "above-40"],
    basis: "NICE NG131 table 1 (PSA less than 10; 10 to 20; more than 20) and its docetaxel recommendation (PSA greater than 40), quoted in claims prostate-risk and prostate-docetaxel.",
  },
} as const satisfies Record<string, NumericDimension>;

export type NumericBand = { value: string; min: number; max?: number; minInclusive: boolean; maxInclusive: boolean };

const numericDefinition = (name: string): NumericDimension | undefined => (NUMERIC_DIMENSIONS as Record<string, NumericDimension>)[name];
const closureAt = (def: NumericDimension, i: number): Closure => (typeof def.closure === "string" ? def.closure : def.closure[i]);

/** The bands of a thresholded quantity with their bounds, in order. Empty for an unknown name. */
export function numericBands(name: string): NumericBand[] {
  const def = numericDefinition(name);
  if (!def) return [];
  return def.bands.map((value, i) => ({
    value,
    min: i === 0 ? def.min : def.cuts[i - 1],
    minInclusive: i === 0 ? true : closureAt(def, i - 1) === "[a,b)",
    ...(i < def.cuts.length ? { max: def.cuts[i] } : {}),
    maxInclusive: i < def.cuts.length ? closureAt(def, i) === "(a,b]" : false,
  }));
}

const inBand = (b: { min?: number; max?: number; minInclusive?: boolean; maxInclusive?: boolean }, v: number) =>
  (b.min === undefined || (b.minInclusive === false ? v > b.min : v >= b.min)) && (b.max === undefined || (b.maxInclusive === false ? v < b.max : v <= b.max));

/** The one band a value of a thresholded quantity falls in; undefined for a value below the scale or not a number. */
export function classifyNumeric(name: string, value: number): string | undefined {
  const def = numericDefinition(name);
  if (!def || !Number.isFinite(value) || value < def.min) return undefined;
  return numericBands(name).find(b => inBand(b, value))?.value;
}

// ---------------------------------------------------------------------------------------------------------------------
// Composite groups and the atomic criteria they are made of
// ---------------------------------------------------------------------------------------------------------------------

/** Measured atoms of a patient: a number (PSA), an ordinal grade (grade group), or a category (T stage). */
export type AtomicValues = { readonly [quantity: string]: number | string | undefined };

/** The atoms a composite can be decomposed into, with their scales. */
export const ATOMIC_QUANTITIES = {
  psa: { unit: "microgram/litre" },
  gleasonGradeGroup: { values: [1, 2, 3, 4, 5] },
  tStage: { values: ["T1", "T2", "T3", "T4"] },
  // Measured organ function and fitness, read by the safety gates and by trial enrolment envelopes
  // (enrolment-envelope.ts). Each is more specific than the band of the dimension it refines.
  /** Age in completed years; refines `ageBand`. */
  ageYears: { unit: "years" },
  /** ECOG/WHO performance status; refines `performanceStatus`. */
  ecogScore: { values: [0, 1, 2, 3, 4] },
  /** Creatinine clearance; refines `renalFunction`. */
  creatinineClearanceMlMin: { unit: "mL/min" },
  /** Left ventricular ejection fraction; refines `cardiacFunction`. */
  lvefPercent: { unit: "%" },
} as const;

/** One atom's condition: one of `values`, or within `min`/`max` (inclusive unless said otherwise). */
export type AtomicCriterion = { quantity: string; values?: readonly (string | number)[]; min?: number; max?: number; minInclusive?: boolean; maxInclusive?: boolean };
export type Requirement = { criterion: AtomicCriterion } | { allOf: Requirement[] } | { anyOf: Requirement[] } | { atLeast: number; of: Requirement[] };

export const AtomicCriterionSchema = z.strictObject({
  quantity: z.string().min(1),
  values: z.array(z.union([z.string(), z.number()])).min(1).optional(),
  min: z.number().optional(), max: z.number().optional(), minInclusive: z.boolean().optional(), maxInclusive: z.boolean().optional(),
});
export const RequirementSchema: z.ZodType<Requirement> = z.lazy(() => z.union([
  z.strictObject({ criterion: AtomicCriterionSchema }),
  z.strictObject({ allOf: z.array(RequirementSchema).min(1) }),
  z.strictObject({ anyOf: z.array(RequirementSchema).min(1) }),
  z.strictObject({ atLeast: z.number().int().positive(), of: z.array(RequirementSchema).min(1) }),
]));

type Truth = boolean | undefined;

/** Three-valued (Kleene) truth of a requirement: undefined when an atom it needs is not measured and would decide it. */
function truthOf(req: Requirement, atoms: AtomicValues, missing: Set<string>): Truth {
  if ("criterion" in req) {
    const c = req.criterion, v = atoms[c.quantity];
    if (v === undefined) { missing.add(c.quantity); return undefined; }
    if (c.values && !c.values.includes(v)) return false;
    if (c.min !== undefined || c.max !== undefined) return typeof v === "number" && inBand(c, v);
    return true;
  }
  const parts = ("allOf" in req ? req.allOf : "anyOf" in req ? req.anyOf : req.of).map(r => truthOf(r, atoms, missing));
  const yes = parts.filter(x => x === true).length, unknown = parts.filter(x => x === undefined).length;
  const need = "allOf" in req ? parts.length : "anyOf" in req ? 1 : req.atLeast;
  if (yes >= need) return true;
  return yes + unknown >= need ? undefined : false;
}

/**
 * Whether measured atoms meet a requirement: applies, ineligible, or undetermined, naming the atoms that would decide
 * it. An any-of requirement already met by one atom applies whatever the others are.
 */
export function evaluateCompositeRequirement(req: Requirement, atoms: AtomicValues): { eligibility: "applies" | "ineligible" | "undetermined"; missing: string[] } {
  const missing = new Set<string>();
  const t = truthOf(req, atoms, missing);
  return t === true ? { eligibility: "applies", missing: [] } : t === false ? { eligibility: "ineligible", missing: [] } : { eligibility: "undetermined", missing: [...missing].sort() };
}

/**
 * A composite dimension as the rule that assigns it from atoms: its values tried highest first, each with the
 * requirement that puts someone in it. `basis` is the claim that quotes the rule.
 */
export type CompositeRule = { dimension: Dimension; atoms: readonly string[]; basis: { claim: string; source: string }; order: readonly { value: string; requirement: Requirement }[] };

const gg = (...values: number[]): Requirement => ({ criterion: { quantity: "gleasonGradeGroup", values } });
const t = (...values: string[]): Requirement => ({ criterion: { quantity: "tStage", values } });
const psaAbove20: Requirement = { criterion: { quantity: "psa", min: 20, minInclusive: false } };

export const COMPOSITE_RULES: { readonly [name: string]: CompositeRule } = {
  /**
   * NICE NG131 table 1, as quoted in claim `prostate-risk`: CPG 1 is grade group 1, PSA below 10 and T1-T2; CPG 2 is
   * grade group 2 or PSA 10 to 20, with T1-T2; CPG 3 is grade group 2 with PSA 10 to 20, or grade group 3, with T1-T2;
   * CPG 4 is one of grade group 4, PSA above 20, T3; CPG 5 is two or more of those, or grade group 5, or T4. A person
   * is in the highest group whose criteria they meet.
   */
  prostateCpg: {
    dimension: "prostateCpg", atoms: ["psa", "gleasonGradeGroup", "tStage"],
    basis: { claim: "prostate-risk", source: "NICE NG131 table 1" },
    order: [
      { value: "5", requirement: { anyOf: [{ atLeast: 2, of: [gg(4), psaAbove20, t("T3")] }, gg(5), t("T4")] } },
      { value: "4", requirement: { anyOf: [gg(4), psaAbove20, t("T3")] } },
      { value: "3", requirement: { allOf: [t("T1", "T2"), { anyOf: [{ allOf: [gg(2), { criterion: { quantity: "psa", min: 10, max: 20 } }] }, gg(3)] }] } },
      { value: "2", requirement: { allOf: [t("T1", "T2"), { anyOf: [gg(2), { criterion: { quantity: "psa", min: 10, max: 20 } }] }] } },
      { value: "1", requirement: { allOf: [gg(1), { criterion: { quantity: "psa", min: 0, max: 10, maxInclusive: false } }, t("T1", "T2")] } },
    ],
  },
};

/**
 * The value of a composite dimension the atoms assign: the highest group whose requirement they meet. Undefined when a
 * higher group is still undecided for want of an atom, or when no group's requirement is met.
 */
export function classifyComposite(name: string, atoms: AtomicValues): string | undefined {
  const rule = COMPOSITE_RULES[name];
  if (!rule) return undefined;
  for (const { value, requirement } of rule.order) {
    const r = evaluateCompositeRequirement(requirement, atoms).eligibility;
    if (r === "applies") return value;
    if (r === "undetermined") return undefined;
  }
  return undefined;
}
