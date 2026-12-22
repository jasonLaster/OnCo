import * as publicExport from "../convex/publicExport.js";
import { siteTables } from "../convex/siteSchema.js";
import { poolChangesetKey } from "./pool-promote";

// This directory is also discovered by the root Vitest suite.
const runner = process.versions.bun ? "bun:test" : "vitest";
const { expect, test }: typeof import("vitest") = await import(runner);

function handlerOf(fn: unknown) {
  return (fn as { _handler: (ctx: unknown, args: unknown) => Promise<unknown> })._handler;
}

type Doc = Record<string, unknown> & { _id: string; _creationTime: number };
type FilterPredicate = (doc: Doc) => boolean;

function createMockDb(seed: Record<string, Array<Record<string, unknown>>> = {}) {
  const tables = new Map<string, Doc[]>();
  const paginateCalls: Array<{ table: string; opts: Record<string, unknown> }> = [];
  let seq = 0;

  for (const [table, rows] of Object.entries(seed)) {
    tables.set(
      table,
      rows.map(row => ({
        _id: `${table}:${++seq}`,
        _creationTime: 1_700_000_000_000 + seq,
        ...row,
      })),
    );
  }

  const listOf = (table: string) => tables.get(table) ?? [];

  function makeQuery(table: string, initialRows: Doc[]) {
    let working = [...initialRows];
    const queryObj = {
      withIndex(_index: string, cb?: (q: unknown) => unknown) {
        const preds: FilterPredicate[] = [];
        let sortByField: string | null = null;
        const builder = {
          eq(field: string, value: unknown) {
            preds.push(doc => doc[field] === value);
            return builder;
          },
          gt(field: string, value: unknown) {
            sortByField = field;
            preds.push(doc => String(doc[field] ?? "") > String(value));
            return builder;
          },
          lte(field: string, value: unknown) {
            preds.push(doc => Number(doc[field]) <= Number(value));
            return builder;
          },
        };
        if (cb) cb(builder);
        working = working.filter(doc => preds.every(p => p(doc)));
        if (sortByField) {
          const f = sortByField;
          working.sort((a, b) => (String(a[f]) < String(b[f]) ? -1 : String(a[f]) > String(b[f]) ? 1 : 0));
        }
        return makeQuery(table, working);
      },
      async unique() {
        if (working.length > 1) throw Error(`Expected unique row in ${table}`);
        return working[0] ?? null;
      },
      async first() {
        return working[0] ?? null;
      },
      async paginate(opts: { cursor: string | null; numItems: number; maximumBytesRead?: number }) {
        paginateCalls.push({ table, opts });
        const start = opts.cursor ? Number(opts.cursor) : 0;
        const slice = working.slice(start, start + opts.numItems);
        const next = start + slice.length;
        const isDone = next >= working.length;
        return {
          page: slice,
          isDone,
          continueCursor: isDone ? "" : String(next),
        };
      },
    };
    return queryObj;
  }

  const ctx = {
    db: {
      query(table: string) {
        return makeQuery(table, listOf(table));
      },
    },
  };

  return { ctx, paginateCalls };
}

test("SITE_EXPORT_TABLES matches the exact 11 siteSchema tables", () => {
  expect(publicExport.SITE_EXPORT_TABLES).toEqual(Object.keys(siteTables));
  expect(publicExport.SITE_EXPORT_TABLES).toHaveLength(11);
});

test("sitePage rejects private and non-allowlisted tables", async () => {
  const { ctx } = createMockDb({
    researchJournal: [{ id: "secret", note: "private" }],
    opsFeedback: [{ id: "fb1" }],
    changesets: [{ key: "cs-edition-1-abc", author: "secret-author", schemaGitSha: "deadbeef" }],
    objects: [{ digest: "abc" }],
    ledgerEvents: [{ digest: "xyz" }],
    evalRuns: [{ id: "e1" }],
    staged: [{ key: "k1" }],
  });
  const sitePage = handlerOf(publicExport.sitePage);

  for (const disallowed of [
    "researchJournal",
    "opsFeedback",
    "changesets",
    "objects",
    "ledgerEvents",
    "evalRuns",
    "staged",
    "revisions",
    "bodies",
    "dataEditions",
    "explorerEntities",
  ]) {
    await expect(
      sitePage(ctx, { table: disallowed, paginationOpts: { cursor: null, numItems: 10 } }),
    ).rejects.toThrow(/Disallowed table/);
  }
});

