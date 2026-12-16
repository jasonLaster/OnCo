/**
 * Single-process, in-memory Bun + TypeScript sync & verification CLI for the Convex-only OnCo Explorer.
 *
 *   bun run packages/convex-mirror/src/explorer-sync.ts sync [--skip-evidence] [--skip-edges] [--all-edges] [--workers N] [--config FILE] [--allow-remote]
 *   bun run packages/convex-mirror/src/explorer-sync.ts status [--convex-url URL]
 *   bun run packages/convex-mirror/src/explorer-sync.ts verify [--convex-url URL]
 *
 * Zero temp files, zero gzip round-trips, zero Python/Node subprocess hops: loads `graph()`, `paperResults`,
 * and `argumentData` once in memory (~1.6s on Bun) and streams idempotent diffs straight to Convex.
 */
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { canonical } from "../convex/lib/canonical.js";
import { COLLECTIONS } from "../convex/lib/collections.js";
import {
  byteBatches,
  createRpcClient,
  loadConfig,
  mapPool,
  queryPublic,
  REPO_ROOT,
  sha256Hex,
  type RpcClient,
} from "./client";
import { syncEvidenceRows, type EditionSummary, type EvidenceKind, type EvidenceRow } from "./evidence";

const clip = (text: string, max: number) => (text.length > max ? text.slice(0, max - 1) + "…" : text);
const cleanText = (parts: Array<string | number | undefined | null>, max: number) =>
  clip(
    parts
      .filter(p => p !== undefined && p !== null && String(p).trim())
      .map(String)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim(),
    max,
  );

type CollectionName = keyof typeof COLLECTIONS;
const COLLECTION_KEYS = new Set<string>(Object.keys(COLLECTIONS));
const isCollection = (k: string): k is CollectionName => COLLECTION_KEYS.has(k);
const INDEXED_COLLECTIONS = new Set<CollectionName>(["decisions", "claims", "defeaters", "cohorts"]);

const MEMBER_KEY: Record<CollectionName, (m: Record<string, string>) => [key: string, graphId: string]> = {
  claims: m => [m.id, m.id],
  defeaters: m => [m.id, m.id],
  cohorts: m => [m.id, m.id],
  inputs: m => [m.id, m.id],
  decisions: m => [m.id, m.id],
  bindings: m => [m.result, m.result],
  consumers: m => [`${m.tool}#${m.card}`, ""],
};

export type ExplorerEdge = {
  toId: string;
  toKind: string;
  toName: string;
  toTldr?: string;
  direction: "out" | "in";
  relation: string;
};

export type ExplorerEntityDoc = {
  entityId: string;
  kind: string;
  name: string;
  tldr: string;
  searchText: string;
  pmid?: string;
  doi?: string;
  nctId?: string;
  year?: number;
  status?: string;
  phase?: string;
  paperType?: string;
  journal?: string;
  hasFullText: boolean;
  resultCount: number;
  conflictCount: number;
  edgeCount: number;
  tags: string[];
  sha256: string;
  payload: string;
};

export type EvidenceIndexDoc = {
  kind: string;
  key: string;
  group?: string;
  rev: string;
  title: string;
  subtitle?: string;
  searchText: string;
  hasConflict: boolean;
  conflictNote?: string;
  resultKind?: string;
  entityId?: string;
};

/** Pure helper: extract NCT identifier across Trial.nct / nctId / registryId fields. */
export function extractNctId(raw: Record<string, unknown>): string | undefined {
  if (raw.kind !== "trial") return undefined;
  for (const field of ["nct", "nctId", "registryId"] as const) {
    const val = raw[field];
    if (typeof val === "string" && val.trim()) return val.trim().toUpperCase();
  }
  return undefined;
}

