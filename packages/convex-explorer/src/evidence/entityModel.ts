import type { ClaimFacets, ClaimSearchArgs, Entity, Fields, Json, Sort } from "../api";
import { label, object, text } from "../format";
import {
  countActiveProtocolSpecOnlyFilters,
  parseTrialSpecsParams,
  type TrialSpecsFilterState,
} from "./trialSpecsModel";

export interface EntityKindMeta {
  kind: string;
  slug: string;
  singular: string;
  plural: string;
  core?: boolean;
  blurb: string;
}

/** Ordered registry of all 21 corpus entity kinds + canonical URL route slugs. */
export const ENTITY_KINDS: readonly EntityKindMeta[] = [
  { kind: "trial", slug: "trials", singular: "Trial", plural: "Trials", core: true, blurb: "Landmark and current clinical studies, arms, enrollment and linked paper results." },
  { kind: "paper", slug: "papers", singular: "Paper", plural: "Papers", core: true, blurb: "Published clinical and translational studies with extracted result rows and full-text source verification." },
  { kind: "drug", slug: "drugs", singular: "Drug", plural: "Drugs", core: true, blurb: "Approved and pipeline treatments, conjugates, dosing, safety profiles and regulatory history." },
  { kind: "target", slug: "targets", singular: "Target", plural: "Targets", core: true, blurb: "Molecular targets, pathways, specificity classes, gene identifiers and cancer prevalence." },
  { kind: "cancer", slug: "cancers", singular: "Cancer", plural: "Cancers", core: true, blurb: "Disease records with standard of care, biomarkers, subtypes and linked clinical decisions." },
  { kind: "institution", slug: "institutions", singular: "Institution", plural: "Institutions", core: true, blurb: "Cancer centres, hospitals, universities and research consortia." },
  { kind: "company", slug: "companies", singular: "Company", plural: "Companies", blurb: "Developers, biotechs, diagnostics makers and cooperative trial groups." },
  { kind: "biomarker", slug: "biomarkers", singular: "Biomarker", plural: "Biomarkers", blurb: "Pathology and genomic readouts with approval thresholds and assays." },
  { kind: "technology", slug: "technologies", singular: "Technology", plural: "Technologies", blurb: "Therapeutic modalities, diagnostic platforms and clinical instruments." },
  { kind: "term", slug: "terms", singular: "Term", plural: "Terms", blurb: "Glossary concepts, endpoints and ADC payload chemistry records." },
  { kind: "person", slug: "people", singular: "Person", plural: "People", blurb: "Clinicians, investigators and scientists across the oncology corpus." },
  { kind: "protocol", slug: "protocols", singular: "Protocol", plural: "Protocols", blurb: "Step-by-step supportive and clinical care procedures." },
  { kind: "journal", slug: "journals", singular: "Journal", plural: "Journals", blurb: "Medical and scientific journals carrying key oncology studies." },
  { kind: "pathway", slug: "pathways", singular: "Pathway", plural: "Pathways", blurb: "Signalling pathways and biological mechanisms." },
  { kind: "pairing", slug: "pairings", singular: "Pairing", plural: "Pairings", blurb: "Therapeutic combinations, sequences and companion pairings." },
  { kind: "collection", slug: "collections", singular: "Collection", plural: "Collections", blurb: "Open registries, cohorts and public oncology datasets." },
  { kind: "idea", slug: "ideas", singular: "Idea", plural: "Ideas", blurb: "Hypotheses and research directions linked to bottlenecks." },
  { kind: "bottleneck", slug: "bottlenecks", singular: "Bottleneck", plural: "Bottlenecks", blurb: "Systemic constraints across oncology research and care." },
  { kind: "roadmap", slug: "roadmaps", singular: "Roadmap", plural: "Roadmaps", blurb: "Era-by-era progression and upcoming milestones." },
  { kind: "section", slug: "fronts", singular: "Front", plural: "Fronts", blurb: "Major fronts of oncology research." },
  { kind: "year", slug: "years", singular: "Year", plural: "Years", blurb: "Dated oncology milestones grouped year by year." },
];

export const CORE_ENTITY_KINDS = ENTITY_KINDS.filter(k => k.core);
export const SECONDARY_ENTITY_KINDS = ENTITY_KINDS.filter(k => !k.core);

export interface EntitySidebarGroup {
  id: "clinical" | "biology" | "literature" | "ecosystem";
  label: string;
  kinds: readonly string[];
}

/** Logical grouping of all 21 corpus entity kinds plus the cross-kind ADC Payloads lens for the directory sidebar. */
export const ENTITY_SIDEBAR_GROUPS: readonly EntitySidebarGroup[] = [
  {
    id: "clinical",
    label: "Core Clinical",
    kinds: ["trial", "drug", "cancer", "protocol", "pairing", "payloads"],
  },
  {
    id: "biology",
    label: "Biology & Tech",
    kinds: ["target", "biomarker", "pathway", "technology"],
  },
  {
    id: "literature",
    label: "Literature & Data",
    kinds: ["paper", "journal", "collection", "term"],
  },
  {
    id: "ecosystem",
    label: "Field & Direction",
    kinds: ["institution", "company", "person", "section", "roadmap", "bottleneck", "idea", "year"],
  },
];

