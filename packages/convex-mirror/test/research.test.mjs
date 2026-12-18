// node --test packages/convex-mirror/test/research.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

// Match the deployment's extensionless TS imports on both Node 22 and newer runtimes.
const { outputFiles } = await build({
  stdin: {
    contents: 'export * as research from "./research.js"; export { sandbox } from "../src/research-sandbox.ts";',
    resolveDir: fileURLToPath(new URL("../convex", import.meta.url)),
  },
  bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], target: "es2022", write: false,
});
const { research, sandbox } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

function memory() {
  const tables = { researchJournal: [], researchArtifacts: [] };
  const db = {
    insert: (table, doc) => tables[table].push(doc),
    query: table => ({
      withIndex(index, where) {
        assert.equal(index, table === "researchJournal" ? "by_sequence" : "by_hash");
        let matches = tables[table];
        const q = { eq(k, v) { matches = matches.filter(row => row[k] === v); return q; } };
        where(q);
        return {
          unique() { assert.ok(matches.length <= 1); return matches[0] ?? null; },
          take(n) { return matches.slice(0, n); },
        };
      },
    }),
  };
  return { db, tables };
}

const book = "sandbox";
const { rows, artifacts } = await sandbox();
const entries = rows.map(r => ({ json: JSON.stringify(r.node), simulatedAt: r.knownAt }));
async function loaded() {
  const ctx = memory();
  for (const [sha256, bytes] of artifacts) {
    const input = { book, bytes: bytes.slice().buffer, sha256 };
    assert.equal(await research.capture._handler(ctx, input), true);
    assert.equal(await research.capture._handler(ctx, input), false);
  }
  return ctx;
}

test("all research functions are internal and observations cannot be read across books", async () => {
  for (const fn of Object.values(research)) assert.equal(fn.isInternal, true);
  const ctx = await loaded();
  assert.deepEqual(await research.append._handler(ctx, { book, entries }), { added: 27, total: 27 });
  const receipt = await research.verify._handler(ctx, { book });
  assert.equal(receipt.artifacts, 18);
  assert.equal(receipt.records, 27);
  assert.deepEqual(await research.read._handler(ctx, { book: "editorial" }), []);
  const read = await research.read._handler(ctx, { book });
  assert.deepEqual(read.map(({ node, knownAt }) => ({ node, knownAt })), rows);
  assert.deepEqual(await research.append._handler(ctx, { book, entries }), { added: 0, total: 27 });
  assert.deepEqual(await research.verify._handler(ctx, { book }), receipt);
});

test("rejects a forged clock, missing bytes, altered bytes and attempts to edit history", async () => {
  const ctx = await loaded();
  const one = entries.slice(0, 1);
  await assert.rejects(research.append._handler(ctx, { book: "editorial", entries: one }), /clock/);
  await assert.rejects(research.append._handler(memory(), { book, entries: one }), /Missing research artifact/);
  await assert.rejects(research.capture._handler(ctx, { book, bytes: new ArrayBuffer(4), sha256: "0".repeat(64) }), /Invalid/);
  await research.append._handler(ctx, { book, entries: one });
  const edit = { ...one[0], json: JSON.stringify({ ...rows[0].node, title: "Changed" }) };
  await assert.rejects(research.append._handler(ctx, { book, entries: [edit] }), /Immutable/);
  await assert.rejects(research.append._handler(ctx, { book, entries: [{ ...one[0], simulatedAt: rows[3].knownAt }] }), /Immutable/);
  const artifact = ctx.tables.researchArtifacts.find(a => a.sha256 === rows[0].node.attribution.source.artifactSha256);
  new Uint8Array(artifact.bytes)[0] ^= 1;
  await assert.rejects(research.verify._handler(ctx, { book }), /Source bytes changed/);
});

test("a full book cannot be silently truncated", async () => {
  const ctx = memory();
  ctx.tables.researchJournal.push(...Array.from({ length: 513 }, (_, seq) => ({ book, seq })));
  await assert.rejects(research.read._handler(ctx, { book }), /exceeds read bound/);
});
