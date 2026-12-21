// The deployment's own handlers (convex/changesets.js) run against an in-memory database, so what a plan relies on is
// enforced here the way promotion enforces it, not simulated. Two assembled plans made from one paper must not both land.
import { expect, test } from "bun:test";
import { get as changeset, group, heads, identities, live, open, revs, promote as promoteMutation, seal, stage as stageMutation } from "../convex/changesets.js";
import { bodies as editionBodies, edition as editionAt, kinds as editionKinds, page as editionPage, published as editionPublished, publish as publishEdition, record as recordEdition, tip as editionTip } from "../convex/editions.js";
import { provenance as editionProvenance } from "../convex/publicExport.js";
import { canonical } from "../convex/lib/canonical.js";
import { sha256Hex as sha, type RpcClient } from "./client";
import { confirmBasis, cutAndPublishEdition, planAssembled, planOnBasis, planPool, planShadowBound, promote, stage, withHeads, without, type Row } from "./evidence";
import { materialize, ownCut, promote as cutoverPromote, rowsFromGit, type Corpus } from "./edition-cutover";
import { loadEdition, type Edition } from "../../../src/lib/convex-edition";
import { followUp, placementRefusal, planPromotion, poolChangesetKey, promoteRows } from "./pool-promote";
import { poolRows, refuseAdditions } from "./evidence-cli";
import { contentId, contentResultKeys } from "./result-key";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// A body the deployment accepts (stage validates every paper result against its schema).
const pr = (endpoint: string, extra: Record<string, unknown> = {}) => ({
  kind: "observed-proportion",
  groupBasis: "single-group",
  population: "Study",
  endpoint,
  assessment: "At follow-up",
  groups: [{ group: "A", numerator: 3, denominator: 12 }],
  source: { section: "full-text", text: "Response | 3" },
  ...extra,
});

type Doc = Record<string, unknown> & { _id: string };
type Pred = (doc: Doc) => boolean;
const within = (op: string, have: unknown, want: unknown) => {
  const x = have as number | string, y = want as number | string;
  return op === "eq" ? x === y : op === "gt" ? x > y : op === "gte" ? x >= y : op === "lt" ? x < y : x <= y;
};
const ordered = (fields: string[] | undefined, a: Doc, b: Doc) => {
  for (const f of fields ?? []) {
    const x = a[f] as number | string, y = b[f] as number | string;
    if (x !== y) return x < y ? -1 : 1;
  }
  return Number(a.ordinal ?? 0) - Number(b.ordinal ?? 0);
};

// The order an index returns its rows in, for the indexes the edition readers page through.
const INDEX_ORDER: Record<string, string[]> = { by_kind_seq: ["kind", "createdSeq"], by_seq: ["seq"] };

class Query {
  private constraints: [string, string, unknown][] = [];
  private preds: Pred[] = [];
  private descending = false;
  private index = "";
  constructor(
    private readonly tables: Record<string, Doc[]>,
    private readonly table: string,
  ) {}
  withIndex(name: string, build: (q: Record<"eq" | "gt" | "gte" | "lt" | "lte", (field: string, value: unknown) => unknown>) => unknown) {
    this.index = name;
    const bounds: Record<string, (field: string, value: unknown) => unknown> = {};
    for (const op of ["eq", "gt", "gte", "lt", "lte"]) {
      bounds[op] = (field: string, value: unknown) => {
        this.constraints.push([op, field, value]);
        return bounds;
      };
    }
    build(bounds as never);
    return this;
  }
  filter(build: (q: { eq: (a: unknown, b: unknown) => Pred; field: (name: string) => (doc: Doc) => unknown }) => Pred) {
    const value = (x: unknown) => (typeof x === "function" ? (x as (doc: Doc) => unknown) : () => x);
    this.preds.push(build({ eq: (a, b) => doc => value(a)(doc) === value(b)(doc), field: name => doc => doc[name] }));
    return this;
  }
  order(direction: string) {
    this.descending = direction === "desc";
    return this;
  }
  private rows() {
    const found = (this.tables[this.table] ?? [])
      .filter(doc => this.constraints.every(([op, field, value]) => within(op, doc[field], value)) && this.preds.every(p => p(doc)))
      .sort((a, b) => ordered(INDEX_ORDER[this.index], a, b));
    return this.descending ? found.reverse() : found;
  }
  async unique() {
    const found = this.rows();
    if (found.length > 1) throw Error("Not unique");
    return found[0] ?? null;
  }
  async first() {
    return this.rows()[0] ?? null;
  }
  async collect() {
    return this.rows();
  }
  async take(n: number) {
    return this.rows().slice(0, n);
  }
  async paginate({ numItems, cursor }: { numItems: number; cursor: string | null }) {
    const all = this.rows();
    const start = Number(cursor ?? 0);
    const page = all.slice(start, start + numItems);
    return { page, isDone: start + numItems >= all.length, continueCursor: String(start + numItems) };
  }
}

function database() {
  const tables: Record<string, Doc[]> = {};
  let n = 0;
  const find = (table: string, id: string) => (tables[table] ?? []).find(doc => doc._id === id);
  return {
    tables,
    db: {
      query: (table: string) => new Query(tables, table),
      insert: async (table: string, doc: Record<string, unknown>) => {
        const id = `${table}:${++n}`;
        (tables[table] ??= []).push({ ...doc, _id: id });
        return id;
      },
      get: async (table: string, id: string) => find(table, id) ?? null,
      patch: async (table: string, id: string, fields: Record<string, unknown>) => {
        const doc = find(table, id)!;
        for (const [k, v] of Object.entries(fields)) {
          if (v === undefined) delete doc[k];
          else doc[k] = v;
        }
      },
      replace: async (table: string, id: string, next: Record<string, unknown>) => {
        const doc = find(table, id)!;
        for (const k of Object.keys(doc)) if (k !== "_id") delete doc[k];
        Object.assign(doc, next);
      },
    },
  };
}

type Handler = { _handler: (ctx: unknown, args: never) => unknown };
const handlers: Record<string, Handler> = {
  open, stage: stageMutation, seal, promote: promoteMutation, live, identities, changeset, heads, group, revs,
  // The edition readers and writers: what `cut`, `publish` and `materialize` call.
  tip: editionTip, kinds: editionKinds, page: editionPage, bodies: editionBodies, record: recordEdition, publish: publishEdition,
  published: editionPublished, edition: editionAt, provenance: editionProvenance,
} as unknown as Record<string, Handler>;

function deployment() {
  const store = database();
  const counter = () => store.tables.sequences?.find(c => c.name === "promotion");
  const client = (async (op: string, args: unknown) => {
    const handler = handlers[op];
    if (!handler) throw Error("Unexpected " + op);
    return handler._handler({ db: store.db }, args as never);
  }) as unknown as RpcClient;
  // A live head, as a promotion leaves it (body and head, no history).
  const seed = async (group: string, ordinal: number, key: string, body: Record<string, unknown>) => {
    const text = canonical(body);
    const rev = sha(text);
    if (!store.tables.bodies?.some(b => b.rev === rev)) await store.db.insert("bodies", { rev, json: text, bytes: text.length });
    const graphId = typeof body.id === "string" ? { graphId: body.id } : {};
    const revision = await store.db.insert("revisions", { kind: "paper-result", key, group, ordinal, op: "put", rev, bytes: text.length, createdSeq: 1, changeset: "seed", author: "seed", ...graphId });
    await store.db.insert("heads", { kind: "paper-result", key, group, ordinal, rev, seq: 1, revision, status: "live", ...graphId });
    if (!counter()) await store.db.insert("sequences", { name: "promotion", value: 1 });
  };
  // A live head of any kind whose body the test does not need.
  const seedHead = async (kind: string, key: string, group: string | undefined, ordinal: number, rev: string, graphId?: string) => {
    const extra = { ...(group !== undefined && { group }), ...(graphId !== undefined && { graphId }) };
    const revision = await store.db.insert("revisions", { kind, key, ordinal, op: "put", rev, bytes: 1, createdSeq: 1, changeset: "seed", author: "seed", ...extra });
    await store.db.insert("heads", { kind, key, ordinal, rev, seq: 1, revision, status: "live", ...extra });
    if (!counter()) await store.db.insert("sequences", { name: "promotion", value: 1 });
  };
  const liveOrdinals = (group: string) =>
    store.tables.heads.filter(h => h.group === group && h.status === "live").map(h => Number(h.ordinal)).sort((a, b) => a - b);
  return { client, seed, seedHead, store, liveOrdinals };
}

