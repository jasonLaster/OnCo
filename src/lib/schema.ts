import { ANALYSIS_UNITS, ASSESSMENT_READERS, FollowUpSchema, PaperResultSchema, SPATIAL_COMPARTMENTS } from "./paper-result";
import { z } from "zod";
import { EVIDENCE_TIERS, KINDS, MACHINE_FAMILIES, PROTOCOL_ACTORS, PROTOCOL_DOMAINS, PROTOCOL_PLACES, STATUSES, TARGET_DISTRIBUTIONS, TARGET_ROLES, TARGET_SPECIFICITIES } from "./kinds";
import { DATE_PRECISIONS, YEAR_EVENT_GROUPS } from "./year-groups";
import { ChemicalPropertyObservationSchema, ConjugateCompositionSchema, MechanismEvidenceSchema, RegulatoryClaimSchema, TrialCohortObservationSchema, TrialFacilitySchema } from "./scoped-evidence";
import { RuleSchema } from "./reasoning/criterion";

export { KINDS, STATUSES, REL_FIELDS, KIND_META, PHASE_ORDER, routeFor, phaseLabel, normalisePhaseLabel, TARGET_ROLES, TARGET_ROLE_LABEL, EVIDENCE_TIERS, EVIDENCE_TIER_LABEL, TARGET_SPECIFICITIES, TARGET_SPECIFICITY_LABEL, TARGET_DISTRIBUTIONS, TARGET_DISTRIBUTION_LABEL, PROTOCOL_DOMAINS, PROTOCOL_DOMAIN_LABEL, PROTOCOL_ACTORS, PROTOCOL_ACTOR_LABEL, PROTOCOL_PLACES, PROTOCOL_PLACE_LABEL } from "./kinds";
export type { Kind, Status, RelField, TargetRole, EvidenceTier, TargetSpecificity, TargetDistribution, ProtocolDomain, ProtocolActor, ProtocolPlace } from "./kinds";

/**
 * OnCo data model.
 *
 * Every object in the hub is an Entity with a `kind`. All entities share the base
 * fields; each kind adds a few typed fields. Relationships are expressed as arrays
 * of entity ids. Backlinks are derived at build time (see graph.ts), so a link only
 * needs to be declared once, on whichever side is most natural.
 *
 * Content rules (mirrors the Open Medical Registry):
 *  - `tldr` is for a non-technical reader. One or two plain sentences, no jargon.
 *  - `summary` is for a clinician, scientist, or engineer.
 *  - `asOf` is the date the facts were last checked. Facts change; say when.
 *  - Do not invent numbers. Prefer a source link over a remembered figure.
 */

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "ids are kebab-case");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD");
/** A paper's data cutoff, to the day or, as many publications print it, to the month. */
const paperCutoff = z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, "YYYY-MM or YYYY-MM-DD");
const url = z.string().url();

export const ExternalLinkSchema = z.object({
  label: z.string().min(1),
  url,
});
export type ExternalLink = z.infer<typeof ExternalLinkSchema>;

export const TimelineEventSchema = z.object({
  year: z.union([z.number().int(), z.string()]),
  title: z.string().min(1),
  note: z.string().optional(),
  /** Entity ids this event is about. */
  refs: z.array(id).default([]),
});
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

/** An indexed article names this subject in its title or has it as a major MeSH topic. */
export const SubjectArticleSchema = z.object({
  title: z.string().min(1),
  pmid: z.string().regex(/^\d+$/).optional(),
  doi: z.string().optional(),
  pmcid: z.string().regex(/^PMC\d+$/).optional(),
  publicationTypes: z.array(z.string()),
  /** PubMed MeSH descriptors for organisms and research models, as indexed. */
  indexedStudyTerms: z.array(z.string()).optional(),
  basis: z.enum(["title", "major-mesh"]),
  term: z.string().min(1),
}).refine(article => article.pmid || article.doi, "An article requires a PMID or DOI");
export type SubjectArticle = z.infer<typeof SubjectArticleSchema>;

const Base = z.object({
  id,
  kind: z.enum(KINDS),
  name: z.string().min(1),
  aka: z.array(z.string()).default([]),
  /** Plain-language explanation for someone with no background. */
  tldr: z.string().min(1),
  /** Technical summary. Markdown-light: paragraphs separated by blank lines. */
  summary: z.string().min(1),
  status: z.enum(STATUSES).optional(),
  asOf: isoDate,
  wikipedia: url.optional(),
  links: z.array(ExternalLinkSchema).default([]),
  subjectArticles: z.array(SubjectArticleSchema).optional(),
  tags: z.array(z.string()).default([]),
  /** Free-form related entity ids (any kind). */
  related: z.array(id).default([]),
  /** Typed relationship arrays. Each holds ids of the named kind. */
  cancers: z.array(id).default([]),
  sections: z.array(id).default([]),
  technologies: z.array(id).default([]),
  targets: z.array(id).default([]),
  drugs: z.array(id).default([]),
  companies: z.array(id).default([]),
  institutions: z.array(id).default([]),
  pathways: z.array(id).default([]),
  terms: z.array(id).default([]),
  trials: z.array(id).default([]),
  people: z.array(id).default([]),
  /** Bottlenecks of the war on cancer this object bears on (ideas attack them; technologies, trials, collections relieve them). */
  bottlenecks: z.array(id).default([]),
  /** Key papers (kind "paper") this object rests on or is discussed in. */
  keyPapers: z.array(id).default([]),
  /** Journals (kind "journal") this object was published in or is tied to. */
  journals: z.array(id).default([]),
  /**
   * Upstream technologies this one cannot be delivered without (CAR-T needs apheresis, vector manufacturing,
   * cryopreservation). Meaningful on `technology` records; the dependency DAG at /dependencies/ is built from it.
   * Declared on the base so the relation arrays stay uniform (REL_FIELDS), and validated like every other id list.
   */
  dependsOn: z.array(id).default([]),
  /** Why this matters / what is hard about it. Optional editorial notes. */
  notes: z.array(z.string()).default([]),
  /** Even simpler explanation (about a 12-year-old reading age). Optional. */
  simple: z.string().optional(),
  /** Who last substantively edited this record (name or handle) and when. */
  provenance: z.object({ editedBy: z.string(), editedOn: isoDate, note: z.string().optional() }).optional(),
  /** Named probability estimate for speculative content. */
  confidence: z.object({ probability: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]), by: z.string(), on: isoDate, note: z.string().optional() }).optional(),
});

export const CancerSchema = Base.extend({
  kind: z.literal("cancer"),
  /** ICD-O / organ system grouping, e.g. "breast", "lung", "blood". */
  group: z.string(),
  /** Roughly how common, in words. */
  burden: z.string().optional(),
  subtypes: z.array(z.string()).default([]),
  /** Key biomarkers a clinician tests for. */
  biomarkers: z.array(z.string()).default([]),
  standardOfCare: z.array(z.object({
    setting: z.string(), approach: z.string(), refs: z.array(id).default([]),
    /** Guideline mapping: NCCN category (e.g. "1", "2A", "preferred"), ESMO-MCBS grade (e.g. "A", "4"), guideline version/URL. */
    guideline: z.object({ nccn: z.string().optional(), esmoMcbs: z.string().optional(), version: z.string().optional(), url: url.optional() }).optional(),
  })).default([]),
  /** What is state of the art today, in one paragraph per point. */
  stateOfArt: z.array(z.string()).default([]),
  history: z.array(TimelineEventSchema).default([]),
  /** Pipeline and open problems: ids of drugs/technologies/trials/ideas. */
  pipeline: z.array(id).default([]),
  openProblems: z.array(z.string()).default([]),
  /**
   * The basics a newcomer needs before the treatment sections make sense: how the cancer shows itself, how it is
   * confirmed, and how it is staged. Short bulleted lines (glossary terms in them get hover explanations), with the
   * sources they were read from. Shown on the overview before the standard of care.
   */
  basics: z.object({
    symptoms: z.array(z.string()).default([]),
    diagnosis: z.array(z.string()).default([]),
    staging: z.array(z.string()).default([]),
    sources: z.array(ExternalLinkSchema).default([]),
  }).optional(),
  /**
   * Outlook in plain English: what moves survival for this cancer (stage at diagnosis, subtype, treatment) and the
   * headline population figures, with the statistics pages they were read from. Rendered behind the same survival
   * disclosure as the other averaged figures, so nobody meets a number before the context that qualifies it.
   */
  prognosis: z.object({ text: z.string().min(1), sources: z.array(ExternalLinkSchema).default([]) }).optional(),
  /** The broader cancer this record is a subtype of (pleural mesothelioma -> mesothelioma); the parent page lists its subtypes at the top. */
  parent: id.optional(),
});

export const SectionSchema = Base.extend({
  kind: z.literal("section"),
  order: z.number().int(),
  icon: z.string().optional(),
});

export const TechnologySchema = Base.extend({
  kind: z.literal("technology"),
  /** How it works, for a technical reader. */
  principle: z.string(),
  /** Which generation of the idea this is, if the field talks in generations. */
  generation: z.string().optional(),
  strengths: z.array(z.string()).default([]),
  limitations: z.array(z.string()).default([]),
  /** Year first used in humans or first approved, if meaningful. */
  since: z.union([z.number().int(), z.string()]).optional(),
  /** Set on a machine or device a hospital buys and runs: the family it is listed under on /machines/ (src/lib/machines.ts). */
  machineFamily: z.enum(MACHINE_FAMILIES).optional(),
});

