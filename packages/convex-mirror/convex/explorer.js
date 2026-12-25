import {
  internalMutationGeneric as internalMutation,
  internalQueryGeneric as internalQuery,
  mutationGeneric as mutation,
  queryGeneric as query,
} from "convex/server";
import { v } from "convex/values";
import { sequence } from "./changesets.js";
import {
  RESULT_FACET_NAMES,
  claimFacetFields,
  conflictFields,
  readerFeedbackCategory,
  readerFeedbackStatus,
  resultFacetFields,
  trialSpecFields,
} from "./explorerSchema.js";
import { activeSurfacedTargets, buildBackfillProvenance, MAX_PROVENANCE_ROWS } from "./lib/backfillProvenance.js";
import { pick } from "./lib/canonical.js";
import { classifyTrialMatch, isExactEntityNameMatch, mergeEntitySearchResults, TRIAL_MATCH_TIER } from "./lib/entitySearch.js";
import { candidateWindow, describesLiveHead, joinFacets } from "./lib/facets.js";
import { FIELD_LIMITS, handleSubmitFeedback } from "./lib/readerFeedback.js";

const conflictSummary = doc => pick(doc, ["conflictKind", "conflictAffectsEstimate"]);
const facetSummary = doc => pick(doc, RESULT_FACET_NAMES);

