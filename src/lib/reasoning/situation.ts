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
  /** Where in the course of treatment the statement applies. */
  /**
   * `extended-adjuvant` (appended for the HER2-positive slice): after a completed course of adjuvant HER2-directed
   * treatment, as in ExteNET, where neratinib began once a year of trastuzumab had ended.
   */
  phase: ["neoadjuvant", "post-neoadjuvant", "adjuvant-after-primary-surgery", "metastatic-first-line", "metastatic-later-line", "extended-adjuvant", "metastatic-maintenance"],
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
  /** Lymphovascular invasion in the surgical specimen after neoadjuvant treatment. */
  residualLvi: ["present", "absent"],
  /** Lymph nodes at surgery after neoadjuvant treatment. */
  residualNodes: ["ypn0", "ypn-positive"],
  /** Circulating tumour DNA after neoadjuvant treatment or surgery. */
  ctdna: ["detected", "not-detected"],
  /** Adjuvant pembrolizumab after surgery. */
  adjuvantImmunotherapy: ["given", "not-given"],
  /** Adjuvant capecitabine after surgery. */
  adjuvantCapecitabine: ["given", "not-given"],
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
  /** EGFR exon 19 deletion or L858R, ALK rearrangement, or tested and carrying neither. */
  driverAlteration: ["egfr-sensitizing", "alk-rearranged", "no-egfr-alk"],
  /**
   * PD-L1 on tumour cells, in the bands lung trials use. The assays differ (IMpower010 SP263 tumour cells, PEARLS
   * 22C3 tumour proportion score); a claim that names a band says whose.
   */
  pdl1TumourCells: ["below-1", "1-to-49", "50-or-more"],
  /** Lung cancer stage group at resection, in the edition `stagingEdition` names. IIIB here is T3-4 N2 (eighth edition). */
  lungStage: ["IA", "IB", "II", "IIIA", "IIIB"],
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
  breastProcedure: ["planning", "conservation", "mastectomy"],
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
  /** Pancreatic scan class before treatment. Operability also depends on fitness. */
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
  // CE.6 used 65 for eligibility. Fitness is a separate clinical assessment.
  mgmtMethylation: ["methylated", "unmethylated", "indeterminate"],
  gbmAgeGroup: ["under-65", "65-or-older"],
  /** EF-14 randomised only after chemoradiation, excluding progressive disease. */
  gbmSetting: ["initial", "maintenance-without-progression"],
  /** Brain metastases at the treatment decision. HER2CLIMB and DESTINY-Breast12 pool the two active groups. */
  cnsMetastasisStatus: ["none", "stable-treated", "active-untreated", "active-progressing"],
  // Metastatic prostate cancer. A dimension left open counts both values.
  prostateDiseaseState: ["mhspc", "mcrpc"],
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
  // Urothelial carcinoma. Cisplatin ineligibility alone does not establish carboplatin eligibility.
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
} as const;

export type Dimension = keyof typeof DIMENSIONS;
export const DIMENSION_NAMES = Object.keys(DIMENSIONS) as Dimension[];

const dimensionShape = Object.fromEntries(
  DIMENSION_NAMES.map(d => [d, z.array(z.enum(DIMENSIONS[d] as unknown as [string, ...string[]])).min(1).optional()]),
) as { [D in Dimension]: z.ZodOptional<z.ZodArray<z.ZodEnum<{ [V in (typeof DIMENSIONS)[D][number]]: V }>>> };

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

/** The values a union of situations takes on one dimension: the union of its branches' values, or open if any branch is. */
function projectedValues(branches: Situation[], d: Dimension): readonly string[] | undefined {
  const out = new Set<string>();
  for (const b of branches) {
    const v = valuesOf(b, d);
    if (!v) return undefined;
    v.forEach(x => out.add(x));
  }
  return [...out];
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
 * broader, not different.
 *
 * A `narrower` gap is not a way the result counted people the claim does not speak for; it marks a part of the claim's
 * people the result did not measure. Whether that matters depends on the claim's other lines: `ArgumentGraph.lineGaps`
 * reports it only when no other supporting line covers the rest.
 */
export function situationGaps(claim: Situation, result: SituationOrUnion, cancerParents?: ReadonlyMap<string, string>): DimensionGap[] {
  const branches = situationBranches(result);
  const gaps: DimensionGap[] = [];
  const cg = cancerGap(claim, branches, cancerParents);
  if (cg) gaps.push(cg);
  for (const d of DIMENSION_NAMES) {
    const c = valuesOf(claim, d);
    if (!c) continue;
    const r = projectedValues(branches, d);
    if (!r) { gaps.push({ dimension: d, kind: "broader", claim: c, result: "any" }); continue; }
    const inside = r.filter(v => c.includes(v));
    if (inside.length === r.length) {
      if (r.length < c.length) gaps.push({ dimension: d, kind: "narrower", claim: c, result: r });
      continue;
    }
    gaps.push({ dimension: d, kind: inside.length === 0 ? "differs" : c.some(v => !r.includes(v)) ? "partial" : "broader", claim: c, result: r });
  }
  return gaps;
}

/** True when every person in `inner` is also in `outer`: every gap is only `narrower`, inner being a subset. */
export function within(inner: SituationOrUnion, outer: SituationOrUnion, cancerParents?: ReadonlyMap<string, string>): boolean {
  // Every branch of inner must lie inside some branch of outer. Sound, not complete: a branch of inner split across
  // two branches of outer is reported as not within.
  return situationBranches(inner).every(i => situationBranches(outer).some(o =>
    situationGaps(o, i, cancerParents).every(g => g.kind === "narrower")));
}

/**
 * The people an open dimension admits: every value, and also people nobody classified on it. Open is therefore the top
 * of the order, strictly above a restriction that lists every value. A claim about "CPG 1 to 5" speaks for people
 * whose group was assigned; a population that never recorded the group is broader than that claim, not equal to it.
 */
const UNCLASSIFIED = "\u0000unclassified";
const admitted = (s: Situation, d: Dimension): Set<string> => new Set(valuesOf(s, d) ?? [...DIMENSIONS[d], UNCLASSIFIED]);

/**
 * How `other` stands against `reference` on one dimension, as a set relation: exactly one of match, broader, narrower,
 * partial or differs. It is the relation `situationGaps(reference, other)` reports, extended to dimensions the
 * reference leaves open, and it is dual: `dimensionRelation(a, b, d)` is broader exactly when `dimensionRelation(b, a,
 * d)` is narrower. `within(inner, outer)` holds exactly when every dimension of inner is match or narrower against outer.
 */
export function dimensionRelation(reference: Situation, other: Situation, d: Dimension): GapKind {
  const r = admitted(reference, d), o = admitted(other, d);
  let inside = 0;
  for (const v of o) if (r.has(v)) inside++;
  if (inside === 0) return "differs";
  if (inside === o.size) return o.size === r.size ? "match" : "narrower";
  return inside === r.size ? "broader" : "partial";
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
  const dims = DIMENSION_NAMES.filter(d => {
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
    const parts = [b.cancer, ...DIMENSION_NAMES.flatMap(d => (valuesOf(b, d) ? [`${d}=${valuesOf(b, d)!.join("|")}`] : []))];
    return parts.join("; ");
  }).join("  OR  ");
}
