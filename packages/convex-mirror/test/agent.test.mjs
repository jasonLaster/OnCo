// node --test packages/convex-mirror/test/agent.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: `export * as tools from "./lib/agentTools.js"; export * as agent from "./agent.js"; export * as explorer from "./explorer.js"; export * as provenance from "./lib/backfillProvenance.js";`,
    resolveDir: fileURLToPath(new URL("../convex", import.meta.url)),
  },
  bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], target: "es2022", write: false,
});
const { tools, agent, explorer, provenance } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));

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
  assert.deepEqual(list.result.tools.map(t => t.name), ["get_clinical_dossier", "check_trial_fit_and_safety", "verify_argument", "search_claims", "get_claim", "search_entities", "get_entity", "get_paper_results",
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
  assert.throws(() => tools.checkArgs("get_paper_results", { pmid: "19269519", include_provenance: "yes" }), /true or false/);
  assert.equal(tools.checkArgs("get_paper_results", { pmid: "19269519" }).include_provenance, undefined);
  assert.equal(tools.checkArgs("get_paper_results", { pmid: "19269519", include_provenance: true }).include_provenance, true);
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

test("the evidence checks read through internal records, not whole entity pages", async () => {
  const records = {
    laura: { id: "laura", kind: "trial", name: "LAURA", nct: "NCT03521154", entryRules: [] },
    "1000001": { id: "p1", kind: "paper", pmid: "1000001", name: "Osimertinib after chemoradiotherapy", year: 2024, trials: ["laura"] },
  };
  const seen = [];
  const ctx = { runQuery: async (ref, args) => {
    const n = ref[Symbol.for("functionName")] ?? String(ref);
    seen.push(n);
    if (n.includes("searchEntities")) return { items: [{ entityId: "flaura", name: "FLAURA" }, { entityId: "laura", name: "LAURA", nctId: "NCT03521154" }] };
    if (n.includes("evidenceRecord")) return records[args.entityId ?? args.pmid] ?? null;
    if (n.includes("trialPapers")) return [records["1000001"]];
    if (n.includes("getPaperResults")) return { rows: [{ body: { id: "pfs", kind: "relative-effect", endpoint: "Progression-free survival", estimate: 0.16, source: { text: "hazard ratio 0.16" } } }] };
    if (n.includes("searchClaims")) return { items: [{ claimId: "c", defeaters: [{ id: "d", status: "open", statement: "Survival is immature." }] }] };
    return null;
  } };
  const found = JSON.parse((await call(ctx, "get_clinical_dossier", { trial: "LAURA" })).text);
  assert.deepEqual(found.trials.map(t => t.id), ["laura"]);
  assert.equal(found.results[0].estimate, 0.16);
  assert.equal(found.openObjections[0].id, "d");
  const checked = JSON.parse((await call(ctx, "verify_argument", { draft_answer: "LAURA (PMID 1000001, PMID 7654321).", regimen: ["FOLFOX"], patient_factors: [], key_chart_facts: ["EGFR exon 19 deletion"], trials: ["LAURA"] })).text);
  assert.deepEqual(checked.uncoveredChartFacts, [{ fact: "EGFR exon 19 deletion", notMentioned: ["EGFR"] }]);
  assert.deepEqual(checked.unverifiedIds, ["PMID 7654321"]);
  assert.ok(checked.omittedSafetyGates.some(g => g.gate === "dpyd-before-fluoropyrimidine"));
  assert.ok(!seen.some(n => n.includes("getEntity")));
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

test("getPaperResults backfill provenance is opt-in, excludes inferred entries, handles missing sidecars, and caps output", async () => {
  const pmid = "19269519";
  const pmidNoSidecar = "20525992";
  const pmidNoBackfillFacets = "30000001";
  const tables = {
    heads: [
      { kind: "paper-result", key: `${pmid}/r1`, group: pmid, ordinal: 0, rev: "rev-1", seq: 1, status: "live" },
      { kind: "paper-result", key: `${pmidNoSidecar}/r1`, group: pmidNoSidecar, ordinal: 0, rev: "rev-2", seq: 1, status: "live" },
      { kind: "paper-result", key: `${pmidNoBackfillFacets}/r1`, group: pmidNoBackfillFacets, ordinal: 0, rev: "rev-3", seq: 1, status: "live" },
    ],
    bodies: [
      { rev: "rev-1", json: JSON.stringify({ id: "r1", endpoint: "OS", estimate: 0.91 }) },
      { rev: "rev-2", json: JSON.stringify({ id: "r1", endpoint: "PFS", estimate: 0.72 }) },
      { rev: "rev-3", json: JSON.stringify({ id: "r1", endpoint: "ORR", estimate: 0.45 }) },
    ],
    explorerEvidenceIndex: [
      {
        kind: "paper-result", key: `${pmid}/r1`, group: pmid, rev: "rev-1",
        timeOrigin: "randomization", timeOriginInferred: true,
        hasSubgroup: true, subgroupFamily: "Age",
        subgroupTimingAt: "baseline-clinical", subgroupTimingInferred: true,
        subgroupFormedAt: "before-randomization", subgroupFormedAtInferred: true,
        subgroupPrespecified: true,
      },
      {
        kind: "paper-result", key: `${pmidNoSidecar}/r1`, group: pmidNoSidecar, rev: "rev-2",
        timeOrigin: "randomization", timeOriginInferred: true,
      },
      {
        kind: "paper-result", key: `${pmidNoBackfillFacets}/r1`, group: pmidNoBackfillFacets, rev: "rev-3",
        endpointCode: "orr", endpointCodeFrom: "review",
      },
    ],
    explorerEntities: [
      { entityId: "paper-19269519", kind: "paper", name: "Trial A", tldr: "T", pmid, hasFullText: true, resultCount: 1, conflictCount: 0, edgeCount: 0, tags: [] },
    ],
    backfillSidecars: [
      {
        pmid, pmcid: "PMC2668947", model: "claude-sonnet-5-6", effort: "low",
        entryCount: 6, quotedCount: 4, sha256: "s1",
        payloadJson: JSON.stringify({
          pmid, pmcid: "PMC2668947", model: "claude-sonnet-5-6", effort: "low",
          entries: [
            // Quoted surfaced analysis.timeOrigin with matching full audit in backfillProvenance
            { target: "analysis", id: "analysis-quoted-1", field: "timeOrigin", value: "randomization", basis: "quoted", quote: "OS was defined as time from randomisation to death." },
            // Inferred analysis.timeOrigin -> MUST be excluded
            { target: "analysis", id: "analysis-inferred-1", field: "timeOrigin", value: "surgery", basis: "inferred", quote: "30-day postoperative mortality was 2%." },
            // Quoted non-surfaced field (analysisSet) -> MUST be excluded (not returned by getPaperResults)
            { target: "analysis", id: "analysis-quoted-1", field: "analysisSet", value: "intention-to-treat", basis: "quoted", quote: "All analyses were by intention to treat." },
            // Quoted surfaced subgroupFamily.prespecified with NO backfillProvenance row -> audit must be "unknown"
            { target: "subgroupFamily", id: "family-unlinked-1", field: "prespecified", value: true, basis: "quoted", quote: "Subgroup analyses by age were prespecified." },
            // Quoted baseline -> MUST be excluded
            { target: "baseline", variable: "Age", level: "<65", arm: "Arm A", n: 50, armN: 100, table: "Table 1", basis: "quoted", quote: "<65: 50" },
            // Quoted subgroupFamily.timing.at already filled by rule -> rule takes precedence
            { target: "subgroupFamily", id: "family-rule-1", field: "timing.at", value: "baseline-clinical", basis: "quoted", quote: "Age at randomisation." },
          ],
        }),
      },
    ],
    backfillProvenance: [
      {
        key: `${pmid}:analysis:analysis-quoted-1:claude-sonnet-5-6:aaa111`,
        pmid, target: "analysis", entryId: "analysis-quoted-1", model: "claude-sonnet-5-6",
        effort: "low", audit: "full", auditModel: "claude-sonnet-5-6", date: "2026-12-21",
        sha256: "p1",
        payloadJson: JSON.stringify({ pmid, target: "analysis", id: "analysis-quoted-1", fields: ["timeOrigin", "analysisSet"], model: "claude-sonnet-5-6", effort: "low", audit: "full", auditModel: "claude-sonnet-5-6", date: "2026-12-21" }),
      },
      {
        key: `${pmid}:baseline:Table 1|Age:claude-sonnet-5-6:bbb222`,
        pmid, target: "baseline", entryId: "Table 1|Age", model: "claude-sonnet-5-6",
        effort: "low", audit: "full", auditModel: "claude-sonnet-5-6", date: "2026-12-21",
        sha256: "p2",
        payloadJson: JSON.stringify({ pmid, target: "baseline", id: "Table 1|Age", fields: ["baseline"], model: "claude-sonnet-5-6", effort: "low", audit: "full", auditModel: "claude-sonnet-5-6", date: "2026-12-21" }),
      },
      {
        key: `${pmid}:subgroupFamily:family-rule-1:script:v3-rules-1:ccc333`,
        pmid, target: "subgroupFamily", entryId: "family-rule-1", model: "script:v3-rules-1",
        effort: "low", audit: "script", date: "2026-12-21",
        sha256: "p3",
        payloadJson: JSON.stringify({ pmid, target: "subgroupFamily", id: "family-rule-1", fields: ["timing.at", "timing.formedAt"], model: "script:v3-rules-1", effort: "low", audit: "script", auditModel: null, date: "2026-12-21" }),
      },
    ],
  };

  const queriedTables = [];
  const db = {
    query(table) {
      queriedTables.push(table);
      let rows = [...(tables[table] ?? [])];
      const chain = {
        withIndex(_name, build) {
          const ops = [];
          const q = {
            eq(field, value) { ops.push(["eq", field, value]); return q; },
            gte(field, value) { ops.push(["gte", field, value]); return q; },
            lt(field, value) { ops.push(["lt", field, value]); return q; },
          };
          build(q);
          rows = rows.filter(r => ops.every(([op, f, v]) => {
            if (op === "eq") return r[f] === v;
            if (op === "gte") return r[f] >= v;
            if (op === "lt") return r[f] < v;
            return true;
          }));
          return chain;
        },
        take: n => Promise.resolve(rows.slice(0, n)),
        first: () => Promise.resolve(rows[0] ?? null),
        unique: () => Promise.resolve(rows[0] ?? null),
      };
      return chain;
    },
  };
  const h = fn => fn._handler ?? fn.handler ?? fn;

  // 1. Default call (includeProvenance omitted / false): zero reads on backfillSidecars or backfillProvenance.
  queriedTables.length = 0;
  const defRes = await h(explorer.getPaperResults)({ db }, { pmid });
  assert.equal(defRes.rows.length, 1);
  assert.equal(defRes.backfillProvenance, undefined);
  assert.equal(queriedTables.includes("backfillSidecars"), false);
  assert.equal(queriedTables.includes("backfillProvenance"), false);

  // 2. Opted-in call via MCP tool passes includeProvenance: true only when requested.
  const mcpCalls = [];
  const mcpCtx = {
    runQuery: (ref, args) => {
      mcpCalls.push(args);
      return h(explorer.getPaperResults)({ db }, args);
    },
  };
  const mcpDefault = JSON.parse((await call(mcpCtx, "get_paper_results", { pmid })).text);
  assert.equal(mcpDefault.backfillProvenance, undefined);
  assert.equal(mcpCalls[0].includeProvenance, undefined);

  const mcpOptIn = JSON.parse((await call(mcpCtx, "get_paper_results", { pmid, include_provenance: true })).text);
  assert.equal(mcpCalls[1].includeProvenance, true);
  const bp = mcpOptIn.backfillProvenance;
  assert.equal(bp.pmcid, "PMC2668947");
  assert.equal(bp.truncated, false);
  assert.equal(bp.omittedCount, 0);

  // Rule fills included with exact stored audit ("script") and no fabricated quote
  const ruleAt = bp.entries.find(e => e.id === "family-rule-1" && e.field === "timing.at");
  assert.deepEqual(ruleAt, {
    target: "subgroupFamily", id: "family-rule-1", field: "timing.at", facetField: "subgroupTimingAt",
    fillMethod: "rule", model: "script:v3-rules-1", audit: "script", date: "2026-12-21",
  });
  const ruleFormed = bp.entries.find(e => e.id === "family-rule-1" && e.field === "timing.formedAt");
  assert.equal(ruleFormed.fillMethod, "rule");
  assert.equal(ruleFormed.facetField, "subgroupFormedAt");

  // Quoted sidecar entry with provenance record gets verbatim quote + exact audit + auditModel
  const quotedOrigin = bp.entries.find(e => e.id === "analysis-quoted-1" && e.field === "timeOrigin");
  assert.deepEqual(quotedOrigin, {
    target: "analysis", id: "analysis-quoted-1", field: "timeOrigin", facetField: "timeOrigin",
    value: "randomization", fillMethod: "model-quoted",
    quote: "OS was defined as time from randomisation to death.",
    model: "claude-sonnet-5-6", audit: "full", auditModel: "claude-sonnet-5-6", date: "2026-12-21",
  });

  // Quoted sidecar entry with NO provenance record reports audit: "unknown" (never guessed)
  const unlinked = bp.entries.find(e => e.id === "family-unlinked-1" && e.field === "prespecified");
  assert.equal(unlinked.fillMethod, "model-quoted");
  assert.equal(unlinked.audit, "unknown");
  assert.equal(unlinked.auditModel, undefined);

  // Inferred entries, non-surfaced fields (analysisSet), and baseline entries are excluded
  assert.equal(bp.entries.some(e => e.id === "analysis-inferred-1"), false);
  assert.equal(bp.entries.some(e => e.field === "analysisSet"), false);
  assert.equal(bp.entries.some(e => e.target === "baseline"), false);
  assert.equal(bp.entries.length, 4);

  // 3. Paper with no sidecar and no provenance rows reports empty entries + unknown note
  const noSidecarRes = await h(explorer.getPaperResults)({ db }, { pmid: pmidNoSidecar, includeProvenance: true });
  assert.deepEqual(noSidecarRes.backfillProvenance.entries, []);
  assert.equal(noSidecarRes.backfillProvenance.truncated, false);
  assert.match(noSidecarRes.backfillProvenance.note, /unknown backfill provenance/);

  // 4. Paper whose returned rows carry no backfilled/inferred facets skips backfill tables entirely (0 extra reads)
  queriedTables.length = 0;
  const noFacetsRes = await h(explorer.getPaperResults)({ db }, { pmid: pmidNoBackfillFacets, includeProvenance: true });
  assert.deepEqual(noFacetsRes.backfillProvenance.entries, []);
  assert.equal(queriedTables.includes("backfillSidecars"), false);
  assert.equal(queriedTables.includes("backfillProvenance"), false);

  // 5. Response size cap truncates large provenance sets cleanly
  const manyEntries = Array.from({ length: 150 }, (_, i) => ({
    target: "analysis", id: `analysis-${i}`, field: "timeOrigin", value: "randomization",
    basis: "quoted", quote: "Q".repeat(250) + ` #${i}`,
  }));
  const capped = provenance.buildBackfillProvenance({
    rows: [{ facets: { timeOrigin: "randomization", timeOriginInferred: true } }],
    sidecarRow: { pmid: "99999999", pmcid: "PMC1", model: "claude-sonnet-5-6", quotedCount: 150, payloadJson: JSON.stringify({ pmid: "99999999", pmcid: "PMC1", model: "claude-sonnet-5-6", effort: "low", entries: manyEntries }) },
    provenanceRows: [],
  });
  assert.equal(capped.truncated, true);
  assert.ok(capped.omittedCount > 0);
  assert.ok(capped.entries.length <= provenance.MAX_PROVENANCE_ENTRIES);
  assert.ok(JSON.stringify(capped.entries).length <= provenance.MAX_PROVENANCE_BYTES + 500);
});

test("backfill provenance drops an entry no returned row could be showing", async () => {
  const provenance = await import("../convex/lib/backfillProvenance.js");
  const sidecarRow = { pmcid: "PMC1", quotedCount: 1, payloadJson: JSON.stringify({ model: "m", entries: [
    { target: "analysis", id: "analysis-1", field: "timeOrigin", value: "surgery", basis: "quoted", quote: "q" },
  ] }) };
  const rows = [{ facets: { timeOrigin: "randomization", timeOriginInferred: true } }];
  assert.deepEqual(provenance.buildBackfillProvenance({ rows, sidecarRow }).entries, []);
});

test("MCP search_entities prevents trial substring and secondary-link leaks (LAURA, CLL13, CHOPIN)", async () => {
  const entities = [
    { entityId: "laura", kind: "trial", name: "LAURA", tldr: "Osimertinib after chemoradiotherapy in stage III EGFR NSCLC", searchText: "laura LAURA osimertinib stage III EGFR NSCLC", hasFullText: false, resultCount: 4, conflictCount: 0, edgeCount: 20, tags: [] },
    { entityId: "flaura", kind: "trial", name: "FLAURA", tldr: "First-line osimertinib in EGFR NSCLC; compared with LAURA", searchText: "flaura FLAURA osimertinib EGFR NSCLC compared with LAURA", hasFullText: false, resultCount: 5, conflictCount: 0, edgeCount: 25, tags: [] },
    { entityId: "adaura", kind: "trial", name: "ADAURA", tldr: "Adjuvant osimertinib in resected EGFR NSCLC; see LAURA", searchText: "adaura ADAURA osimertinib EGFR NSCLC see LAURA", hasFullText: false, resultCount: 5, conflictCount: 0, edgeCount: 24, tags: [] },
    { entityId: "aurelia", kind: "trial", name: "AURELIA", tldr: "Bevacizumab plus chemotherapy in platinum-resistant ovarian cancer", searchText: "aurelia AURELIA bevacizumab ovarian cancer", hasFullText: false, resultCount: 3, conflictCount: 0, edgeCount: 15, tags: [] },
    { entityId: "paper-laura-2024", kind: "paper", name: "Osimertinib after Chemoradiotherapy in Stage III EGFR-Mutated NSCLC (LAURA)", tldr: "LAURA primary report", searchText: "paper-laura-2024 LAURA osimertinib", pmid: "38828946", hasFullText: true, resultCount: 4, conflictCount: 0, edgeCount: 10, tags: [] },
    { entityId: "gaia-cll13", kind: "trial", name: "GAIA/CLL13", tldr: "Time-limited venetoclax combinations in fit treatment-naive CLL", searchText: "gaia-cll13 GAIA CLL13 venetoclax CLL", hasFullText: false, resultCount: 3, conflictCount: 0, edgeCount: 18, tags: [] },
    { entityId: "cll14", kind: "trial", name: "CLL14", tldr: "Venetoclax-obinutuzumab in unfit CLL; distinct from CLL13", searchText: "cll14 CLL14 venetoclax obinutuzumab CLL distinct from CLL13", hasFullText: false, resultCount: 6, conflictCount: 0, edgeCount: 22, tags: [] },
    { entityId: "chopin", kind: "trial", name: "CHOPIN", tldr: "Melphalan PHP plus ipilimumab and nivolumab in uveal melanoma", searchText: "chopin CHOPIN melphalan PHP ipilimumab nivolumab uveal melanoma", hasFullText: false, resultCount: 3, conflictCount: 0, edgeCount: 12, tags: [] },
    { entityId: "polarix", kind: "trial", name: "POLARIX", tldr: "Pola-R-CHP vs R-CHOP in previously untreated DLBCL", searchText: "polarix POLARIX pola-R-CHP vs R-CHOP in previously untreated DLBCL", hasFullText: false, resultCount: 4, conflictCount: 2, edgeCount: 20, tags: [] },
    { entityId: "chop-in-dlbcl", kind: "trial", name: "CHOP in DLBCL", tldr: "Historical CHOP in DLBCL regimen", searchText: "chop-in-dlbcl CHOP in DLBCL", hasFullText: false, resultCount: 1, conflictCount: 0, edgeCount: 4, tags: [] },
    { entityId: "checkmate-274", kind: "trial", name: "CheckMate 274", tldr: "Adjuvant nivolumab in urothelial carcinoma", searchText: "checkmate-274 CheckMate 274 adjuvant nivolumab urothelial carcinoma", hasFullText: false, resultCount: 4, conflictCount: 0, edgeCount: 16, tags: [] },
  ];

  // Simulate an overly permissive search index that returns substring and secondary-mention candidates.
  const db = {
    query(table) {
      assert.equal(table, "explorerEntities");
      return {
        withIndex(index, build) {
          let value = "";
          build({ eq: (_field, v) => (value = v) });
          const rows = entities.filter(r =>
            index === "by_entity_id"
              ? r.entityId === value
              : index === "by_name"
                ? r.name === value
                : index === "by_nct"
                  ? r.nctId === value
                  : index === "by_pmid" && r.pmid === value,
          );
          return { unique: async () => rows[0] ?? null, take: async n => rows.slice(0, n) };
        },
        withSearchIndex(_index, build) {
          let kind;
          const sq = { search: () => sq, eq: (field, v) => { if (field === "kind") kind = v; return sq; } };
          build(sq);
          const rows = entities.filter(r => !kind || r.kind === kind);
          return { take: async n => rows.slice(0, n) };
        },
      };
    },
  };
  const h = fn => fn._handler ?? fn.handler ?? fn;
  const mcpCtx = {
    runQuery: (_ref, args) => h(explorer.searchEntities)({ db }, args),
  };

  // LAURA must not leak FLAURA, ADAURA, or AURELIA.
  const lauraTrials = JSON.parse((await call(mcpCtx, "search_entities", { query: "LAURA", kind: "trial" })).text);
  assert.deepEqual(lauraTrials.map(r => r.entityId), ["laura"]);

  // Without kind filter, LAURA trial leads and LAURA paper stays, while unrelated trials are excluded.
  const lauraAll = JSON.parse((await call(mcpCtx, "search_entities", { query: "LAURA" })).text);
  assert.equal(lauraAll[0].entityId, "laura");
  assert.equal(lauraAll.some(r => r.entityId === "paper-laura-2024"), true);
  assert.equal(lauraAll.some(r => ["flaura", "adaura", "aurelia"].includes(r.entityId)), false);

  // CLL13 resolves GAIA/CLL13 by word boundary and must not leak CLL14.
  const cll13Trials = JSON.parse((await call(mcpCtx, "search_entities", { query: "CLL13", kind: "trial" })).text);
  assert.deepEqual(cll13Trials.map(r => r.entityId), ["gaia-cll13"]);

  // CHOPIN must not leak POLARIX or space-collapsed "CHOP in DLBCL".
  const chopinTrials = JSON.parse((await call(mcpCtx, "search_entities", { query: "CHOPIN", kind: "trial" })).text);
  assert.deepEqual(chopinTrials.map(r => r.entityId), ["chopin"]);

  // Legitimate prefix search still works when no exact/word-boundary trial matches.
  const prefixTrials = JSON.parse((await call(mcpCtx, "search_entities", { query: "CHECKM", kind: "trial" })).text);
  assert.deepEqual(prefixTrials.map(r => r.entityId), ["checkmate-274"]);

  // Legitimate drug/topic search still returns matching trials via searchText word boundaries.
  const drugTrials = JSON.parse((await call(mcpCtx, "search_entities", { query: "osimertinib", kind: "trial" })).text);
  assert.deepEqual(drugTrials.map(r => r.entityId), ["laura", "flaura", "adaura"]);
});
