/**
 * THE WORDS THE REASONING SURFACES USE, IN ONE PLACE.
 *
 * /reasoning/, the evidence-standing section of a record page, the provenance drawer and the decision aids all print the
 * same handful of engine values to a reader: a GRADE tier, the domain of a downgrade, the kind of a defeater, whether an
 * option applies to a person, the kind of a claim, a regulator's status. Each used to carry its own copy of the labels,
 * and copies drift: one page said "Very low" where another said "Very Low", one said "unanswered" where another said
 * "open". This file is the one copy.
 *
 * It imports nothing, so a client component may import it without pulling the argument graph into the browser
 * (src/lib/client-bundle.test.ts). The unions here mirror the engine's; src/lib/reasoning/projection.ts checks at
 * compile time that they still match, so a tier or a domain the engine adds fails the typecheck until it has a label.
 */

// ---------------------------------------------------------------------------------------------------------------------
// GRADE
// ---------------------------------------------------------------------------------------------------------------------

/** The engine's GRADE tiers plus `untested`, most certain first (reasoner.ts `GRADE_TIERS`). */
export const REASONING_TIERS = ["high", "moderate", "low", "very-low", "untested"] as const;
export type ReasoningTier = (typeof REASONING_TIERS)[number];

export const TIER_LABEL: Record<ReasoningTier, string> = { high: "High", moderate: "Moderate", low: "Low", "very-low": "Very low", untested: "Not graded" };

/** Position in `REASONING_TIERS`: 0 is most certain. */
export const tierRank = (t: ReasoningTier): number => REASONING_TIERS.indexOf(t);
/** For sorting, most certain first. */
export const compareTierRank = (a: ReasoningTier, b: ReasoningTier): number => tierRank(a) - tierRank(b);

/** The GRADE domains a ledger entry can name (reasoner.ts `GradeDomain`). */
export const GRADE_DOMAINS = ["design", "risk-of-bias", "inconsistency", "indirectness", "imprecision", "premise", "note"] as const;
export type GradeDomainName = (typeof GRADE_DOMAINS)[number];

/** The GRADE names, for a reader who knows them: the record pages print these beside the reason. */
export const DOMAIN_LABEL: Record<GradeDomainName, string> = {
  design: "Design", "risk-of-bias": "Risk of bias", inconsistency: "Inconsistency", indirectness: "Indirectness",
  imprecision: "Imprecision", premise: "Premise", note: "Note",
};

/** The same domains in plain words, for a reader who does not know GRADE. */
export const DOMAIN_PLAIN: Record<GradeDomainName, string> = {
  design: "Kind of study", "risk-of-bias": "How the analysis was done", inconsistency: "Some evidence points the other way",
  indirectness: "Studied in different people or treatments", imprecision: "Imprecise or early result",
  premise: "Rests on a less certain finding", note: "Note",
};

/** A domain the engine names that this file does not: printed as written rather than dropped. */
export const domainLabel = (d: string, plain = false): string => (plain ? DOMAIN_PLAIN : DOMAIN_LABEL)[d as GradeDomainName] ?? d;

/** The status of a ledger entry that rests on a doubt: still open, or stated and accepted by the authors. */
export const DOUBT_STATUS_LABEL: Record<"open" | "residual", string> = { open: "unanswered", residual: "accepted" };

// ---------------------------------------------------------------------------------------------------------------------
// CLAIMS AND DEFEATERS
// ---------------------------------------------------------------------------------------------------------------------

/** argument.ts `CLAIM_KINDS`. */
export const CLAIM_KINDS = ["effect", "prognosis", "rate", "safety", "absence", "practice", "translation"] as const;
export type ClaimKindName = (typeof CLAIM_KINDS)[number];

export const CLAIM_KIND_LABEL: Record<ClaimKindName, string> = {
  effect: "Effect", prognosis: "Outlook", rate: "Rate", safety: "Safety", absence: "Not yet tested", practice: "Practice",
  translation: "Borrowed from another setting",
};
export const claimKindLabel = (k: string): string => CLAIM_KIND_LABEL[k as ClaimKindName] ?? k;

/** argument.ts `DefeaterSchema.kind`, with the meaning argument.ts gives each. */
export const DEFEATER_KINDS = ["rebutting", "undermining", "undercutting"] as const;
export type DefeaterKindName = (typeof DEFEATER_KINDS)[number];

export const DEFEATER_KIND_LABEL: Record<DefeaterKindName, string> = {
  rebutting: "The claim may be false",
  undermining: "The evidence may be unsound",
  undercutting: "The inference may not carry",
};
export const defeaterKindLabel = (k: string): string => DEFEATER_KIND_LABEL[k as DefeaterKindName] ?? k;

// ---------------------------------------------------------------------------------------------------------------------
// OPTIONS AND ELIGIBILITY
// ---------------------------------------------------------------------------------------------------------------------

