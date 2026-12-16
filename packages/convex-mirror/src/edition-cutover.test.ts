import { exportSequence, fieldOrder, promote, restoreOrder } from "./edition-cutover";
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