const BY_KIND = new Map(ENTITY_KINDS.map(k => [k.kind, k]));
const BY_SLUG = new Map<string, EntityKindMeta>();
for (const meta of ENTITY_KINDS) {
  BY_SLUG.set(meta.slug, meta);
  BY_SLUG.set(meta.kind, meta);
}
// Accept static onco.cc aliases cleanly
BY_SLUG.set("key-papers", BY_KIND.get("paper")!);
BY_SLUG.set("sections", BY_KIND.get("section")!);

export function kindMeta(kindOrSlug: string): EntityKindMeta | undefined {
  const clean = kindOrSlug.trim().toLowerCase();
  return BY_KIND.get(clean) ?? BY_SLUG.get(clean);
}

/** Canonical URL route segment for an entity kind (e.g. "trial" -> "trials", "paper" -> "papers"). */
export function kindSlug(kind: string): string {
  return kindMeta(kind)?.slug ?? kind.trim().toLowerCase();
}

/** Canonical Convex kind name from a URL route segment (e.g. "trials" -> "trial"). */
export function kindFromSlug(slug: string): string {
  if (slug.trim().toLowerCase() === "payloads") return "payloads";
  return kindMeta(slug)?.kind ?? "";
}

export function kindLabel(kind: string, plural = false): string {
  if (kind === "payloads") return plural ? "ADC Payloads" : "ADC Payload";
  const m = kindMeta(kind);
  if (m) return plural ? m.plural : m.singular;
  return label(kind);
}

export const PHASE_OPTIONS: readonly { value: string; label: string; shortLabel?: string }[] = [
  { value: "3", label: "Phase 3" },
  { value: "2/3", label: "Phase 2/3" },
  { value: "2", label: "Phase 2" },
  { value: "1/2", label: "Phase 1/2" },
  { value: "1", label: "Phase 1" },
  { value: "4", label: "Phase 4" },
  { value: "platform", label: "Platform trial", shortLabel: "Platform" },
  { value: "observational", label: "Observational" },
];

export const PAPER_TYPE_OPTIONS: readonly { value: string; label: string; shortLabel?: string }[] = [
  { value: "rct", label: "Randomised trial", shortLabel: "RCT" },
  { value: "meta-analysis", label: "Meta-analysis" },
  { value: "guideline", label: "Guideline" },
  { value: "nonrandomized-trial", label: "Non-randomised trial", shortLabel: "Non-randomised" },
  { value: "real-world", label: "Real-world" },
  { value: "observational", label: "Observational" },
  { value: "translational", label: "Translational" },
  { value: "review", label: "Review" },
  { value: "basic", label: "Basic science", shortLabel: "Basic" },
  { value: "case-report", label: "Case report" },
];

export const STATUS_OPTIONS_BY_KIND: Record<string, readonly { value: string; label: string }[]> = {
  trial: [
    { value: "positive", label: "Positive" },
    { value: "negative", label: "Negative" },
    { value: "mixed", label: "Mixed" },
    { value: "recruiting", label: "Recruiting" },
    { value: "active", label: "Active" },
    { value: "completed", label: "Completed" },
    { value: "withdrawn", label: "Withdrawn" },
  ],
  drug: [
    { value: "approved", label: "Approved" },
    { value: "standard-of-care", label: "Standard of care" },
    { value: "established", label: "Established" },
    { value: "phase-3", label: "Phase 3" },
    { value: "phase-2", label: "Phase 2" },
    { value: "phase-1", label: "Phase 1" },
    { value: "preclinical", label: "Preclinical" },
    { value: "withdrawn", label: "Withdrawn" },
  ],
  technology: [
    { value: "standard-of-care", label: "Standard of care" },
    { value: "established", label: "Established" },
    { value: "approved", label: "Approved" },
    { value: "emerging", label: "Emerging" },
    { value: "phase-3", label: "Phase 3" },
    { value: "phase-2", label: "Phase 2" },
    { value: "phase-1", label: "Phase 1" },
    { value: "preclinical", label: "Preclinical" },
    { value: "negative", label: "Negative" },
  ],
};

export interface QuickSliceOption {
  facet: "phase" | "paperType" | "status" | "tag";
  value: string;
  label: string;
}

export interface KindDirectoryConfig {
  defaultSort: Sort;
  sortOptions: readonly { value: Sort; label: string }[];
  searchPlaceholder: string;
  columns: readonly [string, string];
  showResultToggles: boolean;
  quickSlices: readonly QuickSliceOption[];
  statusOptions: readonly { value: string; label: string }[];
  tagOptions: readonly { value: string; label: string }[];
  sliceLabel?: string;
}

const DEFAULT_EDGE_SORTS: readonly { value: Sort; label: string }[] = [
  { value: "edges", label: "Most connected" },
  { value: "name", label: "Name A–Z" },
];

const TRIAL_SORTS: readonly { value: Sort; label: string }[] = [
  { value: "results", label: "Most results" },
  { value: "edges", label: "Most connected" },
  { value: "conflicts", label: "Most conflicts" },
  { value: "name", label: "Name A–Z" },
];

const PAPER_SORTS: readonly { value: Sort; label: string }[] = [
  { value: "results", label: "Most results" },
  { value: "year", label: "Newest year" },
  { value: "conflicts", label: "Most conflicts" },
  { value: "edges", label: "Most connected" },
  { value: "name", label: "Title A–Z" },
];

const YEAR_SORTS: readonly { value: Sort; label: string }[] = [
  { value: "year", label: "Newest year" },
  { value: "edges", label: "Most milestones" },
  { value: "name", label: "Chronological A–Z" },
];

