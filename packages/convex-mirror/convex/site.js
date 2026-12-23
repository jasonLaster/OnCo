import {
  internalMutationGeneric as internalMutation,
  internalQueryGeneric as internalQuery,
  queryGeneric as query,
} from "convex/server";
import { v } from "convex/values";

const MAX_HASH_PAGE = 500;
const MAX_UPSERT_BATCH = 500;
const MAX_PRUNE_BATCH = 500;
const MAX_PUBLIC_LIMIT = 100;
const DEFAULT_PUBLIC_LIMIT = 40;

function clamp(value, fallback, max) {
  const n = Number.isFinite(value) ? Math.floor(value) : fallback;
  return Math.min(Math.max(n, 1), max);
}

function parseJson(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function requireString(row, field) {
  if (typeof row[field] !== "string" || !row[field]) throw Error(`Invalid ${field}`);
  return row[field];
}

function optionalString(row, field) {
  if (row[field] === undefined) return undefined;
  if (typeof row[field] !== "string") throw Error(`Invalid ${field}`);
  return row[field];
}

function requireNumber(row, field) {
  if (typeof row[field] !== "number" || !Number.isFinite(row[field])) throw Error(`Invalid ${field}`);
  return row[field];
}

function requireBoolean(row, field) {
  if (typeof row[field] !== "boolean") throw Error(`Invalid ${field}`);
  return row[field];
}

function optionalBoolean(row, field) {
  if (row[field] === undefined) return undefined;
  if (typeof row[field] !== "boolean") throw Error(`Invalid ${field}`);
  return row[field];
}

function requireStringArray(row, field) {
  if (!Array.isArray(row[field]) || row[field].some(x => typeof x !== "string")) {
    throw Error(`Invalid ${field}`);
  }
  return row[field];
}

function requireAnyString(row, field) {
  if (typeof row[field] !== "string") throw Error(`Invalid ${field}`);
  return row[field];
}

function parseTranslationKey(key) {
  if (typeof key !== "string") throw Error("Invalid translation key");
  const sep = key.indexOf(":");
  if (sep <= 0 || sep === key.length - 1) throw Error("Invalid translation key: " + key);
  return { lang: key.slice(0, sep), entityId: key.slice(sep + 1) };
}

function lookupSingle(table, index, field) {
  return (ctx, key) => ctx.db.query(table).withIndex(index, q => q.eq(field, key)).unique();
}

export const SITE_TABLES = {
  paperResultReviews: {
    keyOf: row => row.pmid,
    lookup: lookupSingle("paperResultReviews", "by_pmid", "pmid"),
    optionalFields: [],
    normalize: row => ({
      pmid: requireString(row, "pmid"),
      decisionCount: requireNumber(row, "decisionCount"),
      sha256: requireString(row, "sha256"),
      payloadJson: requireAnyString(row, "payloadJson"),
    }),
  },
  enrolmentEnvelopes: {
    keyOf: row => row.key,
    lookup: lookupSingle("enrolmentEnvelopes", "by_key", "key"),
    optionalFields: ["trial"],
    normalize: row => {
      const trial = optionalString(row, "trial");
      return {
        key: requireString(row, "key"),
        wave: requireString(row, "wave"),
        ...(trial !== undefined && { trial }),
        sha256: requireString(row, "sha256"),
        payloadJson: requireAnyString(row, "payloadJson"),
      };
    },
  },
  regulatoryRecords: {
    keyOf: row => row.recordId,
    lookup: lookupSingle("regulatoryRecords", "by_record_id", "recordId"),
    optionalFields: ["agency", "drug", "cancer"],
    normalize: row => {
      const agency = optionalString(row, "agency");
      const drug = optionalString(row, "drug");
      const cancer = optionalString(row, "cancer");
      return {
        recordId: requireString(row, "recordId"),
        ...(agency !== undefined && { agency }),
        ...(drug !== undefined && { drug }),
        ...(cancer !== undefined && { cancer }),
        sha256: requireString(row, "sha256"),
        payloadJson: requireAnyString(row, "payloadJson"),
      };
    },
  },
  rareDossiers: {
    keyOf: row => row.slug,
    lookup: lookupSingle("rareDossiers", "by_slug", "slug"),
    optionalFields: ["orpha", "hub"],
    normalize: row => {
      if (row.sourceKind !== "generated" && row.sourceKind !== "hand") {
        throw Error("Invalid sourceKind");
      }
      const orpha = optionalString(row, "orpha");
      const hub = optionalString(row, "hub");
      return {
        slug: requireString(row, "slug"),
        name: requireString(row, "name"),
        sourceKind: row.sourceKind,
        ...(orpha !== undefined && { orpha }),
        ...(hub !== undefined && { hub }),
        hasSignoff: requireBoolean(row, "hasSignoff"),
        surveillanceCount: requireNumber(row, "surveillanceCount"),
        searchText: requireAnyString(row, "searchText"),
        sha256: requireString(row, "sha256"),
        payloadJson: requireAnyString(row, "payloadJson"),
      };
    },
  },
  siteTranslations: {
    keyOf: row => `${row.lang}:${row.entityId}`,
    lookup: (ctx, key) => {
      const { lang, entityId } = parseTranslationKey(key);
      return ctx.db
        .query("siteTranslations")
        .withIndex("by_entity_lang", q => q.eq("entityId", entityId).eq("lang", lang))
        .unique();
    },
    optionalFields: ["reviewed"],
    normalize: row => {
      const lang = requireString(row, "lang");
      if (lang.includes(":")) throw Error("Invalid lang");
      const reviewed = optionalBoolean(row, "reviewed");
      return {
        entityId: requireString(row, "entityId"),
        lang,
        text: requireAnyString(row, "text"),
        ...(reviewed !== undefined && { reviewed }),
        sha256: requireString(row, "sha256"),
      };
    },
  },
  siteSimpleSummaries: {
    keyOf: row => row.entityId,
    lookup: lookupSingle("siteSimpleSummaries", "by_entity_id", "entityId"),
    optionalFields: [],
    normalize: row => ({
      entityId: requireString(row, "entityId"),
      text: requireAnyString(row, "text"),
      sha256: requireString(row, "sha256"),
    }),
  },
  trialSites: {
    keyOf: row => row.trialId,
    lookup: lookupSingle("trialSites", "by_trial_id", "trialId"),
    optionalFields: [],
    normalize: row => ({
      trialId: requireString(row, "trialId"),
      countries: requireStringArray(row, "countries"),
      siteCount: requireNumber(row, "siteCount"),
      sha256: requireString(row, "sha256"),
      payloadJson: requireAnyString(row, "payloadJson"),
    }),
  },
  targetEnrichments: {
    keyOf: row => row.targetId,
    lookup: lookupSingle("targetEnrichments", "by_target_id", "targetId"),
    optionalFields: ["wikidataId"],
    normalize: row => {
      const wikidataId = optionalString(row, "wikidataId");
      return {
        targetId: requireString(row, "targetId"),
        ...(wikidataId !== undefined && { wikidataId }),
        sha256: requireString(row, "sha256"),
        payloadJson: requireAnyString(row, "payloadJson"),
      };
    },
  },
  siteContent: {
    keyOf: row => row.slug,
    lookup: lookupSingle("siteContent", "by_slug", "slug"),
    optionalFields: [],
    normalize: row => ({
      slug: requireString(row, "slug"),
      category: requireString(row, "category"),
      itemCount: requireNumber(row, "itemCount"),
      sha256: requireString(row, "sha256"),
      payloadJson: requireAnyString(row, "payloadJson"),
    }),
  },
  backfillSidecars: {
    keyOf: row => row.pmid,
    lookup: lookupSingle("backfillSidecars", "by_pmid", "pmid"),
    optionalFields: [],
    normalize: row => ({
      pmid: requireString(row, "pmid"),
      pmcid: requireString(row, "pmcid"),
      model: requireString(row, "model"),
      effort: requireString(row, "effort"),
      entryCount: requireNumber(row, "entryCount"),
      quotedCount: requireNumber(row, "quotedCount"),
      sha256: requireString(row, "sha256"),
      payloadJson: requireAnyString(row, "payloadJson"),
    }),
  },
  backfillProvenance: {
    keyOf: row => row.key,
    lookup: lookupSingle("backfillProvenance", "by_key", "key"),
    optionalFields: ["auditModel"],
    normalize: row => {
      const auditModel = optionalString(row, "auditModel");
      return {
        key: requireString(row, "key"),
        pmid: requireString(row, "pmid"),
        target: requireString(row, "target"),
        entryId: requireString(row, "entryId"),
        model: requireString(row, "model"),
        effort: requireString(row, "effort"),
        audit: requireString(row, "audit"),
        ...(auditModel !== undefined && { auditModel }),
        date: requireString(row, "date"),
        sha256: requireString(row, "sha256"),
        payloadJson: requireAnyString(row, "payloadJson"),
      };
    },
  },
};

export const SITE_TABLE_NAMES = Object.keys(SITE_TABLES);

function getTableSpec(table) {
  if (!Object.prototype.hasOwnProperty.call(SITE_TABLES, table)) {
    throw Error("Unknown site table: " + table);
  }
  return SITE_TABLES[table];
}

// ---------- Authenticated Internal Sync Operations (called via /mirror only) ----------

export const siteHashes = internalQuery({
  args: {
    table: v.string(),
    category: v.optional(v.string()),
    lang: v.optional(v.string()),
    wave: v.optional(v.string()),
    cursor: v.optional(v.union(v.string(), v.null())),
    numItems: v.optional(v.number()),
  },
  handler: async (ctx, { table, category, lang, wave, cursor, numItems }) => {
    const spec = getTableSpec(table);
    if (category !== undefined && table !== "siteContent") {
      throw Error("Filter 'category' is only supported for siteContent");
    }
    if (lang !== undefined && table !== "siteTranslations") {
      throw Error("Filter 'lang' is only supported for siteTranslations");
    }
    if (wave !== undefined && table !== "enrolmentEnvelopes") {
      throw Error("Filter 'wave' is only supported for enrolmentEnvelopes");
    }

    let queryBuilder;
    if (table === "siteContent" && category !== undefined) {
      queryBuilder = ctx.db.query("siteContent").withIndex("by_category", q => q.eq("category", category));
    } else if (table === "siteTranslations" && lang !== undefined) {
      queryBuilder = ctx.db.query("siteTranslations").withIndex("by_lang_entity", q => q.eq("lang", lang));
    } else if (table === "enrolmentEnvelopes" && wave !== undefined) {
      queryBuilder = ctx.db.query("enrolmentEnvelopes").withIndex("by_wave", q => q.eq("wave", wave));
    } else {
      queryBuilder = ctx.db.query(table);
    }

    const page = await queryBuilder.paginate({
      cursor: cursor ?? null,
      numItems: clamp(numItems, MAX_HASH_PAGE, MAX_HASH_PAGE),
      maximumBytesRead: 6_000_000,
    });
    return {
      rows: page.page.map(doc => ({ key: spec.keyOf(doc), sha256: doc.sha256 })),
      isDone: page.isDone,
      continueCursor: page.continueCursor,
    };
  },
});

export const siteUpsertBatch = internalMutation({
  args: {
    table: v.string(),
    rows: v.array(v.any()),
    // Replace-only: the hash each row must still have (or already the new one). Any other state stops the whole batch.
    expected: v.optional(v.array(v.object({ key: v.string(), sha256: v.string() }))),
  },
  handler: async (ctx, { table, rows, expected }) => {
    const spec = getTableSpec(table);
    if (rows.length > MAX_UPSERT_BATCH) {
      throw Error(`Batch too large: ${rows.length} > ${MAX_UPSERT_BATCH}`);
    }
    const base = expected && new Map(expected.map(e => [e.key, e.sha256]));
    let inserted = 0;
    let updated = 0;
    let unchanged = 0;
    for (const raw of rows) {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        throw Error("Invalid row object");
      }
      const doc = spec.normalize(raw);
      const key = spec.keyOf(doc);
      const existing = await spec.lookup(ctx, key);
      if (base && (!existing || (existing.sha256 !== doc.sha256 && existing.sha256 !== base.get(key)))) {
        throw Error(`Row moved or is missing: ${key}`);
      }
      if (!existing) {
        await ctx.db.insert(table, doc);
        inserted++;
      } else if (existing.sha256 === doc.sha256) {
        unchanged++;
      } else {
        const patch = { ...doc };
        for (const field of spec.optionalFields) {
          if (!(field in doc) && existing[field] !== undefined) {
            patch[field] = undefined;
          }
        }
        await ctx.db.patch(existing._id, patch);
        updated++;
      }
    }
    return { inserted, updated, unchanged };
  },
});

