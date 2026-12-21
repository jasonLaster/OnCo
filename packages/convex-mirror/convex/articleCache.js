import { internalMutationGeneric, internalQueryGeneric } from "convex/server";
import { v } from "convex/values";
import { articleFiles } from "./explorerSchema.js";

async function lookup(ctx, key) {
  const by = (field, value = key) =>
    ctx.db
      .query("explorerArticles")
      .withIndex("by_" + field, q => q.eq(field, value))
      .unique();
  if (key.startsWith("doi:")) {
    const raw = key.slice(4);
    const lower = raw.toLowerCase();
    return (
      (await by("key", "doi:" + lower)) ??
      (await by("doi", lower)) ??
      (raw !== lower ? await by("doi", raw) : null)
    );
  }
  return key.startsWith("PMC") ? ((await by("pmcid")) ?? by("key")) : by("key");
}

export const read = internalQueryGeneric({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const entry = await lookup(ctx, key);
    if (!entry) return null;
    const { fetchedAt, payloadJson, pdfStorageId, pdfBytes, pdfStatus } = entry;
    return { fetchedAt, payloadJson, pdfStorageId, pdfBytes, pdfStatus };
  },
});

const fields = { key: v.string(), pmcid: v.optional(v.string()), payloadJson: v.string() };
const kinds = ["metadata-only", "abstract-only", "pmc-fulltext"];

function summary(row) {
  // Rows written before the backfill kept these fields only in the JSON.
  const legacy = row.sourceKind ? null : JSON.parse(row.payloadJson);
  return {
    key: row.key,
    pmid:
      row.pmid ||
      legacy?.pmid ||
      (!row.key.startsWith("PMC") && !row.key.startsWith("doi:") ? row.key : undefined),
    pmcid: row.pmcid || legacy?.pmcid,
    doi: row.doi || legacy?.doi,
    sourceKind: row.sourceKind || legacy?.sourceKind,
    pdfStatus: row.pdfStatus,
    pdfStorageId: row.pdfStorageId,
    xmlStorageId: row.xmlStorageId,
    fetchedAt: row.fetchedAt,
  };
}

export const articleBackfillStatus = internalQueryGeneric({
  args: { cursor: v.optional(v.string()) },
  handler: async (ctx, { cursor }) => {
    // The DB reads the entire document, even though the response omits payloadJson.
    const page = await ctx.db.query("explorerArticles").paginate({
      cursor: cursor ?? null,
      numItems: 100,
      maximumBytesRead: 6_000_000,
    });
    return { rows: page.page.map(summary), isDone: page.isDone, continueCursor: page.continueCursor };
  },
});

export const articleUploadUrl = internalMutationGeneric({
  args: {},
  handler: ctx => ctx.storage.generateUploadUrl(),
});

async function verifyFile(ctx, args, kind) {
  const id = args[kind + "StorageId"];
  const digest = args[kind + "Sha256"];
  const size = args[kind + "Bytes"];
  if (!id && digest === undefined && size === undefined) return;
  if (!id || !digest || !size) throw Error("Incomplete article file");
  const meta = await ctx.db.system.get("_storage", id);
  if (!meta || meta.size !== size || meta.contentType !== "application/" + kind)
    throw Error("Invalid article file");
  const hex = /^[0-9a-f]{64}$/.test(meta.sha256)
    ? meta.sha256
    : Array.from(atob(meta.sha256), c => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
  if (hex !== digest) throw Error("Article digest mismatch");
}

async function save(ctx, args) {
  const article = JSON.parse(args.payloadJson);
  const { pmid, pmcid, doi, sourceKind } = article;
  const normalizedDoi = doi ? doi.toLowerCase() : undefined;
  const argsDoi = args.doi ? args.doi.toLowerCase() : undefined;
  const expectedKey = pmid || pmcid || (normalizedDoi ? "doi:" + normalizedDoi : undefined);
  const incomingKey = args.key.startsWith("doi:") ? "doi:" + args.key.slice(4).toLowerCase() : args.key;
  if (
    !expectedKey ||
    !kinds.includes(sourceKind) ||
    expectedKey !== incomingKey ||
    (args.pmid && args.pmid !== pmid) ||
    (args.pmcid && args.pmcid !== pmcid) ||
    (argsDoi && argsDoi !== normalizedDoi) ||
    (args.sourceKind && args.sourceKind !== sourceKind)
  ) {
    throw Error("Article identity mismatch");
  }
  const existing =
    (await lookup(ctx, incomingKey)) ??
    (pmcid ? await lookup(ctx, pmcid) : null) ??
    (normalizedDoi ? await lookup(ctx, "doi:" + normalizedDoi) : null);
  const prior = existing && summary(existing);
  if (
    (prior?.pmid && pmid && prior.pmid !== pmid) ||
    (prior?.pmcid && pmcid && prior.pmcid !== pmcid) ||
    (prior?.doi && normalizedDoi && prior.doi.toLowerCase() !== normalizedDoi)
  ) {
    throw Error("Conflicting article identifiers");
  }
  const { payloadJson, key: _key, pdfOnly, pmid: _pmid, pmcid: _pmcid, doi: _doi, ...files } = args;
  const row = {
    ...files,
    key: pmid || prior?.pmid || pmcid || prior?.pmcid || incomingKey,
    ...(pmid && { pmid }),
    ...(pmcid && { pmcid }),
    ...(normalizedDoi && { doi: normalizedDoi }),
    payloadJson,
    sourceKind,
    fetchedAt: Date.now(),
  };
  // A PDF retry or an upstream outage must never erase better cached text.
  if (prior && (pdfOnly || kinds.indexOf(prior.sourceKind) > kinds.indexOf(sourceKind))) {
    row.payloadJson = existing.payloadJson;
    row.sourceKind = prior.sourceKind;
    row.fetchedAt = existing.fetchedAt;
  }
  if (row.pdfStorageId || existing?.pdfStorageId) row.pdfStatus = "stored";
  if (existing) {
    await ctx.db.patch(existing._id, row);
    for (const field of ["pdfStorageId", "xmlStorageId"]) {
      if (row[field] && existing[field] && row[field] !== existing[field])
        await ctx.storage.delete(existing[field]);
    }
  } else {
    await ctx.db.insert("explorerArticles", row);
  }
  return summary({ ...existing, ...row });
}

export const write = internalMutationGeneric({
  args: fields,
  handler: save,
});

export const articleUpsert = internalMutationGeneric({
  args: {
    ...fields,
    ...articleFiles,
    pdfOnly: v.optional(v.boolean()),
    pmid: v.optional(v.string()),
    doi: v.optional(v.string()),
    sourceKind: v.string(),
  },
  handler: async (ctx, args) => {
    if (!args.pmid && !args.pmcid && !args.doi) {
      throw Error("Article requires pmid, pmcid, or doi");
    }
    if (
      (args.pdfStatus && !["stored", "non-oa", "unavailable", "error"].includes(args.pdfStatus)) ||
      (args.pdfStatus === "stored" && !args.pdfStorageId) ||
      (args.pdfSourceUrl && !args.pdfStorageId)
    ) {
      throw Error("Invalid article PDF status");
    }
    await verifyFile(ctx, args, "pdf");
    await verifyFile(ctx, args, "xml");
    return save(ctx, args);
  },
});