const TAG_SLICES_BY_KIND: Record<string, readonly { value: string; label: string }[]> = {
  drug: [
    { value: "generic", label: "Generic" },
    { value: "who-essential", label: "WHO Essential" },
    { value: "nci-list", label: "NCI list" },
    { value: "pipeline", label: "Pipeline" },
    { value: "supportive", label: "Supportive" },
    { value: "frontier", label: "Frontier" },
  ],
  cancer: [
    { value: "rare", label: "Rare cancers" },
    { value: "paediatric", label: "Paediatric" },
    { value: "haematologic", label: "Haematologic" },
    { value: "breast", label: "Breast" },
    { value: "lung", label: "Lung" },
    { value: "gastrointestinal", label: "Gastrointestinal" },
    { value: "cns", label: "CNS & brain" },
    { value: "subtype-page", label: "Subtypes" },
  ],
  target: [
    { value: "adc-target", label: "ADC targets" },
    { value: "car-t-target", label: "CAR-T targets" },
    { value: "t-cell-engager-target", label: "T-cell engagers" },
    { value: "immune-marker", label: "Immune markers" },
    { value: "checkpoint-map", label: "Checkpoints" },
    { value: "kinase", label: "Kinases" },
    { value: "driver", label: "Drivers" },
    { value: "epigenetic", label: "Epigenetic" },
    { value: "pet-target", label: "PET targets" },
  ],
  biomarker: [
    { value: "surface-antigen", label: "Surface antigens" },
    { value: "resistance", label: "Resistance" },
    { value: "fusion", label: "Fusions" },
    { value: "her2", label: "HER2" },
    { value: "egfr", label: "EGFR" },
    { value: "pd-l1", label: "PD-L1" },
    { value: "lymphoma", label: "Lymphoma" },
    { value: "no-threshold", label: "No threshold" },
    { value: "no-approval", label: "No approval" },
  ],
  technology: [
    { value: "precision", label: "Precision" },
    { value: "supportive-care", label: "Supportive care" },
    { value: "complementary", label: "Complementary" },
    { value: "survivorship", label: "Survivorship" },
    { value: "frontier", label: "Frontier" },
    { value: "foundation-model", label: "Foundation models" },
    { value: "evidence:strong", label: "Strong evidence" },
    { value: "evidence:moderate", label: "Moderate evidence" },
    { value: "evidence:insufficient", label: "Insufficient evidence" },
    { value: "evidence:harm", label: "Evidence of harm" },
  ],
  institution: [
    { value: "oeci-comprehensive-cancer-centre", label: "OECI Comprehensive" },
    { value: "oeci-accredited", label: "OECI Accredited" },
    { value: "transplant", label: "Transplant" },
    { value: "paediatric", label: "Paediatric" },
    { value: "professional-society", label: "Societies" },
    { value: "charity", label: "Charities" },
    { value: "research-funding", label: "Research funders" },
    { value: "uk", label: "UK" },
  ],
  company: [
    { value: "drug-maker", label: "Drug makers" },
    { value: "cooperative-group", label: "Cooperative groups" },
    { value: "ctgov-sponsor", label: "Trial sponsors" },
    { value: "supporting", label: "Supporting" },
    { value: "vc", label: "Venture" },
    { value: "yc", label: "YC" },
  ],
  person: [
    { value: "clinician-scientist", label: "Clinician-scientists" },
    { value: "trialist", label: "Trialists" },
    { value: "leadership", label: "Leadership" },
    { value: "immunotherapy", label: "Immunotherapy" },
    { value: "radiotherapy", label: "Radiotherapy" },
    { value: "breast", label: "Breast" },
    { value: "pioneer", label: "Pioneers" },
    { value: "patient", label: "Patient voices" },
  ],
  protocol: [
    { value: "supportive-care", label: "Supportive care" },
    { value: "acute-oncology", label: "Acute oncology" },
    { value: "irae", label: "irAEs" },
    { value: "oncological-emergency", label: "Emergencies" },
    { value: "cell-therapy", label: "Cell therapy" },
    { value: "car-t", label: "CAR-T" },
    { value: "paediatric", label: "Paediatric" },
    { value: "survivorship", label: "Survivorship" },
    { value: "cardio-oncology", label: "Cardio-oncology" },
  ],
  collection: [
    { value: "free", label: "Free access" },
    { value: "data", label: "Open data" },
    { value: "source", label: "Primary sources" },
    { value: "patient-org", label: "Patient orgs" },
    { value: "patient-programme", label: "Patient programmes" },
    { value: "helpline", label: "Helplines" },
    { value: "congress", label: "Congresses" },
    { value: "news", label: "News" },
  ],
  term: [
    { value: "precision", label: "Precision" },
    { value: "rare-disease", label: "Rare disease" },
    { value: "screening-programme", label: "Screening" },
    { value: "cansim-terms", label: "CanSim AI" },
    { value: "survivorship", label: "Survivorship" },
    { value: "law", label: "Law & policy" },
  ],
  pathway: [
    { value: "mechanism", label: "Mechanisms" },
    { value: "mechanics-atlas", label: "Mechanics atlas" },
  ],
  idea: [
    { value: "protocol-upgrade", label: "Protocol upgrades" },
    { value: "upgrade:proven-unevenly-used", label: "Proven, unevenly used" },
    { value: "upgrade:promising", label: "Promising" },
    { value: "evidence:strong", label: "Strong evidence" },
    { value: "evidence:moderate", label: "Moderate evidence" },
    { value: "upgrade:untested", label: "Untested" },
  ],
  bottleneck: [
    { value: "open-problem", label: "Open problems" },
    { value: "survivorship", label: "Survivorship" },
    { value: "rejuvenation", label: "Rejuvenation" },
  ],
};

