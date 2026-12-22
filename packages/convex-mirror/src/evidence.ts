/**
 * Native Bun/TypeScript Evidence Graph sync engine (`heads`, `bodies`, `revisions`, `dataEditions`).
 * Mirrors `evidence.py`'s canonical manifest format (`onco-edition-v1`) and deterministic double-export
 * verification entirely in memory — zero temp dump files, zero Python/TS subprocess hops.
 */
import { canonical } from "../convex/lib/canonical.js";
import { COLLECTIONS } from "../convex/lib/collections.js";
import { bodyStorePath, openBodies, type BodyStore } from "./body-store";
import { byteBatches, mapPool, REPO_ROOT, sha256Hex, type RpcClient } from "./client";
import { recordDownload } from "./shared-cache";
import {
  contentId,
  contentKeysFromIds,
  contentResultKeys,
  ordinalKey,
  reconcileIndexWithHeads,
  resultKeyKind,
  type IndexRow,
  type KeyEntry,
} from "./result-key";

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
    const res: { rows: LiveHead[]; isDone: boolean; continueCursor: string } = await client("live", {
      kind,
      paginationOpts: { numItems: page, cursor },
    });
    for (const row of res.rows) heads.set(row.key, row);
    if (res.isDone) return heads;
    cursor = res.continueCursor;
  }
}

/** What `identities` reports for one live head of a paper: its content id, or null when the head has an id of its own. */
export type HeadIdentity = { key: string; rev: string; ordinal: number | null; contentId: string | null };
export type EvidenceTip = { seq: number; published: number | null; inFlight: string | null };
/** The edition the checkout is pinned to (`convex-edition.lock.json`). */
export type EditionPin = { seq: number; manifestSha256: string; contentSha256: string };

/**
 * Why live heads cannot be taken as the published edition, or undefined when they can. The index and the catalogue's
 * stats say "edition N", so before any catalogue write the committed sequence, the publication pointer, the published
 * summary and the local pin must all name the same edition, with the same manifest and content hashes. A committed
 * sequence ahead of the publication means the heads include changes nobody has published or verified.
 */
export function publicationRefusal(tip: EvidenceTip, published: EditionSummary | null, pin: EditionPin): string | undefined {
  if (tip.inFlight) return `promotion ${tip.inFlight} is in flight`;
  if (tip.published === null || published === null) return "no edition is published";
  if (tip.seq !== tip.published) {
    return `the committed sequence ${tip.seq} is not the published edition ${tip.published}, so the live heads include unpublished changes`;
  }
  if (published.seq !== tip.published) return `the published summary is edition ${published.seq} but the pointer says ${tip.published}`;
  if (pin.seq !== published.seq) return `the local pin is edition ${pin.seq} and the published edition is ${published.seq}`;
  if (pin.manifestSha256 !== published.manifestSha256) return "the local pin's manifest hash differs from the published edition's";
  if (pin.contentSha256 !== published.contentSha256) return "the local pin's content hash differs from the published edition's";
  return undefined;
}

/**
 * The paper-result index rows for a sync that skips the evidence graph (`--skip-evidence`), checked against the live
 * heads. Everything is checked before the caller writes anything to the catalogue, and a refusal leaves the live index
 * entries as they are:
 *
 *  - publication: committed sequence, publication pointer, published summary and local pin name one edition, with equal
 *    manifest and content hashes, and nothing is in flight (`publicationRefusal`);
 *  - stability: the tip and the published summary are unchanged between the start and the end of the head read;
 *  - parity: the heads and the checkout describe the same documents (`reconcileIndexWithHeads`). Unchanged `@ordinal`
 *    heads keep their index row under the head's key until the heads are migrated.
 */
export async function reconcileSkippedEvidence<T extends IndexRow>(
  client: RpcClient,
  index: readonly T[],
  pin: EditionPin,
  env: Record<string, string | undefined> = process.env,
) {
  // A local pool overlay adds rows the published edition does not hold. Indexed, they would describe no live document.
  if (env.ONCO_POOL_OVERLAY) {
    throw new Error("Refusing --skip-evidence: ONCO_POOL_OVERLAY is set, so the checkout holds rows the live heads do not. Nothing was written.");
  }
  const read = async () => ({ tip: await client<EvidenceTip>("tip"), published: await client<EditionSummary | null>("published") });
  const before = await read();
  const why = publicationRefusal(before.tip, before.published, pin);
  if (why) throw new Error(`Refusing --skip-evidence: ${why}. Nothing was written.`);
  const live = await fetchLiveHeads(client, "paper-result");
  const after = await read();
  if (canonical(after) !== canonical(before)) {
    throw new Error(
      `Refusing --skip-evidence: the evidence graph moved while its heads were read ` +
        `(seq ${before.tip.seq} -> ${after.tip.seq}, published ${before.tip.published} -> ${after.tip.published}). Nothing was written.`,
    );
  }
  const reconciled = reconcileIndexWithHeads(index, live.values());
  if (!reconciled.consistent) {
    const sample = (keys: string[]) => keys.slice(0, 5).join(", ") + (keys.length > 5 ? ", …" : "");
    throw new Error(
      `Refusing --skip-evidence: the live paper-result heads and this checkout describe different documents ` +
        `(${reconciled.missing.length} checkout rows have no live head at their revision: ${sample(reconciled.missing)}; ` +
        `${reconciled.extra.length} live heads have no checkout row: ${sample(reconciled.extra)}). ` +
        `Run the sync without --skip-evidence, or promote the matching edition first. Nothing was written.`,
    );
  }
  return { index: reconciled.index, aliased: reconciled.aliased, tip: after.tip, published: after.published };
}

export async function stageChangeset(
  client: RpcClient,
  key: string,
  rows: readonly EvidenceRow[],
  schemaGitSha: string,
  author: string | undefined,
  expectedSeq: number,
) {
  // `syncEvidenceRows` reads the tip at its start and compares it again before it cuts, so the early read is not repeated here.
  const result = await stage(client, { key, author: author ?? "explorer-sync-bun", schemaGitSha, expectedSeq, rows: [...rows] }, 100, 256 * 1024, false);
  if (!result.ok) {
    const sample = JSON.stringify(result.refused.slice(0, 3));
    throw new Error(`Changeset ${key} refused ${result.refusedCount} rows: ${sample}`);
  }
  return result;
}

