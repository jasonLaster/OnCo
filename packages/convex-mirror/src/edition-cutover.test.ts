import { exportSequence, fieldOrder, planPromotion, promote, restoreOrder, rowsFromGit, type Corpus } from "./edition-cutover";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { COLLECTIONS } from "../convex/lib/collections.js";
import { contentResultKeys, resultKeyKind } from "./result-key";
import { sha256Hex, type RpcClient } from "./client";
import { canonical } from "../convex/lib/canonical.js";
import { KINDS } from "../convex/kinds.js";

// This directory is also discovered by the root Vitest suite.
const runner = process.versions.bun ? "bun:test" : "vitest";
const { expect, test }: typeof import("vitest") = await import(runner);

test("entity validation uses the catalogue schema", () => {
  expect(KINDS.entity.enforce).toBe(true);
  expect(KINDS.entity.check({ id: "a", kind: "paper" })).toBeTruthy();
});

test("field order and explicitly undefined fields survive canonical storage", () => {
  const raw = [{ z: 0, b: undefined, a: [{ y: -0, x: 0 }] }];
  const stored = JSON.parse(canonical(JSON.parse(JSON.stringify(raw))));
  const restored = restoreOrder(stored, fieldOrder(raw));
  expect(restored).toStrictEqual(raw);
  expect(Object.is(restored[0].a[0].y, -0)).toBe(true);
  expect(Object.keys(restored[0])).toEqual(["z", "b", "a"]);
  expect(Object.keys(restored[0].a[0])).toEqual(["y", "x"]);
  expect(() => restoreOrder([{ other: 3 }], fieldOrder(raw))).toThrow(/Stale/);
});

test("a changed body at a pinned sequence fails before materialization", async () => {
  const rpc = (async (op: string, args: Record<string, unknown>) => {
    if (op === "kinds") return ["entity"];
    if (op === "page") {
      expect(args.seq).toBe(42);
      return { rows: [{ key: "a", seq: 1, rev: sha256Hex("{}"), ordinal: 0, bytes: 2 }], isDone: true };
    }
    if (op === "bodies") return ["[]"];
    throw Error(op);
  }) as RpcClient;
  await expect(exportSequence(rpc, 42)).rejects.toThrow(/SHA-256/);
});

test("staging respects the wire protocol and a refused batch never seals", async () => {
  const calls: string[] = [];
  const rpc = (async (op: string, args: Record<string, unknown>) => {
    calls.push(op);
    if (op === "tip") return { seq: 1, published: 1 };
    if (op === "live") return { rows: [], isDone: true };
    if (op === "open") return {};
    if (op === "stage") {
      expect(args.rows).toMatchObject([{ kind: "entity", key: "a", expectedHeadRev: null, op: "put" }]);
      expect((args.rows as object[])[0]).not.toHaveProperty("rev");
      return { ok: false, refused: ["invalid"] };
    }
    throw Error(op);
  }) as RpcClient;
  await expect(promote(rpc, [{ kind: "entity", key: "a", ordinal: 0, json: "{}", rev: sha256Hex("{}") }], "abc"))
    .rejects.toThrow(/Stage refused/);
  expect(calls.at(-1)).toBe("stage");
});

// The Explorer sync (explorer-sync.ts) and the edition cutover must key a paper's results the same way. If the cutover
// kept writing `<pmid>/@N`, one run would retire what the other created, and the heads would flip between schemes.
const paperRow = (endpoint: string, extra: Record<string, unknown> = {}) => ({
  kind: "relative-effect", endpoint, population: "ITT", estimate: 0.7, source: { location: "Table 2", text: "HR 0.7" }, ...extra,
});
const fixture = () => {
  const results = [paperRow("OS", { id: "os-hr" }), paperRow("PFS"), paperRow("DFS"), paperRow("PFS")];
  return {
    entities: [{ id: "paper-9", kind: "paper", pmid: "9", name: "Fixture", reportedResults: results }],
    cohortProtocols: [], reasoning: { namedSlices: [] }, paperResults: { "9": results },
  } as unknown as Corpus;
};

test("the cutover keys unnamed paper results by content, as the Explorer sync does", () => {
  const corpus = fixture();
  const rows = rowsFromGit(corpus).filter(r => r.kind === "paper-result");
  const expected = contentResultKeys("9", corpus.paperResults["9"] as unknown as Record<string, unknown>[]);
  expect(rows.map(r => r.key)).toEqual(expected);
  expect(rows.map(r => resultKeyKind(r.key))).toEqual(["named", "content", "content", "content"]);
  expect(rows.some(r => r.key.includes("/@"))).toBe(false);
  // Paper order is still stored, and an identical sibling gets a suffix instead of colliding.
  expect(rows.map(r => r.ordinal)).toEqual([0, 1, 2, 3]);
  expect(rows[3].key).toBe(rows[1].key + ".2");
});

