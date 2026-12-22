/** Run from the repository root with npx tsx packages/convex-mirror/src/edition-cutover.ts <command>.
 * promote-all is the Git bootstrap and must run on Node, not Bun (revision-runtime.ts).
 * Materialization only needs the /evidence exporter scope.
 */
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { RawGraph } from "../../../scripts/convex/phase3-lib";
import { convexEdition, encodeArtifact, loadEdition, readLock, type Edition, type EditionLock } from "../../../src/lib/convex-edition";
import { canonical } from "../convex/lib/canonical.js";
import { contentResultKeys } from "./result-key";
import { bodyStorePath, loadBodies, saveBodies } from "./body-store";
import { recordDownload, restoreShared, saveShared } from "./shared-cache";
import { COLLECTIONS } from "../convex/lib/collections.js";
import { byteBatches, createPublicQueryClient, createRpcClient, DEFAULT_PUBLIC_CONVEX_URL, loadConfig, mapPool, REPO_ROOT, sha256Hex, type RpcClient } from "./client";
import { EDITION_FORMAT, EVIDENCE_KINDS, fetchLiveHeads, type EditionSummary, type EvidenceKind, type LiveHead } from "./evidence";
import { assertRevisionRuntime, isEntryPoint } from "./revision-runtime";

const kinds = ["entity", ...EVIDENCE_KINDS].sort();
type Row = LiveHead & { kind: EvidenceKind | "entity"; json: string; ordinal: number };

// The evidence ledger sorts object keys and drops undefined. Save just the original key
// lists in traversal order on the owning paper or slice, never a second copy of the values.
// Keep the actual result, claim, etc. revisions compatible with the shadow writer.
export function fieldOrder(value: unknown) {
  const lists: string[][] = [];
  // JSON also folds -0 into 0. Preserve the sign by position among zeroes.
  const negativeZeros: number[] = [];
  let zeros = 0;
  function visit(v: unknown) {
    if (v === 0) {
      if (Object.is(v, -0)) negativeZeros.push(zeros);
      zeros++;
    }
    if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === "object") {
      lists.push(Object.keys(v));
      Object.values(v).forEach(visit);
    }
  }
  visit(value);
  return deflateRawSync(JSON.stringify(negativeZeros.length ? { lists, negativeZeros } : lists)).toString("base64");
}

/**
 * The body of a slice's registry row. The edition writer (`rowsFromGit`) and the Explorer sync both build the slice
 * revision from this, so the Explorer index revision is the head revision. Pass the slice exactly as authored: keys
 * whose value is explicitly undefined are part of the recorded field order, and a JSON round trip would drop them.
 */
export function sliceEvidenceBody(slice: Record<string, unknown[]>) {
  return { collections: Object.keys(slice), _editionOrder: fieldOrder(slice) };
}

export function restoreOrder<T>(value: T, order: string): T {
  const data: string[][] | { lists: string[][]; negativeZeros: number[] } = JSON.parse(inflateRawSync(Buffer.from(order, "base64"), { maxOutputLength: 64 << 20 }).toString());
  const lists = Array.isArray(data) ? data : data.lists;
  const negativeZeros = new Set(Array.isArray(data) ? [] : data.negativeZeros);
  let index = 0, zeros = 0;
  function visit(v: unknown): unknown {
    if (v === 0 && negativeZeros.delete(zeros++)) return -0;
    if (Array.isArray(v)) return v.map(visit);
    if (!v || typeof v !== "object") return v;
    const keys = lists[index++];
    if (!keys || Object.keys(v).some(key => !keys.includes(key))) throw Error("Stale edition field order");
    return Object.fromEntries(keys.map(k => [k, Object.hasOwn(v, k) ? visit((v as Record<string, unknown>)[k]) : undefined]));
  }
  const result = visit(value);
  if (index !== lists.length || negativeZeros.size) throw Error("Unused edition field order");
  return result as T;
}

async function gitCorpus() {
  const reasoning = await import("../../../src/data/reasoning/index");
  const { paperResults } = await import("../../../src/data/paper-results");
  const { graph } = await import("../../../src/lib/graph");
  const cohortProtocols =
    (reasoning as { cohortProtocols?: RawGraph["cohortProtocols"] }).cohortProtocols ??
    convexEdition()?.graph.cohortProtocols ??
    [];
  return { reasoning, cohortProtocols, paperResults, entities: graph().entities };
}
export type Corpus = Awaited<ReturnType<typeof gitCorpus>>;