/** Three-valued eligibility (eligibility.ts `Tri`, decision.ts `eligibilityOf`). */
export const ELIGIBILITY_STATUSES = ["applies", "undetermined", "ineligible"] as const;
export type EligibilityStatus = (typeof ELIGIBILITY_STATUSES)[number];

export const ELIGIBILITY_LABEL: Record<EligibilityStatus, string> = { applies: "Applies", undetermined: "Needs testing", ineligible: "Does not apply" };

/** reasoner.ts `OptionComparison["verdict"]`. */
export const OPTION_VERDICTS = ["supported", "uncertain", "contested", "not-supported", "undetermined", "ineligible"] as const;
export type OptionVerdict = (typeof OPTION_VERDICTS)[number];

export const VERDICT_LABEL: Record<OptionVerdict, string> = {
  supported: "Supported", uncertain: "Uncertain", contested: "Contested", "not-supported": "Not supported", undetermined: "Depends on the person", ineligible: "Not eligible",
};

/**
 * Situation dimensions whose key does not read as words once split at its capitals: an abbreviation, or a word the
 * split would break. Every other key is split (`clinicalStage` → "Clinical stage"). Only names, never values.
 */
const DIMENSION_NAME: Record<string, string> = {
  ctdna: "ctDNA",
  germlineBrca: "Germline BRCA",
  tumourBrca: "Tumour BRCA",
  pdl1TumourCells: "PD-L1 on tumour cells",
  pdl1Cps: "PD-L1 combined positive score",
  javelinPdL1: "PD-L1 (JAVELIN SP263 definition)",
  ki67: "Ki-67",
  mgmtMethylation: "MGMT methylation",
  gbmAgeGroup: "Age group (glioblastoma)",
  gbmSetting: "Setting (glioblastoma)",
  cnsMetastasisStatus: "Brain metastases",
  cyp2d6Comedication: "CYP2D6 inhibitor taken",
  primaryReceptorStatus: "Receptor status of the primary tumour",
  metastaticReceptorStatus: "Receptor status of a metastasis",
  hrdStatus: "HRD status",
  esr1Mutation: "ESR1 mutation",
  pi3kAktPten: "PI3K, AKT or PTEN alteration",
  her2LowStatus: "HER2-low status",
  her2Expression: "HER2 expression",
  nsclcHistology: "NSCLC histology",
  lorlatinibProgression: "Progression on lorlatinib",
  psmaPet: "PSMA PET",
  hrrAlteration: "HRR alteration",
  priorArpi: "Prior ARPI",
  arpiProgression: "Progression on an ARPI",
  imdcRisk: "IMDC risk",
  rccHistology: "Kidney cancer histology",
  rccTCellInflamedGep: "Tumour RNA score for T-cell inflammation (KEYNOTE-426)",
  rccAngiogenesisSignature: "Tumour RNA score for blood vessel growth (KEYNOTE-426)",
  brafV600: "BRAF V600",
  dlbclLine: "Line of therapy (DLBCL)",
  dlbclIpi: "IPI (DLBCL)",
  dlbclRelapseTiming: "Relapse timing (DLBCL)",
  dlbclCellOfOrigin: "Cell of origin (DLBCL)",
  priorCarT: "Prior CAR-T",
  priorBcma: "Prior BCMA-directed therapy",
  bccRisk: "Risk (basal cell carcinoma)",
  bccSubtype: "Subtype (basal cell carcinoma)",
  bccPresentation: "Presentation (basal cell carcinoma)",
  bccSite: "Site (basal cell carcinoma)",
  bccExcision: "Excision (basal cell carcinoma)",
  prostateCpg: "Cambridge Prognostic Group",
  latitudeRisk: "LATITUDE risk",
  rectalRapidoRisk: "RAPIDO risk",
  rectalProdige23: "PRODIGE 23 criteria",
  rectalProspect: "PROSPECT criteria",
  rectalStageIIIPreop: "Treatment before surgery (rectal, pathologic stage III)",
  stageIIIRiskGroup: "Stage III risk group",
  stageIIRisk: "Stage II risk",
  breastB51Criteria: "B-51 criteria",
  breastSupremoRisk: "SUPREMO risk",
  breastRtOmission: "Breast radiotherapy omission",
  breastRtField: "Breast radiotherapy field",
  breastRtSchedule: "Breast radiotherapy schedule",
  concurrentSystemicRt: "Systemic therapy with radiotherapy",
  wholeBreastRtWithSystemic: "Whole-breast radiotherapy with systemic therapy",
  urothelialNac: "Neoadjuvant chemotherapy (urothelial)",
  allSetting: "Treatment point (acute lymphoblastic leukaemia)",
  allLineage: "B-cell or T-cell disease",
  allPhStatus: "Philadelphia chromosome status",
  allMrd: "Measurable residual disease",
  allAge: "Age group (acute lymphoblastic leukaemia)",
  accSetting: "Treatment point (adrenocortical carcinoma)",
  accResectionMargin: "Surgical margin",
  accKi67: "Ki-67 index (adrenocortical carcinoma)",
  accStage: "ENSAT stage",
  accPriorPlatinum: "Prior platinum chemotherapy",
  ksType: "Type of Kaposi sarcoma",
  ksStage: "Tumour stage (AIDS-related Kaposi sarcoma)",
  ksArt: "HIV treatment so far",
  ksExtent: "How widespread the sarcoma is",
  ksPriorSystemic: "Earlier systemic treatment for the sarcoma",
  ksGraft: "Transplanted organ",
};