export async function promoteChangeset(client: RpcClient, key: string, chunk = 400) {
  const result = await promote(client, key, chunk);
  if (!result.ok) {
    const detail = result.blockedBy
      ? `blocked by ${result.blockedBy}`
      : `conflicted (${result.conflictCount ?? 0} conflicts)`;
    throw new Error(`Changeset ${key} failed to promote: ${detail}`);
  }
  return result;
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

async function fetchBodiesVerified(client: RpcClient, rows: readonly LiveHead[], store?: BodyStore): Promise<Map<string, string>> {
  const bodies = new Map<string, string>();
  const sizes = new Map<string, number>();
  if (store) store.fetchedBytes += Buffer.byteLength(JSON.stringify(rows));
  for (const r of rows) {
    const held = store?.get(r.rev);
    if (held !== undefined) bodies.set(r.rev, held);
    else if (!sizes.has(r.rev)) sizes.set(r.rev, r.bytes ?? 64 * 1024);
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

  const fetched = await mapPool(batches, 4, async revs => {
    const list = await client<string[]>("bodies", { revs });
    return revs.map((rev, i) => [rev, list[i]] as const);
  });
  for (const pairs of fetched) {
    for (const [rev, body] of pairs) {
      if (sha256Hex(body) !== rev) throw new Error(`Body SHA-256 mismatch for revision ${rev}`);
      bodies.set(rev, body);
      store?.add(rev, body);
      if (store) store.fetchedBytes += Buffer.byteLength(body);
    }
  }
  return bodies;
}

async function exportEditionInMemory(client: RpcClient, seq: number, store: BodyStore) {
  const kinds = await client<string[]>("kinds");
  const files: Array<{ kind: string; name: string; rows: number; bytes: number; sha256: string }> = [];
  const contentLines: string[] = [];

  for (const kind of kinds) {
    const rows: LiveHead[] = [];
    let cursor: string | null = null;
    while (true) {
      const page: { rows: LiveHead[]; isDone: boolean; continueCursor: string } = await client("page", {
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
    const bodies = await fetchBodiesVerified(client, rows, store);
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

/**
 * Deterministic double-export verification + record + compare-and-set publish, matching `evidence.py cut`. With `expect`
 * the cut is bound to the state the caller verified: the edition it cuts is the sequence the caller owns and it replaces
 * the pointer the caller saw, or nothing is cut. Without it the cut names whatever is committed now.
 */
export async function cutAndPublishEdition(client: RpcClient, publish = true, expect?: { seq: number; published: number | null }) {
  const tip = await client<{ seq: number; published: number | null; inFlight: string | null }>("tip");
  if (expect && (tip.inFlight || tip.seq !== expect.seq || tip.published !== expect.published)) {
    throw new Error(
      `Refusing to cut: the evidence graph is at sequence ${tip.seq} (published ${tip.published}${tip.inFlight ? `, ${tip.inFlight} in flight` : ""}), ` +
        `not the sequence ${expect.seq} (published ${expect.published}) that was verified. Nothing was cut or published.`,
    );
  }
  const seq = tip.seq;
  // Both exports list the rows from the server; a body, named by its own hash, is fetched at most once.
  const store = openBodies(bodyStorePath(REPO_ROOT));
  const a = await exportEditionInMemory(client, seq, store);
  const b = await exportEditionInMemory(client, seq, store);
  if (a.manifestSha256 !== b.manifestSha256) {
    throw new Error(`Edition ${seq} is not deterministic: ${a.manifestSha256} vs ${b.manifestSha256}`);
  }
  store.save();
  recordDownload({ dataset: "readback", sha: a.manifestSha256, bytes: store.fetchedBytes, rows: a.rows });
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
  // W1: a promotion already in flight owns the heads; the server would refuse to stage, so refuse before planning on them.
  const before = await client<EvidenceTip>("tip");
  if (before.inFlight) throw new Error(`Refusing evidence sync: promotion ${before.inFlight} is in flight. Nothing was written.`);
  // This sync publishes what it finds. Heads another writer committed and nobody published would go out under its name.
  if (before.seq > 0 && before.published !== before.seq) {
    throw new Error(
      `Refusing evidence sync: the committed sequence ${before.seq} is not the published edition ${before.published}, ` +
        `so the heads hold unpublished changes this sync did not make. Nothing was written.`,
    );
  }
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
    // Bound to the sequence the plan was read at: another writer's promotion since then conflicts instead of landing
    // beside this one.
    const staged = await stageChangeset(client, csKey, dirty, schemaGitSha, undefined, before.seq);
    console.log(`[evidence] staged ${dirty.length} rows in ${((performance.now() - tStage) / 1000).toFixed(1)}s (${staged.calls} calls)`);
    const tProm = performance.now();
    promoted = await promoteChangeset(client, csKey);
    console.log(`[evidence] promoted in ${((performance.now() - tProm) / 1000).toFixed(1)}s (seq=${promoted.seq})`);
    // Only this changeset moved the sequence, and by one: the edition about to be cut holds nothing else.
    if ((promoted.written as number) > 0 && promoted.seq !== before.seq + 1) {
      throw new Error(`Refusing to continue: the changeset landed at sequence ${promoted.seq}, not ${before.seq + 1}. The catalogue was not written.`);
    }
  }
  const expectedSeq = promoted ? (promoted.seq as number) : before.seq;

  // Before anything is cut: the graph is at the sequence this call produced or found, and nothing is running.
  let tip = await client<EvidenceTip>("tip");
  if (tip.inFlight || tip.seq !== expectedSeq) {
    throw new Error(
      `Refusing to cut an edition: ${tip.inFlight ? `promotion ${tip.inFlight} is in flight` : `the committed sequence is ${tip.seq}, not ${expectedSeq}, so another promotion landed during the sync`}. ` +
        `Nothing was cut or published, and the catalogue was not written.`,
    );
  }
  // The pointer is the one this sync saw. Someone else moved it (an administrator's rollback, another publisher) and this
  // sync must not decide that for them: it would republish over the rollback.
  if (tip.published !== before.published) {
    throw new Error(
      `Refusing to cut an edition: the publication pointer moved from ${before.published} to ${tip.published} during the sync ` +
        `(a rollback or another publisher). Nothing was cut or published, and the catalogue was not written.`,
    );
  }
  let pub = await client<EditionSummary | null>("published");
  if (tip.seq > 0 && (!pub || pub.seq !== tip.seq)) {
    console.log(`[evidence] cutting & publishing immutable edition at seq=${tip.seq}...`);
    const tCut = performance.now();
    // The compare-and-set publishes against the pointer read before planning, not whatever it is now.
    const cut = await cutAndPublishEdition(client, true, { seq: expectedSeq, published: before.published });
    if (cut.publication && cut.publication.ok === false) {
      throw new Error(`Refusing to continue: publication of edition ${tip.seq} was refused (${JSON.stringify(cut.publication)}). The catalogue was not written.`);
    }
    pub = await client<EditionSummary | null>("published");
    console.log(`[evidence] published seq=${pub?.seq} in ${((performance.now() - tCut) / 1000).toFixed(1)}s`);
  }

  // The catalogue and index are written next and say "edition N". They may follow only an evidence graph that this call
  // left published and at rest: no promotion running, nothing past the sequence this call produced or found, and the
  // committed sequence, pointer and summary equal.
  tip = await client<EvidenceTip>("tip");
  pub = await client<EditionSummary | null>("published");
  const why = tip.inFlight
    ? `promotion ${tip.inFlight} is in flight`
    : tip.seq !== expectedSeq
      ? `the committed sequence is ${tip.seq}, not ${expectedSeq}, so another promotion landed during the sync`
      : tip.seq > 0 && (tip.published !== tip.seq || pub?.seq !== tip.seq)
        ? `the committed sequence ${tip.seq} is not the published edition (pointer ${tip.published}, summary ${pub?.seq ?? "none"})`
        : undefined;
  if (why) throw new Error(`Refusing to continue: ${why}. The catalogue was not written.`);

  return {
    totalRows: desiredRows.length,
    writtenRows: dirty.length,
    kindCounts: counts,
    promoted,
    published: pub,
    tip,
  };
}

// File-backed driver. The CLI also handles raw custody rows, which Explorer never writes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";

export { canonicalEditionLine, compareEditionRows, fetchBodiesVerified, COLLECTIONS };
export type Row = Omit<EvidenceRow, "kind"> & { kind: string; expectedTail?: number | null };
/**
 * A plan is a proposal against the state it read, so it names the promotion sequence it read (`expectedSeq`). `stage`
 * refuses a plan without one: promotion could not tell that the store moved since the plan was made.
 */
export type Plan = { key: string; author: string; schemaGitSha: string; baseEdition?: number; expectedSeq: number; rows: Row[] };
export type Tip = { seq: number; published: number | null; inFlight: string | null };
export type Publication = { ok: boolean; moved: boolean; published: number | null; reason?: string };
export const PLACE = ["group", "ordinal", "graphId"] as const;
export const DUMP = "#onco-dump-v1";
export const nameOf = (r: Pick<Row, "kind" | "key">) => `${r.kind} ${r.key}`;
export const elapsed = (start: number) => Math.round((performance.now() - start) / 10) / 100;
/**
 * The key of a result that has no content to name it: its own id, or (legacy) its position. A row without an id is
 * keyed from its content by `contentResultKeys` (result-key.ts); this position key survives only to read heads written
 * before content keys and for an index-only dump that carries no row body.
 */
export const resultKey = (group: string, ordinal: number, id?: string) => (id ? `${group}/${id}` : ordinalKey(group, ordinal));
export function integer(value: string, min = 0) {
  const n = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(n) || n < min) throw Error("Invalid integer: " + value);
  return n;
}
function checkKind(kind: string) {
  if (!/^[a-z][a-z0-9-]*$/.test(kind) || Object.hasOwn(Object.prototype, kind)) throw Error("Invalid kind: " + kind);
}
function lines(data: string) {
  const parts = data.split("\n");
  if (parts.at(-1) === "") parts.pop();
  return parts;
}
export function dumpRows(path: string, bytes = readFileSync(path)) {
  const [head, ...records] = lines(gunzipSync(bytes).toString("utf8"));
  const [format, list, ...extra] = head?.split("\t") ?? [];
  if (format !== DUMP || !list || extra.length) throw Error("Not a dump: " + path);
  const kinds = list.split(",");
  kinds.forEach(checkKind);
  if (new Set(kinds).size !== kinds.length) throw Error("Duplicate dump kind");
  const seen = new Set<string>();
  const rows = records.map((line): Row => {
    const [kind, group, position, key, graphId, rev, json, ...rest] = line.split("\t");
    const name = kind + " " + key;
    if (!kinds.includes(kind)) throw Error("The dump holds a kind it does not declare: " + kind);
    if (seen.has(name)) throw Error("The dump holds a record twice: " + name);
    seen.add(name);
    if (!key || !json || rest.length || sha256Hex(canonical(JSON.parse(json))) !== rev)
      throw Error("Dump revision mismatch: " + name);
    return {
      kind,
      key,
      op: "put",
      ordinal: integer(position),
      rev,
      json,
      ...(group && { group }),
      ...(graphId && { graphId }),
    };
  });
  return { kinds, rows };
}

/**
 * How a whole-kind plan may treat paper results. A plan from a dump is complete by nature: every live head the dump does
 * not hold is retired. For paper results that has two ways to do harm, so each needs an explicit word:
 *
 *  - `fullSnapshot`: the dump is the whole corpus. Without it, a dump that leaves out papers that are live would retire
 *    every one of them (a one-paper dump retired the rest of the corpus). Name the papers (`groups`) or say so.
 *  - `historicalKeys`: the dump may carry legacy `PMID/@N` keys. Without it they are refused, because against migrated
 *    heads a legacy dump would put the old keys back and retire the content keys, reversing the migration. Only a
 *    deliberate restore of an old edition sets it.
 */
export type ShadowMode = { fullSnapshot?: boolean; historicalKeys?: boolean };

function refuseUnsafePaperPlan(live: Map<string, LiveHead>, rows: readonly Row[], groups: Set<string> | undefined, mode: ShadowMode) {
  const papers = rows.filter(r => r.kind === "paper-result" && r.op === "put");
  const sample = (items: string[]) => items.slice(0, 5).join(", ") + (items.length > 5 ? ", …" : "");
  if (!mode.historicalKeys) {
    const legacy = papers.filter(r => resultKeyKind(r.key) === "ordinal").map(r => r.key);
    if (legacy.length) {
      throw new Error(
        `Refusing the plan: ${legacy.length} paper-result rows carry legacy @N keys (${sample(legacy)}). A forward import writes ` +
          `content keys only, and a legacy dump would reverse a migrated paper. Restoring an old edition is a separate, explicit ` +
          `mode (--historical-restore). Nothing was written.`,
      );
    }
  }
  // A paper's positions are 0..n-1, once each (as an assembled import requires). Two keys at one position, or a gap, are
  // not a paper the Explorer or an edition can read, and a plan must not publish one.
  const places = new Map<string, number[]>();
  for (const r of papers) (places.get(r.group!) ?? places.set(r.group!, []).get(r.group!)!).push(r.ordinal as number);
  const broken = [...places].filter(([, list]) =>
    [...list].sort((a, b) => a - b).some((n, i) => !Number.isSafeInteger(n) || n !== i),
  );
  if (broken.length) {
    throw new Error(
      `Refusing the plan: ${broken.length} papers do not hold positions 0..n-1 once each (${sample(broken.map(([g]) => g))}); ` +
        `a duplicated or missing position would be published. Nothing was written.`,
    );
  }
  if (!groups && !mode.fullSnapshot) {
    const held = new Set(papers.map(r => r.group));
    const unmentioned = new Set([...live.values()].map(h => h.group).filter(g => g !== undefined && !held.has(g)));
    if (unmentioned.size) {
      throw new Error(
        `Refusing the plan: it covers the whole paper-result kind but the dump holds no row for ${unmentioned.size} live papers ` +
          `(${sample([...unmentioned] as string[])}), which it would retire. Say that the dump is the complete corpus ` +
          `(--full-snapshot), or plan one paper at a time (plan-assembled). Nothing was written.`,
      );
    }
  }
}

export async function planShadow(client: RpcClient, kinds: string[], rows: Row[], groups?: Set<string>, mode: ShadowMode = {}) {
  const live: Record<string, Map<string, LiveHead>> = Object.create(null);
  for (const kind of kinds) {
    checkKind(kind);
    live[kind] = await fetchLiveHeads(client, kind);
  }
  if (kinds.includes("paper-result")) refuseUnsafePaperPlan(live["paper-result"], rows, groups, mode);
  // The existing planner uses the supplied list of kinds at runtime, including raw-result.
  const { dirty, counts } = diffShadow(kinds, live, rows as EvidenceRow[]);
  if (!groups) return { dirty, counts };
  return {
    counts,
    dirty: dirty.filter((row) => {
      if (row.op === "put" || groups.has(live[row.kind].get(row.key)!.group!)) return true;
      counts[row.kind].retire--;
      return false;
    }),
  };
}

/**
 * The plan for an assembled import: a complete diff of every paper the file names, against the live heads. A row whose
 * key, revision and place are unchanged is skipped. A changed or new row is a put (with the head it replaces as its
 * expected revision). A live head of a named paper that no row accounts for is retired, conditional on its revision.
 * That includes the `@ordinal` head a content key replaces and the content key an edited identity leaves behind, so an
 * import never leaves two live heads in one paper position. Papers the file does not name are untouched.
 *
 * The plan is a proposal against the state it read, and says which: `expectedSeq` is the promotion sequence at the start
 * of planning, and the changeset lands only if the store is still at it. Row-level checks cannot do this job. A revision
 * says nothing about position, so a key that moved, appeared or vanished since planning slips past them (from ABC,
 * `ABCD` and `XABC` both landed, and so did `ABCD` then `AB`). Any other promotion since the plan conflicts instead,
 * and the way forward is to plan again.
 */
export async function planAssembled(client: RpcClient, rows: Row[]) {
  const groups = new Set(rows.map(r => r.group!));
  const { value, basis } = await planOnBasis(client, () => planShadow(client, ["paper-result"], rows, groups));
  return { dirty: value.dirty, counts: value.counts, unchanged: value.counts["paper-result"].unchanged, expectedSeq: basis.seq, published: basis.published };
}

/** What a writer planned on: the promotion sequence and the publication pointer it read before it planned. */
export type Basis = { seq: number; published: number | null };

/**
 * Runs a plan (reads only) against a store that is at rest, and says what it was planned on. Refuses to start while a
 * promotion is in flight, and refuses a plan whose reads straddled a promotion, a publication or a rollback: the plan
 * would mix two states. The caller names `basis.seq` as the changeset's `expectedSeq`, so promotion lands the plan only
 * while the store is still at that sequence; a publisher compares `basis.published` with the pointer before it moves it.
 */
export async function planOnBasis<T>(client: RpcClient, plan: () => Promise<T>): Promise<{ value: T; basis: Basis }> {
  const start = await client<EvidenceTip>("tip");
  if (start.inFlight) throw new Error(`Refusing the plan: promotion ${start.inFlight} is in flight. Nothing was written.`);
  const value = await plan();
  const end = await client<EvidenceTip>("tip");
  if (end.seq !== start.seq || end.inFlight || end.published !== start.published) {
    throw new Error(
      `Refusing the plan: the evidence graph moved while it was read (seq ${start.seq} -> ${end.seq}` +
        `${end.published !== start.published ? `, published ${start.published} -> ${end.published}` : ""}` +
        `${end.inFlight ? `, promotion ${end.inFlight} in flight` : ""}). Nothing was written.`,
    );
  }
  return { value, basis: { seq: start.seq, published: start.published } };
}

/** A whole-kind shadow plan (see `planShadow`) with the sequence and pointer it was read at. */
export async function planShadowBound(client: RpcClient, kinds: string[], rows: Row[], groups?: Set<string>, mode: ShadowMode = {}) {
  const { value, basis } = await planOnBasis(client, () => planShadow(client, kinds, rows, groups, mode));
  return { ...value, expectedSeq: basis.seq, published: basis.published };
}

/** An append plan (`plan-pool`) with the sequence and pointer it was read at. A retry is a new plan, read again here. */
export async function planPool(client: RpcClient, rows: Row[]) {
  const { value, basis } = await planOnBasis(client, () => withHeads(client, rows, true));
  return { rows: value, expectedSeq: basis.seq, published: basis.published };
}

/**
 * Before a writer applies what it planned: the store must still be at the sequence and the pointer it read. This is the
 * client's early refusal. The server's `expectedSeq` check is the atomic one, and publication's compare-and-set covers
 * the pointer at the moment it moves.
 */
export async function confirmBasis(client: RpcClient, basis: Basis, doing: string) {
  const tip = await client<EvidenceTip>("tip");
  if (tip.inFlight || tip.seq !== basis.seq || tip.published !== basis.published) {
    throw new Error(
      `Refusing to ${doing}: it was planned at sequence ${basis.seq} (published ${basis.published}) and the store is at ${tip.seq} ` +
        `(published ${tip.published}${tip.inFlight ? `, ${tip.inFlight} in flight` : ""}). Plan again. No evidence rows were applied.`,
    );
  }
}

export function without<T extends object, K extends keyof T>(value: T, key: K): Omit<T, K> {
  const copy = { ...value };
  delete copy[key];
  return copy;
}
export function* batches<T extends { json?: string }>(rows: T[], limit: number, budget: number) {
  let batch: T[] = [],
    bytes = 0;
  for (const row of rows) {
    const size = Buffer.byteLength(row.json ?? "");
    if (batch.length && (batch.length >= limit || bytes + size > budget)) {
      yield batch;
      batch = [];
      bytes = 0;
    }
    batch.push(row);
    bytes += size;
  }
  if (batch.length) yield batch;
}
export async function withHeads(client: RpcClient, rows: Row[], append = false) {
  const kind = "paper-result";
  const keys = rows.filter((r) => !append || r.graphId).map((r) => r.key);
  const heads = new Map<string, LiveHead | null>();
  for (let i = 0; i < keys.length; i += 1000) {
    const batch = keys.slice(i, i + 1000);
    const found = await client<(LiveHead | null)[]>("heads", { kind, keys: batch });
    batch.forEach((key, j) => heads.set(key, found[j]));
  }
  const revisions = new Map<string, string>();
  if (append) {
    const texts = [...new Set(rows.filter((r) => !r.graphId).map((r) => r.json!))];
    for (const group of byteBatches(texts, 1000, 2 * 1024 * 1024)) {
      const revs = await client<string[]>("revs", { rows: group });
      group.forEach((json, i) => revisions.set(json, revs[i]));
    }
  }
  type Paper = {
    tail: number | null;
    next: number;
    spare: Map<string, LiveHead[]>;
    keys: Set<string>;
    legacy: boolean;
    /** The paper's live heads as the key allocator sees them, read only when a new unnamed row needs a key. */
    entries?: KeyEntry[];
  };
  const papers = new Map<string, Paper>();
  for (const row of rows) {
    const head = append && !row.graphId ? null : heads.get(row.key);
    row.expectedHeadRev = head?.rev ?? null;
    if (!append) continue;
    if (head?.ordinal != null) {
      row.ordinal = head.ordinal;
      continue;
    }
    const group = row.group!;
    let paper = papers.get(group);
    if (!paper) {
      const held = await client<LiveHead[]>("group", { kind, group });
      const spare = new Map<string, LiveHead[]>();
      let last = -1;
      for (const h of held) {
        last = Math.max(last, h.ordinal ?? -1);
        if (!spare.has(h.rev)) spare.set(h.rev, []);
        spare.get(h.rev)!.push(h);
      }
      paper = {
        tail: last < 0 ? null : last,
        next: last + 1,
        spare,
        keys: new Set(held.map((h) => h.key)),
        // A paper that still holds `@ordinal` heads will be migrated to content keys, and the heads then take the bare
        // key and the `.2`, `.3` of their identity in order. A new sibling has to come after them.
        legacy: held.some((h) => resultKeyKind(h.key) === "ordinal"),
      };
      papers.set(group, paper);
    }
    const same = !row.graphId && paper.spare.get(revisions.get(row.json!)!)?.shift();
    if (same) Object.assign(row, { key: same.key, ordinal: same.ordinal, expectedHeadRev: same.rev });
    else {
      row.expectedTail = paper.tail;
      row.ordinal = paper.next++;
      // A new unnamed result is keyed by what it is, not where it landed, and never on a key the paper holds.
      if (!row.graphId) {
        const body = JSON.parse(row.json!);
        if (paper.legacy) {
          // The projection comes from the deployment, as content ids only: a stage-scoped author reads no body.
          paper.entries ??= (await client<HeadIdentity[]>("identities", { kind, group })).map((h) => ({
            id: h.contentId === null ? h.key.slice(group.length + 1) : undefined,
            contentId: () => h.contentId!,
          }));
          paper.entries.push({ id: typeof body.id === "string" && body.id ? body.id : undefined, contentId: () => contentId(body) });
          row.key = contentKeysFromIds(group, paper.entries).at(-1)!;
          if (paper.keys.has(row.key)) throw Error(`A new result in ${group} would take a key the paper already holds: ${row.key}`);
        } else row.key = contentResultKeys(group, [body], paper.keys)[0];
      }
      paper.keys.add(row.key);
    }
  }
  return rows;
}

/**
 * A best-effort early refusal: a plan made at one sequence is not staged at another, and the author plans again. Promotion's own
 * check of `expectedSeq` is the atomic one; this read is not atomic with `open`.
 */
async function refuseStalePlan(client: RpcClient, { key, expectedSeq }: Plan) {
  const tip = await client<EvidenceTip>("tip");
  if (!tip.inFlight && tip.seq === expectedSeq) return;
  // A retry of a plan this changeset already carries (promoted, or being applied now) is the same plan finishing.
  const opened = await client<{ state: string; expectedSeq?: number } | null>("changeset", { key });
  if (opened && opened.expectedSeq === expectedSeq && (opened.state === "promoted" || tip.inFlight === key)) return;
  throw new Error(
    `Refusing to stage ${key}: it was planned at promotion sequence ${expectedSeq} and the store is at ${tip.seq}` +
      `${tip.inFlight ? ` with ${tip.inFlight} in flight` : ""}. Plan again, under a new changeset key. Nothing was written.`,
  );
}

type Stats = { inserted: number; existing: number; bodies: number; reported: number; checkMs: number; cpuMs: number };
type Refusal = { ok: false; refused: unknown[]; refusedCount: number };
/**
 * `recheck` (the default) reads the promotion sequence before opening and refuses a plan the store has moved past, so a stale
 * plan is stopped before it writes a changeset. Promotion's own check is the atomic one; a caller that reads the tip itself
 * on the same path may skip the extra read.
 */
export async function stage(client: RpcClient, plan: Plan, limit = 100, budget = 256 * 1024, recheck = true) {
  const { key, author, schemaGitSha, baseEdition, expectedSeq, rows } = plan;
  const totals = { inserted: 0, existing: 0, bodies: 0, reported: 0, calls: 0, checkMs: 0, cpuMs: 0, slowestCpuMs: 0 };
  // Every writer carries the sequence it planned on, or is refused. This is checked first, before the empty return, so a plan
  // with no rows is refused for a missing sequence too. A plan with no rows writes nothing and returns success.
  if (!Number.isSafeInteger(expectedSeq) || (expectedSeq as number) < 0) {
    throw new Error(
      `Refusing to stage ${key}: the plan names no promotion sequence (expectedSeq). Make it with plan-pool, plan-assembled ` +
        `or plan-shadow, which read it, instead of writing the rows by hand. Nothing was written.`,
    );
  }
  if (!rows.length) return { ok: true as const, state: "empty", ...totals };
  // Refuse a modified plan before opening a changeset, even when the bad row is in the last batch.
  const expected = rows.map((row) => {
    const rev = row.op === "retire" ? null : sha256Hex(canonical(JSON.parse(row.json!)));
    if (row.rev !== undefined && row.rev !== rev) throw Error("Plan revision mismatch: " + nameOf(row));
    return rev;
  });
  // Best effort for a non-empty plan: it stops a plan the store has already moved past before a changeset is opened. A promotion
  // between this read and `open` can still leave a staged changeset, which promotion then conflicts (and records as conflicted)
  // without applying any row. What is guaranteed is that no stale evidence row is applied, not that nothing is staged.
  if (recheck) await refuseStalePlan(client, plan);
  let offset = 0;
  await client("open", { key, author, schemaGitSha, ...(baseEdition != null && { baseEdition }), ...(expectedSeq != null && { expectedSeq }) });
  for (const batch of batches(rows, limit, budget)) {
    const result = await client<Refusal | (Stats & { ok: true; revs: (string | null)[] })>("stage", {
      changeset: key,
      rows: batch.map((row) => without(row, "rev")),
    });
    if (!result.ok) return result;
    if (result.revs.length !== batch.length) throw Error("Incomplete revision list from stage");
    batch.forEach((row, i) => {
      const rev = result.revs[i];
      const planned = expected[offset + i];
      if (rev !== planned) throw Error(`The plan names revision ${planned} for ${nameOf(row)} and the server ${rev}`);
    });
    offset += batch.length;
    for (const field of ["inserted", "existing", "bodies", "reported", "checkMs", "cpuMs"] as const)
      totals[field] += result[field];
    totals.calls++;
    totals.slowestCpuMs = Math.max(totals.slowestCpuMs, result.cpuMs);
  }
  const { state } = await client<{ state: string }>("seal", { changeset: key, rows: rows.length });
  return { ok: true as const, state, ...totals };
}
type Promotion = {
  ok: boolean;
  done: boolean;
  ms?: number;
  written?: number;
  seq?: number;
  repeated?: boolean;
  blockedBy?: string;
  conflictCount?: number;
  conflicts?: unknown[];
};
export async function promote(client: RpcClient, changeset: string, chunk = 2000) {
  let calls = 0,
    slowestMs = 0;
  while (true) {
    const result = await client<Promotion>("promote", { changeset, chunk });
    calls++;
    slowestMs = Math.max(slowestMs, result.ms ?? 0);
    if (result.done || result.blockedBy) return { ...result, calls, slowestMs };
  }
}

type EditionFile = { kind: string; name: string; rows: number; bytes: number; sha256: string };
type Manifest = { format: string; seq: number; files: EditionFile[]; contentSha256: string };
export type Edition = { manifest: Manifest; digest: string; rows: Row[] };
export function writeVerified(file: string, data: string | Buffer) {
  const digest = sha256Hex(data);
  writeFileSync(file, data);
  if (sha256Hex(readFileSync(file)) !== digest) throw Error("Write verification failed: " + file);
  return digest;
}
const contentLine = (kind: string, row: LiveHead) => `${kind}\t${row.key}\t${row.rev}\n`;
// The v1 content index orders Unicode code points (UTF-8 byte order), independently of JSON key order.
function lexical(a: string, b: string) {
  if (a === b) return 0;
  if (/[\uD800-\uDBFF]/.test(a + b)) return Buffer.compare(Buffer.from(a), Buffer.from(b));
  return a < b ? -1 : 1;
}
function order(a: LiveHead, b: LiveHead) {
  const x = a.group ?? "",
    y = b.group ?? "";
  if (x !== y && /^\d+$/.test(x) && /^\d+$/.test(y)) {
    const m = BigInt(x),
      n = BigInt(y);
    return m === n ? lexical(x, y) : m < n ? -1 : 1;
  }
  if (x !== y && !/^\d+$/.test(x) && !/^\d+$/.test(y)) return lexical(x, y);
  if (x === y && a.ordinal === b.ordinal) return lexical(a.key, b.key);
  return compareEditionRows(a, b);
}
type Page<T> = { rows: T[]; isDone: boolean; continueCursor: string };
export async function pages<T>(
  client: RpcClient,
  op: string,
  args: Record<string, unknown>,
  numItems: number,
  between?: () => Promise<void>,
) {
  const rows: T[] = [];
  let cursor: string | null = null;
  while (true) {
    const page: Page<T> = await client<Page<T>>(op, { ...args, paginationOpts: { numItems, cursor } });
    rows.push(...page.rows);
    if (!cursor && between) await between();
    if (page.isDone) return rows;
    cursor = page.continueCursor;
  }
}
/** Reads every body from the server unless a cut passes its store: a backup export stays a full readback. */
export async function exportEdition(client: RpcClient, seq: number, out: string, between?: () => Promise<void>, store?: BodyStore) {
  mkdirSync(out, { recursive: true });
  const files: EditionFile[] = [],
    content: string[] = [];
  for (const kind of await client<string[]>("kinds")) {
    checkKind(kind);
    const rows = await pages<LiveHead>(client, "page", { kind, seq }, 2000, between);
    between = undefined;
    rows.sort(order);
    if (new Set(rows.map((r) => r.key)).size !== rows.length) throw Error("Two live revisions of one record in " + kind);
    const bodies = await fetchBodiesVerified(client, rows, store);
    const data = rows.map((r) => canonicalEditionLine(r, bodies.get(r.rev)!)).join("");
    const name = kind + ".ndjson";
    const sha256 = writeVerified(join(out, name), data);
    if (rows.length) files.push({ kind, name, rows: rows.length, bytes: Buffer.byteLength(data), sha256 });
    for (const r of rows) content.push(contentLine(kind, r));
  }
  const contentSha256 = sha256Hex(content.sort(lexical).join(""));
  const manifest = { format: EDITION_FORMAT, seq, files, contentSha256 };
  const digest = writeVerified(join(out, "manifest.json"), canonical(manifest));
  return {
    seq,
    manifestSha256: digest,
    contentSha256,
    files,
    rows: content.length,
    bytes: files.reduce((n, f) => n + f.bytes, 0),
  };
}

// Find the end of the raw JSON value without parsing and reprinting its numbers or matching envelope keys in it.
function bodyEnd(line: string) {
  let depth = 0,
    quoted = false;
  for (let i = 8; i < line.length; i++) {
    const ch = line[i];
    if (quoted && ch === "\\") i++;
    else if (ch === '"') quoted = !quoted;
    else if (!quoted) {
      if (ch === "{" || ch === "[") depth++;
      if (ch === "}" || ch === "]") depth--;
      if (!depth && ch === ",") return i;
    }
  }
  throw Error("Invalid edition line");
}
export function readEdition(directory: string): Edition {
  const bytes = readFileSync(join(directory, "manifest.json"));
  const manifest: Manifest = JSON.parse(bytes.toString());
  if (manifest.format !== EDITION_FORMAT || !Number.isSafeInteger(manifest.seq) || manifest.seq < 0)
    throw Error("Unknown edition format or sequence");
  const content: string[] = [],
    rows: Row[] = [];
  const kinds = new Set<string>();
  for (const { name, kind, sha256, bytes: count, rows: size } of manifest.files) {
    checkKind(kind);
    if (kinds.has(kind) || name !== kind + ".ndjson") throw Error("Invalid edition file: " + name);
    kinds.add(kind);
    const data = readFileSync(join(directory, name));
    if (data.length !== count || sha256Hex(data) !== sha256) throw Error("Edition file does not match its manifest: " + name);
    const records = lines(data.toString());
    if (records.length !== size || data.at(-1) !== 10) throw Error("Invalid edition row count or terminator: " + name);
    const keys = new Set<string>();
    let last: LiveHead | undefined;
    for (const line of records) {
      const end = bodyEnd(line),
        json = line.slice(8, end);
      const head: LiveHead = JSON.parse("{" + line.slice(end + 1));
      if (sha256Hex(json) !== head.rev) throw Error("Body does not match its revision " + head.rev);
      JSON.parse(json);
      if (
        !head.key ||
        keys.has(head.key) ||
        (last && order(last, head) > 0) ||
        canonicalEditionLine(head, json) !== line + "\n"
      )
        throw Error("Invalid edition record: " + head.key);
      keys.add(head.key);
      last = head;
      content.push(contentLine(kind, head));
      const place = without(head, "seq");
      rows.push({ kind, op: "put", json, ...place });
    }
  }
  if (sha256Hex(content.sort(lexical).join("")) !== manifest.contentSha256) throw Error("Edition content hash mismatch");
  return { manifest, digest: sha256Hex(bytes), rows };
}

export async function cut(client: RpcClient, out: string, publish = false, reuse = false) {
  const { seq, published } = await client<Tip>("tip");
  const known = reuse ? await client<EditionSummary | null>("edition", { seq }) : null;
  const exportSeconds: number[] = [];
  const store = openBodies(bodyStorePath(REPO_ROOT));
  const run = async (name: string) => {
    const start = performance.now();
    const result = await exportEdition(client, seq, join(out, name), undefined, store);
    exportSeconds.push(elapsed(start));
    return result;
  };
  const a = await run("a");
  const expected = known?.manifestSha256 ?? (await run("b")).manifestSha256;
  if (a.manifestSha256 !== expected || readEdition(join(out, "a")).digest !== expected)
    throw Error(`Edition ${seq} does not match the recorded or repeated export`);
  store.save();
  recordDownload({ dataset: "readback", sha: a.manifestSha256, bytes: store.fetchedBytes, rows: a.rows });
  const summary = without(a, "files");
  const { recorded } = known ? { recorded: false } : await client<{ recorded: boolean }>("record", summary);
  const publication = publish ? await publishEdition(client, a, published) : undefined;
  return { ...a, exportSeconds, recorded, ...(publication && { publication }) };
}
export async function publishEdition(
  client: RpcClient,
  { seq, manifestSha256 }: Pick<EditionSummary, "seq" | "manifestSha256">,
  expected: number | null,
  rollback = false,
) {
  return client<Publication>("publish", { seq, manifestSha256, expected, ...(rollback && { rollback }) });
}
export async function publish(client: RpcClient, seq: number, rollback = false) {
  const edition = await client<EditionSummary | null>("edition", { seq });
  if (!edition) throw Error("No edition is recorded at sequence " + seq);
  return publishEdition(client, edition, (await client<Tip>("tip")).published, rollback);
}

function output(out: string, text: string) {
  writeVerified(out, out.endsWith(".gz") ? gzipSync(text) : text);
  return { bytes: Buffer.byteLength(text), sha256: sha256Hex(text) };
}
export function materialise(edition: Edition, out: string) {
  const groups = new Map<string, string[]>();
  let rows = 0;
  for (const r of edition.rows)
    if (r.kind === "paper-result") {
      if (!groups.has(r.group!)) groups.set(r.group!, []);
      groups.get(r.group!)!.push(r.json!);
      rows++;
    }
  const text = "{" + [...groups].map(([key, bodies]) => JSON.stringify(key) + ":[" + bodies.join(",") + "]").join(",") + "}";
  return { papers: groups.size, rows, ...output(out, text) };
}
export function materialiseGraph(edition: Edition, out: string) {
  const members = new Map<string, string[]>(),
    slices: string[] = [],
    protocols: string[] = [];
  for (const row of edition.rows) {
    if (row.kind === "cohort-protocol") protocols.push(row.json!);
    else if (Object.values(COLLECTIONS).includes(row.kind)) {
      const id = row.kind + " " + row.group;
      if (!members.has(id)) members.set(id, []);
      members.get(id)!.push(row.json!);
    }
  }
  let count = 0;
  for (const row of edition.rows)
    if (row.kind === "slice") {
      const parts = JSON.parse(row.json!).collections.map((name: keyof typeof COLLECTIONS) => {
        if (!Object.hasOwn(COLLECTIONS, name)) throw Error("Unknown slice collection " + name);
        const id = COLLECTIONS[name] + " " + row.key;
        const bodies = members.get(id) ?? [];
        members.delete(id);
        count += bodies.length;
        return JSON.stringify(name) + ":[" + bodies.join(",") + "]";
      });
      slices.push("[" + JSON.stringify(row.key) + ",{" + parts.join(",") + "}]");
    }
  if (members.size)
    throw Error("Records in a slice the edition does not list: " + [...members.keys()].sort().slice(0, 5).join(", "));
  const text = '{"cohortProtocols":[' + protocols.join(",") + '],"slices":[' + slices.join(",") + "]}";
  return { slices: slices.length, members: count, cohortProtocols: protocols.length, ...output(out, text) };
}
export function differences(source: Row[], target: Row[]) {
  const a = new Map(source.map((r) => [nameOf(r), r])),
    b = new Map(target.map((r) => [nameOf(r), r]));
  const missing = [...a.keys()].filter((k) => !b.has(k)).sort(lexical);
  const extra = [...b.keys()].filter((k) => !a.has(k)).sort(lexical);
  const differing = [...a.keys()]
    .filter((k) => {
      const l = a.get(k)!,
        r = b.get(k);
      return r && (l.rev !== r.rev || PLACE.some((f) => l[f] !== r[f]));
    })
    .sort(lexical);
  return {
    missing: missing.length,
    extra: extra.length,
    differing: differing.length,
    first: [...missing, ...extra, ...differing].slice(0, 5),
    match: !missing.length && !extra.length && !differing.length && source.length === a.size && target.length === b.size,
  };
}
export function compareDump(edition: Edition, dump: ReturnType<typeof dumpRows>) {
  const found = edition.rows.filter((r) => dump.kinds.includes(r.kind));
  const kinds = Object.fromEntries(
    dump.kinds.map((k) => [
      k,
      { dump: dump.rows.filter((r) => r.kind === k).length, edition: found.filter((r) => r.kind === k).length },
    ]),
  );
  return { dumpRows: dump.rows.length, editionRows: found.length, kinds, ...differences(dump.rows, found) };
}

export type ReviewRow = Row & {
  before: (Omit<LiveHead, "key"> & { changeset: string; author: string }) | null;
  landedSeq: number | null;
  bytes?: number;
};
export type Receipt = Omit<Plan, "rows" | "expectedSeq"> & {
  /** Absent on a changeset opened before plans named a sequence. */
  expectedSeq?: number;
  state: string;
  rows: number;
  invalid: number;
  promotedSeq?: number;
  written?: number;
  conflictCount?: number;
  conflicts?: {
    kind: string;
    key: string;
    expected: string | null;
    actual: string | null;
    expectedTail?: number | null;
    actualTail?: number | null;
  }[];
};
export function status(row: ReviewRow) {
  if (row.op === "retire") return row.before ? "retire" : "absent";
  if (!row.before) return "add";
  if (row.rev !== row.before.rev) return "change";
  return PLACE.some((k) => row[k] !== row.before![k]) ? "move" : "same";
}
export async function review(client: RpcClient, key: string) {
  const receipt = await client<Receipt | null>("changeset", { key });
  if (!receipt) throw Error("Unknown changeset " + key);
  const rows = await pages<ReviewRow>(client, "review", { changeset: key }, 500);
  const wanted: LiveHead[] = [];
  for (const row of rows) {
    const did = status(row);
    if (row.op === "put" && did !== "same") wanted.push({ key: row.key, rev: row.rev!, bytes: row.bytes });
    if (did === "change" || did === "retire") wanted.push({ key: row.key, rev: row.before!.rev });
  }
  return { receipt, rows, bodies: await fetchBodiesVerified(client, wanted) };
}

// Indent the tokens directly so numeric literals and even numeric-looking field names stay in stored order.
export function bodyLines(json: string) {
  JSON.parse(json);
  const tokens = json.match(/"(?:[^"\\]|\\.)*"|[{}\[\],:]|[^\s{}\[\],:"]+/gu)!;
  let depth = 0,
    line = "";
  const out: string[] = [];
  const flush = () => {
    out.push(" ".repeat(depth) + line);
    line = "";
  };
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === "{" || token === "[") {
      line += token;
      if (tokens[i + 1] === "}" || tokens[i + 1] === "]") line += tokens[++i];
      else {
        flush();
        depth++;
      }
    } else if (token === "}" || token === "]") {
      flush();
      depth--;
      line = token;
    } else if (token === ",") {
      line += ",";
      flush();
    } else line += token === ":" ? ": " : token;
  }
  flush();
  return out;
}