export const sitePrune = internalMutation({
  args: {
    table: v.string(),
    keys: v.array(v.string()),
  },
  handler: async (ctx, { table, keys }) => {
    const spec = getTableSpec(table);
    if (keys.length > MAX_PRUNE_BATCH) {
      throw Error(`Prune batch too large: ${keys.length} > ${MAX_PRUNE_BATCH}`);
    }
    let deleted = 0;
    for (const key of keys) {
      const existing = await spec.lookup(ctx, key);
      if (existing) {
        await ctx.db.delete(existing._id);
        deleted++;
      }
    }
    return { deleted };
  },
});

// ---------- Public Read-Only Queries ----------

function rareSummary(doc) {
  return {
    slug: doc.slug,
    name: doc.name,
    sourceKind: doc.sourceKind,
    orpha: doc.orpha ?? null,
    hub: doc.hub ?? null,
    hasSignoff: doc.hasSignoff,
    surveillanceCount: doc.surveillanceCount,
    sha256: doc.sha256,
  };
}

export const getRareDossier = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const doc = await ctx.db
      .query("rareDossiers")
      .withIndex("by_slug", q => q.eq("slug", slug))
      .unique();
    if (!doc) return null;
    return {
      ...rareSummary(doc),
      payload: parseJson(doc.payloadJson),
    };
  },
});