export function rowsFromGit({ entities, paperResults, reasoning, cohortProtocols }: Corpus) {
  const rows: Row[] = [];
  const seen = new Set<string>();
  function add(kind: Row["kind"], key: string, ordinal: number, value: unknown, group?: string, graphId?: string) {
    const id = kind + "\t" + key;
    if (!key || /[\t\n]/.test(key) || seen.has(id)) throw Error("Invalid or duplicate key " + id);
    seen.add(id);
    const json = canonical(JSON.parse(JSON.stringify(value)));
    if (Buffer.byteLength(json) > 512 * 1024) throw Error("Oversize body " + id);
    rows.push({ kind, key, ordinal, group, graphId, json, rev: sha256Hex(json) });
  }
  const remaining = new Set(Object.keys(paperResults));
  entities.forEach((e, i) => {
    const body = { ...e };
    let attached: unknown = [];
    if (body.kind === "paper") {
      const pmid = body.pmid ?? body.pubmedIndex?.pmid;
      const results = pmid ? paperResults[pmid] : undefined;
      if (!isDeepStrictEqual(body.reportedResults, results) || (results && !remaining.delete(pmid!))) {
        throw Error("Cannot detach results for " + body.id);
      }
      attached = results ?? [];
      delete body.reportedResults;
    }
    add("entity", e.id, i, { ...body, _editionOrder: fieldOrder([body, attached]) }, e.kind, e.id);
  });
  if (remaining.size) throw Error("Unattached results for " + [...remaining].join(", "));
  // The same keys the Explorer sync writes (result-key.ts): a named row is `<pmid>/<id>`, an unnamed one is keyed by
  // its content. Position-keyed `@N` rows would be retired and re-created by the next Explorer sync, and the reverse.
  for (const [pmid, results] of Object.entries(paperResults)) {
    const keys = contentResultKeys(pmid, results as readonly Record<string, unknown>[]);
    results.forEach((r, i) => add("paper-result", keys[i], i, r, pmid, "id" in r ? r.id : undefined));
  }
  const slices = reasoning.namedSlices as unknown as RawGraph["slices"];
  slices.forEach(([name, slice], i) => {
    add("slice", name, i, sliceEvidenceBody(slice));
    for (const [collection, members] of Object.entries(slice)) {
      if (!Object.hasOwn(COLLECTIONS, collection)) throw Error("Unknown collection " + collection);
      const kind = COLLECTIONS[collection as keyof typeof COLLECTIONS] as EvidenceKind;
      members.forEach((member, j) => {
        const m = member as Record<string, string>;
        const id = kind === "consumer" ? undefined : kind === "binding" ? m.result : m.id;
        const key = kind === "consumer" ? m.tool + "#" + m.card : id;
        if (!key) throw Error("Missing key in " + name + "/" + collection);
        add(kind, name + "/" + key, j, m, name, id);
      });
    }
  });
  cohortProtocols.forEach((r, i) => add("cohort-protocol", r.trial + "/" + r.cohorts[0], i, r));
  return rows;
}

type Tip = { seq: number; published: number | null; inFlight: string | null };
/** One of this module's own cuts: `cs-edition-<ms>-<uuid>`. A pool bundle's `cs-edition-<ms>-pool-...` is not (a UUID cannot start with `p`). */
export const ownCut = (changeset: string) => /^cs-edition-\d+-(?!pool-)/.test(changeset);

/** The changes a promotion would stage, read from the live heads as stored: the same diff `promote` makes, writing nothing. */
export async function planPromotion(client: RpcClient, rows: Row[]) {
  const tip = await client<Tip>("tip");
  const live = new Map(await mapPool(kinds, 3, async k => [k, await fetchLiveHeads(client, k)] as const));
  const dirty = [];
  for (const row of rows) {
    const heads = live.get(row.kind)!;
    const old = heads.get(row.key);
    heads.delete(row.key);
    if (old && old.rev === row.rev && old.group === row.group && old.ordinal === row.ordinal && old.graphId === row.graphId) continue;
    const { kind, key, ordinal, group, graphId, json } = row;
    dirty.push({ kind, key, ordinal, group, graphId, json, op: "put", expectedHeadRev: old?.rev ?? null });
  }
  for (const [kind, heads] of live) for (const [key, old] of heads) {
    dirty.push({ kind, key, op: "retire", expectedHeadRev: old.rev });
  }
  return { tip, dirty };
}

