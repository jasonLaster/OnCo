/**
 * Promote reviewed `onco-pool-bundle-v1` files (src/lib/pool-bundle.ts) to Convex.
 *
 *   npx tsx packages/convex-mirror/src/pool-promote.ts --bundle src/data/pool-bundles/pool-901.json [--bundle ...]
 *       Dry run (the default). Validates the bundles against the pinned edition, builds the exact changeset rows
 *       `edition-cutover.ts` would write, and prints row counts by kind. It never contacts Convex.
 *   ... --apply [--config FILE] [--allow-remote]
 *       Stages and promotes the evidence rows through the evidence endpoint (`--as stage`, then `--as promote`
 *       tokens), upserts `paperResultReviews` through the mirror endpoint, and prints the lock-bump commands.
 *
 * Rows are built against the verified edition in `.convex-edition/` and keep its conventions: an entity row carries
 * `_editionOrder` over the entity and its attached results, a slice row carries it over the whole slice, a binding is
 * keyed by its result and a consumer by tool#card. A paper whose results change gets its entity row again, because its
 * field order covers them.
 */
import { createHash, randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { convexEditionBase, type Edition } from "../../../src/lib/convex-edition";
import {
  applyPoolBundles, BUNDLE_COLLECTIONS, countReviewDecisions, loadPoolBundles, memberKey, paperPmid, resultId, resultSha256,
  type BundleCollection, type LoadedBundle,
} from "../../../src/lib/pool-bundle";
import { canonical } from "../convex/lib/canonical.js";
import { contentResultKeys, ORDINAL_MARK } from "./result-key";
import type { RpcClient } from "./client";
import type { LiveHead } from "./evidence";
import { COLLECTIONS } from "../convex/lib/collections.js";
import { fieldOrder, sliceEvidenceBody } from "./edition-cutover";
import { assertRevisionRuntime, isEntryPoint } from "./revision-runtime";

export type PromoteRow =
  | { kind: string; key: string; op: "put"; ordinal: number; group?: string; graphId?: string; json: string; expectedHeadRev?: string | null }
  | { kind: string; key: string; op: "retire"; expectedHeadRev?: string | null };
export type ReviewUpsert = { pmid: string; decisionCount: number; sha256: string; payloadJson: string };
/**
 * What the placement assumed about the store. For each key the plan writes that the pinned edition already has: its position,
 * canonical revision, group and graph id. For each scope the plan writes into (one paper's results; every collection of a slice
 * it rewrites, because the slice's recorded field order covers all of them): the edition's whole membership, each member with
 * its position and canonical revision. An owner row's `_editionOrder` is computed from its members' bodies, so a member whose
 * body changed since the edition makes the order the plan would write stale.
 */
export type Seen = { ordinal: number; rev: string; group?: string; graphId?: string };
export type Assumed = {
  rows: Record<string, Seen>;
  /** Set when the plan retires entities: how many the edition held. Filling a freed ordinal is only right against that many. */
  entities?: number;
  scopes: { kind: string; group: string; keys: Record<string, { ordinal: number; rev: string }> }[];
};
export type Promotion = {
  bundles: { file: string; pool: string; wave: string }[];
  rows: PromoteRow[];
  reviews: ReviewUpsert[];
  counts: Record<string, number>;
  problems: string[];
  /** What the pinned edition held at the places this plan writes to: the placement's assumptions, checked against the live store. */
  assumed?: Assumed;
};

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
const MAX_BODY = 512 * 1024; // as edition-cutover
const MAX_REVIEW = 750_000; // as the retired site-sync-reasoning

type Spec = { upserted: Set<string>; retired: Set<string>; moved: Set<string>; touched: Set<string>; slices: Set<string>; written: Map<string, Set<string>> };
function specOf(bundles: LoadedBundle[]): Spec {
  const written = new Map<string, Set<string>>();
  for (const b of bundles) for (const [name, collections] of Object.entries(b.graphSlices ?? {}))
    for (const [collection, members] of Object.entries(collections) as [BundleCollection, unknown[]][])
      for (const m of members) {
        const keys = written.get(name + "\t" + collection) ?? new Set<string>();
        keys.add(memberKey(collection, m)!);
        written.set(name + "\t" + collection, keys);
      }
  return {
    upserted: new Set(bundles.flatMap(b => (b.entities ?? []).map(e => e.id))),
    retired: new Set(bundles.flatMap(b => b.retireEntities ?? [])),
    moved: new Set(),
    touched: new Set(bundles.flatMap(b => [...Object.keys(b.paperResults ?? {}), ...Object.keys(b.paperResultUpdates ?? {})])),
    slices: new Set(bundles.flatMap(b => Object.keys(b.graphSlices ?? {}))),
    written,
  };
}

/**
 * The rows the bundles write, as `edition` would hold them. With the merged edition these are the plan's rows. With the
 * pinned edition (`pinned`) they are the rows the plan supersedes, as the pinned edition had them: a key the edition does not
 * have is skipped, and a result is read from the edition, not from the bundle.
 */
function buildRows(ed: Edition, bundles: LoadedBundle[], spec: Spec, pinned: boolean, updatedResults: Map<string, number[]>) {
  const problems: string[] = [];
  const rows: PromoteRow[] = [];
  const seen = new Set<string>();
  const add = (kind: string, key: string, ordinal: number, value: unknown, group?: string, graphId?: string) => {
    const id = kind + "\t" + key;
    if (!key || /[\t\n]/.test(key) || seen.has(id)) return problems.push("Invalid or duplicate key " + id);
    seen.add(id);
    const json = canonical(JSON.parse(JSON.stringify(value)));
    if (Buffer.byteLength(json) > MAX_BODY) return problems.push("Oversize body " + id);
    rows.push({ kind, key, op: "put", ordinal, ...(group !== undefined && { group }), ...(graphId !== undefined && { graphId }), json });
  };
  const retire = (kind: string, key: string) => {
    const id = kind + "\t" + key;
    if (!key || /[\t\n]/.test(key) || seen.has(id)) return problems.push("Invalid or duplicate key " + id);
    seen.add(id);
    rows.push({ kind, key, op: "retire" });
  };

  // Entities: those the bundles write, papers whose attached results they change, those a retirement moved into the
  // freed ordinal, and (when pinned) the retired entities themselves.
  const papers = new Set<string>();
  ed.entities.forEach((e, i) => {
    const pmid = e.kind === "paper" ? paperPmid(e) : undefined;
    if (pmid) papers.add(pmid);
    if (!spec.upserted.has(e.id) && !(pmid && spec.touched.has(pmid)) && !spec.moved.has(e.id) && !(pinned && spec.retired.has(e.id))) return;
    const body: Record<string, unknown> = { ...e };
    let attached: unknown = [];
    if (e.kind === "paper") {
      attached = (pmid && ed.paperResults[pmid]) || [];
      delete body.reportedResults;
    }
    add("entity", e.id, i, { ...body, _editionOrder: fieldOrder([body, attached]) }, e.kind, e.id);
  });
  if (!pinned) {
    for (const id of spec.retired) retire("entity", id);
    for (const pmid of spec.touched) if (!papers.has(pmid)) problems.push(`Results for PMID ${pmid} have no paper entity in the edition or the bundles`);
  }

  // Named results.
  for (const b of bundles) for (const [pmid, results] of Object.entries(b.paperResults ?? {})) {
    const all = ed.paperResults[pmid] ?? [];
    for (const r of results) {
      const id = resultId(r)!;
      const at = all.findIndex(x => resultId(x) === id);
      if (pinned && at < 0) continue;
      add("paper-result", `${pmid}/${id}`, at, pinned ? all[at] : r, pmid, id);
    }
  }

  // In-place updates to id-less results, keyed by their content-ID key.
  for (const [pmid, indices] of updatedResults) {
    const all = ed.paperResults[pmid] ?? [];
    const keys = contentResultKeys(pmid, all as readonly Record<string, unknown>[]);
    for (const at of indices) {
      add("paper-result", keys[at], at, all[at], pmid, undefined);
    }
  }

  // Slices: the slice row again (its order covers every member) and a row for each member a bundle writes.
  const sliceAt = new Map(ed.graph.slices.map(([name], i) => [name, i] as const));
  for (const name of spec.slices) {
    const i = sliceAt.get(name);
    if (i === undefined) { if (!pinned) problems.push("Unknown slice " + name); continue; }
    const slice = ed.graph.slices[i][1];
    add("slice", name, i, sliceEvidenceBody(slice));
    for (const collection of Object.keys(BUNDLE_COLLECTIONS) as BundleCollection[]) {
      const keys = spec.written.get(name + "\t" + collection);
      if (!keys) continue;
      const target = BUNDLE_COLLECTIONS[collection];
      const kind = COLLECTIONS[target as keyof typeof COLLECTIONS];
      (slice[target] ?? []).forEach((m, j) => {
        const key = memberKey(collection, m)!;
        if (!keys.has(key)) return;
        const id = kind === "consumer" ? undefined : key;
        add(kind, name + "/" + key, j, m, name, id);
      });
    }
  }
  return { rows, problems };
}

const revOf = (value: unknown) => sha256(canonical(JSON.parse(JSON.stringify(value))));

/**
 * Every row of one scope as the pinned edition holds it, keyed as the store keys it: a paper's results by their whole ordered list
 * (named by id, unnamed by content, repeated identities numbered), or the members of one slice collection kind.
 */
function membersOf(ed: Edition, kind: string, group: string) {
  const at: Record<string, { ordinal: number; rev: string }> = {};
  if (kind === "paper-result") {
    const results = ed.paperResults[group] ?? [];
    const keys = contentResultKeys(group, results as readonly Record<string, unknown>[]);
    results.forEach((r, i) => { at[keys[i]] = { ordinal: i, rev: revOf(r) }; });
  } else {
    const slice = ed.graph.slices.find(([name]) => name === group)?.[1];
    for (const target of Object.keys(COLLECTIONS) as (keyof typeof COLLECTIONS)[]) {
      if (COLLECTIONS[target] !== kind) continue;
      (slice?.[target] ?? []).forEach((m, j) => { at[`${group}/${memberKey(target, m)}`] = { ordinal: j, rev: revOf(m) }; });
    }
  }
  return at;
}

/** Every place the edition as it would be still names a retired entity: a whole string value equal to its id. */
function danglingReferences(ed: Edition, retired: Set<string>): string[] {
  if (!retired.size) return [];
  const found = new Set<string>();
  const walk = (value: unknown, where: string) => {
    if (typeof value === "string") { if (retired.has(value)) found.add(`Retired entity ${value} is still named by ${where}`); return; }
    if (value && typeof value === "object") for (const v of Object.values(value)) walk(v, where);
  };
  for (const e of ed.entities) walk(e, `entity ${e.id}`);
  for (const [pmid, results] of Object.entries(ed.paperResults)) walk(results, `results of PMID ${pmid}`);
  for (const [name, slice] of ed.graph.slices) walk(slice, `slice ${name}`);
  walk(ed.graph.cohortProtocols, "cohort protocols");
  return [...found];
}

/** The changeset rows and site-table payloads a set of bundles adds to an edition. Pure: no network, no disk. */
export function planPromotion(base: Edition, bundles: LoadedBundle[]): Promotion {
  const spec = specOf(bundles);
  const preProblems: string[] = [];
  const baseById = new Map(base.entities.map(e => [e.id, e] as const));

  for (const id of spec.retired) {
    if (spec.upserted.has(id)) preProblems.push(`Entity ${id} is both upserted and retired across bundles`);
    const existing = baseById.get(id);
    if (!existing) { preProblems.push(`Cannot retire missing entity ${id}`); continue; }
    if (existing.kind === "paper") {
      const pmid = paperPmid(existing);
      if (pmid && (base.paperResults[pmid]?.length ?? 0) > 0) {
        preProblems.push(`Cannot retire paper ${id} while it still has paperResults for PMID ${pmid}`);
      }
    }
  }

  // Resolve in-place id-less result updates against the pinned edition and verify each matches uniquely and keeps its content key.
  const updatedResults = new Map<string, number[]>();
  const workingResults = new Map<string, unknown[]>();
  for (const b of bundles) for (const [pmid, updates] of Object.entries(b.paperResultUpdates ?? {})) {
    let current = workingResults.get(pmid);
    if (!current) { current = (base.paperResults[pmid] ?? []).slice(); workingResults.set(pmid, current); }
    const indices = updatedResults.get(pmid) ?? [];
    for (const { matchSha256, result } of updates) {
      const matches: number[] = [];
      for (let i = 0; i < current.length; i++) if (resultSha256(current[i]) === matchSha256) matches.push(i);
      if (matches.length === 0) { preProblems.push(`paperResultUpdates.${pmid}: no row matches sha256 ${matchSha256}`); continue; }
      if (matches.length > 1) { preProblems.push(`paperResultUpdates.${pmid}: ambiguous sha256 ${matchSha256} (matched rows ${matches.join(", ")})`); continue; }
      const existingId = resultId(current[matches[0]]);
      if (existingId) { preProblems.push(`paperResultUpdates.${pmid}: matched row at index ${matches[0]} has id ${existingId}; use paperResults instead`); continue; }
      current[matches[0]] = result;
      if (!indices.includes(matches[0])) indices.push(matches[0]);
    }
    if (indices.length) updatedResults.set(pmid, indices);
  }
  for (const [pmid, indices] of updatedResults) {
    const baseKeys = contentResultKeys(pmid, (base.paperResults[pmid] ?? []) as readonly Record<string, unknown>[]);
    const nextKeys = contentResultKeys(pmid, (workingResults.get(pmid) ?? []) as readonly Record<string, unknown>[]);
    for (const at of indices) {
      if (nextKeys[at] !== baseKeys[at]) {
        preProblems.push(`paperResultUpdates.${pmid}[${at}]: update changed content key from ${baseKeys[at]} to ${nextKeys[at]}`);
      }
    }
  }
  if (preProblems.length) {
    return { bundles: bundles.map(({ file, pool, wave }) => ({ file, pool, wave })), rows: [], reviews: [], counts: {}, problems: preProblems };
  }

  const merged = applyPoolBundles(base, bundles);
  if (spec.retired.size) {
    const at = new Map(merged.entities.map((e, i) => [e.id, i] as const));
    base.entities.forEach((e, i) => { if (at.has(e.id) && at.get(e.id) !== i) spec.moved.add(e.id); });
  }
  const { rows, problems } = buildRows(merged, bundles, spec, false, updatedResults);
  problems.push(...danglingReferences(merged, spec.retired));

  // A result id is global: two papers cannot both name one (the graph reader throws), so reserve each name across the plan.
  const owner = new Map<string, string>();
  for (const r of rows) if (r.op === "put" && r.kind === "paper-result" && r.graphId !== undefined) {
    const other = owner.get(r.graphId);
    if (other !== undefined && other !== r.key) problems.push(`Result id ${r.graphId} is written to two papers (${other} and ${r.key})`);
    owner.set(r.graphId, r.key);
  }

  // What the placement assumed: the pinned edition's version of every row the plan writes (position, revision, group, graph id),
  // and its whole membership of every scope the plan writes into. A rewritten slice's order covers all of its collections.
  const was = buildRows(base, bundles, spec, true, updatedResults).rows;
  const assumed: Assumed = { rows: {}, scopes: [], ...(spec.retired.size > 0 && { entities: base.entities.length }) };
  for (const r of was) if (r.op === "put") assumed.rows[r.kind + "\t" + r.key] = { ordinal: r.ordinal, rev: sha256(r.json), group: r.group, graphId: r.graphId };
  const scopes = new Set<string>();
  const scope = (kind: string, group: string) => {
    if (scopes.has(kind + "\t" + group)) return;
    scopes.add(kind + "\t" + group);
    assumed.scopes.push({ kind, group, keys: membersOf(base, kind, group) });
  };
  for (const r of rows) if (r.op === "put" && r.kind === "paper-result" && r.group !== undefined) scope(r.kind, r.group);
  // A paper's entity row records the field order of every result attached to it, so rewriting it covers those results even when the
  // bundle writes none: an entity-only bundle compares them too.
  const pmidOf = new Map(merged.entities.map(e => [e.id, e.kind === "paper" ? paperPmid(e) : undefined] as const));
  for (const r of rows) {
    const pmid = r.op === "put" && r.kind === "entity" ? pmidOf.get(r.key) : undefined;
    if (pmid && ((merged.paperResults[pmid]?.length ?? 0) > 0 || (base.paperResults[pmid]?.length ?? 0) > 0)) scope("paper-result", pmid);
  }
  for (const name of spec.slices) for (const kind of new Set(Object.values(COLLECTIONS))) scope(kind, name);

  // Reviews, in the site table's own row shape.
  const reviews: ReviewUpsert[] = [];
  for (const b of bundles) for (const [pmid, review] of Object.entries(b.paperResultReviews ?? {})) {
    const decisionCount = countReviewDecisions(review);
    const payloadJson = JSON.stringify(review);
    if (Buffer.byteLength(payloadJson) >= MAX_REVIEW) { problems.push(`paperResultReviews:${pmid} is too large`); continue; }
    const row = { pmid, decisionCount, sha256: sha256(JSON.stringify({ pmid, decisionCount, payloadJson })), payloadJson };
    const old = reviews.findIndex(r => r.pmid === pmid);
    if (old >= 0) reviews[old] = row; else reviews.push(row);
  }

  const counts: Record<string, number> = {};
  for (const r of rows) {
    const bucket = r.op === "retire" ? `${r.kind}:retire` : r.kind;
    counts[bucket] = (counts[bucket] ?? 0) + 1;
  }
  if (reviews.length) counts.paperResultReviews = reviews.length;
  return { bundles: bundles.map(({ file, pool, wave }) => ({ file, pool, wave })), rows, reviews, counts, problems, assumed };
}

/** The kinds `placementRefusal` reads: the plan's own, and every collection kind of a slice it rewrites. */
export const kindsRead = (plan: Pick<Promotion, "rows" | "assumed">) =>
  new Set([...plan.rows.map(r => r.kind), ...(plan.assumed?.scopes.map(s => s.kind) ?? [])]);

/**
 * Whether the live store still holds what the placement assumed, for the papers (and slices) the plan writes to and nothing
 * else. Placement is by position, taken from the pinned edition, and a revision check on a head the plan never saw says
 * nothing about a position another writer has since taken. So, for each scope the plan writes into (one paper's results, every
 * collection of a rewritten slice), the live rows other than the plan's own must be exactly the pinned edition's: same count,
 * same positions, same revisions (an owner's recorded field order is computed from its members, so a member that changed makes it
 * stale). For each key the plan writes, the live head must be what the edition had (position, revision, group, graph id), or
 * absent if the edition had none. No other paper may hold a result id the plan writes, whether live or elsewhere in the plan. For
 * the lists whose positions run across the kind (entities, slices) no other live row may hold a position the plan takes. Rows of
 * papers the plan does not touch are not looked at, except for those ids. Returns what moved, or undefined.
 */
export function placementRefusal(plan: Pick<Promotion, "rows" | "assumed">, live: Map<string, Map<string, LiveHead>>): string | undefined {
  const { rows, assumed } = plan;
  if (!assumed) return "the plan does not say which edition it was placed against";
  const writing = new Set(rows.map(r => r.kind + "\t" + r.key));
  for (const scope of assumed.scopes) {
    const what = scope.kind === "paper-result" ? `paper ${scope.group}` : `${scope.kind} rows of slice ${scope.group}`;
    const others = [...(live.get(scope.kind)?.values() ?? [])].filter(h => h.group === scope.group && !writing.has(scope.kind + "\t" + h.key));
    if (scope.kind === "paper-result" && others.some(h => h.key.startsWith(`${scope.group}/${ORDINAL_MARK}`)))
      return `${what} still holds legacy position-keyed (@N) rows, which a bundle cannot be placed against; rekey it with an edition-aware writer first`;
    const expected = Object.entries(scope.keys).filter(([key]) => !writing.has(scope.kind + "\t" + key));
    if (others.length !== expected.length) return `${what} moved since the pinned edition (${others.length} other rows live, the edition had ${expected.length})`;
    for (const [key, was] of expected) {
      const head = live.get(scope.kind)?.get(key);
      if (!head || head.group !== scope.group || head.ordinal !== was.ordinal || head.rev !== was.rev)
        return `${what} moved since the pinned edition (${key} ${head ? "was changed or moved" : "is not live"}; the edition had it at ${was.ordinal})`;
    }
  }
  if (assumed.entities !== undefined && (live.get("entity")?.size ?? 0) !== assumed.entities)
    return `entities moved since the pinned edition (${live.get("entity")?.size ?? 0} live, the edition had ${assumed.entities}), so a retirement would leave an ordinal gap`;
  // A position is free when this plan retires its holder or moves it elsewhere; the holder's own head is checked below.
  const vacating = new Set(rows.filter(r => r.op === "retire" || (assumed.rows[r.kind + "\t" + r.key]?.ordinal ?? r.ordinal) !== r.ordinal)
    .map(r => r.kind + "\t" + r.key));
  const taken = new Map<string, Map<number, string>>();
  for (const kind of ["entity", "slice"]) {
    const byOrdinal = new Map<number, string>();
    for (const h of live.get(kind)?.values() ?? []) if (h.ordinal !== undefined) byOrdinal.set(h.ordinal, h.key);
    taken.set(kind, byOrdinal);
  }
  // A result id names one result in the whole graph; ids are scoped by kind, so a binding may still refer to its result.
  const named = new Map<string, string>();
  for (const h of live.get("paper-result")?.values() ?? []) if (h.graphId !== undefined) named.set(h.graphId, h.key);
  const planned = new Map<string, string>();
  for (const row of rows) {
    const head = live.get(row.kind)?.get(row.key);
    const was = assumed.rows[row.kind + "\t" + row.key];
    const what = row.op === "put" && row.kind === "paper-result" ? `paper ${row.group}` : `${row.kind} ${row.key}`;
    if (row.op === "retire") {
      if (!was) return `${what} cannot be retired without a pinned edition head`;
      if (!head || head.ordinal !== was.ordinal || head.rev !== was.rev || (head.group ?? undefined) !== (was.group ?? undefined) || (head.graphId ?? undefined) !== (was.graphId ?? undefined))
        return `${what} moved since the pinned edition (${row.key} ${head ? "was changed or moved" : "is no longer live"})`;
      continue;
    }
    if (!was && head) return `${what} moved since the pinned edition (${row.key} is now live, and the edition did not have it)`;
    if (was && (!head || head.ordinal !== was.ordinal || head.rev !== was.rev || (head.group ?? undefined) !== (was.group ?? undefined) || (head.graphId ?? undefined) !== (was.graphId ?? undefined)))
      return `${what} moved since the pinned edition (${row.key} ${head ? "was changed or moved" : "is no longer live"})`;
    const holder = taken.get(row.kind)?.get(row.ordinal);
    if (holder !== undefined && holder !== row.key && !vacating.has(row.kind + "\t" + holder)) return `${what} moved since the pinned edition (${holder} holds position ${row.ordinal}, which the plan takes)`;
    if (row.kind === "paper-result" && row.graphId !== undefined) {
      const used = named.get(row.graphId) ?? planned.get(row.graphId);
      if (used !== undefined && used !== row.key) return `result id ${row.graphId} is already used by ${used}; the plan writes it at ${row.key}, and a result id names one result in the whole graph`;
      planned.set(row.graphId, row.key);
    }
  }
  return undefined;
}

/**
 * What to do after an apply, for the author. Evidence advice only when an evidence promotion advanced the sequence; site
 * advice only when review rows were written.
 */
export function followUp(applied: Record<string, unknown>) {
  const lines: string[] = [];
  if (typeof applied.promotedSeq === "number") lines.push(
    `Evidence promoted at sequence ${applied.promotedSeq} (changeset ${String(applied.changeset)}). It is live and not published. Another bundle on a different paper can be applied now; ` +
    "one on the same paper must be placed against an edition that already holds this one. Cutting and publishing an edition is an operator step (docs/convex/OPERATIONS.md, Applying a pool bundle).");
  if (applied.reviews) lines.push("Bump the site lock: npx tsx packages/convex-mirror/src/site-materialize.ts materialize --write-lock");
  lines.push("Then remove the promoted bundle from ONCO_POOL_OVERLAY and run npm run validate on Modal.");
  return lines;
}

/**
 * The evidence half of `apply`, against any pair of scoped clients: read once at rest, check the placement against the live
 * papers it writes to, stage bound to the sequence read, and promote. A promotion that lands after the read changes the
 * sequence, and the server refuses to promote a changeset bound to a sequence the store has left, whatever else is true.
 */
export async function promoteRows(plan: Promotion, stager: RpcClient, promoter: RpcClient, schemaGitSha: string) {
  const { fetchLiveHeads, stage, promote, planOnBasis, confirmBasis } = await import("./evidence");
  const result: Record<string, unknown> = {};
  if (!plan.assumed) throw Error("Refusing to promote the bundle: the plan does not say which edition it was placed against. Plan again with pool-promote.ts. No evidence rows were applied and no changeset was opened.");
  // Compare with the live heads as edition-cutover does: skip an identical row, guard the rest with its head. The heads are
  // read from a store at rest and the changeset names the sequence they were read at, so a promotion or a rollback between
  // planning and applying makes promotion refuse instead of landing a plan the store has moved past (a revision check says
  // nothing about a key that moved, and a bundle appends to papers by position).
  const { value: dirty, basis } = await planOnBasis(stager, async () => {
    const live = new Map<string, Awaited<ReturnType<typeof fetchLiveHeads>>>();
    for (const kind of kindsRead(plan)) live.set(kind, await fetchLiveHeads(stager, kind));
    // The placement (positions, merged bodies) came from the pinned edition, before any read of the store. It holds only if the
    // live papers the plan writes to are what that edition held. Papers it does not write to may have moved: that is no reason to refuse.
    const moved = placementRefusal(plan, live);
    if (moved) throw Error(`Refusing to promote the bundle: ${moved}; re-materialize and replan. No evidence rows were applied and no changeset was opened.`);
    return plan.rows.flatMap(row => {
      const old = live.get(row.kind)!.get(row.key);
      if (row.op === "retire") {
        if (!old) return [];
        return [{ kind: row.kind, key: row.key, op: "retire" as const, expectedHeadRev: old.rev }];
      }
      if (old && old.rev === sha256(row.json) && old.group === row.group && old.ordinal === row.ordinal && old.graphId === row.graphId) return [];
      return [{ ...row, expectedHeadRev: old?.rev ?? null }];
    });
  });
  const changeset = poolChangesetKey(plan.bundles.map(b => b.pool));
  result.changeset = changeset;
  result.unchangedRows = plan.rows.length - dirty.length;
  result.expectedSeq = basis.seq;
  if (dirty.length) {
    // From here no evidence row of this bundle is applied by a refusal, but a record of the changeset can remain under `changeset`.
    // Say which: none (refused before `open`), open (refused while staging), sealed (staged, not promoted, or blocked behind another
    // promotion) or conflicted. The deployment is asked, because `stage` can refuse before it opens anything.
    const record = async () => {
      const receipt = await stager<{ state?: string } | null>("changeset", { key: changeset }).catch(() => undefined);
      if (receipt === undefined) return "a record may remain";
      return receipt === null ? "no record was opened" : `the record is ${receipt.state}`;
    };
    const fail = (what: string) => async (error: unknown) => {
      throw Error(`${what}: ${error instanceof Error ? error.message : String(error)} (changeset key ${changeset}: ${await record()}; no evidence rows applied by this bundle)`);
    };
    const staged = await stage(stager, { key: changeset, author: "pool-promote", schemaGitSha, rows: dirty, expectedSeq: basis.seq })
      .catch(fail("Refused while staging"));
    if (!staged.ok) throw Error(`Refused while staging: ${JSON.stringify((staged as { refused?: unknown }).refused ?? staged).slice(0, 800)} (changeset key ${changeset}: ${await record()}; no evidence rows applied by this bundle)`);
    // The pointer is part of what the plan was read on: an administrator's rollback since then is not promoted over.
    await confirmBasis(promoter, basis, "promote the bundle").catch(fail("Not promoted"));
    // Keep each promote mutation within Convex's per-transaction read/write limits for bundles with large entity bodies.
    const promoted = await promote(promoter, changeset, 250);
    if (promoted.blockedBy) throw Error(`Promotion blocked by ${JSON.stringify(promoted.blockedBy)}: the bundle is waiting, not conflicted (changeset key ${changeset}: the record is sealed; no evidence rows applied by this bundle yet). Retry the promote command for this key after that promotion finishes.`);
    // Not ok is the server's conflict (the sequence moved, or a head did): no row was applied, and the conflicted record remains.
    if (!promoted.ok) throw Error(`Promotion conflicted: ${JSON.stringify(promoted).slice(0, 500)} (changeset key ${changeset}: the record is conflicted; no evidence rows applied by this bundle)`);
    if (!promoted.done) throw Error(`Promotion not complete: ${JSON.stringify(promoted).slice(0, 500)} (changeset key ${changeset}: resume it with the promote command before anything else is promoted)`);
    result.promotedSeq = promoted.seq;
  }
  return result;
}

/**
 * `cs-edition-<milliseconds>-pool-<pools>-<8 hex>`, inside the server's key grammar (`cs-` and at most 96 of lowercase letters,
 * digits, dots and hyphens, 99 in all). The edition readers (`publicExport:provenance` and `edition-cutover`'s provenance) take an
 * edition's source commit and cut time from the changeset that created its rows, and recognise a changeset only by the
 * `cs-edition-<milliseconds>-` prefix: with this shape an edition cut at a pool sequence can be materialized, its source commit
 * the changeset's `schemaGitSha` and its time the milliseconds here. The word `pool` cannot begin a UUID (`p` is not a hex digit),
 * so `edition-cutover` tells a pool changeset from one of its own and never resumes it. Only the pool portion is sanitized and
 * shortened, so the whole prefix, timestamp and suffix always fit.
 */
export function poolChangesetKey(pools: string[], now = Date.now(), id: string = randomUUID()) {
  const head = `cs-edition-${now}-pool-`;
  const tail = `-${id.replace(/[^0-9a-f]/g, "").slice(0, 8)}`;
  const room = 99 - head.length - tail.length;
  const middle = pools.join("-").toLowerCase().replace(/[^a-z0-9.-]/g, "-").replace(/-+/g, "-").slice(0, room).replace(/^-+|-+$/g, "") || "x";
  return head + middle + tail;
}

export async function apply(plan: Promotion, opts: { config?: string; allowRemote?: boolean }) {
  // Entity and slice rows store `_editionOrder`, whose bytes depend on the runtime's zlib: refuse before any credential is read.
  if (plan.rows.some(r => r.op === "put" && (r.kind === "entity" || r.kind === "slice"))) assertRevisionRuntime("pool-promote --apply");
  const { config, evidenceClient, head } = await import("./evidence-cli");
  const { byteBatches, createRpcClient, loadConfig } = await import("./client");
  const result: Record<string, unknown> = {};
  // The mirror config is checked before any evidence is promoted, so a mixed run cannot promote and then fail to write its reviews;
  // the evidence clients are made only for a run that writes evidence, so mirror-only credentials suffice for reviews alone.
  const cfg = plan.reviews.length ? loadConfig(opts.config) : undefined;
  if (plan.rows.length) {
    const saved = config(opts.config);
    const stager = evidenceClient(saved, "stage", opts.allowRemote);
    const promoter = evidenceClient(saved, "promote", opts.allowRemote);
    Object.assign(result, await promoteRows(plan, stager, promoter, head()));
  }
  if (cfg) {
    const rpc = createRpcClient(cfg.site, cfg.token, "/mirror", { allowRemote: opts.allowRemote });
    const totals = { inserted: 0, updated: 0, unchanged: 0 };
    for (const rows of byteBatches(plan.reviews, 100, 2 * 1024 * 1024)) {
      const r = await rpc<typeof totals>("siteUpsertBatch", { table: "paperResultReviews", rows });
      for (const k of Object.keys(totals) as (keyof typeof totals)[]) totals[k] += r[k];
    }
    result.reviews = totals;
  }
  return result;
}

async function main() {
  const { values } = parseArgs({ args: process.argv.slice(2), options: {
    bundle: { type: "string", multiple: true }, "dry-run": { type: "boolean" }, apply: { type: "boolean" },
    config: { type: "string" }, "allow-remote": { type: "boolean" },
  } });
  if (!values.bundle?.length) throw Error("Usage: pool-promote.ts --bundle FILE [--bundle FILE...] [--dry-run | --apply [--config FILE] [--allow-remote]]");
  if (values.apply && values["dry-run"]) throw Error("Choose --dry-run or --apply");
  const base = convexEditionBase();
  if (!base) throw Error("The Convex edition is unavailable (ONCO_CONTENT_SOURCE=git). Run: bun run convex:materialize");
  const plan = planPromotion(base, loadPoolBundles(values.bundle));
  const summary = { mode: values.apply ? "apply" : "dry-run", bundles: plan.bundles, rows: plan.rows.length, counts: plan.counts, errors: plan.problems };
  if (plan.problems.length) { console.error(JSON.stringify(summary, null, 2)); return 1; }
  if (!values.apply) { console.log(JSON.stringify(summary, null, 2)); return 0; }
  const applied = await apply(plan, { config: values.config, allowRemote: values["allow-remote"] });
  console.log(JSON.stringify({ ...summary, applied }, null, 2));
  console.log("\nNext:\n" + followUp(applied).map(l => "  " + l).join("\n"));
  return 0;
}

if (isEntryPoint(import.meta)) main().then(code => { process.exitCode = code; }).catch(error => { console.error(error); process.exitCode = 1; });