const SLICE_LABELS_BY_KIND: Record<string, string> = {
  cancer: "Category",
  target: "Target class",
  biomarker: "Focus",
  institution: "Designation",
  company: "Role",
  person: "Specialty",
  protocol: "Clinical domain",
  collection: "Resource type",
  term: "Topic",
  pathway: "Atlas",
  idea: "Maturity & evidence",
  bottleneck: "Theme",
};

const SEARCH_PLACEHOLDERS: Record<string, string> = {
  trial: "Search trials by name, acronym, NCT ID, or drug…",
  paper: "Search papers by title, PMID, DOI, journal, or author…",
  drug: "Search drugs by generic name, brand, modality, or target…",
  cancer: "Search cancers by tumour type, subtype, or site…",
  target: "Search targets by gene symbol, antigen, or pathway…",
  biomarker: "Search biomarkers by assay, mutation, or threshold…",
  institution: "Search cancer centres, hospitals, and consortia…",
  company: "Search developers, biotechs, and cooperative groups…",
  technology: "Search modalities, devices, diagnostics, and supportive tools…",
  term: "Search glossary concepts, endpoints, and chemistry terms…",
  person: "Search clinicians, investigators, and researchers…",
  protocol: "Search care procedures, toxicities, and protocols…",
  journal: "Search oncology and medical journals…",
  pathway: "Search signalling pathways and biological mechanisms…",
  pairing: "Search drug combinations and companion pairings…",
  collection: "Search registries, open datasets, and patient resources…",
  idea: "Search research hypotheses and protocol upgrades…",
  bottleneck: "Search systemic constraints in oncology care and research…",
  roadmap: "Search technology and clinical roadmaps…",
  section: "Search major fronts of oncology research…",
  year: "Search oncology milestones by year or discovery…",
};

const COLUMNS_BY_KIND: Record<string, readonly [string, string]> = {
  trial: ["Trial & design summary", "Extracted results"],
  paper: ["Paper & clinical takeaway", "Extracted evidence"],
  drug: ["Drug & clinical profile", "Status & graph"],
  cancer: ["Cancer & disease summary", "Graph connections"],
  target: ["Target & biology summary", "Graph connections"],
  biomarker: ["Biomarker & readout", "Graph connections"],
  institution: ["Institution & focus", "Graph connections"],
  company: ["Company & role", "Graph connections"],
  technology: ["Technology & modality", "Status & graph"],
  term: ["Glossary record & definition", "Graph connections"],
  person: ["Investigator & contribution", "Graph connections"],
  protocol: ["Care protocol & scope", "Graph connections"],
  journal: ["Journal & coverage", "Graph connections"],
  pathway: ["Pathway & mechanism", "Graph connections"],
  pairing: ["Combination & rationale", "Graph connections"],
  collection: ["Dataset, registry or resource", "Graph connections"],
  idea: ["Hypothesis & clinical question", "Graph connections"],
  bottleneck: ["Bottleneck & systemic impact", "Graph connections"],
  roadmap: ["Roadmap & milestones", "Graph connections"],
  section: ["Research front & scope", "Graph connections"],
  year: ["Year & oncology milestones", "Graph connections"],
};

export function kindDirectoryConfig(kind: string): KindDirectoryConfig {
  const statusOptions = STATUS_OPTIONS_BY_KIND[kind] ?? [];
  const tagOptions = TAG_SLICES_BY_KIND[kind] ?? [];
  const columns = COLUMNS_BY_KIND[kind] ?? (["Record & plain-English summary", "Graph coverage"] as const);
  const searchPlaceholder =
    SEARCH_PLACEHOLDERS[kind] ?? "Search across all 21 kinds by keyword, PMID, NCT, or ID…";

  if (kind === "trial") {
    return {
      defaultSort: "results",
      sortOptions: TRIAL_SORTS,
      searchPlaceholder,
      columns,
      showResultToggles: true,
      sliceLabel: "Phase",
      quickSlices: PHASE_OPTIONS.map(p => ({
        facet: "phase",
        value: p.value,
        label: p.shortLabel ?? p.label,
      })),
      statusOptions,
      tagOptions: [],
    };
  }

  if (kind === "paper") {
    return {
      defaultSort: "results",
      sortOptions: PAPER_SORTS,
      searchPlaceholder,
      columns,
      showResultToggles: true,
      sliceLabel: "Study type",
      quickSlices: PAPER_TYPE_OPTIONS.map(p => ({
        facet: "paperType",
        value: p.value,
        label: p.shortLabel ?? p.label,
      })),
      statusOptions: [],
      tagOptions: [],
    };
  }

  if (kind === "drug" || kind === "technology") {
    return {
      defaultSort: "edges",
      sortOptions: DEFAULT_EDGE_SORTS,
      searchPlaceholder,
      columns,
      showResultToggles: false,
      sliceLabel: kind === "drug" ? "Regulatory status" : "Maturity",
      quickSlices: statusOptions.map(s => ({
        facet: "status",
        value: s.value,
        label: s.label,
      })),
      statusOptions,
      tagOptions,
    };
  }

  if (kind === "year") {
    return {
      defaultSort: "year",
      sortOptions: YEAR_SORTS,
      searchPlaceholder,
      columns,
      showResultToggles: false,
      quickSlices: [],
      statusOptions: [],
      tagOptions: [],
    };
  }

  if (!kind) {
    return {
      defaultSort: "results",
      sortOptions: [
        { value: "results", label: "Most results" },
        { value: "edges", label: "Most connected" },
        { value: "conflicts", label: "Most conflicts" },
        { value: "name", label: "Name A–Z" },
      ],
      searchPlaceholder,
      columns: ["Record & plain-English summary", "Evidence & graph"],
      showResultToggles: true,
      quickSlices: [],
      statusOptions: [],
      tagOptions: [],
    };
  }

  return {
    defaultSort: "edges",
    sortOptions: DEFAULT_EDGE_SORTS,
    searchPlaceholder,
    columns,
    showResultToggles: false,
    sliceLabel: tagOptions.length ? (SLICE_LABELS_BY_KIND[kind] ?? "Focus") : undefined,
    quickSlices: tagOptions.map(t => ({
      facet: "tag",
      value: t.value,
      label: t.label,
    })),
    statusOptions,
    tagOptions,
  };
}