function summaryArray(json) {
  if (!json) return [];
  try {
    const rows = JSON.parse(json);
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

function trialSpecView(doc) {
  const payload = JSON.parse(doc.payloadJson);
  const sources = Array.isArray(payload?.spec?.sources) ? payload.spec.sources : [];
  const values = Array.isArray(payload?.values)
    ? payload.values.map(entry => {
        if (typeof entry.sourceIndex === "number") {
          const src = sources[entry.sourceIndex];
          const { sourceIndex: _idx, ...rest } = entry;
          return {
            ...rest,
            quote: entry.quote ?? src?.text ?? "",
            sourceLabel: entry.sourceLabel ?? src?.label ?? "",
            sourceUrl: entry.sourceUrl ?? src?.url ?? "",
            ...(src?.section ? { section: src.section } : {}),
            ...(src?.checkedOn ? { checkedOn: src.checkedOn } : {}),
          };
        }
        return entry;
      })
    : [];
  // Omit `spec.sources` from the hydrated view so quotes are never duplicated across `spec.sources` and `values`.
  const spec = payload?.spec && typeof payload.spec === "object"
    ? (() => { const { sources: _sources, ...rest } = payload.spec; return rest; })()
    : undefined;
  return {
    trialId: doc.trialId,
    nctId: doc.nctId ?? null,
    studyLabel: doc.studyLabel,
    authorityKind: doc.authorityKind,
    gateStrength: doc.gateStrength,
    wave: doc.wave,
    codeValueCount: doc.codeValueCount,
    modelValueCount: doc.modelValueCount,
    heldValueCount: doc.heldValueCount,
    rejectedValueCount: doc.rejectedValueCount,
    hasGate: doc.hasGate,
    sha256: doc.sha256,
    ...payload,
    ...(spec ? { spec } : {}),
    values,
  };
}

const entityFields = {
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
};

const edgeFields = {
  toId: v.string(),
  toKind: v.string(),
  toName: v.string(),
  toTldr: v.optional(v.string()),
  direction: v.union(v.literal("out"), v.literal("in")),
  relation: v.string(),
};

const evidenceIndexFields = {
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
};

const claimFields = {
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
};

const decisionFields = {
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
};

const decisionCardFields = {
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
};

// Name-search candidates read to find exact names. It bounds the extra read of one text search to this many records.
const NAME_CANDIDATES = 64;

function facetToken(dim, value) {
  return "fx" + dim + String(value).toLowerCase().replace(/[^a-z0-9]+/g, "") + "x";
}

function computeFallbackPriority(d) {
  const yearBonus = d.paperYear ? Math.min(Math.max(d.paperYear - 1990, 0), 50) : 0;
  return (
    (d.inDecision ? 10000 : 0) +
    (d.claimKind === "effect" || d.claimKind === "translation" || d.claimKind === "absence" ? 2000 : 0) +
    (d.hasConflict ? 1000 : d.premiseHasConflict ? 500 : 0) +
    (d.signal === "efficacy" ? 500 : d.signal === "safety" ? 300 : 0) -
    (d.signal === "conduct" ? 1000 : 0) -
    (d.isZeroCount ? 1500 : 0) +
    yearBonus
  );
}

function matchesFreeText(doc, queryText) {
  const words = queryText
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (words.length === 0) return true;
  const plain = doc.searchText.replace(/\bfx[a-z0-9]+x\b/g, " ").toLowerCase();
  const tokens = plain.split(/[^a-z0-9]+/).filter(Boolean);
  return words.every(w => tokens.some(t => t.startsWith(w)));
}

function relevanceScore(doc, queryText) {
  const qLower = queryText.toLowerCase().trim();
  const words = qLower.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.length === 0) return 0;
  const stmt = (doc.statement ?? "").toLowerCase();
  const meta = `${doc.claimId ?? ""} ${doc.paperTitle ?? ""} ${(doc.drugs ?? []).join(" ")}`.toLowerCase();
  let score = 0;
  if (stmt.includes(qLower)) score += 400;
  for (const w of words) {
    if (stmt.includes(w)) score += 80;
    if (meta.includes(w)) score += 35;
  }
  return score;
}

function summaryOf(doc) {
  return {
    entityId: doc.entityId,
    kind: doc.kind,
    name: doc.name,
    tldr: doc.tldr,
    pmid: doc.pmid,
    doi: doc.doi,
    nctId: doc.nctId,
    year: doc.year,
    status: doc.status,
    phase: doc.phase,
    paperType: doc.paperType,
    journal: doc.journal,
    hasFullText: doc.hasFullText,
    resultCount: doc.resultCount,
    conflictCount: doc.conflictCount,
    edgeCount: doc.edgeCount,
    tags: doc.tags,
  };
}

async function hydrateHeads(ctx, heads) {
  const out = [];
  for (const h of heads) {
    if (h.status !== "live" || !h.rev) continue;
    const body = await ctx.db.query("bodies").withIndex("by_rev", q => q.eq("rev", h.rev)).unique();
    if (!body) continue;
    let parsed = null;
    try {
      parsed = JSON.parse(body.json);
    } catch {
      parsed = null;
    }
    out.push({
      kind: h.kind,
      key: h.key,
      group: h.group,
      ordinal: h.ordinal,
      rev: h.rev,
      seq: h.seq,
      body: parsed,
    });
  }
  return out;
}

/** Attach each live paper-result row's schema v3 facets from the evidence index, in one indexed read per paper. Only an index row built from the row's own revision counts (lib/facets.js). */
async function attachFacets(ctx, pmid, rows) {
  if (!rows.length) return rows;
  const docs = await ctx.db
    .query("explorerEvidenceIndex")
    .withIndex("by_kind_group", q => q.eq("kind", "paper-result").eq("group", pmid))
    .take(2000);
  return joinFacets(rows, docs, facetSummary);
}

// ---------- Public Read-Only Queries (called live by convex/react Explorer) ----------

export const overview = query({
  args: {},
  handler: async ctx => {
    const stats = await ctx.db.query("explorerStats").withIndex("by_key", q => q.eq("key", "latest")).unique();
    const editions = await ctx.db.query("dataEditions").withIndex("by_seq").order("desc").take(50);
    const promotion = await sequence(ctx, "promotion");
    const published = await sequence(ctx, "published");
    return {
      stats: stats
        ? {
            commit: stats.commit,
            syncedAt: stats.syncedAt,
            editionSeq: stats.editionSeq ?? null,
            editionManifestSha256: stats.editionManifestSha256 ?? null,
            editionContentSha256: stats.editionContentSha256 ?? null,
            totalEntities: stats.totalEntities,
            totalEdges: stats.totalEdges,
            totalEvidenceRows: stats.totalEvidenceRows,
            totalPaperResults: stats.totalPaperResults,
            totalClaims: stats.totalClaims,
            totalDefeaters: stats.totalDefeaters,
            totalOpenDefeaters: stats.totalOpenDefeaters ?? null,
            totalBindings: stats.totalBindings,
            totalCohorts: stats.totalCohorts,
            totalDecisionModels: stats.totalDecisionModels,
            totalSlices: stats.totalSlices,
            totalConflicts: stats.totalConflicts,
            conflictPapers: stats.conflictPapers,
            fullTextPapers: stats.fullTextPapers,
            entityCounts: JSON.parse(stats.entityCountsJson),
            evidenceCounts: JSON.parse(stats.evidenceCountsJson),
            slices: JSON.parse(stats.slicesJson),
            claimFacets: stats.claimFacetsJson ? JSON.parse(stats.claimFacetsJson) : null,
            schemaCatalog: stats.schemaCatalogJson ? JSON.parse(stats.schemaCatalogJson) : null,
          }
        : null,
      tip: {
        seq: promotion?.value ?? 0,
        inFlight: promotion?.inFlight ?? null,
        published: published?.value ?? null,
      },
      editions: editions.map(e => ({
        seq: e.seq,
        manifestSha256: e.manifestSha256,
        contentSha256: e.contentSha256,
        rows: e.rows,
        bytes: e.bytes,
        parentSeq: e.parentSeq ?? null,
      })),
    };
  },
});

export const searchEntities = query({
  args: {
    q: v.optional(v.string()),
    kind: v.optional(v.string()),
    hasFullText: v.optional(v.boolean()),
    hasResults: v.optional(v.boolean()),
    onlyConflicts: v.optional(v.boolean()),
    phase: v.optional(v.string()),
    paperType: v.optional(v.string()),
    status: v.optional(v.string()),
    tag: v.optional(v.string()),
    sort: v.optional(
      v.union(v.literal("name"), v.literal("results"), v.literal("conflicts"), v.literal("year"), v.literal("edges")),
    ),
    cursor: v.optional(v.string()),
    entityIds: v.optional(v.array(v.string())),
    limit: v.optional(v.number()),
  },
  handler: async (
    ctx,
    { q, kind, hasFullText, hasResults, onlyConflicts, phase, paperType, status, tag, sort, cursor, entityIds, limit },
  ) => {
    const take = Math.min(Math.max(limit ?? 40, 1), 100);
    const text = (q ?? "").trim();
    const cleanTag = (tag ?? "").trim();

    // Direct batch lookup by entityId (e.g. payload terms / pinned sets)
    if (entityIds && entityIds.length > 0) {
      const seen = new Set();
      const items = [];
      for (const rawId of entityIds.slice(0, 30)) {
        const id = rawId.trim();
        if (!id || seen.has(id)) continue;
        seen.add(id);
        const hit = await ctx.db
          .query("explorerEntities")
          .withIndex("by_entity_id", idx => idx.eq("entityId", id))
          .unique();
        if (hit && (!kind || hit.kind === kind)) items.push(summaryOf(hit));
      }
      return { items, mode: "ids", continueCursor: null, isDone: true };
    }

    const matchesExtra = doc => {
      if (hasFullText !== undefined && doc.hasFullText !== hasFullText) return false;
      if (hasResults && !(doc.resultCount > 0)) return false;
      if (onlyConflicts && !(doc.conflictCount > 0)) return false;
      if (phase && doc.phase !== phase) return false;
      if (paperType && doc.paperType !== paperType) return false;
      if (status && doc.status !== status) return false;
      if (cleanTag && !(Array.isArray(doc.tags) && doc.tags.includes(cleanTag))) return false;
      return true;
    };

    if (text) {
      // Check exact entityId / PMID / NCT direct hit first so exact IDs always surface at #1
      const exactHits = [];
      const slugCandidate = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      const idCandidates = new Set([text]);
      if (slugCandidate && slugCandidate !== text) idCandidates.add(slugCandidate);
      for (const candidateId of idCandidates) {
        const byId = await ctx.db.query("explorerEntities").withIndex("by_entity_id", idx => idx.eq("entityId", candidateId)).unique();
        if (byId && !exactHits.some(x => x.entityId === byId.entityId) && (!kind || byId.kind === kind) && matchesExtra(byId)) {
          exactHits.push(byId);
        }
      }
      const pmidMatch = text.match(/^(?:pmid[:\s-]*)?(\d{6,9})$/i);
      if (pmidMatch) {
        const byPmid = await ctx.db.query("explorerEntities").withIndex("by_pmid", idx => idx.eq("pmid", pmidMatch[1])).take(3);
        for (const hit of byPmid) {
          if (!exactHits.some(x => x.entityId === hit.entityId) && (!kind || hit.kind === kind) && matchesExtra(hit)) {
            exactHits.push(hit);
          }
        }
      }
      const nctMatch = text.match(/^NCT[\s-]?(\d{6,10})$/i);
      if (nctMatch) {
        const byNct = await ctx.db.query("explorerEntities").withIndex("by_nct", idx => idx.eq("nctId", `NCT${nctMatch[1]}`)).take(3);
        for (const hit of byNct) {
          if (!exactHits.some(x => x.entityId === hit.entityId) && (!kind || hit.kind === kind) && matchesExtra(hit)) {
            exactHits.push(hit);
          }
        }
      }

      // Then records whose whole name is the query, ignoring case and letter/digit punctuation variants
      // (e.g. "keynote 522" -> "KEYNOTE-522", "cll 13" -> "CLL13") without collapsing spaces between letters
      // ("CHOP in" must not match "CHOPIN"). The full-text ranking buries them under records that repeat the
      // words. Only fall back to the broader name search when neither direct ID lookup nor by_name already
      // found an exact match, so exact lookups do not read 64 extra entity documents.
      const isExactNameHit = hit =>
        isExactEntityNameMatch(hit.name, text) && (!kind || hit.kind === kind) && matchesExtra(hit);
      const wordTrialHits = [];
      const directIdentifierHit = Boolean((pmidMatch || nctMatch) && exactHits.length > 0);
      if (!directIdentifierHit) {
        const named = [];
        for (const spelling of new Set([text, text.charAt(0).toUpperCase() + text.slice(1)])) {
          named.push(...(await ctx.db.query("explorerEntities").withIndex("by_name", idx => idx.eq("name", spelling)).take(8)));
        }
        if (!exactHits.some(isExactNameHit) && !named.some(isExactNameHit)) {
          named.push(
            ...(await ctx.db
              .query("explorerEntities")
              .withSearchIndex("search_names", sq => {
                const builder = sq.search("name", text);
                return kind ? builder.eq("kind", kind) : builder;
              })
              .take(NAME_CANDIDATES)),
          );
        }
        // Most connected record first when several share the name.
        for (const hit of named.sort((a, b) => b.edgeCount - a.edgeCount)) {
          if (isExactNameHit(hit)) {
            if (!exactHits.some(x => x.entityId === hit.entityId)) exactHits.push(hit);
          } else if (
            hit.kind === "trial" &&
            (!kind || hit.kind === kind) &&
            matchesExtra(hit) &&
            classifyTrialMatch(hit, text) >= TRIAL_MATCH_TIER.WORD &&
            !exactHits.some(x => x.entityId === hit.entityId) &&
            !wordTrialHits.some(x => x.entityId === hit.entityId)
          ) {
            wordTrialHits.push(hit);
          }
        }
      }

      const hasPostFilter = Boolean(onlyConflicts || hasResults || phase || paperType || status || cleanTag);
      const docs = await ctx.db
        .query("explorerEntities")
        .withSearchIndex("search_entities", sq => {
          let builder = sq.search("searchText", text);
          if (kind) builder = builder.eq("kind", kind);
          if (hasFullText !== undefined) builder = builder.eq("hasFullText", hasFullText);
          return builder;
        })
        .take(hasPostFilter ? Math.min(take * 4, 240) : take);

      const merged = mergeEntitySearchResults({
        exactHits,
        searchDocs: [...wordTrialHits, ...docs.filter(matchesExtra)],
        query: text,
        take,
      });
      return { items: merged.map(summaryOf), mode: "search", continueCursor: null, isDone: true };
    }

    const activeKind = kind || "cancer";
    const defaultOrder =
      activeKind === "paper" || activeKind === "trial"
        ? "results"
        : activeKind === "year"
          ? "year"
          : "edges";
    const order = sort ?? defaultOrder;

    const activeFilterCount =
      (onlyConflicts ? 1 : 0) +
      (hasResults ? 1 : 0) +
      (hasFullText !== undefined ? 1 : 0) +
      (phase ? 1 : 0) +
      (paperType ? 1 : 0) +
      (status ? 1 : 0) +
      (cleanTag ? 1 : 0);

    // Native single-index pagination fast path when no array/tag or cross-facet/sort filter is needed.
    let directQuery = null;
    if (activeFilterCount === 0) {
      if (order === "results") {
        directQuery = ctx.db.query("explorerEntities").withIndex("by_kind_results", idx => idx.eq("kind", activeKind)).order("desc");
      } else if (order === "edges") {
        directQuery = ctx.db.query("explorerEntities").withIndex("by_kind_edges", idx => idx.eq("kind", activeKind)).order("desc");
      } else if (order === "conflicts") {
        directQuery = ctx.db.query("explorerEntities").withIndex("by_kind_conflicts", idx => idx.eq("kind", activeKind)).order("desc");
      } else if (order === "year") {
        directQuery = ctx.db.query("explorerEntities").withIndex("by_kind_year", idx => idx.eq("kind", activeKind)).order("desc");
      } else {
        directQuery = ctx.db.query("explorerEntities").withIndex("by_kind_name", idx => idx.eq("kind", activeKind)).order("asc");
      }
    } else if (activeFilterCount === 1 && !cleanTag) {
      if (onlyConflicts && (!sort || sort === "conflicts")) {
        directQuery = ctx.db
          .query("explorerEntities")
          .withIndex("by_kind_conflicts", idx => idx.eq("kind", activeKind).gt("conflictCount", 0))
          .order("desc");
      } else if (phase && (!sort || sort === "results")) {
        directQuery = ctx.db
          .query("explorerEntities")
          .withIndex("by_kind_phase_results", idx => idx.eq("kind", activeKind).eq("phase", phase))
          .order("desc");
      } else if (paperType && (!sort || sort === "results")) {
        directQuery = ctx.db
          .query("explorerEntities")
          .withIndex("by_kind_paper_type_results", idx => idx.eq("kind", activeKind).eq("paperType", paperType))
          .order("desc");
      } else if (status && order === "edges") {
        directQuery = ctx.db
          .query("explorerEntities")
          .withIndex("by_kind_status_edges", idx => idx.eq("kind", activeKind).eq("status", status))
          .order("desc");
      } else if (status && (!sort || sort === "results")) {
        directQuery = ctx.db
          .query("explorerEntities")
          .withIndex("by_kind_status_results", idx => idx.eq("kind", activeKind).eq("status", status))
          .order("desc");
      } else if (hasFullText !== undefined && (!sort || sort === "results")) {
        directQuery = ctx.db
          .query("explorerEntities")
          .withIndex("by_kind_fulltext_results", idx => idx.eq("kind", activeKind).eq("hasFullText", hasFullText))
          .order("desc");
      } else if (hasResults && (!sort || sort === "results")) {
        directQuery = ctx.db
          .query("explorerEntities")
          .withIndex("by_kind_results", idx => idx.eq("kind", activeKind).gt("resultCount", 0))
          .order("desc");
      }
    }

    if (directQuery && (!cursor || !cursor.startsWith("offset:"))) {
      const result = await directQuery.paginate({ numItems: take, cursor: cursor ?? null });
      return {
        items: result.page.map(summaryOf),
        mode: "browse",
        continueCursor: result.isDone ? null : result.continueCursor,
        isDone: result.isDone,
      };
    }

    // Bounded streaming path for tag filters, combined facets, or explicit sort overrides alongside facets.
    let streamQuery;
    if (order === "name") {
      streamQuery = ctx.db.query("explorerEntities").withIndex("by_kind_name", idx => idx.eq("kind", activeKind)).order("asc");
    } else if (order === "year") {
      streamQuery = ctx.db.query("explorerEntities").withIndex("by_kind_year", idx => idx.eq("kind", activeKind)).order("desc");
    } else if (order === "edges") {
      streamQuery = status
        ? ctx.db.query("explorerEntities").withIndex("by_kind_status_edges", idx => idx.eq("kind", activeKind).eq("status", status)).order("desc")
        : ctx.db.query("explorerEntities").withIndex("by_kind_edges", idx => idx.eq("kind", activeKind)).order("desc");
    } else if (order === "conflicts" || (onlyConflicts && !sort)) {
      streamQuery = onlyConflicts
        ? ctx.db.query("explorerEntities").withIndex("by_kind_conflicts", idx => idx.eq("kind", activeKind).gt("conflictCount", 0)).order("desc")
        : ctx.db.query("explorerEntities").withIndex("by_kind_conflicts", idx => idx.eq("kind", activeKind)).order("desc");
    } else if (phase) {
      streamQuery = ctx.db.query("explorerEntities").withIndex("by_kind_phase_results", idx => idx.eq("kind", activeKind).eq("phase", phase)).order("desc");
    } else if (paperType) {
      streamQuery = ctx.db.query("explorerEntities").withIndex("by_kind_paper_type_results", idx => idx.eq("kind", activeKind).eq("paperType", paperType)).order("desc");
    } else if (status) {
      streamQuery = ctx.db.query("explorerEntities").withIndex("by_kind_status_results", idx => idx.eq("kind", activeKind).eq("status", status)).order("desc");
    } else if (hasFullText !== undefined) {
      streamQuery = ctx.db.query("explorerEntities").withIndex("by_kind_fulltext_results", idx => idx.eq("kind", activeKind).eq("hasFullText", hasFullText)).order("desc");
    } else if (hasResults) {
      streamQuery = ctx.db.query("explorerEntities").withIndex("by_kind_results", idx => idx.eq("kind", activeKind).gt("resultCount", 0)).order("desc");
    } else {
      streamQuery = ctx.db.query("explorerEntities").withIndex("by_kind_results", idx => idx.eq("kind", activeKind)).order("desc");
    }

    const skip = cursor?.startsWith("offset:") ? Math.max(0, Number.parseInt(cursor.slice(7), 10) || 0) : 0;
    const collected = [];
    let matched = 0;
    let scanned = 0;
    let hasMore = false;
    const need = skip + take + 1;
    const maxScan = 3500;

    for await (const doc of streamQuery) {
      scanned++;
      if (matchesExtra(doc)) {
        if (matched >= skip && collected.length < take) {
          collected.push(doc);
        }
        matched++;
        if (matched >= need) {
          hasMore = true;
          break;
        }
      }
      if (scanned >= maxScan) break;
    }

    return {
      items: collected.map(summaryOf),
      mode: "browse",
      continueCursor: hasMore ? `offset:${skip + collected.length}` : null,
      isDone: !hasMore,
    };
  },
});

export const getEntity = query({
  args: { entityId: v.string() },
  handler: async (ctx, { entityId }) => {
    let doc = await ctx.db.query("explorerEntities").withIndex("by_entity_id", q => q.eq("entityId", entityId)).unique();
    if (!doc && /^\d{6,9}$/.test(entityId)) {
      doc = await ctx.db.query("explorerEntities").withIndex("by_pmid", q => q.eq("pmid", entityId)).first();
    }
    if (!doc && /^NCT\d{6,10}$/i.test(entityId)) {
      doc = await ctx.db.query("explorerEntities").withIndex("by_nct", q => q.eq("nctId", entityId.toUpperCase())).first();
    }
    if (!doc) return null;

    const edges = await ctx.db.query("explorerEdges").withIndex("by_from", q => q.eq("fromId", doc.entityId)).take(350);
    const grouped = {};
    for (const edge of edges) {
      (grouped[edge.toKind] ??= []).push({
        toId: edge.toId,
        toKind: edge.toKind,
        toName: edge.toName,
        toTldr: edge.toTldr,
        direction: edge.direction,
        relation: edge.relation,
      });
    }

    // Hydrate live canonical paper-result rows directly from `heads` + `bodies`
    let paperResults = [];
    let linkedPmids = [];
    if (doc.kind === "paper" && doc.pmid) {
      linkedPmids = [doc.pmid];
      const heads = await ctx.db
        .query("heads")
        .withIndex("by_kind_group", q => q.eq("kind", "paper-result").eq("group", doc.pmid))
        .take(120);
      paperResults = await attachFacets(ctx, doc.pmid, await hydrateHeads(ctx, heads));
    } else if (doc.kind === "trial") {
      // Find linked paper entities from edges, resolve their PMIDs, and pull top live results from `heads`+`bodies`
      const paperEdges = (grouped.paper ?? []).slice(0, 6);
      for (const pe of paperEdges) {
        const pdoc = await ctx.db.query("explorerEntities").withIndex("by_entity_id", q => q.eq("entityId", pe.toId)).unique();
        if (pdoc?.pmid && !linkedPmids.includes(pdoc.pmid)) linkedPmids.push(pdoc.pmid);
      }
      for (const pmid of linkedPmids.slice(0, 4)) {
        const heads = await ctx.db
          .query("heads")
          .withIndex("by_kind_group", q => q.eq("kind", "paper-result").eq("group", pmid))
          .take(40);
        const rows = await attachFacets(ctx, pmid, await hydrateHeads(ctx, heads));
        paperResults.push(...rows);
      }
    }

    let trialSpec = null;
    if (doc.kind === "trial") {
      // Match strictly by trialId: separate trials can share an NCT id (e.g. i-spy-2 / i-spy-2-2).
      const specDoc = await ctx.db
        .query("trialSpecs")
        .withIndex("by_trial_id", q => q.eq("trialId", doc.entityId))
        .unique();
      if (specDoc) trialSpec = trialSpecView(specDoc);
    }

    return {
      entity: summaryOf(doc),
      payload: JSON.parse(doc.payload),
      edgesByKind: grouped,
      totalEdgesLoaded: edges.length,
      linkedPmids,
      paperResults,
      ...(trialSpec ? { trialSpec } : {}),
    };
  },
});

export const getTrialSpec = query({
  args: {
    trialId: v.optional(v.string()),
    nctId: v.optional(v.string()),
  },
  handler: async (ctx, { trialId, nctId }) => {
    let doc = null;
    if (trialId) {
      doc = await ctx.db
        .query("trialSpecs")
        .withIndex("by_trial_id", q => q.eq("trialId", trialId))
        .unique();
    }
    if (!doc && nctId) {
      doc = await ctx.db
        .query("trialSpecs")
        .withIndex("by_nct_id", q => q.eq("nctId", nctId.toUpperCase()))
        .first();
    }
    return doc ? trialSpecView(doc) : null;
  },
});

export const getPaperResults = query({
  args: {
    pmid: v.string(),
    onlyConflicts: v.optional(v.boolean()),
    limit: v.optional(v.number()),
    includeProvenance: v.optional(v.boolean()),
  },
  handler: async (ctx, { pmid, onlyConflicts, limit, includeProvenance }) => {
    const take = Math.min(Math.max(limit ?? 150, 1), 300);
    const heads = await ctx.db
      .query("heads")
      .withIndex("by_kind_group", q => q.eq("kind", "paper-result").eq("group", pmid))
      .take(take);
    let rows = await attachFacets(ctx, pmid, await hydrateHeads(ctx, heads));
    if (onlyConflicts) {
      rows = rows.filter(r => r.body && typeof r.body === "object" && r.body.sourceConflict);
    }
    const paper = await ctx.db.query("explorerEntities").withIndex("by_pmid", q => q.eq("pmid", pmid)).first();
    if (!includeProvenance) {
      return {
        pmid,
        paper: paper ? summaryOf(paper) : null,
        rows,
      };
    }

    const active = activeSurfacedTargets(rows);
    let sidecarRow = null;
    const provenanceRows = [];
    let provenanceRowsTruncated = false;

    if (active.any) {
      sidecarRow = await ctx.db
        .query("backfillSidecars")
        .withIndex("by_pmid", q => q.eq("pmid", pmid))
        .unique();

      let remaining = MAX_PROVENANCE_ROWS;
      const targets = [
        ...(active.analysis ? ["analysis"] : []),
        ...(active.subgroupFamily ? ["subgroupFamily"] : []),
      ];
      for (const target of targets) {
        if (remaining <= 0) {
          provenanceRowsTruncated = true;
          break;
        }
        const prefix = `${pmid}:${target}:`;
        const upper = `${pmid}:${target};`;
        const batch = await ctx.db
          .query("backfillProvenance")
          .withIndex("by_pmid", q => q.eq("pmid", pmid).gte("key", prefix).lt("key", upper))
          .take(remaining + 1);
        if (batch.length > remaining) {
          provenanceRowsTruncated = true;
          provenanceRows.push(...batch.slice(0, remaining));
          remaining = 0;
        } else {
          provenanceRows.push(...batch);
          remaining -= batch.length;
        }
      }
    }

    return {
      pmid,
      paper: paper ? summaryOf(paper) : null,
      rows,
      backfillProvenance: buildBackfillProvenance({
        rows,
        sidecarRow,
        provenanceRows,
        provenanceRowsTruncated,
      }),
    };
  },
});

export const searchEvidence = query({
  args: {
    q: v.optional(v.string()),
    kind: v.optional(v.string()),
    group: v.optional(v.string()),
    hasConflict: v.optional(v.boolean()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { q, kind, group, hasConflict, limit }) => {
    const take = Math.min(Math.max(limit ?? 30, 1), 80);
    // Rows whose head has moved on are dropped below, so read a bounded window of candidates past the requested count
    // and stop once enough current ones are found. A stale first hit must not hide the valid second one.
    const candidates = candidateWindow(take);
    const text = (q ?? "").trim();
    let docs;
    if (text) {
      docs = await ctx.db
        .query("explorerEvidenceIndex")
        .withSearchIndex("search_evidence", sq => {
          let builder = sq.search("searchText", text);
          if (kind) builder = builder.eq("kind", kind);
          if (group) builder = builder.eq("group", group);
          if (hasConflict !== undefined) builder = builder.eq("hasConflict", hasConflict);
          return builder;
        })
        .take(candidates);
    } else if (hasConflict === true) {
      docs = await ctx.db
        .query("explorerEvidenceIndex")
        .withIndex("by_conflict", idx => {
          const base = idx.eq("hasConflict", true);
          if (kind && group) return base.eq("kind", kind).eq("group", group);
          if (kind) return base.eq("kind", kind);
          return base;
        })
        .take(candidates);
    } else if (kind && group) {
      docs = await ctx.db
        .query("explorerEvidenceIndex")
        .withIndex("by_kind_group", idx => idx.eq("kind", kind).eq("group", group))
        .take(candidates);
    } else if (kind) {
      docs = await ctx.db
        .query("explorerEvidenceIndex")
        .withIndex("by_kind_group", idx => idx.eq("kind", kind))
        .take(candidates);
    } else {
      docs = await ctx.db
        .query("explorerEvidenceIndex")
        .withIndex("by_conflict", idx => idx.eq("hasConflict", true))
        .take(candidates);
    }

    // Current results only: an index row whose head has moved on, or been retired, is dropped (lib/facets.js).
    const items = [];
    for (const d of docs) {
      const head = await ctx.db
        .query("heads")
        .withIndex("by_kind_key", hq => hq.eq("kind", d.kind).eq("key", d.key))
        .unique();
      if (!describesLiveHead(head, d)) continue;
      const body = await ctx.db.query("bodies").withIndex("by_rev", bq => bq.eq("rev", d.rev)).unique();
      items.push({
        kind: d.kind,
        key: d.key,
        group: d.group ?? null,
        rev: d.rev,
        title: d.title,
        subtitle: d.subtitle ?? null,
        hasConflict: d.hasConflict,
        conflictNote: d.conflictNote ?? null,
        ...conflictSummary(d),
        resultKind: d.resultKind ?? null,
        entityId: d.entityId ?? null,
        ...(Object.keys(facetSummary(d)).length ? { facets: facetSummary(d) } : {}),
        body: body ? JSON.parse(body.json) : null,
      });
      if (items.length >= take) break;
    }
    // A full window that did not yield enough current rows may hide valid ones beyond it. Say so instead of returning a
    // short list as if it were everything.
    return { items, incomplete: items.length < take && docs.length >= candidates };
  },
});

export const searchClaims = query({
  args: {
    q: v.optional(v.string()),
    claimId: v.optional(v.string()),
    claimKey: v.optional(v.string()),
    paperId: v.optional(v.string()),
    pmid: v.optional(v.string()),
    pmids: v.optional(v.array(v.string())),
    cancer: v.optional(v.string()),
    subtype: v.optional(v.string()),
    setting: v.optional(v.string()),
    stage: v.optional(v.string()),
    rcb: v.optional(v.string()),
    drug: v.optional(v.string()),
    target: v.optional(v.string()),
    payload: v.optional(v.string()),
    endpoint: v.optional(v.string()),
    claimKind: v.optional(v.string()),
    sliceId: v.optional(v.string()),
    signal: v.optional(v.string()),
    hasConflict: v.optional(v.boolean()),
    hideZero: v.optional(v.boolean()),
    inDecision: v.optional(v.boolean()),
    transfer: v.optional(v.union(v.literal("typed"), v.literal("contested"))),
    sort: v.optional(v.union(v.literal("priority"), v.literal("relevance"), v.literal("newest"))),
    offset: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (
    ctx,
    {
      q,
      claimId,
      claimKey,
      paperId,
      pmid,
      pmids,
      cancer,
      subtype,
      setting,
      stage,
      rcb,
      drug,
      target,
      payload,
      endpoint,
      claimKind,
      sliceId,
      signal,
      hasConflict,
      hideZero,
      inDecision,
      transfer,
      sort,
      offset,
      limit,
    },
  ) => {
    const take = Math.min(Math.max(Math.floor(limit ?? 50), 1), 80);
    const start = Math.max(0, Math.floor(offset ?? 0));
    const text = (q ?? "").trim();
    const exactKey = (claimKey ?? "").trim();
    const exactId = (claimId ?? "").trim();
    const exactPaperId = (paperId ?? "").trim();
    const exactPmid = (pmid ?? "").trim();
    const pmidList = [...new Set((pmids ?? []).map(p => p.trim()).filter(Boolean))].slice(0, 8);
    const pmidSet = pmidList.length ? new Set(pmidList) : null;
    const exactSignal = signal && signal !== "clinical" ? signal : undefined;
    const activeSort = sort ?? (text ? "relevance" : "priority");

    // Load lightweight stats/checkpoints once when needed for global routing or O(1) deep offset seeks.
    let cachedStats = null;
    let cachedCp = null;
    const loadCheckpoints = async () => {
      if (cachedStats === null) {
        cachedStats =
          (await ctx.db.query("explorerStats").withIndex("by_key", sq => sq.eq("key", "latest")).unique()) ?? false;
        if (cachedStats && cachedStats.claimCheckpointsJson) {
          try {
            cachedCp = JSON.parse(cachedStats.claimCheckpointsJson);
          } catch {
            cachedCp = null;
          }
        }
      }
      return cachedCp;
    };

    // Infer cancer automatically when any active structured facet belongs uniquely to a single cancer
    // (e.g. triple-negative -> breast-cancer, rcb-ii -> breast-cancer) so global queries get exact B-tree completeness.
    let effectiveCancer = cancer;
    if (
      !effectiveCancer &&
      !exactKey &&
      !exactId &&
      !exactPaperId &&
      !exactPmid &&
      !pmidList.length &&
      !sliceId &&
      (subtype || rcb || drug || target || payload || stage)
    ) {
      const cp = await loadCheckpoints();
      const sc = cp?.singleCancer;
      const mapped =
        (rcb && sc?.rcb?.[rcb]) ||
        (subtype && (sc?.subtype?.[subtype] ?? cp?.subtypeToCancer?.[subtype])) ||
        (payload && sc?.payload?.[payload]) ||
        (drug && sc?.drug?.[drug]) ||
        (target && sc?.target?.[target]) ||
        (stage && sc?.stage?.[stage]);
      if (mapped) effectiveCancer = mapped;
    }

    const matchesTransfer = (d, mode) => {
      if (!mode) return true;
      const typed = Boolean(d.hasTypedAssumptions) || Boolean(d.assumptionsJson && d.assumptionsJson !== "[]");
      if (mode === "typed") return typed;
      if (!typed) return false;
      if (d.hasContestedAssumptions !== undefined) return Boolean(d.hasContestedAssumptions);
      if (!d.assumptionsJson) return false;
      try {
        const arr = JSON.parse(d.assumptionsJson);
        return Array.isArray(arr) && arr.some(a => a && a.status === "contested");
      } catch {
        return false;
      }
    };

    const matchesFilters = d => {
      if (exactPaperId && d.paperId !== exactPaperId) return false;
      if (exactPmid && d.pmid !== exactPmid) return false;
      if (pmidSet && (!d.pmid || !pmidSet.has(d.pmid))) return false;
      if (effectiveCancer && d.cancer !== effectiveCancer) return false;
      if (claimKind && d.claimKind !== claimKind) return false;
      if (endpoint && d.endpoint !== endpoint) return false;
      if (sliceId && d.sliceId !== sliceId) return false;
      if (exactSignal && d.signal !== exactSignal) return false;
      if (signal === "clinical" && d.signal === "conduct") return false;
      if (hasConflict !== undefined && Boolean(d.hasConflict) !== hasConflict) return false;
      if (hideZero && d.isZeroCount) return false;
      if (inDecision !== undefined && Boolean(d.inDecision) !== inDecision) return false;
      if (transfer && !matchesTransfer(d, transfer)) return false;
      if (subtype && !d.subtypes.includes(subtype)) return false;
      if (setting && !d.settings.includes(setting) && !d.settingAliases?.includes(setting)) return false;
      if (stage && !d.stages.includes(stage)) return false;
      if (rcb && !d.rcb.includes(rcb)) return false;
      if (drug && !d.drugs.includes(drug)) return false;
      if (target && !d.targets.includes(target)) return false;
      if (payload && !d.payloads.includes(payload)) return false;
      if (text && !matchesFreeText(d, text)) return false;
      return true;
    };

    let page = [];
    let totalMatched = 0;
    let hasMore = false;
    let truncated = false;
    let truncationReason = null;

    const hasOtherArrayFacet = Boolean(subtype || stage || rcb || drug || target || payload);
    const onlySetting = setting && !hasOtherArrayFacet;
    const hasArrayFacet = Boolean(setting || hasOtherArrayFacet);
    const useStreamingBrowse =
      !exactKey &&
      !exactId &&
      !exactPaperId &&
      !exactPmid &&
      !pmidList.length &&
      !sliceId &&
      !effectiveCancer &&
      inDecision !== true &&
      hasConflict !== true &&
      exactSignal !== "conduct" &&
      !text &&
      (!hasArrayFacet || (onlySetting && Array.isArray((await loadCheckpoints())?.settingPriority?.[setting])));

    // Helper: stream a B-tree query with a hard scan cap so large cancers (e.g. breast-cancer with 5,700+ rows)
    // never exceed Convex's per-query byte/read limit when calling `.collect()`.
    const streamBounded = async (
      streamQuery,
      {
        skip = start,
        limitCount = take,
        maxScan = 2000,
        exactTotalCount = null,
        countAll = false,
        noPostFilter = false,
      } = {},
    ) => {
      const collected = [];
      let matched = 0;
      let scanned = 0;
      let hitEnd = true;
      const need = skip + limitCount + (exactTotalCount !== null ? 0 : 1);
      if (noPostFilter && !countAll) {
        const cap = Math.min(need, maxScan);
        const rows = await streamQuery.take(cap);
        scanned = rows.length;
        for (const d of rows) {
          if (matchesFilters(d)) {
            if (matched >= skip && collected.length < limitCount) collected.push(d);
            matched++;
          }
        }
        hitEnd = rows.length < cap;
      } else {
        for await (const d of streamQuery) {
          scanned++;
          if (matchesFilters(d)) {
            if (matched >= skip && collected.length < limitCount) collected.push(d);
            matched++;
            if (!countAll && matched >= need) {
              hitEnd = false;
              break;
            }
          }
          if (scanned >= maxScan) {
            hitEnd = false;
            break;
          }
        }
      }
      const total = exactTotalCount !== null ? exactTotalCount : matched;
      const isTruncated = exactTotalCount === null && !hitEnd;
      const more =
        exactTotalCount !== null
          ? skip + collected.length < exactTotalCount
          : matched > skip + limitCount || (isTruncated && collected.length === limitCount);
      return { collected, total, isTruncated, more };
    };

    const getSliceTotal = async targetSliceId => {
      await loadCheckpoints();
      if (cachedStats && cachedStats.slicesJson) {
        try {
          const parsed = JSON.parse(cachedStats.slicesJson);
          const hit = Array.isArray(parsed)
            ? parsed.find(s => s && s.id === targetSliceId)
            : null;
          if (hit && typeof hit.claims === "number") return hit.claims;
        } catch {
          /* ignore */
        }
      }
      return null;
    };

    const getCancerTotal = async cancerSlug => {
      await loadCheckpoints();
      if (cachedStats && cachedStats.claimFacetsJson) {
        try {
          const parsed = JSON.parse(cachedStats.claimFacetsJson);
          const hit = Array.isArray(parsed?.cancers)
            ? parsed.cancers.find(c => c && c.value === cancerSlug)
            : null;
          if (hit && typeof hit.count === "number") return hit.count;
        } catch {
          /* ignore */
        }
      }
      return null;
    };

    if (useStreamingBrowse) {
      const cp = await loadCheckpoints();
      const step = (onlySetting && cp?.settingSteps?.[setting]) || cp?.step || 400;

      // Helper: stream across 1..3 B-tree range segments starting at an exact checkpoint key.
      const streamSegments = async (segments, skipCount, maxScan) => {
        const collected = [];
        let matched = 0;
        let scanned = 0;
        let hitEnd = true;
        // An exact checkpoint total already answers hasMore.
        const need = skipCount + take + (exactTotal === null ? 1 : 0);
        const cpCoversAllFilters = !onlySetting && !hideZero && effSignal !== "clinical" && !transfer;
        outer: for (const seg of segments) {
          const rows = exactTotal !== null && cpCoversAllFilters
            ? await seg.take(Math.min(need - matched, maxScan - scanned))
            : seg;
          for await (const d of rows) {
            scanned++;
            if (matchesFilters(d)) {
              if (matched >= skipCount && collected.length < take) collected.push(d);
              matched++;
              if (matched >= need) {
                hitEnd = false;
                break outer;
              }
            }
            if (scanned >= maxScan) {
              hitEnd = false;
              break outer;
            }
          }
        }
        return { collected, matched, hitEnd, hitScanCap: scanned >= maxScan };
      };

      const makePrioSegments = (indexName, eqPairs, cpScore, ck) => {
        const applyEq = idx => {
          let b = idx;
          for (const [f, v] of eqPairs) b = b.eq(f, v);
          return b;
        };
        return [
          ctx.db
            .query("explorerClaims")
            .withIndex(indexName, idx => applyEq(idx).eq("priorityScore", cpScore).lte("claimKey", ck))
            .order("desc"),
          ctx.db
            .query("explorerClaims")
            .withIndex(indexName, idx => applyEq(idx).lt("priorityScore", cpScore))
            .order("desc"),
        ];
      };

      const makeNewestSegments = (indexName, eqPairs, cy, cpScore, ck) => {
        const applyEq = idx => {
          let b = idx;
          for (const [f, v] of eqPairs) b = b.eq(f, v);
          return b;
        };
        return [
          ctx.db
            .query("explorerClaims")
            .withIndex(indexName, idx =>
              applyEq(idx).eq("paperYearSort", cy).eq("priorityScore", cpScore).lte("claimKey", ck),
            )
            .order("desc"),
          ctx.db
            .query("explorerClaims")
            .withIndex(indexName, idx => applyEq(idx).eq("paperYearSort", cy).lt("priorityScore", cpScore))
            .order("desc"),
          ctx.db
            .query("explorerClaims")
            .withIndex(indexName, idx => applyEq(idx).lt("paperYearSort", cy))
            .order("desc"),
        ];
      };

      // Eliminate mathematically redundant predicates for checkpoint routing (matchesFilters still checks all args).
      let effSignal = signal;
      let effExactSignal = exactSignal;
      if (cp) {
        if (
          effSignal === "clinical" &&
          ((endpoint && !cp.endpointHasConduct?.[endpoint]) || (claimKind && cp.kindPureClinical?.[claimKind]))
        ) {
          effSignal = "";
        }
        if (
          effExactSignal &&
          claimKind &&
          endpoint &&
          cp.kindEndpointPureSignal?.[`${claimKind}|${endpoint}`] === effExactSignal
        ) {
          effSignal = "";
          effExactSignal = "";
        }
      }

      const baseFilterCount =
        (effSignal ? 1 : 0) +
        (endpoint ? 1 : 0) +
        (claimKind ? 1 : 0) +
        (inDecision !== undefined ? 1 : 0) +
        (hasConflict !== undefined ? 1 : 0) +
        (transfer ? 1 : 0);
      const singleFilterCount = baseFilterCount + (hideZero ? 1 : 0);

      let checkpointList = null;
      let exactTotal = null;
      let cpSpec = null;

      if (cp) {
        const isNewest = activeSort === "newest";
        if (onlySetting) {
          if (singleFilterCount === 0 && cp.settingPriority?.[setting]) {
            checkpointList = isNewest ? cp.settingNewest?.[setting] : cp.settingPriority[setting];
            exactTotal = cp.totals?.setting?.[setting] ?? null;
            cpSpec = { isNewest, index: isNewest ? "by_newest" : "by_priority", eqPairs: [] };
          }
        } else if (singleFilterCount === 0) {
          checkpointList = isNewest ? cp.newest : cp.priority;
          exactTotal = cp.totals?.all ?? null;
          cpSpec = { isNewest, index: isNewest ? "by_newest" : "by_priority", eqPairs: [] };
        } else if (hideZero && baseFilterCount >= 1 && baseFilterCount <= 2) {
          // Check precomputed non-zero checkpoints for high-volume single & 2-filter indexed combinations.
          let nzKey = null;
          let nzSpec = null;
          if (baseFilterCount === 1) {
            if (effExactSignal === "safety" || effExactSignal === "efficacy") {
              nzKey = `sig:${effExactSignal}`;
              nzSpec = {
                isNewest,
                index: isNewest ? "by_signal_newest" : "by_signal_priority",
                eqPairs: [["signal", effExactSignal]],
              };
            } else if (claimKind) {
              nzKey = `kind:${claimKind}`;
              nzSpec = {
                isNewest,
                index: isNewest ? "by_kind_newest" : "by_kind_priority",
                eqPairs: [["claimKind", claimKind]],
              };
            } else if (endpoint) {
              nzKey = `ep:${endpoint}`;
              nzSpec = {
                isNewest,
                index: isNewest ? "by_endpoint_newest" : "by_endpoint_priority",
                eqPairs: [["endpoint", endpoint]],
              };
            }
          } else if (baseFilterCount === 2) {
            if (claimKind && endpoint) {
              nzKey = `ke:${claimKind}|${endpoint}`;
              nzSpec = {
                isNewest,
                index: isNewest ? "by_kind_endpoint_newest" : "by_kind_endpoint_priority",
                eqPairs: [
                  ["claimKind", claimKind],
                  ["endpoint", endpoint],
                ],
              };
            } else if (claimKind && effExactSignal) {
              nzKey = `ks:${claimKind}|${effExactSignal}`;
              nzSpec = {
                isNewest,
                index: isNewest ? "by_kind_signal_newest" : "by_kind_signal_priority",
                eqPairs: [
                  ["claimKind", claimKind],
                  ["signal", effExactSignal],
                ],
              };
            } else if (endpoint && effExactSignal) {
              nzKey = `es:${endpoint}|${effExactSignal}`;
              nzSpec = {
                isNewest,
                index: isNewest ? "by_endpoint_signal_newest" : "by_endpoint_signal_priority",
                eqPairs: [
                  ["endpoint", endpoint],
                  ["signal", effExactSignal],
                ],
              };
            }
          }
          if (nzKey && nzSpec) {
            const nzList = isNewest ? cp.nonZeroNewestMap?.[nzKey] : cp.nonZeroPrioMap?.[nzKey];
            if (nzList) {
              checkpointList = nzList;
              exactTotal = cp.totals?.nonZeroMap?.[nzKey] ?? null;
              cpSpec = nzSpec;
            }
          }
        } else if (singleFilterCount === 1) {
          if (effExactSignal === "safety") {
            checkpointList = isNewest ? cp.newestSignalSafety : cp.signalSafety;
            exactTotal = cp.totals?.signal?.safety ?? null;
            cpSpec = {
              isNewest,
              index: isNewest ? "by_signal_newest" : "by_signal_priority",
              eqPairs: [["signal", "safety"]],
            };
          } else if (effExactSignal === "efficacy") {
            checkpointList = isNewest ? cp.newestSignalEfficacy : cp.signalEfficacy;
            exactTotal = cp.totals?.signal?.efficacy ?? null;
            cpSpec = {
              isNewest,
              index: isNewest ? "by_signal_newest" : "by_signal_priority",
              eqPairs: [["signal", "efficacy"]],
            };
          } else if (effSignal === "clinical") {
            checkpointList = isNewest ? cp.newestSignalClinical : cp.signalClinical;
            exactTotal = cp.totals?.signal?.clinical ?? null;
            cpSpec = { isNewest, index: isNewest ? "by_newest" : "by_priority", eqPairs: [] };
          } else if (inDecision === false) {
            checkpointList = isNewest ? cp.newestInDecisionFalse : cp.inDecisionFalse;
            exactTotal = cp.totals?.inDecision?.false ?? null;
            cpSpec = {
              isNewest,
              index: isNewest ? "by_decision_newest" : "by_decision_priority",
              eqPairs: [["inDecision", false]],
            };
          } else if (hasConflict === false) {
            checkpointList = isNewest ? cp.newestHasConflictFalse : cp.hasConflictFalse;
            exactTotal = cp.totals?.hasConflict?.false ?? null;
            cpSpec = {
              isNewest,
              index: isNewest ? "by_conflict_newest" : "by_conflict_priority",
              eqPairs: [["hasConflict", false]],
            };
          } else if (hideZero) {
            checkpointList = isNewest ? cp.newestNonZero : cp.nonZero;
            exactTotal = cp.totals?.nonZero ?? null;
            cpSpec = { isNewest, index: isNewest ? "by_newest" : "by_priority", eqPairs: [] };
          } else if (claimKind) {
            checkpointList = isNewest ? cp.kindNewest?.[claimKind] : cp.kindPriority?.[claimKind];
            exactTotal = cp.totals?.claimKind?.[claimKind] ?? 0;
            cpSpec = {
              isNewest,
              index: isNewest ? "by_kind_newest" : "by_kind_priority",
              eqPairs: [["claimKind", claimKind]],
            };
          } else if (endpoint) {
            checkpointList = isNewest ? cp.endpointNewest?.[endpoint] : cp.endpointPriority?.[endpoint];
            exactTotal = cp.totals?.endpoint?.[endpoint] ?? 0;
            cpSpec = {
              isNewest,
              index: isNewest ? "by_endpoint_newest" : "by_endpoint_priority",
              eqPairs: [["endpoint", endpoint]],
            };
          }
        } else if (singleFilterCount === 2) {
          if (claimKind && endpoint) {
            const ke = `${claimKind}|${endpoint}`;
            const list = isNewest ? cp.kindEndpointNewest?.[ke] : cp.kindEndpointPriority?.[ke];
            if (list) {
              checkpointList = list;
              exactTotal = cp.totals?.kindEndpoint?.[ke] ?? null;
              cpSpec = {
                isNewest,
                index: isNewest ? "by_kind_endpoint_newest" : "by_kind_endpoint_priority",
                eqPairs: [
                  ["claimKind", claimKind],
                  ["endpoint", endpoint],
                ],
              };
            }
          } else if (claimKind && effExactSignal) {
            const ks = `${claimKind}|${effExactSignal}`;
            const list = isNewest ? cp.kindSignalNewest?.[ks] : cp.kindSignalPriority?.[ks];
            if (list) {
              checkpointList = list;
              exactTotal = cp.totals?.kindSignal?.[ks] ?? null;
              cpSpec = {
                isNewest,
                index: isNewest ? "by_kind_signal_newest" : "by_kind_signal_priority",
                eqPairs: [
                  ["claimKind", claimKind],
                  ["signal", effExactSignal],
                ],
              };
            }
          } else if (endpoint && effExactSignal) {
            const es = `${endpoint}|${effExactSignal}`;
            const list = isNewest ? cp.endpointSignalNewest?.[es] : cp.endpointSignalPriority?.[es];
            if (list) {
              checkpointList = list;
              exactTotal = cp.totals?.endpointSignal?.[es] ?? null;
              cpSpec = {
                isNewest,
                index: isNewest ? "by_endpoint_signal_newest" : "by_endpoint_signal_priority",
                eqPairs: [
                  ["endpoint", endpoint],
                  ["signal", effExactSignal],
                ],
              };
            }
          } else if (effExactSignal && inDecision === false && cp.signalDecFalsePriority?.[effExactSignal]) {
            checkpointList = isNewest ? cp.signalDecFalseNewest?.[effExactSignal] : cp.signalDecFalsePriority[effExactSignal];
            exactTotal = cp.totals?.signalDecFalse?.[effExactSignal] ?? null;
            cpSpec = {
              isNewest,
              index: isNewest ? "by_signal_decision_newest" : "by_signal_decision_priority",
              eqPairs: [
                ["signal", effExactSignal],
                ["inDecision", false],
              ],
            };
          }
        }
      }

      if (exactTotal !== null && start >= exactTotal) {
        page = [];
        totalMatched = exactTotal;
        hasMore = false;
        truncated = false;
      } else if (checkpointList && checkpointList.length > 0 && cpSpec) {
        const cpIdx = Math.min(Math.floor(start / step), checkpointList.length - 1);
        const rem = start - cpIdx * step;
        const entry = checkpointList[cpIdx];
        const segments = cpSpec.isNewest
          ? makeNewestSegments(cpSpec.index, cpSpec.eqPairs, entry[0], entry[1], entry[2])
          : makePrioSegments(cpSpec.index, cpSpec.eqPairs, entry[0], entry[1]);
        const res = await streamSegments(segments, rem, 3500);
        page = res.collected;
        totalMatched = exactTotal ?? cpIdx * step + res.matched;
        truncated = res.hitScanCap && page.length < take;
        if (truncated) truncationReason = "scan";
        hasMore = exactTotal !== null ? !truncated && start + page.length < exactTotal : res.matched > rem + take;
      } else {
        // Fallback bounded stream for compound multi-filter global combinations (safe <= 3,500 docs so it never hits 16 MiB).
        // Always choose the SMALLEST indexed candidate population using precomputed checkpoint counts so selective
        // endpoints (e.g. early-death: 24, pCR: 211) or kind+signal pairs (rate+safety: 24) scan 100% completely.
        const isNewest = activeSort === "newest";
        const streamOptions = [];
        if (claimKind && endpoint) {
          const ke = `${claimKind}|${endpoint}`;
          const cnt =
            cp?.totals?.kindEndpoint?.[ke] ??
            Math.min(cp?.totals?.endpoint?.[endpoint] ?? 400, cp?.totals?.claimKind?.[claimKind] ?? 400);
          streamOptions.push({
            count: cnt,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_kind_endpoint_newest" : "by_kind_endpoint_priority", idx =>
                  idx.eq("claimKind", claimKind).eq("endpoint", endpoint),
                )
                .order("desc"),
          });
        }
        if (claimKind && exactSignal) {
          const ks = `${claimKind}|${exactSignal}`;
          const cnt = cp?.totals?.kindSignal?.[ks] ?? 400;
          streamOptions.push({
            count: cnt,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_kind_signal_newest" : "by_kind_signal_priority", idx =>
                  idx.eq("claimKind", claimKind).eq("signal", exactSignal),
                )
                .order("desc"),
          });
        }
        if (endpoint && exactSignal) {
          const es = `${endpoint}|${exactSignal}`;
          const cnt =
            cp?.totals?.endpointSignal?.[es] ??
            Math.min(cp?.totals?.endpoint?.[endpoint] ?? 400, cp?.totals?.signal?.[exactSignal] ?? 400);
          streamOptions.push({
            count: cnt,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_endpoint_signal_newest" : "by_endpoint_signal_priority", idx =>
                  idx.eq("endpoint", endpoint).eq("signal", exactSignal),
                )
                .order("desc"),
          });
        }
        if (exactSignal && inDecision !== undefined) {
          const cnt =
            inDecision === false
              ? (cp?.totals?.signalDecFalse?.[exactSignal] ?? cp?.totals?.signal?.[exactSignal] ?? 999999)
              : (cp?.totals?.inDecision?.true ?? 999999);
          streamOptions.push({
            count: cnt,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_signal_decision_newest" : "by_signal_decision_priority", idx =>
                  idx.eq("signal", exactSignal).eq("inDecision", inDecision),
                )
                .order("desc"),
          });
        }
        if (endpoint) {
          streamOptions.push({
            count: cp?.totals?.endpoint?.[endpoint] ?? 999999,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_endpoint_newest" : "by_endpoint_priority", idx => idx.eq("endpoint", endpoint))
                .order("desc"),
          });
        }
        if (transfer) {
          // Scan by `hasTypedAssumptions` for both "typed" and "contested" so legacy rows synced before
          // `hasContestedAssumptions` was backfilled still match accurately within the 3,500-doc exact scan window.
          streamOptions.push({
            count: cp?.totals?.transfer?.typed ?? cp?.totals?.claimKind?.translation ?? 2000,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_transfer_newest" : "by_transfer_priority", idx =>
                  idx.eq("hasTypedAssumptions", true),
                )
                .order("desc"),
          });
        }
        if (claimKind) {
          streamOptions.push({
            count: cp?.totals?.claimKind?.[claimKind] ?? 999999,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_kind_newest" : "by_kind_priority", idx => idx.eq("claimKind", claimKind))
                .order("desc"),
          });
        }
        if (exactSignal) {
          streamOptions.push({
            count: cp?.totals?.signal?.[exactSignal] ?? 999999,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_signal_newest" : "by_signal_priority", idx => idx.eq("signal", exactSignal))
                .order("desc"),
          });
        }
        if (inDecision !== undefined) {
          streamOptions.push({
            count: cp?.totals?.inDecision?.[String(inDecision)] ?? 999999,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_decision_newest" : "by_decision_priority", idx =>
                  idx.eq("inDecision", inDecision),
                )
                .order("desc"),
          });
        }
        if (hasConflict !== undefined) {
          streamOptions.push({
            count: cp?.totals?.hasConflict?.[String(hasConflict)] ?? 999999,
            build: () =>
              ctx.db
                .query("explorerClaims")
                .withIndex(isNewest ? "by_conflict_newest" : "by_conflict_priority", idx =>
                  idx.eq("hasConflict", hasConflict),
                )
                .order("desc"),
          });
        }
        streamOptions.sort((a, b) => a.count - b.count);
        const bestStreamOpt = streamOptions[0];
        const stream = bestStreamOpt
          ? bestStreamOpt.build()
          : ctx.db
              .query("explorerClaims")
              .withIndex(isNewest ? "by_newest" : "by_priority")
              .order("desc");

        // When the smallest candidate index fits within 3,500 docs, scan all of it so totalMatched is 100% exact!
        const smallEnoughForExactCount = Boolean(bestStreamOpt && bestStreamOpt.count <= 3500);
        let collected = [];
        let matched = 0;
        let scanned = 0;
        let hitEnd = true;
        const need = start + take + 1;
        for await (const d of stream) {
          scanned++;
          if (matchesFilters(d)) {
            if (matched >= start && collected.length < take) collected.push(d);
            matched++;
            if (!smallEnoughForExactCount && matched >= need) {
              hitEnd = false;
              break;
            }
          }
          if (scanned >= 3500) {
            hitEnd = false;
            break;
          }
        }
        page = collected;
        totalMatched = matched;
        truncated = !hitEnd;
        if (truncated) truncationReason = "scan";
        hasMore = matched > start + take || (truncated && page.length === take);
      }
    } else {
      let docs = [];
      let usedSearchIndex = false;
      let mergedMultiWord = false;

      const cancerFacetTotal = effectiveCancer ? await getCancerTotal(effectiveCancer) : null;
      const isLargeCancer = Boolean(effectiveCancer && (cancerFacetTotal === null || cancerFacetTotal > 1500));
      const hasSelectiveLargeCancerFacet = Boolean(isLargeCancer && (drug || target || payload || rcb));
      let handledByStream = false;

      if (exactKey) {
        const one = await ctx.db
          .query("explorerClaims")
          .withIndex("by_claim_key", idx => idx.eq("claimKey", exactKey))
          .unique();
        docs = one ? [one] : [];
      } else if (exactId) {
        docs = await ctx.db
          .query("explorerClaims")
          .withIndex("by_claim_id", idx => idx.eq("claimId", exactId))
          .collect();
      } else if (exactPaperId) {
        docs = await ctx.db
          .query("explorerClaims")
          .withIndex("by_paper_id", idx => idx.eq("paperId", exactPaperId))
          .order("desc")
          .collect();
      } else if (exactPmid) {
        docs = await ctx.db
          .query("explorerClaims")
          .withIndex("by_pmid", idx => idx.eq("pmid", exactPmid))
          .order("desc")
          .collect();
      } else if (pmidList.length > 0) {
        const seen = new Set();
        const buckets = await Promise.all(
          pmidList.map(p =>
            ctx.db
              .query("explorerClaims")
              .withIndex("by_pmid", idx => idx.eq("pmid", p))
              .order("desc")
              .take(150),
          ),
        );
        for (const bucket of buckets) {
          for (const d of bucket) {
            if (!seen.has(d.claimKey)) {
              seen.add(d.claimKey);
              docs.push(d);
            }
          }
        }
      } else if (sliceId) {
        const hasSliceExtra = Boolean(
          text ||
            effectiveCancer ||
            claimKind ||
            endpoint ||
            exactSignal ||
            signal === "clinical" ||
            hasConflict !== undefined ||
            hideZero ||
            inDecision !== undefined ||
            Boolean(transfer) ||
            hasArrayFacet,
        );
        if (!hasSliceExtra && activeSort === "priority") {
          const batch = await ctx.db
            .query("explorerClaims")
            .withIndex("by_slice_priority", idx => idx.eq("sliceId", sliceId))
            .order("desc")
            .take(start + take + 1);
          const hasOverflow = batch.length > start + take;
          page = batch.slice(start, start + take);
          const knownSliceTotal = hasOverflow ? await getSliceTotal(sliceId) : batch.length;
          totalMatched = knownSliceTotal ?? batch.length;
          hasMore = knownSliceTotal !== null ? start + page.length < knownSliceTotal : hasOverflow;
          truncated = hasOverflow && knownSliceTotal === null;
          handledByStream = true;
        } else if (text) {
          // Use the sliceId-scoped search index (reads only matching claims instead of the entire slice).
          usedSearchIndex = true;
          const searchDocs = await ctx.db
            .query("explorerClaims")
            .withSearchIndex("search_claims", sq => {
              let builder = sq.search("searchText", text).eq("sliceId", sliceId);
              if (effectiveCancer) builder = builder.eq("cancer", effectiveCancer);
              if (claimKind) builder = builder.eq("claimKind", claimKind);
              if (endpoint) builder = builder.eq("endpoint", endpoint);
              if (exactSignal) builder = builder.eq("signal", exactSignal);
              if (hasConflict !== undefined) builder = builder.eq("hasConflict", hasConflict);
              if (inDecision !== undefined) builder = builder.eq("inDecision", inDecision);
              if (transfer) builder = builder.eq("hasTypedAssumptions", true);
              return builder;
            })
            .take(1024);
          if (searchDocs.length < 1024) {
            docs = searchDocs;
          } else {
            docs = await ctx.db
              .query("explorerClaims")
              .withIndex("by_slice_priority", idx => idx.eq("sliceId", sliceId))
              .order("desc")
              .take(1500);
            truncated = docs.length >= 1500;
            if (truncated) truncationReason = "scan";
          }
        } else {
          docs = await ctx.db
            .query("explorerClaims")
            .withIndex("by_slice_priority", idx => idx.eq("sliceId", sliceId))
            .order("desc")
            .take(1500);
          truncated = docs.length >= 1500;
          if (truncated) truncationReason = "scan";
        }
      } else if (
        effectiveCancer &&
        !text &&
        !hasSelectiveLargeCancerFacet &&
        (activeSort === "priority" || activeSort === "newest")
      ) {
        // Bounded streaming for cancer-scoped queries so large cancers (e.g. breast-cancer) never hit
        // Convex's 16 MB `.collect()` limit, while keeping exact totals and fast O(pageSize) response.
        const cp = await loadCheckpoints();
        const hasExtra = Boolean(
          subtype ||
            setting ||
            stage ||
            rcb ||
            drug ||
            target ||
            payload ||
            endpoint ||
            hideZero ||
            claimKind ||
            exactSignal ||
            signal === "clinical" ||
            inDecision !== undefined ||
            hasConflict !== undefined ||
            Boolean(transfer),
        );
        const onlySubtype =
          Boolean(subtype) &&
          !setting &&
          !stage &&
          !rcb &&
          !drug &&
          !target &&
          !payload &&
          !endpoint &&
          !hideZero &&
          !claimKind &&
          !exactSignal &&
          signal !== "clinical" &&
          inDecision === undefined &&
          hasConflict === undefined &&
          !transfer;
        let knownTotal = null;
        if (!hasExtra && cancerFacetTotal !== null) {
          knownTotal = cancerFacetTotal;
        } else if (onlySubtype && cp?.singleCancer?.subtype?.[subtype] === effectiveCancer) {
          const subTotal = cp?.facetCounts?.subtype?.[subtype];
          if (typeof subTotal === "number") knownTotal = subTotal;
        }

        let streamQuery;
        let cancerIndexCoversAll = false;
        const extraScalarCount =
          (inDecision !== undefined ? 1 : 0) +
          (hasConflict !== undefined ? 1 : 0) +
          (exactSignal ? 1 : 0) +
          (signal === "clinical" ? 1 : 0) +
          (claimKind ? 1 : 0) +
          (endpoint ? 1 : 0) +
          (hideZero ? 1 : 0) +
          (transfer ? 1 : 0);
        if (activeSort === "newest" && isLargeCancer) {
          streamQuery = ctx.db.query("explorerClaims").withIndex("by_newest").order("desc");
        } else if (inDecision === true) {
          streamQuery = ctx.db
            .query("explorerClaims")
            .withIndex("by_cancer_decision_priority", idx => idx.eq("cancer", effectiveCancer).eq("inDecision", true))
            .order("desc");
          cancerIndexCoversAll = !hasArrayFacet && extraScalarCount === 1;
        } else if (hasConflict === true) {
          streamQuery = ctx.db
            .query("explorerClaims")
            .withIndex("by_cancer_conflict_priority", idx => idx.eq("cancer", effectiveCancer).eq("hasConflict", true))
            .order("desc");
          cancerIndexCoversAll = !hasArrayFacet && extraScalarCount === 1;
        } else if (exactSignal) {
          streamQuery = ctx.db
            .query("explorerClaims")
            .withIndex("by_cancer_signal_priority", idx => idx.eq("cancer", effectiveCancer).eq("signal", exactSignal))
            .order("desc");
          cancerIndexCoversAll = !hasArrayFacet && extraScalarCount === 1;
        } else if (claimKind) {
          streamQuery = ctx.db
            .query("explorerClaims")
            .withIndex("by_cancer_kind_priority", idx => idx.eq("cancer", effectiveCancer).eq("claimKind", claimKind))
            .order("desc");
          cancerIndexCoversAll = !hasArrayFacet && extraScalarCount === 1;
        } else {
          streamQuery = ctx.db
            .query("explorerClaims")
            .withIndex("by_cancer_priority", idx => idx.eq("cancer", effectiveCancer))
            .order("desc");
          cancerIndexCoversAll = !hasExtra;
        }

        if (activeSort === "priority" || isLargeCancer) {
          const res = await streamBounded(streamQuery, {
            maxScan: 1500,
            exactTotalCount: knownTotal,
            countAll: !isLargeCancer && knownTotal === null,
            noPostFilter: cancerIndexCoversAll,
          });
          page = res.collected;
          totalMatched = res.total;
          truncated = res.isTruncated;
          if (truncated) truncationReason = "scan";
          hasMore = res.more;
          handledByStream = true;
        } else {
          // Small cancer sorted by newest: safe bounded take for exact chronological re-sort.
          docs = await streamQuery.take(1500);
        }
      } else if (
        inDecision === true &&
        !effectiveCancer &&
        !text &&
        !hasArrayFacet &&
        !claimKind &&
        !endpoint &&
        !exactSignal &&
        signal !== "clinical" &&
        hasConflict === undefined &&
        !hideZero &&
        !transfer &&
        (activeSort === "priority" || activeSort === "newest")
      ) {
        const idxName = activeSort === "newest" ? "by_decision_newest" : "by_decision_priority";
        const batch = await ctx.db
          .query("explorerClaims")
          .withIndex(idxName, idx => idx.eq("inDecision", true))
          .order("desc")
          .take(start + take + 1);
        const hasOverflow = batch.length > start + take;
        page = batch.slice(start, start + take);
        const cp = hasOverflow ? await loadCheckpoints() : null;
        const known = hasOverflow ? (cp?.totals?.inDecision?.true ?? null) : batch.length;
        totalMatched = known ?? batch.length;
        hasMore = known !== null ? start + page.length < known : hasOverflow;
        truncated = hasOverflow && known === null;
        handledByStream = true;
      } else if (inDecision === true && !effectiveCancer) {
        docs = await ctx.db
          .query("explorerClaims")
          .withIndex("by_decision_priority", idx => idx.eq("inDecision", true))
          .order("desc")
          .take(2000);
      } else if (
        hasConflict === true &&
        !effectiveCancer &&
        !text &&
        !hasArrayFacet &&
        !claimKind &&
        !endpoint &&
        !exactSignal &&
        signal !== "clinical" &&
        inDecision === undefined &&
        !hideZero &&
        !transfer &&
        (activeSort === "priority" || activeSort === "newest")
      ) {
        const idxName = activeSort === "newest" ? "by_conflict_newest" : "by_conflict_priority";
        const batch = await ctx.db
          .query("explorerClaims")
          .withIndex(idxName, idx => idx.eq("hasConflict", true))
          .order("desc")
          .take(start + take + 1);
        const hasOverflow = batch.length > start + take;
        page = batch.slice(start, start + take);
        const cp = hasOverflow ? await loadCheckpoints() : null;
        const known = hasOverflow ? (cp?.totals?.hasConflict?.true ?? null) : batch.length;
        totalMatched = known ?? batch.length;
        hasMore = known !== null ? start + page.length < known : hasOverflow;
        truncated = hasOverflow && known === null;
        handledByStream = true;
      } else if (hasConflict === true && !effectiveCancer) {
        docs = await ctx.db
          .query("explorerClaims")
          .withIndex("by_conflict_priority", idx => idx.eq("hasConflict", true))
          .order("desc")
          .take(2000);
      } else if (
        exactSignal === "conduct" &&
        !effectiveCancer &&
        !text &&
        !hasArrayFacet &&
        !claimKind &&
        !endpoint &&
        hasConflict === undefined &&
        !hideZero &&
        !transfer &&
        (activeSort === "priority" || activeSort === "newest")
      ) {
        const idxName =
          inDecision !== undefined
            ? activeSort === "newest"
              ? "by_signal_decision_newest"
              : "by_signal_decision_priority"
            : activeSort === "newest"
              ? "by_signal_newest"
              : "by_signal_priority";
        const batch = await ctx.db
          .query("explorerClaims")
          .withIndex(idxName, idx =>
            inDecision !== undefined
              ? idx.eq("signal", "conduct").eq("inDecision", inDecision)
              : idx.eq("signal", "conduct"),
          )
          .order("desc")
          .take(start + take + 1);
        const hasOverflow = batch.length > start + take;
        page = batch.slice(start, start + take);
        const cp = hasOverflow && inDecision === undefined ? await loadCheckpoints() : null;
        const known =
          hasOverflow
            ? (inDecision === undefined ? (cp?.totals?.signal?.conduct ?? null) : null)
            : batch.length;
        totalMatched = known ?? batch.length;
        hasMore = known !== null ? start + page.length < known : hasOverflow;
        truncated = hasOverflow && known === null;
        handledByStream = true;
      } else if (exactSignal === "conduct" && inDecision !== undefined && !effectiveCancer) {
        docs = await ctx.db
          .query("explorerClaims")
          .withIndex("by_signal_decision_priority", idx => idx.eq("signal", "conduct").eq("inDecision", inDecision))
          .order("desc")
          .take(2000);
      } else if (exactSignal === "conduct" && !effectiveCancer) {
        docs = await ctx.db
          .query("explorerClaims")
          .withIndex("by_signal_priority", idx => idx.eq("signal", "conduct"))
          .order("desc")
          .take(2000);
      } else {
        // Global free-text or global array-facet search.
        // Pick the smallest-cardinality structured facet token using precomputed global facet counts,
        // and fan out per cancer when a selective facet spans 901..3,600 claims across multiple cancers.
        usedSearchIndex = true;
        const cp = await loadCheckpoints();
        const candidates = [];
        const pushCand = (dim, val) => {
          if (!val) return;
          const cnt = cp?.facetCounts?.[dim]?.[val];
          candidates.push({
            dim,
            val,
            token: facetToken(dim, val),
            count: typeof cnt === "number" ? cnt : 999999,
          });
        };
        pushCand("payload", payload);
        pushCand("rcb", rcb);
        pushCand("drug", drug);
        pushCand("target", target);
        pushCand("subtype", subtype);
        pushCand("stage", stage);
        pushCand("setting", setting);
        candidates.sort((a, b) => a.count - b.count);

        const best = candidates[0] ?? null;
        const runSearch = (queryStr, cancerFilter, extraSignal = null, extraKind = null) =>
          ctx.db
            .query("explorerClaims")
            .withSearchIndex("search_claims", sq => {
              let builder = sq.search("searchText", queryStr);
              const effCancer = cancerFilter ?? effectiveCancer;
              if (effCancer !== null && effCancer !== undefined && effCancer !== "") {
                builder = builder.eq("cancer", effCancer);
              }
              const useKind = extraKind ?? claimKind;
              if (useKind) builder = builder.eq("claimKind", useKind);
              if (endpoint) builder = builder.eq("endpoint", endpoint);
              const useSig = extraSignal ?? exactSignal;
              if (useSig) builder = builder.eq("signal", useSig);
              if (transfer) builder = builder.eq("hasTypedAssumptions", true);
              return builder;
            })
            .take(1024);

        const ALL_SIGNALS = ["efficacy", "safety", "conduct"];
        const ALL_KINDS = ["safety", "rate", "effect", "practice", "prognosis", "absence", "translation", "mechanism"];

        // A facet needs every partial bucket even on truncation. Single-word
        // search instead falls back to the original relevance order as soon
        // as complete recovery is impossible.
        const recoverSaturatedBucket = async (token, cancerVal, parent, isText = false) => {
          const fallback = async () => ({ docs: parent ?? await runSearch(token, cancerVal), truncated: true });
          const signals = exactSignal ? [exactSignal] : ALL_SIGNALS;
          const buckets = [];
          let saturated = 0;
          for (const sig of signals) {
            // With an exact signal the parent already IS this partition.
            const rows = exactSignal && parent ? parent : await runSearch(token, cancerVal, sig);
            buckets.push(rows);
            if (rows.length === 1024) saturated++;
            if (isText && (saturated > 1 || (saturated && claimKind))) return fallback();
          }
          if (saturated > 1 || (saturated && claimKind)) return { docs: buckets.flat(), truncated: true };

          // The sync hint never decides membership or order. If live partitions
          // don't prove saturation, check the original index (including legacy
          // rows with no signal) before replacing its native relevance order.
          if (!parent && buckets.reduce((n, rows) => n + rows.length, 0) < 1024) {
            const original = await runSearch(token, cancerVal);
            if (original.length < 1024) return { docs: original, truncated: false };
          }
          const out = [];
          let clipped = false;
          for (const [i, rows] of buckets.entries()) {
            if (rows.length < 1024) {
              out.push(...rows);
              continue;
            }
            for (const kind of ALL_KINDS) {
              const part = await runSearch(token, cancerVal, signals[i], kind);
              if (part.length === 1024) {
                if (isText) return fallback();
                clipped = true;
              }
              out.push(...part);
            }
          }
          return { docs: out, truncated: clipped };
        };

        // Prefer the text driver whenever the best structured facet is very broad (> 3,600 rows, e.g. setting=metastatic)
        // and free text (e.g. q=tnbc, q=sacituzumab, q=pembro tnbc) is present so selective text never gets clipped by a 1,024 cap.
        const useFacetDriver = Boolean(best && (!text || best.count <= 3600));

        if (useFacetDriver) {
          const cancerList = effectiveCancer
            ? [effectiveCancer]
            : best.count > 900
              ? cp?.facetCancers?.[`${best.dim}:${best.val}`]
              : null;
          if (cancerList && cancerList.length > 0) {
            const buckets = await Promise.all(cancerList.map(c => runSearch(best.token, c)));
            for (let i = 0; i < buckets.length; i++) {
              let bucket = buckets[i];
              const cancerVal = cancerList[i];
              // 1. If a cancer bucket saturated 1,024, try alternative active structured facets first.
              if (bucket.length >= 1024 && candidates.length > 1) {
                for (let j = 1; j < candidates.length; j++) {
                  const altBucket = await runSearch(candidates[j].token, cancerVal);
                  if (altBucket.length < 1024) {
                    bucket = altBucket;
                    break;
                  }
                }
              }
              // 2. If all active facets saturated this cancer bucket (e.g. stage=III + setting=adjuvant in breast-cancer),
              // sub-partition disjointly by indexed signal (and claimKind if needed) for 100% lossless recovery.
              if (bucket.length >= 1024) {
                const recovered = await recoverSaturatedBucket(best.token, cancerVal, bucket);
                bucket = recovered.docs;
                if (recovered.truncated) {
                  truncated = true;
                  truncationReason = "search";
                }
              }
              for (const d of bucket) docs.push(d);
            }
          } else {
            docs = await runSearch(best.token, null);
            if (docs.length >= 1024) {
              truncated = true;
              truncationReason = "search";
            }
          }
        } else {
          // Free-text driven global search (pure free text OR broad facet > 3,600 + free text such as metastatic + tnbc).
          // Uses efficacy-probe selection + disjoint 3-signal split so both 1-word (q=tnbc) and multi-word
          // (pembro residual, pembro tnbc, metastatic + pembro tnbc) achieve symmetric complete recall within read budget.
          const GENERIC_WORDS = new Set([
            "cancer",
            "breast",
            "disease",
            "patients",
            "patient",
            "trial",
            "trials",
            "study",
            "treatment",
            "therapy",
            "triple",
            "negative",
            "tumor",
            "tumour",
            "with",
            "after",
            "for",
            "and",
            "the",
            "in",
            "of",
            "phase",
            "randomized",
            "randomised",
            "double",
            "blind",
            "open",
            "label",
            "multicenter",
            "advanced",
            "metastatic",
            "locally",
            "stage",
            "solid",
            "carcinoma",
            "chemotherapy",
            "combination",
            "versus",
            "plus",
            "alone",
            "first",
            "line",
            "second",
            "adjuvant",
            "neoadjuvant",
            "survival",
            "response",
            "efficacy",
            "safety",
            "outcomes",
            "overall",
            "progression",
            "free",
          ]);
          const qWords = [...new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean))];
          if (qWords.length >= 2) {
            mergedMultiWord = true;
            const rankedWords = [...qWords].sort(
              (a, b) =>
                (GENERIC_WORDS.has(a) ? 1 : 0) - (GENERIC_WORDS.has(b) ? 1 : 0) ||
                b.length - a.length ||
                a.localeCompare(b),
            );
            const probeWords = rankedWords.slice(0, 2);
            if (exactSignal) {
              const firstBucket = await runSearch(probeWords[0], null, exactSignal);
              const wordBuckets =
                probeWords.length > 1 && firstBucket.length > 200
                  ? [firstBucket, await runSearch(probeWords[1], null, exactSignal)]
                  : [firstBucket];
              const complete = wordBuckets.filter(b => b.length < 1024).sort((a, b) => a.length - b.length);
              if (complete.length > 0) {
                docs = complete[0];
                truncated = false;
              } else {
                const seenKeys = new Set();
                for (const b of wordBuckets) {
                  for (const d of b) {
                    if (!seenKeys.has(d.claimKey)) {
                      seenKeys.add(d.claimKey);
                      docs.push(d);
                    }
                  }
                }
                truncated = true;
                truncationReason = "search";
              }
            } else {
              // Probe "efficacy" for the most specific word first; only probe a second word when the first is broad (> 200 rows)
              // so selective multi-word searches never read and discard a 1,024-doc bucket for a common companion word.
              const firstEff = await runSearch(probeWords[0], null, "efficacy");
              const effBuckets =
                probeWords.length > 1 && firstEff.length > 200
                  ? [firstEff, await runSearch(probeWords[1], null, "efficacy")]
                  : [firstEff];
              const winIdx = effBuckets.length > 1 && effBuckets[1].length < effBuckets[0].length ? 1 : 0;
              const winWord = probeWords[winIdx];
              const [safBucket, conBucket] = await Promise.all([
                runSearch(winWord, null, "safety"),
                runSearch(winWord, null, "conduct"),
              ]);
              const winAll = [effBuckets[winIdx], safBucket, conBucket];
              if (winAll.every(b => b.length < 1024)) {
                for (const b of winAll) for (const d of b) docs.push(d);
                truncated = false;
              } else {
                const seenKeys = new Set();
                const allBuckets = [...winAll, ...(effBuckets.length > 1 ? [effBuckets[1 - winIdx]] : [])];
                for (const b of allBuckets) {
                  for (const d of b) {
                    if (!seenKeys.has(d.claimKey)) {
                      seenKeys.add(d.claimKey);
                      docs.push(d);
                    }
                  }
                }
                truncated = true;
                truncationReason = "search";
              }
            }
          } else {
            const probeSignalsFirst = !exactSignal && !claimKind && !endpoint &&
              cp?.commonWords?.includes(text.toLowerCase());
            const parent = probeSignalsFirst ? null : await runSearch(text, null);
            if (parent && parent.length < 1024) {
              docs = parent;
            } else {
              const recovered = await recoverSaturatedBucket(text, null, parent, true);
              docs = recovered.docs;
              truncated = recovered.truncated;
              if (truncated) truncationReason = "search";
            }
          }
        }
      }

      if (!handledByStream) {
        const filtered = docs.filter(matchesFilters);
        const rankOf = d =>
          (rcb && d.rcbDirect ? 250 : 0) +
          (typeof d.priorityScore === "number" ? d.priorityScore : computeFallbackPriority(d));

        if (activeSort === "relevance" && text) {
          if (!usedSearchIndex || hasArrayFacet || mergedMultiWord) {
            filtered.sort(
              (a, b) =>
                relevanceScore(b, text) - relevanceScore(a, text) ||
                rankOf(b) - rankOf(a) ||
                (a.claimKey < b.claimKey ? 1 : a.claimKey > b.claimKey ? -1 : 0),
            );
          }
        } else if (activeSort === "newest") {
          filtered.sort(
            (a, b) =>
              (b.paperYear ?? 0) - (a.paperYear ?? 0) ||
              rankOf(b) - rankOf(a) ||
              (a.claimKey < b.claimKey ? 1 : a.claimKey > b.claimKey ? -1 : 0),
          );
        } else {
          filtered.sort(
            (a, b) => rankOf(b) - rankOf(a) || (a.claimKey < b.claimKey ? 1 : a.claimKey > b.claimKey ? -1 : 0),
          );
        }

        totalMatched = filtered.length;
        page = filtered.slice(start, start + take);
        hasMore = start + take < filtered.length || (truncated && page.length === take);
      }
    }

    // Several claims on a page can cite the same immutable revision.
    const bodies = new Map();
    const readBody = async rev => {
      if (!bodies.has(rev)) {
        bodies.set(rev, ctx.db.query("bodies").withIndex("by_rev", bq => bq.eq("rev", rev)).unique());
      }
      return bodies.get(rev);
    };
    const hydrated = await Promise.all(
      page.map(async d => {
        const evRefs = d.evidenceRefsJson ? JSON.parse(d.evidenceRefsJson) : [];
        const bodyPromise = readBody(d.rev);
        const evPromises =
          evRefs.length > 0
            ? evRefs.map(async ref => {
                const evBody = ref.rev
                  ? await readBody(ref.rev)
                  : null;
                return { ...ref, body: evBody ? JSON.parse(evBody.json) : null };
              })
            : d.evidenceRev
              ? [
                  readBody(d.evidenceRev)
                    .then(evBody => ({
                      resultId: d.evidenceKey ?? "",
                      key: d.evidenceKey ?? "",
                      rev: d.evidenceRev,
                      pmid: d.pmid ?? null,
                      paperId: d.paperId ?? null,
                      paperTitle: d.paperTitle ?? null,
                      paperYear: d.paperYear ?? null,
                      hasConflict: Boolean(d.hasConflict),
                      ...conflictSummary(d),
                      body: evBody ? JSON.parse(evBody.json) : null,
                    })),
                ]
              : [];
        const [body, evidenceItems] = await Promise.all([bodyPromise, Promise.all(evPromises)]);
        return {
          kind: "claim",
          key: d.claimKey,
          group: d.sliceId,
          rev: d.rev,
          sliceId: d.sliceId,
          claimId: d.claimId,
          statement: d.statement,
          claimKind: d.claimKind,
          cancer: d.cancer,
          subtypes: d.subtypes,
          settings: d.settings,
          stages: d.stages,
          rcb: d.rcb,
          drugs: d.drugs,
          ...pick(d, ["interventionDrugs", "comparatorDrugs", "isSingleArmDesign", "substantiveOpenDefeatersCount"]),
          ...conflictSummary(d),
          strategies: d.strategies ?? [],
          targets: d.targets,
          payloads: d.payloads,
          endpoint: d.endpoint ?? null,
          signal: d.signal ?? "efficacy",
          isZeroCount: Boolean(d.isZeroCount),
          hasConflict: Boolean(d.hasConflict),
          premiseHasConflict: Boolean(d.premiseHasConflict),
          isExtrapolated: Boolean(d.isExtrapolated),
          extrapolatedFrom: d.extrapolatedFrom ?? null,
          hasTypedAssumptions: Boolean(d.hasTypedAssumptions),
          hasContestedAssumptions:
            d.hasContestedAssumptions !== undefined
              ? Boolean(d.hasContestedAssumptions)
              : summaryArray(d.assumptionsJson).some(a => a && a.status === "contested"),
          gradeTier: d.gradeTier ?? null,
          assumptions: summaryArray(d.assumptionsJson),
          compositions: summaryArray(d.compositionsJson),
          rcbDirect: Boolean(d.rcbDirect),
          inDecision: Boolean(d.inDecision),
          decisions: d.decisionsJson ? JSON.parse(d.decisionsJson) : [],
          premises: d.premisesJson ? JSON.parse(d.premisesJson) : [],
          evidenceKey: d.evidenceKey ?? null,
          pmid: d.pmid ?? null,
          paperId: d.paperId ?? null,
          paperTitle: d.paperTitle ?? null,
          paperYear: d.paperYear ?? null,
          openDefeatersCount: d.openDefeatersCount ?? 0,
          defeaters: d.defeatersJson ? JSON.parse(d.defeatersJson) : [],
          evidenceItems,
          body: body ? JSON.parse(body.json) : null,
        };
      }),
    );

    return { items: hydrated, totalMatched, offset: start, hasMore, truncated, truncationReason };
  },
});

