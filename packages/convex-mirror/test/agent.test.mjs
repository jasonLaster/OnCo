// node --test packages/convex-mirror/test/agent.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: `export * as tools from "./lib/agentTools.js"; export * as agent from "./agent.js"; export * as explorer from "./explorer.js";`,
    resolveDir: fileURLToPath(new URL("../convex", import.meta.url)),
  },
  bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], target: "es2022", write: false,
});
const { tools, agent, explorer } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

// A Convex stand-in: explorer queries return canned rows; agent functions run their real handlers on an in-memory table.
function fakeCtx({ claims = ["mst-close", "mst-nipple-margin"] } = {}) {
  const drafts = [];
  const db = {
    query(table) {
      let rows = table === "agentDrafts" ? drafts : claims.map(claimId => ({ claimId }));
      const chain = {
        withIndex(_name, build) {
          const eqs = [];
          const q = { eq(field, value) { eqs.push([field, value]); return q; } };
          build(q);
          rows = rows.filter(r => eqs.every(([f, v]) => r[f] === v));
          return chain;
        },
        take: n => Promise.resolve(rows.slice(0, n)),
        first: () => Promise.resolve(rows[0] ?? null),
        unique: () => Promise.resolve(rows[0] ?? null),
      };
      return chain;
    },
    insert: (table, doc) => { drafts.push(doc); return Promise.resolve("id" + drafts.length); },
  };
  const calls = [];
  const name = ref => ref[Symbol.for("functionName")] ?? String(ref);
  const handler = fn => (fn._handler ?? fn.handler ?? fn);
  return {
    drafts, calls,
    runMutation: (ref, args) => handler(agent.saveDraft)({ db }, args),
    runQuery: (ref, args) => {
      const n = name(ref);
      calls.push([n, args]);
      if (n.includes("sessionDrafts")) return handler(agent.sessionDrafts)({ db }, args);
      if (n.includes("searchClaims")) return Promise.resolve({ totalMatched: 1, hasMore: false, offset: 0, items: [{
        claimId: "mst-close", claimKind: "result", cancer: "breast-cancer", statement: "Close margins.", pmid: "36228963",
        premises: [{ id: "mst-distance-nipple" }], openDefeatersCount: 1, decisions: [{ id: "mastectomy-type-decision" }], body: { long: "x".repeat(20_000) },
      }] });
      if (n.includes("getEntity") && args.entityId === "demo-trial") {
        return Promise.resolve({
          entity: { entityId: "demo-trial", kind: "trial", name: "DEMO-1", nctId: "NCT01234567" },
          payload: {},
          edgesByKind: {},
          totalEdgesLoaded: 0,
          linkedPmids: [],
          paperResults: [],
          trialSpec: {
            trialId: "demo-trial",
            wave: "wave01",
            codeValueCount: 1,
            modelValueCount: 0,
            heldValueCount: 0,
            rejectedValueCount: 0,
            values: [{ path: "fitness.ageMin", value: 18, fillMethod: "code-copied", quote: "Minimum age: 18 Years", sourceUrl: "https://clinicaltrials.gov/study/NCT01234567", grade: "OK" }],
            gaps: ["ecogMax: no value read from the sources."],
          },
        });
      }
      return Promise.resolve(null);
    },
  };
}