export async function promote(client: RpcClient, rows: Row[], commit: string) {
  const { tip, dirty } = await planPromotion(client, rows);
  // The plan above is read from live heads in pages, not one snapshot. It is a proposal against the sequence read first, and
  // it is refused here if the store moved while it was read (a promotion, or a publication or rollback), so it never names
  // a sequence it did not read. Promotion then lands it only while the store is still at that sequence.
  if (!tip.inFlight) {
    const end = await client<Tip>("tip");
    if (end.inFlight || end.seq !== tip.seq || end.published !== tip.published) {
      throw Error(
        `Refusing the plan: the evidence graph moved while it was read (seq ${tip.seq} -> ${end.seq}, published ${tip.published} -> ${end.published}` +
          `${end.inFlight ? `, ${end.inFlight} in flight` : ""}). Nothing was written.`,
      );
    }
  }
  // The timestamp identifies when this edition cut began, even on a later export.
  const key = "cs-edition-" + Date.now() + "-" + randomUUID();
  let seq = tip.seq;
  if (tip.inFlight || dirty.length) {
    const changeset = tip.inFlight ?? key;
    if (tip.inFlight) {
      const current = await client<{schemaGitSha: string}>("changeset", { key: changeset });
      // A pool bundle's changeset (`cs-edition-<ms>-pool-...`, see `poolChangesetKey`) is named so the readers resolve its provenance,
      // but it is another writer's: a cut never resumes it, whatever commit it was opened at.
      if (!ownCut(changeset) || current.schemaGitSha !== commit) throw Error("Busy: " + changeset);
    } else {
      // Bound to the sequence the plan was read at: the empty deployment of a rehearsal reads 0, and any other writer's promotion
      // since then conflicts the whole changeset before a row is written.
      await client("open", { key, author: "edition-cutover", schemaGitSha: commit, expectedSeq: tip.seq });
      const batches = byteBatches(dirty, 400, 1024 * 1024);
      console.log("Staging", dirty.length, "changes in", batches.length, "batches", key);
      for (const [i, batch] of batches.entries()) {
        const staged = await client<{ok: boolean; refused?: unknown}>("stage", { changeset, rows: batch });
        if (!staged.ok) throw Error("Stage refused: " + JSON.stringify(staged.refused).slice(0, 800));
        if (i % 100 === 0) console.log("Staged batch", i + 1);
      }
      await client("seal", { changeset, rows: dirty.length });
    }
    for (;;) {
      // Each applied row writes up to 3 docs (insert revision, patch prior revision, replace head);
      // keep chunks <= 500 so mutations stay comfortably below Convex's 4,096 writes/tx limit.
      const result = await client<{ok: boolean; done: boolean; seq: number}>("promote", { changeset, chunk: 500 });
      if (!result.ok) throw Error("Promotion refused: " + JSON.stringify(result).slice(0, 500));
      if (result.done) { seq = result.seq; break; }
    }
  }
  console.log("Promoted sequence", seq);
  return { seq, expected: tip.published };
}


type Page = { rows: LiveHead[]; isDone: boolean; continueCursor: string };
type Revision = LiveHead & { ordinal: number; seq: number; body: unknown };

// Same order and line encoding as evidence.py and evidence.ts, including numeric PMID groups.
function compare(a: LiveHead, b: LiveHead) {
  const x = a.group ?? "", y = b.group ?? "";
  const numeric = (s: string) => /^\d+$/.test(s) ? Number(s) : Infinity;
  return numeric(x) - numeric(y) || (x < y ? -1 : x > y ? 1 : 0)
    || a.ordinal! - b.ordinal! || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
}

