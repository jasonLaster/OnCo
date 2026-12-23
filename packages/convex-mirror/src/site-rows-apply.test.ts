import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as site from "../convex/site.js";
import { applySiteRows, readSiteRows, type SiteRowsFile } from "./site-rows-apply";

const read = () => JSON.parse(readFileSync(new URL("../../../src/data/corrections/conditional-age-2026-12-22.site-rows.json", import.meta.url), "utf8")) as SiteRowsFile;
const handlerOf = (fn: unknown) => (fn as { _handler: (ctx: unknown, args: unknown) => Promise<unknown> })._handler;

/** A table at the base hashes, written by the server's own mutation, which rolls back when it throws. */
function live(file: SiteRowsFile, beforeWrite?: (docs: Map<string, Record<string, unknown>>) => void) {
  let docs = new Map<string, Record<string, unknown>>(file.rows.map(r => [r.key, { _id: r.key, key: r.key, sha256: r.baseSha256 }]));
  docs.set("other", { _id: "other", key: "other", sha256: "z" });
  const rpc = async <T>(op: string, args: Record<string, unknown> = {}): Promise<T> => {
    if (op === "siteHashes") return { rows: [...docs.values()].map(d => ({ key: d.key, sha256: d.sha256 })), isDone: true, continueCursor: "" } as T;
    beforeWrite?.(docs);
    const next = new Map([...docs].map(([k, d]) => [k, { ...d }]));
    const db = {
      query: () => ({ withIndex: (_: string, f: (q: unknown) => unknown) => {
        let key = "";
        f({ eq: (_field: string, value: string) => { key = value; } });
        const one = async () => next.get(key) ?? null;
        return { unique: one, first: one };
      } }),
      insert: async (_: string, doc: Record<string, unknown>) => { next.set(doc.key as string, { ...doc, _id: doc.key }); },
      patch: async (id: string, patch: Record<string, unknown>) => { Object.assign(next.get(id)!, patch); },
    };
    const out = await handlerOf(site.siteUpsertBatch)({ db }, args);
    docs = next;
    return out as T;
  };
  return { rpc, get: (key: string) => docs.get(key)?.sha256, size: () => docs.size };
}

test("replaces the named rows only, and a second run changes nothing", async () => {
  const file = read();
  const db = live(file);
  expect(await applySiteRows(db.rpc, file)).toEqual({ inserted: 0, updated: 10, unchanged: 0 });
  expect(await applySiteRows(db.rpc, file)).toEqual({ inserted: 0, updated: 0, unchanged: 10 });
  expect(db.get("other")).toBe("z");
  expect(db.size()).toBe(11);
});

test("writes nothing when a row moved or went missing, even between the read and the write", async () => {
  const file = read();
  const key = file.rows[9].key;
  for (const change of [
    (docs: Map<string, Record<string, unknown>>) => { docs.get(key)!.sha256 = "moved"; },
    (docs: Map<string, Record<string, unknown>>) => { docs.delete(key); },
  ]) {
    const db = live(file, change);
    await expect(applySiteRows(db.rpc, file)).rejects.toThrow(/moved or is missing/);
    expect(db.get(file.rows[0].key)).toBe(file.rows[0].baseSha256);
    // The first read now sees the change and names the row.
    await expect(applySiteRows(db.rpc, file)).rejects.toThrow(key);
  }
});

test("refuses an altered, repeated or misfiled row", () => {
  const altered = read();
  altered.rows[0].payloadJson += " ";
  expect(() => readSiteRows(altered)).toThrow("hash does not match");
  const repeated = read();
  repeated.rows.push(repeated.rows[0]);
  expect(() => readSiteRows(repeated)).toThrow("named twice");
  const misfiled = read();
  const { sha256: _sha, baseSha256, ...row } = { ...misfiled.rows[0], payloadJson: misfiled.rows[1].payloadJson };
  misfiled.rows[0] = { ...row, sha256: createHash("sha256").update(JSON.stringify(row)).digest("hex"), baseSha256 };
  expect(() => readSiteRows(misfiled)).toThrow("another cohort");
});