const INTERNAL_TAG_EXACT = new Set([
  "ctgov-ingest",
  "europepmc-ingest",
  "gap-fill",
  "wave4",
  "wave5-target",
  "wave5-sponsor",
  "machines-wave",
  "machines-wave2",
  "machines-wave3",
  "subtype-page",
  "subtype-drugs-wave",
  "cancer-genes-wave",
  "devices-gaps-2026-11",
  "chembl-universe",
  "chembl-gap",
  "fcct-directory",
  "registry-only",
  "nci-coverage",
  "pipeline-gap-target",
  "radiation-wave5",
  "spike",
  "test",
  "reasoning-pilot",
  "fulltext-parent-trial",
  "soc-trials",
  "subtype-trials",
]);

const TAG_LABELS: Record<string, string> = {
  "adc-target": "ADC target",
  "car-t-target": "CAR-T target",
  "t-cell-engager-target": "T-cell engager",
  "pet-target": "PET target",
  "immune-marker": "Immune marker",
  "checkpoint-map": "Checkpoint",
  "surface-antigen": "Surface antigen",
  "no-threshold": "No threshold",
  "no-approval": "No approval",
  "nci-list": "NCI list",
  "who-essential": "WHO Essential",
  epigenetic: "Epigenetic",
  precision: "Precision",
  pioneer: "Pioneer",
  "oeci-comprehensive-cancer-centre": "OECI Comprehensive",
  "oeci-accredited": "OECI Accredited",
  "oeci-cancer-centre": "OECI Centre",
  "oeci-representative": "OECI Rep",
  "ctgov-sponsor": "Trial sponsor",
  "cooperative-group": "Cooperative group",
  "drug-maker": "Drug maker",
  "patient-org": "Patient org",
  "patient-programme": "Patient programme",
  "cansim-terms": "CanSim AI",
  "screening-programme": "Screening",
  "mechanics-atlas": "Mechanics atlas",
  "protocol-upgrade": "Protocol upgrade",
  "open-problem": "Open problem",
  "acute-oncology": "Acute oncology",
  "oncological-emergency": "Emergency",
  "cardio-oncology": "Cardio-oncology",
  "supportive-care": "Supportive care",
  "cell-therapy": "Cell therapy",
  "foundation-model": "Foundation model",
  "evidence:strong": "Strong evidence",
  "evidence:moderate": "Moderate evidence",
  "evidence:insufficient": "Insufficient evidence",
  "evidence:harm": "Evidence of harm",
  "upgrade:proven-unevenly-used": "Proven, unevenly used",
  "upgrade:promising": "Promising",
  "upgrade:untested": "Untested",
  irae: "irAE",
  "car-t": "CAR-T",
  her2: "HER2",
  egfr: "EGFR",
  "pd-l1": "PD-L1",
  tnbc: "TNBC",
  gi: "GI",
  gu: "GU",
  gyn: "GYN",
  ent: "ENT",
  hpb: "HPB",
  cns: "CNS",
  aml: "AML",
  cll: "CLL",
  cml: "CML",
  dlbcl: "DLBCL",
  nsclc: "NSCLC",
  sclc: "SCLC",
  hcc: "HCC",
  rcc: "RCC",
  crc: "CRC",
  mrd: "MRD",
  ctdna: "ctDNA",
  brca: "BRCA",
  kras: "KRAS",
  braf: "BRAF",
  alk: "ALK",
  ntrk: "NTRK",
  fgfr: "FGFR",
  bcma: "BCMA",
  uk: "UK",
  us: "US",
  nhs: "NHS",
  vc: "VC",
  yc: "YC",
};

export function formatTagLabel(tag: string): string {
  if (TAG_LABELS[tag]) return TAG_LABELS[tag]!;
  return label(tag.replace(/:/g, " · "));
}