export async function exportSequence(client: RpcClient, seq: number, desired?: Row[], store = bodyStorePath(REPO_ROOT)) {
  const known = loadBodies(store);
  const current = new Map<string, string>();
  // What actually crossed the wire: list rows and the bodies the store lacked.
  let fetchedBytes = 0;
  const content: string[] = [];
  const files = [];
  const records = new Map<string, Revision[]>();
  const expected = desired && new Map(desired.map(row => [row.kind + "\t" + row.key, row]));
  for (const kind of (await client<string[]>("kinds")).sort()) {
    const heads: LiveHead[] = [];
    let cursor: string | null = null;
    do {
      const page: Page = await client("page", { kind, seq, paginationOpts: { cursor, numItems: 2000 } });
      heads.push(...page.rows);
      fetchedBytes += Buffer.byteLength(JSON.stringify(page.rows));
      cursor = page.isDone ? null : page.continueCursor;
    } while (cursor !== null);
    if (!heads.length) continue;
    if (!kinds.includes(kind) || new Set(heads.map(h => h.key)).size !== heads.length) throw Error("Unexpected or duplicate rows: " + kind);
    const batches: LiveHead[][] = [];
    const missing: LiveHead[] = [];
    let size = 0;
    for (const head of heads.sort(compare)) {
      if (!head.bytes || !head.seq || head.seq > seq || !Number.isSafeInteger(head.ordinal)) throw Error("Incomplete revision: " + head.key);
      const stored = known.get(head.rev);
      if (stored !== undefined && sha256Hex(stored) === head.rev) current.set(head.rev, stored);
      else missing.push(head);
    }
    for (const head of missing) {
      if (!batches.length || batches.at(-1)!.length >= 800 || size + head.bytes! > 2 * 1024 * 1024) {
        batches.push([]);
        size = 0;
      }
      batches.at(-1)!.push(head);
      size += head.bytes!;
    }
    await mapPool(batches, 4, async batch => {
      const bodies = await client<string[]>("bodies", { revs: batch.map(h => h.rev) });
      batch.forEach((head, i) => {
        current.set(head.rev, bodies[i]);
        fetchedBytes += head.bytes!;
      });
    });
    const rows: Revision[] = heads.map(head => {
        const json = current.get(head.rev)!;
        if (sha256Hex(json) !== head.rev || Buffer.byteLength(json) !== head.bytes) throw Error("Body SHA-256 mismatch: " + head.key);
        const id = kind + "\t" + head.key;
        if (expected) {
          const want = expected.get(id);
          if (!want || want.rev !== head.rev || want.group !== head.group || want.graphId !== head.graphId || want.ordinal !== head.ordinal) {
            throw Error("Readback differs from Git: " + id);
          }
          expected.delete(id);
        }
        content.push(id + "\t" + head.rev + "\n");
      return { ...head, body: JSON.parse(json) } as Revision;
    });
    records.set(kind, rows);
    const data = rows.map(({ body, graphId, group, key, ordinal, rev, seq }) =>
      canonical({ body, ...(graphId !== undefined && { graphId }), ...(group !== undefined && { group }), key, ordinal, rev, seq }) + "\n").join("");
    files.push({ kind, name: kind + ".ndjson", rows: rows.length, bytes: Buffer.byteLength(data), sha256: sha256Hex(data) });
  }
  if (expected?.size || kinds.some(k => !records.has(k))) throw Error("Incomplete edition at sequence " + seq);
  const contentSha256 = sha256Hex(content.sort().join(""));
  const manifest = canonical({ format: EDITION_FORMAT, seq, files, contentSha256 });
  const summary = { seq, manifestSha256: sha256Hex(manifest), contentSha256, rows: content.length,
    bytes: files.reduce((n, file) => n + file.bytes, 0) };
  saveBodies(store, current);
  return { summary, manifest, files, records, fetchedBytes };
}

async function promoteAll(client: RpcClient) {
  assertRevisionRuntime("promote-all");
  const head = () => execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" }).trim();
  const commit = head();
  const rows = rowsFromGit(await gitCorpus());
  if (commit !== head()) throw Error("HEAD moved during export");
  const { seq, expected } = await promote(client, rows, commit);
  const { summary, records, fetchedBytes } = await exportSequence(client, seq, rows);
  reconstruct(records); // Never publish an edition that the reader cannot assemble.
  recordDownload({ dataset: "readback", sha: summary.manifestSha256, bytes: fetchedBytes, rows: summary.rows });
  // The edition about to be published is the one this run produced, and it is still the newest: another promotion since
  // would leave the pointer on an older edition than the heads.
  const now = await client<Tip>("tip");
  if (now.inFlight || now.seq !== seq) {
    throw Error(`Refusing to publish: the committed sequence is ${now.seq}${now.inFlight ? ` with ${now.inFlight} in flight` : ""}, not ${seq} where this run left it. Nothing was published.`);
  }
  await client("record", summary);
  const result = await client<{ok: boolean}>("publish", { seq, expected, manifestSha256: summary.manifestSha256 });
  if (!result.ok) throw Error("Publication refused: " + JSON.stringify(result));
  return summary;
}

