import { defineTable } from "convex/server";
import { v } from "convex/values";

// Additive site-wide curated dataset tables for non-entity datasets from `src/data/`.
// Kept completely independent of canonical `evidenceTables` and `explorerTables`.
export const siteTableFields = {
  paperResultReviews: {
    pmid: v.string(),
    decisionCount: v.number(),
    sha256: v.string(),
    payloadJson: v.string(),
  },

  enrolmentEnvelopes: {
    key: v.string(),
    wave: v.string(),
    trial: v.optional(v.string()),
    sha256: v.string(),
    payloadJson: v.string(),
  },

  regulatoryRecords: {
    recordId: v.string(),
    agency: v.optional(v.string()),
    drug: v.optional(v.string()),
    cancer: v.optional(v.string()),
    sha256: v.string(),
    payloadJson: v.string(),
  },

  rareDossiers: {
    slug: v.string(),
    name: v.string(),
    sourceKind: v.union(v.literal("generated"), v.literal("hand")),
    orpha: v.optional(v.string()),
    hub: v.optional(v.string()),
    hasSignoff: v.boolean(),
    surveillanceCount: v.number(),
    searchText: v.string(),
    sha256: v.string(),
    payloadJson: v.string(),
  },

  siteTranslations: {
    entityId: v.string(),
    lang: v.string(),
    text: v.string(),
    reviewed: v.optional(v.boolean()),
    sha256: v.string(),
  },

  siteSimpleSummaries: {
    entityId: v.string(),
    text: v.string(),
    sha256: v.string(),
  },

  trialSites: {
    trialId: v.string(),
    countries: v.array(v.string()),
    siteCount: v.number(),
    sha256: v.string(),
    payloadJson: v.string(),
  },

  targetEnrichments: {
    targetId: v.string(),
    wikidataId: v.optional(v.string()),
    sha256: v.string(),
    payloadJson: v.string(),
  },

  siteContent: {
    slug: v.string(),
    category: v.string(),
    itemCount: v.number(),
    sha256: v.string(),
    payloadJson: v.string(),
  },

  backfillSidecars: {
    pmid: v.string(),
    pmcid: v.string(),
    model: v.string(),
    effort: v.string(),
    entryCount: v.number(),
    quotedCount: v.number(),
    sha256: v.string(),
    payloadJson: v.string(),
  },

  backfillProvenance: {
    key: v.string(),
    pmid: v.string(),
    target: v.string(),
    entryId: v.string(),
    model: v.string(),
    effort: v.string(),
    audit: v.string(),
    auditModel: v.optional(v.string()),
    date: v.string(),
    sha256: v.string(),
    payloadJson: v.string(),
  },
};

export const siteTables = {
  paperResultReviews: defineTable(siteTableFields.paperResultReviews)
    .index("by_pmid", ["pmid"]),

  enrolmentEnvelopes: defineTable(siteTableFields.enrolmentEnvelopes)
    .index("by_key", ["key"])
    .index("by_wave", ["wave", "key"])
    .index("by_trial", ["trial", "key"]),

  regulatoryRecords: defineTable(siteTableFields.regulatoryRecords)
    .index("by_record_id", ["recordId"])
    .index("by_agency", ["agency", "recordId"]),

  rareDossiers: defineTable(siteTableFields.rareDossiers)
    .index("by_slug", ["slug"])
    .index("by_hub", ["hub", "slug"])
    .index("by_orpha", ["orpha"])
    .index("by_source_kind", ["sourceKind", "slug"])
    .searchIndex("search_rare", {
      searchField: "searchText",
      filterFields: ["sourceKind", "hub", "hasSignoff"],
    }),

  siteTranslations: defineTable(siteTableFields.siteTranslations)
    .index("by_entity_lang", ["entityId", "lang"])
    .index("by_lang_entity", ["lang", "entityId"]),

  siteSimpleSummaries: defineTable(siteTableFields.siteSimpleSummaries)
    .index("by_entity_id", ["entityId"]),

  trialSites: defineTable(siteTableFields.trialSites)
    .index("by_trial_id", ["trialId"]),

  targetEnrichments: defineTable(siteTableFields.targetEnrichments)
    .index("by_target_id", ["targetId"]),

  siteContent: defineTable(siteTableFields.siteContent)
    .index("by_slug", ["slug"])
    .index("by_category", ["category", "slug"]),

  backfillSidecars: defineTable(siteTableFields.backfillSidecars)
    .index("by_pmid", ["pmid"])
    .index("by_model", ["model", "pmid"]),

  backfillProvenance: defineTable(siteTableFields.backfillProvenance)
    .index("by_key", ["key"])
    .index("by_pmid", ["pmid", "key"])
    .index("by_audit", ["audit", "pmid"]),
};