export const getSlice = query({
  args: {
    sliceId: v.string(),
    kind: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { sliceId, kind, limit }) => {
    const take = Math.min(Math.max(limit ?? 60, 1), 150);
    const activeKinds = kind
      ? [kind]
      : ["decision-model", "claim", "defeater", "cohort", "binding", "model-input", "consumer"];
    const sections = {};
    for (const k of activeKinds) {
      const cap = kind ? take : Math.min(take, k === "decision-model" ? 20 : 30);
      const heads = await ctx.db
        .query("heads")
        .withIndex("by_kind_group", q => q.eq("kind", k).eq("group", sliceId))
        .take(cap);
      sections[k] = await hydrateHeads(ctx, heads);
    }
    return { sliceId, sections };
  },
});

export const getRevisionHistory = query({
  args: { kind: v.string(), key: v.string() },
  handler: async (ctx, { kind, key }) => {
    const head = await ctx.db.query("heads").withIndex("by_kind_key", q => q.eq("kind", kind).eq("key", key)).unique();
    const revisions = await ctx.db
      .query("revisions")
      .withIndex("by_kind_key_seq", q => q.eq("kind", kind).eq("key", key))
      .order("desc")
      .take(25);
    const headBody = head?.rev
      ? await ctx.db.query("bodies").withIndex("by_rev", q => q.eq("rev", head.rev)).unique()
      : null;
    return {
      kind,
      key,
      head: head
        ? {
            status: head.status,
            rev: head.rev ?? null,
            seq: head.seq,
            group: head.group ?? null,
            ordinal: head.ordinal ?? null,
          }
        : null,
      body: headBody ? JSON.parse(headBody.json) : null,
      revisions: revisions.map(r => ({
        op: r.op,
        rev: r.rev ?? null,
        bytes: r.bytes,
        createdSeq: r.createdSeq,
        supersededSeq: r.supersededSeq ?? null,
        changeset: r.changeset,
        author: r.author,
      })),
    };
  },
});

