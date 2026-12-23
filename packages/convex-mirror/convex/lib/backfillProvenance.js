// Pure builder for Schema v3 backfill provenance attached to getPaperResults when opted in.
// Only values actually surfaced on getPaperResults rows[].facets (via explorer-facets.ts) are described:
//   - analysis.timeOrigin -> facets.timeOrigin
//   - subgroupFamily.timing.at -> facets.subgroupTimingAt
//   - subgroupFamily.timing.formedAt -> facets.subgroupFormedAt
//   - subgroupFamily.prespecified -> facets.subgroupPrespecified
// Inferred sidecar entries (basis !== "quoted") are never applied by applyBackfill and are excluded.
// Audit status is reported verbatim from backfillProvenance; missing records are stated as "unknown", never guessed.

export const SURFACED_BACKFILL_FIELDS = {
  analysis: {
    timeOrigin: "timeOrigin",
  },
  subgroupFamily: {
    "timing.at": "subgroupTimingAt",
    "timing.formedAt": "subgroupFormedAt",
    prespecified: "subgroupPrespecified",
  },
};

export const SURFACED_FACET_NAMES = [
  "timeOrigin",
  "subgroupTimingAt",
  "subgroupFormedAt",
  "subgroupPrespecified",
];

// Hard caps so opted-in provenance stays bounded in both Convex DB reads and MCP response size.
export const MAX_PROVENANCE_ROWS = 150;
export const MAX_PROVENANCE_ENTRIES = 100;
export const MAX_PROVENANCE_BYTES = 24_000;

/**
 * Inspect returned rows[].facets to see which surfaced Schema v3 fields could have been backfilled.
 * If none are present, callers can skip reading backfillSidecars and backfillProvenance entirely.
 */
export function activeSurfacedTargets(rows) {
  const activeFields = new Set();
  for (const row of rows ?? []) {
    const f = row?.facets;
    if (!f || typeof f !== "object") continue;
    if (f.timeOriginInferred === true) activeFields.add("timeOrigin");
    if (f.subgroupTimingInferred === true) activeFields.add("subgroupTimingAt");
    if (f.subgroupFormedAtInferred === true) activeFields.add("subgroupFormedAt");
    if (f.subgroupPrespecified !== undefined) activeFields.add("subgroupPrespecified");
  }
  const analysis = activeFields.has("timeOrigin");
  const subgroupFamily =
    activeFields.has("subgroupTimingAt") ||
    activeFields.has("subgroupFormedAt") ||
    activeFields.has("subgroupPrespecified");
  return {
    any: analysis || subgroupFamily,
    analysis,
    subgroupFamily,
    activeFields,
  };
}