export const searchRareDossiers = query({
  args: {
    q: v.optional(v.string()),
    hub: v.optional(v.string()),
    sourceKind: v.optional(v.union(v.literal("generated"), v.literal("hand"))),
    hasSignoff: v.optional(v.boolean()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { q, hub, sourceKind, hasSignoff, limit }) => {
    const take = clamp(limit, DEFAULT_PUBLIC_LIMIT, MAX_PUBLIC_LIMIT);
    const text = (q ?? "").trim();
    let docs;
    if (text) {
      docs = await ctx.db
        .query("rareDossiers")
        .withSearchIndex("search_rare", sq => {
          let builder = sq.search("searchText", text);
          if (sourceKind !== undefined) builder = builder.eq("sourceKind", sourceKind);
          if (hub !== undefined) builder = builder.eq("hub", hub);
          if (hasSignoff !== undefined) builder = builder.eq("hasSignoff", hasSignoff);
          return builder;
        })
        .take(take);
    } else {
      let queryBuilder;
      let usedSourceKind = false;
      if (hub !== undefined) {
        queryBuilder = ctx.db.query("rareDossiers").withIndex("by_hub", idx => idx.eq("hub", hub));
      } else if (sourceKind !== undefined) {
        usedSourceKind = true;
        queryBuilder = ctx.db.query("rareDossiers").withIndex("by_source_kind", idx => idx.eq("sourceKind", sourceKind));
      } else {
        queryBuilder = ctx.db.query("rareDossiers").withIndex("by_slug");
      }
      if (sourceKind !== undefined && !usedSourceKind) {
        queryBuilder = queryBuilder.filter(f => f.eq(f.field("sourceKind"), sourceKind));
      }
      if (hasSignoff !== undefined) {
        queryBuilder = queryBuilder.filter(f => f.eq(f.field("hasSignoff"), hasSignoff));
      }
      docs = await queryBuilder.take(take);
    }
    return { items: docs.map(rareSummary) };
  },
});

export const getPaperResultReview = query({
  args: { pmid: v.string() },
  handler: async (ctx, { pmid }) => {
    const doc = await ctx.db
      .query("paperResultReviews")
      .withIndex("by_pmid", q => q.eq("pmid", pmid))
      .unique();
    if (!doc) return null;
    return {
      pmid: doc.pmid,
      decisionCount: doc.decisionCount,
      sha256: doc.sha256,
      payload: parseJson(doc.payloadJson),
    };
  },
});

export const listEnrolmentEnvelopes = query({
  args: {
    trial: v.optional(v.string()),
    wave: v.optional(v.string()),
    cursor: v.optional(v.union(v.string(), v.null())),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { trial, wave, cursor, limit }) => {
    const take = clamp(limit, DEFAULT_PUBLIC_LIMIT, MAX_PUBLIC_LIMIT);
    let queryBuilder;
    if (trial !== undefined) {
      queryBuilder = ctx.db.query("enrolmentEnvelopes").withIndex("by_trial", q => q.eq("trial", trial));
      if (wave !== undefined) {
        queryBuilder = queryBuilder.filter(f => f.eq(f.field("wave"), wave));
      }
    } else if (wave !== undefined) {
      queryBuilder = ctx.db.query("enrolmentEnvelopes").withIndex("by_wave", q => q.eq("wave", wave));
    } else {
      queryBuilder = ctx.db.query("enrolmentEnvelopes").withIndex("by_key");
    }
    const page = await queryBuilder.paginate({
      cursor: cursor ?? null,
      numItems: take,
      maximumBytesRead: 4_000_000,
    });
    return {
      items: page.page.map(doc => ({
        key: doc.key,
        wave: doc.wave,
        trial: doc.trial ?? null,
        sha256: doc.sha256,
        payload: parseJson(doc.payloadJson),
      })),
      isDone: page.isDone,
      continueCursor: page.isDone ? null : page.continueCursor,
    };
  },
});

export const listRegulatoryRecords = query({
  args: {
    agency: v.optional(v.string()),
    cursor: v.optional(v.union(v.string(), v.null())),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { agency, cursor, limit }) => {
    const take = clamp(limit, DEFAULT_PUBLIC_LIMIT, MAX_PUBLIC_LIMIT);
    const queryBuilder =
      agency !== undefined
        ? ctx.db.query("regulatoryRecords").withIndex("by_agency", q => q.eq("agency", agency))
        : ctx.db.query("regulatoryRecords").withIndex("by_record_id");
    const page = await queryBuilder.paginate({
      cursor: cursor ?? null,
      numItems: take,
      maximumBytesRead: 4_000_000,
    });
    return {
      items: page.page.map(doc => ({
        recordId: doc.recordId,
        agency: doc.agency ?? null,
        drug: doc.drug ?? null,
        cancer: doc.cancer ?? null,
        sha256: doc.sha256,
        payload: parseJson(doc.payloadJson),
      })),
      isDone: page.isDone,
      continueCursor: page.isDone ? null : page.continueCursor,
    };
  },
});

export const getSiteContent = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const doc = await ctx.db
      .query("siteContent")
      .withIndex("by_slug", q => q.eq("slug", slug))
      .unique();
    if (!doc) return null;
    return {
      slug: doc.slug,
      category: doc.category,
      itemCount: doc.itemCount,
      sha256: doc.sha256,
      payload: parseJson(doc.payloadJson),
    };
  },
});