export const getDecisionReport = query({
  args: {
    decisionId: v.optional(v.string()),
    sliceId: v.optional(v.string()),
  },
  handler: async (ctx, { decisionId, sliceId }) => {
    let doc = null;
    if (decisionId) {
      doc = await ctx.db
        .query("explorerDecisions")
        .withIndex("by_decision_id", q => q.eq("decisionId", decisionId))
        .unique();
    } else if (sliceId) {
      doc = await ctx.db
        .query("explorerDecisions")
        .withIndex("by_slice_id", q => q.eq("sliceId", sliceId))
        .first();
    }
    if (!doc) return null;
    const cardDocs = await ctx.db
      .query("explorerDecisionCards")
      .withIndex("by_decision_id", q => q.eq("decisionId", doc.decisionId))
      .collect();
    const cardMap = new Map();
    for (const c of cardDocs) {
      try {
        cardMap.set(c.optionId, JSON.parse(c.payloadJson));
      } catch {
        /* ignore malformed card payload */
      }
    }
    let report = null;
    try {
      report = JSON.parse(doc.payloadJson);
    } catch {
      return null;
    }
    const orderedIds = Array.isArray(report.cardOrder) ? report.cardOrder : [...cardMap.keys()];
    const cards = orderedIds.map(id => cardMap.get(id)).filter(Boolean);
    for (const [id, card] of cardMap) {
      if (!orderedIds.includes(id)) cards.push(card);
    }
    return { ...report, cards };
  },
});