test("sitePage allows all 9 siteSchema tables, strips _id and _creationTime, and clamps limits", async () => {
  const seed: Record<string, Array<Record<string, unknown>>> = {};
  for (const table of publicExport.SITE_EXPORT_TABLES) {
    seed[table] = [
      { key: `${table}-1`, sha256: "aaa", payloadJson: '{"a":1}' },
      { key: `${table}-2`, sha256: "bbb", payloadJson: '{"a":2}' },
    ];
  }
  const { ctx, paginateCalls } = createMockDb(seed);
  const sitePage = handlerOf(publicExport.sitePage);

  for (const table of publicExport.SITE_EXPORT_TABLES) {
    const res = (await sitePage(ctx, {
      table,
      paginationOpts: { cursor: null, numItems: 9999, maximumBytesRead: 99_000_000 },
    })) as { rows: Array<Record<string, unknown>>; isDone: boolean; continueCursor: string };
    expect(res.rows).toHaveLength(2);
    expect(res.isDone).toBe(true);
    for (const row of res.rows) {
      expect(row).not.toHaveProperty("_id");
      expect(row).not.toHaveProperty("_creationTime");
      expect(row).toHaveProperty("sha256");
    }
  }

  // Verify clamping on numItems <= 500 and maximumBytesRead <= 6_000_000
  expect(paginateCalls).toHaveLength(11);
  for (const call of paginateCalls) {
    expect(call.opts.numItems).toBe(500);
    expect(call.opts.maximumBytesRead).toBe(6_000_000);
  }

  // Omitted maximumBytesRead defaults to 6_000_000; smaller value is preserved
  await sitePage(ctx, { table: "siteContent", paginationOpts: { cursor: null, numItems: 25 } });
  expect(paginateCalls.at(-1)!.opts.numItems).toBe(25);
  expect(paginateCalls.at(-1)!.opts.maximumBytesRead).toBe(6_000_000);

  await sitePage(ctx, {
    table: "siteContent",
    paginationOpts: { cursor: null, numItems: 10, maximumBytesRead: 1_000_000 },
  });
  expect(paginateCalls.at(-1)!.opts.maximumBytesRead).toBe(1_000_000);
});

test("published and edition return sanitized dataEditions summaries or null", async () => {
  const { ctx } = createMockDb({
    sequences: [{ name: "published", value: 34 }],
    dataEditions: [
      {
        seq: 34,
        manifestSha256: "a".repeat(64),
        contentSha256: "b".repeat(64),
        rows: 175000,
        bytes: 250000000,
        parentSeq: 33,
      },
    ],
  });

  const pub = await handlerOf(publicExport.published)(ctx, {});
  expect(pub).toEqual({
    seq: 34,
    manifestSha256: "a".repeat(64),
    contentSha256: "b".repeat(64),
    rows: 175000,
    bytes: 250000000,
    parentSeq: 33,
  });
  expect(pub).not.toHaveProperty("_id");
  expect(pub).not.toHaveProperty("_creationTime");

  const ed34 = await handlerOf(publicExport.edition)(ctx, { seq: 34 });
  expect(ed34).toEqual(pub);

  const missing = await handlerOf(publicExport.edition)(ctx, { seq: 999 });
  expect(missing).toBeNull();
});

test("provenance requires a recorded edition and returns ONLY sourceCommit and cutAt", async () => {
  const ts = 1_797_800_000_123;
  const { ctx } = createMockDb({
    dataEditions: [
      {
        seq: 34,
        manifestSha256: "a".repeat(64),
        contentSha256: "b".repeat(64),
        rows: 10,
        bytes: 100,
      },
    ],
    revisions: [
      {
        kind: "entity",
        key: "tnbc",
        op: "put",
        rev: "r1",
        bytes: 10,
        createdSeq: 34,
        changeset: `cs-edition-${ts}-uuid-1234`,
        author: "private-author",
      },
      {
        kind: "entity",
        key: "unrecorded",
        op: "put",
        rev: "r2",
        bytes: 10,
        createdSeq: 35,
        changeset: `cs-edition-${ts + 1000}-uuid-5678`,
        author: "private-author",
      },
    ],
    changesets: [
      {
        key: `cs-edition-${ts}-uuid-1234`,
        author: "private-author",
        schemaGitSha: "1234567890abcdef1234567890abcdef12345678",
        state: "promoted",
        rows: 10,
        invalid: 0,
      },
      {
        key: `cs-edition-${ts + 1000}-uuid-5678`,
        author: "private-author",
        schemaGitSha: "ffffffffffffffffffffffffffffffffffffffff",
        state: "promoted",
        rows: 1,
        invalid: 0,
      },
    ],
  });

  const prov34 = (await handlerOf(publicExport.provenance)(ctx, { seq: 34 })) as Record<string, unknown>;
  expect(prov34).toEqual({
    sourceCommit: "1234567890abcdef1234567890abcdef12345678",
    cutAt: new Date(ts).toISOString(),
  });
  expect(Object.keys(prov34).sort()).toEqual(["cutAt", "sourceCommit"]);
  expect(prov34).not.toHaveProperty("author");
  expect(prov34).not.toHaveProperty("key");

  // Unrecorded sequence 35 must not expose changeset provenance
  expect(await handlerOf(publicExport.provenance)(ctx, { seq: 35 })).toBeNull();
  expect(await handlerOf(publicExport.provenance)(ctx, { seq: 0 })).toBeNull();
});