export const TargetSchema = Base.extend({
  kind: z.literal("target"),
  /** Gene symbol / protein name. */
  symbol: z.string().optional(),
  /** Roles in cancer as the public catalogues state them (drug target, oncogene driver, tumour suppressor, biomarker or prognostic gene, fusion partner, DNA repair, immune checkpoint, antigen); several allowed. */
  role: z.array(z.enum(TARGET_ROLES)).default([]),
  /** Strongest public evidence tying the gene to cancer: approved drug, clinical evidence, driver by cohort analysis, or association only. */
  evidenceTier: z.enum(EVIDENCE_TIERS).optional(),
  /** The public sources each fact on the record was read from, with the page consulted and what it contributed. */
  sources: z.array(ExternalLinkSchema.extend({ note: z.string().optional() })).default([]),
  /**
   * Is the target unique to cancer cells, more abundant on them than on normal tissue, shared with one normal lineage,
   * present nearly everywhere, an inherited variant, or on immune or stromal cells? Set with `distribution` by
   * scripts/fetch-target-specificity.ts (src/data/target-specificity.ts) for every target with an approved or
   * clinical-stage drug; `specificityNote` says which data decided it and `specificitySources` cite them.
   */
  specificity: z.enum(TARGET_SPECIFICITIES).optional(),
  /** One cancer type, a few, or many (tumour-agnostic evidence), counted over cancer families with a prevalence row, an approval or an Open Targets association. */
  distribution: z.enum(TARGET_DISTRIBUTIONS).optional(),
  /** True when a label approval or threshold for a drug aimed at the target is tissue-agnostic (NTRK fusions, MSI-H, BRAF V600E, RET fusions, HER2 IHC 3+). */
  tumourAgnostic: z.boolean().optional(),
  /** Why the specificity and distribution read as they do, naming the data (readouts, drug mechanisms, HPA rows, UniProt disease text). Required when `specificity` or `distribution` is set. */
  specificityNote: z.string().optional(),
  /** The pages the specificity and distribution were read from. */
  specificitySources: z.array(ExternalLinkSchema.extend({ note: z.string().optional() })).default([]),
  /**
   * External gene identifiers for single-gene targets, filled by scripts/enrich-target-ids.ts from the HGNC REST API
   * (UniProt REST as fallback). Composite targets (AKT1/2/3, BRCA1, BRCA2) carry none; their per-gene ids live in
   * src/data/target-xrefs.ts. Rendered by IdentifierRow and emitted as schema:sameAs.
   */
  hgnc: z.string().regex(/^HGNC:\d+$/).optional(),
  ensembl: z.string().regex(/^ENSG\d{11}$/).optional(),
  uniprot: z.string().regex(/^[OPQ][0-9][A-Z0-9]{3}[0-9]$|^[A-NR-Z][0-9]([A-Z][A-Z0-9]{2}[0-9]){1,2}$/).optional(),
  entrez: z.string().regex(/^\d+$/).optional(),
  /**
   * The year the target itself was first described in the literature, which is not the year of the earliest paper
   * OnCo happens to hold about it: our papers for a target are its clinical literature, so on many targets the first
   * drug precedes them. Filled by scripts/fetch-first-described.ts from UniProt's own reference list
   * (src/data/target-first-described.ts) and merged here by src/data/index.ts; left empty where no source states it,
   * because a guessed year would be computed with. `firstDescribedBasis` says what kind of description was dated and
   * `firstDescribedNote` names the paper, so the figure can be checked rather than believed.
   */
  firstDescribed: z.number().int().min(1800).max(2100).optional(),
  /** What was dated: "sequence" is the earliest paper UniProt cites for the protein or its gene sequence, the usual case; "literature" is a hand-sourced first description of the protein itself. */
  firstDescribedBasis: z.enum(["sequence", "literature"]).optional(),
  /** The paper the year comes from, named: authors, journal and year. Required when `firstDescribed` is set. */
  firstDescribedNote: z.string().optional(),
  /** Where the year was read: the UniProt entry, or the paper itself. Required when `firstDescribed` is set. */
  firstDescribedSource: url.optional(),
  biology: z.string(),
  /** Expression or alteration by cancer, free text. */
  whereFound: z.array(z.string()).default([]),
  targetClass: z.enum(["surface-antigen", "kinase", "checkpoint", "nuclear-receptor", "enzyme", "transcription", "oncogene", "tumor-suppressor", "stroma", "other"]).default("other"),
  /** Fraction of each cancer that expresses or carries the alteration, sourced. `pct` is 0-100 or a range string like "15-20". */
  prevalence: z.array(z.object({ cancerId: id, pct: z.union([z.number(), z.string()]), measure: z.string().optional(), source: url.optional(), note: z.string().optional() })).default([]),
});

export const ApprovalSchema = z.object({
  region: z.string(),
  year: z.number().int(),
  indication: z.string(),
  note: z.string().optional(),
});

export const DrugSchema = Base.extend({
  kind: z.literal("drug"),
  brand: z.string().optional(),
  code: z.string().optional(),
  /** Modality, e.g. "ADC", "small molecule", "mAb", "radioligand", "cell therapy", "vaccine", "device". */
  modality: z.string(),
  /**
   * True for a supportive care medicine: its approved indications are symptom control, toxicity rescue or prophylaxis,
   * or infection prophylaxis (antiemetics, growth factors, epoetins, bone-modifying agents, antidotes, opioids for cancer
   * pain, immunoglobulin). Set from src/data/supportive-drugs.ts; the rule the fetchers apply to indication text is
   * isSupportiveIndication in src/lib/supportive-care.ts. Supportive medicines stay in the corpus but are excluded from
   * treatment counts and rankings and carry a "Supportive care" pill so they never read as cancer treatments.
   */
  supportive: z.boolean().optional(),
  payload: z.string().optional(),
  linker: z.string().optional(),
  /** Optional sourced decomposition; the legacy payload/linker strings remain valid. */
  conjugateComposition: ConjugateCompositionSchema.optional(),
  /** Scoped product/laboratory claims also apply to test products represented as drug records. */
  regulatoryClaims: z.array(RegulatoryClaimSchema).min(1).optional(),
  mechanism: z.string(),
  approvals: z.array(ApprovalSchema).default([]),
  /** Step-by-step mechanism for the animated mechanism card. */
  mechanismSteps: z.array(z.string()).default([]),
  dosing: z.object({ route: z.string(), schedule: z.string(), modifications: z.string().optional(), monitoring: z.string().optional(), source: url.optional() }).optional(),
  /** Adverse events with rates in percent, from the label or pivotal trial. */
  toxicity: z.array(z.object({ event: z.string(), anyGradePct: z.number().optional(), grade3PlusPct: z.number().optional(), source: url.optional(), note: z.string().optional() })).default([]),
  /** Cost and access by country. */
  access: z.array(z.object({ country: z.string(), listPrice: z.string().optional(), reimbursement: z.string().optional(), assistance: z.string().optional(), generic: z.boolean().optional(), source: url.optional(), asOf: isoDate.optional() })).default([]),
  /**
   * Dated regulatory events. Three of the types are the accelerated-approval pathway read one indication at a time:
   * "accelerated-approval" is the grant, "conversion" the confirmatory conversion to traditional approval, and
   * "withdrawal" the indication coming off the label. A grant and the event that closed it carry the same
   * `indication` text, which is what pairs them; a grant with neither is still open. The American rows are generated
   * from the FDA's own four accelerated-approval tables by scripts/fetch-accelerated.ts
   * (src/data/accelerated-approvals.ts) and merged onto the product here by src/data/index.ts, so they refresh with
   * the tables rather than rot in prose.
   */
  regulatoryEvents: z.array(z.object({
    date: z.string(),
    type: z.enum(["designation", "filing", "pdufa", "approval", "accelerated-approval", "conversion", "crl", "withdrawal", "label-change", "advisory-committee"]),
    region: z.string(),
    note: z.string(),
    source: url.optional(),
    /** The indication the event is about, in the source's own words. On the accelerated-approval pathway it keys a grant to the conversion or withdrawal that closed it. */
    indication: z.string().optional(),
  })).default([]),
});

/**
 * Broad company type. `investor` is a venture fund, corporate venture arm or disease foundation that finances the others; its
 * portfolio is derived from the `investors` field on the companies it backs. `cooperative-group` is an academic trials group or
 * public trial sponsor (SWOG, GORTEC, the German CLL Study Group, MRC CTU) that runs trials of other makers' products; it has no
 * products of its own, so it is not a developer type, and its trials are the `trials` field plus trial records naming it.
 */
export const COMPANY_TYPES = ["pharma", "biotech", "diagnostics", "imaging", "devices", "ai-software", "radiopharma", "cell-therapy", "cro-services", "nonprofit", "investor", "cooperative-group", "media"] as const;
export type CompanyType = (typeof COMPANY_TYPES)[number];

/** Where a company is in its life: a venture-backed startup, a later-stage private company, listed, a large private group, acquired, or wound down. */
export const STAGES = ["startup", "growth", "public", "private-large", "acquired", "defunct"] as const;
export type Stage = (typeof STAGES)[number];

/** One financing round. `amountUsd` only when the cited source states the figure; `source` is the press release, SEC filing or trade report. */
export const FundingRoundSchema = z.object({
  /** "Seed", "Series A", "Series B", "IPO", "Grant", "Crossover", ... */
  round: z.string().min(1),
  year: z.number().int().min(1990).max(2100),
  amountUsd: z.number().positive().optional(),
  source: url,
  note: z.string().optional(),
});
export type FundingRound = z.infer<typeof FundingRoundSchema>;

export const CompanySchema = Base.extend({
  kind: z.literal("company"),
  hq: z.string(),
  country: z.string().length(2),
  companyType: z.enum(COMPANY_TYPES),
  website: url.optional(),
  ticker: z.string().optional(),
  founded: z.number().int().optional(),
  stage: z.enum(STAGES).optional(),
  /** Y Combinator batch, e.g. "W21", "S24", "X26" (Spring), "F25" (Fall). */
  ycBatch: z.string().regex(/^[WSXF]\d{2}$/, "YC batch like W21, S24, X26 or F25").optional(),
  /** Ids of investor records (companies with `companyType: "investor"`) that have backed this company. Backlinks give each investor its portfolio. */
  investors: z.array(id).default([]),
  /** Sourced financing rounds; omit rather than guess. */
  funding: z.array(FundingRoundSchema).default([]),
  /** Company id of the acquirer, when `stage` is "acquired" and the acquirer is in OnCo. */
  acquiredBy: id.optional(),
});

export const InstitutionSchema = Base.extend({
  kind: z.literal("institution"),
  city: z.string(),
  country: z.string().length(2),
  lat: z.number(),
  lng: z.number(),
  institutionType: z.enum(["cancer-center", "university", "hospital", "research-institute", "government", "consortium"]),
  website: url.optional(),
  /** NCI designation, US only. */
  nci: z.enum(["comprehensive", "clinical", "basic"]).optional(),
  /** Newsweek / Statista World's Best Specialized Hospitals 2026, Oncology rank. */
  newsweekOncology2026: z.number().int().optional(),
  /** Parent university, when the institution is a cancer centre inside one. */
  university: z.string().optional(),
  programs: z.array(z.string()).default([]),
});

export const PathwayNodeSchema = z.object({ id: z.string(), label: z.string(), x: z.number(), y: z.number(), targetId: id.optional() });
export const PathwayEdgeSchema = z.object({
  from: z.string(), to: z.string(), type: z.enum(["activates", "inhibits"]).default("activates"),
  evidence: z.array(MechanismEvidenceSchema).min(1).optional(),
});

export const PathwaySchema = Base.extend({
  kind: z.literal("pathway"),
  /** Layman explanation using an analogy. */
  analogy: z.string(),
  nodes: z.array(PathwayNodeSchema),
  edges: z.array(PathwayEdgeSchema),
  /** How drugs attack it. */
  interventions: z.array(z.string()).default([]),
});

export const TermSchema = Base.extend({
  kind: z.literal("term"),
  category: z.string(),
  chemicalObservations: z.array(ChemicalPropertyObservationSchema).optional(),
  /**
   * Date English Wikipedia was last searched for this term and found to have no article about it (title or redirect
   * matching the name or an alias, medical sense). Set by scripts/fetch-term-wikipedia.ts for its SKIP list; the
   * term-wikipedia gauge counts a term with this date as explained, and the term page says "No Wikipedia article".
   * Meaningless alongside `wikipedia`.
   */
  wikipediaChecked: isoDate.optional(),
});

/**
 * What ClinicalTrials.gov says about joining a trial, as read on a date and hashed.
 *
 * The complete registry capture is not in the repository. It is 390 MB across 25,407 studies, three quarters of
 * them for registry ids that are mentioned on a product page and have no trial record here, and the eligibility
 * text and site lists are a quarter of it each. The fetcher keeps the whole capture in .cache/trial-participation
 * and writes these fields out: everything a page can state about who a trial is open to and where it runs,
 * without fetching anything, plus the SHA-256 of the study as retrieved so the claim can be checked against the
 * registry. `hasEligibility` records that the criteria text exists; the text itself is read from the registry.
 */