const row = (group: string, ordinal: number, body: Record<string, unknown>): Row => {
  const json = canonical(body);
  return { kind: "paper-result", key: contentResultKeys(group, [body])[0], op: "put", group, ordinal, json, rev: sha(json) };
};
const endpoints = ["OS", "PFS", "DFS"].map(endpoint => pr(endpoint));
async function paperAt(d: ReturnType<typeof deployment>, group: string) {
  for (const [i, body] of endpoints.entries()) await d.seed(group, i, row(group, i, body).key, body);
}
// Staged without the client's early refusal, so a stale plan reaches the deployment and its own check is what is tested.
// The early refusal has its own tests below.
const land = async (client: RpcClient, key: string, rows: Row[], expectedSeq: number) => {
  const staged = await stage(client, { key, author: "test", schemaGitSha: "s", rows, expectedSeq }, 100, 256 * 1024, false);
  if (!staged.ok) throw Error(JSON.stringify(staged.refused));
  return promote(client, key);
};
type Plan = Awaited<ReturnType<typeof planAssembled>>;
// What the deployment does with a plan that names no sequence. The client refuses to send one (tested below), so this goes
// around it: the server stays backward compatible, and the checks that follow are the client's.
const landUnbound = async (client: RpcClient, key: string, rows: Row[]) => {
  await client("open", { key, author: "test", schemaGitSha: "s" });
  await client("stage", { changeset: key, rows: rows.map(row => without(row, "rev")) });
  await client("seal", { changeset: key, rows: rows.length });
  return promote(client, key);
};
const landPlan = (client: RpcClient, key: string, plan: Plan, bound = true) =>
  bound ? land(client, key, plan.dirty as Row[], plan.expectedSeq) : landUnbound(client, key, plan.dirty as Row[]);

// B1 (rounds 4 and 5). A complete-paper import is bound to the promotion sequence its plan was read at. Row-level checks
// (a revision, the paper's tail) cannot hold the line: a key that moves, appears or vanishes since planning slips past
// them. The reviewer's three sequences, each from a paper that reads ABC at positions 0, 1, 2. Both plans are made before
// either lands. Unbound, the second leaves two heads at one position or a gap; bound, it conflicts and writes nothing.
const A = pr("OS"), B = pr("PFS"), C = pr("DFS"), D = pr("ORR"), X = pr("TTP");
const paper = (group: string, ...bodies: Record<string, unknown>[]) => bodies.map((body, i) => row(group, i, body));
const positions = (d: ReturnType<typeof deployment>) => d.liveOrdinals("9");
const unique = (list: number[]) => new Set(list).size === list.length;
const sequences: [string, Record<string, unknown>[], Record<string, unknown>[]][] = [
  // [name, the plan that lands first, the plan made at the same time that lands second]
  ["ABCD then XABC", [A, B, C, D], [X, A, B, C]],
  ["ABCD then AB", [A, B, C, D], [A, B]],
  ["BAC then XBC", [B, A, C], [X, B, C]],
];

for (const [name, firstBodies, secondBodies] of sequences) {
  test(`B1: from ABC, ${name}: the second plan conflicts and writes nothing`, async () => {
    const d = deployment();
    await paperAt(d, "9");
    const first = await planAssembled(d.client, paper("9", ...firstBodies));
    const second = await planAssembled(d.client, paper("9", ...secondBodies));
    expect(first.expectedSeq).toBe(second.expectedSeq);
    expect(await landPlan(d.client, "cs-first", first)).toMatchObject({ ok: true });
    const held = positions(d);
    expect(unique(held)).toBeTrue();
    const refused = await landPlan(d.client, "cs-second", second);
    expect(refused).toMatchObject({ ok: false, conflictCount: 1 });
    expect(refused.conflicts?.[0]).toMatchObject({ kind: "changeset", key: "cs-second", expected: String(second.expectedSeq) });
    // Nothing of the second plan was applied: the paper is exactly what the first plan left.
    expect(positions(d)).toEqual(held);
  });

  test(`B1: from ABC, ${name}: unbound, the deployment lets the second plan break the paper`, async () => {
    const d = deployment();
    await paperAt(d, "9");
    const first = await planAssembled(d.client, paper("9", ...firstBodies));
    const second = await planAssembled(d.client, paper("9", ...secondBodies));
    await landPlan(d.client, "cs-first", first, false);
    await landPlan(d.client, "cs-second", second, false);
    // A position held twice, or a gap where a row was: either way the paper is no longer positions 0..n-1 once each.
    const held = positions(d);
    expect(unique(held) && held.every((p, i) => p === i)).toBeFalse();
  });
}

test("B1: re-planning from the state that landed is the way forward, and any other promotion since planning conflicts", async () => {
  const d = deployment();
  await paperAt(d, "9");
  await paperAt(d, "10");
  const stale = await planAssembled(d.client, paper("9", A, B, C, D));
  // A promotion for another paper moves the sequence too: the token is coarse on purpose (writers are frozen at cutover).
  const other = await planAssembled(d.client, paper("10", A, B, C, X));
  expect(await landPlan(d.client, "cs-other", other)).toMatchObject({ ok: true });
  expect(await landPlan(d.client, "cs-stale", stale)).toMatchObject({ ok: false });
  const again = await planAssembled(d.client, paper("9", A, B, C, D));
  expect(again.expectedSeq).toBe(stale.expectedSeq + 1);
  expect(await landPlan(d.client, "cs-again", again)).toMatchObject({ ok: true });
  expect(positions(d)).toEqual([0, 1, 2, 3]);
  // The same changeset key cannot be reopened under another token.
  await expect(d.client("open", { key: "cs-again", author: "test", schemaGitSha: "s", expectedSeq: 99 })).rejects.toThrow(/other metadata/);
});

test("B1: a plan is refused while a promotion is in flight or when the graph moves while it is read", async () => {
  const d = deployment();
  await paperAt(d, "9");
  const counter = d.store.tables.sequences[0];
  counter.inFlight = "cs-big";
  await expect(planAssembled(d.client, paper("9", A, B, C))).rejects.toThrow(/promotion cs-big is in flight/);
  delete counter.inFlight;
  let reads = 0;
  const moving = (async (op: string, args: unknown) => {
    if (op === "tip" && ++reads === 2) counter.value = Number(counter.value) + 1;
    return d.client(op, args);
  }) as unknown as RpcClient;
  await expect(planAssembled(moving, paper("9", A, B, C))).rejects.toThrow(/moved while it was read \(seq 1 -> 2\)/);
});

test("B1: a new paper bound to its sequence cannot be created twice, and the plan's rows keep their revision checks", async () => {
  const d = deployment();
  const first = await planAssembled(d.client, paper("77", A, B, C));
  const second = await planAssembled(d.client, paper("77", D, X));
  expect(await landPlan(d.client, "cs-a", first)).toMatchObject({ ok: true });
  expect(await landPlan(d.client, "cs-b", second)).toMatchObject({ ok: false });
  expect(d.liveOrdinals("77")).toEqual([0, 1, 2]);
  // The row-level condition still applies on the current sequence: a head that changed under the plan conflicts on it.
  const replace = await planAssembled(d.client, paper("77", X, B, C));
  await d.store.db.patch("heads", d.store.tables.heads.find(h => h.group === "77" && h.ordinal === 0)!._id, { rev: "moved" });
  expect(await landPlan(d.client, "cs-c", replace)).toMatchObject({ ok: false });
});

