import { describe, expect, it } from "vitest";
import type { ClaimFacets, ClaimRow, Entity, Evidence, Slice, Stats } from "../api";
import {
  boundedEditDistance,
  buildPrefetchEntityIdBatches,
  canonicalConvexQuery,
  highlightQuerySegments,
  isDirectIdentifierQuery,
  normalizeSearchText,
  rankArgumentGraphResults,
  rankEntityResults,
  scoreFuzzyMatch,
} from "./landingSearch";

function makeEntity(overrides: Partial<Entity> & Pick<Entity, "entityId" | "kind" | "name">): Entity {
  return {
    tldr: "",
    hasFullText: false,
    resultCount: 0,
    conflictCount: 0,
    edgeCount: 0,
    tags: [],
    ...overrides,
  };
}

function makeClaim(overrides: Partial<ClaimRow> & Pick<ClaimRow, "key" | "claimId" | "statement">): ClaimRow {
  return {
    kind: "claim",
    rev: "r1",
    body: null,
    sliceId: "tnbc-residual",
    claimKind: "effect",
    cancer: "breast-cancer",
    subtypes: [],
    settings: [],
    stages: [],
    rcb: [],
    drugs: [],
    strategies: [],
    targets: [],
    payloads: [],
    endpoint: null,
    signal: "efficacy",
    isZeroCount: false,
    hasConflict: false,
    inDecision: false,
    decisions: [],
    premises: [],
    evidenceKey: null,
    pmid: null,
    paperId: null,
    paperTitle: null,
    paperYear: null,
    openDefeatersCount: 0,
    defeaters: [],
    evidenceItems: [],
    ...overrides,
  };
}

function makeEvidence(overrides: Partial<Evidence> & Pick<Evidence, "kind" | "key" | "title">): Evidence {
  return {
    rev: "r1",
    group: null,
    body: null,
    subtitle: null,
    hasConflict: false,
    conflictNote: null,
    resultKind: "relative-effect",
    entityId: null,
    ...overrides,
  };
}

const SAMPLE_FACETS: ClaimFacets = {
  cancers: [
    { value: "breast-cancer", label: "Breast cancer (all types)", count: 7094 },
    { value: "nsclc", label: "Non-small-cell lung cancer", count: 3511 },
    { value: "multiple-myeloma", label: "Multiple myeloma", count: 1046 },
  ],
  subtypes: [
    { value: "triple-negative", label: "Triple-negative (TNBC)", count: 2553 },
    { value: "her2-positive", label: "HER2+", count: 1273 },
  ],
  settings: [
    { value: "adjuvant", label: "Adjuvant", count: 3100 },
    { value: "metastatic-first-line", label: "First-line metastatic", count: 1850 },
  ],
  stages: [{ value: "III", label: "Stage III", count: 1200 }],
  rcb: [],
  drugs: [
    { value: "capecitabine", label: "Capecitabine", count: 412 },
    { value: "pembrolizumab", label: "Pembrolizumab", count: 2824 },
    { value: "trastuzumab-deruxtecan", label: "Trastuzumab deruxtecan", count: 380 },
  ],
  targets: [
    { value: "her2", label: "HER2", count: 1676 },
    { value: "trop2", label: "TROP2", count: 300 },
    { value: "pdl1", label: "PD-L1", count: 1872 },
  ],
  payloads: [{ value: "dxd", label: "DXd", count: 290 }],
  endpoints: [{ value: "overall-survival", label: "Overall survival", count: 4200 }],
  claimKinds: [
    { value: "effect", label: "Effect", count: 6643 },
    { value: "safety", label: "Safety", count: 13682 },
    { value: "translation", label: "Translation", count: 87 },
  ],
};