/** Return clean, domain-meaningful tags for an entity row (stripping internal ingestion bookkeeping tags). */
export function displayEntityTags(tags: readonly string[] | undefined, kind: string, max = 3): string[] {
  if (!tags?.length) return [];
  const out: string[] = [];
  for (const raw of tags) {
    const t = raw.trim();
    if (!t || t === kind || INTERNAL_TAG_EXACT.has(t) || t.endsWith("-evidence")) continue;
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

export function statusTone(status?: string): "positive" | "negative" | "active" | "neutral" {
  if (!status) return "neutral";
  const s = status.toLowerCase();
  if (s === "approved" || s === "standard-of-care" || s === "positive" || s === "established") return "positive";
  if (s === "negative" || s === "withdrawn") return "negative";
  if (s === "recruiting" || s === "active" || s === "emerging" || s.startsWith("phase-")) return "active";
  return "neutral";
}

export function phaseDisplay(phase?: string): string {
  if (!phase) return "";
  return PHASE_OPTIONS.find(p => p.value === phase)?.label ?? `Phase ${phase}`;
}

export function paperTypeDisplay(paperType?: string): string {
  if (!paperType) return "";
  return PAPER_TYPE_OPTIONS.find(p => p.value === paperType)?.label ?? label(paperType);
}

export type SidebarTab = "filters" | "types";

export function parseSidebarTab(raw: string | null): SidebarTab | undefined {
  if (raw === "filters" || raw === "types") return raw;
  return undefined;
}

export function resolveEntitiesSidebarTab(
  explicit: SidebarTab | undefined,
  opts: { hasFiltersPanel: boolean; activeFilterCount: number; explicitKind: boolean },
): SidebarTab {
  if (explicit) return explicit;
  if (opts.activeFilterCount > 0) return "filters";
  if (opts.explicitKind && opts.hasFiltersPanel) return "filters";
  return "types";
}

export interface EntitiesQueryState {
  q: string;
  sort?: Sort;
  fullText: boolean;
  hasResults: boolean;
  conflicts: boolean;
  phase: string;
  paperType: string;
  status: string;
  tag: string;
  payloadClass: string;
  trialSpec?: TrialSpecsFilterState;
  sidebar?: SidebarTab;
  cursor: string;
  tab: string;
  pmid: string;
}

export function countActiveEntityFilters(state: EntitiesQueryState, kind: string): number {
  if (kind === "payloads") return state.payloadClass ? 1 : 0;
  const base =
    (state.fullText ? 1 : 0) +
    (state.hasResults ? 1 : 0) +
    (state.conflicts ? 1 : 0) +
    (state.phase ? 1 : 0) +
    (state.paperType ? 1 : 0) +
    (state.status ? 1 : 0) +
    (state.tag ? 1 : 0);
  if (kind === "trial" && state.trialSpec) {
    return base + countActiveProtocolSpecOnlyFilters(state.trialSpec);
  }
  return base;
}

export function parseEntitiesParams(params: URLSearchParams): EntitiesQueryState {
  const sortRaw = params.get("sort");
  const sort: Sort | undefined =
    sortRaw === "name" ||
    sortRaw === "results" ||
    sortRaw === "conflicts" ||
    sortRaw === "year" ||
    sortRaw === "edges"
      ? sortRaw
      : undefined;
  const payloadClassRaw = params.get("class") ?? "";
  const payloadClass =
    payloadClassRaw === "top1" || payloadClassRaw === "tubulin" || payloadClassRaw === "dna" ? payloadClassRaw : "";
  return {
    q: params.get("q") ?? "",
    sort,
    fullText: params.get("full") === "1",
    hasResults: params.get("results") === "1",
    conflicts: params.get("conflicts") === "1",
    phase: params.get("phase") ?? "",
    paperType: params.get("paperType") ?? "",
    status: params.get("status") ?? "",
    tag: params.get("tag") ?? "",
    payloadClass,
    trialSpec: parseTrialSpecsParams(params),
    sidebar: parseSidebarTab(params.get("sidebar")),
    cursor: params.get("cursor") ?? "",
    tab: params.get("tab") ?? "",
    pmid: params.get("pmid") ?? "",
  };
}

/** Well-known payload family IDs mapped to their corresponding `term` entity IDs in Convex. */
export const PAYLOAD_FAMILY_TERMS: readonly {
  familyId: string;
  termId: string;
  label: string;
  payloadClass: string;
  exampleDrugs: string[];
}[] = [
  { familyId: "dxd", termId: "dxd", label: "DXd (deruxtecan)", payloadClass: "Topoisomerase-I inhibitor", exampleDrugs: ["trastuzumab-deruxtecan", "datopotamab-deruxtecan", "patritumab-deruxtecan"] },
  { familyId: "sn-38", termId: "sn-38", label: "SN-38", payloadClass: "Topoisomerase-I inhibitor", exampleDrugs: ["sacituzumab-govitecan"] },
  { familyId: "exatecan", termId: "exatecan", label: "Exatecan", payloadClass: "Topoisomerase-I inhibitor", exampleDrugs: [] },
  { familyId: "mmae", termId: "mmae", label: "MMAE (vedotin)", payloadClass: "Tubulin inhibitor", exampleDrugs: ["enfortumab-vedotin", "brentuximab-vedotin", "polatuzumab-vedotin", "tisotumab-vedotin", "disitamab-vedotin"] },
  { familyId: "mmaf", termId: "mmaf", label: "MMAF (mafodotin)", payloadClass: "Tubulin inhibitor", exampleDrugs: ["belantamab-mafodotin"] },
  { familyId: "dm1", termId: "dm1", label: "DM1 (emtansine)", payloadClass: "Tubulin inhibitor", exampleDrugs: ["trastuzumab-emtansine"] },
  { familyId: "dm4", termId: "dm4", label: "DM4 (soravtansine)", payloadClass: "Tubulin inhibitor", exampleDrugs: ["mirvetuximab-soravtansine"] },
  { familyId: "pbd-dimer", termId: "pbd-dimer", label: "PBD dimer (tesirine)", payloadClass: "DNA crosslinker", exampleDrugs: ["loncastuximab-tesirine"] },
  { familyId: "calicheamicin", termId: "calicheamicin", label: "Calicheamicin", payloadClass: "DNA cleaver", exampleDrugs: ["gemtuzumab-ozogamicin", "inotuzumab-ozogamicin"] },
];

export function matchPayloadFamily(raw?: string): { familyId: string; termId: string; label: string } | null {
  if (!raw) return null;
  const s = raw.toLowerCase();
  if (/\bdxd\b|deruxtecan|maaa-1181/.test(s)) return PAYLOAD_FAMILY_TERMS[0]!;
  if (/sn-?38|govitecan/.test(s)) return PAYLOAD_FAMILY_TERMS[1]!;
  if (/exatecan/.test(s)) return PAYLOAD_FAMILY_TERMS[2]!;
  if (/\bmmae\b|vedotin/.test(s)) return PAYLOAD_FAMILY_TERMS[3]!;
  if (/\bmmaf\b|mafodotin/.test(s)) return PAYLOAD_FAMILY_TERMS[4]!;
  if (/\bdm1\b|emtansine|mertansine/.test(s)) return PAYLOAD_FAMILY_TERMS[5]!;
  if (/\bdm4\b|soravtansine|ravtansine/.test(s)) return PAYLOAD_FAMILY_TERMS[6]!;
  if (/\bpbd\b|sg3199|tesirine/.test(s)) return PAYLOAD_FAMILY_TERMS[7]!;
  if (/calicheamicin|ozogamicin/.test(s)) return PAYLOAD_FAMILY_TERMS[8]!;
  return null;
}

/** Explicit subtype/alias overrides for cancer records whose claims live under a parent cancer + subtype facet. */
const CANCER_SUBTYPE_CLAIMS_MAP: Record<string, { cancer: string; subtype?: string }> = {
  tnbc: { cancer: "breast-cancer", subtype: "triple-negative" },
  "triple-negative-breast-cancer": { cancer: "breast-cancer", subtype: "triple-negative" },
  "breast-hr-positive": { cancer: "breast-cancer", subtype: "hr-positive-her2-negative" },
  "breast-her2-positive": { cancer: "breast-cancer", subtype: "her2-positive" },
  "her2-low-metastatic-breast-cancer": { cancer: "breast-cancer" },
  breast: { cancer: "breast-cancer" },
};

/** Facet option caps from explorer-sync.ts; a list shorter than its cap is exhaustive. */
const FACET_CAPS = {
  drugs: 500,
  targets: 250,
  payloads: 30,
} as const;

export function claimFilterForEntity(
  entity: Entity,
  payload: Fields,
  linkedPmids: string[],
  facets?: ClaimFacets | null,
): {
  queryArgs: ClaimSearchArgs;
  ledgerParams: Record<string, string | undefined>;
  label: string;
  /** Exact claim count already known from overview.stats.claimFacets (avoids SSR/overview searchClaims I/O). */
  knownTotal?: number;
} | null {
  if (entity.kind === "paper") {
    if (entity.pmid) {
      return {
        queryArgs: { paperId: entity.entityId, limit: 40 },
        ledgerParams: { q: entity.pmid },
        label: "Claims citing this paper",
      };
    }
    return {
      queryArgs: { paperId: entity.entityId, limit: 40 },
      ledgerParams: { q: entity.name.slice(0, 48) },
      label: "Claims citing this paper",
    };
  }
  if (entity.kind === "trial") {
    if (linkedPmids.length > 0) {
      return {
        queryArgs: { pmids: linkedPmids.slice(0, 8), limit: 40 },
        ledgerParams: { q: entity.name },
        label: "Claims from linked trial papers",
      };
    }
    // Trials without linked papers have no indexed paper-backed claims; avoid full-corpus free-text scans on SSR.
    return null;
  }
  if (entity.kind === "drug") {
    const drugFacets = facets?.drugs;
    if (drugFacets && drugFacets.length > 0) {
      const hit = drugFacets.find(d => d.value === entity.entityId);
      if (hit) {
        return {
          queryArgs: { drug: entity.entityId, limit: 40 },
          ledgerParams: { drug: entity.entityId },
          label: "Claims citing this drug",
          knownTotal: hit.count,
        };
      }
      if (drugFacets.length < FACET_CAPS.drugs) return null;
    }
    return {
      queryArgs: { drug: entity.entityId, limit: 40 },
      ledgerParams: { drug: entity.entityId },
      label: "Claims citing this drug",
    };
  }
  if (entity.kind === "target") {
    const targetFacets = facets?.targets;
    if (targetFacets && targetFacets.length > 0) {
      const hit = targetFacets.find(t => t.value === entity.entityId);
      if (hit) {
        return {
          queryArgs: { target: entity.entityId, limit: 40 },
          ledgerParams: { target: entity.entityId },
          label: "Claims for this target",
          knownTotal: hit.count,
        };
      }
      if (targetFacets.length < FACET_CAPS.targets) return null;
    }
    return {
      queryArgs: { target: entity.entityId, limit: 40 },
      ledgerParams: { target: entity.entityId },
      label: "Claims for this target",
    };
  }
  if (entity.kind === "cancer") {
    const cancerByVal = new Map((facets?.cancers ?? []).map(c => [c.value, c.count]));
    // Prefer an exact live facet match first (e.g. nsclc, prostate, colorectal, dlbcl, cll, multiple-myeloma).
    if (cancerByVal.has(entity.entityId)) {
      return {
        queryArgs: { cancer: entity.entityId, limit: 40 },
        ledgerParams: { cancer: entity.entityId },
        label: "Claims for this cancer",
        knownTotal: cancerByVal.get(entity.entityId),
      };
    }
    const mapped = CANCER_SUBTYPE_CLAIMS_MAP[entity.entityId];
    if (mapped) {
      // Subtype facets are global across cancers (e.g. her2-positive spans breast and gastric),
      // so only use knownTotal when the alias maps to a pure cancer without a subtype filter.
      const knownTotal = mapped.subtype ? undefined : cancerByVal.get(mapped.cancer);
      return {
        queryArgs: { cancer: mapped.cancer, subtype: mapped.subtype, limit: 40 },
        ledgerParams: { cancer: mapped.cancer, subtype: mapped.subtype },
        label: "Claims for this cancer",
        ...(knownTotal !== undefined ? { knownTotal } : {}),
      };
    }
    const parent = text(payload.parent);
    const candidate = cancerByVal.has(`${entity.entityId}-cancer`)
      ? `${entity.entityId}-cancer`
      : parent && cancerByVal.has(parent)
        ? parent
        : parent && cancerByVal.has(`${parent}-cancer`)
          ? `${parent}-cancer`
          : "";
    if (candidate) {
      return {
        queryArgs: { cancer: candidate, limit: 40 },
        ledgerParams: { cancer: candidate },
        label: "Claims for this cancer",
        knownTotal: cancerByVal.get(candidate),
      };
    }
    return null;
  }
  if (entity.kind === "term") {
    const pf = PAYLOAD_FAMILY_TERMS.find(p => p.termId === entity.entityId || p.familyId === entity.entityId);
    if (pf) {
      const payloadFacets = facets?.payloads;
      if (payloadFacets && payloadFacets.length > 0) {
        const hit = payloadFacets.find(p => p.value === pf.familyId);
        if (hit) {
          return {
            queryArgs: { payload: pf.familyId, limit: 40 },
            ledgerParams: { payload: pf.familyId },
            label: `Claims for ${pf.label} payload`,
            knownTotal: hit.count,
          };
        }
        if (payloadFacets.length < FACET_CAPS.payloads) return null;
      }
      return {
        queryArgs: { payload: pf.familyId, limit: 40 },
        ledgerParams: { payload: pf.familyId },
        label: `Claims for ${pf.label} payload`,
      };
    }
  }
  return null;
}

/** Parse numeric midpoint 0–100 from a prevalence string like "55-65", ">90", "<5", or number. */
export function prevalenceMidpoint(pct: Json | undefined): number | null {
  if (typeof pct === "number" && Number.isFinite(pct)) return Math.max(0, Math.min(100, pct));
  if (typeof pct !== "string") return null;
  const s = pct.trim();
  if (!s || /^n\/?a$/i.test(s)) return null;
  const range = s.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
  if (range) return (parseFloat(range[1]!) + parseFloat(range[2]!)) / 2;
  const gt = s.match(/^[>≥]\s*(\d+(?:\.\d+)?)/);
  if (gt) return Math.min(100, parseFloat(gt[1]!) + 3);
  const lt = s.match(/^[<≤]\s*(\d+(?:\.\d+)?)/);
  if (lt) return Math.max(2, parseFloat(lt[1]!) / 2);
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null;
}

export function stringList(v: Json | undefined): string[] {
  if (!Array.isArray(v)) return [];
  return v.map(item => (typeof item === "string" ? item : text(item))).filter(Boolean);
}

export function objectList(v: Json | undefined): Fields[] {
  if (!Array.isArray(v)) return [];
  return v.map(object).filter(o => Object.keys(o).length > 0);
}

export function externalUrlLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("pubmed")) return "PubMed";
    if (host.includes("pmc")) return "PMC";
    if (host.includes("clinicaltrials.gov")) return "ClinicalTrials.gov";
    if (host.includes("dailymed")) return "DailyMed label";
    if (host.includes("fda.gov")) return "FDA";
    if (host.includes("cbioportal")) return "cBioPortal";
    if (host.includes("nature.com")) return "Nature";
    if (host.includes("doi.org")) return "DOI";
    return host;
  } catch {
    return "Source";
  }
}

export function safeExternalHref(url: string): string | null {
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : null;
}

export function externalLinksForEntity(entity: Entity, payload: Fields): { label: string; href: string }[] {
  const out: { label: string; href: string }[] = [];
  const seen = new Set<string>();
  const add = (lbl: string, href?: string | null) => {
    if (!href || seen.has(href)) return;
    seen.add(href);
    out.push({ label: lbl, href });
  };
  if (entity.pmid) add(`PubMed ${entity.pmid}`, `https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(entity.pmid)}/`);
  if (entity.doi) {
    add("DOI", `https://doi.org/${encodeURI(entity.doi).replaceAll("#", "%23").replaceAll("?", "%3F")}`);
  }
  const nct = entity.nctId || text(payload.nct);
  if (/^NCT\d+$/i.test(nct)) add(nct.toUpperCase(), `https://clinicaltrials.gov/study/${nct.toUpperCase()}`);
  const website = safeExternalHref(text(payload.website) || text(payload.url));
  if (website) add(externalUrlLabel(website), website);
  const wiki = safeExternalHref(text(payload.wikipedia));
  if (wiki) add("Wikipedia", wiki);
  return out;
}
