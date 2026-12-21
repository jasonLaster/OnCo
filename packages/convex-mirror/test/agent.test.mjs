// node --test packages/convex-mirror/test/agent.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: `export * as tools from "./lib/agentTools.js"; export * as agent from "./agent.js";`,
    resolveDir: fileURLToPath(new URL("../convex", import.meta.url)),
  },
  bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], target: "es2022", write: false,
});
const { tools, agent } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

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