export const listSiteContent = query({
  args: {
    category: v.string(),
    cursor: v.optional(v.union(v.string(), v.null())),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { category, cursor, limit }) => {
    const take = clamp(limit, DEFAULT_PUBLIC_LIMIT, MAX_PUBLIC_LIMIT);
    const page = await ctx.db
      .query("siteContent")
      .withIndex("by_category", q => q.eq("category", category))
      .paginate({
        cursor: cursor ?? null,
        numItems: take,
        maximumBytesRead: 4_000_000,
      });
    return {
      items: page.page.map(doc => ({
        slug: doc.slug,
        category: doc.category,
        itemCount: doc.itemCount,
        sha256: doc.sha256,
        payload: parseJson(doc.payloadJson),
      })),
      isDone: page.isDone,
      continueCursor: page.isDone ? null : page.continueCursor,
    };
  },
});

export const getEntityExtras = query({
  args: {
    entityId: v.string(),
    lang: v.optional(v.string()),
  },
  handler: async (ctx, { entityId, lang }) => {
    const [simple, translation, sites, target] = await Promise.all([
      ctx.db.query("siteSimpleSummaries").withIndex("by_entity_id", q => q.eq("entityId", entityId)).unique(),
      lang !== undefined
        ? ctx.db
            .query("siteTranslations")
            .withIndex("by_entity_lang", q => q.eq("entityId", entityId).eq("lang", lang))
            .unique()
        : Promise.resolve(null),
      ctx.db.query("trialSites").withIndex("by_trial_id", q => q.eq("trialId", entityId)).unique(),
      ctx.db.query("targetEnrichments").withIndex("by_target_id", q => q.eq("targetId", entityId)).unique(),
    ]);
    return {
      entityId,
      lang: lang ?? null,
      simpleSummary: simple ? { text: simple.text, sha256: simple.sha256 } : null,
      translation: translation
        ? {
            lang: translation.lang,
            text: translation.text,
            reviewed: translation.reviewed ?? false,
            sha256: translation.sha256,
          }
        : null,
      trialSites: sites
        ? {
            trialId: sites.trialId,
            countries: sites.countries,
            siteCount: sites.siteCount,
            sha256: sites.sha256,
            payload: parseJson(sites.payloadJson),
          }
        : null,
      targetEnrichment: target
        ? {
            targetId: target.targetId,
            wikidataId: target.wikidataId ?? null,
            sha256: target.sha256,
            payload: parseJson(target.payloadJson),
          }
        : null,
    };
  },
});
