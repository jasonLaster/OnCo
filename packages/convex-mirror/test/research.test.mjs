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
      export { checkRoster } from "../src/research-roster.ts";
      export { canonical, sha256 } from "./lib/canonical.js";`,
    resolveDir: fileURLToPath(new URL("../convex", import.meta.url)),
  },
  bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], target: "es2022", write: false,
});
const { research, sandbox, board, prepareRelease, checkRoster, canonical, sha256 } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"),
);

function memory() {
  const tables = { researchJournal: [], researchArtifacts: [], researchReleases: [], researchForecasts: [] };
  const db = {
    insert: (table, doc) => tables[table].push({ ...doc, _id: table + tables[table].length }),
    patch(id, patch) {
      Object.assign(tables.researchForecasts.find(row => row._id === id), patch);
    },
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
        assert.equal(index, { researchJournal: "by_sequence", researchArtifacts: "by_hash",
          researchReleases: "by_slot", researchForecasts: "by_key" }[table]);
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

test("public framing leaves the original statements, evidence and scoring untouched", () => {
  const [original] = edition().cards;
  const root = fixtures[0].node;
  const copy = { ...selected[root.id], title: "Access to library books", question: "Do longer hours increase borrowing?",
    scope: "Compare similar branches with and without longer hours over the same term." };
  const [card] = prepareRelease(fixtures, { [root.id]: copy }, "2026-02-02").cards;
  assert.deepEqual(card, { ...original, ...copy });
  assert.equal(edition().cards[0].title, root.title);
  const other = fixtures.find(r => r.node.kind === "hypothesis" && r.node.id !== root.id && r.node.caseId === root.caseId).node;
  const both = { [root.id]: copy, [other.id]: copy };
  assert.equal(prepareRelease(fixtures, both, "2026-02-02").cards[0].statements.length, 2);
  assert.throws(() => prepareRelease(fixtures, { ...both, [other.id]: { ...copy, scope: "A different test" } },
    "2026-02-02"), /Conflicting public question/);
  assert.throws(() => prepareRelease(fixtures, { [root.id]: { ...copy, title: root.attribution.source.span } },
    "2026-02-02"), /verbatim/);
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

function analysis() {
  const [c] = edition().cards;
  const author = c.statements[0].id;
  const item = c.evidence[0].id;
  const refs = [item];
  return { themes: [{
    id: "books", name: "Fictional library", cases: [c.id], stance: "mixed",
    headline: "More books", lead: "A larger collection is possible.",
    caseFor: { text: "Count of books", refs }, rival: { text: "Count of readers", refs },
    search: { text: "Checked for loans", refs }, verdict: { text: "More books alone do not settle this", refs },
    authors: [{ statement: author, reading: "early", before: "Past release", after: "Next release", refs }],
    events: [{ ref: author, kind: "voice", change: "A prediction" }, { ref: item, kind: "for", change: "A release" }],
    comparison: { earlier: { ref: author, text: "Expected growth" }, later: { ref: item, text: "More books" },
      conclusion: { text: "Growth confirmed", refs } },
    assumptions: [
      { id: "supply", name: "Supply", status: "supported", needs: [], why: "Register", consequence: "Fewer books", refs },
      { id: "loans", name: "Loans", status: "open", needs: ["supply"], why: "Books", consequence: "Less circulation", refs },
    ],
    forecasts: [{ id: "books-call", question: "Will loans rise?", why: "More books", probability: 65,
      issued: "2026-02-02", by: "2026-03-05", resolver: "Library report", url: "https://library.example.org/loans",
      refs, yes: "More loans", no: "Same or fewer loans", unresolved: "Report unavailable" }],
    milestones: [{ event: "Spring loans", ref: item, up: "More", down: "Fewer" }],
  }] };
}
const prepare = (input = analysis(), date = "2026-02-02") => prepareRelease(fixtures, selected, date, input);

test("source removal recalculates the selected claims and keeps author and editorial predictions separate", () => {
  const release = prepare();
  const [c] = release.cards;
  const claim = c.statements[0].claims[0].id;
  assert.equal(c.history.at(-1).status[claim], "supported");
  assert.deepEqual(c.sensitivity, [{ group: c.evidence[0].group, changes: { [claim]: "untested" } }]);
  assert.deepEqual(c.evidence[0].frame, { kind: "inventory", scope: "Library" });
  assert.equal(edition().cards[0].evidence[0].frame, undefined);
  assert.deepEqual(c.history.at(-1).forecasts, { [c.statements[0].id]: "met" });
  assert.doesNotMatch(JSON.stringify(release), /Kestrel|Heron|exact source span|spanSha256|artifactSha256|knownAt|verifier/);
});

test("only reviewed sources can support an analysis, author update, forecast or timeline event", () => {
  function reject(edit, match) {
    const input = analysis();
    edit(input.themes[0]);
    assert.throws(() => prepare(input), match);
  }
  reject(t => t.verdict.refs = ["hidden"], /outside selected/);
  reject(t => t.authors[0].reading = "updated", /own revision/);
  reject(t => t.authors[0].refs = [t.authors[0].statement], /subsequent/);
  reject(t => t.events[0].kind = "for", /mislabels/);
  reject(t => t.comparison.later.ref = t.comparison.earlier.ref, /ordered timeline/);
  reject(t => t.comparison.conclusion.refs = ["private"], /selected sources/);
  reject(t => t.authors[0].statement = "unknown", /Unknown author/);
  reject(t => t.events.push(t.events[0]), /Duplicate timeline/);
  reject(t => t.assumptions[0].needs = ["loans"], /forward assumption/);
  reject(t => t.forecasts.push(t.forecasts[0]), /Duplicate editorial/);
  reject(t => t.forecasts[0].issued = "2026-01-20", /hindsight/);
  reject(t => t.forecasts[0].probability = 100, /100|99/);
  reject(t => t.forecasts[0].by = t.forecasts[0].issued, /invalid dates/);
  reject(t => t.forecasts[0].unresolved = t.forecasts[0].no, /distinct/);
  reject(t => t.caseFor.span = "private", /span/);
  reject(t => t.lead = fixtures[0].node.attribution.source.span, /verbatim/);
  for (const url of ["https://library.example.org/?%74oken=private", "https://library.local", "https://127.0.0.1",
    "https://library.example.org/#access_token=secret", "not a URL"]) {
    reject(t => t.forecasts[0].url = url, /Invalid/);
  }
});

test("a later edition may append a dated decision but cannot drop or rewrite the issued terms", async t => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-02-02T18:00:00Z") });
  const ctx = memory();
  const publish = async (release, expected = null) => {
    const json = canonical(release);
    return board.publish._handler(ctx, { json, hash: await sha256(json), expected });
  };
  const base = prepare();
  const past = structuredClone(base);
  past.analysis.themes[0].forecasts[0].issued = "2026-02-01";
  await assert.rejects(publish(past), /today/);
  const first = await publish(base);
  assert.equal((await publish(base)).changed, false);
  assert.equal(ctx.tables.researchForecasts.length, 1);
  await assert.rejects(publish(edition(), first.hash), /disappear/);
  for (const edit of [{ probability: 66 }, { by: "2026-04-01" }, { why: "Rewritten" }, { yes: "Any loans" }]) {
    const changed = structuredClone(base);
    Object.assign(changed.analysis.themes[0].forecasts[0], edit);
    await assert.rejects(publish(changed, first.hash), /immutable/);
  }
  const outcome = analysis();
  const f = outcome.themes[0].forecasts[0];
  const source = { url: f.url, publisher: "Library", access: "full-primary", date: "2026-03-06" };
  f.decision = { source, reviewed: "2026-03-08", reason: "Loans rose", result: "yes" };
  assert.throws(() => prepare(outcome), /Decision/);
  for (const bad of [{ reviewed: "2026-03-04" }, { source: { ...source, date: "2026-01-01" } },
    { source: { ...source, access: "preview-excerpt" } }, { source: { ...source, date: "2026-03-09" } }]) {
    const invalid = structuredClone(outcome);
    Object.assign(invalid.themes[0].forecasts[0].decision, bad);
    assert.throws(() => prepare(invalid, "2026-03-10"), /Decision/);
  }
  t.mock.timers.setTime(Date.parse("2026-03-10T17:00:00Z"));
  const resolved = prepare(outcome, "2026-03-10");
  const second = await publish(resolved, first.hash);
  assert.deepEqual(JSON.parse(ctx.tables.researchForecasts[0].decision), f.decision);
  assert.equal((await board.current._handler(ctx, {})).hash, second.hash);
  await assert.rejects(publish(base, second.hash), /backdate/);
  f.decision.result = "no";
  await assert.rejects(publish(prepare(outcome, "2026-03-10"), second.hash), /immutable/);
  await board.unpublish._handler(ctx, { expected: second.hash });
  await assert.rejects(publish(base), /immutable/);
  assert.equal((await publish(resolved)).hash, second.hash);
});

test("registry rows have to match the frozen registry entry, issuer evidence and pinned bytes", async () => {
  const day = "2026-01-03";
  const nct = "NCT00000001";
  const trial = { identificationModule: { nctId: nct },
    statusModule: { overallStatus: "RECRUITING", studyFirstPostDateStruct: { date: day }, lastUpdatePostDateStruct: { date: day },
      startDateStruct: { date: day, type: "ACTUAL" }, completionDateStruct: { date: "2027-01" } },
    sponsorCollaboratorsModule: { leadSponsor: { name: "Test Co" } }, designModule: { studyType: "INTERVENTIONAL" },
    conditionsModule: { conditions: ["Test"] }, armsInterventionsModule: { interventions: [{ name: "Product" }] } };
  const record = { nct, date: day, sponsor: "test", product: "Product", enrolling: true };
  const roster = { theme: "books", asOf: "2026-01-08", ref: "snapshot",
    issuers: [{ id: "test", name: "Test", lead: "Test Co", filing: "listing" }], rows: [record] };
  const release = { analysis: { roster } };
  async function captures(count = 1, cover = "TEST on NASDAQ") {
    const store = new Map();
    const inputs = [];
    for (const [id, span] of [["snapshot", JSON.stringify({ totalCount: count, studies: [{ protocolSection: trial }] })],
      ["listing", cover]]) {
      const hash = await sha256(span);
      store.set(hash, new TextEncoder().encode(span));
      inputs.push({ node: { id: "research:" + id, kind: "observation", source: { url: "https://registry.example.org/" + id,
        artifactSha256: hash, spanSha256: hash, method: "verbatim", span } } });
    }
    return () => checkRoster(release, inputs, hash => store.get(hash));
  }
  const check = await captures();
  await check();
  for (const change of [{ product: "Other" }, { nct: "NCT00000002" }, { date: "2026-01-04" }, { enrolling: false },
    { sponsor: "other" }, { firstResult: day }]) {
    roster.rows = [{ ...record, ...change }];
    await assert.rejects(check(), /Unverified trial/);
  }
  roster.rows = [record];
  await assert.rejects((await captures(2))(), /Incomplete registry/);
  await assert.rejects((await captures(1, "TEST"))(), /Listing mismatch/);
  trial.statusModule.startDateStruct.type = "ESTIMATED";
  await assert.rejects((await captures())(), /Unverified trial/);
});
