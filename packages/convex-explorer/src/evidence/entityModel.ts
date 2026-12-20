import type { ClaimFacets, ClaimSearchArgs, Entity, Fields, Json, Sort } from "../api";
import { label, object, text } from "../format";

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
  if (kind === "payloads") return plural ? "Payloads" : "Payload";
  const m = kindMeta(kind);
  if (m) return plural ? m.plural : m.singular;
  return label(kind);
}

export const PHASE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: "3", label: "Phase 3" },
  { value: "2/3", label: "Phase 2/3" },
  { value: "2", label: "Phase 2" },
  { value: "1/2", label: "Phase 1/2" },
  { value: "1", label: "Phase 1" },
  { value: "4", label: "Phase 4" },
  { value: "platform", label: "Platform trial" },
  { value: "observational", label: "Observational" },
];

export const PAPER_TYPE_OPTIONS: readonly { value: string; label: string }[] = [
  { value: "rct", label: "Randomised trial" },
  { value: "nonrandomized-trial", label: "Non-randomised trial" },
  { value: "meta-analysis", label: "Meta-analysis" },
  { value: "observational", label: "Observational" },
  { value: "real-world", label: "Real-world" },
  { value: "translational", label: "Translational" },
  { value: "guideline", label: "Guideline" },
  { value: "review", label: "Review" },
  { value: "basic", label: "Basic science" },
];

export const STATUS_OPTIONS_BY_KIND: Record<string, readonly { value: string; label: string }[]> = {
  trial: [
    { value: "positive", label: "Positive" },
    { value: "negative", label: "Negative" },
    { value: "mixed", label: "Mixed" },
    { value: "recruiting", label: "Recruiting" },
    { value: "active", label: "Active" },
    { value: "completed", label: "Completed" },
  ],
  drug: [
    { value: "approved", label: "Approved" },
    { value: "phase-3", label: "Phase 3" },
    { value: "phase-2", label: "Phase 2" },
    { value: "phase-1", label: "Phase 1" },
    { value: "preclinical", label: "Preclinical" },
    { value: "withdrawn", label: "Withdrawn" },
  ],
};

export function phaseDisplay(phase?: string): string {
  if (!phase) return "";
  return PHASE_OPTIONS.find(p => p.value === phase)?.label ?? `Phase ${phase}`;
}

export function paperTypeDisplay(paperType?: string): string {
  if (!paperType) return "";
  return PAPER_TYPE_OPTIONS.find(p => p.value === paperType)?.label ?? label(paperType);
}

export interface EntitiesQueryState {
  q: string;
  sort?: Sort;
  fullText: boolean;
  conflicts: boolean;
  phase: string;
  paperType: string;
  status: string;
  cursor: string;
  tab: string;
  pmid: string;
}

export function parseEntitiesParams(params: URLSearchParams): EntitiesQueryState {
  const sortRaw = params.get("sort");
  const sort: Sort | undefined =
    sortRaw === "name" || sortRaw === "results" || sortRaw === "conflicts" || sortRaw === "year"
      ? sortRaw
      : undefined;
  return {
    q: params.get("q") ?? "",
    sort,
    fullText: params.get("full") === "1",
    conflicts: params.get("conflicts") === "1",
    phase: params.get("phase") ?? "",
    paperType: params.get("paperType") ?? "",
    status: params.get("status") ?? "",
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

/** Map a cancer entity ID to the structured `searchClaims` filter args & `/evidence` params. */
const CANCER_SUBTYPE_CLAIMS_MAP: Record<string, { cancer: string; subtype?: string }> = {
  tnbc: { cancer: "breast-cancer", subtype: "triple-negative" },
  "triple-negative-breast-cancer": { cancer: "breast-cancer", subtype: "triple-negative" },
  "breast-hr-positive": { cancer: "breast-cancer", subtype: "hr-positive-her2-negative" },
  "breast-her2-positive": { cancer: "breast-cancer", subtype: "her2-positive" },
  "her2-low-metastatic-breast-cancer": { cancer: "breast-cancer" },
  breast: { cancer: "breast-cancer" },
  nsclc: { cancer: "lung-cancer" },
  sclc: { cancer: "lung-cancer" },
  colorectal: { cancer: "colorectal-cancer" },
  prostate: { cancer: "prostate-cancer" },
  ovarian: { cancer: "ovarian-cancer" },
  pancreatic: { cancer: "pancreatic-cancer" },
  gastric: { cancer: "gastric-cancer" },
  urothelial: { cancer: "bladder-cancer" },
  melanoma: { cancer: "melanoma" },
  rcc: { cancer: "kidney-cancer" },
  hcc: { cancer: "liver-cancer" },
  "multiple-myeloma": { cancer: "multiple-myeloma" },
};

export function claimFilterForEntity(
  entity: Entity,
  payload: Fields,
  linkedPmids: string[],
  facets?: ClaimFacets | null,
): { queryArgs: ClaimSearchArgs; ledgerParams: Record<string, string | undefined>; label: string } | null {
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
    return {
      queryArgs: { q: entity.name, limit: 25 },
      ledgerParams: { q: entity.name },
      label: "Claims mentioning this trial",
    };
  }
  if (entity.kind === "drug") {
    return {
      queryArgs: { drug: entity.entityId, limit: 40 },
      ledgerParams: { drug: entity.entityId },
      label: "Claims citing this drug",
    };
  }
  if (entity.kind === "target") {
    return {
      queryArgs: { target: entity.entityId, limit: 40 },
      ledgerParams: { target: entity.entityId },
      label: "Claims for this target",
    };
  }
  if (entity.kind === "cancer") {
    const mapped = CANCER_SUBTYPE_CLAIMS_MAP[entity.entityId];
    if (mapped) {
      return {
        queryArgs: { cancer: mapped.cancer, subtype: mapped.subtype, limit: 40 },
        ledgerParams: { cancer: mapped.cancer, subtype: mapped.subtype },
        label: "Claims for this cancer",
      };
    }
    const parent = text(payload.parent);
    const facetIds = new Set((facets?.cancers ?? []).map(c => c.value));
    const candidate = facetIds.has(entity.entityId)
      ? entity.entityId
      : facetIds.has(`${entity.entityId}-cancer`)
        ? `${entity.entityId}-cancer`
        : parent && facetIds.has(parent)
          ? parent
          : parent && facetIds.has(`${parent}-cancer`)
            ? `${parent}-cancer`
            : "";
    if (candidate) {
      return {
        queryArgs: { cancer: candidate, limit: 40 },
        ledgerParams: { cancer: candidate },
        label: "Claims for this cancer",
      };
    }
    return null;
  }
  if (entity.kind === "term") {
    const pf = PAYLOAD_FAMILY_TERMS.find(p => p.termId === entity.entityId || p.familyId === entity.entityId);
    if (pf) {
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