const call = async (ctx, name, args) => {
  const out = await tools.handleRpc({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
    (n, a) => agent.callTool(ctx, n, a));
  return { error: out.result.isError, text: out.result.content[0].text };
};

test("initialize, tools/list and notifications follow MCP framing", async () => {
  const init = await tools.handleRpc({ jsonrpc: "2.0", id: 0, method: "initialize", params: { protocolVersion: "2025-06-18" } }, () => {});
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.deepEqual(init.result.capabilities, { tools: {} });
  const list = await tools.handleRpc({ jsonrpc: "2.0", id: 1, method: "tools/list" }, () => {});
  assert.deepEqual(list.result.tools.map(t => t.name), ["search_claims", "get_claim", "search_entities", "get_entity", "get_paper_results",
    "search_decisions", "get_decision", "create_claim", "create_decision", "get_session"]);
  assert.equal(await tools.handleRpc({ jsonrpc: "2.0", method: "notifications/initialized" }, () => {}), null);
  assert.equal((await tools.handleRpc({ jsonrpc: "2.0", id: 2, method: "resources/list" }, () => {})).error.code, -32601);
  assert.equal((await tools.handleRpc({ id: 2, method: "ping" }, () => {})).error.code, -32600);
});

test("arguments are strict and bounded", () => {
  assert.throws(() => tools.checkArgs("search_claims", {}), /query or at least one filter/);
  assert.throws(() => tools.checkArgs("search_claims", { query: "x", sql: "1" }), /Unknown argument: sql/);
  assert.throws(() => tools.checkArgs("search_claims", { query: "x", limit: 99 }), /limit/);
  assert.throws(() => tools.checkArgs("get_paper_results", { pmid: "PMID123" }), /PubMed id digits/);
  assert.throws(() => tools.checkArgs("get_session", {}), /Missing argument: session/);
  assert.throws(() => tools.checkArgs("get_session", { session: "abc" }), /session must be/);
  assert.throws(() => tools.checkArgs("create_claim", { id: "my-claim", statement: "s", premises: ["a"], limitation: "l" }), /draft- prefixed/);
  assert.throws(() => tools.checkArgs("create_claim", { id: "draft-a", statement: "s".repeat(601), premises: ["a"], limitation: "l" }), /600/);
  assert.throws(() => tools.checkArgs("create_decision", { modelId: "draft-d", title: "t",
    options: [{ id: "a", label: "A", supports: [], opposes: [] }] }), /2 to 5/);
  assert.deepEqual(tools.checkArgs("search_claims", { query: " nipple " }), { query: "nipple", cancer: undefined, drug: undefined, kind: undefined, limit: 10, offset: 0 });
});

test("paging rebuilds a long reply exactly", () => {
  const text = "ab".repeat(9000) + "needle" + "cd".repeat(9000);
  let offset = 0, rebuilt = "";
  for (;;) {
    const page = tools.readPage(text, { offset });
    const [, header, rest] = /^\[Text offset=\d+(, nextOffset=(\d+)|, end of result)\]\n/.exec(page);
    rebuilt += page.slice(page.indexOf("\n") + 1);
    if (!rest) break;
    offset = Number(rest);
    assert.ok(header);
  }
  assert.equal(rebuilt, text);
  assert.match(tools.readPage(text, { find: "NEEDLE" }), /needle/);
  assert.equal(tools.readPage("short", {}), "short");
});

test("reads go through the Explorer queries and page long records", async () => {
  const ctx = fakeCtx();
  const search = await call(ctx, "search_claims", { query: "nipple", kind: "result" });
  assert.equal(search.error, false);
  const parsed = JSON.parse(search.text);
  assert.deepEqual(parsed.claims[0], { id: "mst-close", kind: "result", cancer: "breast-cancer", statement: "Close margins.",
    pmids: ["36228963"], premises: ["mst-distance-nipple"], openObjections: 1, decisions: ["mastectomy-type-decision"] });
  assert.deepEqual(ctx.calls[0][1], { q: "nipple", cancer: undefined, drug: undefined, claimKind: "result", limit: 10, offset: 0 });
  const claim = await call(ctx, "get_claim", { id: "mst-close" });
  assert.match(claim.text, /^\[Text offset=0, nextOffset=12000\]/);
  const missing = await call(ctx, "get_entity", { id: "nothing" });
  assert.equal(missing.error, true);
  assert.match(missing.text, /No record/);
  const trial = await call(ctx, "get_entity", { id: "demo-trial" });
  assert.equal(trial.error, false);
  const trialJson = JSON.parse(trial.text);
  assert.equal(trialJson.trialSpec.wave, "wave01");
  assert.equal(trialJson.trialSpec.values[0].fillMethod, "code-copied");
  assert.equal(trialJson.trialSpec.gaps[0], "ecogMax: no value read from the sources.");
});

test("drafts start a session, cite only known claims and read back", async () => {
  const ctx = fakeCtx();
  const bad = await call(ctx, "create_claim", { id: "draft-a", statement: "S", premises: ["not-a-claim"], limitation: "L" });
  assert.equal(bad.error, true);
  assert.match(bad.text, /Unknown claim ids: not-a-claim/);
  assert.equal(ctx.drafts.length, 0);

  const first = JSON.parse((await call(ctx, "create_claim", { id: "draft-a", statement: "S", premises: ["mst-close"], limitation: "L" })).text);
  assert.match(first.session, /^s-[0-9a-f]{32}$/);
  const session = first.session;
  const dup = await call(ctx, "create_claim", { session, id: "draft-a", statement: "S", premises: ["mst-close"], limitation: "L" });
  assert.match(dup.text, /already exists/);

  const decision = await call(ctx, "create_decision", { session, modelId: "draft-d1", title: "Keep or remove the nipple",
    options: [{ id: "keep", label: "Keep", supports: ["draft-a"], opposes: [] }, { id: "remove", label: "Remove", supports: ["mst-nipple-margin"], opposes: [] }],
    patientQuestions: [{ ask: "Pathologist", question: "Is the margin final?", impact: "Final DCIS at ink favours removal." }] });
  assert.equal(decision.error, false, decision.text);
  const revision = await call(ctx, "create_decision", { session, modelId: "draft-d2", revises: "draft-a", title: "T",
    options: [{ id: "a", label: "A", supports: [], opposes: [] }, { id: "b", label: "B", supports: [], opposes: [] }] });
  assert.match(revision.text, /revises must name an earlier draft decision/);

  const other = JSON.parse((await call(ctx, "create_claim", { id: "draft-a", statement: "S", premises: ["mst-close"], limitation: "L" })).text);
  assert.notEqual(other.session, session);
  const read = JSON.parse((await call(ctx, "get_claim", { id: "draft-a", session })).text);
  assert.equal(read.statement, "S");
  const listed = JSON.parse((await call(ctx, "get_session", { session })).text);
  assert.deepEqual(listed.drafts.map(d => d.id), ["draft-a", "draft-d1"]);
  assert.equal((await call(ctx, "get_claim", { id: "draft-a" })).error, true);
});

test("explorer trialSpecs handlers upsert, hydrate sourceIndex, attach on getEntity, and prune", async () => {
  const tables = {
    trialSpecs: [],
    explorerEntities: [{
      _id: "ent-1", entityId: "demo-trial", kind: "trial", name: "DEMO-1", tldr: "Demo",
      nctId: "NCT01234567", hasFullText: false, resultCount: 0, conflictCount: 0, edgeCount: 0,
      tags: [], sha256: "e1", payload: JSON.stringify({ id: "demo-trial", kind: "trial", name: "DEMO-1" }),
    }, {
      _id: "ent-2", entityId: "demo-trial-2", kind: "trial", name: "DEMO-2 (shared NCT)", tldr: "Demo 2",
      nctId: "NCT01234567", hasFullText: false, resultCount: 0, conflictCount: 0, edgeCount: 0,
      tags: [], sha256: "e2", payload: JSON.stringify({ id: "demo-trial-2", kind: "trial", name: "DEMO-2" }),
    }],
    explorerEdges: [],
  };
  let nextId = 1;
  let lastPaginateNumItems = null;
  const db = {
    query(table) {
      let rows = [...(tables[table] ?? [])];
      const chain = {
        withIndex(_name, build) {
          const eqs = [];
          const q = { eq(field, value) { eqs.push([field, value]); return q; } };
          build(q);
          rows = rows.filter(r => eqs.every(([f, v]) => r[f] === v));
          return chain;
        },
        take: n => Promise.resolve(rows.slice(0, n)),
        first: () => Promise.resolve(rows[0] ?? null),
        unique: () => Promise.resolve(rows[0] ?? null),
        paginate: ({ numItems }) => { lastPaginateNumItems = numItems; return Promise.resolve({ page: rows.slice(0, numItems), isDone: true, continueCursor: "" }); },
      };
      return chain;
    },
    insert(table, doc) {
      const id = `${table}-${nextId++}`;
      (tables[table] ??= []).push({ _id: id, ...doc });
      return Promise.resolve(id);
    },
    replace(id, doc) {
      for (const list of Object.values(tables)) {
        const idx = list.findIndex(r => r._id === id);
        if (idx >= 0) { list[idx] = { _id: id, ...doc }; return Promise.resolve(); }
      }
      return Promise.resolve();
    },
    delete(id) {
      for (const list of Object.values(tables)) {
        const idx = list.findIndex(r => r._id === id);
        if (idx >= 0) { list.splice(idx, 1); return Promise.resolve(); }
      }
      return Promise.resolve();
    },
  };
  const h = fn => fn._handler ?? fn.handler ?? fn;
  const payload = {
    specId: "trial:demo-trial",
    trialId: "demo-trial",
    nctId: "NCT01234567",
    studyLabel: "DEMO-1",
    authorityKind: "randomized-protocol",
    gateStrength: "trial-eligibility",
    wave: "wave01",
    spec: {
      specId: "trial:demo-trial",
      sources: [{ label: "ClinicalTrials.gov NCT01234567", url: "https://clinicaltrials.gov/study/NCT01234567", text: "Minimum age: 18 Years", section: "inclusion", checkedOn: "2026-12-22" }],
    },
    values: [{ path: "fitness.ageMin", value: 18, fillMethod: "code-copied", sourceIndex: 0, grade: "OK" }],
    gaps: ["ecogMax: no value read from the sources."],
  };
  const entry = {
    trialId: "demo-trial", nctId: "NCT01234567", studyLabel: "DEMO-1",
    authorityKind: "randomized-protocol", gateStrength: "trial-eligibility", wave: "wave01",
    codeValueCount: 1, modelValueCount: 0, heldValueCount: 2, rejectedValueCount: 1, hasGate: false,
    sha256: "sha-1", payloadJson: JSON.stringify(payload),
  };

  const r1 = await h(explorer.upsertTrialSpecs)({ db }, { entries: [entry] });
  assert.deepEqual(r1, { inserted: 1, updated: 0, unchanged: 0 });
  const r2 = await h(explorer.upsertTrialSpecs)({ db }, { entries: [entry] });
  assert.deepEqual(r2, { inserted: 0, updated: 0, unchanged: 1 });

  const hashes = await h(explorer.trialSpecHashes)({ db }, { numItems: 500 });
  assert.equal(lastPaginateNumItems, 200);
  assert.deepEqual(hashes.rows, [{ trialId: "demo-trial", sha256: "sha-1" }]);

  const spec = await h(explorer.getTrialSpec)({ db }, { nctId: "nct01234567" });
  assert.equal(spec.values[0].quote, "Minimum age: 18 Years");
  assert.equal(spec.values[0].sourceUrl, "https://clinicaltrials.gov/study/NCT01234567");
  assert.equal(spec.values[0].section, "inclusion");
  // Quotes are not duplicated in spec.sources.
  assert.equal(spec.spec.sources, undefined);

  const ent = await h(explorer.getEntity)({ db }, { entityId: "demo-trial" });
  assert.equal(ent.trialSpec.trialId, "demo-trial");
  assert.equal(ent.trialSpec.values[0].fillMethod, "code-copied");
  assert.equal(ent.trialSpec.gaps[0], "ecogMax: no value read from the sources.");
  assert.equal(ent.trialSpec.spec.sources, undefined);

  // Another trial sharing the same NCT id must NOT receive demo-trial's spec.
  const sibling = await h(explorer.getEntity)({ db }, { entityId: "demo-trial-2" });
  assert.equal(sibling.trialSpec, undefined);

  const pruned = await h(explorer.pruneTrialSpecs)({ db }, { trialIds: ["demo-trial"] });
  assert.deepEqual(pruned, { deleted: 1 });
  assert.equal(await h(explorer.getTrialSpec)({ db }, { trialId: "demo-trial" }), null);
});