export const TrialParticipationSchema = z.object({
  nct: z.string().regex(/^NCT\d{8}$/),
  source: url,
  fetchedAt: z.iso.datetime(),
  /** SHA-256 of the retained structured study, including any documented facility-contact redaction. */
  studySha256: z.string().regex(/^[0-9a-f]{64}$/),
  /** Hash before redaction, when retained by a newer capture; not invented for old snapshots. */
  responseStudySha256: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  overallStatus: z.string().optional(),
  lastUpdatePosted: z.string().optional(),
  whyStopped: z.string().optional(),
  leadSponsor: z.string().optional(),
  collaboratorCount: z.number().int().nonnegative(),
  minimumAge: z.string().optional(),
  maximumAge: z.string().optional(),
  sex: z.string().optional(),
  healthyVolunteers: z.boolean().optional(),
  hasEligibility: z.boolean(),
  enrolment: z.number().int().nonnegative().optional(),
  enrolmentType: z.string().optional(),
  siteCount: z.number().int().nonnegative(),
  recruitingSiteCount: z.number().int().nonnegative(),
  countries: z.array(z.string()).optional(),
  /** Optional named locations from this exact capture; missing status stays missing. */
  facilities: z.array(TrialFacilitySchema).optional(),
  /** Separately sourced information; never inferred from overall/site recruitment. */
  cohortObservations: z.array(TrialCohortObservationSchema).optional(),
  /** A retained old reading must not be presented as a successful new registry capture. */
  noLongerReturnedAt: z.iso.datetime().optional(),
});
export type TrialParticipation = z.infer<typeof TrialParticipationSchema>;

/** ISRCTN entries for the trials ClinicalTrials.gov does not carry. There are 53, so the snapshots are small enough to keep. */
export const TrialAlternateParticipationSchema = z.object({
  registry: z.literal("ISRCTN"),
  registryId: z.string().regex(/^ISRCTN\d+$/),
  snapshot: z.string().regex(/^\/trial-participation\/other\/ISRCTN\d+\.json$/),
  source: url, fetchedAt: z.iso.datetime(), lastUpdated: z.string().optional(),
  hasEligibility: z.boolean(), siteCount: z.number().int().nonnegative(), sponsors: z.array(z.string()),
});
export type TrialAlternateParticipation = z.infer<typeof TrialAlternateParticipationSchema>;

/** Primary or non-ClinicalTrials.gov registry identifier (ISRCTN, EudraCT, ChiCTR, national registry or linked NCT). */
const StudyRegistrationSchema = z.strictObject({
  registry: z.string().min(1),
  id: z.string().min(1),
  url: url.optional(),
  relation: z.enum(["primary-study", "parent-trial", "preclinical-basis", "sister-trial"]).optional(),
});

/** How patients or samples were allocated, as the publication or registry states it. */
const StudyAllocationSchema = z.strictObject({
  /** "partly-randomized" when patients were randomized only while more than one cohort was open, as in KEYNOTE-173. */
  method: z.enum(["randomized", "non-randomized", "partly-randomized"]),
  /** "1:1", "2:1", "1:1:1". */
  ratio: z.string().regex(/^\d+(:\d+)+$/).optional(),
  masking: z.enum(["open-label", "single-blind", "double-blind", "triple-blind"]).optional(),
  stratifiedBy: z.array(z.string().min(1)).min(1).optional(),
  designType: z.enum(["parallel", "factorial", "crossover", "single-arm", "window-of-opportunity", "dose-escalation", "adaptive-platform", "cohort", "case-control", "case-report"]).optional(),
  /** Factorial design axes, e.g. needle gauge by coaxial guidance. */
  factors: z.array(z.strictObject({ name: z.string().min(1), levels: z.array(z.string().min(1)).min(2) })).min(1).optional(),
  /** Unit of randomization or assignment when not individual patients (e.g. "biopsies", "lesions"). */
  unitRandomized: z.string().min(1).optional(),
  sites: z.number().int().positive().optional(),
  country: z.string().min(1).optional(),
  sampling: z.enum(["consecutive", "extreme-outcome", "convenience", "registry", "population-based"]).optional(),
  retrospective: z.boolean().optional(),
  biomarkerBlinded: z.boolean().optional(),
  /** Enrolment calendar window as printed, e.g. "2013 to 2023". */
  period: z.string().min(1).optional(),
  /** Window-of-opportunity exposure duration and planned subsequent definitive therapy. */
  window: z.strictObject({ duration: z.string().min(1), priorTo: z.string().min(1) }).optional(),
  /** Non-standard allocation or entry-path note, as printed. */
  assignmentNote: z.string().min(1).optional(),
});

/** The arms or treatment groups as designed, each with its role, size and regimen. */
const StudyArmsSchema = z.array(z.strictObject({
  name: z.string().min(1),
  role: z.enum(["experimental", "active-comparator", "placebo-comparator", "no-intervention", "single-arm"]),
  kind: z.enum(["regimen", "strategy", "procedure", "observation"]).optional(),
  description: z.string().min(1).optional(),
  n: z.number().int().positive().optional(),
  /** Calendar period for this group when comparator and intervention arms come from different eras. */
  period: z.string().min(1).optional(),
  regimen: z.array(z.strictObject({
    agent: z.string().min(1),
    drugId: id.optional(),
    dose: z.string().min(1).optional(),
    route: z.string().min(1).optional(),
    schedule: z.string().min(1).optional(),
    duration: z.string().min(1).optional(),
    timing: z.string().min(1).optional(),
  })).min(1).optional(),
  crossover: z.strictObject({ allowed: z.boolean(), trigger: z.string().min(1).optional() }).optional(),
})).min(1);

/** The planned sample size, power and design assumptions behind a trial or analysis. */
const StudySampleSizeSchema = z.strictObject({
  target: z.number().int().positive().optional(),
  powerPercent: z.number().positive().max(100).optional(),
  alpha: z.number().positive().max(1).optional(),
  sidedness: z.enum(["one-sided", "two-sided"]).optional(),
  /** The effect the trial was sized to detect, as printed: "pCR from 40% to 55%", "HR 0.70". */
  assumption: z.string().min(1).optional(),
  /** Simon two-stage, 3+3 dose escalation, Bayesian adaptive randomisation. */
  design: z.string().min(1).optional(),
  prespecified: z.boolean().optional(),
  powered: z.boolean().optional(),
  multiplicityControl: z.string().min(1).optional(),
  nullRatePercent: z.number().min(0).max(100).optional(),
  alternativeRatePercent: z.number().min(0).max(100).optional(),
  /** Stage sizes and minimum responder thresholds for two-stage single-arm designs (e.g. Simon two-stage). */
  stages: z.array(z.strictObject({ n: z.number().int().positive(), minResponders: z.number().int().nonnegative().optional() })).min(1).optional(),
  /** Prespecified non-inferiority or equivalence margin used to size the study. */
  margin: z.number().optional(),
  marginScale: z.enum(["percentage-points", "hazard-ratio", "odds-ratio", "risk-difference", "ratio", "difference"]).optional(),
});

/** Structured eligibility, disease definition and population scope, as stated in the publication or protocol. */
const StudyEligibilitySchema = z.strictObject({
  scope: z.enum(["single-tumor-type", "multiple-tumor-types", "tumor-agnostic"]).optional(),
  diseaseDefinition: z.string().min(1).optional(),
  ageRange: z.strictObject({ min: z.number().nonnegative().optional(), max: z.number().positive().optional() }).optional(),
  stage: z.string().min(1).optional(),
  performanceStatus: z.string().min(1).optional(),
  inclusion: z.array(z.string().min(1)).min(1).optional(),
  exclusion: z.array(z.string().min(1)).min(1).optional(),
  /** Exposure rules for a named treatment, including any response, line or timing condition on the rule. */
  priorTreatmentCriteria: z.array(z.strictObject({
    treatment: z.string().min(1),
    requirement: z.enum(["required", "excluded"]),
    qualification: z.string().min(1).optional(),
  })).min(1).optional(),
  selectionRisks: z.array(z.string().min(1)).min(1).optional(),
  relevantSubgroupReported: z.boolean().optional(),
  cancerMix: z.array(z.strictObject({ cancer: z.string().min(1), cancerId: id.optional(), n: z.number().int().positive() })).min(1).optional(),
});

const FollowUpSpreadSchema = z.strictObject({
  type: z.enum(["iqr", "range", "confidence-interval"]),
  lower: z.number().nonnegative(),
  upper: z.number().nonnegative(),
}).refine(s => s.lower <= s.upper, "Reversed follow-up spread");
const FollowUpMethodSchema = z.enum(["reverse-kaplan-meier", "survivors-only", "all-patients", "not-stated"]);

export const TrialSchema = Base.extend({
  kind: z.literal("trial"),
  nct: z.string().optional(),
  phase: z.enum(["1", "1/2", "2", "2/3", "3", "4", "observational", "platform", "not-applicable"]),
  /**
   * What the trial set out to show, when that is not simply "better". A de-escalation or non-inferiority trial
   * succeeds by showing that less treatment is not worse, so its hazard ratio sits at or above 1 and the record
   * still reads `positive`. Without this the two are indistinguishable from a record that contradicts itself:
   * NSABP B-32 is `positive` with a hazard ratio of 1.20 because omitting axillary clearance cost nothing, and
   * its text never uses the word "de-escalation", so no amount of reading the prose could tell.
   */
  design: z.enum(["superiority", "non-inferiority", "de-escalation", "equivalence"]).optional(),
  setting: z.string(),
  sponsor: z.string().optional(),
  /** What the registry says about joining: status, sponsor, who it is open to, how many sites and where. */
  participation: z.array(TrialParticipationSchema).optional(),
  alternateParticipation: z.array(TrialAlternateParticipationSchema).optional(),
  /** Headline result in one or two sentences, with numbers only if sourced. */
  result: z.string().optional(),
  /**
   * The date the study started, as the registry states it: "YYYY", "YYYY-MM" or "YYYY-MM-DD". Filled from the
   * ClinicalTrials.gov `startDateStruct` by scripts/fetch-trial-starts.ts (src/data/trial-start-dates.ts) and merged
   * here by src/data/index.ts; a hand-written date on the record wins. With `yearReported` it is the only way the
   * corpus can say how long a trial took, so it is never inferred from anything else.
   */
  started: z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, "date like 2019, 2019-04 or 2019-04-15").optional(),
  /** Whether the registry marks the start date as the real one (ACTUAL) or a plan (ESTIMATED). */
  startedType: z.enum(["actual", "estimated"]).optional(),
  yearReported: z.number().int().optional(),
  enrolled: z.number().int().optional(),
  /**
   * What `enrolled` counts. "registry" (the default) means the ClinicalTrials.gov figure, so a gap against the
   * registry is a contradiction for scripts/roadmap-watch.ts to flag. The other values mean the figure is taken from
   * the primary paper and counts that population (patients randomised, analysed, treated, or registered on the
   * study), so a gap against the registry is expected and is reported as explained. Say why in `enrolledNote`.
   */
  enrolledBasis: z.enum(["registry", "randomised", "analysed", "treated", "registered"]).default("registry"),
  /** One sentence giving the registry figure and why it differs from `enrolled`; required when `enrolledBasis` is not "registry" (src/lib/corpus-rules.test.ts). */
  enrolledNote: z.string().optional(),
  /** Structured outcomes; values in the arm's unit (months, percent). Enables pictograms and comparisons. */
  outcomes: z.array(z.object({
    endpoint: z.string(),
    /** Data cutoff and median observation time for the analysis reporting this outcome. */
    dataCutoff: z.iso.date().optional(),
    medianFollowUpMonths: z.number().nonnegative().optional(),
    primary: z.boolean().optional(),
    unit: z.string().optional(),
    /** Size of this specific analysis population, with its source on the outcome. Not overall trial enrolment. */
    analysis: z.object({ n: z.number().int().positive(), label: z.string().min(1) }).optional(),
    arms: z.array(z.object({ name: z.string(), n: z.number().int().optional(), value: z.number().optional(), note: z.string().optional() })).min(1),
    hr: z.number().optional(),
    ci: z.tuple([z.number(), z.number()]).optional(),
    p: z.string().optional(),
    source: url.optional(),
  })).default([]),
  /** Has an independent trial or real-world study confirmed the effect? */
  replication: z.string().optional(),
  /** How patients were allocated, as the primary publication or registry states it. */
  allocation: StudyAllocationSchema.optional(),
  /** The arms as designed, each with what it gave. Doses, routes and schedules are kept as printed; `drugId` links the agent when the corpus holds it. */
  arms: StudyArmsSchema.optional(),
  /** The planned sample size and the assumptions behind it. */
  sampleSize: StudySampleSizeSchema.optional(),
  /** Non-NCT or secondary registry identifiers (EudraCT, ISRCTN, ChiCTR, national registries). */
  registrations: z.array(StudyRegistrationSchema).min(1).optional(),
  /** Structured eligibility criteria and population scope, as stated in the publication or protocol. */
  eligibility: StudyEligibilitySchema.optional(),
  /** Checked trial entry rules (`RuleSchema`) for advisory Q2 trial caveats. */
  entryRules: z.array(RuleSchema).optional(),
});