// B3 (round 4). A stage-scoped author may read neither bodies nor identities of other scopes, but may read a content
// id per head. The deployment reports the id the client would compute from the body.
test("B3: identities reports each unnamed head's content id and none for a named one, in order, without a body", async () => {
  const d = deployment();
  const os = pr("OS");
  const pfs = pr("PFS");
  await d.seed("5", 0, "5/@0", pfs);
  await d.seed("5", 1, "5/g", pr("ORR", { id: "g" }));
  await d.seed("5", 2, "5/@2", os);
  await d.seed("6", 0, "6/@0", os);
  const found = (await d.client("identities", { kind: "paper-result", group: "5" })) as { key: string; contentId: string | null; ordinal: number }[];
  expect(found.map(h => [h.key, h.ordinal, h.contentId])).toEqual([
    ["5/@0", 0, contentId(pfs)],
    ["5/g", 1, null],
    ["5/@2", 2, contentId(os)],
  ]);
  // Figures are not part of an identity, so a corrected figure keeps its id.
  expect(contentId(pr("OS", { groups: [{ group: "A", numerator: 4, denominator: 12 }] }))).toBe(contentId(os));
});

test("B3: a stage-scoped pool author appends against legacy heads with identities, never bodies", async () => {
  const d = deployment();
  const os = pr("OS");
  await d.seed("7", 0, "7/@0", os);
  await d.seed("7", 1, "7/g", pr("ORR", { id: "g" }));
  const calls: string[] = [];
  // Wrap the deployment as a stage-scoped caller sees it: `bodies` is a 403.
  const scoped = (async (op: string, args: unknown) => {
    calls.push(op);
    if (op === "bodies") throw Error("403 bodies");
    if (op === "heads") {
      const keys = (args as { keys: string[] }).keys;
      return keys.map(key => d.store.tables.heads.find(h => h.key === key) ?? null).map(h => h && { rev: h.rev, seq: 1, ordinal: h.ordinal });
    }
    if (op === "group") {
      return d.store.tables.heads.filter(h => h.group === (args as { group: string }).group && h.status === "live").map(h => ({ key: h.key, rev: h.rev, ordinal: h.ordinal }));
    }
    if (op === "revs") return (args as { rows: string[] }).rows.map(json => sha(canonical(JSON.parse(json))));
    return d.client(op, args);
  }) as unknown as RpcClient;
  const file = join(mkdtempSync(join(tmpdir(), "guard-")), "pool.json");
  const plan = async (input: object) => {
    writeFileSync(file, JSON.stringify(input));
    calls.length = 0;
    return withHeads(scoped, poolRows(file), true);
  };
  // A named append and an identical-body retry need no identity and read no body.
  const named = await plan({ 7: [pr("ORR", { id: "g" }), pr("TTP", { id: "h" })] });
  expect(named.map(r => r.key)).toEqual(["7/g", "7/h"]);
  expect(calls).not.toContain("bodies");
  expect(calls).not.toContain("identities");
  const retry = await plan({ 7: [os] });
  expect(retry.map(r => [r.key, r.expectedHeadRev !== null])).toEqual([["7/@0", true]]);
  expect(calls).not.toContain("identities");
  // A new unnamed row of the same identity as the legacy head takes the next sibling number, after the one the legacy
  // head will take when the paper migrates.
  const unnamed = await plan({ 7: [os, os] });
  expect(unnamed.map(r => r.key)).toEqual(["7/@0", `7/${contentId(os)}.2`]);
  expect(calls.filter(c => c === "identities")).toHaveLength(1);
  expect(calls).not.toContain("bodies");
});


// ---- 4C: every evidence writer carries the sequence it planned on, or is refused ----------------------------------------
//
// Each test below plans against a deployment (the deployment's own handlers, as above), lets another writer promote between
// planning and applying, and checks that the stale plan is refused and nothing of it is written. Staged without the client's
// early refusal (the helper `land` above), the deployment's own check conflicts the changeset: both layers are tested.
const changesets = (d: ReturnType<typeof deployment>) => d.store.tables.changesets ?? [];
// A pool bundle's changeset (`cs-edition-<ms>-pool-<pools>-<8 hex>`), as opposed to one the test opened by hand.
const isPoolKey = (key: string) => /^cs-edition-\d+-pool-/.test(key);
const moves = async (d: ReturnType<typeof deployment>, key: string, group = "9", ...bodies: Record<string, unknown>[]) => {
  // Another writer's promotion: a complete paper plan that rewrites the paper, made and landed on the current sequence.
  const plan = await planAssembled(d.client, paper(group, ...bodies));
  expect(await landPlan(d.client, key, plan)).toMatchObject({ ok: true });
};

test("4C (2) the generic stage path refuses a plan with no sequence, and a plan the store has moved past, before it writes", async () => {
  const d = deployment();
  await paperAt(d, "9");
  const rows = paper("9", A, B, C, D);
  // Nothing names a sequence: refused, and no changeset is opened.
  await expect(stage(d.client, { key: "cs-hand", author: "t", schemaGitSha: "s", rows } as never)).rejects.toThrow(/names no promotion sequence/);
  expect(changesets(d)).toHaveLength(0);
  // A plan read at the current sequence, then another promotion: refused at staging, nothing opened for it.
  const planned = await planAssembled(d.client, rows);
  await moves(d, "cs-other", "9", A, B, C, X);
  await expect(stage(d.client, { key: "cs-late", author: "t", schemaGitSha: "s", rows: planned.dirty, expectedSeq: planned.expectedSeq })).rejects.toThrow(
    /planned at promotion sequence 1 and the store is at 2/,
  );
  expect(changesets(d).map(c => c.key)).toEqual(["cs-other"]);
  // A retry of a plan that already landed is the same plan finishing, not a stale one.
  const fresh = await planAssembled(d.client, paper("9", A, B, C, D));
  const plan = { key: "cs-fresh", author: "t", schemaGitSha: "s", rows: fresh.dirty as Row[], expectedSeq: fresh.expectedSeq };
  expect((await stage(d.client, plan)).ok).toBeTrue();
  expect(await promote(d.client, "cs-fresh")).toMatchObject({ ok: true });
  expect((await stage(d.client, plan)).ok).toBeTrue();
  expect(await promote(d.client, "cs-fresh")).toMatchObject({ ok: true, repeated: true });
});

test("4C (1) plan-pool: a plan is read at rest and names its sequence; a key that moves inside the paper conflicts it, and a retry re-reads", async () => {
  const d = deployment();
  await paperAt(d, "9");
  const append = () => [{ kind: "paper-result", key: "9/g", op: "put", group: "9", ordinal: 0, graphId: "g", json: canonical(pr("ORR", { id: "g" })) } as Row];
  const first = await planPool(d.client, append());
  expect(first).toMatchObject({ expectedSeq: 1, published: null });
  expect(first.rows[0]).toMatchObject({ ordinal: 3, expectedTail: 2, expectedHeadRev: null });
  // Staged against the deployment now (no promotion yet) ...
  const staged = await stage(d.client, { key: "cs-pool-a", author: "t", schemaGitSha: "s", rows: first.rows, expectedSeq: first.expectedSeq });
  expect(staged.ok).toBeTrue();
  // ... and then another writer rewrites the paper in place: the key B moves to position 0. The paper still ends at position 2,
  // so the append's `expectedTail` is satisfied, and only the sequence can tell that the plan was read from another paper.
  await moves(d, "cs-moves", "9", B, A, C);
  expect(await promote(d.client, "cs-pool-a")).toMatchObject({ ok: false, conflictCount: 1 });
  expect(await d.client("changeset", { key: "cs-pool-a" })).toMatchObject({ state: "conflicted", expectedSeq: 1 });
  expect(d.store.tables.heads.some(h => h.key === "9/g")).toBeFalse();
  // The retry is a new plan: it re-reads the paper as it stands, and lands.
  const retried = await planPool(d.client, append());
  expect(retried.expectedSeq).toBe(2);
  expect(retried.rows[0]).toMatchObject({ ordinal: 3, expectedTail: 2 });
  expect(await land(d.client, "cs-pool-b", retried.rows, retried.expectedSeq)).toMatchObject({ ok: true });
  expect(positions(d)).toEqual([0, 1, 2, 3]);
});