export function focus(input: string[], keep = 60, long = 200) {
  const out = input.slice();
  for (let i = 0; i + 1 < out.length; i++) {
    const a = out[i],
      b = out[i + 1];
    if (
      !a.startsWith("-") ||
      !b.startsWith("+") ||
      out[i - 1]?.startsWith("-") ||
      out[i + 2]?.startsWith("+") ||
      Math.max(a.length, b.length) <= long
    )
      continue;
    const left = Array.from(a),
      right = Array.from(b);
    let head = 1,
      tail = 0;
    const limit = Math.min(left.length, right.length);
    while (head < limit && left[head] === right[head]) head++;
    while (tail < limit - head && left.at(-1 - tail) === right.at(-1 - tail)) tail++;
    const name = 1 + Array.from(a.slice(1).match(/^\s*(?:"(?:[^"\\]|\\.)*": )?/)![0]).length;
    const start = Math.max(name, head - keep);
    const trim = (s: string[]) =>
      s.slice(0, name).join("") +
      (start > name ? "…" : "") +
      s.slice(start, s.length - Math.max(0, tail - keep)).join("") +
      (tail > keep ? "…" : "");
    out[i] = trim(left);
    out[i + 1] = trim(right);
  }
  return out;
}

// Match the longest shared contiguous block, then its left and right gaps, as in difflib.
// Every hunk gets one line of context. Adjacent hunks sharing context are combined.
function unified(a: string[], b: string[]) {
  const positions = new Map<string, number[]>();
  b.forEach((s, j) => {
    if (!positions.has(s)) positions.set(s, []);
    positions.get(s)!.push(j);
  });
  if (b.length >= 200) for (const [s, js] of positions) if (js.length > 1 + Math.floor(b.length / 100)) positions.delete(s);
  type Span = [number, number, number, number];
  const todo: Span[] = [[0, a.length, 0, b.length]],
    edits: Span[] = [];
  while (todo.length) {
    const [lo, hi, start, end] = todo.pop()!;
    let x = lo,
      y = start,
      n = 0,
      prev = new Map<number, number>();
    for (let i = lo; i < hi; i++) {
      const curr = new Map<number, number>();
      for (const j of positions.get(a[i]) ?? []) {
        if (j < start || j >= end) continue;
        const length = (prev.get(j - 1) ?? 0) + 1;
        curr.set(j, length);
        if (length > n) {
          n = length;
          x = i - n + 1;
          y = j - n + 1;
        }
      }
      prev = curr;
    }
    while (x > lo && y > start && a[x - 1] === b[y - 1]) {
      x--;
      y--;
      n++;
    }
    while (x + n < hi && y + n < end && a[x + n] === b[y + n]) n++;
    if (!n) {
      if (hi > lo || end > start) edits.push([lo, hi, start, end]);
      continue;
    }
    if (x + n < hi || y + n < end) todo.push([x + n, hi, y + n, end]);
    if (x > lo || y > start) todo.push([lo, x, start, y]);
  }
  const range = (start: number, end: number) =>
    end === start ? start + ",0" : end === start + 1 ? String(start + 1) : `${start + 1},${end - start}`;
  const out: string[] = [];
  for (let i = 0; i < edits.length;) {
    const [first, , next] = edits[i],
      lo = Math.max(0, first - 1),
      start = Math.max(0, next - 1);
    const lines: string[] = [];
    let hi = lo,
      end = start;
    do {
      const [x, u, y, v] = edits[i++];
      for (const s of a.slice(hi, x)) lines.push(" " + s);
      for (const s of a.slice(x, u)) lines.push("-" + s);
      for (const s of b.slice(y, v)) lines.push("+" + s);
      hi = u;
      end = v;
    } while (i < edits.length && edits[i][0] - hi <= 2);
    if (hi < a.length) {
      lines.push(" " + a[hi++]);
      end++;
    }
    out.push(`@@ -${range(lo, hi)} +${range(start, end)} @@`, ...lines);
  }
  return out;
}
export function recordDiff(row: ReviewRow, bodies: Map<string, string>, full = false) {
  const did = status(row),
    before = row.before;
  const old = did === "change" || did === "retire" ? bodyLines(bodies.get(before!.rev)!) : [];
  const now = did === "change" || did === "add" ? bodyLines(bodies.get(row.rev!)!) : [];
  const moved =
    before && (did === "change" || did === "move")
      ? PLACE.filter((k) => before[k] !== row[k]).map((k) => `@ ${k}: ${before[k] ?? "None"} -> ${row[k] ?? "None"}`)
      : [];
  const diff = unified(old, now);
  return moved.concat(full ? diff : focus(diff));
}
const short = (s?: string | null) => s?.slice(0, 12) || "nothing";
export function render(
  { receipt: r, rows, bodies }: Awaited<ReturnType<typeof review>>,
  options: { limit?: number; stat?: boolean; full?: boolean } = {},
) {
  const names = {
    add: "added",
    change: "changed",
    move: "moved",
    retire: "retired",
    same: "unchanged",
    absent: "already absent",
  };
  const counts = Object.entries(names).flatMap(([k, title]) => {
    const n = rows.filter((row) => status(row) === k).length;
    return n ? [n + " " + title] : [];
  });
  let state = r.state;
  if (state === "promoted") state += ` at sequence ${r.promotedSeq} (${r.written} of ${r.rows} rows written)`;
  if (state === "conflicted") state += ` (${r.conflictCount} conflicts, nothing landed)`;
  const out = [
    "changeset  " + r.key,
    "author     " + r.author,
    "schema     " + r.schemaGitSha,
    "state      " + state,
    `rows       ${rows.length}: ${counts.join(", ")}`,
    `invalid    ${r.invalid} recorded as failing a schema that is not enforced`,
  ];
  for (const c of r.conflicts ?? []) {
    let text = `conflict   ${nameOf(c)}: expected ${short(c.expected)}, found ${short(c.actual)}`;
    if ("expectedTail" in c)
      text += `; expected the group to end at ${c.expectedTail ?? "None"}, found ${c.actualTail ?? "None"}`;
    out.push(text);
  }
  if (!options.stat) {
    const changed = rows.filter((row) => !["same", "absent"].includes(status(row)));
    for (const row of changed.slice(0, options.limit)) {
      const before = row.before;
      const where =
        row.landedSeq != null
          ? "landed at sequence " + row.landedSeq
          : r.state === "promoted"
            ? "skipped, the record already held this"
            : "staged";
      out.push("", `${status(row)} ${nameOf(row)}  [${short(before?.rev)} -> ${short(row.rev)}]  ${where}`);
      if (before) out.push(`  replaces the revision of ${before.changeset} by ${before.author} at sequence ${before.seq}`);
      for (const line of recordDiff(row, bodies, options.full)) out.push("  " + line);
    }
    if (options.limit != null && changed.length > options.limit)
      out.push("", `... and ${changed.length - options.limit} more records`);
  }
  return out.join("\n") + "\n";
}