export const PairingSchema = Base.extend({
  kind: z.literal("pairing"),
  a: id,
  b: id,
  /** Why the pair works better than either alone. */
  rationale: z.string(),
  evidence: z.string(),
  pairingType: z.enum(["combination", "sequence", "diagnostic-therapeutic", "platform", "caution"]),
});

export const RoadmapStepSchema = z.object({
  era: z.string(),
  title: z.string(),
  description: z.string(),
  refs: z.array(id).default([]),
  status: z.enum(["historic", "current", "emerging", "speculative"]),
});

/** A dated thing to watch for on a roadmap: a readout, a decision, a completion date. `expected` is quoted from the source (a registry completion date, a meeting date), never inferred. */
export const RoadmapWatchSchema = z.object({
  item: z.string().min(1),
  expected: z.string().optional(),
  source: url.optional(),
  refs: z.array(id).default([]),
});
export type RoadmapWatch = z.infer<typeof RoadmapWatchSchema>;

export const RoadmapSchema = Base.extend({
  kind: z.literal("roadmap"),
  steps: z.array(RoadmapStepSchema).min(2),
  /** What to watch next, with expected dates where a source states them. Rendered under the steps and checked against the registries by scripts/roadmap-watch.ts. */
  watch: z.array(RoadmapWatchSchema).default([]),
});

export const IdeaSchema = Base.extend({
  kind: z.literal("idea"),
  hypothesis: z.string(),
  rationale: z.string(),
  /** What experiment or trial would confirm or kill it. */
  test: z.string(),
  maturity: z.enum(["speculative", "preclinical-evidence", "early-clinical", "being-tested-at-scale"]),
  /** Who would have to act: research, clinic, industry, regulator, payer, policy, patients, data, philanthropy. */
  actor: z.enum(["research", "clinic", "industry", "regulator", "payer", "policy", "patients", "data", "philanthropy", "engineering"]).optional(),
  /** Rough cost to try: small (<$1M), medium ($1-50M), large (>$50M). */
  cost: z.enum(["small", "medium", "large"]).optional(),
  /** Time to first evidence of impact in years. */
  horizonYears: z.number().int().min(0).max(30).optional(),
});

/** Other reported follow-up estimates for the same analysis, such as a minimum or a median among survivors. */
const additionalPaperFollowUp = z.array(FollowUpSchema.extend({
  population: z.string().min(1),
  source: z.strictObject({ location: z.string().min(1), text: z.string().min(1).max(700) }),
})).min(1).optional();