function ordered(rows: Revision[]) {
  return rows.sort((a, b) => a.ordinal - b.ordinal).map((row, i) => {
    if (row.ordinal !== i) throw Error("Missing or duplicate ordinal: " + row.key);
    return row;
  });
}

export function reconstruct(records: Map<string, Revision[]>): Edition {
  const paperResults: Edition["paperResults"] = {};
  for (const row of records.get("paper-result")!) {
    if (!row.group || !/^\d+$/.test(row.group)) throw Error("Invalid PMID: " + row.key);
    const list = paperResults[row.group] ??= [];
    if (row.ordinal !== list.length) throw Error("Invalid result ordinal: " + row.key);
    list.push(row.body as typeof list[number]);
  }
  const remaining = new Set(Object.keys(paperResults));
  const entities = ordered(records.get("entity")!).map(row => {
    const { _editionOrder, ...body } = row.body as Edition["entities"][number] & { _editionOrder: string };
    if (row.key !== body.id || row.group !== body.kind) throw Error("Entity key mismatch: " + row.key);
    const pmid = body.kind === "paper" ? body.pmid ?? body.pubmedIndex?.pmid : undefined;
    const [entity, results] = restoreOrder([body, pmid && paperResults[pmid] || []] as const, _editionOrder);
    if (pmid && results.length) {
      if (!remaining.delete(pmid)) throw Error("Duplicate paper for PMID " + pmid);
      paperResults[pmid] = results;
    }
    return entity;
  });
  if (remaining.size) throw Error("Unattached edition results");
  const slices = new Map<string, Record<string, unknown[]>>();
  const registry = ordered(records.get("slice")!);
  for (const row of registry) {
    const { collections } = row.body as { collections: string[] };
    slices.set(row.key, Object.fromEntries(collections.map(k => [k, []])));
  }
  for (const [name, kind] of Object.entries(COLLECTIONS)) for (const row of records.get(kind)!) {
    const list = slices.get(row.group!)?.[name];
    if (!list || row.ordinal !== list.length) throw Error("Misplaced graph member: " + row.key);
    list.push(row.body);
  }
  return { entities, paperResults, graph: {
    slices: registry.map(r => [r.key, restoreOrder(slices.get(r.key)!, (r.body as { _editionOrder: string })._editionOrder)]),
    cohortProtocols: ordered(records.get("cohort-protocol")!).map(r => r.body as RawGraph["cohortProtocols"][number]),
  } };
}

async function provenance(client: RpcClient, records: Map<string, Revision[]>, seq: number) {
  if (client.endpoint !== "/evidence") {
    const found = await client<{ sourceCommit: string; cutAt: string } | null>("provenance", { seq });
    if (found && typeof found.sourceCommit === "string" && typeof found.cutAt === "string") {
      return { sourceCommit: found.sourceCommit, cutAt: found.cutAt };
    }
    throw Error("Missing edition changeset provenance for sequence " + seq);
  }
  for (const [kind, rows] of records) {
    const changed = rows.find(r => r.seq === seq);
    if (!changed) continue;
    const history = await client<{createdSeq: number; changeset: string}[]>("history", { kind, key: changed.key });
    const key = history.find(r => r.createdSeq === seq)?.changeset;
    const time = key?.match(/^cs-edition-(\d+)-/);
    if (!time) break;
    const cs = await client<{schemaGitSha: string}>("changeset", { key });
    return { sourceCommit: cs.schemaGitSha, cutAt: new Date(Number(time[1])).toISOString() };
  }
  throw Error("Missing edition changeset provenance for sequence " + seq);
}

function atomicWrite(file: string, text: string) {
  const tmp = file + "." + randomUUID();
  writeFileSync(tmp, text);
  renameSync(tmp, file);
}