test("4C (1, 5) a plan is refused while a promotion is in flight, and when its reads straddle a promotion or a publication", async () => {
  const d = deployment();
  await paperAt(d, "9");
  const counter = d.store.tables.sequences[0];
  counter.inFlight = "cs-big";
  await expect(planPool(d.client, [])).rejects.toThrow(/promotion cs-big is in flight/);
  delete counter.inFlight;
  const wobbling = (change: (n: number) => { seq: number; published: number | null }) => {
    let tips = 0;
    return (async (op: string, args: unknown) => (op === "tip" && ++tips === 2 ? { ...change(tips), inFlight: null } : d.client(op, args as Record<string, unknown>))) as unknown as RpcClient;
  };
  await expect(planOnBasis(wobbling(() => ({ seq: 2, published: null })), async () => 0)).rejects.toThrow(/moved while it was read \(seq 1 -> 2\)/);
  // A rollback or a publication during the read moves the pointer and not the sequence: the plan is refused all the same.
  await expect(planOnBasis(wobbling(() => ({ seq: 1, published: 1 })), async () => 0)).rejects.toThrow(/published null -> 1/);
  await expect(planShadowBound(wobbling(() => ({ seq: 1, published: 7 })), ["paper-result"], paper("9", A, B, C), undefined, { fullSnapshot: true })).rejects.toThrow(/published null -> 7/);
});

test("4C (5) plan-shadow: a whole-kind plan names the sequence it read; a promotion since conflicts it before and at promotion", async () => {
  const d = deployment();
  await paperAt(d, "9");
  const planned = await planShadowBound(d.client, ["paper-result"], paper("9", A, B, C, D), undefined, { fullSnapshot: true });
  expect(planned.expectedSeq).toBe(1);
  expect(planned.dirty.map(r => r.op)).toEqual(["put"]);
  const stale = { key: "cs-shadow-a", author: "shadow", schemaGitSha: "s", rows: planned.dirty as Row[], expectedSeq: planned.expectedSeq };
  // Staged before the other writer promotes: the deployment's own check refuses it at promotion.
  expect((await stage(d.client, stale)).ok).toBeTrue();
  await moves(d, "cs-other", "9", A, B, C, X);
  expect(await promote(d.client, "cs-shadow-a")).toMatchObject({ ok: false, conflictCount: 1 });
  expect(positions(d)).toEqual([0, 1, 2, 3]);
  expect(d.store.tables.heads.filter(h => h.status === "live" && h.group === "9").map(h => h.key)).not.toContain(planned.dirty[0].key);
  // Staged after: the client refuses it before a changeset is opened.
  await expect(stage(d.client, { ...stale, key: "cs-shadow-b" })).rejects.toThrow(/planned at promotion sequence 1 and the store is at 2/);
  expect(changesets(d).map(c => c.key)).not.toContain("cs-shadow-b");
});

// Bundle promotion. A bundle's placement (the position of each appended result) comes from the pinned edition, before any read of the
// store. The store may have moved on since: only the papers the bundle writes to matter. `placedOn(group, ...bodies)` is what the
// pinned edition held for one paper, and `bundle(group, placed, ...appended)` a plan placed against it that appends `appended` after `at`.
const placedOn = (group: string, ...bodies: Record<string, unknown>[]) => {
  const held = paper(group, ...bodies);
  return {
    rows: Object.fromEntries(held.map(r => ["paper-result\t" + r.key, { ordinal: r.ordinal as number, rev: r.rev!, group }])),
    scopes: [{ kind: "paper-result", group, keys: Object.fromEntries(held.map(r => [r.key, { ordinal: r.ordinal as number, rev: r.rev! }])) }],
  };
};
const bundle = (group: string, held: Record<string, unknown>[], ...appended: Record<string, unknown>[]) => ({
  bundles: [{ file: "f", pool: "901", wave: "w" }],
  rows: appended.map((body, i) => row(group, held.length + i, body)).map(r => ({ ...r, ordinal: r.ordinal as number })),
  reviews: [], counts: {}, problems: [], assumed: placedOn(group, ...held),
}) as unknown as Parameters<typeof promoteRows>[0];
// A hook that runs another writer's work as the nth call of `op` arrives.
const between = (op: string, d: ReturnType<typeof deployment>, then: () => Promise<void>, nth = 1) => {
  let seen = 0;
  return (async (name: string, args: Record<string, unknown>) => {
    if (name === op && ++seen === nth) await then();
    return d.client(name, args);
  }) as unknown as RpcClient;
};
const liveKeys = (d: ReturnType<typeof deployment>, group: string) => d.store.tables.heads.filter(h => h.status === "live" && h.group === group).map(h => h.key);

// The reviewer's scratch reproduction: the bundle places D at position 3 of a paper that reads ABC at sequence 1, and another
// writer appends X at 3 before the bundle's first tip read. Its heads, read at rest at sequence 2, are consistent with themselves, and a
// revision check on a head the bundle never saw cannot tell. Only the paper's membership against what the placement assumed can.
test("4C (3) bundle promotion refuses a paper that moved since the pinned edition, before it opens anything", async () => {
  const d = deployment();
  await paperAt(d, "9");
  await moves(d, "cs-other", "9", A, B, C, X);
  await expect(promoteRows(bundle("9", [A, B, C], D), d.client, d.client, "s")).rejects.toThrow(
    /Refusing to promote the bundle: paper 9 moved since the pinned edition.*re-materialize and replan.*No evidence rows were applied and no changeset was opened/);
  expect(positions(d)).toEqual([0, 1, 2, 3]);
  expect(changesets(d).map(c => c.key)).toEqual(["cs-other"]);
  expect(liveKeys(d, "9")).toContain(paper("9", A, B, C, X)[3].key);
  expect(liveKeys(d, "9")).not.toContain(paper("9", A, B, C, D)[3].key);
  // A paper that lost a row, or whose rows sit elsewhere, is as moved as one that gained a row.
  const e = deployment();
  await paperAt(e, "9");
  await moves(e, "cs-other", "9", A, C, B);
  await expect(promoteRows(bundle("9", [A, B, C], D), e.client, e.client, "s")).rejects.toThrow(/paper 9 moved since the pinned edition/);
  // A plan that does not say what it was placed against is refused too.
  await expect(promoteRows({ ...bundle("9", [A, B, C], D), assumed: undefined }, e.client, e.client, "s")).rejects.toThrow(/does not say which edition it was placed against/);
});

test("4C (3) another paper moving does not block a bundle, and neither does the sequence having advanced before its read", async () => {
  const d = deployment();
  await paperAt(d, "9");
  await paperAt(d, "8");
  await moves(d, "cs-other", "8", A, B, C, X);
  expect(await promoteRows(bundle("9", [A, B, C], D), d.client, d.client, "s")).toMatchObject({ expectedSeq: 2, promotedSeq: 3 });
  expect(positions(d)).toEqual([0, 1, 2, 3]);
  expect(d.liveOrdinals("8")).toEqual([0, 1, 2, 3]);
});

test("4C (3) bundles on different papers apply back to back, with no publication between them", async () => {
  const d = deployment();
  await paperAt(d, "9");
  await paperAt(d, "8");
  expect(await promoteRows(bundle("9", [A, B, C], D), d.client, d.client, "s")).toMatchObject({ expectedSeq: 1, promotedSeq: 2 });
  expect(await promoteRows(bundle("8", [A, B, C], X), d.client, d.client, "s")).toMatchObject({ expectedSeq: 2, promotedSeq: 3 });
  expect(positions(d)).toEqual([0, 1, 2, 3]);
  expect(d.liveOrdinals("8")).toEqual([0, 1, 2, 3]);
});