/** A key paper: a landmark publication explained. One page each: what it found, what it means, and what to be careful about. */
export const PaperSchema = Base.extend({
  kind: z.literal("paper"),
  journal: z.string(),
  year: z.number().int(),
  doi: z.string().optional(),
  pmid: z.string().optional(),
  /** "Surname A, Surname B, et al." */
  authors: z.string(),
  /** Timing of the analysis described in this publication. */
  analysisTiming: z.union([
    z.object({
      dataCutoff: paperCutoff.optional(),
      medianFollowUpMonths: z.number().nonnegative(),
      spread: FollowUpSpreadSchema.optional(),
      method: FollowUpMethodSchema.optional(),
      population: z.string().min(1).optional(),
      additionalFollowUp: additionalPaperFollowUp,
    }),
    z.object({
      dataCutoff: paperCutoff.optional(),
      method: FollowUpMethodSchema.optional(),
      population: z.string().min(1).optional(),
      additionalFollowUp: additionalPaperFollowUp,
      arms: z.array(z.object({
        name: z.string(),
        medianFollowUpMonths: z.number().nonnegative(),
        spread: FollowUpSpreadSchema.optional(),
        method: FollowUpMethodSchema.optional(),
      })).min(2),
    }),
    /** A cutoff stated without a median follow-up. Last, and strict, so the arms variant is tried first. */
    z.strictObject({ dataCutoff: paperCutoff, additionalFollowUp: additionalPaperFollowUp }),
    /** Follow-up printed only in weeks or years with no cutoff. Months are never converted from it. */
    z.strictObject({ additionalFollowUp: additionalPaperFollowUp.unwrap() }),
  ]).optional(),
  /**
   * Which text the findings and results were read from, when that is known. A preprint or an accepted manuscript can
   * differ from the published article that the DOI and PubMed id name, so the version read is stated, not assumed.
   */
  reading: z.strictObject({
    version: z.enum(["published", "accepted-manuscript", "preprint"]),
    /** Where the text was read: "PubMed Central", "bioRxiv", the publisher's site. */
    source: z.string().min(1),
    pmcid: z.string().regex(/^PMC\d+$/).optional(),
    url: url.optional(),
    /** When the text was read, or last checked against the quotes taken from it. */
    accessed: isoDate,
    note: z.string().min(1).optional(),
  }).optional(),
  /** Controlled publication types and registry accessions indexed by PubMed for this article. */
  pubmedIndex: z.object({
    pmid: z.string().regex(/^\d+$/),
    doi: z.string().optional(),
    publicationTypes: z.array(z.string()),
    registrations: z.array(z.string().regex(/^NCT\d{8}$/)),
    pmcid: z.string().regex(/^PMC\d+$/).optional(),
  }).optional(),
  /** "computational" is analysis of existing public data with no new samples: a signature built on TCGA and METABRIC. */
  paperType: z.enum(["rct", "nonrandomized-trial", "meta-analysis", "observational", "real-world", "basic", "translational", "computational", "review", "guideline", "methods", "case-report"]),
  /**
   * What this publication is relative to the study it reports. A biomarker substudy of a randomized trial inherits the
   * randomization only for the arms; its marker groups were measured, not assigned. The study itself is in `trials`.
   */
  studyRole: z.enum(["primary-report", "updated-analysis", "secondary-analysis", "biomarker-substudy", "pooled-analysis"]).optional(),
  reportedResults: z.array(PaperResultSchema).optional(),
  /** Who was screened, enrolled, analysed and left out, in order, as the publication counts them. */
  sampleFlow: z.array(z.strictObject({
    stage: z.string().min(1),
    n: z.number().int().nonnegative(),
    unit: z.enum(ANALYSIS_UNITS).optional(),
    excluded: z.array(z.strictObject({ reason: z.string().min(1), n: z.number().int().positive().optional() })).min(1).optional(),
  })).min(1).optional(),
  /** Cohorts and dataset breakdowns in this publication, with sizes and case mix when stated. */
  cohorts: z.array(z.strictObject({
    name: z.string().min(1),
    role: z.enum(["discovery", "training", "validation", "external-validation", "comparison", "study-cohort", "reanalysis"]),
    /** The trial, registry or public dataset the cohort comes from. */
    from: z.string().min(1).optional(),
    /** Public repository accession when stated, such as "GSE169246" or "EGAS00001005173". */
    accession: z.string().min(1).optional(),
    /** Repository hosting the cohort, such as "GEO", "TCGA", "EGA" or "UCSC Xena". */
    repository: z.string().min(1).optional(),
    /** Cohort population, regimen or purpose of the reanalysis, as stated. */
    description: z.string().min(1).optional(),
    n: z.number().int().positive().optional(),
    unit: z.enum(ANALYSIS_UNITS).optional(),
    /** Treatment setting or endpoint context when it differs across cohorts, such as "adjuvant" or "neoadjuvant". */
    setting: z.string().min(1).optional(),
    dataType: z.string().min(1).optional(),
    period: z.string().min(1).optional(),
    composition: z.string().min(1).optional(),
    regimen: z.string().min(1).optional(),
    subgroups: z.array(z.strictObject({ label: z.string().min(1), n: z.number().int().nonnegative() })).min(1).optional(),
  }).refine(c => c.n !== undefined || c.role === "external-validation" || c.role === "reanalysis", "A study cohort needs its size"))
    .min(1).refine(cs => cs.length >= 2 || ["reanalysis", "study-cohort"].includes(cs[0]?.role), "List the separate study cohorts").optional(),
  /** Disease or subtype shares of a pooled study population when results combine more than one group. */
  populationComposition: z.array(z.strictObject({
    label: z.string().min(1),
    n: z.number().int().positive(),
    percent: z.number().min(0).max(100).optional(),
    cancerId: id.optional(),
  })).min(2).optional(),
  /**
   * The biomarkers the results group patients by, as this publication measured them. The same name can mean different
   * tests: PD-L1 by 22C3 combined positive score is not PD-L1 by SP142 on immune cells, and a cutoff chosen on the
   * cohort it is then tested in will look better than it is.
   */
  biomarkerDefinitions: z.array(z.strictObject({
    name: z.string().min(1),
    /** Assay, platform, antibody clone or vendor test, as printed: "PD-L1 IHC 22C3 pharmDx", "Myriad myChoice HRD". */
    method: z.string().min(1),
    /** Corpus `biomarker` record id when the readout matches one (for example `ki-67-index`, `pd-l1-cps`, `hrd-positive`). */
    biomarkerId: id.optional(),
    /** Corpus `technology` record id for the assay platform when one exists (for example `histopathology-ihc`, `imaging-mass-cytometry`). */
    technologyId: id.optional(),
    /** Number of genes, antibodies or targets in the assay panel, when stated. */
    panelSize: z.number().int().positive().optional(),
    specimen: z.string().min(1).optional(),
    timepoint: z.string().min(1).optional(),
    /** Cohort or model this definition applies to, when a marker is measured two ways or with different cutoffs across cohorts. */
    cohort: z.string().min(1).optional(),
    /** Whether the assay was read centrally, locally or by automated analysis. */
    reader: z.enum(ASSESSMENT_READERS).optional(),
    /** Spatial tissue compartments measured separately by this assay, when applicable. */
    compartments: z.array(z.enum(SPATIAL_COMPARTMENTS)).min(1).optional(),
    /** Tissue sampling format and any stated scope or representation limitation (such as TMA core selection or unmeasured cell types). */
    sampling: z.string().min(1).optional(),
    /** The positivity rule as printed: "CPS of 10 or more", "HRD score of 42 or more, or a BRCA1/2 mutation". */
    positivity: z.string().min(1).optional(),
    /** established: a published or regulatory cutoff; prespecified: fixed in this study's plan; data-derived: chosen from this cohort's results; cohort-percentile: a median, tertile or quartile of this cohort; qualitative: visual, gating or semiquantitative level without a numeric cutoff; not-stated: cutoff used without stating how it was chosen. */
    cutoffBasis: z.enum(["established", "prespecified", "data-derived", "cohort-percentile", "qualitative", "not-stated"]).optional(),
  })).min(1).optional(),
  /** Laboratory models, for preclinical work: what was grown or implanted, and in what. */
  experimentalModels: z.array(z.strictObject({
    system: z.enum(["cell-line", "cell-line-xenograft", "patient-derived-xenograft", "syngeneic", "genetically-engineered", "organoid", "ex-vivo-patient-cells"]),
    name: z.string().min(1),
    host: z.string().min(1).optional(),
  })).min(1).optional(),
  /** Engineered therapeutic products evaluated in the paper: CAR cells, ADCs, antibodies or vaccines, as built. */
  productSpecifications: z.array(z.strictObject({
    name: z.string().min(1),
    modality: z.enum(["car-t", "car-nk", "tcr-t", "adc", "antibody", "bispecific", "vaccine", "other"]),
    /** Target antigen(s) or epitope(s), as printed. */
    targets: z.array(z.string().min(1)).min(1),
    /** Binder or antigen-recognition element: scFv clone and species, antibody, ligand or peptide epitopes. */
    binder: z.string().min(1).optional(),
    /** Intracellular or structural domains: costimulatory, signaling, hinge or logic gate. */
    domains: z.array(z.string().min(1)).min(1).optional(),
    /** Delivery vector or conjugation chemistry: lentivirus, retrovirus, mRNA electroporation or linker chemistry. */
    vectorOrConjugation: z.string().min(1).optional(),
    /** Cell source, subset or formulation: autologous 1:1 CD8:CD4, healthy donor PBMCs, cord blood NK or CD4+ only. */
    cellSource: z.string().min(1).optional(),
    /** Cytotoxic or immune payloads with drug-antibody ratio or linker, for ADCs and conjugates. */
    payloads: z.array(z.strictObject({
      drug: z.string().min(1),
      linker: z.string().min(1).optional(),
      drugAntibodyRatio: z.string().min(1).optional(),
    })).min(1).optional(),
    /** Safety switches, transduction markers, armoring genes, gene edits or adjuvants. */
    modifications: z.array(z.string().min(1)).min(1).optional(),
    /** Key manufacturing parameters as printed: expansion duration, transduction efficiency or culture conditions. */
    manufacturing: z.string().min(1).optional(),
    /** Structural variants compared head-to-head when the paper tested construct design choices. */
    designVariants: z.array(z.string().min(1)).min(1).optional(),
  })).min(1).optional(),
  /** Causal or mechanistic relationships tested in the paper, with the experimental evidence supporting each link. */
  mechanisticClaims: z.array(z.strictObject({
    from: z.string().min(1),
    to: z.string().min(1),
    relation: z.enum(["activates", "inhibits", "binds", "modifies", "requires", "promotes", "suppresses"]),
    evidence: z.array(z.enum(["knockout", "knockdown", "depletion", "rescue", "overexpression", "pharmacological", "chip", "imaging", "correlative"])).min(1),
    model: z.string().min(1).optional(),
    note: z.string().min(1).optional(),
  })).min(1).optional(),
  /** Safety, toxicity or normal-tissue selectivity assessments reported in preclinical models. */
  preclinicalSafety: z.array(z.strictObject({
    agent: z.string().min(1),
    model: z.string().min(1),
    readouts: z.array(z.string().min(1)).min(1),
    outcome: z.enum(["no-toxicity-observed", "mild-toxicity", "severe-or-lethal-toxicity", "minimal-normal-cell-activity", "not-assessed"]),
    /** Brief factual summary of what was observed, noting figure-only or unshown data. */
    finding: z.string().min(1),
    /** Whether the model can test human on-target, off-tumour risk. */
    onTargetOffTumourAssessed: z.boolean().optional(),
  })).min(1).optional(),
  /** Funders as the publication names them, whether any is a company with an interest in the result, and any stated sponsor role. */
  fundedBy: z.strictObject({
    sources: z.array(z.string().min(1)).min(1),
    industry: z.boolean(),
    sponsorRole: z.strictObject({
      involved: z.boolean(),
      roles: z.array(z.enum(["design", "data-collection", "analysis", "writing", "publication-decision", "drug-supply", "proprietary-platform"])).min(1).optional(),
      note: z.string().min(1).optional(),
    }).refine(r => r.involved || !r.roles, "A sponsor with no involvement has no roles").optional(),
  }).optional(),
  dataAvailability: z.enum(["public-repository", "in-supplement", "on-request", "restricted", "not-stated", "in-article", "not-shared"]).optional(),
  /** Study-level design, arms, sample size, eligibility, unmeasured confounders and protocol departures for studies without a separate trial record or needing paper-level context. */
  studyDesign: z.strictObject({
    allocation: StudyAllocationSchema.optional(),
    arms: StudyArmsSchema.optional(),
    sampleSize: StudySampleSizeSchema.optional(),
    eligibility: StudyEligibilitySchema.optional(),
    unmeasuredConfounders: z.array(z.string().min(1)).min(1).optional(),
    protocolDeviations: z.array(z.strictObject({
      item: z.string().min(1),
      referenceTrial: id.optional(),
      sharePercent: z.number().min(0).max(100).optional(),
      note: z.string().min(1).optional(),
    })).min(1).optional(),
  }).optional(),
  /** Published numbers still at risk at labelled times, grouped by survival endpoint and figure panel. */
  riskSets: z.array(z.strictObject({
    endpoint: z.string().min(1),
    location: z.string().min(1),
    timeUnit: z.enum(["days", "weeks", "months", "years"]),
    groups: z.array(z.strictObject({
      name: z.string().min(1),
      observations: z.array(z.strictObject({
        time: z.number().nonnegative(),
        nAtRisk: z.number().int().nonnegative(),
      })).min(1),
    })).min(1),
  })).min(1).optional(),
  /** Stated patient overlap with other publications from the same trial or cohort, to avoid double-counting evidence. */
  cohortOverlap: z.array(z.strictObject({
    paper: z.string().min(1),
    paperId: id.optional(),
    nPatients: z.number().int().positive().optional(),
    percent: z.number().min(0).max(100).optional(),
    note: z.string().min(1).optional(),
  })).min(1).optional(),
  /** Endpoints defined, amended or explicitly left unassessed in this publication: role, surrogate status, definition, clock start, composite components, assessment window and stopping rule. */
  endpoints: z.array(z.strictObject({
    name: z.string().min(1),
    role: z.enum(["primary", "co-primary", "secondary", "exploratory", "post-hoc", "not-assessed"]).optional(),
    endpointType: z.enum(["clinical", "surrogate", "patient-reported", "safety", "biomarker", "preclinical"]).optional(),
    surrogateFor: z.string().min(1).optional(),
    definition: z.string().min(1).optional(),
    /** How the endpoint or its analysis population was established: prespecified, amended after enrolment, data-derived or retrospective. */
    definedBy: z.enum(["prespecified", "amended", "data-derived", "retrospective"]).optional(),
    clockStart: z.string().min(1).optional(),
    components: z.array(z.string().min(1)).min(1).optional(),
    assessmentWindow: z.string().min(1).optional(),
    stoppingRule: z.string().min(1).optional(),
    population: z.string().min(1).optional(),
    rationale: z.string().min(1).optional(),
  })).min(1).optional(),
  /** Whether the reported analysis was interim, prespecified or amended after enrolment began. */
  analysisStatus: z.strictObject({
    interim: z.boolean().optional(),
    prespecified: z.boolean().optional(),
    amendedAfterEnrolment: z.boolean().optional(),
    note: z.string().min(1).optional(),
  }).optional(),
  /** Whether and how this publication reports safety or adverse events, distinguishing unreported or supplement-only safety from zero events. */
  safetyReporting: z.strictObject({
    status: z.enum(["tabulated", "qualitative", "in-supplement", "not-reported", "not-assessed"]),
    note: z.string().min(1).optional(),
  }).optional(),
  /** Named gene panels or expression signatures derived or defined in this publication. */
  geneSignatures: z.array(z.strictObject({
    name: z.string().min(1),
    /** Number of genes in the panel as stated by the authors. */
    geneCount: z.number().int().positive(),
    /** Gene symbols when the panel is small enough to print in the article. */
    genes: z.array(z.string().min(1)).min(1).optional(),
    /** Corpus target ids for genes in this signature. */
    targetIds: z.array(id).min(1).optional(),
    /** The outcome or biological question the signature was designed to study. */
    purpose: z.string().min(1),
    /** How the authors selected the panel members. */
    derivation: z.string().min(1).optional(),
    /** Cohorts in which the authors assessed the signature or classification. */
    validatedIn: z.array(z.string().min(1)).min(1).optional(),
  })).min(1).optional(),
  /** Molecular subtypes, transcriptional programs, spatial clusters or cellular ecotypes defined by this publication. */
  molecularClassifications: z.array(z.strictObject({
    name: z.string().min(1),
    /** What is being classified, from cell states to whole tumours. */
    level: z.enum(["tumour-subtype", "cell-program", "cell-state", "spatial-cluster", "ecotype", "other"]),
    /** Measurements used to define the classes. */
    basis: z.string().min(1),
    /** Total number of classes defined, when not every class is enumerated in `classes`. */
    classCount: z.number().int().positive().optional(),
    /** Selected classes described in the article. */
    classes: z.array(z.strictObject({
      /** Class identifier within this paper. */
      id: z.string().min(1),
      /** Descriptive name or compartment for the class. */
      label: z.string().min(1),
      /** Genes or marker families highlighted by the authors. */
      markers: z.array(z.string().min(1)).min(1).optional(),
      targetIds: z.array(id).min(1).optional(),
      /** Corresponding subtype in a previously published classification. */
      mapsTo: z.string().min(1).optional(),
      /** Observed association, including its clinical setting. */
      clinicalAssociation: z.string().min(1).optional(),
    })).min(1).optional(),
    /** Cohorts in which the authors assessed the signature or classification. */
    validatedIn: z.array(z.string().min(1)).min(1).optional(),
  }).refine(c => c.classCount !== undefined || (c.classes !== undefined && c.classes.length > 0), "Provide classCount or classes")).min(1).optional(),
  /** The key results, one per item, with the numbers. */
  findings: z.array(z.string()).default([]),
  /** Plain English: what this changes for patients, clinicians or the field. */
  whatItMeans: z.string(),
  /** Limitations, open questions, disputes. */
  caveats: z.array(z.string()).default([]),
  /** Did it change guidelines or approvals? */
  changedPractice: z.boolean().optional(),
  /** Roughly how many participants, for trials and cohorts. */
  participants: z.number().int().optional(),
  /** Repository accessions, controlled-access or refusal reasons, and materials sharing conditions as stated in the article. */
  dataAccess: z.strictObject({
    accessions: z.array(z.string().min(1)).min(1).optional(),
    restrictionReason: z.string().min(1).optional(),
    materialsAvailability: z.enum(["public", "on-request", "mta-required", "restricted", "not-shared"]).optional(),
  }).refine(d => d.accessions !== undefined || d.restrictionReason !== undefined || d.materialsAvailability !== undefined,
    "State an accession, a restriction reason or materials availability").optional(),
  /** Author competing interests as declared in the article, separating an explicit declaration of no conflicts from an omitted disclosure. */
  competingInterests: z.strictObject({
    status: z.enum(["none-declared", "declared", "not-stated"]),
    items: z.array(z.strictObject({
      kind: z.enum(["patent", "employment", "equity", "board-or-leadership", "consulting-or-advisory", "personal-fees", "research-funding", "royalties", "speaker", "other"]),
      party: z.string().min(1).optional(),
      companyId: id.optional(),
      authors: z.string().min(1).optional(),
      scope: z.enum(["this-study", "outside-submitted-work"]).optional(),
      detail: z.string().min(1).optional(),
    })).min(1).optional(),
  }).refine(c => c.status === "declared" ? (c.items?.length ?? 0) > 0 : c.items === undefined,
    "Declared competing interests need at least one item; none-declared and not-stated carry none").optional(),
  /** Study registry identifiers printed in the article (ClinicalTrials.gov, ISRCTN, EudraCT, ChiCTR or national registries), noting any internal discrepancy between sections. */
  registrations: z.array(StudyRegistrationSchema.extend({
    registry: StudyRegistrationSchema.shape.registry.optional(),
    statedIn: z.enum(["abstract", "methods", "trial-registration", "discussion", "multiple"]).optional(),
    conflictsWith: z.string().min(1).optional(),
    note: z.string().min(1).optional(),
  })).min(1).optional(),
  /** Clinical trials this article bears on without reporting their results, such as a preclinical safety warning, preclinical rationale or supporting safety reference. */
  relatedTrials: z.array(z.strictObject({
    trialId: id.optional(),
    registration: z.string().min(1).optional(),
    relation: z.enum(["warns", "preclinical-rationale", "supports-safety", "contextual-comparison"]),
    note: z.string().min(1),
  }).refine(t => t.trialId !== undefined || t.registration !== undefined, "Name a corpus trialId or a registry identifier")).min(1).optional(),
  /** Claims the article asserts without showing the underlying data in the main text (data not shown, supplement only, planned for later or not assessed), kept apart from reportedResults. */
  unshownClaims: z.array(z.strictObject({
    claim: z.string().min(1),
    status: z.enum(["data-not-shown", "in-supplement-only", "planned-not-reported", "not-assessed"]),
    quote: z.string().min(1).max(700),
  })).min(1).optional(),
  /** Self-reported methodological and generalizability limits typed for filtering alongside the plain-English caveats. */
  studyLimitations: z.array(z.strictObject({
    kind: z.enum([
      "retrospective",
      "single-centre",
      "small-sample",
      "short-follow-up",
      "selection-bias",
      "no-external-validation",
      "regimen-generalizability",
      "unblinded-or-unrandomized",
      "preclinical-model-mismatch",
      "incomplete-data",
      "hypothesis-generating",
    ]),
    detail: z.string().min(1).optional(),
  })).min(1).optional(),
});

