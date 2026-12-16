/**
 * Native Bun/TypeScript Evidence Graph sync engine (`heads`, `bodies`, `revisions`, `dataEditions`).
 * Mirrors `evidence.py`'s canonical manifest format (`onco-edition-v1`) and deterministic double-export
 * verification entirely in memory — zero temp dump files, zero Python/TS subprocess hops.
 */
import { canonical } from "../convex/lib/canonical.js";
import { COLLECTIONS } from "../convex/lib/collections.js";
import { byteBatches, mapPool, sha256Hex, type RpcClient } from "./client";

export const EDITION_FORMAT = "onco-edition-v1";

export type EvidenceKind =
  | "paper-result"
  | "slice"
  | "claim"
  | "defeater"
  | "binding"
  | "cohort"
  | "consumer"
  | "model-input"
  | "decision-model"
  | "cohort-protocol";

export const EVIDENCE_KINDS: readonly EvidenceKind[] = [
  "paper-result",
  "slice",
  ...(Object.values(COLLECTIONS) as EvidenceKind[]),
  "cohort-protocol",
];

export type EvidenceRow = {
  kind: EvidenceKind;
  key: string;
  op: "put" | "retire";
  ordinal?: number;
  group?: string;
  graphId?: string;
  rev?: string;
  json?: string;
  expectedHeadRev?: string | null;
};

export type LiveHead = {
  key: string;
  rev: string;
  group?: string;
  ordinal?: number;
  graphId?: string;
  seq?: number;
  bytes?: number;
};

export type EditionSummary = {
  seq: number;
  manifestSha256: string;
  contentSha256: string;
  rows: number;
  bytes: number;
  parentSeq?: number | null;
};

export type KindDiffCounts = {
  dump: number;
  live: number;
  put: number;
  retire: number;
  unchanged: number;
};

/** Pure shadow planner: emits only puts (new/changed/moved) and retirements (missing from desired set). */
export function diffShadow(
  kinds: readonly string[],
  liveByKind: Record<string, Map<string, LiveHead>>,
  desiredRows: readonly EvidenceRow[],
): { dirty: EvidenceRow[]; counts: Record<string, KindDiffCounts> } {
  const seen = new Set<string>();
  const dirty: EvidenceRow[] = [];
  const counts: Record<string, KindDiffCounts> = {};
  for (const k of kinds) {
    counts[k] = { dump: 0, live: liveByKind[k]?.size ?? 0, put: 0, retire: 0, unchanged: 0 };
  }

  for (const row of desiredRows) {
    const id = `${row.kind} ${row.key}`;
    if (seen.has(id)) throw new Error(`Duplicate evidence key: ${id}`);
    seen.add(id);
    const stat = counts[row.kind];
    if (!stat) throw new Error(`Undeclared evidence kind: ${row.kind}`);
    stat.dump++;
    const head = liveByKind[row.kind]?.get(row.key);
    const same =
      head &&
      head.rev === row.rev &&
      (head.group ?? undefined) === (row.group ?? undefined) &&
      (head.ordinal ?? undefined) === (row.ordinal ?? undefined) &&
      (head.graphId ?? undefined) === (row.graphId ?? undefined);
    if (same) {
      stat.unchanged++;
      continue;
    }
    stat.put++;
    dirty.push({ ...row, expectedHeadRev: head ? head.rev : null });
  }

  for (const kind of kinds) {
    const heads = liveByKind[kind];
    if (!heads) continue;
    const keys = [...heads.keys()].sort();
    for (const key of keys) {
      if (!seen.has(`${kind} ${key}`)) {
        const head = heads.get(key)!;
        counts[kind].retire++;
        dirty.push({ kind: kind as EvidenceKind, key, op: "retire", expectedHeadRev: head.rev });
      }
    }
  }
  return { dirty, counts };
}

export async function fetchLiveHeads(client: RpcClient, kind: string, page = 2000): Promise<Map<string, LiveHead>> {
  const heads = new Map<string, LiveHead>();
  let cursor: string | null = null;
  while (true) {
    const res = await client<{ rows: LiveHead[]; isDone: boolean; continueCursor: string }>("live", {
      kind,
      paginationOpts: { numItems: page, cursor },
    });
    for (const row of res.rows) heads.set(row.key, row);
    if (res.isDone) return heads;
    cursor = res.continueCursor;
  }
}

