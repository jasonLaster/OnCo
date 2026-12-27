import { defineTable } from "convex/server";
import { v } from "convex/values";

// Additive read-model & full-corpus catalog tables powering the Convex-only OnCo Explorer.
// Canonical paper-result and reasoning-graph bodies stay in `evidenceTables` (`heads`, `bodies`, `revisions`, `dataEditions`)
// and are hydrated on demand by the explorer queries so full-text bodies are never duplicated.
export const articleFiles = {
  pdfStorageId: v.optional(v.id("_storage")),
  pdfSha256: v.optional(v.string()),
  pdfBytes: v.optional(v.number()),
  pdfSourceUrl: v.optional(v.string()),
  pdfStatus: v.optional(v.string()),
  xmlStorageId: v.optional(v.id("_storage")),
  xmlSha256: v.optional(v.string()),
  xmlBytes: v.optional(v.number()),
};

export const conflictFields = {
  conflictKind: v.optional(v.union(
    v.literal("estimate"), v.literal("p-value"), v.literal("definition"),
    v.literal("analysis-set"), v.literal("rounding"), v.literal("other"),
  )),
  conflictAffectsEstimate: v.optional(v.boolean()),
};

// Schema v3 facets of one paper result (src/explorer-facets.ts). All optional and additive: a row the version 3 registries
// do not describe carries none. `endpointCodeFrom` says who decided the code. Only "review" and "label" are decisions;
// "rule" is an unreviewed proposal and "suggested" awaits a reviewer. `facetSig` is a hash of the facets, so a sync
// can see a changed facet that left the row body (and so its `rev`) untouched.
export const resultFacetFields = {
  endpointCode: v.optional(v.string()),
  endpointFamily: v.optional(v.string()),
  endpointCodeFrom: v.optional(v.union(v.literal("review"), v.literal("label"), v.literal("rule"), v.literal("suggested"))),
  hasSubgroup: v.optional(v.boolean()),
  subgroupFamily: v.optional(v.string()),
  subgroupFormedAt: v.optional(v.string()),
  subgroupPrespecified: v.optional(v.boolean()),
  subgroupStrata: v.optional(v.array(v.string())),
  subgroupTimingAt: v.optional(v.string()),
  subgroupTimingInferred: v.optional(v.boolean()),
  subgroupFormedAtInferred: v.optional(v.boolean()),
  timeOrigin: v.optional(v.string()),
  timeOriginInferred: v.optional(v.boolean()),
  hasInteractionTest: v.optional(v.boolean()),
  interactionTestGap: v.optional(v.boolean()),
  // What the gap says: "unreported" and "no-interaction-test" confirm the paper prints no test; "inaccessible",
  // "figure-only" and "supplement-only" mean the place a test could be printed was not readable.
  interactionTestGapKind: v.optional(
    v.union(v.literal("unreported"), v.literal("no-interaction-test"), v.literal("inaccessible"), v.literal("figure-only"), v.literal("supplement-only")),
  ),
  subgroupConflict: v.optional(v.boolean()),
  facetSig: v.optional(v.string()),
};
export const RESULT_FACET_NAMES = Object.keys(resultFacetFields).filter(name => name !== "facetSig");

export const claimFacetFields = {
  ...conflictFields,
  interventionDrugs: v.optional(v.array(v.string())),
  comparatorDrugs: v.optional(v.array(v.string())),
  settingAliases: v.optional(v.array(v.string())),
  isSingleArmDesign: v.optional(v.boolean()),
  substantiveOpenDefeatersCount: v.optional(v.number()),
  hasTypedAssumptions: v.optional(v.boolean()),
  hasContestedAssumptions: v.optional(v.boolean()),
  gradeTier: v.optional(v.string()),
  assumptionsJson: v.optional(v.string()),
  compositionsJson: v.optional(v.string()),
};

export const readerFeedbackCategory = v.union(
  v.literal("wrong-figure"),
  v.literal("missing-source"),
  v.literal("eligibility-edge-case"),
  v.literal("confusing-wording"),
  v.literal("other"),
);

export const readerFeedbackStatus = v.union(
  v.literal("new"),
  v.literal("triaged"),
  v.literal("resolved"),
  v.literal("dismissed"),
);