export const getDecisionCard = query({
  args: { cardKey: v.string() },
  handler: async (ctx, { cardKey }) => {
    const doc = await ctx.db
      .query("explorerDecisionCards")
      .withIndex("by_card_key", q => q.eq("cardKey", cardKey))
      .unique();
    if (!doc) return null;
    let card = null;
    try {
      card = JSON.parse(doc.payloadJson);
    } catch {
      return null;
    }
    const decDoc = await ctx.db
      .query("explorerDecisions")
      .withIndex("by_decision_id", q => q.eq("decisionId", doc.decisionId))
      .unique();
    let decision = null;
    if (decDoc) {
      try {
        decision = JSON.parse(decDoc.payloadJson);
      } catch {
        decision = null;
      }
    }
    return { card, decision };
  },
});

export const searchDecisions = query({
  args: {
    q: v.string(),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { q, limit }) => {
    const term = q.trim();
    if (!term) return { decisions: [], cards: [] };
    const take = Math.min(Math.max(limit ?? 6, 1), 20);
    const decs = await ctx.db
      .query("explorerDecisions")
      .withSearchIndex("search_decisions", s => s.search("searchText", term))
      .take(take);
    const cards = await ctx.db
      .query("explorerDecisionCards")
      .withSearchIndex("search_decision_cards", s => s.search("searchText", term))
      .take(take);
    return {
      decisions: decs.map(d => ({
        decisionId: d.decisionId,
        sliceId: d.sliceId,
        title: d.title,
        questionTitle: d.questionTitle,
        optionCount: d.optionCount,
        narrativeStatus: d.narrativeStatus,
      })),
      cards: cards.map(c => ({
        cardKey: c.cardKey,
        decisionId: c.decisionId,
        optionId: c.optionId,
        sliceId: c.sliceId,
        shortName: c.shortName,
        studyLabel: c.studyLabel,
        tierDisplay: c.tierDisplay,
      })),
    };
  },
});