/** A journal or publication venue: where the evidence is published, with its stance, access model and the key papers it carried. */
export const JournalSchema = Base.extend({
  kind: z.literal("journal"),
  publisher: z.string(),
  url,
  issn: z.string().optional(),
  /** Broad scope: general medicine, oncology, haematology, basic science, radiology, etc. */
  scope: z.string(),
  /** Open access model: subscription, hybrid, open access, diamond. */
  access: z.enum(["subscription", "hybrid", "open-access", "diamond"]).optional(),
  founded: z.number().int().optional(),
  /** Latest impact factor or citation metric, with the year it refers to. Optional and clearly labelled. */
  impactFactor: z.object({ value: z.number(), year: z.number().int(), source: z.string().optional() }).optional(),
  /** Names as they appear in paper records, so papers can be matched to this journal. */
  matchNames: z.array(z.string()).default([]),
  society: z.string().optional(),
});

/** A bottleneck: a systemic constraint that slows the whole war on cancer. Ideas link to bottlenecks; the fixes are derived by backlink. */
export const BottleneckSchema = Base.extend({
  kind: z.literal("bottleneck"),
  /** Where in the pipeline it bites. */
  stage: z.enum(["biology", "prevention-detection", "trials", "regulation-manufacturing", "access-delivery", "data-knowledge", "funding-incentives", "people-culture"]),
  severity: z.enum(["critical", "major", "moderate"]),
  /** Numbers that show the size of the problem, each with a source. */
  metrics: z.array(z.object({ label: z.string(), value: z.string(), source: z.string().optional(), url: url.optional() })).default([]),
  /** Root causes, plain English, one per item. */
  causes: z.array(z.string()).default([]),
  /** What is already being tried and by whom. */
  currentEfforts: z.array(z.string()).default([]),
  /** What would count as the bottleneck being broken. */
  successLooksLike: z.string().optional(),
});

/**
 * How a biomarker readout is measured. Drives the measurement pill on /biomarkers/ and the parent target's
 * "Readouts and scores" strip. "Genome-wide" readouts (tumour mutational burden, ctDNA residual disease, the HRD
 * genomic scar) have no single gene; see `BiomarkerSchema.target`.
 */
export const MEASUREMENTS = ["ihc-score", "combined-positive-score", "tumour-proportion-score", "immune-cell-score", "tumour-cell-score", "fish-ratio", "sequencing-variant", "msi-status", "tmb-threshold", "methylation", "pet-tracer-expression", "copy-number", "hla-typing", "ctdna-detection", "genomic-instability-score"] as const;
export type Measurement = (typeof MEASUREMENTS)[number];
/** Readouts that measure the genome rather than one gene or protein; the only ones allowed no parent target. */
export const GENOME_WIDE_MEASUREMENTS: readonly Measurement[] = ["tmb-threshold", "ctdna-detection", "genomic-instability-score"];

/** A threshold an approval uses, quoted from the label with its URL. `drugId` and `cancerId` are corpus ids. */
export const BiomarkerThresholdSchema = z.object({
  /** The value as the label states it: "CPS >= 10", "IHC 3+", "TMB >= 10 mutations per megabase". */
  value: z.string().min(1),
  drugId: id,
  cancerId: id,
  /** FDA, EMA, MHRA, PMDA, NMPA, TGA. */
  regulator: z.string().min(1),
  /** Label or approval page the threshold was read from. */
  source: url,
  /** The label sentence carrying the threshold, verbatim (US spelling kept as printed). */
  quote: z.string().optional(),
  /** "historic" when the label has since dropped the requirement; "withdrawn" when the indication itself was withdrawn. */
  status: z.enum(["current", "historic", "withdrawn"]).default("current"),
  note: z.string().optional(),
});
export type BiomarkerThreshold = z.infer<typeof BiomarkerThresholdSchema>;

/** One row of the FDA list of cleared or approved companion diagnostic devices, for this readout. */
export const CompanionDiagnosticSchema = z.object({
  device: z.string().min(1),
  maker: z.string().min(1),
  /** Company record id, when the maker has a page. */
  companyId: id.optional(),
  /** The device's own record (a drug-kind test record), when it has a page. Filled from CDX_DEVICE_IDS by `cdx()`. */
  deviceId: id.optional(),
  /** The drug or drugs the device selects patients for, as the FDA lists them (corpus ids). */
  drugs: z.array(id).default([]),
  /** The FDA row's indication and sample column, as printed. */
  indication: z.string().min(1),
  /** PMA or 510(k) number with the approval date, as printed. */
  pma: z.string().optional(),
  source: url,
});
export type CompanionDiagnostic = z.infer<typeof CompanionDiagnosticSchema>;

/**
 * A biomarker readout: what a pathology or genomic report says about one gene or protein (PD-L1 CPS, HER2 IHC 3+,
 * EGFR exon 19 deletion), as distinct from the target itself. Every readout sits under its parent `target` (CD274
 * for the PD-L1 scores, ERBB2 for the HER2 readouts); sibling readouts of one target are listed on each other's page
 * and on the target page. Thresholds are quoted from labels; a readout with no approval says so and cites the
 * guideline or trial that defines it. Everything comes from public labels, the FDA companion diagnostic list,
 * guidelines and registries; nothing is inferred.
 */
export const BiomarkerSchema = Base.extend({
  kind: z.literal("biomarker"),
  /** Parent target id. Required unless `measurement` is genome-wide (GENOME_WIDE_MEASUREMENTS) or `noParentReason` says why there is none; checked in src/lib/biomarkers.test.ts. */
  target: id.optional(),
  /** For the rare readout with no single gene or protein that is not genome-wide either (an arm-level codeletion): why it has no parent. */
  noParentReason: z.string().min(1).optional(),
  measurement: z.enum(MEASUREMENTS),
  /** The scoring rule in plain English, with the sentence it was read from and its URL. */
  scoringRule: z.object({ text: z.string().min(1), quote: z.string().min(1), source: url, sourceLabel: z.string().min(1) }),
  thresholds: z.array(BiomarkerThresholdSchema).default([]),
  /** Where a readout has no approval threshold: the guideline or trial that defines it. */
  definedBy: z.object({ label: z.string().min(1), url }).optional(),
  /** Tumour test ids (src/data/tumour-tests.ts) that report this readout. */
  tests: z.array(z.string()).default([]),
  /** Assay registry ids (src/data/assays.ts) for this readout. */
  assays: z.array(z.string()).default([]),
  companionDiagnostics: z.array(CompanionDiagnosticSchema).default([]),
  /** What the result means for a patient, written only from the label or guideline text. */
  forPatient: z.string().min(1),
});

/**
 * One dated fact on a year record. Every field is copied from another record: `date` as that record states it
 * (a year, a month, a quarter or a day), `from` the record it was read off, `refs` the other records it is about.
 * Generated by src/data/years.ts, never hand-written, so a year cannot drift from the records it summarises.
 */
export const YearEventSchema = z.object({
  group: z.enum(YEAR_EVENT_GROUPS),
  /** YYYY, YYYY-MM, YYYY-Qn or YYYY-MM-DD, exactly as the source record gives it. */
  date: z.string().regex(/^\d{4}(?:-(?:\d{2}(?:-\d{2})?|Q[1-4]))?$/, "YYYY, YYYY-MM, YYYY-Qn or YYYY-MM-DD"),
  precision: z.enum(DATE_PRECISIONS),
  title: z.string().min(1),
  note: z.string().optional(),
  /** The record the fact was read from, where one record owns it. Calendar entries belong to the calendar rather than to a record and carry none. */
  from: id.optional(),
  /** Other records the fact is about; rendered as links on the year page. */
  refs: z.array(id).default([]),
});
export type YearEvent = z.infer<typeof YearEventSchema>;

/**
 * A year in oncology: everything the corpus dates to it, grouped by what kind of thing it was. Generated from the
 * other records (src/data/years.ts), so it holds no fact of its own; the timeline at /timeline/ runs over all of them.
 * A year with nothing in it still gets a record and says so, rather than being left out as if nothing had happened.
 */
export const YearSchema = Base.extend({
  kind: z.literal("year"),
  year: z.number().int(),
  events: z.array(YearEventSchema).default([]),
});

/**
 * A guideline or standard a protocol was read from. `key` is how the protocol's steps, evidence rows and variants cite
 * it; `year` is the edition's year and `url` the page or PDF the text was read from. `read` says how much of it was
 * read: the full text, only the abstract or a public summary, or that it could not be reached (then the page says so
 * and no step rests on that source alone). See docs/PROTOCOLS.md.
 */
export const ProtocolSourceSchema = z.object({
  key: id,
  /** Title and edition as the publisher gives it: "Infusion Therapy Standards of Practice, 9th edition". */
  label: z.string().min(1),
  /** Who issued it: "Infusion Nurses Society", "ESMO", "NICE", "CDC/HICPAC". */
  publisher: z.string().min(1),
  year: z.number().int().min(1950).max(2100),
  url,
  /** A bare DOI (10.xxxx/...), resolved through Crossref or Europe PMC before use. */
  doi: z.string().regex(/^10\.\d{4,9}\/\S+$/, "a bare DOI, 10.xxxx/...").optional(),
  /** The source's own grading scheme in one line, so a reader can read a grade quoted from it. */
  gradingScheme: z.string().optional(),
  read: z.enum(["full-text", "abstract", "public-summary", "not-reachable"]),
  /** When the text was read. */
  accessed: isoDate,
});
export type ProtocolSource = z.infer<typeof ProtocolSourceSchema>;