export async function materialize(client: RpcClient, seq?: number, out?: string, writeLock = false, force = false) {
  const pinned = !writeLock && !seq && existsSync(join(REPO_ROOT, "convex-edition.lock.json")) ? readLock(REPO_ROOT) : undefined;
  if (!writeLock && !force && pinned) {
    const targetDir = out ? resolve(out) : join(REPO_ROOT, ".convex-edition", pinned.manifestSha256);
    if (existsSync(targetDir)) {
      try {
        loadEdition(targetDir, pinned);
        if (!out) saveShared(pinned.manifestSha256, targetDir);
        return { dir: targetDir, lock: pinned, cached: true };
      } catch {
        // Corrupt or incomplete local cache; re-materialize below.
      }
    }
    if (!out && restoreShared(pinned.manifestSha256, targetDir, dir => loadEdition(dir, pinned))) {
      return { dir: targetDir, lock: pinned, cached: true };
    }
  }
  seq ??= pinned?.seq;
  const record = await client<EditionSummary | null>(seq ? "edition" : "published", seq ? { seq } : {});
  if (!record || (seq && seq !== record.seq) || (pinned && pinned.manifestSha256 !== record.manifestSha256)) {
    throw Error("Missing or unpinned Convex edition");
  }
  const { records, summary, files, manifest, fetchedBytes } = await exportSequence(client, record.seq);
  for (const k of Object.keys(summary) as (keyof typeof summary)[]) {
    if (summary[k] !== record[k]) throw Error("Convex edition mismatch: " + k);
  }
  const dir = out ? resolve(out) : join(REPO_ROOT, ".convex-edition", summary.manifestSha256);
  if (dir === REPO_ROOT) throw Error("Choose a dedicated edition directory");
  mkdirSync(dir, { recursive: true });
  const edition = reconstruct(records);
  function save(name: string, data: unknown) {
    const text = encodeArtifact(data);
    atomicWrite(join(dir, name), text);
    return sha256Hex(text);
  }
  const lock: EditionLock = {
    format: EDITION_FORMAT, ...summary, kinds: Object.fromEntries(files.map(f => [f.kind, f.rows])),
    ...await provenance(client, records, record.seq),
    artifacts: { "entities.json": save("entities.json", edition.entities), "paper-results.json": save("paper-results.json", edition.paperResults),
      "graph.json": save("graph.json", edition.graph) },
  };
  atomicWrite(join(dir, "manifest.json"), manifest);
  loadEdition(dir, pinned ?? lock);
  const text = JSON.stringify(lock, null, 2) + "\n";
  atomicWrite(join(dir, "convex-edition.lock.json"), text);
  if (writeLock) atomicWrite(join(REPO_ROOT, "convex-edition.lock.json"), text);
  recordDownload({ dataset: "edition", sha: lock.manifestSha256, bytes: fetchedBytes, rows: lock.rows });
  if (!out) saveShared(lock.manifestSha256, dir);
  return { dir, lock };
}

async function verifyParity(dir: string) {
  const lock = readLock(dir);
  const edition = loadEdition(dir, lock);
  const git = await gitCorpus();
  const { EntitySchema, KINDS } = await import("../../../src/lib/schema");
  const { cancerParentsFrom } = await import("../../../src/lib/reasoning/argument");
  const { assemble, fingerprints } = await import("../../../scripts/convex/phase3-lib");
  const counts: Record<string, number> = {};
  if (git.entities.length !== edition.entities.length) throw Error("Entity count differs");
  for (const [i, entity] of git.entities.entries()) {
    const restored = EntitySchema.parse(edition.entities[i]);
    if (!isDeepStrictEqual(entity, restored)) throw Error("Entity fields or order differ: " + entity.id);
    counts[entity.kind] = (counts[entity.kind] ?? 0) + 1;
  }
  if (KINDS.some(k => !counts[k])) throw Error("Missing entity kind");
  if (!isDeepStrictEqual(git.paperResults, edition.paperResults)) throw Error("PMIDs or paper results differ");
  if (!isDeepStrictEqual(git.cohortProtocols, edition.graph.cohortProtocols)) throw Error("Cohort protocols differ");
  const parents = (entities: Edition["entities"]) => cancerParentsFrom(entities.filter(e => e.kind === "cancer").sort((a,b) => a.name.localeCompare(b.name)));
  const { argumentData, decisionModels, namedSlices, argumentGraph } = git.reasoning;
  const expected = fingerprints({ argumentData, decisionModels, slices: namedSlices, sortedSlices: namedSlices, graph: argumentGraph(),
    paperResults: git.paperResults, cancerParents: parents(git.entities) });
  const actual = fingerprints({ ...assemble(edition.graph), slices: edition.graph.slices, sortedSlices: edition.graph.slices,
    paperResults: edition.paperResults, cancerParents: parents(edition.entities) });
  if (!isDeepStrictEqual(expected, actual)) throw Error("Fingerprint mismatch " + JSON.stringify({ expected, actual }));
  const totals = { entity: edition.entities.length, "paper-result": Object.values(edition.paperResults).flat().length,
    slice: edition.graph.slices.length, "cohort-protocol": edition.graph.cohortProtocols.length,
    ...Object.fromEntries(Object.entries(COLLECTIONS).map(([k, kind]) => [kind, edition.graph.slices.reduce((n, [, s]) => n + (s[k]?.length ?? 0), 0)])) };
  if (!isDeepStrictEqual(totals, lock.kinds)) throw Error("Row counts differ from manifest");
  return { seq: lock.seq, totals, entityKinds: counts, pmids: Object.keys(git.paperResults).length, fingerprints: actual };
}