/** Pure helper: build a single `explorerEntities` document with `reportedResults` stripped & deterministic `sha256`. */
export function buildEntityDoc(
  raw: Record<string, unknown>,
  metrics: { hasFullText: boolean; resultCount: number; conflictCount: number; edgeCount: number },
): ExplorerEntityDoc {
  const payloadObj = { ...raw };
  delete payloadObj.reportedResults;
  const payload = JSON.stringify(payloadObj);

  const entityId = String(raw.id);
  const kind = String(raw.kind);
  const name = String(raw.name ?? entityId);
  const tldr = clip(String(raw.tldr ?? ""), 1200);
  const pmid = kind === "paper" && typeof raw.pmid === "string" && raw.pmid ? raw.pmid : undefined;
  const doi = kind === "paper" && typeof raw.doi === "string" && raw.doi ? raw.doi : undefined;
  const nctId = extractNctId(raw);

  const aliases = [
    ...(Array.isArray(raw.aliases) ? (raw.aliases as string[]) : []),
    ...(Array.isArray(raw.aka) ? (raw.aka as string[]) : []),
  ];
  const tags = Array.isArray(raw.tags) ? (raw.tags as string[]).slice(0, 40) : [];

  const searchText = cleanText(
    [
      entityId,
      name,
      ...aliases,
      tldr,
      pmid,
      doi,
      nctId,
      typeof raw.journal === "string" ? raw.journal : undefined,
      typeof raw.authors === "string" ? raw.authors : undefined,
      typeof raw.acronym === "string" ? raw.acronym : undefined,
      typeof raw.phase === "string" ? raw.phase : undefined,
      typeof raw.status === "string" ? raw.status : undefined,
      ...tags,
      typeof raw.summary === "string" ? clip(raw.summary, 1800) : undefined,
    ],
    4500,
  );

  const doc: Record<string, unknown> = {
    entityId,
    kind,
    name,
    tldr,
    searchText,
    hasFullText: metrics.hasFullText,
    resultCount: metrics.resultCount,
    conflictCount: metrics.conflictCount,
    edgeCount: metrics.edgeCount,
    tags,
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

  doc.sha256 = sha256Hex(canonical(doc));
  return doc as ExplorerEntityDoc;
}

/** Pure helper: deduplicate, sort, and cap outgoing + incoming entity edges. */
export function buildEdgesForEntity(
  selfId: string,
  outgoingPairs: Array<[string, string]>,
  incomingEntities: Array<{ id: string; kind: string; name: string; tldr?: string }>,
  lookup: (id: string) => { id: string; kind: string; name: string; tldr?: string } | undefined,
  maxEdges = 350,
): { capped: ExplorerEdge[]; totalCount: number } {
  const seen = new Set<string>();
  const edges: ExplorerEdge[] = [];

  for (const [toId, via] of outgoingPairs) {
    if (toId === selfId) continue;
    const target = lookup(toId);
    if (!target) continue;
    const dedupeKey = `out|${target.id}|${via}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    edges.push({
      toId: target.id,
      toKind: target.kind,
      toName: target.name,
      ...(target.tldr ? { toTldr: clip(target.tldr, 220) } : {}),
      direction: "out",
      relation: via,
    });
  }

  for (const src of incomingEntities) {
    if (src.id === selfId) continue;
    const dedupeKey = `in|${src.id}|backlink`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    edges.push({
      toId: src.id,
      toKind: src.kind,
      toName: src.name,
      ...(src.tldr ? { toTldr: clip(src.tldr, 220) } : {}),
      direction: "in",
      relation: "referenced-by",
    });
  }

  edges.sort((a, b) => a.toKind.localeCompare(b.toKind) || a.toName.localeCompare(b.toName));
  return { capped: edges.slice(0, maxEdges), totalCount: edges.length };
}

/** Load the full OnCo corpus once in memory and build canonical evidence rows + catalog + edges + evidence index + stats. */
async function buildCorpusInMemory() {
  const t0 = performance.now();
  // Load argument graph first so pool-registered papers attach to paperResults.
  const reasoning = await import("../../../src/data/reasoning/index");
  const envelopes = await import("../../../src/data/reasoning/enrolment-envelopes-pool-closure-2026-12");
  const { paperResults } = await import("../../../src/data/paper-results");
  const { graph, outgoing } = await import("../../../src/lib/graph");

  const viaJson = <T>(value: T): T => JSON.parse(JSON.stringify(value));
  const g = graph();
  const rawPaperResults = viaJson(paperResults) as Record<string, Array<Record<string, unknown>>>;
  const slices = viaJson(reasoning.namedSlices) as Array<[string, Record<string, unknown[]>]>;
  const protocols = viaJson(envelopes.cohortProtocols) as Array<Record<string, unknown>>;
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" }).trim();

  // Map PMID -> entityId + result/conflict/fullText counters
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

  // 1. Entities & Edges
  const entities: ExplorerEntityDoc[] = [];
  const edgeGroups: Array<{ fromId: string; edges: ExplorerEdge[] }> = [];
  const entityCounts: Record<string, number> = {};
  let totalEdges = 0;
  let fullTextPapers = 0;

  for (const e of g.entities) {
    entityCounts[e.kind] = (entityCounts[e.kind] ?? 0) + 1;
    const incomingList: Array<{ id: string; kind: string; name: string; tldr?: string }> = [];
    for (const [, list] of g.incoming(e.id)) {
      for (const src of list) incomingList.push(src);
    }
    const { capped, totalCount } = buildEdgesForEntity(
      e.id,
      outgoing(e).map(([to, via]) => [to, String(via)]),
      incomingList,
      id => g.get(id),
    );
    totalEdges += capped.length;
    edgeGroups.push({ fromId: e.id, edges: capped });

    const pmid = e.kind === "paper" && e.pmid ? String(e.pmid) : undefined;
    let resultCount = 0;
    let conflictCount = 0;
    let hasFullText = false;

    if (pmid) {
      resultCount = pmidResultCount.get(pmid) ?? 0;
      conflictCount = pmidConflictCount.get(pmid) ?? 0;
      hasFullText = pmidHasFullText.get(pmid) ?? false;
      if (hasFullText) fullTextPapers++;
    } else if (e.kind === "trial") {
      const linkedPapers = new Set<string>();
      for (const edge of capped) if (edge.toKind === "paper") linkedPapers.add(edge.toId);
      for (const pid of linkedPapers) {
        const p = g.get(pid);
        if (p?.kind === "paper" && p.pmid) {
          const pm = String(p.pmid);
          resultCount += pmidResultCount.get(pm) ?? 0;
          conflictCount += pmidConflictCount.get(pm) ?? 0;
          if (pmidHasFullText.get(pm)) hasFullText = true;
        }
      }
    }

    entities.push(
      buildEntityDoc(e as unknown as Record<string, unknown>, {
        hasFullText,
        resultCount,
        conflictCount,
        edgeCount: totalCount,
      }),
    );
  }

  // 2. Canonical Evidence Graph rows (`heads`/`bodies`) + Searchable Evidence Index (`explorerEvidenceIndex`)
  const evidenceRows: EvidenceRow[] = [];
  const evidenceIndex: EvidenceIndexDoc[] = [];
  const evidenceCounts: Record<string, number> = {};
  let totalConflicts = 0;
  let totalOpenDefeaters = 0;
  const conflictPaperSet = new Set<string>();

  const incEvidence = (k: string) => {
    evidenceCounts[k] = (evidenceCounts[k] ?? 0) + 1;
  };

  for (const [pmid, rows] of Object.entries(rawPaperResults)) {
    const entityId = pmidToEntityId.get(pmid);
    rows.forEach((row, ordinal) => {
      incEvidence("paper-result");
      const id = typeof row.id === "string" && row.id ? row.id : undefined;
      const key = id ? `${pmid}/${id}` : `${pmid}/@${ordinal}`;
      const body = canonical(row);
      const rev = sha256Hex(body);
      const evRow: EvidenceRow = {
        kind: "paper-result",
        key,
        op: "put",
        ordinal,
        group: pmid,
        rev,
        json: JSON.stringify(row),
      };
      if (id) evRow.graphId = id;
      evidenceRows.push(evRow);

      const conflict = row.sourceConflict as { note?: string; text?: string } | undefined;
      const hasConflict = Boolean(conflict && conflict.note);
      if (hasConflict) {
        totalConflicts++;
        conflictPaperSet.add(pmid);
      }
      const endpoint = typeof row.endpoint === "string" ? row.endpoint : "";
      const population = typeof row.population === "string" ? row.population : "";
      const rKind = typeof row.kind === "string" ? row.kind : "";
      const src = row.source as { text?: string; location?: string } | undefined;
      const srcText = typeof src?.text === "string" ? src.text : "";
      const srcLoc = typeof src?.location === "string" ? src.location : "";

      const entry: EvidenceIndexDoc = {
        kind: "paper-result",
        key,
        group: pmid,
        rev,
        title: clip(endpoint || `${rKind} (${pmid})`, 240),
        searchText: cleanText(
          [pmid, id, rKind, endpoint, population, srcLoc, clip(srcText, 900), conflict?.note],
          2200,
        ),
        hasConflict,
      };
      const subtitle = clip([population, srcLoc, rKind].filter(Boolean).join(" · "), 260);
      if (subtitle) entry.subtitle = subtitle;
      if (conflict?.note) entry.conflictNote = clip(conflict.note, 500);
      if (rKind) entry.resultKind = rKind;
      if (entityId) entry.entityId = entityId;
      evidenceIndex.push(entry);
    });
  }

  const sliceSummaries: Array<Record<string, unknown>> = [];

  slices.forEach(([sliceId, collections], sliceOrdinal) => {
    incEvidence("slice");
    const sliceValue = { collections: Object.keys(collections) };
    const sliceRev = sha256Hex(canonical(sliceValue));
    evidenceRows.push({
      kind: "slice",
      key: sliceId,
      op: "put",
      ordinal: sliceOrdinal,
      rev: sliceRev,
      json: JSON.stringify(sliceValue),
    });

    const counts: Record<string, number> = {};
    let openDefeaters = 0;
    let firstDecisionTitle = "";

    for (const [collectionName, members] of Object.entries(collections)) {
      if (!isCollection(collectionName) || !Array.isArray(members)) continue;
      const convexKind = COLLECTIONS[collectionName] as EvidenceKind;
      counts[convexKind] = members.length;

      members.forEach((rawMember, place) => {
        incEvidence(convexKind);
        const m = rawMember as Record<string, unknown>;
        const [k, graphId] = MEMBER_KEY[collectionName](m as Record<string, string>);
        if (!k || k.includes("undefined")) {
          throw new Error(`Member of ${sliceId}.${collectionName} missing key at ${place}`);
        }
        const key = `${sliceId}/${k}`;
        const rev = sha256Hex(canonical(m));
        const evRow: EvidenceRow = {
          kind: convexKind,
          key,
          op: "put",
          ordinal: place,
          group: sliceId,
          rev,
          json: JSON.stringify(m),
        };
        if (graphId) evRow.graphId = graphId;
        evidenceRows.push(evRow);

        if (collectionName === "defeaters" && m.status === "open") {
          openDefeaters++;
          totalOpenDefeaters++;
        }

        if (!INDEXED_COLLECTIONS.has(collectionName)) return;
        const title = clip(String(m.title ?? m.statement ?? m.label ?? m.name ?? m.id ?? k), 240);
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
        const entry: EvidenceIndexDoc = {
          kind: convexKind,
          key,
          group: sliceId,
          rev,
          title,
          searchText: cleanText(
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
          ),
          hasConflict: false,
        };
        if (subtitle) entry.subtitle = subtitle;
        evidenceIndex.push(entry);
      });
    }

    sliceSummaries.push({
      id: sliceId,
      title: firstDecisionTitle || sliceId,
      claims: counts.claim ?? 0,
      defeaters: counts.defeater ?? 0,
      openDefeaters,
      bindings: counts.binding ?? 0,
      cohorts: counts.cohort ?? 0,
      decisions: counts["decision-model"] ?? 0,
      inputs: counts["model-input"] ?? 0,
      consumers: counts.consumer ?? 0,
    });

    evidenceIndex.push({
      kind: "slice",
      key: sliceId,
      group: sliceId,
      rev: sliceRev,
      title: firstDecisionTitle || sliceId,
      subtitle: `${counts.claim ?? 0} claims · ${openDefeaters} open / ${counts.defeater ?? 0} defeaters · ${counts["decision-model"] ?? 0} models`,
      searchText: cleanText([sliceId, firstDecisionTitle], 500),
      hasConflict: false,
    });
  });

  protocols.forEach((row, ordinal) => {
    incEvidence("cohort-protocol");
    const trial = String(row.trial);
    const firstCohort = String((row.cohorts as string[])[0]);
    const rev = sha256Hex(canonical(row));
    evidenceRows.push({
      kind: "cohort-protocol",
      key: `${trial}/${firstCohort}`,
      op: "put",
      ordinal,
      rev,
      json: JSON.stringify(row),
    });
  });

  sliceSummaries.sort((a, b) => Number(b.claims) - Number(a.claims) || String(a.id).localeCompare(String(b.id)));
  const totalEvidenceRows = Object.values(evidenceCounts).reduce((a, b) => a + b, 0);

  const stats: Record<string, unknown> = {
    commit,
    syncedAt: new Date().toISOString(),
    totalEntities: g.entities.length,
    totalEdges,
    totalEvidenceRows,
    totalPaperResults: evidenceCounts["paper-result"] ?? 0,
    totalClaims: reasoning.argumentData.claims.length,
    totalDefeaters: reasoning.argumentData.defeaters.length,
    totalOpenDefeaters,
    totalBindings: reasoning.argumentData.bindings.length,
    totalCohorts: reasoning.argumentData.cohorts.length,
    totalDecisionModels: reasoning.decisionModels.length,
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

  return {
    loadMs: Math.round(performance.now() - t0),
    commit,
    entities,
    edgeGroups,
    evidenceRows,
    evidenceIndex,
    stats,
  };
}

async function fetchAllPages<T>(client: RpcClient, op: string, numItems = 1500): Promise<T[]> {
  const rows: T[] = [];
  let cursor: string | null = null;
  while (true) {
    const args: Record<string, unknown> = { numItems };
    if (cursor !== null) args.cursor = cursor;
    const page = await client<{ rows: T[]; isDone: boolean; continueCursor: string }>(op, args);
    rows.push(...page.rows);
    if (page.isDone) return rows;
    cursor = page.continueCursor;
  }
}

async function cmdSync(opts: {
  config?: string;
  allowRemote: boolean;
  skipEvidence: boolean;
  skipEdges: boolean;
  allEdges: boolean;
  workers: number;
}) {
  const started = performance.now();
  const cfg = loadConfig(opts.config);
  const mirror = createRpcClient(cfg.site, cfg.token, "/mirror", { allowRemote: opts.allowRemote });
  const evidenceClient = createRpcClient(cfg.site, cfg.token, "/evidence", { allowRemote: opts.allowRemote });

  console.log("[bun-sync] loading full OnCo graph + evidence corpus in memory...");
  const corpus = await buildCorpusInMemory();
  console.log(
    `[bun-sync] loaded in ${corpus.loadMs}ms: ${corpus.entities.length} entities, ` +
      `${corpus.evidenceRows.length} evidence rows, ${corpus.evidenceIndex.length} index rows (commit ${corpus.commit.slice(0, 9)})`,
  );

  // 1. Canonical Evidence Graph
  let evidenceSummary: Record<string, unknown>;
  if (!opts.skipEvidence) {
    evidenceSummary = await syncEvidenceRows(evidenceClient, corpus.evidenceRows, corpus.commit, opts.workers);
  } else {
    evidenceSummary = {
      skipped: true,
      published: await evidenceClient<EditionSummary | null>("published"),
      tip: await evidenceClient("tip"),
    };
  }

  // 2. Catalog Entities (incremental by sha256)
  const tEnt = performance.now();
  const existingRows = await fetchAllPages<{ entityId: string; sha256: string }>(mirror, "explorerEntityHashes");
  const existingEntities = new Map(existingRows.map(r => [r.entityId, r.sha256]));
  const desiredIds = new Set(corpus.entities.map(e => e.entityId));
  const toUpsert = corpus.entities.filter(e => existingEntities.get(e.entityId) !== e.sha256);
  const staleIds = [...existingEntities.keys()].filter(id => !desiredIds.has(id)).sort();
  const changedIds = new Set(toUpsert.map(e => e.entityId));

  console.log(
    `[catalog] entities: ${corpus.entities.length} total, ${toUpsert.length} to upsert, ` +
      `${staleIds.length} stale (${existingEntities.size} already in Convex)`,
  );
  let entInserted = 0;
  let entUpdated = 0;
  const entBatches = byteBatches(toUpsert, 35, 1_100_000);
  await mapPool(entBatches, opts.workers, async batch => {
    const res = await mirror<{ inserted: number; updated: number }>("explorerUpsertEntities", { entries: batch });
    entInserted += res.inserted;
    entUpdated += res.updated;
  });

  let entPruned = 0;
  for (const batch of byteBatches(staleIds, 100, 200_000)) {
    const res = await mirror<{ deleted: number }>("explorerPruneEntities", { entityIds: batch });
    entPruned += res.deleted;
  }
  console.log(
    `[catalog] entities synced in ${((performance.now() - tEnt) / 1000).toFixed(1)}s ` +
      `(inserted=${entInserted}, updated=${entUpdated}, pruned=${entPruned})`,
  );

  // 3. Edges (changed entities or initial sync / --all-edges)
  let edgesWritten = 0;
  if (!opts.skipEdges) {
    const tEdge = performance.now();
    const needAll = opts.allEdges || existingEntities.size === 0;
    const edgeTargets = corpus.edgeGroups.filter(g => needAll || changedIds.has(g.fromId));
    console.log(`[catalog] edges: syncing ${edgeTargets.length} entity neighborhoods...`);
    const edgeBatches = byteBatches(edgeTargets, 15, 700_000);
    await mapPool(edgeBatches, opts.workers, async batch => {
      const res = await mirror<{ inserted: number }>("explorerReplaceEdges", { items: batch });
      edgesWritten += res.inserted;
    });
    console.log(`[catalog] edges synced in ${((performance.now() - tEdge) / 1000).toFixed(1)}s (inserted=${edgesWritten})`);
  }

  // 4. Searchable Evidence Index (incremental by rev)
  const tIdx = performance.now();
  const existingIdxRows = await fetchAllPages<{ kind: string; key: string; rev: string }>(
    mirror,
    "explorerEvidenceRevs",
    2500,
  );
  const existingIdx = new Map(existingIdxRows.map(r => [`${r.kind}\0${r.key}`, r.rev]));
  const desiredIdxKeys = new Set(corpus.evidenceIndex.map(r => `${r.kind}\0${r.key}`));
  const idxToUpsert = corpus.evidenceIndex.filter(r => existingIdx.get(`${r.kind}\0${r.key}`) !== r.rev);
  const idxStale = [...existingIdx.keys()]
    .filter(k => !desiredIdxKeys.has(k))
    .sort()
    .map(k => {
      const [kind, key] = k.split("\0");
      return { kind, key };
    });

  console.log(
    `[catalog] evidence index: ${corpus.evidenceIndex.length} total, ${idxToUpsert.length} to upsert, ${idxStale.length} stale`,
  );
  let idxInserted = 0;
  let idxUpdated = 0;
  const idxBatches = byteBatches(idxToUpsert, 140, 750_000);
  await mapPool(idxBatches, opts.workers, async batch => {
    const res = await mirror<{ inserted: number; updated: number }>("explorerUpsertEvidence", { entries: batch });
    idxInserted += res.inserted;
    idxUpdated += res.updated;
  });

  let idxPruned = 0;
  for (const batch of byteBatches(idxStale, 150, 200_000)) {
    const res = await mirror<{ deleted: number }>("explorerPruneEvidence", { items: batch });
    idxPruned += res.deleted;
  }
  console.log(
    `[catalog] evidence index synced in ${((performance.now() - tIdx) / 1000).toFixed(1)}s ` +
      `(inserted=${idxInserted}, updated=${idxUpdated}, pruned=${idxPruned})`,
  );

  // 5. Atomic Stats Update
  const pub = evidenceSummary.published as EditionSummary | null | undefined;
  const statsPayload = { ...corpus.stats };
  if (pub) {
    statsPayload.editionSeq = pub.seq;
    statsPayload.editionManifestSha256 = pub.manifestSha256;
    statsPayload.editionContentSha256 = pub.contentSha256;
  }
  await mirror("explorerSetStats", statsPayload);

  const receipt = {
    ok: true,
    runtime: `bun ${typeof Bun !== "undefined" ? Bun.version : "node"}`,
    loadMs: corpus.loadMs,
    seconds: Number(((performance.now() - started) / 1000).toFixed(2)),
    commit: corpus.commit,
    edition: pub ?? null,
    entities: { total: corpus.entities.length, inserted: entInserted, updated: entUpdated, pruned: entPruned },
    edgesWritten,
    evidenceIndex: { total: corpus.evidenceIndex.length, inserted: idxInserted, updated: idxUpdated, pruned: idxPruned },
    evidenceGraph: {
      totalRows: evidenceSummary.totalRows ?? null,
      writtenRows: evidenceSummary.writtenRows ?? 0,
      skipped: Boolean(evidenceSummary.skipped),
      tip: evidenceSummary.tip ?? null,
    },
  };
  console.log(JSON.stringify(receipt, null, 2));
}

async function cmdStatus(opts: { config?: string; convexUrl?: string }) {
  const cfg = loadConfig(opts.config, opts.convexUrl);
  const { value, ms } = await queryPublic<{
    tip: unknown;
    editions: unknown[];
    stats: Record<string, unknown> | null;
  }>(cfg.convexUrl, "explorer:overview");
  const s = value.stats ?? {};
  console.log(
    JSON.stringify(
      {
        convexUrl: cfg.convexUrl,
        latencyMs: Number(ms.toFixed(1)),
        tip: value.tip,
        editions: value.editions.length,
        commit: s.commit ?? null,
        syncedAt: s.syncedAt ?? null,
        totalEntities: s.totalEntities ?? 0,
        totalEdges: s.totalEdges ?? 0,
        totalEvidenceRows: s.totalEvidenceRows ?? 0,
        totalPaperResults: s.totalPaperResults ?? 0,
        totalClaims: s.totalClaims ?? 0,
        totalDefeaters: s.totalDefeaters ?? 0,
        totalOpenDefeaters: s.totalOpenDefeaters ?? null,
        totalConflicts: s.totalConflicts ?? 0,
        totalSlices: s.totalSlices ?? 0,
      },
      null,
      2,
    ),
  );
}

async function cmdVerify(opts: { config?: string; convexUrl?: string }) {
  const cfg = loadConfig(opts.config, opts.convexUrl);
  const checks: Array<{ name: string; ms: number; ok: boolean; detail: string }> = [];

  const ov = await queryPublic<{ stats: Record<string, unknown> | null; editions: unknown[]; tip: { published: number | null } }>(
    cfg.convexUrl,
    "explorer:overview",
  );
  const stats = ov.value.stats;
  checks.push({
    name: "explorer:overview",
    ms: Number(ov.ms.toFixed(1)),
    ok: Boolean(stats && Number(stats.totalEntities) > 25000 && Number(stats.totalEvidenceRows) > 140000),
    detail: `entities=${stats?.totalEntities}, evidence=${stats?.totalEvidenceRows}, openDefeaters=${stats?.totalOpenDefeaters}, publishedSeq=${ov.value.tip.published}`,
  });

  const sDrug = await queryPublic<{ items: Array<{ entityId: string }> }>(cfg.convexUrl, "explorer:searchEntities", {
    q: "pembrolizumab",
    limit: 5,
  });
  checks.push({
    name: "explorer:searchEntities(drug)",
    ms: Number(sDrug.ms.toFixed(1)),
    ok: sDrug.value.items.some(i => i.entityId === "pembrolizumab"),
    detail: `top=${sDrug.value.items[0]?.entityId ?? "none"} (${sDrug.value.items.length} hits)`,
  });

  const sNct = await queryPublic<{ items: Array<{ entityId: string; nctId?: string }> }>(
    cfg.convexUrl,
    "explorer:searchEntities",
    { q: "NCT01336634", limit: 3 },
  );
  checks.push({
    name: "explorer:searchEntities(NCT)",
    ms: Number(sNct.ms.toFixed(1)),
    ok: sNct.value.items.some(i => i.nctId === "NCT01336634"),
    detail: `top=${sNct.value.items[0]?.entityId ?? "none"} nct=${sNct.value.items[0]?.nctId ?? "none"}`,
  });

  const ent = await queryPublic<{ entity: { name: string }; paperResults: unknown[]; totalEdgesLoaded: number } | null>(
    cfg.convexUrl,
    "explorer:getEntity",
    { entityId: "27283860" },
  );
  checks.push({
    name: "explorer:getEntity(PMID)",
    ms: Number(ent.ms.toFixed(1)),
    ok: Boolean(ent.value && ent.value.paperResults.length >= 50),
    detail: `results=${ent.value?.paperResults.length ?? 0}, edges=${ent.value?.totalEdgesLoaded ?? 0}`,
  });

  const conf = await queryPublic<{ items: Array<{ key: string; hasConflict: boolean }> }>(
    cfg.convexUrl,
    "explorer:searchEvidence",
    { hasConflict: true, limit: 5 },
  );
  checks.push({
    name: "explorer:searchEvidence(conflicts)",
    ms: Number(conf.ms.toFixed(1)),
    ok: conf.value.items.length === 5 && conf.value.items.every(i => i.hasConflict),
    detail: `hits=${conf.value.items.length}, first=${conf.value.items[0]?.key ?? "none"}`,
  });

  const slice = await queryPublic<{ sections: Record<string, unknown[]> }>(cfg.convexUrl, "explorer:getSlice", {
    sliceId: "metastatic-nsclc",
    limit: 10,
  });
  checks.push({
    name: "explorer:getSlice(metastatic-nsclc)",
    ms: Number(slice.ms.toFixed(1)),
    ok: (slice.value.sections.claim?.length ?? 0) > 0 && (slice.value.sections["decision-model"]?.length ?? 0) > 0,
    detail: `claims=${slice.value.sections.claim?.length ?? 0}, models=${slice.value.sections["decision-model"]?.length ?? 0}`,
  });

  const sampleKey = conf.value.items[0]?.key ?? "27283860/@0";
  const rev = await queryPublic<{ head: { seq: number } | null; revisions: unknown[]; body: unknown }>(
    cfg.convexUrl,
    "explorer:getRevisionHistory",
    { kind: "paper-result", key: sampleKey },
  );
  checks.push({
    name: "explorer:getRevisionHistory",
    ms: Number(rev.ms.toFixed(1)),
    ok: Boolean(rev.value.head && rev.value.revisions.length >= 1 && rev.value.body),
    detail: `seq=${rev.value.head?.seq ?? "none"}, revisions=${rev.value.revisions.length}`,
  });

  const failed = checks.filter(c => !c.ok);
  console.log(JSON.stringify({ ok: failed.length === 0, convexUrl: cfg.convexUrl, checks }, null, 2));
  if (failed.length > 0) process.exit(1);
}

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      config: { type: "string" },
      "convex-url": { type: "string" },
      "allow-remote": { type: "boolean", default: false },
      "skip-evidence": { type: "boolean", default: false },
      "skip-edges": { type: "boolean", default: false },
      "all-edges": { type: "boolean", default: false },
      workers: { type: "string", default: "4" },
    },
  });

  const cmd = positionals[0];
  if (cmd === "sync") {
    await cmdSync({
      config: values.config,
      allowRemote: Boolean(values["allow-remote"]),
      skipEvidence: Boolean(values["skip-evidence"]),
      skipEdges: Boolean(values["skip-edges"]),
      allEdges: Boolean(values["all-edges"]),
      workers: Math.max(1, Number(values.workers) || 4),
    });
  } else if (cmd === "status") {
    await cmdStatus({ config: values.config, convexUrl: values["convex-url"] });
  } else if (cmd === "verify") {
    await cmdVerify({ config: values.config, convexUrl: values["convex-url"] });
  } else {
    console.error("Usage: bun run packages/convex-mirror/src/explorer-sync.ts <sync|status|verify> [options]");
    process.exit(2);
  }
}

if (import.meta.main) {
  await main();
}