export const trialSpecFields = {
  trialId: v.string(),
  nctId: v.optional(v.string()),
  studyLabel: v.string(),
  authorityKind: v.string(),
  gateStrength: v.string(),
  wave: v.string(),
  codeValueCount: v.number(),
  modelValueCount: v.number(),
  heldValueCount: v.number(),
  rejectedValueCount: v.number(),
  hasGate: v.boolean(),
  sha256: v.string(),
  payloadJson: v.string(),
};

export const explorerTables = {
  explorerArticles: defineTable({
    key: v.string(),
    pmid: v.optional(v.string()),
    doi: v.optional(v.string()),
    sourceKind: v.optional(v.string()),
    ...articleFiles,
    pmcid: v.optional(v.string()),
    fetchedAt: v.number(),
    payloadJson: v.string(),
  }).index("by_key", ["key"]).index("by_pmcid", ["pmcid"]).index("by_doi", ["doi"]),

  explorerEntities: defineTable({
    entityId: v.string(),
    kind: v.string(),
    name: v.string(),
    tldr: v.string(),
    searchText: v.string(),
    pmid: v.optional(v.string()),
    doi: v.optional(v.string()),
    nctId: v.optional(v.string()),
    year: v.optional(v.number()),
    status: v.optional(v.string()),
    phase: v.optional(v.string()),
    paperType: v.optional(v.string()),
    journal: v.optional(v.string()),
    hasFullText: v.boolean(),
    resultCount: v.number(),
    conflictCount: v.number(),
    edgeCount: v.number(),
    tags: v.array(v.string()),
    sha256: v.string(),
    payload: v.string(),
  })
    .index("by_entity_id", ["entityId"])
    .index("by_name", ["name"])
    .index("by_kind_name", ["kind", "name"])
    .index("by_kind_results", ["kind", "resultCount"])
    .index("by_kind_edges", ["kind", "edgeCount"])
    .index("by_kind_conflicts", ["kind", "conflictCount"])
    .index("by_kind_fulltext_results", ["kind", "hasFullText", "resultCount"])
    .index("by_kind_phase_results", ["kind", "phase", "resultCount"])
    .index("by_kind_paper_type_results", ["kind", "paperType", "resultCount"])
    .index("by_kind_status_results", ["kind", "status", "resultCount"])
    .index("by_kind_status_edges", ["kind", "status", "edgeCount"])
    .index("by_kind_year", ["kind", "year"])
    .index("by_pmid", ["pmid"])
    .index("by_nct", ["nctId"])
    .searchIndex("search_entities", {
      searchField: "searchText",
      filterFields: ["kind", "hasFullText"],
    })
    .searchIndex("search_names", { searchField: "name", filterFields: ["kind"] }),

  explorerEdges: defineTable({
    fromId: v.string(),
    toId: v.string(),
    toKind: v.string(),
    toName: v.string(),
    toTldr: v.optional(v.string()),
    direction: v.union(v.literal("out"), v.literal("in")),
    relation: v.string(),
  })
    .index("by_from", ["fromId", "toKind", "toName"])
    .index("by_from_only", ["fromId"]),

  explorerEvidenceIndex: defineTable({
    ...conflictFields,
    ...resultFacetFields,
    kind: v.string(),
    key: v.string(),
    group: v.optional(v.string()),
    rev: v.string(),
    title: v.string(),
    subtitle: v.optional(v.string()),
    searchText: v.string(),
    hasConflict: v.boolean(),
    conflictNote: v.optional(v.string()),
    resultKind: v.optional(v.string()),
    entityId: v.optional(v.string()),
  })
    .index("by_kind_key", ["kind", "key"])
    .index("by_kind_group", ["kind", "group"])
    .index("by_conflict", ["hasConflict", "kind", "group"])
    .searchIndex("search_evidence", {
      searchField: "searchText",
      filterFields: ["kind", "group", "hasConflict"],
    }),

  explorerClaims: defineTable({
    ...claimFacetFields,
    claimKey: v.string(),
    sliceId: v.string(),
    claimId: v.string(),
    rev: v.string(),
    sha256: v.string(),
    statement: v.string(),
    claimKind: v.string(),
    cancer: v.string(),
    subtypes: v.array(v.string()),
    settings: v.array(v.string()),
    stages: v.array(v.string()),
    rcb: v.array(v.string()),
    drugs: v.array(v.string()),
    strategies: v.optional(v.array(v.string())),
    targets: v.array(v.string()),
    payloads: v.array(v.string()),
    endpoint: v.optional(v.string()),
    signal: v.optional(v.string()),
    isZeroCount: v.optional(v.boolean()),
    hasConflict: v.optional(v.boolean()),
    evidenceKey: v.optional(v.string()),
    evidenceRev: v.optional(v.string()),
    pmid: v.optional(v.string()),
    paperId: v.optional(v.string()),
    paperTitle: v.optional(v.string()),
    paperYear: v.optional(v.number()),
    openDefeatersCount: v.optional(v.number()),
    defeatersJson: v.optional(v.string()),
    evidenceRefsJson: v.optional(v.string()),
    premisesJson: v.optional(v.string()),
    decisionsJson: v.optional(v.string()),
    inDecision: v.optional(v.boolean()),
    premiseHasConflict: v.optional(v.boolean()),
    isExtrapolated: v.optional(v.boolean()),
    extrapolatedFrom: v.optional(v.string()),
    rcbDirect: v.optional(v.boolean()),
    priorityScore: v.optional(v.number()),
    paperYearSort: v.optional(v.number()),
    searchText: v.string(),
  })
    .index("by_claim_key", ["claimKey"])
    .index("by_claim_id", ["claimId"])
    .index("by_paper_id", ["paperId", "priorityScore", "claimKey"])
    .index("by_pmid", ["pmid", "priorityScore", "claimKey"])
    .index("by_cancer_priority", ["cancer", "priorityScore", "claimKey"])
    .index("by_cancer_decision_priority", ["cancer", "inDecision", "priorityScore", "claimKey"])
    .index("by_cancer_conflict_priority", ["cancer", "hasConflict", "priorityScore", "claimKey"])
    .index("by_cancer_signal_priority", ["cancer", "signal", "priorityScore", "claimKey"])
    .index("by_cancer_kind_priority", ["cancer", "claimKind", "priorityScore", "claimKey"])
    .index("by_slice_priority", ["sliceId", "priorityScore", "claimKey"])
    .index("by_signal_priority", ["signal", "priorityScore", "claimKey"])
    .index("by_signal_newest", ["signal", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_signal_decision_priority", ["signal", "inDecision", "priorityScore", "claimKey"])
    .index("by_signal_decision_newest", ["signal", "inDecision", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_kind_signal_priority", ["claimKind", "signal", "priorityScore", "claimKey"])
    .index("by_kind_signal_newest", ["claimKind", "signal", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_kind_endpoint_priority", ["claimKind", "endpoint", "priorityScore", "claimKey"])
    .index("by_kind_endpoint_newest", ["claimKind", "endpoint", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_endpoint_signal_priority", ["endpoint", "signal", "priorityScore", "claimKey"])
    .index("by_endpoint_signal_newest", ["endpoint", "signal", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_decision_priority", ["inDecision", "priorityScore", "claimKey"])
    .index("by_decision_newest", ["inDecision", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_conflict_priority", ["hasConflict", "priorityScore", "claimKey"])
    .index("by_conflict_newest", ["hasConflict", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_endpoint_priority", ["endpoint", "priorityScore", "claimKey"])
    .index("by_endpoint_newest", ["endpoint", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_kind_priority", ["claimKind", "priorityScore", "claimKey"])
    .index("by_kind_newest", ["claimKind", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_transfer_priority", ["hasTypedAssumptions", "priorityScore", "claimKey"])
    .index("by_transfer_newest", ["hasTypedAssumptions", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_contested_transfer_priority", ["hasContestedAssumptions", "priorityScore", "claimKey"])
    .index("by_contested_transfer_newest", ["hasContestedAssumptions", "paperYearSort", "priorityScore", "claimKey"])
    .index("by_priority", ["priorityScore", "claimKey"])
    .index("by_newest", ["paperYearSort", "priorityScore", "claimKey"])
    .searchIndex("search_claims", {
      searchField: "searchText",
      filterFields: ["cancer", "claimKind", "endpoint", "sliceId", "signal", "hasConflict", "inDecision", "hasTypedAssumptions", "hasContestedAssumptions"],
    }),

  explorerStats: defineTable({
    key: v.string(),
    commit: v.string(),
    syncedAt: v.string(),
    editionSeq: v.optional(v.number()),
    editionManifestSha256: v.optional(v.string()),
    editionContentSha256: v.optional(v.string()),
    totalEntities: v.number(),
    totalEdges: v.number(),
    totalEvidenceRows: v.number(),
    totalPaperResults: v.number(),
    totalClaims: v.number(),
    totalDefeaters: v.number(),
    totalOpenDefeaters: v.optional(v.number()),
    totalBindings: v.number(),
    totalCohorts: v.number(),
    totalDecisionModels: v.number(),
    totalSlices: v.number(),
    totalConflicts: v.number(),
    conflictPapers: v.number(),
    fullTextPapers: v.number(),
    entityCountsJson: v.string(),
    evidenceCountsJson: v.string(),
    slicesJson: v.string(),
    claimFacetsJson: v.optional(v.string()),
    claimCheckpointsJson: v.optional(v.string()),
    schemaCatalogJson: v.optional(v.string()),
  }).index("by_key", ["key"]),

  // Deprecated: decision-report / compiled-card projections are no longer written or queried.
  // Retained in schema to preserve existing historical documents in hosted Convex without
  // dropping indexes or causing schema migration churn during Edition 106 cutover.
  explorerDecisions: defineTable({
    decisionId: v.string(),
    sliceId: v.string(),
    cancer: v.string(),
    title: v.string(),
    questionTitle: v.string(),
    narrativeStatus: v.string(),
    comparabilityMode: v.string(),
    optionCount: v.number(),
    headToHeadCount: v.number(),
    incomparableCount: v.number(),
    evidenceDigest: v.string(),
    searchText: v.string(),
    sha256: v.string(),
    payloadJson: v.string(),
  })
    .index("by_decision_id", ["decisionId"])
    .index("by_slice_id", ["sliceId"])
    .searchIndex("search_decisions", {
      searchField: "searchText",
      filterFields: ["cancer", "sliceId", "narrativeStatus"],
    }),

  explorerDecisionCards: defineTable({
    cardKey: v.string(),
    decisionId: v.string(),
    optionId: v.string(),
    sliceId: v.string(),
    label: v.string(),
    shortName: v.string(),
    tier: v.string(),
    tierDisplay: v.string(),
    studyLabel: v.string(),
    comparisonLabel: v.string(),
    searchText: v.string(),
    sha256: v.string(),
    payloadJson: v.string(),
  })
    .index("by_card_key", ["cardKey"])
    .index("by_decision_id", ["decisionId"])
    .index("by_slice_id", ["sliceId"])
    .searchIndex("search_decision_cards", {
      searchField: "searchText",
      filterFields: ["decisionId", "sliceId", "tierDisplay"],
    }),

  // Audited trial protocol specs (Schema v3, TS-SERVE). Holds only releasable values (code-copied and
  // registry-quoted model values audited OK/P2). Paper-quoted model values and rejected/ungraded values are excluded.
  trialSpecs: defineTable(trialSpecFields)
    .index("by_trial_id", ["trialId"])
    .index("by_nct_id", ["nctId"])
    .index("by_wave", ["wave"]),

  // Private in-app reader feedback (write-only public mutation; operator-only internal queries/mutations).
  // Never stores contact info (name/email/phone), IP addresses, or user-agent strings.
  readerFeedback: defineTable({
    createdAt: v.number(),
    status: readerFeedbackStatus,
    clientBucket: v.string(),
    category: readerFeedbackCategory,
    note: v.string(),
    pageUrl: v.optional(v.string()),
    surface: v.optional(v.string()),
    recordKind: v.optional(v.string()),
    recordId: v.optional(v.string()),
    recordLabel: v.optional(v.string()),
    nctId: v.optional(v.string()),
    pmid: v.optional(v.string()),
    fieldPath: v.optional(v.string()),
    trustTier: v.optional(v.string()),
    displayedValue: v.optional(v.string()),
    quote: v.optional(v.string()),
    triageNote: v.optional(v.string()),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_clientBucket_createdAt", ["clientBucket", "createdAt"])
    .index("by_status_createdAt", ["status", "createdAt"]),
};
