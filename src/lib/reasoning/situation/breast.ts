const BREAST = ["breast-cancer"] as const;

/** Why the specimen-specific receptor dimensions are kept with no situation using them. */
const CONVERSION_RESERVED = "A patient fact recording receptor conversion between primary and metastatic biopsies; options are written on receptorStatus and none restricts it yet.";

/** monarchE cohort 1 clinicopathological rule (PMC10950161, Methods). Ki-67 is a separate restriction. */
export function monarchECohort1Risk(nodes: "none" | "1-3" | "4-or-more", grade?: "1" | "2" | "3", sizeMm?: number) {
  if (nodes === "none") return "outside";
  if (nodes === "4-or-more" || grade === "3") return "meets";
  if (sizeMm === undefined || !Number.isFinite(sizeMm) || sizeMm < 0) return undefined;
  if (sizeMm >= 50) return "meets";
  return grade === undefined ? undefined : "outside";
}

export const breast = {
  /** Receptor-defined breast cancer type. */
  receptorStatus: { values: ["triple-negative", "hr-positive-her2-negative", "her2-positive"], cancers: BREAST },
  /** What surgery after neoadjuvant treatment found. */
  pathologicResponse: { values: ["pcr", "rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"], cancers: BREAST },
  /** Platinum in the neoadjuvant regimen. */
  neoadjuvantPlatinum: { values: ["given", "not-given"], cancers: BREAST },
  /** Anthracycline and taxane in the neoadjuvant regimen. */
  neoadjuvantAnthracyclineTaxane: { values: ["given", "not-given"], cancers: BREAST },
  /**
   * Basal or non-basal within triple-negative disease, by PAM50 or by the immunohistochemical surrogate (CK5/6 or EGFR
   * positive) as each source defines it. A claim that rests on one definition says so in its statement.
   */
  intrinsicSubtype: { values: ["basal", "non-basal"], cancers: BREAST },
  /** Lymph nodes at surgery after neoadjuvant treatment. */
  residualNodes: { values: ["ypn0", "ypn-positive"], cancers: BREAST },
  /**
   * Hormone receptor status within a receptor group, for HER2-positive disease (added for the HER2-positive residual
   * slice): ExteNET's residual-disease result and Yau's HER2-positive models are reported separately for HR-positive
   * and HR-negative disease. A dimension rather than new `receptorStatus` values, because "her2-positive" already
   * holds both and the values of one dimension must not overlap.
   */
  hormoneReceptor: { values: ["positive", "negative"], cancers: BREAST },
  /**
   * HER2-directed treatment given with neoadjuvant chemotherapy: trastuzumab alone (`single`) or trastuzumab with
   * pertuzumab or another HER2 agent (`dual`). KATHERINE enrolled mostly after trastuzumab alone, DESTINY-Breast05
   * mostly after dual blockade; the reader today has usually had dual blockade.
   */
  neoadjuvantHer2Therapy: { values: ["single", "dual", "not-given"], cancers: BREAST },
  /**
   * HER2-directed treatment completed after surgery before the statement applies: the background an extended-adjuvant
   * trial's patients had (ExteNET: trastuzumab; none had trastuzumab emtansine), or the adjuvant drug a prognostic
   * cohort was treated with.
   */
  adjuvantHer2Therapy: { values: ["trastuzumab", "trastuzumab-pertuzumab", "trastuzumab-emtansine", "trastuzumab-deruxtecan"], cancers: BREAST },
  /**
   * Positive axillary lymph nodes counted at surgery (pN, or ypN after neoadjuvant treatment). Added for the adjuvant
   * CDK4/6 slice: monarchE, NATALEE and PALLAS draw their risk groups on the node count, not on stage alone.
   */
  axillaryNodes: { values: ["none", "1-3", "4-or-more"], cancers: BREAST, exhaustive: true },
  /** Ki-67 index of the primary tumour, at the 20% cut monarchE used for its cohort 2 and its Ki-67 analyses. */
  ki67: { values: ["below-20-percent", "20-percent-or-more"], cancers: BREAST },
  /** Histologic grade of the primary tumour: monarchE's cohort 1 admits one to three nodes only with grade 3 (or a tumour of 5 cm or more). */
  histologicGrade: { values: ["1", "2", "3"], cancers: BREAST },
  // A claim has a single situation. Keep the disjunction intact on both sides of the binding.
  monarchECohort1Risk: {
    values: ["meets", "outside"], cancers: BREAST,
    reservedReason: "For the queued monarchE cohort 1 subgroup binding (PMID 38194616).",
  },
  // Breast local treatment. Separate planned surgery from pathology known only after it.
  // Clinical response on examination and pathological response at surgery are separate observations.
  baselineNodalStatus: { values: ["cN0", "cN1", "cN2-3"], cancers: BREAST },
  postNeoadjuvantClinicalNodes: { values: ["ycN0", "ycN-positive"], cancers: BREAST },
  postNeoadjuvantPathNodes: { values: ["ypN0", "ypN-itc", "ypN-micro", "ypN-macro"], cancers: BREAST },
  axillaryStagingMethod: { values: ["slnb-standard", "slnb-3plus-dual-tracer", "targeted-axillary-dissection", "alnd"], cancers: BREAST },
  /** Verify operable, non-inflammatory cT1–3 M0 with needle-proven N1, preoperative chemotherapy,
   * clear margins and pathological staging by at least two sentinel nodes or dissection per B-51. */
  breastB51Criteria: { values: ["meets", "outside"], cancers: BREAST },
  /** SUPREMO pathology after primary surgery. pT1–2N1, pT3N0 or pT2N0 with grade 3 or lymphovascular invasion. */
  breastSupremoRisk: { values: ["intermediate", "outside"], cancers: BREAST },
  breastProcedure: { values: ["planning", "conservation", "mastectomy"], cancers: BREAST },
  /** Operation being discussed on the affected side. Contralateral surgery is a separate decision. */
  mastectomyType: { values: ["nipple-sparing", "skin-sparing", "total-simple", "breast-conserving"], cancers: BREAST },
  /** Clinical or imaging involvement takes precedence over distance. Middle band is >1 through 2 cm. */
  tumourToNippleDistance: { values: ["up-to-1cm", "1-to-2cm", "over-2cm", "nipple-involved"], cancers: BREAST },
  nippleMargin: { values: ["negative", "positive", "not-assessed"], cancers: BREAST },
  breastFocality: { values: ["unifocal", "multifocal-multicentric"], cancers: BREAST },
  contralateralRisk: { values: ["average", "germline-brca-or-high-risk"], cancers: BREAST },
  /** Whether clear margins, acceptable shape and planned radiotherapy are feasible together. */
  conservationWithRt: { values: ["feasible", "unsuitable"], cancers: BREAST },
  /** How nodal disease was found matters even at the same node count. Sentinel values follow a clinically negative axilla. */
  axillaryFinding: { values: ["clinically-negative", "needle-positive", "sentinel-micro", "sentinel-1-2-macro", "sentinel-more-macro"], cancers: BREAST },
  /** The complete NICE NG101 1.13.7 definition, including margins, age and willingness to take endocrine therapy. */
  breastRtOmission: { values: ["meets-ng101", "outside-ng101"], cancers: BREAST },
  /** Findings after primary mastectomy. Involved margins or nodal macrometastases take precedence over T category. */
  postMastectomyRisk: { values: ["macro-or-involved-margin", "node-negative-t3-t4-clear", "low"], cancers: BREAST },
  /** Whole-breast irradiation with systemic treatment, the setting for the axillary discussion in NG101 1.4.13. */
  wholeBreastRtWithSystemic: { values: ["planned", "not-planned"], cancers: BREAST },
  // Breast radiotherapy. The two reconstruction trials used 16 fractions, outside these schedule bands.
  breastRtField: { values: ["whole-breast", "partial-breast", "regional-nodal", "chest-wall-pmrt"], cancers: BREAST },
  breastRtSchedule: { values: ["ultra-hypofractionated-5f", "moderate-hypofractionated-15f", "conventional-25f"], cancers: BREAST },
  breastReconstruction: { values: ["none", "implant", "autologous"], cancers: BREAST },
  concurrentSystemicRt: { values: ["none", "capecitabine", "olaparib", "pembrolizumab"], cancers: BREAST },
  // Metastatic HR-positive breast cancer. Leave untested or inconclusive results open.
  esr1Mutation: { values: ["mutated", "wild-type"], cancers: BREAST },
  /** PIK3CA takes precedence when alterations coexist. AKT1 or PTEN alone cannot select the SOLAR-1 cohort. */
  pi3kAktPten: { values: ["pik3ca-mutated", "akt1-or-pten-without-pik3ca", "unaltered"], cancers: BREAST },
  /** Within IHC 0, ultralow requires membrane staining. An unspecified IHC 0 cannot assign either category. */
  her2LowStatus: { values: ["her2-low", "her2-ultralow", "her2-zero"], cancers: BREAST },
  /** Within HER2-negative breast cancer, low means IHC 1+ or IHC 2+ with negative ISH. */
  her2Expression: { values: ["zero", "low"], cancers: BREAST },
  // A reproductive goal and a reason for testing describe different decisions.
  menopausalStatus: { values: ["premenopausal", "postmenopausal"], cancers: BREAST },
  surveillanceContext: { values: ["asymptomatic-curative-follow-up", "new-symptoms-or-suspicion"], cancers: BREAST },
  /**
   * Receptor-defined type of a breast cancer on the primary tumour and on a biopsy of metastatic disease, kept apart
   * because the two can differ (receptor conversion). `receptorStatus`, which the options are written on, stays the
   * type the treatment decision rests on.
   */
  primaryReceptorStatus: { values: ["triple-negative", "hr-positive-her2-negative", "her2-positive"], cancers: BREAST, reservedReason: CONVERSION_RESERVED },
  metastaticReceptorStatus: { values: ["triple-negative", "hr-positive-her2-negative", "her2-positive"], cancers: BREAST, reservedReason: CONVERSION_RESERVED },
} as const;