// ---------- Authenticated Internal Sync Mutations (called via /mirror only) ----------

export const entityHashes = internalQuery({
  args: { cursor: v.optional(v.string()), numItems: v.optional(v.number()) },
  handler: async (ctx, { cursor, numItems }) => {
    const page = await ctx.db
      .query("explorerEntities")
      .paginate({ cursor: cursor ?? null, numItems: Math.min(numItems ?? 1000, 2000) });
    return {
      rows: page.page.map(d => ({ entityId: d.entityId, sha256: d.sha256 })),
      isDone: page.isDone,
      continueCursor: page.continueCursor,
    };
  },
});

export const upsertEntities = internalMutation({
  args: { entries: v.array(v.object(entityFields)) },
  handler: async (ctx, { entries }) => {
    let inserted = 0, updated = 0, unchanged = 0;
    for (const entry of entries) {
      const existing = await ctx.db
        .query("explorerEntities")
        .withIndex("by_entity_id", q => q.eq("entityId", entry.entityId))
        .unique();
      if (!existing) {
        await ctx.db.insert("explorerEntities", entry);
        inserted++;
      } else if (existing.sha256 !== entry.sha256) {
        await ctx.db.patch(existing._id, entry);
        updated++;
      } else {
        unchanged++;
      }
    }
    return { inserted, updated, unchanged };
  },
});