test("provenance resolves an edition cut at a pool bundle's sequence from the bundle's changeset", async () => {
  const ts = 1_797_800_000_456;
  const key = poolChangesetKey(["901"], ts, "abcdef01");
  const { ctx } = createMockDb({
    dataEditions: [{ seq: 36, manifestSha256: "a".repeat(64), contentSha256: "b".repeat(64), rows: 10, bytes: 100 }],
    revisions: [{ kind: "paper-result", key: "9/g2", op: "put", rev: "r1", bytes: 10, createdSeq: 36, changeset: key, author: "pool-promote" }],
    changesets: [{ key, author: "pool-promote", schemaGitSha: "1234567890abcdef1234567890abcdef12345678", state: "promoted", rows: 1, invalid: 0 }],
  });
  expect(await handlerOf(publicExport.provenance)(ctx, { seq: 36 })).toEqual({
    sourceCommit: "1234567890abcdef1234567890abcdef12345678",
    cutAt: new Date(ts).toISOString(),
  });
});

test("kinds, page, and bodies enforce recorded editions, clamping, and revs <= 800 cap", async () => {
  const { ctx, paginateCalls } = createMockDb({
    dataEditions: [
      {
        seq: 10,
        manifestSha256: "a".repeat(64),
        contentSha256: "b".repeat(64),
        rows: 2,
        bytes: 20,
      },
    ],
    revisions: [
      {
        kind: "entity",
        key: "a",
        op: "put",
        rev: "rev-a",
        bytes: 10,
        group: "cancer",
        ordinal: 0,
        graphId: "a",
        createdSeq: 5,
        changeset: "cs-edition-1-a",
        author: "bot",
      },
      {
        kind: "entity",
        key: "b",
        op: "put",
        rev: "rev-b",
        bytes: 10,
        group: "cancer",
        ordinal: 1,
        createdSeq: 5,
        supersededSeq: 8,
        changeset: "cs-edition-1-a",
        author: "bot",
      },
      {
        kind: "claim",
        key: "c1",
        op: "put",
        rev: "rev-c",
        bytes: 12,
        createdSeq: 10,
        changeset: "cs-edition-2-b",
        author: "bot",
      },
    ],
    bodies: [
      { rev: "rev-a", json: '{"id":"a"}', bytes: 10 },
      { rev: "rev-c", json: '{"id":"c1"}', bytes: 12 },
    ],
  });

  // kinds returns sorted distinct revision kinds
  const k = await handlerOf(publicExport.kinds)(ctx, {});
  expect(k).toEqual(["claim", "entity"]);

  // page rejects unrecorded edition
  await expect(
    handlerOf(publicExport.page)(ctx, { kind: "entity", seq: 11, paginationOpts: { cursor: null, numItems: 50 } }),
  ).rejects.toThrow(/not recorded/);

  // page filters out superseded rows and clamps numItems to 2000
  const pageRes = (await handlerOf(publicExport.page)(ctx, {
    kind: "entity",
    seq: 10,
    paginationOpts: { cursor: null, numItems: 9999 },
  })) as { rows: Array<Record<string, unknown>>; isDone: boolean };
  expect(pageRes.isDone).toBe(true);
  expect(pageRes.rows).toEqual([
    { key: "a", rev: "rev-a", bytes: 10, group: "cancer", ordinal: 0, graphId: "a", seq: 5 },
  ]);
  expect(paginateCalls.at(-1)!.opts.numItems).toBe(2000);

  // bodies returns matching JSON strings and rejects > 800 revs
  const bodiesRes = await handlerOf(publicExport.bodies)(ctx, { revs: ["rev-a", "rev-c"] });
  expect(bodiesRes).toEqual(['{"id":"a"}', '{"id":"c1"}']);

  const tooMany = Array.from({ length: 801 }, (_, i) => `rev-${i}`);
  await expect(handlerOf(publicExport.bodies)(ctx, { revs: tooMany })).rejects.toThrow(/Too many revisions/);
});