const SAMPLE_SLICES: Slice[] = [
  {
    id: "tnbc-residual",
    title: "Adjuvant therapy for triple-negative breast cancer after neoadjuvant chemo-immunotherapy",
    claims: 1641,
    defeaters: 1634,
    openDefeaters: 669,
    bindings: 1730,
    cohorts: 512,
    decisions: 2,
    inputs: 9,
    consumers: 8,
  },
  {
    id: "metastatic-tnbc",
    title: "First-line and later treatment for metastatic triple-negative breast cancer",
    claims: 890,
    defeaters: 700,
    openDefeaters: 310,
    bindings: 900,
    cohorts: 220,
    decisions: 1,
    inputs: 11,
    consumers: 2,
  },
  {
    id: "myeloma-treatment",
    title: "First treatment for multiple myeloma and BCMA-directed options at relapse",
    claims: 1097,
    defeaters: 1018,
    openDefeaters: 491,
    bindings: 1046,
    cohorts: 226,
    decisions: 1,
    inputs: 41,
    consumers: 0,
  },
  {
    id: "oesophageal-treatment",
    title: "Treatment around surgery for locally advanced oesophageal cancer",
    claims: 1124,
    defeaters: 1233,
    openDefeaters: 194,
    bindings: 1161,
    cohorts: 207,
    decisions: 1,
    inputs: 21,
    consumers: 0,
  },
];

describe("landingSearch fuzzy matching & normalization", () => {
  it("normalizes British spellings, punctuation, brand aliases, and prefixed PMID/NCT identifiers", () => {
    expect(normalizeSearchText("Oesophageal Leukaemia (Randomised)")).toBe("esophageal leukemia randomized");
    expect(canonicalConvexQuery("Enhertu")).toBe("trastuzumab deruxtecan");
    expect(canonicalConvexQuery("T-DXd")).toBe("trastuzumab deruxtecan");
    expect(canonicalConvexQuery("tdxd")).toBe("trastuzumab deruxtecan");
    expect(canonicalConvexQuery("Keytruda")).toBe("pembrolizumab");
    expect(canonicalConvexQuery("Trodelvy")).toBe("sacituzumab govitecan");
    expect(canonicalConvexQuery("PMID 28564564")).toBe("28564564");
    expect(canonicalConvexQuery("NCT 02972840")).toBe("NCT02972840");
    expect(isDirectIdentifierQuery("28564564")).toBe(true);
    expect(isDirectIdentifierQuery("PMID 28564564")).toBe(true);
    expect(isDirectIdentifierQuery("NCT02954874")).toBe(true);
    expect(isDirectIdentifierQuery("NCT 02954874")).toBe(true);
    expect(isDirectIdentifierQuery("triple negative")).toBe(false);
    expect(scoreFuzzyMatch("keynote522", { title: "KEYNOTE-522", id: "nct03036488" })).toBeGreaterThanOrEqual(975);
  });

  it("handles typos via bounded Damerau-Levenshtein distance and fuzzy token scoring", () => {
    expect(boundedEditDistance("capecitabine", "capecitabne", 2)).toBe(1);
    expect(boundedEditDistance("triple", "tirple", 1)).toBe(1);
    expect(scoreFuzzyMatch("capecitabne", { title: "Capecitabine", id: "capecitabine" })).toBeGreaterThan(500);
    expect(
      scoreFuzzyMatch("tripl negtive", {
        title: "Triple-negative breast cancer (TNBC)",
        id: "tnbc",
      }),
    ).toBeGreaterThan(500);
    expect(
      scoreFuzzyMatch("esophageal", {
        title: "Oesophageal cancer",
        id: "esophageal",
      }),
    ).toBeGreaterThan(700);
  });

  it("supports instant 1-char leading prefix matching and safe query match highlighting", () => {
    expect(scoreFuzzyMatch("t", { title: "Triple-negative breast cancer (TNBC)", id: "tnbc" })).toBeGreaterThan(700);
    expect(scoreFuzzyMatch("t", { title: "Melanoma", id: "melanoma" })).toBe(0);

    const segs = highlightQuerySegments("Triple-negative breast cancer (TNBC)", "triple neg");
    expect(segs.filter(s => s.match).map(s => s.text)).toEqual(["Triple", "neg"]);
    expect(segs.map(s => s.text).join("")).toBe("Triple-negative breast cancer (TNBC)");
  });
});