export const pruneEntities = internalMutation({
  args: { entityIds: v.array(v.string()) },
  handler: async (ctx, { entityIds }) => {
    let deleted = 0;
    for (const entityId of entityIds) {
      const existing = await ctx.db
        .query("explorerEntities")
        .withIndex("by_entity_id", q => q.eq("entityId", entityId))
        .unique();
      if (existing) {
        await ctx.db.delete(existing._id);
        deleted++;
      }
      const edges = await ctx.db.query("explorerEdges").withIndex("by_from_only", q => q.eq("fromId", entityId)).collect();
      for (const e of edges) await ctx.db.delete(e._id);
    }
    return { deleted };
  },
});

export const replaceEntityEdges = internalMutation({
  args: {
    items: v.array(v.object({
      fromId: v.string(),
      edges: v.array(v.object(edgeFields)),
    })),
  },
  handler: async (ctx, { items }) => {
    let deleted = 0, inserted = 0;
    for (const { fromId, edges } of items) {
      const existing = await ctx.db.query("explorerEdges").withIndex("by_from_only", q => q.eq("fromId", fromId)).collect();
      for (const e of existing) {
        await ctx.db.delete(e._id);
        deleted++;
      }
      for (const edge of edges) {
        await ctx.db.insert("explorerEdges", { fromId, ...edge });
        inserted++;
      }
    }
    return { deleted, inserted };
  },
});