export async function stageChangeset(
  client: RpcClient,
  key: string,
  rows: readonly EvidenceRow[],
  schemaGitSha: string,
  author = "explorer-sync-bun",
) {
  await client("open", { key, author, schemaGitSha });
  const batches = byteBatches(rows, 400, 1_024 * 1_024);
  let inserted = 0;
  let existing = 0;
  let bodies = 0;
  for (const batch of batches) {
    const res = await client<{ inserted: number; existing: number; bodies: number }>("stage", {
      changeset: key,
      rows: batch,
    });
    inserted += res.inserted ?? 0;
    existing += res.existing ?? 0;
    bodies += res.bodies ?? 0;
  }
  const sealed = await client<Record<string, unknown>>("seal", { key });
  return { ...sealed, inserted, existing, bodies, calls: batches.length };
}

export async function promoteChangeset(client: RpcClient, key: string, chunk = 2000) {
  let calls = 0;
  let totalWritten = 0;
  while (true) {
    calls++;
    const res = await client<{ done?: boolean; written?: number; state?: string; seq?: number }>("promote", {
      key,
      limit: chunk,
    });
    totalWritten += res.written ?? 0;
    if (res.done || res.state === "promoted" || res.state === "conflicted") {
      return { ...res, written: totalWritten, calls };
    }
  }
}

function compareEditionRows(a: LiveHead, b: LiveHead): number {
  const ga = a.group ?? "";
  const gb = b.group ?? "";
  const na = /^[0-9]+$/.test(ga);
  const nb = /^[0-9]+$/.test(gb);
  if (na !== nb) return na ? -1 : 1;
  if (na && nb) {
    const diff = Number(ga) - Number(gb);
    if (diff !== 0) return diff;
  }
  if (ga !== gb) return ga < gb ? -1 : 1;
  const oa = a.ordinal ?? -1;
  const ob = b.ordinal ?? -1;
  if (oa !== ob) return oa - ob;
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
}

function canonicalEditionLine(row: LiveHead, bodyJson: string): string {
  const fields: Record<string, unknown> = {};
  for (const k of ["graphId", "group", "key", "ordinal", "rev", "seq"] as const) {
    if (row[k] !== undefined && row[k] !== null) fields[k] = row[k];
  }
  return `{"body":${bodyJson},${canonical(fields).slice(1)}\n`;
}

async function fetchBodiesVerified(client: RpcClient, rows: readonly LiveHead[]): Promise<Map<string, string>> {
  const sizes = new Map<string, number>();
  for (const r of rows) {
    if (!sizes.has(r.rev)) sizes.set(r.rev, r.bytes ?? 64 * 1024);
  }
  const batches: string[][] = [];
  let batch: string[] = [];
  let total = 0;
  for (const [rev, sz] of sizes) {
    if (batch.length > 0 && (batch.length >= 1000 || total + sz > 2 * 1024 * 1024)) {
      batches.push(batch);
      batch = [];
      total = 0;
    }
    batch.push(rev);
    total += sz;
  }
  if (batch.length > 0) batches.push(batch);

  const bodies = new Map<string, string>();
  const fetched = await mapPool(batches, 4, async revs => {
    const list = await client<string[]>("bodies", { revs });
    return revs.map((rev, i) => [rev, list[i]] as const);
  });
  for (const pairs of fetched) {
    for (const [rev, body] of pairs) {
      if (sha256Hex(body) !== rev) throw new Error(`Body SHA-256 mismatch for revision ${rev}`);
      bodies.set(rev, body);
    }
  }
  return bodies;
}