test("4C (3) a second bundle on the same paper lands only if it was placed on an edition that holds the first", async () => {
  const d = deployment();
  await paperAt(d, "9");
  expect(await promoteRows(bundle("9", [A, B, C], D), d.client, d.client, "s")).toMatchObject({ expectedSeq: 1, promotedSeq: 2 });
  // Placed on an edition that does not hold the first bundle's D: X would take D's position.
  await expect(promoteRows(bundle("9", [A, B, C], X), d.client, d.client, "s")).rejects.toThrow(/paper 9 moved since the pinned edition.*re-materialize and replan/);
  expect(positions(d)).toEqual([0, 1, 2, 3]);
  expect(changesets(d).map(c => String(c.key)).filter(k => isPoolKey(k))).toHaveLength(1);
  // Placed on an edition that already contains it, the same bundle lands after D.
  expect(await promoteRows(bundle("9", [A, B, C, D], X), d.client, d.client, "s")).toMatchObject({ expectedSeq: 2, promotedSeq: 3 });
  expect(positions(d)).toEqual([0, 1, 2, 3, 4]);
});

test("4C (3) a row the plan supersedes must be as the pinned edition had it, and the lists that run across a kind are checked by position", () => {
  const head = (key: string, ordinal: number, rev: string, group?: string) => ({ key, ordinal, rev, group });
  const live = (kind: string, ...heads: ReturnType<typeof head>[]) => new Map([[kind, new Map(heads.map(h => [h.key, h]))]]);
  const put = (kind: string, key: string, ordinal: number, group?: string) => ({ kind, key, op: "put" as const, ordinal, group, json: "{}" });
  const assumed = { rows: { "entity\tp1": { ordinal: 4, rev: "r1", group: "paper" } }, scopes: [] };
  // The edition had p1 at 4 with revision r1.
  expect(placementRefusal({ rows: [put("entity", "p1", 4, "paper")], assumed }, live("entity", head("p1", 4, "r1", "paper")))).toBeUndefined();
  expect(placementRefusal({ rows: [put("entity", "p1", 4, "paper")], assumed }, live("entity", head("p1", 4, "r2", "paper")))).toMatch(/entity p1 moved since the pinned edition \(p1 was changed or moved\)/);
  expect(placementRefusal({ rows: [put("entity", "p1", 4, "paper")], assumed }, live("entity")))
    .toMatch(/p1 is no longer live/);
  // A new entity takes the next position of the whole list: another writer holding it is a collision, anywhere in the kind.
  const append = { rows: [put("entity", "p2", 5, "paper")], assumed };
  expect(placementRefusal(append, live("entity", head("p1", 4, "r1", "paper")))).toBeUndefined();
  expect(placementRefusal(append, live("entity", head("p1", 4, "r1", "paper"), head("d9", 5, "x", "drug")))).toMatch(/d9 holds position 5, which the plan takes/);
  // ... and a key the edition did not have is already live.
  expect(placementRefusal(append, live("entity", head("p1", 4, "r1", "paper"), head("p2", 7, "x", "paper")))).toMatch(/p2 is now live, and the edition did not have it/);
  // Rows of other papers or other groups are not looked at.
  expect(placementRefusal(append, live("entity", head("p1", 4, "r1", "paper"), head("z", 9, "x", "drug")))).toBeUndefined();
});

// Whatever the bundle's read saw, a promotion that lands later changes the sequence, and the server will not apply a changeset bound to
// a sequence the store has left. Three moments: before the changeset opens, after it is staged, and after the client's own last check.
test("4C (3) bundle promotion: a writer landing after the live read applies none of the bundle's rows", async () => {
  const keyOf = (d: ReturnType<typeof deployment>) => changesets(d).map(c => String(c.key)).find(k => isPoolKey(k));
  // Before open: the client's early check refuses, and no changeset of the bundle's exists.
  let d = deployment();
  await paperAt(d, "9");
  let view = between("tip", d, () => moves(d, "cs-other-1", "9", A, B, C, X), 3);
  await expect(promoteRows(bundle("9", [A, B, C], D), view, view, "s")).rejects.toThrow(/planned at promotion sequence 1 and the store is at 2.*changeset key cs-edition-\d+-pool-901-[0-9a-f]{8}: no record was opened; no evidence rows applied by this bundle/);
  expect(changesets(d).map(c => c.key)).toEqual(["cs-other-1"]);
  expect(positions(d)).toEqual([0, 1, 2, 3]);
  // Between the early check and open: the bundle is opened and staged, and the client's check before promotion refuses it.
  d = deployment();
  await paperAt(d, "9");
  view = between("open", d, () => moves(d, "cs-other-2", "9", A, B, C, X));
  await expect(promoteRows(bundle("9", [A, B, C], D), view, view, "s")).rejects.toThrow(/Not promoted: Refusing to promote the bundle: it was planned at sequence 1.*store is at 2.*changeset key cs-edition-\d+-pool-901-[0-9a-f]{8}: the record is sealed; no evidence rows applied by this bundle/);
  expect(changesets(d).find(c => c.key === keyOf(d))).toMatchObject({ state: "sealed" });
  expect(liveKeys(d, "9")).not.toContain(paper("9", A, B, C, D)[3].key);
  // After the client's last check, immediately before the promotion mutation: the server conflicts the changeset.
  d = deployment();
  await paperAt(d, "9");
  view = between("promote", d, () => moves(d, "cs-other-3", "9", A, B, C, X));
  await expect(promoteRows(bundle("9", [A, B, C], D), view, view, "s")).rejects.toThrow(/Promotion conflicted.*changeset key cs-edition-\d+-pool-901-[0-9a-f]{8}: the record is conflicted; no evidence rows applied by this bundle/);
  expect(changesets(d).find(c => c.key === keyOf(d))).toMatchObject({ state: "conflicted" });
  expect(positions(d)).toEqual([0, 1, 2, 3]);
  expect(liveKeys(d, "9")).not.toContain(paper("9", A, B, C, D)[3].key);
  // A rollback of the publication pointer since the read is refused too: the sequence is the same, the pointer is not.
  d = deployment();
  await paperAt(d, "9");
  let tips = 0;
  const rolledBack = (async (name: string, args: Record<string, unknown>) =>
    name === "tip" && ++tips >= 4 ? { seq: 1, published: 0, inFlight: null } : d.client(name, args)) as unknown as RpcClient;
  await expect(promoteRows(bundle("9", [A, B, C], D), rolledBack, rolledBack, "s")).rejects.toThrow(/Not promoted: Refusing to promote the bundle: it was planned at sequence 1 \(published null\).*published 0/);
  expect(liveKeys(d, "9")).toHaveLength(3);
});

// The production planner and the guard together, over an edition, as the CLI runs them. A paper's unnamed results are stored under keys the
// allocator derives from their content (`~hash`, and `.2` for a repeated identity), so the pinned edition's keys must come from the same
// allocation over the whole ordered paper, not from the results' ids.
const loaded = (b: Record<string, unknown>) => ({ format: "onco-pool-bundle-v1", pool: "901", wave: "w", file: "pool-901.json", ...b }) as unknown as Parameters<typeof planPromotion>[1][number];
const edition = (papers: Record<string, Record<string, unknown>[]>): Edition => ({
  entities: Object.keys(papers).map(pmid => ({ id: `paper-${pmid}`, kind: "paper", pmid, title: "T", name: "T", tldr: "t", summary: "s", asOf: "2026-01-01", journal: "J", year: 2026, authors: "A", paperType: "rct", whatItMeans: "w" })) as unknown as Edition["entities"],
  paperResults: papers as unknown as Edition["paperResults"],
  graph: { slices: [], cohortProtocols: [] },
});
// A deployment that holds exactly an edition's papers: the results under the keys the allocator gives them, and each paper's entity at the
// revision the planner computes for it.
async function seedEdition(d: ReturnType<typeof deployment>, ed: Edition) {
  for (const [pmid, results] of Object.entries(ed.paperResults)) {
    const keys = contentResultKeys(pmid, results as unknown as Record<string, unknown>[]);
    for (const [i, r] of results.entries()) await d.seed(pmid, i, keys[i], r as unknown as Record<string, unknown>);
  }
  const probe = planPromotion(ed, [loaded({ paperResults: Object.fromEntries(Object.keys(ed.paperResults).map(p => [p, [{ ...pr("PROBE"), id: `${p}-probe` }]])) })]);
  for (const [i, e] of ed.entities.entries()) await d.seedHead("entity", e.id, e.kind, i, probe.assumed!.rows["entity\t" + e.id].rev, e.id);
}
const A2 = pr("OS", { groups: [{ group: "A", numerator: 5, denominator: 12 }] });