async function main() {
  const { positionals, values } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, options: {
    config: { type: "string" }, "convex-url": { type: "string" }, "allow-remote": { type: "boolean" },
    seq: { type: "string" }, dir: { type: "string" }, out: { type: "string" },
    "write-lock": { type: "boolean" }, force: { type: "boolean" },
  } });
  const [cmd] = positionals;
  if (positionals.length !== 1 || !["plan", "promote-all", "materialize", "verify-parity"].includes(cmd)) {
    throw Error("Expected plan | promote-all | materialize [--convex-url URL] [--config FILE] [--seq N] [--out DIR] [--write-lock] [--force] | verify-parity --dir DIR");
  }
  if (cmd === "verify-parity") {
    if (!values.dir) throw Error("Missing --dir");
    return verifyParity(resolve(values.dir));
  }
  if (cmd === "plan") {
    // Read-only dry run against the live heads as stored (not a Git-derived rebuild of the pinned edition): per-kind puts and
    // retires, with the keys. Run it before promote-all; a plan larger than the intended change means a writer stored rows in
    // an order or shape the rebuild does not reproduce (Edition 48: 62 paper entities with only their key order changed).
    const cfg = loadConfig(values.config);
    const client = createRpcClient(cfg.site, cfg.token, "/evidence", { allowRemote: values["allow-remote"] });
    const { tip, dirty } = await planPromotion(client, rowsFromGit(await gitCorpus()));
    const byKind: Record<string, { puts: string[]; retires: string[] }> = {};
    for (const row of dirty) (byKind[row.kind] ??= { puts: [], retires: [] })[row.op === "put" ? "puts" : "retires"].push(row.key);
    return { tip, changes: dirty.length, byKind: Object.fromEntries(Object.entries(byKind).map(([k, v]) => [k, { puts: v.puts.length, retires: v.retires.length, keys: [...v.puts, ...v.retires].slice(0, 80) }])) };
  }
  if (cmd === "promote-all") {
    assertRevisionRuntime("promote-all");
    const cfg = loadConfig(values.config);
    const client = createRpcClient(cfg.site, cfg.token, "/evidence", { allowRemote: values["allow-remote"] });
    return promoteAll(client);
  }
  const seq = values.seq === undefined ? undefined : Number(values.seq);
  if (seq !== undefined && (!Number.isSafeInteger(seq) || seq < 1)) throw Error("Invalid sequence");
  const client = values.config
    ? (() => {
        const cfg = loadConfig(values.config);
        return createRpcClient(cfg.site, cfg.token, "/evidence", { allowRemote: values["allow-remote"] });
      })()
    : createPublicQueryClient(
        values["convex-url"] ?? process.env.ONCO_CONVEX_URL ?? DEFAULT_PUBLIC_CONVEX_URL,
        "publicExport",
      );
  return materialize(client, seq, values.out, Boolean(values["write-lock"]), Boolean(values.force));
}

if (isEntryPoint(import.meta)) main().then(result => console.log(JSON.stringify(result, null, 2))).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