describe("Knowledge-Graph entity breadth-first ranking", () => {
  const tnbcPool: Entity[] = [
    makeEntity({
      entityId: "nct07581314",
      kind: "trial",
      name: "Oral Zn-Telomir Monotherapy in Patients With Advanced or Metastatic Triple-Negative Breast Cancer (TNBC)",
      tldr: "A phase 1/2 trial in triple-negative breast cancer.",
      phase: "1/2",
      nctId: "NCT07581314",
      edgeCount: 2,
    }),
    makeEntity({
      entityId: "sacituzumab-govitecan",
      kind: "drug",
      name: "Sacituzumab govitecan",
      tldr: "TROP2-directed ADC approved for metastatic triple-negative breast cancer.",
      status: "approved",
      edgeCount: 150,
    }),
    makeEntity({
      entityId: "paper-atchley-brca-tnbc-2008",
      kind: "paper",
      name: "Clinical characteristics of BRCA-positive triple-negative breast cancer",
      tldr: "A 2008 MD Anderson series in triple-negative breast cancer.",
      pmid: "18757322",
      year: 2008,
      journal: "JCO",
      edgeCount: 10,
    }),
    makeEntity({
      entityId: "tnbc-early",
      kind: "cancer",
      name: "Early triple-negative breast cancer",
      tldr: "Stage I–III triple-negative breast cancer treated with curative intent.",
      edgeCount: 282,
      tags: ["subtype-page"],
    }),
    makeEntity({
      entityId: "tnbc-metastatic",
      kind: "cancer",
      name: "Metastatic triple-negative breast cancer",
      tldr: "Stage IV or unresectable recurrent triple-negative breast cancer.",
      edgeCount: 273,
      tags: ["subtype-page"],
    }),
    makeEntity({
      entityId: "metaplastic-breast-carcinoma",
      kind: "cancer",
      name: "Metaplastic breast carcinoma",
      tldr: "A rare breast cancer often triple-negative.",
      edgeCount: 20,
      tags: ["breast", "tnbc", "subtype-page"],
    }),
    makeEntity({
      entityId: "brca-associated-tnbc",
      kind: "cancer",
      name: "BRCA-associated triple-negative breast cancer",
      tldr: "Triple-negative breast cancer arising in germline BRCA1/2 carriers.",
      edgeCount: 57,
      tags: ["breast", "tnbc", "subtype-page"],
    }),
    makeEntity({
      entityId: "tnbc",
      kind: "cancer",
      name: "Triple-negative breast cancer (TNBC)",
      tldr: "Breast cancer lacking ER, PR, and HER2 overexpression, representing ~15% of cases.",
      edgeCount: 1751,
    }),
    makeEntity({
      entityId: "paper-long-tnbc-2017",
      kind: "paper",
      name: "A Randomized Phase II Neoadjuvant Study of Cisplatin, Paclitaxel With or Without Everolimus in Patients with Stage II/III Triple-Negative Breast Cancer (TNBC): Responses and Long-term Outcome",
      tldr: "Phase II randomized neoadjuvant study in TNBC.",
      pmid: "28270498",
      year: 2017,
      edgeCount: 12,
      resultCount: 25,
    }),
    makeEntity({
      entityId: "tnbc-molecular-subtyping",
      kind: "term",
      name: "TNBC molecular subtyping",
      tldr: "Transcriptomic classification of triple-negative breast cancer into BL1, BL2, M, and LAR.",
      edgeCount: 11,
    }),
  ];

  it("ranks Triple-negative breast cancer (TNBC) #1 for both 'triple negative' and 'tnbc'", () => {
    const byPhrase = rankEntityResults("triple negative", tnbcPool, { limit: 12 });
    expect(byPhrase[0]?.entityId).toBe("tnbc");
    expect(byPhrase[0]?.kind).toBe("cancer");
    expect(byPhrase[0]?.kindLabel).toBe("Cancer");
    expect(byPhrase[0]?.description).toContain("ER, PR, and HER2");
    expect(byPhrase[0]?.meta).toContain("1,751 links");
    // Broader cancer concepts appear above narrow single trials, drugs, or papers
    expect(byPhrase.findIndex(h => h.entityId === "tnbc")).toBeLessThan(
      byPhrase.findIndex(h => h.entityId === "nct07581314"),
    );
    expect(byPhrase.findIndex(h => h.entityId === "tnbc-early")).toBeLessThan(
      byPhrase.findIndex(h => h.entityId === "nct07581314"),
    );
    expect(byPhrase.findIndex(h => h.entityId === "tnbc")).toBeLessThan(
      byPhrase.findIndex(h => h.entityId === "sacituzumab-govitecan"),
    );
    expect(byPhrase.findIndex(h => h.entityId === "tnbc")).toBeLessThan(
      byPhrase.findIndex(h => h.entityId === "paper-atchley-brca-tnbc-2008"),
    );
    // Category tags ("tnbc") must never let narrow cancers outrank broader high-authority TNBC concepts
    expect(byPhrase.findIndex(h => h.entityId === "tnbc-early")).toBeLessThan(
      byPhrase.findIndex(h => h.entityId === "brca-associated-tnbc"),
    );
    expect(byPhrase.findIndex(h => h.entityId === "tnbc-metastatic")).toBeLessThan(
      byPhrase.findIndex(h => h.entityId === "metaplastic-breast-carcinoma"),
    );

    const byAcronym = rankEntityResults("tnbc", tnbcPool, { limit: 12 });
    expect(byAcronym[0]?.entityId).toBe("tnbc");
    expect(byAcronym.findIndex(h => h.entityId === "tnbc-early")).toBeLessThan(
      byAcronym.findIndex(h => h.entityId === "paper-long-tnbc-2017"),
    );
    expect(byAcronym.findIndex(h => h.entityId === "tnbc")).toBeLessThan(
      byAcronym.findIndex(h => h.entityId === "tnbc-molecular-subtyping"),
    );
  });

  it("ranks exact targets, drugs, trials, PMIDs, and NCTs #1 when queried directly", () => {
    const mixed: Entity[] = [
      makeEntity({ entityId: "aleix-prat", kind: "person", name: "Aleix Prat", tldr: "HER2 breast cancer investigator.", edgeCount: 16 }),
      makeEntity({ entityId: "breast-her2-positive", kind: "cancer", name: "HER2-positive breast cancer", tldr: "Breast cancer driven by HER2.", edgeCount: 695 }),
      makeEntity({ entityId: "her2", kind: "target", name: "HER2", tldr: "ERBB2 receptor tyrosine kinase.", edgeCount: 451 }),
      makeEntity({ entityId: "create-x", kind: "trial", name: "CREATE-X", tldr: "Phase 3 adjuvant capecitabine trial.", phase: "3", status: "positive", edgeCount: 22, resultCount: 14 }),
      makeEntity({ entityId: "paper-create-x-2017", kind: "paper", name: "Adjuvant Capecitabine for Breast Cancer after Preoperative Chemotherapy", pmid: "28564564", year: 2017, journal: "NEJM", paperType: "rct", edgeCount: 14, resultCount: 12 }),
      makeEntity({ entityId: "trastuzumab-deruxtecan", kind: "drug", name: "Trastuzumab deruxtecan", tldr: "HER2-directed DXd antibody-drug conjugate.", status: "approved", edgeCount: 305 }),
    ];

    const her2Hits = rankEntityResults("her2", mixed);
    expect(her2Hits[0]?.entityId).toBe("her2");
    expect(her2Hits[1]?.entityId).toBe("breast-her2-positive");

    const createXHits = rankEntityResults("create-x", mixed);
    expect(createXHits[0]?.entityId).toBe("create-x");
    expect(createXHits[0]?.badges.map(b => b.label)).toContain("Phase 3");

    const pmidHits = rankEntityResults("28564564", mixed);
    expect(pmidHits[0]?.entityId).toBe("paper-create-x-2017");
    expect(pmidHits[0]?.meta).toContain("PMID 28564564");

    const brandHits = rankEntityResults("Enhertu", mixed);
    expect(brandHits[0]?.entityId).toBe("trastuzumab-deruxtecan");
  });

  it("derives deduplicated prefetch batches capped at 30 IDs per batch", () => {
    const stats = { claimFacets: SAMPLE_FACETS } as Stats;
    const batches = buildPrefetchEntityIdBatches(stats);
    expect(batches.cancers).toContain("tnbc");
    expect(batches.cancers).toContain("breast-cancer");
    expect(batches.drugs).toContain("capecitabine");
    expect(batches.targets).toContain("her2");
    expect(batches.targets).toContain("adc");
    expect(batches.cancers.length).toBeLessThanOrEqual(30);
    expect(batches.drugs.length).toBeLessThanOrEqual(30);
    expect(batches.targets.length).toBeLessThanOrEqual(30);
  });
});