/**
 * Situation values whose key does not read as words once its hyphens become spaces: a gene, an exon, an abbreviation.
 * Keyed by dimension, because one value can mean different things in two dimensions. Every other value is printed with
 * its hyphens as spaces (`not-pregnant` → "not pregnant").
 */
const DIMENSION_VALUE_NAME: Record<string, Record<string, string>> = {
  rccTCellInflamedGep: { low: "Lowest third", "non-low": "Upper two thirds" },
  driverAlteration: {
    "egfr-sensitizing": "EGFR exon 19 deletion or L858R",
    "alk-rearranged": "ALK rearrangement",
    "no-egfr-alk": "No driver found on testing",
    "ros1-rearranged": "ROS1 rearrangement",
    "ret-rearranged": "RET rearrangement",
    "met-exon14-skipping": "MET exon 14 skipping",
    "braf-v600e": "BRAF V600E",
    "kras-g12c": "KRAS G12C",
    "ntrk-fusion": "NTRK fusion",
    "her2-mutant": "HER2 (ERBB2) mutation",
    "egfr-exon20-insertion": "EGFR exon 20 insertion",
  },
  cnsMetastasisStatus: { leptomeningeal: "Leptomeningeal disease" },
  cyp2d6Comedication: {
    none: "None", "weak-inhibitor": "A weak CYP2D6 inhibitor", "moderate-inhibitor": "A moderate CYP2D6 inhibitor",
    "strong-inhibitor": "A strong CYP2D6 inhibitor",
  },
  pregnancyStatus: { "not-pregnant": "Not pregnant", pregnant: "Pregnant" },
  accResectionMargin: { r0: "R0 (complete)", r1: "R1", rx: "RX (unknown)" },
  accKi67: { "10-or-less": "10% or less", "over-10": "Over 10%" },
  accStage: { "i-ii": "Stage I or II", iii: "Stage III" },
  ksType: { "hiv-associated": "AIDS-related (HIV-associated)", "transplant-related": "After an organ transplant", "other-iatrogenic": "Caused by other immune-suppressing medicines" },
  ksStage: { t0: "T0 (limited)", t1: "T1 (advanced)" },
  ksArt: { starting: "Only now starting antiretroviral therapy", "persisting-or-progressing": "Persisting or growing despite antiretroviral therapy" },
};

/** A situation value as a reader reads it: `ros1-rearranged` → "ROS1 rearrangement", `not-pregnant` → "Not pregnant". */
export function dimensionValueLabel(d: string, v: string): string {
  const named = DIMENSION_VALUE_NAME[d]?.[v];
  if (named) return named;
  const words = v.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A situation dimension as a reader reads it: `clinicalStage` → "Clinical stage", `ctdna` → "ctDNA". */
export function dimensionLabel(d: string): string {
  const named = DIMENSION_NAME[d];
  if (named) return named;
  const words = d.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// ---------------------------------------------------------------------------------------------------------------------
// REGULATORY
// ---------------------------------------------------------------------------------------------------------------------

/** src/data/reasoning/regulatory.ts `REGULATORY_STATUSES`, as the schema documents each. */
export const REGULATORY_STATUS_LABEL: Record<string, string> = {
  recommended: "Recommended",
  optimized: "Recommended on stated terms only",
  "not-recommended": "Not recommended",
  terminated: "Appraisal terminated, no recommendation",
  withdrawn: "Withdrawn",
  superseded: "Replaced by a later version",
  "active-label": "Approval or label in force",
  guidance: "Guideline in force",
  "not-recorded": "No version we hold was in force yet",
};
export const regulatoryStatusLabel = (s: string): string => REGULATORY_STATUS_LABEL[s] ?? s;

/** statements.ts `RegulatoryTransition["kind"]`. */
export const REGULATORY_CHANGE_LABEL: Record<"published" | "supersession" | "terminated" | "withdrawn", string> = {
  published: "Took effect", supersession: "Replaced an earlier version", terminated: "Terminated", withdrawn: "Withdrawn",
};

/** How exact a partial date is: a year, a month or a day, as the source gave it. Nothing is rounded to a day. */
export function partialDateLabel(date: string): string {
  const [y, m, d] = date.split("-");
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  if (!m) return y;
  const month = MONTHS[Number(m) - 1] ?? m;
  return d ? `${Number(d)} ${month} ${y}` : `${month} ${y}`;
}

// ---------------------------------------------------------------------------------------------------------------------
// SMALL WORDS
// ---------------------------------------------------------------------------------------------------------------------

/** `plural(1, "option")` → "1 option"; `plural(3, "option")` → "3 options". */
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