async function exportEditionInMemory(client: RpcClient, seq: number) {
  const kinds = await client<string[]>("kinds");
  const files: Array<{ kind: string; name: string; rows: number; bytes: number; sha256: string }> = [];
  const contentLines: string[] = [];

  for (const kind of kinds) {
    const rows: LiveHead[] = [];
    let cursor: string | null = null;
    while (true) {
      const page = await client<{ rows: LiveHead[]; isDone: boolean; continueCursor: string }>("page", {
        kind,
        seq,
        paginationOpts: { numItems: 2000, cursor },
      });
      rows.push(...page.rows);
      if (page.isDone) break;
      cursor = page.continueCursor;
    }
    rows.sort(compareEditionRows);
    if (new Set(rows.map(r => r.key)).size !== rows.length) {
      throw new Error(`Duplicate live key in edition export for kind ${kind}`);
    }
    const bodies = await fetchBodiesVerified(client, rows);
    let data = "";
    for (const r of rows) data += canonicalEditionLine(r, bodies.get(r.rev)!);
    if (rows.length > 0) {
      files.push({
        kind,
        name: `${kind}.ndjson`,
        rows: rows.length,
        bytes: Buffer.byteLength(data, "utf8"),
        sha256: sha256Hex(data),
      });
      for (const r of rows) contentLines.push(`${kind}\t${r.key}\t${r.rev}\n`);
    }
  }

  contentLines.sort();
  const contentSha256 = sha256Hex(contentLines.join(""));
  const manifestJson = canonical({ format: EDITION_FORMAT, seq, files, contentSha256 });
  const manifestSha256 = sha256Hex(manifestJson);
  const totalRows = files.reduce((s, f) => s + f.rows, 0);
  const totalBytes = files.reduce((s, f) => s + f.bytes, 0);
  return { seq, manifestSha256, contentSha256, rows: totalRows, bytes: totalBytes, files };
}

/** Deterministic double-export verification + record + compare-and-set publish, matching `evidence.py cut`. */
export async function cutAndPublishEdition(client: RpcClient, publish = true) {
  const tip = await client<{ seq: number; published: number | null; inFlight: string | null }>("tip");
  const seq = tip.seq;
  const a = await exportEditionInMemory(client, seq);
  const b = await exportEditionInMemory(client, seq);
  if (a.manifestSha256 !== b.manifestSha256) {
    throw new Error(`Edition ${seq} is not deterministic: ${a.manifestSha256} vs ${b.manifestSha256}`);
  }
  const recorded = await client<Record<string, unknown>>("record", {
    seq,
    manifestSha256: a.manifestSha256,
    contentSha256: a.contentSha256,
    rows: a.rows,
    bytes: a.bytes,
  });
  let publication: Record<string, unknown> | undefined;
  if (publish) {
    publication = await client<Record<string, unknown>>("publish", {
      seq,
      manifestSha256: a.manifestSha256,
      expected: tip.published,
    });
  }
  return { ...a, recorded, publication };
}

export async function syncEvidenceRows(
  client: RpcClient,
  desiredRows: readonly EvidenceRow[],
  schemaGitSha: string,
  workers = 4,
) {
  const tPlan = performance.now();
  const liveEntries = await mapPool(EVIDENCE_KINDS, workers, async kind => [kind, await fetchLiveHeads(client, kind)] as const);
  const liveByKind: Record<string, Map<string, LiveHead>> = Object.fromEntries(liveEntries);
  const { dirty, counts } = diffShadow(EVIDENCE_KINDS, liveByKind, desiredRows);
  const planSec = ((performance.now() - tPlan) / 1000).toFixed(1);
  console.log(`[evidence] planned ${desiredRows.length} rows across ${EVIDENCE_KINDS.length} kinds; ${dirty.length} changes (${planSec}s)`);

  let promoted: Record<string, unknown> | null = null;
  if (dirty.length > 0) {
    const csKey = `cs-explorer-${schemaGitSha.slice(0, 12)}-${Math.floor(Date.now() / 1000)}`;
    const tStage = performance.now();
    const staged = await stageChangeset(client, csKey, dirty, schemaGitSha);
    console.log(`[evidence] staged ${dirty.length} rows in ${((performance.now() - tStage) / 1000).toFixed(1)}s (${staged.calls} calls)`);
    const tProm = performance.now();
    promoted = await promoteChangeset(client, csKey);
    console.log(`[evidence] promoted in ${((performance.now() - tProm) / 1000).toFixed(1)}s (seq=${promoted.seq})`);
  }

  const tip = await client<{ seq: number; published: number | null; inFlight: string | null }>("tip");
  let pub = await client<EditionSummary | null>("published");
  if (tip.seq > 0 && (!pub || pub.seq !== tip.seq)) {
    console.log(`[evidence] cutting & publishing immutable edition at seq=${tip.seq}...`);
    const tCut = performance.now();
    await cutAndPublishEdition(client, true);
    pub = await client<EditionSummary | null>("published");
    console.log(`[evidence] published seq=${pub?.seq} in ${((performance.now() - tCut) / 1000).toFixed(1)}s`);
  }

  return {
    totalRows: desiredRows.length,
    writtenRows: dirty.length,
    kindCounts: counts,
    promoted,
    published: pub,
    tip: await client<{ seq: number; published: number | null; inFlight: string | null }>("tip"),
  };
}