test("4C (3) a paper with unnamed results, mixed and repeated, is placed against under the keys the store gives them", async () => {
  const ed = edition({ "7": [A, A2, B] });
  const keys = contentResultKeys("7", [A, A2, B]);
  expect(keys[1]).toBe(keys[0] + ".2");
  expect(keys[2]).toMatch(/^7\/~[0-9a-f]{12}$/);
  const d = deployment();
  await seedEdition(d, ed);
  const plan = planPromotion(ed, [loaded({ paperResults: { "7": [{ ...pr("ORR"), id: "7-new" }] } })]);
  expect(plan.problems).toEqual([]);
  expect(plan.assumed!.scopes[0].keys).toEqual({ [keys[0]]: expect.anything(), [keys[1]]: expect.anything(), [keys[2]]: expect.anything() });
  expect(await promoteRows(plan, d.client, d.client, "s")).toMatchObject({ expectedSeq: 1, promotedSeq: 2 });
  expect(liveKeys(d, "7").sort()).toEqual([...keys, "7/7-new"].sort());
  // The same plan against a paper that lost a repeated sibling is refused, naming the paper.
  const e = deployment();
  await seedEdition(e, edition({ "7": [A, B] }));
  await expect(promoteRows(plan, e.client, e.client, "s")).rejects.toThrow(/paper 7 moved since the pinned edition/);
  // A paper still keyed by position (`@N`) cannot be placed against: refuse with that said, not with a missing key.
  const f = deployment();
  for (const [i, body] of [A, A2, B].entries()) await f.seed("7", i, `7/@${i}`, body);
  await f.seedHead("entity", "paper-7", "paper", 0, plan.assumed!.rows["entity\tpaper-7"].rev, "paper-7");
  await expect(promoteRows(plan, f.client, f.client, "s")).rejects.toThrow(/paper 7 still holds legacy position-keyed \(@N\) rows.*rekey it with an edition-aware writer first/);
});

test("4C (3) a result id names one result in the whole graph: two papers cannot take it, from one pin or in one invocation", async () => {
  const ed = edition({ "5": [A], "4": [B] });
  const shared = (pmid: string) => loaded({ pool: pmid, paperResults: { [pmid]: [{ ...pr("ORR"), id: "shared" }] } });
  const d = deployment();
  await seedEdition(d, ed);
  // Two bundles planned from the same pin: the second sees the first's head and refuses before it opens anything.
  const first = planPromotion(ed, [shared("5")]);
  const second = planPromotion(ed, [shared("4")]);
  expect(await promoteRows(first, d.client, d.client, "s")).toMatchObject({ promotedSeq: 2 });
  await expect(promoteRows(second, d.client, d.client, "s")).rejects.toThrow(/result id shared is already used by 5\/shared.*a result id names one result in the whole graph/);
  expect(changesets(d).map(c => String(c.key)).filter(k => isPoolKey(k))).toHaveLength(1);
  expect(liveKeys(d, "4")).not.toContain("4/shared");
  // One invocation with both: the planner says so, and so does the guard if it is handed such a plan.
  const both = planPromotion(ed, [shared("5"), shared("4")]);
  expect(both.problems.join()).toContain("Result id shared is written to two papers (5/shared and 4/shared)");
  const e = deployment();
  await seedEdition(e, ed);
  await expect(promoteRows({ ...both, problems: [] }, e.client, e.client, "s")).rejects.toThrow(/result id shared is already used by 5\/shared/);
  // Ids are scoped by kind: a binding of that result, in another kind, is not a second owner.
  const kinds = { assumed: { rows: {}, scopes: [] }, rows: [
    { kind: "paper-result", key: "5/r1", op: "put" as const, ordinal: 1, group: "5", graphId: "r1", json: "{}" },
    { kind: "binding", key: "s/r1", op: "put" as const, ordinal: 0, group: "s", graphId: "r1", json: "{}" },
  ] };
  expect(placementRefusal(kinds, new Map())).toBeUndefined();
});

