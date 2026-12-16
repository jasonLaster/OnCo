/**
 * Dump the full OnCo catalog (26k+ entities + graph edges) and searchable evidence-graph index
 * (paper-result, claim, defeater, decision-model, cohort, slice) so `packages/convex-mirror/explorer_sync.py`
 * can load them idempotently into Convex alongside the canonical `phase3-dump.ts` edition.
 *
 *   npx tsx scripts/convex/explorer-dump.ts <out-dir>
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
// Load argument graph first so pool-registered papers are attached to paperResults.
import { argumentData, decisionModels, namedSlices } from "@/data/reasoning";
import { cohortProtocols } from "@/data/reasoning/enrolment-envelopes-pool-closure-2026-12";
import { paperResults } from "@/data/paper-results";
import { graph, outgoing } from "@/lib/graph";
import type { Entity } from "@/lib/schema";
import { canonical } from "../../packages/convex-mirror/convex/lib/canonical.js";
import { COLLECTIONS } from "../../packages/convex-mirror/convex/lib/collections.js";
import { isCollection, viaJson, type Collection, type RawGraph } from "./phase3-lib";

const cwd = realpathSync(resolve(__dirname, "../../src"));
const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim();
const out = process.argv[2] ?? "explorer-dump-out";
mkdirSync(out, { recursive: true });

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const clip = (text: string, max: number) => (text.length > max ? text.slice(0, max - 1) + "…" : text);
const cleanText = (parts: Array<string | number | undefined | null>, max: number) =>
  clip(parts.filter(p => p !== undefined && p !== null && String(p).trim()).map(String).join(" ").replace(/\s+/g, " ").trim(), max);

const g = graph();
const rawPaperResults = viaJson(paperResults) as Record<string, Array<Record<string, unknown>>>;
const slices = viaJson(namedSlices) as unknown as RawGraph["slices"];
const protocols = viaJson(cohortProtocols) as Array<Record<string, unknown>>;

// Map PMID -> Paper entityId, and precompute result/conflict counts per PMID
const pmidToEntityId = new Map<string, string>();
for (const e of g.entities) {
  if (e.kind === "paper" && e.pmid) pmidToEntityId.set(String(e.pmid), e.id);
}

const pmidResultCount = new Map<string, number>();
const pmidConflictCount = new Map<string, number>();
const pmidHasFullText = new Map<string, boolean>();
for (const [pmid, rows] of Object.entries(rawPaperResults)) {
  pmidResultCount.set(pmid, rows.length);
  let conflicts = 0;
  let fullText = false;
  for (const r of rows) {
    if (r.sourceConflict) conflicts++;
    const loc = (r.source as { location?: string } | undefined)?.location ?? "";
    if (loc && !/^abstract\b/i.test(loc)) fullText = true;
  }
  pmidConflictCount.set(pmid, conflicts);
  pmidHasFullText.set(pmid, fullText);
}

// 1. Entities + Edges
const entityLines: string[] = [];
const edgeLines: string[] = [];
const entityCounts: Record<string, number> = {};
let totalEdges = 0;
let fullTextPapers = 0;

for (const e of g.entities) {
  entityCounts[e.kind] = (entityCounts[e.kind] ?? 0) + 1;

  // Compute deduplicated outgoing + incoming edges (capped at 350 per entity for hub nodes like `year: 2026`)
  const seenEdge = new Set<string>();
  const edges: Array<{
    toId: string; toKind: string; toName: string; toTldr?: string;
    direction: "out" | "in"; relation: string;
  }> = [];

  for (const [to, via] of outgoing(e)) {
    if (to === e.id) continue;
    const target = g.get(to);
    if (!target) continue;
    const dedupeKey = `out|${target.id}|${via}`;
    if (seenEdge.has(dedupeKey)) continue;
    seenEdge.add(dedupeKey);
    edges.push({
      toId: target.id,
      toKind: target.kind,
      toName: target.name,
      ...(target.tldr ? { toTldr: clip(target.tldr, 220) } : {}),
      direction: "out",
      relation: String(via),
    });
  }

  for (const [, list] of g.incoming(e.id)) {
    for (const src of list) {
      if (src.id === e.id) continue;
      const dedupeKey = `in|${src.id}|backlink`;
      if (seenEdge.has(dedupeKey)) continue;
      seenEdge.add(dedupeKey);
      edges.push({
        toId: src.id,
        toKind: src.kind,
        toName: src.name,
        ...(src.tldr ? { toTldr: clip(src.tldr, 220) } : {}),
        direction: "in",
        relation: "referenced-by",
      });
    }
  }

  edges.sort((a, b) => a.toKind.localeCompare(b.toKind) || a.toName.localeCompare(b.toName));
  const cappedEdges = edges.slice(0, 350);
  totalEdges += cappedEdges.length;
  edgeLines.push(JSON.stringify({ fromId: e.id, edges: cappedEdges }));

  // Strip embedded `reportedResults` so every entity payload stays well under Convex's 1 MiB limit;
  // full-text paper results are read live from Convex `heads` + `bodies` (`kind = "paper-result"`).
  const payloadObj = { ...(e as unknown as Record<string, unknown>) };
  delete payloadObj.reportedResults;
  const payload = JSON.stringify(payloadObj);

  const pmid = e.kind === "paper" && e.pmid ? String(e.pmid) : undefined;
  const doi = e.kind === "paper" && e.doi ? String(e.doi) : undefined;
  const nctId =
    e.kind === "trial" && typeof (e as Record<string, unknown>).nct === "string"
      ? String((e as Record<string, unknown>).nct).toUpperCase()
      : e.kind === "trial" && typeof (e as Record<string, unknown>).nctId === "string"
        ? String((e as Record<string, unknown>).nctId).toUpperCase()
        : e.kind === "trial" && typeof (e as Record<string, unknown>).registryId === "string"
          ? String((e as Record<string, unknown>).registryId).toUpperCase()
          : undefined;

  let resultCount = 0;
  let conflictCount = 0;
  let hasFullText = false;
  if (pmid) {
    resultCount = pmidResultCount.get(pmid) ?? 0;
    conflictCount = pmidConflictCount.get(pmid) ?? 0;
    hasFullText = pmidHasFullText.get(pmid) ?? false;
    if (hasFullText) fullTextPapers++;
  } else if (e.kind === "trial") {
    // Aggregate counts from linked papers
    const linkedPaperIds = new Set<string>();
    for (const edge of cappedEdges) if (edge.toKind === "paper") linkedPaperIds.add(edge.toId);
    for (const pid of linkedPaperIds) {
      const p = g.get(pid);
      if (p?.kind === "paper" && p.pmid) {
        const pm = String(p.pmid);
        resultCount += pmidResultCount.get(pm) ?? 0;
        conflictCount += pmidConflictCount.get(pm) ?? 0;
        if (pmidHasFullText.get(pm)) hasFullText = true;
      }
    }
  }

  const raw = e as unknown as Record<string, unknown>;
  const aliases = [
    ...(Array.isArray(raw.aliases) ? (raw.aliases as string[]) : []),
    ...(Array.isArray(raw.aka) ? (raw.aka as string[]) : []),
  ];
  const tags = Array.isArray(e.tags) ? e.tags : [];
  const searchText = cleanText(
    [
      e.id,
      e.name,
      ...aliases,
      e.tldr,
      pmid,
      doi,
      nctId,
      typeof raw.journal === "string" ? raw.journal : undefined,
      typeof raw.authors === "string" ? raw.authors : undefined,
      typeof raw.acronym === "string" ? raw.acronym : undefined,
      typeof raw.phase === "string" ? raw.phase : undefined,
      typeof raw.status === "string" ? raw.status : undefined,
      ...tags,
      typeof e.summary === "string" ? clip(e.summary, 1800) : undefined,
    ],
    4500,
  );

  const doc: Record<string, unknown> = {
    entityId: e.id,
    kind: e.kind,
    name: e.name,
    tldr: clip(e.tldr ?? "", 1200),
    searchText,
    hasFullText,
    resultCount,
    conflictCount,
    edgeCount: edges.length,
    tags: tags.slice(0, 40),
    payload,
  };
  if (pmid) doc.pmid = pmid;
  if (doi) doc.doi = doi;
  if (nctId) doc.nctId = nctId;
  if (typeof raw.year === "number" && Number.isFinite(raw.year)) doc.year = raw.year;
  if (typeof raw.status === "string" && raw.status) doc.status = raw.status;
  if (typeof raw.phase === "string" && raw.phase) doc.phase = raw.phase;
  if (typeof raw.paperType === "string" && raw.paperType) doc.paperType = raw.paperType;
  if (typeof raw.journal === "string" && raw.journal) doc.journal = raw.journal;

  doc.sha256 = sha(canonical(doc));
  entityLines.push(JSON.stringify(doc));
}

// 2. Searchable Evidence Index (revs match `phase3-dump.ts` canonical SHA-256 byte-for-byte!)
const evidenceLines: string[] = [];
const evidenceCounts: Record<string, number> = {};
let totalConflicts = 0;
const conflictPaperSet = new Set<string>();

const incEvidence = (k: string) => {
  evidenceCounts[k] = (evidenceCounts[k] ?? 0) + 1;
};

// 2a. paper-result rows
for (const [pmid, rows] of Object.entries(rawPaperResults)) {
  const entityId = pmidToEntityId.get(pmid);
  rows.forEach((row, ordinal) => {
    incEvidence("paper-result");
    const id = typeof row.id === "string" && row.id ? row.id : undefined;
    const key = id ? `${pmid}/${id}` : `${pmid}/@${ordinal}`;
    const rev = sha(canonical(row));
    const conflict = row.sourceConflict as { note?: string; text?: string } | undefined;
    const hasConflict = Boolean(conflict && conflict.note);
    if (hasConflict) {
      totalConflicts++;
      conflictPaperSet.add(pmid);
    }
    const endpoint = typeof row.endpoint === "string" ? row.endpoint : "";
    const population = typeof row.population === "string" ? row.population : "";
    const rKind = typeof row.kind === "string" ? row.kind : "";
    const srcText = typeof (row.source as { text?: string } | undefined)?.text === "string"
      ? (row.source as { text: string }).text
      : "";
    const srcLoc = typeof (row.source as { location?: string } | undefined)?.location === "string"
      ? (row.source as { location: string }).location
      : "";
    const title = clip(endpoint || `${rKind} (${pmid})`, 240);
    const subtitle = clip([population, srcLoc, rKind].filter(Boolean).join(" · "), 260);
    const searchText = cleanText(
      [pmid, id, rKind, endpoint, population, srcLoc, clip(srcText, 900), conflict?.note],
      2200,
    );
    const entry: Record<string, unknown> = {
      kind: "paper-result",
      key,
      group: pmid,
      rev,
      title,
      searchText,
      hasConflict,
    };
    if (subtitle) entry.subtitle = subtitle;
    if (conflict?.note) entry.conflictNote = clip(conflict.note, 500);
    if (rKind) entry.resultKind = rKind;
    if (entityId) entry.entityId = entityId;
    evidenceLines.push(JSON.stringify(entry));
  });
}

// 2b. Reasoning graph slices & members (index decision-model, claim, defeater, cohort, slice — bindings/inputs/consumers are counted and loaded live from heads+bodies!)
const memberKey: Record<Collection, (m: Record<string, string>) => string> = {
  claims: m => m.id,
  defeaters: m => m.id,
  cohorts: m => m.id,
  inputs: m => m.id,
  decisions: m => m.id,
  bindings: m => m.result,
  consumers: m => `${m.tool}#${m.card}`,
};

const indexedGraphCollections = new Set<Collection>(["decisions", "claims", "defeaters", "cohorts"]);
const sliceSummaries: Array<Record<string, unknown>> = [];

slices.forEach(([sliceId, collections]) => {
  incEvidence("slice");
  const sliceBody = { collections: Object.keys(collections) };
  const sliceRev = sha(canonical(sliceBody));
  const counts: Record<string, number> = {};
  let firstDecisionTitle = "";

  for (const [collectionName, members] of Object.entries(collections)) {
    if (!isCollection(collectionName) || !Array.isArray(members)) continue;
    const convexKind = COLLECTIONS[collectionName];
    counts[convexKind] = members.length;
    for (const rawMember of members) {
      incEvidence(convexKind);
      if (!indexedGraphCollections.has(collectionName)) continue;
      const m = rawMember as Record<string, unknown>;
      const k = memberKey[collectionName](m as Record<string, string>);
      const key = `${sliceId}/${k}`;
      const rev = sha(canonical(m));
      const title = clip(
        String(m.title ?? m.statement ?? m.label ?? m.name ?? m.id ?? k),
        240,
      );
      if (collectionName === "decisions" && !firstDecisionTitle && typeof m.title === "string") {
        firstDecisionTitle = m.title;
      }
      const subtitle = clip(
        [
          sliceId,
          typeof m.kind === "string" ? m.kind : undefined,
          typeof m.status === "string" ? m.status : undefined,
          typeof m.polarity === "string" ? m.polarity : undefined,
          typeof m.design === "string" ? m.design : undefined,
        ]
          .filter(Boolean)
          .join(" · "),
        240,
      );
      const searchText = cleanText(
        [
          sliceId,
          k,
          convexKind,
          title,
          typeof m.summary === "string" ? clip(m.summary, 600) : undefined,
          typeof m.mechanism === "string" ? m.mechanism : undefined,
          typeof m.population === "string" ? m.population : undefined,
          typeof m.intervention === "string" ? m.intervention : undefined,
          typeof m.comparator === "string" ? m.comparator : undefined,
          typeof m.outcome === "string" ? m.outcome : undefined,
        ],
        2000,
      );
      const entry: Record<string, unknown> = {
        kind: convexKind,
        key,
        group: sliceId,
        rev,
        title,
        searchText,
        hasConflict: false,
      };
      if (subtitle) entry.subtitle = subtitle;
      evidenceLines.push(JSON.stringify(entry));
    }
  }

  sliceSummaries.push({
    id: sliceId,
    title: firstDecisionTitle || sliceId,
    claims: counts.claim ?? 0,
    defeaters: counts.defeater ?? 0,
    bindings: counts.binding ?? 0,
    cohorts: counts.cohort ?? 0,
    decisions: counts["decision-model"] ?? 0,
    inputs: counts["model-input"] ?? 0,
    consumers: counts.consumer ?? 0,
  });

  evidenceLines.push(
    JSON.stringify({
      kind: "slice",
      key: sliceId,
      group: sliceId,
      rev: sliceRev,
      title: firstDecisionTitle || sliceId,
      subtitle: `${counts.claim ?? 0} claims · ${counts.defeater ?? 0} defeaters · ${counts["decision-model"] ?? 0} models`,
      searchText: cleanText([sliceId, firstDecisionTitle], 500),
      hasConflict: false,
    }),
  );
});

for (const _ of protocols) incEvidence("cohort-protocol");

sliceSummaries.sort((a, b) => Number(b.claims) - Number(a.claims) || String(a.id).localeCompare(String(b.id)));

const totalEvidenceRows = Object.values(evidenceCounts).reduce((a, b) => a + b, 0);
const stats = {
  commit,
  syncedAt: new Date().toISOString(),
  totalEntities: g.entities.length,
  totalEdges,
  totalEvidenceRows,
  totalPaperResults: evidenceCounts["paper-result"] ?? 0,
  totalClaims: argumentData.claims.length,
  totalDefeaters: argumentData.defeaters.length,
  totalBindings: argumentData.bindings.length,
  totalCohorts: argumentData.cohorts.length,
  totalDecisionModels: decisionModels.length,
  totalSlices: slices.length,
  totalConflicts,
  conflictPapers: conflictPaperSet.size,
  fullTextPapers,
  entityCountsJson: JSON.stringify(
    Object.entries(entityCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([kind, count]) => ({ kind, count })),
  ),
  evidenceCountsJson: JSON.stringify(
    Object.entries(evidenceCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([kind, count]) => ({ kind, count })),
  ),
  slicesJson: JSON.stringify(sliceSummaries),
};

writeFileSync(join(out, "entities.ndjson.gz"), gzipSync(entityLines.join("\n") + "\n"));
writeFileSync(join(out, "edges.ndjson.gz"), gzipSync(edgeLines.join("\n") + "\n"));
writeFileSync(join(out, "evidence-index.ndjson.gz"), gzipSync(evidenceLines.join("\n") + "\n"));
writeFileSync(join(out, "stats.json"), JSON.stringify(stats, null, 2) + "\n");

console.log(
  JSON.stringify(
    {
      commit,
      out,
      entities: entityLines.length,
      edgeGroups: edgeLines.length,
      totalEdges,
      evidenceIndexRows: evidenceLines.length,
      totalEvidenceRows,
      totalConflicts,
      conflictPapers: conflictPaperSet.size,
      fullTextPapers,
    },
    null,
    2,
  ),
);