export const evidenceIndexRevs = internalQuery({
  args: { cursor: v.optional(v.string()), numItems: v.optional(v.number()) },
  handler: async (ctx, { cursor, numItems }) => {
    const page = await ctx.db
      .query("explorerEvidenceIndex")
      .paginate({ cursor: cursor ?? null, numItems: Math.min(numItems ?? 2000, 3000) });
    return {
      rows: page.page.map(d => ({ kind: d.kind, key: d.key, rev: d.rev, ...conflictSummary(d), ...pick(d, ["facetSig"]) })),
      isDone: page.isDone,
      continueCursor: page.continueCursor,
    };
  },
});

export const upsertEvidenceIndex = internalMutation({
  args: { entries: v.array(v.object(evidenceIndexFields)) },
  handler: async (ctx, { entries }) => {
    let inserted = 0, updated = 0, unchanged = 0;
    for (const entry of entries) {
      const existing = await ctx.db
        .query("explorerEvidenceIndex")
        .withIndex("by_kind_key", q => q.eq("kind", entry.kind).eq("key", entry.key))
        .unique();
      if (!existing) {
        await ctx.db.insert("explorerEvidenceIndex", entry);
        inserted++;
      } else if (existing.rev !== entry.rev || existing.entityId !== entry.entityId ||
                 existing.conflictKind !== entry.conflictKind ||
                 existing.conflictAffectsEstimate !== entry.conflictAffectsEstimate ||
                 existing.facetSig !== entry.facetSig) {
        await ctx.db.replace(existing._id, entry);
        updated++;
      } else {
        unchanged++;
      }
    }
    return { inserted, updated, unchanged };
  },
});

export const pruneEvidenceIndex = internalMutation({
  args: { items: v.array(v.object({ kind: v.string(), key: v.string() })) },
  handler: async (ctx, { items }) => {
    let deleted = 0;
    for (const { kind, key } of items) {
      const existing = await ctx.db
        .query("explorerEvidenceIndex")
        .withIndex("by_kind_key", q => q.eq("kind", kind).eq("key", key))
        .unique();
      if (existing) {
        await ctx.db.delete(existing._id);
        deleted++;
      }
    }
    return { deleted };
  },
});

export const claimHashes = internalQuery({
  args: { cursor: v.optional(v.string()), numItems: v.optional(v.number()) },
  handler: async (ctx, { cursor, numItems }) => {
    const page = await ctx.db
      .query("explorerClaims")
      .paginate({ cursor: cursor ?? null, numItems: Math.min(numItems ?? 2000, 3000) });
    return {
      rows: page.page.map(d => ({ claimKey: d.claimKey, sha256: d.sha256 })),
      isDone: page.isDone,
      continueCursor: page.continueCursor,
    };
  },
});

export const upsertClaims = internalMutation({
  args: { entries: v.array(v.object(claimFields)) },
  handler: async (ctx, { entries }) => {
    let inserted = 0, updated = 0, unchanged = 0;
    for (const entry of entries) {
      const existing = await ctx.db
        .query("explorerClaims")
        .withIndex("by_claim_key", q => q.eq("claimKey", entry.claimKey))
        .unique();
      if (!existing) {
        await ctx.db.insert("explorerClaims", entry);
        inserted++;
      } else if (existing.sha256 !== entry.sha256) {
        await ctx.db.replace(existing._id, entry);
        updated++;
      } else {
        unchanged++;
      }
    }
    return { inserted, updated, unchanged };
  },
});

export const pruneClaims = internalMutation({
  args: { claimKeys: v.array(v.string()) },
  handler: async (ctx, { claimKeys }) => {
    let deleted = 0;
    for (const claimKey of claimKeys) {
      const existing = await ctx.db
        .query("explorerClaims")
        .withIndex("by_claim_key", q => q.eq("claimKey", claimKey))
        .unique();
      if (existing) {
        await ctx.db.delete(existing._id);
        deleted++;
      }
    }
    return { deleted };
  },
});

export const decisionHashes = internalQuery({
  args: { cursor: v.optional(v.string()), numItems: v.optional(v.number()) },
  handler: async (ctx, { cursor, numItems }) => {
    const page = await ctx.db
      .query("explorerDecisions")
      .paginate({ cursor: cursor ?? null, numItems: Math.min(numItems ?? 500, 1000) });
    return {
      rows: page.page.map(d => ({ decisionId: d.decisionId, sha256: d.sha256 })),
      isDone: page.isDone,
      continueCursor: page.continueCursor,
    };
  },
});

export const upsertDecisions = internalMutation({
  args: { entries: v.array(v.object(decisionFields)) },
  handler: async (ctx, { entries }) => {
    let inserted = 0, updated = 0, unchanged = 0;
    for (const entry of entries) {
      const existing = await ctx.db
        .query("explorerDecisions")
        .withIndex("by_decision_id", q => q.eq("decisionId", entry.decisionId))
        .unique();
      if (!existing) {
        await ctx.db.insert("explorerDecisions", entry);
        inserted++;
      } else if (existing.sha256 !== entry.sha256) {
        await ctx.db.replace(existing._id, entry);
        updated++;
      } else {
        unchanged++;
      }
    }
    return { inserted, updated, unchanged };
  },
});

export const pruneDecisions = internalMutation({
  args: { decisionIds: v.array(v.string()) },
  handler: async (ctx, { decisionIds }) => {
    let deleted = 0;
    for (const decisionId of decisionIds) {
      const existing = await ctx.db
        .query("explorerDecisions")
        .withIndex("by_decision_id", q => q.eq("decisionId", decisionId))
        .unique();
      if (existing) {
        await ctx.db.delete(existing._id);
        deleted++;
      }
    }
    return { deleted };
  },
});

export const decisionCardHashes = internalQuery({
  args: { cursor: v.optional(v.string()), numItems: v.optional(v.number()) },
  handler: async (ctx, { cursor, numItems }) => {
    const page = await ctx.db
      .query("explorerDecisionCards")
      .paginate({ cursor: cursor ?? null, numItems: Math.min(numItems ?? 1000, 2000) });
    return {
      rows: page.page.map(d => ({ cardKey: d.cardKey, sha256: d.sha256 })),
      isDone: page.isDone,
      continueCursor: page.continueCursor,
    };
  },
});

export const upsertDecisionCards = internalMutation({
  args: { entries: v.array(v.object(decisionCardFields)) },
  handler: async (ctx, { entries }) => {
    let inserted = 0, updated = 0, unchanged = 0;
    for (const entry of entries) {
      const existing = await ctx.db
        .query("explorerDecisionCards")
        .withIndex("by_card_key", q => q.eq("cardKey", entry.cardKey))
        .unique();
      if (!existing) {
        await ctx.db.insert("explorerDecisionCards", entry);
        inserted++;
      } else if (existing.sha256 !== entry.sha256) {
        await ctx.db.replace(existing._id, entry);
        updated++;
      } else {
        unchanged++;
      }
    }
    return { inserted, updated, unchanged };
  },
});

export const pruneDecisionCards = internalMutation({
  args: { cardKeys: v.array(v.string()) },
  handler: async (ctx, { cardKeys }) => {
    let deleted = 0;
    for (const cardKey of cardKeys) {
      const existing = await ctx.db
        .query("explorerDecisionCards")
        .withIndex("by_card_key", q => q.eq("cardKey", cardKey))
        .unique();
      if (existing) {
        await ctx.db.delete(existing._id);
        deleted++;
      }
    }
    return { deleted };
  },
});

export const trialSpecHashes = internalQuery({
  args: { cursor: v.optional(v.string()), numItems: v.optional(v.number()) },
  handler: async (ctx, { cursor, numItems }) => {
    const page = await ctx.db
      .query("trialSpecs")
      .paginate({ cursor: cursor ?? null, numItems: Math.min(numItems ?? 200, 200) });
    return {
      rows: page.page.map(d => ({ trialId: d.trialId, sha256: d.sha256 })),
      isDone: page.isDone,
      continueCursor: page.continueCursor,
    };
  },
});

export const upsertTrialSpecs = internalMutation({
  args: { entries: v.array(v.object(trialSpecFields)) },
  handler: async (ctx, { entries }) => {
    let inserted = 0, updated = 0, unchanged = 0;
    for (const entry of entries) {
      const existing = await ctx.db
        .query("trialSpecs")
        .withIndex("by_trial_id", q => q.eq("trialId", entry.trialId))
        .unique();
      if (!existing) {
        await ctx.db.insert("trialSpecs", entry);
        inserted++;
      } else if (existing.sha256 !== entry.sha256) {
        await ctx.db.replace(existing._id, entry);
        updated++;
      } else {
        unchanged++;
      }
    }
    return { inserted, updated, unchanged };
  },
});

export const pruneTrialSpecs = internalMutation({
  args: { trialIds: v.array(v.string()) },
  handler: async (ctx, { trialIds }) => {
    let deleted = 0;
    for (const trialId of trialIds) {
      const existing = await ctx.db
        .query("trialSpecs")
        .withIndex("by_trial_id", q => q.eq("trialId", trialId))
        .unique();
      if (existing) {
        await ctx.db.delete(existing._id);
        deleted++;
      }
    }
    return { deleted };
  },
});

export const setStats = internalMutation({
  args: {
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
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("explorerStats").withIndex("by_key", q => q.eq("key", "latest")).unique();
    const doc = { key: "latest", ...args };
    if (existing) await ctx.db.patch(existing._id, doc);
    else await ctx.db.insert("explorerStats", doc);
    return { ok: true };
  },
});

// ---------------------------------------------------------------------------
// Private in-app reader feedback
// - Public write-only mutation (`submitFeedback`): server-validated, honeypot,
//   bounded-index rate-limited. Never exposes or lists stored feedback.
// - Operator-only `listFeedback` (internalQuery), `deleteFeedback` &
//   `setFeedbackStatus` (internalMutation).
// ---------------------------------------------------------------------------

export const submitFeedback = mutation({
  args: {
    category: readerFeedbackCategory,
    note: v.string(),
    clientKey: v.optional(v.string()),
    website: v.optional(v.string()),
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
  },
  handler: async (ctx, args) => handleSubmitFeedback(ctx, args),
});

export const listFeedback = internalQuery({
  args: {
    limit: v.optional(v.number()),
    status: v.optional(readerFeedbackStatus),
  },
  handler: async (ctx, args) => {
    const limit = Math.max(1, Math.min(200, Math.floor(args.limit ?? 50)));
    const rows = args.status
      ? await ctx.db
          .query("readerFeedback")
          .withIndex("by_status_createdAt", q => q.eq("status", args.status))
          .order("desc")
          .take(limit)
      : await ctx.db
          .query("readerFeedback")
          .withIndex("by_createdAt")
          .order("desc")
          .take(limit);
    return { count: rows.length, items: rows };
  },
});

export const setFeedbackStatus = internalMutation({
  args: {
    id: v.id("readerFeedback"),
    status: readerFeedbackStatus,
    triageNote: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return { ok: false, error: "not_found" };
    const patch = { status: args.status };
    if (args.triageNote !== undefined) {
      patch.triageNote = args.triageNote.trim().slice(0, FIELD_LIMITS.triageNote);
    }
    await ctx.db.patch(args.id, patch);
    return { ok: true, id: args.id, status: args.status };
  },
});

export const deleteFeedback = internalMutation({
  args: {
    id: v.id("readerFeedback"),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) return { ok: false, deleted: false };
    await ctx.db.delete(args.id);
    return { ok: true, deleted: true, id: args.id };
  },
});
