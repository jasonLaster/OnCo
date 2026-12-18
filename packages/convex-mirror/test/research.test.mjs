// node --test packages/convex-mirror/test/research.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

// Match the deployment's extensionless TS imports on both Node 22 and newer runtimes.
const { outputFiles } = await build({
  stdin: {
    contents: `
      export * as research from "./research.js";
      export * as board from "./researchBoard.js";
      export { sandbox } from "../src/research-sandbox.ts";
      export { prepareRelease } from "../src/research-release.ts";
      export { canonical, sha256 } from "./lib/canonical.js";`,
    resolveDir: fileURLToPath(new URL("../convex", import.meta.url)),
  },
  bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], target: "es2022", write: false,
});
const { research, sandbox, board, prepareRelease, canonical, sha256 } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"),
);

function memory() {
  const tables = { researchJournal: [], researchArtifacts: [], researchReleases: [] };
  const db = {
    insert: (table, doc) => tables[table].push({ ...doc, _id: table + tables[table].length }),
    replace(id, doc) {
      assert.equal(id, tables.researchReleases[0]._id);
      tables.researchReleases[0] = { ...doc, _id: id };
    },
    delete(id) {
      assert.equal(id, tables.researchReleases[0]._id);
      tables.researchReleases.shift();
    },
    query: table => ({
      withIndex(index, where) {
        assert.equal(index, { researchJournal: "by_sequence", researchArtifacts: "by_hash", researchReleases: "by_slot" }[table]);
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

// Model two authors covering one question. Only one has been approved for the public board.
const selected = { [rows[0].node.id]: { question: "Will the count reach the target?", topic: "Library" } };
const fixtures = JSON.parse(JSON.stringify(rows.slice(0, 7)).replaceAll(".example/", ".example.org/"));
const edition = () => prepareRelease(fixtures, selected, "2026-02-02");
for (const { node } of fixtures) {
  const source = node.attribution?.source ?? node.source;
  if (source) source.span += " An exact source span that must remain in the private book.";
}

test("a public selection excludes unapproved authors, their lines, raw captures and review metadata", () => {
  assert.throws(() => prepareRelease(rows, selected, "2026-02-02"), /simulated/);
  assert.throws(() => prepareRelease(fixtures, { "research:unknown": Object.values(selected)[0] }, "2026-02-02"), /matching/);
  const release = edition();
  assert.equal(release.cards.length, 1);
  const [c] = release.cards;
  assert.deepEqual(c.statements.map(s => s.author), ["Finch"]);
  assert.equal(c.statements[0].source.url, fixtures[0].node.attribution.source.url);
  assert.equal(c.evidence[0].lines.length, 1);
  assert.equal(c.history[0].forecasts[c.statements[0].id], "pending");
  assert.equal(c.history.at(-1).forecasts[c.statements[0].id], "met");
  assert.doesNotMatch(JSON.stringify(release), /Kestrel|Heron|exact source span|spanSha256|artifactSha256|knownAt|verifier|reviewer|fetchedAt|location|Practice editor|against a threshold/i);
  const verbatim = structuredClone(fixtures);
  verbatim[0].node.attribution.source.span = verbatim[0].node.statement;
  assert.throws(() => prepareRelease(verbatim, selected, "2026-02-02"), /verbatim/);
});

test("the board reads only the reviewed slot and publication is conditional, reversible and idempotent", async () => {
  assert.equal(board.current.isPublic, true);
  assert.equal(board.publish.isInternal, true);
  assert.equal(board.unpublish.isInternal, true);
  const ctx = memory();
  delete ctx.tables.researchJournal;
  delete ctx.tables.researchArtifacts;
  const read = () => board.current._handler(ctx, {});
  const publish = async (json, expected = null, hash) => board.publish._handler(ctx, {
    json, hash: hash ?? await sha256(json), expected,
  });
  const release = edition();
  const json = canonical(release);
  const hash = await sha256(json);
  assert.equal(await read(), null);
  await assert.rejects(publish(json, null, "a".repeat(64)), /digest/);
  await assert.rejects(publish(json + " "), /canonical/);
  await assert.rejects(publish(canonical({ ...release, asOf: "2026-02-03" })), /Incomplete/);
  await assert.rejects(publish(json.replaceAll("2026-02-02", "2999-01-01")), /future/);
  await assert.rejects(publish(json.replace('"inactive":[]', '"inactive":["private"]')), /outside/);
  await assert.rejects(publish(canonical({ ...release, journal: [] })), /journal/);
  await assert.rejects(publish(json.replace('"publisher":', '"span":"leak","publisher":')), /span/);
  await assert.rejects(publish(json.replace("https://", "https://user:secret@")), /Invalid/);
  await assert.rejects(publish(json.replace("https://", "javascript:")), /Invalid/);
  assert.deepEqual(await publish(json), { changed: true, hash });
  assert.deepEqual(await publish(json), { changed: false, hash });
  assert.deepEqual(await read(), { ...release, hash });
  const next = canonical({ ...release, asOf: "2026-02-03",
    cards: release.cards.map(c => ({ ...c, history: [...c.history, { ...c.history.at(-1), date: "2026-02-03" }] })),
  });
  await assert.rejects(publish(next), /changed/);
  const replacement = await publish(next, hash);
  assert.deepEqual(await read(), { ...JSON.parse(next), hash: replacement.hash });
  await assert.rejects(board.unpublish._handler(ctx, { expected: hash }), /changed/);
  ctx.tables.researchReleases[0].json = json;
  await assert.rejects(read(), /digest/);
  await board.unpublish._handler(ctx, { expected: replacement.hash });
  assert.equal(await read(), null);
});

test("a later author qualification needs a separately approved paraphrase", () => {
  const { id, attribution } = fixtures[0].node;
  const correction = { knownAt: "2026-02-01T13:00:00Z", node: {
    kind: "update", id: "research:qualification", action: "author-qualified", target: id,
    actor: "primary-author", note: "Private review note", attribution: { speaker: attribution.speaker,
      source: { ...attribution.source, url: "https://forecasts.example.org/qualification", published: "2026-02-01",
        fetchedAt: "2026-02-01T12:00:00Z", artifactSha256: "e".repeat(64), span: "Revised forecast" } },
  } };
  const rows = [...fixtures, correction];
  assert.throws(() => prepareRelease(rows, selected, "2026-02-02"), /Missing public paraphrase/);
  const choice = { ...selected[id], revisions: { [correction.node.id]: "Scope clarified" } };
  const release = prepareRelease(rows, { [id]: choice }, "2026-02-02");
  assert.equal(release.cards[0].statements[0].revisions[0].summary, "Scope clarified");
  assert.doesNotMatch(JSON.stringify(release), /Private review note|Revised forecast/);
});