test("heads the Explorer sync already wrote are unchanged for the cutover: nothing is retired or re-created", async () => {
  const rows = rowsFromGit(fixture());
  // Heads as the Explorer sync writes them: its own keys, computed from the corpus rather than copied from the cutover.
  const corpus = fixture();
  const syncKeys = contentResultKeys("9", corpus.paperResults["9"] as unknown as Record<string, unknown>[]);
  const headsOf = (kind: string) => rows.filter(r => r.kind === kind).map(({ key, rev, group, ordinal, graphId }) =>
    ({ key: kind === "paper-result" ? syncKeys[ordinal] : key, rev, group, ordinal, graphId }));
  const calls: string[] = [];
  const rpc = (async (op: string, args: Record<string, unknown>) => {
    calls.push(op);
    if (op === "tip") return { seq: 5, published: 5, inFlight: null };
    if (op === "live") return { rows: headsOf(args.kind as string), isDone: true, continueCursor: "" };
    throw Error("Unexpected " + op);
  }) as RpcClient;
  await expect(promote(rpc, rows, "abc")).resolves.toMatchObject({ seq: 5 });
  expect(calls).not.toContain("open");
  expect(calls).not.toContain("stage");
});

test("the plan reads the live heads as stored and writes nothing: a head whose revision differs is a put", async () => {
  const rows = rowsFromGit(fixture());
  const corpus = fixture();
  const syncKeys = contentResultKeys("9", corpus.paperResults["9"] as unknown as Record<string, unknown>[]);
  const stored = rows.find(r => r.kind === "entity")!;
  const headsOf = (kind: string) => rows.filter(r => r.kind === kind).map(({ key, rev, group, ordinal, graphId }) => ({
    key: kind === "paper-result" ? syncKeys[ordinal] : key, group, ordinal, graphId,
    // The same data stored in another key order has another revision, as Edition 47's 62 paper entities did.
    rev: kind === "entity" && key === stored.key ? sha256Hex("{\"reordered\":true}") : rev,
  }));
  const calls: string[] = [];
  const rpc = (async (op: string, args: Record<string, unknown>) => {
    calls.push(op);
    if (op === "tip") return { seq: 5, published: 5, inFlight: null };
    if (op === "live") return { rows: headsOf(args.kind as string), isDone: true, continueCursor: "" };
    throw Error("Unexpected " + op);
  }) as RpcClient;
  const { dirty } = await planPromotion(rpc, rows);
  expect(dirty).toEqual([expect.objectContaining({ kind: "entity", key: stored.key, op: "put" })]);
  expect(calls.every(op => op === "tip" || op === "live")).toBe(true);
});

test("an export fetches only the bodies its store does not hold, and verifies what it reuses", async () => {
  const dir = mkdtempSync(join(tmpdir(), "onco-export-"));
  const store = join(dir, "store.gz");
  const kindsList = ["entity", "paper-result", "slice", "cohort-protocol", ...Object.values(COLLECTIONS)];
  const body = (kind: string, v = 1) => JSON.stringify({ kind, v });
  const bodiesBySha = new Map<string, string>();
  const heads = new Map<string, object>();
  const put = (kind: string, v = 1) => {
    const json = body(kind, v), rev = sha256Hex(json);
    bodiesBySha.set(rev, json);
    heads.set(kind, { key: kind + "-1", rev, bytes: Buffer.byteLength(json), ordinal: 0, seq: 1 });
  };
  kindsList.forEach(k => put(k));
  let asked = 0;
  const rpc = (async (op: string, args: { kind?: string; revs?: string[] }) => {
    if (op === "kinds") return [...kindsList];
    if (op === "page") return { rows: [heads.get(args.kind!)], isDone: true, continueCursor: "" };
    asked += args.revs!.length;
    return args.revs!.map(rev => bodiesBySha.get(rev));
  }) as never;
  try {
    const first = await exportSequence(rpc, 1, undefined, store);
    expect(asked).toBe(kindsList.length);
    asked = 0;
    const second = await exportSequence(rpc, 1, undefined, store);
    expect(asked).toBe(0);
    expect(second.summary).toEqual(first.summary);
    put("claim", 2);
    const third = await exportSequence(rpc, 1, undefined, store);
    expect(asked).toBe(1);
    expect(third.records.get("claim")![0].body).toEqual({ kind: "claim", v: 2 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