/** One step of a protocol: `action` is a short imperative ("Clean the skin with chlorhexidine in alcohol and let it dry"). */
export const ProtocolStepSchema = z.object({
  action: z.string().min(1),
  /** Why the step is there, in plain English. */
  why: z.string().optional(),
  /** Key of the source in the protocol's `sources` the step was read from. Required unless `practice` says why there is none. */
  source: id.optional(),
  /** The source's own sentence, verbatim, where the step rests on one. */
  quote: z.string().optional(),
  /** The grade the source gives this recommendation, as printed ("IA", "Level IV", "[II, B]", "strong recommendation"). */
  grade: z.string().optional(),
  /** For a step no source states but every source assumes: say so here instead of citing. */
  practice: z.string().optional(),
});
export type ProtocolStep = z.infer<typeof ProtocolStepSchema>;

/**
 * A care protocol: how something in cancer care is done, step by step, with the best-supported version and the
 * variants in use. Not a proposal: proposals to change practice are idea records tagged `protocol-upgrade`, which a
 * protocol links in `upgrades`. Devices are technology records (`technologies`); the cancers, drugs, terms and trials
 * it concerns are the usual relation arrays. Every step cites a source by key and every grade is quoted as the source
 * prints it. Rules in docs/PROTOCOLS.md, checked in src/lib/protocols.test.ts.
 */
export const ProtocolSchema = Base.extend({
  kind: z.literal("protocol"),
  domain: z.enum(PROTOCOL_DOMAINS),
  /** Who carries it out and where. */
  setting: z.object({
    who: z.array(z.enum(PROTOCOL_ACTORS)).min(1),
    where: z.array(z.enum(PROTOCOL_PLACES)).min(1),
  }),
  /** Who it applies to, as the sources scope it: "Adults with an implanted port"; children and exceptions named. */
  population: z.string().min(1),
  /** When to start it ("A patient on chemotherapy reports a temperature of 38 °C or more"). */
  trigger: z.string().optional(),
  steps: z.array(ProtocolStepSchema).min(1),
  /** The version best supported now and why: the strongest current guideline recommendation, or, where guidelines disagree, both stated. */
  bestInClass: z.object({ statement: z.string().min(1), sources: z.array(id).min(1) }),
  /** Alternatives in use: what each does differently, and the evidence for it. */
  variants: z.array(z.object({
    name: z.string().min(1),
    differs: z.string().min(1),
    evidence: z.string().min(1),
    sources: z.array(id).default([]),
  })).default([]),
  /** The grades the sources give the protocol's key recommendations, each quoted as printed. */
  grades: z.array(z.object({
    claim: z.string().min(1),
    grade: z.string().min(1),
    source: id,
    quote: z.string().optional(),
  })).default([]),
  sources: z.array(ProtocolSourceSchema).min(1),
  /** Idea records tagged `protocol-upgrade` that propose changing this protocol. */
  upgrades: z.array(id).default([]),
  /** What the sources do not settle, or could not be read, said plainly. */
  gaps: z.array(z.string()).default([]),
});

export const CollectionSchema = Base.extend({
  kind: z.literal("collection"),
  url,
  holds: z.string(),
  license: z.string().optional(),
  maintainer: z.string().optional(),
});

export const PersonSchema = Base.extend({
  kind: z.literal("person"),
  /** Current role and affiliation in one line, e.g. "Chief, Breast Medicine Service". */
  role: z.string(),
  /**
   * Primary affiliation id (also list in `institutions`): an institution, or a cooperative trials group, which is a
   * company record of type cooperative-group (list those in `companies`).
   */
  institutionId: id.optional(),
  specialisms: z.array(z.string()).default([]),
  /** Professional links: profile, lab, Google Scholar, ORCID, PubMed, X/LinkedIn. */
  profiles: z.array(z.object({ label: z.string(), url })).default([]),
  /** Selected publications, most recent or most cited first. */
  papers: z.array(z.object({ title: z.string(), journal: z.string().optional(), year: z.number().int().optional(), url: url.optional(), doi: z.string().optional(), note: z.string().optional() })).default([]),
  orcid: z.string().optional(),
  hIndex: z.number().int().optional(),
  /**
   * Whether an empty `papers` list is a gap. Normally derived from `role` (src/lib/person-roles.ts): administrators,
   * donors, patients, advocates and public figures are not expected to have papers. Set only where the role line
   * misleads that rule, e.g. `true` for "Founder and Director of the Institute for Protein Design" (a scientist),
   * `false` for "Chair, Board of Directors" (an administrator the rule misses).
   */
  papersExpected: z.boolean().optional(),
});

export const EntitySchema = z.discriminatedUnion("kind", [
  CancerSchema,
  SectionSchema,
  TechnologySchema,
  TargetSchema,
  DrugSchema,
  CompanySchema,
  InstitutionSchema,
  PathwaySchema,
  TermSchema,
  TrialSchema,
  PairingSchema,
  RoadmapSchema,
  IdeaSchema,
  CollectionSchema,
  PersonSchema,
  BottleneckSchema,
  PaperSchema,
  BiomarkerSchema,
  JournalSchema,
  YearSchema,
  ProtocolSchema,
]);

export type Entity = z.infer<typeof EntitySchema>;
export type Cancer = z.infer<typeof CancerSchema>;
export type Section = z.infer<typeof SectionSchema>;
export type Technology = z.infer<typeof TechnologySchema>;
export type Target = z.infer<typeof TargetSchema>;
export type Drug = z.infer<typeof DrugSchema>;
export type Company = z.infer<typeof CompanySchema>;
export type Institution = z.infer<typeof InstitutionSchema>;
export type Pathway = z.infer<typeof PathwaySchema>;
export type Term = z.infer<typeof TermSchema>;
export type Trial = z.infer<typeof TrialSchema>;
export type Pairing = z.infer<typeof PairingSchema>;
export type Roadmap = z.infer<typeof RoadmapSchema>;
export type Idea = z.infer<typeof IdeaSchema>;
export type Collection = z.infer<typeof CollectionSchema>;
export type Person = z.infer<typeof PersonSchema>;
export type Bottleneck = z.infer<typeof BottleneckSchema>;
export type Paper = z.infer<typeof PaperSchema>;
export type Journal = z.infer<typeof JournalSchema>;
export type Biomarker = z.infer<typeof BiomarkerSchema>;
export type Year = z.infer<typeof YearSchema>;
export type Protocol = z.infer<typeof ProtocolSchema>;

/** Input types (before defaults are applied) — what authors write in data files. */
export type CancerInput = z.input<typeof CancerSchema>;
export type SectionInput = z.input<typeof SectionSchema>;
export type TechnologyInput = z.input<typeof TechnologySchema>;
export type TargetInput = z.input<typeof TargetSchema>;
export type DrugInput = z.input<typeof DrugSchema>;
export type CompanyInput = z.input<typeof CompanySchema>;
export type InstitutionInput = z.input<typeof InstitutionSchema>;
export type PathwayInput = z.input<typeof PathwaySchema>;
export type TermInput = z.input<typeof TermSchema>;
export type TrialInput = z.input<typeof TrialSchema>;
export type PairingInput = z.input<typeof PairingSchema>;
export type RoadmapInput = z.input<typeof RoadmapSchema>;
export type IdeaInput = z.input<typeof IdeaSchema>;
export type CollectionInput = z.input<typeof CollectionSchema>;
export type PersonInput = z.input<typeof PersonSchema>;
export type BottleneckInput = z.input<typeof BottleneckSchema>;
export type PaperInput = z.input<typeof PaperSchema>;
export type JournalInput = z.input<typeof JournalSchema>;
export type BiomarkerInput = z.input<typeof BiomarkerSchema>;
export type YearInput = z.input<typeof YearSchema>;
export type ProtocolInput = z.input<typeof ProtocolSchema>;
export type EntityInput = z.input<typeof EntitySchema>;

/**
 * Open-source projects in oncology (/open-source/). Not an entity kind: the records live in src/data/open-source.ts,
 * GENERATED by scripts/fetch-open-source.ts from the hand-curated list in scripts/open-source-curated.ts plus what
 * the GitHub API (or the project page, for projects not on GitHub) said on the day. Every record carries the URL
 * that was fetched with status 200 and the licence as the project states it.
 */
export const OPEN_SOURCE_CATEGORIES = [
  "analysis-pipeline",
  "variant-interpretation",
  "imaging-segmentation",
  "radiotherapy-planning",
  "pathology",
  "single-cell-spatial",
  "drug-discovery-chemistry",
  "trial-infrastructure",
  "data-commons",
  "clinical-decision-support",
  "patient-facing",
  "hardware",
  "standards-ontologies",
  "education",
] as const;
export type OpenSourceCategory = (typeof OPEN_SOURCE_CATEGORIES)[number];

/** How open the project is beyond the code licence: what a reader can actually take away and reuse. */
export const OPENNESS = [
  "open-code-open-data",
  "open-code-closed-data",
  "open-code",
  "open-weights",
  "gated-weights",
  "open-data",
  "access-controlled-data",
  "open-hardware",
  "open-content",
  "open-standard",
] as const;
export type Openness = (typeof OPENNESS)[number];

export const OpenSourceProjectSchema = z.object({
  id,
  name: z.string().min(1),
  /** Plain English, one or two sentences: what it does and who it is for. */
  summary: z.string().min(20),
  /** The project's own one-line description as the API or page gave it, verbatim. */
  description: z.string().optional(),
  category: z.enum(OPEN_SOURCE_CATEGORIES),
  /** SPDX id as the repository declares it, or "custom" (see licenceNote), "not stated" or "none stated". */
  licence: z.string().min(1),
  licenceNote: z.string().optional(),
  language: z.string().optional(),
  repo: url.optional(),
  homepage: url.optional(),
  /** Who maintains it, as free text; `maintainerId` when that maintainer is an institution or company in the corpus. */
  maintainer: z.string().optional(),
  maintainerId: id.optional(),
  /** Year the repository was created (the API's created_at): the closest thing to a first release the API gives. */
  since: z.number().int().min(1990).max(2100).optional(),
  /** Date of the last push (the API's pushed_at). */
  lastCommit: isoDate.optional(),
  stars: z.number().int().nonnegative().optional(),
  /** First non-Zenodo DOI named in the README or project page, when there is one. */
  doi: z.string().regex(/^10\.\d{4,9}\/\S+$/).optional(),
  cancers: z.array(id).default([]),
  targets: z.array(id).default([]),
  technologies: z.array(id).default([]),
  /** Ids from src/data/data-sources.ts this project reads, serves or is the code behind. */
  dataSources: z.array(id).default([]),
  /** Collection ids: the open database the project is the code behind, or the dataset it publishes. */
  collections: z.array(id).default([]),
  openness: z.enum(OPENNESS),
  opennessNote: z.string().optional(),
  /** False for a project listed as a model of open practice that is not about cancer (Open Source Malaria). */
  oncology: z.boolean().default(true),
  archived: z.boolean().optional(),
  source: z.object({ url, status: z.literal(200), fetched: isoDate }),
});
export type OpenSourceProject = z.infer<typeof OpenSourceProjectSchema>;
export type OpenSourceProjectInput = z.input<typeof OpenSourceProjectSchema>;