describe("Argument-Graph breadth-first ranking", () => {
  const sampleClaims: ClaimRow[] = [
    makeClaim({
      key: "tnbc-residual/capecitabine-os-residual-tnbc-without-io",
      claimId: "capecitabine-os-residual-tnbc-without-io",
      claimKind: "effect",
      signal: "efficacy",
      cancer: "breast-cancer",
      subtypes: ["triple-negative"],
      settings: ["adjuvant"],
      inDecision: true,
      decisions: [{ sliceId: "tnbc-residual", id: "tnbc-residual-adjuvant-decision", title: "Adjuvant TNBC" }],
      statement:
        "In residual triple-negative breast cancer without prior immunotherapy, adjuvant capecitabine lowered overall mortality in CREATE-X.",
      paperTitle: "Adjuvant Capecitabine for Breast Cancer after Preoperative Chemotherapy",
      paperYear: 2017,
      evidenceItems: [
        {
          resultId: "r1",
          key: "28564564/os-tnbc",
          rev: "1",
          pmid: "28564564",
          hasConflict: false,
          body: { kind: "relative-effect", metric: "HR", estimate: 0.52, ciLow: 0.3, ciHigh: 0.9 },
        },
      ],
    }),
    makeClaim({
      key: "tnbc-residual/narrow-subgroup-safety",
      claimId: "narrow-subgroup-safety",
      claimKind: "safety",
      signal: "safety",
      cancer: "breast-cancer",
      subtypes: ["triple-negative"],
      inDecision: false,
      decisions: [],
      statement:
        "In a small single-centre triple-negative breast cancer subgroup, grade 2 fatigue occurred in 14% of patients.",
    }),
  ];

  const sampleEvidence: Evidence[] = [
    makeEvidence({
      kind: "paper-result",
      key: "28564564/create-x-os-tnbc",
      group: "28564564",
      title: "Overall survival in triple-negative residual subgroup",
      subtitle: "CREATE-X randomised phase 3 trial",
      hasConflict: true,
      resultKind: "relative-effect",
      body: { kind: "relative-effect", metric: "HR", estimate: 0.52, ciLow: 0.3, ciHigh: 0.9 },
    }),
    makeEvidence({
      kind: "cohort",
      key: "metastatic-tnbc/p605-raw-cohort-tnbc",
      group: "metastatic-tnbc",
      title: "p605-raw-cohort-tnbc",
      subtitle: "metastatic-tnbc",
      resultKind: null,
    }),
    // Duplicate of an already-ranked claim — should be deduplicated in "all" mode
    makeEvidence({
      kind: "claim",
      key: "tnbc-residual/capecitabine-os-residual-tnbc-without-io",
      group: "tnbc-residual",
      title: "Duplicate claim row from evidence index",
      resultKind: null,
    }),
  ];

  it("bubbles core Decisions and flagship in-decision Claims above narrow safety claims and isolated evidence rows", () => {
    const hits = rankArgumentGraphResults({
      query: "triple negative",
      scope: "all",
      slices: SAMPLE_SLICES,
      facets: SAMPLE_FACETS,
      claims: sampleClaims,
      evidence: sampleEvidence,
    });

    // Top hit is the core TNBC clinical decision
    expect(hits[0]?.category).toBe("decision");
    expect(hits[0]?.id).toBe("decision:tnbc-residual");
    expect(hits[0]?.kindLabel).toBe("Decision");
    expect(hits[0]?.description).toContain("2 decision models");
    expect(hits[0]?.description).toContain("1,641 claims");

    // Flagship in-decision efficacy claim ranks well above the narrow unlinked safety claim
    const flagshipIdx = hits.findIndex(h => h.id === "claim:tnbc-residual/capecitabine-os-residual-tnbc-without-io");
    const narrowSafetyIdx = hits.findIndex(h => h.id === "claim:tnbc-residual/narrow-subgroup-safety");
    const evidenceIdx = hits.findIndex(h => h.id === "evidence:paper-result:28564564/create-x-os-tnbc");

    expect(flagshipIdx).toBeGreaterThan(-1);
    expect(narrowSafetyIdx).toBeGreaterThan(-1);
    expect(evidenceIdx).toBeGreaterThan(-1);
    expect(flagshipIdx).toBeLessThan(narrowSafetyIdx);
    expect(flagshipIdx).toBeLessThan(evidenceIdx);

    // Rich labels & badges are populated
    expect(hits[flagshipIdx]?.badges.map(b => b.label)).toContain("In decision");
    expect(hits[flagshipIdx]?.description).toContain("Breast cancer");
    expect(hits[evidenceIdx]?.badges.map(b => b.label)).toContain("Source conflict");
    expect(hits[evidenceIdx]?.description).toContain("PMID 28564564");

    // Deduplicated duplicate claim row from evidence index
    expect(hits.some(h => h.id === "evidence:claim:tnbc-residual/capecitabine-os-residual-tnbc-without-io")).toBe(false);
  });

  it("matches decisions and facets instantaneously at 0ms for acronyms like 'tnbc' and US spelling 'esophageal'", () => {
    const tnbcInstant = rankArgumentGraphResults({
      query: "tnbc",
      scope: "all",
      slices: SAMPLE_SLICES,
      facets: SAMPLE_FACETS,
      claims: [],
      evidence: [],
    });
    expect(tnbcInstant[0]?.id).toBe("decision:tnbc-residual");
    expect(tnbcInstant.some(h => h.id === "facet:subtype:triple-negative")).toBe(true);

    const esophInstant = rankArgumentGraphResults({
      query: "esophageal",
      scope: "decisions",
      slices: SAMPLE_SLICES,
      facets: SAMPLE_FACETS,
    });
    expect(esophInstant).toHaveLength(1);
    expect(esophInstant[0]?.id).toBe("decision:oesophageal-treatment");
  });

  it("respects scope filters cleanly", () => {
    const onlyDecisions = rankArgumentGraphResults({
      query: "triple negative",
      scope: "decisions",
      slices: SAMPLE_SLICES,
      facets: SAMPLE_FACETS,
      claims: sampleClaims,
      evidence: sampleEvidence,
    });
    expect(onlyDecisions.every(h => h.category === "decision")).toBe(true);

    const onlyEvidence = rankArgumentGraphResults({
      query: "triple negative",
      scope: "evidence",
      slices: SAMPLE_SLICES,
      facets: SAMPLE_FACETS,
      claims: sampleClaims,
      evidence: sampleEvidence,
    });
    expect(onlyEvidence.every(h => h.category === "evidence")).toBe(true);
    // Rich paper-result ranks above raw cohort slug
    expect(onlyEvidence[0]?.id).toBe("evidence:paper-result:28564564/create-x-os-tnbc");
  });
});