// The owner's recorded field order (`_editionOrder`) is computed from the bodies of everything it covers. A result changed in place,
// at the same key and position, makes the order the next bundle would write stale.
test("4C (3) a result corrected in place by plan-pool, then a bundle appending from the earlier edition, is refused", async () => {
  const u = { ...pr("OS"), id: "u" }, y = { ...pr("PFS"), id: "y" }, v = { ...pr("ORR"), id: "v" };
  const ed = edition({ "8": [u, y] });
  const d = deployment();
  await seedEdition(d, ed);
  const stale = planPromotion(ed, [loaded({ paperResults: { "8": [v] } })]);
  // The correction goes through the routine plan-pool path: one row changes at its own position, and no owner is rewritten.
  const corrected = { ...u, source: { ...u.source, location: "Table 2" } };
  const planned = await planPool(d.client, [{ kind: "paper-result", key: "8/u", op: "put", group: "8", ordinal: 0, graphId: "u", json: canonical(corrected) } as Row]);
  expect(await land(d.client, "cs-correction", planned.rows, planned.expectedSeq)).toMatchObject({ ok: true });
  await expect(promoteRows(stale, d.client, d.client, "s")).rejects.toThrow(/paper 8 moved since the pinned edition \(8\/u was changed or moved/);
  expect(liveKeys(d, "8").sort()).toEqual(["8/u", "8/y"]);
  expect(changesets(d).map(c => String(c.key)).filter(k => isPoolKey(k))).toEqual([]);
  // Even placed on an edition that holds the correction, the paper's entity row still records the field order from before it: the guard
  // refuses rather than write over it, until an edition-aware writer rewrites the owner (see Known limits in STORAGE.md).
  const current = planPromotion(edition({ "8": [corrected, y] }), [loaded({ paperResults: { "8": [v] } })]);
  await expect(promoteRows(current, d.client, d.client, "s")).rejects.toThrow(/entity paper-8 moved since the pinned edition/);
  expect(liveKeys(d, "8").sort()).toEqual(["8/u", "8/y"]);
});

test("4C (3) an entity-only bundle on a paper compares that paper's results too", async () => {
  const u = { ...pr("OS"), id: "u" }, y = { ...pr("PFS"), id: "y" };
  const ed = edition({ "8": [u, y] });
  const d = deployment();
  await seedEdition(d, ed);
  const entityOnly = (e: Edition) => planPromotion(e, [loaded({ entities: [{ ...e.entities[0], title: "Corrected title" }] })]);
  const plan = entityOnly(ed);
  // The scope is the paper's results, though the bundle writes none of them.
  expect(plan.rows.map(r => r.kind)).toEqual(["entity"]);
  expect(plan.assumed!.scopes.map(s => `${s.kind}:${s.group}`)).toEqual(["paper-result:8"]);
  // A result corrected by plan-pool since the edition makes the order the owner would record stale: refuse, naming it.
  const corrected = { ...u, source: { ...u.source, location: "Table 2" } };
  const planned = await planPool(d.client, [{ kind: "paper-result", key: "8/u", op: "put", group: "8", ordinal: 0, graphId: "u", json: canonical(corrected) } as Row]);
  expect(await land(d.client, "cs-correction", planned.rows, planned.expectedSeq)).toMatchObject({ ok: true });
  await expect(promoteRows(plan, d.client, d.client, "s")).rejects.toThrow(/paper 8 moved since the pinned edition \(8\/u was changed or moved/);
  // And on an untouched paper it lands.
  const e = deployment();
  await seedEdition(e, ed);
  expect(await promoteRows(plan, e.client, e.client, "s")).toMatchObject({ promotedSeq: 2 });
});

test("4C (3) plan-pool refuses a plan that adds a result, and lets a value-only correction through", async () => {
  const d = deployment();
  await paperAt(d, "9");
  const added = await planPool(d.client, [{ kind: "paper-result", key: "9/g", op: "put", group: "9", ordinal: 0, graphId: "g", json: canonical(pr("ORR", { id: "g" })) } as Row]);
  expect(() => refuseAdditions(added.rows)).toThrow(/Refusing plan-pool: 1 row\(s\) would add a result to a paper \(first: 9\/g\).*Stale edition field order.*pool bundle.*Nothing was staged or promoted/);
  // A correction of a named result the paper already holds keeps its key and position, and reconstructs.
  const named = pr("ORR", { id: "g" });
  await d.seed("9", 3, "9/g", named);
  const corrected = await planPool(d.client, [{ kind: "paper-result", key: "9/g", op: "put", group: "9", ordinal: 3, graphId: "g", json: canonical({ ...named, population: "Study, corrected" }) } as Row]);
  expect(corrected.rows[0].expectedHeadRev).toBeTruthy();
  expect(() => refuseAdditions(corrected.rows)).not.toThrow();
  // The same result, once it is on the store, is no longer an addition.
  const again = await planPool(d.client, [{ kind: "paper-result", key: "9/g", op: "put", group: "9", ordinal: 3, graphId: "g", json: canonical(named) } as Row]);
  expect(() => refuseAdditions(again.rows)).not.toThrow();
});

test("4C (3) a slice's order covers all of its collections, and a superseded head must keep its group and graph id", () => {
  const live = (...heads: { kind: string; key: string; ordinal: number; rev: string; group?: string; graphId?: string }[]) => {
    const out = new Map<string, Map<string, (typeof heads)[number]>>();
    for (const h of heads) (out.get(h.kind) ?? out.set(h.kind, new Map()).get(h.kind)!).set(h.key, h);
    return out;
  };
  const slice = { kind: "slice", key: "s", op: "put" as const, ordinal: 0, json: "{}" };
  // Rewriting slice `s` covers its decisions too, though the bundle writes none: one of them edited in place refuses.
  const assumed = { rows: { "slice\ts": { ordinal: 0, rev: "sl" } }, scopes: [{ kind: "decision-model", group: "s", keys: { "s/d1": { ordinal: 0, rev: "r1" } } }] };
  const sameLive = live({ kind: "slice", key: "s", ordinal: 0, rev: "sl" }, { kind: "decision-model", key: "s/d1", ordinal: 0, rev: "r1", group: "s" });
  expect(placementRefusal({ rows: [slice], assumed }, sameLive)).toBeUndefined();
  const edited = live({ kind: "slice", key: "s", ordinal: 0, rev: "sl" }, { kind: "decision-model", key: "s/d1", ordinal: 0, rev: "r2", group: "s" });
  expect(placementRefusal({ rows: [slice], assumed }, edited)).toMatch(/decision-model rows of slice s moved since the pinned edition \(s\/d1 was changed or moved/);
  // A superseded head with another group or graph id is another row.
  const row = { kind: "binding", key: "s/r", op: "put" as const, ordinal: 0, group: "s", graphId: "r", json: "{}" };
  const seen = { rows: { "binding\ts/r": { ordinal: 0, rev: "b", group: "s", graphId: "r" } }, scopes: [] };
  expect(placementRefusal({ rows: [row], assumed: seen }, live({ kind: "binding", key: "s/r", ordinal: 0, rev: "b", group: "s", graphId: "r" }))).toBeUndefined();
  expect(placementRefusal({ rows: [row], assumed: seen }, live({ kind: "binding", key: "s/r", ordinal: 0, rev: "b", group: "other", graphId: "r" }))).toMatch(/was changed or moved/);
  expect(placementRefusal({ rows: [row], assumed: seen }, live({ kind: "binding", key: "s/r", ordinal: 0, rev: "b", group: "s", graphId: "z" }))).toMatch(/was changed or moved/);
});

test("4C (3) the generated changeset key stays inside the server's grammar for any number of pools", () => {
  const grammar = /^cs-[a-z0-9][a-z0-9.-]{0,95}$/;
  const pools = (n: number) => Array.from({ length: n }, (_, i) => String(901 + i));
  for (const n of [1, 17, 18, 40]) {
    const key = poolChangesetKey(pools(n), 1797889323692, "9bf8e209-0000");
    expect(key.length).toBeLessThanOrEqual(99);
    expect(key).toMatch(grammar);
    expect(key.startsWith("cs-edition-1797889323692-pool-901")).toBeTrue();
    expect(key.endsWith("-9bf8e209")).toBeTrue();
  }
  expect(poolChangesetKey(pools(17), 1797889323692, "9bf8e209")).toContain("901-902-903");
  // Anything else in a pool name is sanitized, and an empty name still gives a key.
  expect(poolChangesetKey(["Pool_A/9", "ÅÅ"], 1, "abcdef01")).toMatch(grammar);
  expect(poolChangesetKey([""], 1, "abcdef01")).toBe("cs-edition-1-pool-x-abcdef01");
});

test("4C (3) the bundle command says which state the receipt is in: refused while staging, sealed and blocked, or conflicted", async () => {
  // Refused while staging: the body is not a paper result, the deployment refuses it, and the record is left open.
  let d = deployment();
  await paperAt(d, "9");
  const bad = { ...bundle("9", [A, B, C], D), rows: [{ kind: "paper-result", key: "9/bad", op: "put", group: "9", ordinal: 3, json: canonical({ bogus: 1 }) }] } as unknown as Parameters<typeof promoteRows>[0];
  await expect(promoteRows(bad, d.client, d.client, "s")).rejects.toThrow(/Refused while staging.*changeset key cs-edition-\d+-pool-901-[0-9a-f]{8}: the record is open; no evidence rows applied by this bundle/);
  // Blocked: another promotion started after the client's last check. The bundle is sealed and waiting, not conflicted.
  d = deployment();
  await paperAt(d, "9");
  const blocked = between("promote", d, async () => { d.store.tables.sequences[0].inFlight = "cs-big"; });
  await expect(promoteRows(bundle("9", [A, B, C], D), blocked, blocked, "s")).rejects.toThrow(/Promotion blocked by "cs-big": the bundle is waiting, not conflicted \(changeset key cs-edition-\d+-pool-901-[0-9a-f]{8}: the record is sealed/);
  expect(changesets(d).find(c => isPoolKey(String(c.key)))).toMatchObject({ state: "sealed" });
});

test("4C (3) what to do after an apply: evidence advice only when the sequence advanced, site advice only for reviews", () => {
  expect(followUp({ promotedSeq: 7, changeset: "cs-pool-901-1" }).join("\n")).toMatch(/Evidence promoted at sequence 7.*not published.*different paper.*same paper must be placed against an edition that already holds this one/);
  expect(followUp({ promotedSeq: 7, changeset: "cs-pool-901-1" }).join("\n")).not.toContain("site lock");
  expect(followUp({ changeset: "cs-pool-901-1", unchangedRows: 2 }).join("\n")).not.toContain("Evidence promoted");
  expect(followUp({ reviews: { inserted: 1 } }).join("\n")).toContain("site-materialize.ts");
});

test("4C (4) promote-all (C1) opens bound to the sequence it read, and a promotion between its plan and its apply refuses it", async () => {
  const rows = paper("9", A, B, C).map(r => ({ ...r, ordinal: r.ordinal as number, rev: r.rev! })) as Parameters<typeof cutoverPromote>[1];
  // An empty deployment (the cutover rehearsal): bound to zero.
  let d = deployment();
  expect(await cutoverPromote(d.client, rows, "abc")).toMatchObject({ seq: 1, expected: null });
  expect(changesets(d)[0]).toMatchObject({ author: "edition-cutover", expectedSeq: 0, state: "promoted" });
  // A populated one is bound to its own sequence, and another writer's promotion after the changeset is staged conflicts it.
  d = deployment();
  await paperAt(d, "9");
  let raced = false;
  const racing = (async (name: string, args: unknown) => {
    if (name === "seal" && !raced) {
      raced = true;
      await moves(d, "cs-other", "9", A, B, C, X);
    }
    return d.client(name, args as Record<string, unknown>);
  }) as unknown as RpcClient;
  await expect(cutoverPromote(racing, rows.slice(0, 2), "abc")).rejects.toThrow(/Promotion refused/);
  expect(changesets(d).find(c => c.author === "edition-cutover")).toMatchObject({ expectedSeq: 1, state: "conflicted" });
  expect(positions(d)).toEqual([0, 1, 2, 3]);
  // A promotion while the plan is read: refused before anything is opened.
  d = deployment();
  await paperAt(d, "9");
  let lives = 0;
  const reading = (async (name: string, args: unknown) => {
    if (name === "live" && ++lives === 2) await moves(d, "cs-other", "9", A, B, C, X);
    return d.client(name, args as Record<string, unknown>);
  }) as unknown as RpcClient;
  await expect(cutoverPromote(reading, rows, "abc")).rejects.toThrow(/moved while it was read \(seq 1 -> 2/);
  expect(changesets(d).map(c => c.key)).toEqual(["cs-other"]);
});

test("4C: confirmBasis passes at rest and names what moved", async () => {
  const d = deployment();
  await paperAt(d, "9");
  await confirmBasis(d.client, { seq: 1, published: null }, "do it");
  await expect(confirmBasis(d.client, { seq: 0, published: null }, "do it")).rejects.toThrow(/Refusing to do it: it was planned at sequence 0/);
});

// A pool bundle's changeset is named so the edition readers resolve its provenance (`cs-edition-<ms>-` is how they recognise one),
// and the cutover still tells it from its own cuts. An edition cut at a pool sequence is then materializable, and the next bundle on
// the same paper is placed from it. One small edition, one entity and one row of every other kind, runs the whole path on the
// deployment's own handlers: pool-promote, cut and publish, materialize, then a second bundle.
test("4C (edition keys) a pool changeset's key is one the edition readers recognise and the cutover never resumes", () => {
  const key = poolChangesetKey(["901", "902"], 1797889323692, "9bf8e209-0000");
  expect(key).toBe("cs-edition-1797889323692-pool-901-902-9bf8e209");
  // The patterns publicExport.js (provenance) and edition-cutover.ts (provenance, /evidence path) use.
  expect(key.match(/^cs-edition-(\d+)-/)?.[1]).toBe("1797889323692");
  expect(ownCut(key)).toBeFalse();
  expect(ownCut("cs-edition-1797889323692-9bf8e209-1d3c-4f7a-8c1e-0123456789ab")).toBeTrue();
  expect(ownCut("cs-pool-901-1")).toBeFalse();
  // `pool` cannot begin a UUID, so a cut's own key can never be mistaken for a bundle's.
  expect(/^[0-9a-f]{8}-/.test("pool-901")).toBeFalse();
});

const fixture = JSON.parse(readFileSync(join(import.meta.dir, "pool-edition.fixture.json"), "utf8")) as { entity: Record<string, unknown>; slice: Record<string, unknown[]>; cohortProtocol: unknown };
const corpusOf = (results: Record<string, unknown>[]) => ({
  entities: [{ ...fixture.entity, reportedResults: results }],
  cohortProtocols: [fixture.cohortProtocol],
  reasoning: { namedSlices: [["fixture-slice", fixture.slice]] },
  paperResults: { "9": results },
}) as unknown as Corpus;

test("4C (edition keys) a bundle that corrects and appends, cut and published, materializes; a second bundle placed from it lands", async () => {
  const d = deployment();
  const g1 = { ...pr("OS"), id: "g1" };
  const unnamed = pr("PFS");
  // The state before any bundle: an edition cut by the cutover itself, as the pin is.
  await cutoverPromote(d.client, rowsFromGit(corpusOf([g1, unnamed])), "base-commit");
  const cutA = await cutAndPublishEdition(d.client);
  const root = mkdtempSync(join(tmpdir(), "pool-edition-"));
  const a = await materialize(d.client, cutA.seq, join(root, "a"));
  expect(a.lock).toMatchObject({ seq: 1, sourceCommit: "base-commit" });
  const base = loadEdition(a.dir, a.lock);
  expect(base.paperResults["9"]).toHaveLength(2);

  // Bundle one corrects the named result in place AND appends a result: the owner is rewritten with the new field order.
  const corrected = { ...g1, population: "Study, corrected" };
  const g2 = { ...pr("ORR"), id: "g2" };
  const one = planPromotion(base, [loaded({ paperResults: { "9": [corrected, g2] } })]);
  expect(one.problems).toEqual([]);
  expect(one.rows.map(r => r.kind).sort()).toEqual(["entity", "paper-result", "paper-result"]);
  const landedOne = await promoteRows(one, d.client, d.client, "pool-commit-1");
  expect(landedOne).toMatchObject({ expectedSeq: 1, promotedSeq: 2 });
  expect(String(landedOne.changeset)).toMatch(/^cs-edition-\d+-pool-901-[0-9a-f]{8}$/);

  // Cut and publish at the pool sequence, then materialize it: provenance resolves from the pool changeset.
  const cutB = await cutAndPublishEdition(d.client);
  expect(cutB.seq).toBe(2);
  expect(cutB.publication).toMatchObject({ ok: true, published: 2 });
  const b = await materialize(d.client, 2, join(root, "b"));
  expect(b.lock.sourceCommit).toBe("pool-commit-1");
  expect(b.lock.cutAt).toBe(new Date(Number(String(landedOne.changeset).match(/^cs-edition-(\d+)-/)![1])).toISOString());
  const after = loadEdition(b.dir, b.lock);
  expect(after.paperResults["9"].map(r => canonical(r))).toEqual([canonical(corrected), canonical(unnamed), canonical(g2)]);
  // The edition reconstructs exactly what a git corpus with those results would hold, the entity and its field order included.
  expect(after.entities.map(e => canonical(e))).toEqual(corpusOf([corrected, unnamed, g2]).entities.map(e => canonical(e)));

  // A second bundle on the same paper, placed from the materialized edition, lands.
  const g3 = { ...pr("TTP"), id: "g3" };
  const two = planPromotion(after, [loaded({ pool: "902", paperResults: { "9": [g3] } })]);
  expect(two.problems).toEqual([]);
  expect(await promoteRows(two, d.client, d.client, "pool-commit-2")).toMatchObject({ expectedSeq: 2, promotedSeq: 3 });
  const cutC = await cutAndPublishEdition(d.client);
  const c = await materialize(d.client, cutC.seq, join(root, "c"));
  expect(c.lock.sourceCommit).toBe("pool-commit-2");
  expect(loadEdition(c.dir, c.lock).paperResults["9"].map(r => (r as { id?: string }).id)).toEqual(["g1", undefined, "g2", "g3"]);

  // Placed from the edition before bundle one, a bundle on that paper is still refused: the paper moved.
  const stale = planPromotion(base, [loaded({ pool: "903", paperResults: { "9": [{ ...pr("DFS"), id: "g4" }] } })]);
  await expect(promoteRows(stale, d.client, d.client, "pool-commit-3")).rejects.toThrow(/paper 9 moved since the pinned edition/);
});

test("4C (edition keys) a pool changeset in flight is Busy to the cutover, whatever commit it was opened at", async () => {
  const d = deployment();
  await cutoverPromote(d.client, rowsFromGit(corpusOf([{ ...pr("OS"), id: "g1" }])), "base-commit");
  const poolKey = poolChangesetKey(["901"], Date.now(), "abcdef01");
  await d.client("open", { key: poolKey, author: "pool-promote", schemaGitSha: "same-commit", expectedSeq: 1 });
  d.store.tables.sequences.find(c => c.name === "promotion")!.inFlight = poolKey;
  // The same commit as the cut's: before this, a `cs-edition-` key at the cut's commit would have been resumed and promoted.
  await expect(cutoverPromote(d.client, rowsFromGit(corpusOf([{ ...pr("OS"), id: "g1" }, { ...pr("PFS"), id: "g9" }])), "same-commit")).rejects.toThrow(/^Busy: cs-edition-\d+-pool-901-abcdef01/);
});