/* ------------------------------------------------------------------------------------------------
 * The software of oncology (/software/). Not an entity kind: the records live in src/data/software.ts,
 * GENERATED by scripts/fetch-software.ts from the curated list in scripts/software-curated.ts plus what
 * three public services said on the day: the vendor's own page, the FDA device databases through openFDA,
 * and Europe PMC. The open-source projects the field runs on stay in src/data/open-source.ts (/open-source/);
 * this file is the rest of the field, most of which is commercial and much of which is regulated.
 *
 * The sourcing rule, which the page states in its own voice: a company's own site establishes that a product
 * exists, what it claims to do and where it lives, and nothing more. Every claim about clearance, performance
 * or adoption has to come from `clearances`, `papers` or `listings`, each of which is a source outside the
 * company that was fetched and checked to name the product. `sourcing` is derived, never curated: a record
 * with no such source is "self-described" and says so on the page.
 * ---------------------------------------------------------------------------------------------- */

export const SOFTWARE_CATEGORIES = [
  "clinical-systems",
  "regulated-device",
  "genomics-interpretation",
  "trials-registries",
  "case-review",
  "research-analysis",
] as const;
export type SoftwareCategory = (typeof SOFTWARE_CATEGORIES)[number];

/** Finer grain inside a category: what the thing is, in the words a department would use. */
export const SOFTWARE_SEGMENTS = [
  "Oncology electronic record",
  "Chemotherapy prescribing",
  "Radiotherapy planning",
  "Radiotherapy QA and dosimetry",
  "Patient positioning and monitoring",
  "Pathology platform",
  "Radiology platform",
  "Pathology AI",
  "Radiology AI",
  "Endoscopy and dermatology AI",
  "Sequencing and variant calling",
  "Variant interpretation and reporting",
  "Comprehensive genomic profiling",
  "Trial registry",
  "Trial matching",
  "Trial conduct software",
  "Cancer registry software",
  "Real-world data platform",
  "Case review and second opinion",
  "Patient-reported outcomes",
  "Risk and decision tools",
  "Research analysis tool",
] as const;
export type SoftwareSegment = (typeof SOFTWARE_SEGMENTS)[number];

/** Whether anything outside the company backs the record up. Derived by the generator, never curated. */
export const SOFTWARE_SOURCING = ["independent", "self-described"] as const;
export type SoftwareSourcing = (typeof SOFTWARE_SOURCING)[number];

/** One clearance, grant or approval as the FDA device databases return it through openFDA. */
export const SoftwareClearanceSchema = z.object({
  authority: z.literal("FDA"),
  route: z.enum(["510(k)", "De Novo", "PMA", "PMA supplement"]),
  /** K, DEN or P number, with the supplement suffix for a PMA supplement. */
  number: z.string().min(3),
  device: z.string().min(1),
  applicant: z.string().min(1),
  /** The decision as the database words it, verbatim. */
  decision: z.string().min(1),
  date: isoDate,
  /** The openFDA query that returned this record, so a reader can run it again. */
  url,
});
export type SoftwareClearance = z.infer<typeof SoftwareClearanceSchema>;

/** A peer-reviewed or preprinted paper that names the product, as Europe PMC returned it. */
export const SoftwarePaperSchema = z.object({
  title: z.string().min(5),
  journal: z.string().optional(),
  year: z.number().int().min(1950).max(2100),
  doi: z.string().optional(),
  pmid: z.string().optional(),
  citedBy: z.number().int().nonnegative().optional(),
  /** Preprints and other non-peer-reviewed records are marked so the page does not call them evaluations. */
  peerReviewed: z.boolean(),
  url,
});
export type SoftwarePaper = z.infer<typeof SoftwarePaperSchema>;

/** A public body's page that names the product: a framework, a procurement list, a guideline, a registry. */
export const SoftwareListingSchema = z.object({
  body: z.string().min(2),
  label: z.string().min(2),
  url,
  fetched: isoDate,
});
export type SoftwareListing = z.infer<typeof SoftwareListingSchema>;

export const SoftwareProductSchema = z.object({
  id,
  name: z.string().min(1),
  /** The company, institution or public body behind it, as free text; `vendorId` when it is in the corpus. */
  vendor: z.string().min(1),
  vendorId: id.optional(),
  category: z.enum(SOFTWARE_CATEGORIES),
  segment: z.enum(SOFTWARE_SEGMENTS),
  /** OnCo's plain-English gloss of what the product is. Never a performance, adoption or regulatory claim. */
  summary: z.string().min(20),
  /** The company's own words on the page fetched, verbatim, with the URL and the date. */
  claim: z.object({ text: z.string().min(1), url, fetched: isoDate, namesProduct: z.boolean() }).optional(),
  /** Derived: "independent" when at least one clearance, paper or listing verified; otherwise "self-described". */
  sourcing: z.enum(SOFTWARE_SOURCING),
  clearances: z.array(SoftwareClearanceSchema).default([]),
  papers: z.array(SoftwarePaperSchema).default([]),
  listings: z.array(SoftwareListingSchema).default([]),
  /** The record in src/data/open-source.ts when an open-source project is the same tool or its counterpart. */
  openSourceId: z.string().optional(),
  technologies: z.array(id).default([]),
  cancers: z.array(id).default([]),
  /** Why the record reads as it does: a discontinued product, a renamed one, a fetch that could not reach a page. */
  note: z.string().optional(),
  /** The URL that established the record, fetched with status 200: the vendor page, or a regulator when it failed. */
  source: z.object({ url, status: z.literal(200), fetched: isoDate }),
});
export type SoftwareProduct = z.infer<typeof SoftwareProductSchema>;
export type SoftwareProductInput = z.input<typeof SoftwareProductSchema>;

/* ------------------------------------------------------------------------------------------------
 * Combination proposals (the open pipeline, /pipeline/engine/).
 *
 * A CombinationIdea is a hypothesis, not a corpus entity: a cell of the modular-drug permutation
 * space (ADC target x payload class, radioligand target x isotope, CAR-T target x costimulatory
 * domain, bispecific target A x target B, degrader target x E3 ligase) where both components are
 * validated but no corpus drug combines them. Each row carries the score that ranked it, the
 * corpus records its rationale rests on, and every piece of public evidence found that a company
 * or group may already be testing it. Evidence rows quote a fetched source; a row with none says so.
 * See docs/OPEN-PIPELINE.md for the scoring formula and the search method.
 * ---------------------------------------------------------------------------------------------- */

export const COMBINATION_FORMATS = ["adc", "radioligand", "car-t", "bispecific", "degrader"] as const;
export type CombinationFormat = (typeof COMBINATION_FORMATS)[number];

export const COMBINATION_EVIDENCE_KINDS = ["trial", "paper", "patent", "company-page"] as const;
export type CombinationEvidenceKind = (typeof COMBINATION_EVIDENCE_KINDS)[number];

export const COMBINATION_STATUSES = ["no public evidence", "preclinical evidence", "clinical evidence", "already in development (missed by decomposer)"] as const;
export type CombinationStatus = (typeof COMBINATION_STATUSES)[number];

/** How strongly a component is validated: by an approved drug, by a phase-3, phase-2 or phase-1/2 programme, or not at all. */
export const COMPONENT_VALIDATION_LEVELS = ["approved", "phase-3", "phase-2", "phase-1-2", "none"] as const;
export type ComponentValidationLevel = (typeof COMPONENT_VALIDATION_LEVELS)[number];

/** One fetched source. `source` is the identifier (NCT number, PMID or DOI, patent publication number, page title); `quote` is a verbatim sentence from it. */
export const CombinationEvidenceSchema = z.object({
  kind: z.enum(COMBINATION_EVIDENCE_KINDS),
  source: z.string().min(1),
  url: z.string().url().regex(/^https:\/\//, "evidence urls must be https"),
  date: isoDate,
  quote: z.string().min(1),
  /** Sponsor, assignee or author group named in the source. */
  sponsor: z.string().min(1).optional(),
  /** Reviewer's note: what this source does and does not show (e.g. "programme discontinued 2019"). */
  note: z.string().optional(),
  /** True when the source tests a neighbouring cell (same target, different partner component): kept for context, it does not set `status`. */
  adjacent: z.boolean().optional(),
});
export type CombinationEvidence = z.infer<typeof CombinationEvidenceSchema>;

const ComponentValidationSchema = z.object({
  level: z.enum(COMPONENT_VALIDATION_LEVELS),
  /**
   * Corpus drug ids that establish the level. Empty when the level rests on a fetched source instead of a
   * corpus record (a component the corpus does not yet cover, such as the VHL E3 ligase); the `evidence`
   * array must then carry the row that establishes it, which a test enforces.
   */
  via: z.array(id).default([]),
});

export const CombinationIdeaSchema = z.object({
  id,
  format: z.enum(COMBINATION_FORMATS),
  /** Human name of the construct, e.g. "PSMA ADC with a topoisomerase-I payload". */
  name: z.string().min(1),
  /**
   * Components keyed by axis. Keys per format: adc -> target, payloadClass; radioligand -> target, isotope;
   * car-t -> target, costimulatoryDomain; bispecific -> targetA, targetB; degrader -> target, e3Ligase.
   * Values are corpus ids where one exists (targets, payload-class terms, cereblon, cd28) and stable kebab-case
   * keys otherwise (lutetium-177, actinium-225, yttrium-90, iodine-131, lead-212, 4-1bb, vhl).
   */
  components: z.record(z.string(), z.string().min(1)),
  targets: z.array(id).min(1),
  cancers: z.array(id).min(1),
  /** Two plain-English sentences; every claim names the corpus record it rests on in parentheses. */
  rationale: z.string().min(1),
  /** Why the pairing is or is not plausible on first principles (internalisation, tumour restriction, antigen homogeneity, ligase expression). */
  plausibilityNote: z.string().min(1),
  validation: z.object({ a: ComponentValidationSchema, b: ComponentValidationSchema }),
  /** Score out of 100 = burden (0-40) + validationA (0-15) + validationB (0-15) + plausibility (0-30). docs/OPEN-PIPELINE.md gives the formula. */
  score: z.object({
    total: z.number().int().min(0).max(100),
    burden: z.number().int().min(0).max(40),
    /** World deaths in the GLOBOCAN edition of public/globocan/countries.json (its `year`), summed over the distinct sites of `cancers`; the input to `burden`. */
    worldDeaths: z.number().int().min(0),
    validationA: z.number().int().min(0).max(15),
    validationB: z.number().int().min(0).max(15),
    plausibility: z.number().int().min(0).max(30),
  }),
  evidence: z.array(CombinationEvidenceSchema).default([]),
  status: z.enum(COMBINATION_STATUSES),
  /** What would need to be true for this to work: the caveat a reader should carry away. */
  caveat: z.string().min(1),
  /** Corpus drug ids that already occupy this cell but whose record lacks the field the decomposer needs (payload, ligase). */
  decomposerMissed: z.array(id).default([]),
  /** Every corpus id the rationale and plausibility note cite, so a test can check they resolve. */
  refs: z.array(id).default([]),
  /** The search that produced `evidence`: when it ran and the query strings, so anyone can repeat it. */
  searched: z.object({ on: isoDate, ctgov: z.array(z.string()), europepmc: z.array(z.string()), patents: z.array(z.string()) }),
  asOf: isoDate,
});
export type CombinationIdea = z.infer<typeof CombinationIdeaSchema>;
export type CombinationIdeaInput = z.input<typeof CombinationIdeaSchema>;
