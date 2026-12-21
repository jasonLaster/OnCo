// The deployment's own handlers (convex/changesets.js) run against an in-memory database, so what a plan relies on is
// enforced here the way promotion enforces it, not simulated. Two assembled plans made from one paper must not both land.
import { expect, test } from "bun:test";
import { identities, live, open, promote as promoteMutation, seal, stage as stageMutation } from "../convex/changesets.js";
import { canonical } from "../convex/lib/canonical.js";
import { sha256Hex as sha, type RpcClient } from "./client";
import { planAssembled, promote, stage, withHeads, type Row } from "./evidence";
import { poolRows } from "./evidence-cli";
import { contentId, contentResultKeys } from "./result-key";
import { mkdtempSync, writeFileSync } from "node:fs";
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

class Query {
  private constraints: [string, unknown][] = [];
  private preds: Pred[] = [];
  private descending = false;
  constructor(
    private readonly tables: Record<string, Doc[]>,
    private readonly table: string,
  ) {}
  withIndex(_name: string, build: (q: { eq: (field: string, value: unknown) => unknown }) => unknown) {
    const bounds = {
      eq: (field: string, value: unknown) => {
        this.constraints.push([field, value]);
        return bounds;
      },
    };
    build(bounds);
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
      .filter(doc => this.constraints.every(([field, value]) => doc[field] === value) && this.preds.every(p => p(doc)))
      .sort((a, b) => Number(a.ordinal ?? 0) - Number(b.ordinal ?? 0));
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
  open, stage: stageMutation, seal, promote: promoteMutation, live, identities,
} as unknown as Record<string, Handler>;

function deployment() {
  const store = database();
  const counter = () => store.tables.sequences?.find(c => c.name === "promotion");
  const client = (async (op: string, args: unknown) => {
    // What `editions:tip` reports from the promotion counter (publication is not under test here).
    if (op === "tip") return { seq: Number(counter()?.value ?? 0), published: null, inFlight: (counter()?.inFlight as string | undefined) ?? null };
    const handler = handlers[op];
    if (!handler) throw Error("Unexpected " + op);
    return handler._handler({ db: store.db }, args as never);
  }) as unknown as RpcClient;
  // A live head, as a promotion leaves it (body and head, no history).
  const seed = async (group: string, ordinal: number, key: string, body: Record<string, unknown>) => {
    const text = canonical(body);
    const rev = sha(text);
    if (!store.tables.bodies?.some(b => b.rev === rev)) await store.db.insert("bodies", { rev, json: text, bytes: text.length });
    const revision = await store.db.insert("revisions", { kind: "paper-result", key, group, ordinal, op: "put", rev, bytes: text.length, createdSeq: 1, changeset: "seed", author: "seed" });
    await store.db.insert("heads", { kind: "paper-result", key, group, ordinal, rev, seq: 1, revision, status: "live" });
    if (!counter()) await store.db.insert("sequences", { name: "promotion", value: 1 });
  };
  const liveOrdinals = (group: string) =>
    store.tables.heads.filter(h => h.group === group && h.status === "live").map(h => Number(h.ordinal)).sort((a, b) => a - b);
  return { client, seed, store, liveOrdinals };
}

const row = (group: string, ordinal: number, body: Record<string, unknown>): Row => {
  const json = canonical(body);
  return { kind: "paper-result", key: contentResultKeys(group, [body])[0], op: "put", group, ordinal, json, rev: sha(json) };
};
const endpoints = ["OS", "PFS", "DFS"].map(endpoint => pr(endpoint));
async function paperAt(d: ReturnType<typeof deployment>, group: string) {
  for (const [i, body] of endpoints.entries()) await d.seed(group, i, row(group, i, body).key, body);
}
const land = async (client: RpcClient, key: string, rows: Row[], expectedSeq?: number) => {
  const staged = await stage(client, { key, author: "test", schemaGitSha: "s", rows, expectedSeq });
  if (!staged.ok) throw Error(JSON.stringify(staged.refused));
  return promote(client, key);
};
type Plan = Awaited<ReturnType<typeof planAssembled>>;
const landPlan = (client: RpcClient, key: string, plan: Plan, bound = true) =>
  land(client, key, plan.dirty as Row[], bound ? plan.expectedSeq : undefined);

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