function safeJsonParse(raw) {
  if (typeof raw !== "string" || !raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Build the bounded backfillProvenance payload for getPaperResults.
 * Pure: takes already-fetched rows, the optional backfillSidecars row, and optional backfillProvenance rows.
 */
export function buildBackfillProvenance({
  rows,
  sidecarRow = null,
  provenanceRows = [],
  provenanceRowsTruncated = false,
}) {
  const active = activeSurfacedTargets(rows);
  if (!active.any) {
    return {
      scope: "facet-fields",
      surfacedFields: SURFACED_FACET_NAMES,
      entries: [],
      omittedCount: 0,
      truncated: false,
      note: "No returned result rows carry backfilled Schema v3 facet values.",
    };
  }

  // A fill is skipped where the document already holds a value, and facets carry no v3 ids. So an entry is listed only
  // when a returned row could be showing it: same field, flagged as filled, and the same value where one is stored.
  const shown = new Map(SURFACED_FACET_NAMES.map(n => [n, new Set()]));
  for (const row of rows) {
    const f = row?.facets ?? {};
    if (f.timeOriginInferred === true) shown.get("timeOrigin").add(f.timeOrigin);
    if (f.subgroupTimingInferred === true) shown.get("subgroupTimingAt").add(f.subgroupTimingAt);
    if (f.subgroupFormedAtInferred === true) shown.get("subgroupFormedAt").add(f.subgroupFormedAt);
    if (f.subgroupPrespecified !== undefined) shown.get("subgroupPrespecified").add(f.subgroupPrespecified);
  }

  const auditByKey = new Map();
  const candidates = [];
  const seen = new Set();

  // 1. Index backfillProvenance rows: emit rule fills directly and index audit metadata for model-quoted entries.
  for (const row of provenanceRows ?? []) {
    if (!row || (row.target !== "analysis" && row.target !== "subgroupFamily")) continue;
    const parsed = safeJsonParse(row.payloadJson);
    const fields = Array.isArray(parsed?.fields) ? parsed.fields : [];
    const model = typeof row.model === "string" && row.model ? row.model : "unknown";
    const audit = typeof row.audit === "string" && row.audit ? row.audit : "unknown";
    const auditModel = typeof row.auditModel === "string" && row.auditModel ? row.auditModel : undefined;
    const date = typeof row.date === "string" && row.date ? row.date : undefined;

    if (model.startsWith("script:")) {
      for (const field of fields) {
        const facetField = SURFACED_BACKFILL_FIELDS[row.target]?.[field];
        if (!facetField || !active.activeFields.has(facetField)) continue;
        const key = `${row.target}:${row.entryId}:${field}`;
        if (seen.has(key)) continue;
        seen.add(key);
        candidates.push({
          target: row.target,
          id: row.entryId,
          field,
          facetField,
          fillMethod: "rule",
          model,
          audit,
          ...(auditModel ? { auditModel } : {}),
          ...(date ? { date } : {}),
        });
      }
    } else {
      for (const field of fields) {
        if (!SURFACED_BACKFILL_FIELDS[row.target]?.[field]) continue;
        auditByKey.set(`${row.target}:${row.entryId}:${field}`, { audit, auditModel, date, model });
      }
    }
  }

  // 2. Read quoted sidecar entries for active surfaced fields. Inferred entries are never applied and are excluded.
  //    Rule fills run before applyBackfill (which is fill-only), so a rule-filled key is not overwritten by a sidecar.
  const pmcid = typeof sidecarRow?.pmcid === "string" && sidecarRow.pmcid ? sidecarRow.pmcid : undefined;
  const sidecar = sidecarRow && sidecarRow.quotedCount !== 0 ? safeJsonParse(sidecarRow.payloadJson) : null;
  if (sidecar && Array.isArray(sidecar.entries)) {
    const readerModel = typeof sidecar.model === "string" && sidecar.model ? sidecar.model : "unknown";
    for (const entry of sidecar.entries) {
      if (!entry || entry.basis !== "quoted") continue;
      if (entry.target !== "analysis" && entry.target !== "subgroupFamily") continue;
      const facetField = SURFACED_BACKFILL_FIELDS[entry.target]?.[entry.field];
      if (!facetField || !shown.get(facetField).has(entry.value)) continue;
      const key = `${entry.target}:${entry.id}:${entry.field}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const prov = auditByKey.get(key);
      const quote = typeof entry.quote === "string" && entry.quote ? entry.quote : undefined;
      candidates.push({
        target: entry.target,
        id: entry.id,
        field: entry.field,
        facetField,
        ...(entry.value !== undefined ? { value: entry.value } : {}),
        fillMethod: "model-quoted",
        ...(quote ? { quote } : {}),
        model: prov?.model ?? readerModel,
        audit: prov?.audit ?? "unknown",
        ...(prov?.auditModel ? { auditModel: prov.auditModel } : {}),
        ...(prov?.date ? { date: prov.date } : {}),
      });
    }
  }

  // 3. Enforce entry count and byte size caps so responses stay bounded.
  const entries = [];
  let usedBytes = 0;
  for (const item of candidates) {
    if (entries.length >= MAX_PROVENANCE_ENTRIES) break;
    const itemBytes = JSON.stringify(item).length + 1;
    if (entries.length > 0 && usedBytes + itemBytes > MAX_PROVENANCE_BYTES) break;
    entries.push(item);
    usedBytes += itemBytes;
  }

  const omittedCount = candidates.length - entries.length;
  const truncated = Boolean(provenanceRowsTruncated || omittedCount > 0);
  const hasAnySource = Boolean(sidecarRow || (provenanceRows && provenanceRows.length > 0));
  const note = !entries.length
    ? hasAnySource
      ? "No quoted sidecar or rule backfill entries matched the surfaced facet fields on the returned rows; any inferred facet values have unknown backfill provenance or came from non-backfill timing inference."
      : "No backfill sidecar or provenance records found for this PMID; any inferred facet values have unknown backfill provenance."
    : "Recorded backfill fills for this paper that match a field on the returned rows' facets. Rows do not store v3 analysis or subgroupFamily ids, so an entry cannot be tied to one row and does not prove that a row's value came from it. Inferred sidecar entries are not applied and are excluded.";

  return {
    scope: "facet-fields",
    surfacedFields: SURFACED_FACET_NAMES,
    ...(pmcid ? { pmcid } : {}),
    entries,
    omittedCount,
    truncated,
    note,
  };
}
