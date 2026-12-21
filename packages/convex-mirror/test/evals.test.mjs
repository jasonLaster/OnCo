// node --test packages/convex-mirror/test/evals.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getFunctionName } from "convex/server";
import router from "../convex/http.js";
import { sha256 } from "../convex/lib/canonical.js";
import * as api from "../convex/evals.js";

// Exercise the actual function handlers over the subset of the indexed database they use.
// The deployment verification additionally checks real Convex validators, cursors and hashes.
function memory() {
  const tables = new Map();
  function table(name) {
    if (!tables.has(name)) tables.set(name, new Map());
    return tables.get(name);
  }
  const db = {
    async insert(name, doc) {
      const id = name + ":" + table(name).size;
      table(name).set(id, { ...doc, _id: id });
      return id;
    },
    async replace(id, doc) { table(id.split(":")[0]).set(id, { ...doc, _id: id }); },
    async patch(id, fields) {
      const name = id.split(":")[0];
      await db.replace(id, { ...table(name).get(id), ...fields });
    },
    query(name) {
      let data = [...table(name).values()];
      const query = {
        withIndex(_name, select) { select?.(query); return query; },
        eq(key, value) { data = data.filter(x => x[key] === value); return query; },
        gt(key, value) { data = data.filter(x => x[key] > value); return query; },
        lte(key, value) { data = data.filter(x => x[key] <= value); return query; },
        order(direction) {
          data.sort((a, b) => (a.at ?? "").localeCompare(b.at ?? "") * (direction === "desc" ? -1 : 1));
          return query;
        },
        async unique() { assert.ok(data.length < 2); return data[0] ?? null; },
        async take(n) { return data.slice(0, n); },
        async paginate({ cursor, numItems }) {
          const at = Number(cursor ?? 0), end = at + numItems;
          return { page: data.slice(at, end), isDone: end >= data.length, continueCursor: String(end) };
        },
      };
      return query;
    },
  };
  return (name, args = {}) => api[name]._handler({ db }, args);
}

const key = "1".repeat(64), at = "2026-10-03T02:03:04.000Z";
const file = "src/lib/reasoning/eval-v18.test.ts";
const metric = { unit: "fraction", name: "Probes", value: 1, total: 2 };
const start = { key, at, suite: "v18", source: "command", status: "running", metrics: [], cases: 0, misses: 0 };
const run = { ...start, status: "complete", metrics: [metric], gate: false };
const paginationOpts = { numItems: 30, cursor: null };
const put = async (call, body) => {
  const hash = await sha256(body);
  await call("put", { blobs: [{ hash, body }] });
  return hash;
};
async function setup() {
  const call = memory();
  const version = await put(call, "authored questions");
  const item = { id: "v18", name: "Safety", family: "Safety", files: ["scripts/eval-v18.ts", file], entry: "scripts/eval-v18.ts",
    restricted: false, version, description: "Test" };
  assert.equal(await call("register", { items: [item] }), 1);
  assert.equal(await call("register", { items: [item] }), 0);
  return { call, item };
}
const record = (call, run, rows = []) => call("record", { entries: [{ run, rows }] });

test("the writer requires its own credential and only dispatches explicit operations", async () => {
  const [handler] = router.lookup("/evals", "POST");
  const previous = process.env.ONCO_EVAL_TOKEN;
  const token = randomUUID();
  const request = async (op, value) => handler._handler({
    runQuery: ref => getFunctionName(ref), runMutation: ref => getFunctionName(ref),
  }, new Request("https://example.org/evals", {
    method: "POST", headers: { authorization: "Bearer " + value }, body: JSON.stringify({ op, args: {} }),
  }));
  try {
    delete process.env.ONCO_EVAL_TOKEN;
    assert.equal((await request("record", token)).status, 401);
    process.env.ONCO_EVAL_TOKEN = token;
    assert.equal((await request("read", randomUUID())).status, 401);
    for (const op of ["promote", "catalog", "constructor", "mirror", "runMutation"]) {
      assert.equal((await request(op, token)).status, 400);
    }
    for (const op of ["read", "put", "record", "register", "testRuns", "exclude", "sources", "fingerprints", "verifyBlobs"]) {
      assert.equal(await (await request(op, token)).json(), "evals:" + op);
      assert.equal(api[op].isInternal, true);
    }
  } finally {
    if (previous === undefined) delete process.env.ONCO_EVAL_TOKEN;
    else process.env.ONCO_EVAL_TOKEN = previous;
  }
});

test("chunks private artifacts by digest and rejects dangling references", async () => {
  const { call } = await setup();
  const body = "q".repeat(400004);
  const hash = await put(call, body);
  assert.equal(await call("put", { blobs: [{ hash, body }] }), 0);
  assert.equal((await call("read", { hash, page: 0 })).pages, 2);
  assert.equal((await call("read", { hash, page: 1 })).body, "qqqq");
  assert.equal(await call("read", { hash, page: 2 }), null);
  await assert.rejects(call("put", { blobs: [{ hash: key, body }] }), /checksum/);
  await assert.rejects(record(call, { ...run, report: key }), /Missing eval archive/);
  assert.equal((await call("catalog"))[0].count, 0);
});

test("start, completion, retry and late starts all describe one immutable run", async () => {
  const { call, item } = await setup();
  assert.deepEqual(await record(call, start), { inserted: 1, finished: 0, unchanged: 0 });
  assert.deepEqual(await record(call, run), { inserted: 0, finished: 1, unchanged: 0 });
  assert.equal((await record(call, run)).unchanged, 1);
  assert.equal((await record(call, start)).unchanged, 1);
  await assert.rejects(record(call, { ...run, gate: true }), /overwrite/);
  await assert.rejects(record(call, { ...run, at: "2026-01-01" }), /identity/);
  const version = await put(call, "updated questions");
  await call("register", { items: [{ ...item, version }] });
  const [suite] = await call("catalog");
  assert.equal(suite.count, 1);
  assert.equal(suite.version, version);
  assert.equal(suite.recent[0].gate, false);
  assert.equal(suite.recent[0].status, "complete");
  assert.deepEqual((await call("history", { paginationOpts })).page, [run]);
  assert.deepEqual((await call("fingerprints", { keys: [key], verify: true })).checksums,
    (await call("fingerprints", { keys: [key] })).checksums);
  assert.equal(await call("verifyBlobs", { hashes: [item.version, version] }), 2);
  await assert.rejects(call("verifyBlobs", { hashes: [key] }), /Missing/);
});

test("detail has the first 40 rows, and paging and comparisons never leak annotated cases", async () => {
  const { call } = await setup();
  const rows = Array.from({ length: 83 }, (_, i) => ({ id: String(i), state: "pass", metrics: [] }));
  const final = { ...run, cases: rows.length };
  await record(call, final, rows);
  const first = await call("detail", { key, page: 0 });
  assert.equal(first.pages, 3);
  assert.deepEqual(first.rows, rows.slice(0, 40));
  const rest = await call("cases", { key, paginationOpts });
  assert.deepEqual(rest.page.flat(), rows.slice(40));
  assert.equal(await call("detail", { key, page: -1 }), null);
  assert.equal(await call("exclude", { key, reason: "Incorrect rubric" }), true);
  assert.equal(await call("exclude", { key, reason: "Incorrect rubric" }), false);
  await assert.rejects(call("exclude", { key, reason: "Rewrite" }), /already/);
  assert.equal((await record(call, final, rows)).unchanged, 1);
  assert.deepEqual((await call("cases", { key, paginationOpts })).page, []);
  const hidden = await call("detail", { key, page: 1 });
  assert.equal(hidden.pages, 0);
  assert.equal(hidden.run.exclusion.reason, "Incorrect rubric");
  assert.equal(hidden.run.gate, undefined);
  assert.deepEqual(hidden.run.metrics, []);
  assert.deepEqual((await call("catalog"))[0].recent[0].metrics, []);
  assert.deepEqual((await call("history", { paginationOpts })).page[0].metrics, []);
});

test("blocks sealed rows, unsafe labels, malformed measures and unscored running rows", async () => {
  const { call, item } = await setup();
  await assert.rejects(call("register", { items: [{ ...item, id: "ask-holdout" }] }), /Invalid/);
  const validate = api.validateRun;
  for (const suite of ["ask-holdout", "cohort-evaluation"]) {
    assert.throws(() => validate({ ...run, suite }, []), /Sealed/);
    assert.throws(() => validate({ ...run, suite, metrics: [], cases: 1 }, [{ id: "hidden", state: "pass", metrics: [] }]), /Sealed/);
    validate({ ...run, suite, metrics: [{ ...metric, name: "Questions" }] }, []);
  }
  for (const item of [{ ...metric, value: NaN }, { ...metric, total: 0 }, { ...metric, name: "/tmp/private" }]) {
    assert.throws(() => validate({ ...run, metrics: [item] }, []), /Invalid/);
  }
  assert.throws(() => validate({ ...run, reference: "x@example.org" }, []), /Invalid/);
  assert.throws(() => validate({ ...start, metrics: [metric] }, []), /Invalid/);
  assert.throws(() => validate({ ...run, cases: 1 }, [{ id: "x", state: "miss", metrics: [] }]), /Invalid/);
});

test("deduplicates file observations without changing the suite score or product count", async () => {
  const { call } = await setup();
  const check = { key, at, suite: "v18", file, status: "failed", source: "modal", total: 3, failed: 0, skipped: 3 };
  assert.equal(await call("testRuns", { checks: [check, check] }), 1);
  assert.equal(await call("testRuns", { checks: [check] }), 0);
  await assert.rejects(call("testRuns", { checks: [{ ...check, status: "passed" }] }), /conflict/);
  await assert.rejects(call("testRuns", { checks: [{ ...check, key: "a".repeat(64), file: "src/other.test.ts" }] }), /Invalid/);
  const [suite] = await call("catalog");
  assert.equal(suite.count, 0);
  assert.equal(suite.testCount, 1);
  assert.deepEqual(suite.recent, []);
  assert.deepEqual((await call("checks", { paginationOpts, suite: "v18" })).page, [check]);
});

test("seeks to the end of a UTC date and filters both histories by source and suite", async () => {
  const { call } = await setup();
  for (const [i, date] of ["2026-10-02", "2026-10-03T23:59:59.999Z", "2026-10-04T00:00:00.000Z"].entries()) {
    await record(call, { ...run, key: String(i).repeat(64), at: date, source: "github" });
  }
  await record(call, { ...run, key: "a".repeat(64) });
  const filter = { paginationOpts, through: "2026-10-03", source: "github" };
  const entries = (await call("history", filter)).page;
  assert.deepEqual(entries.map(r => r.at), ["2026-10-03T23:59:59.999Z", "2026-10-02"]);
  assert.deepEqual((await call("history", { ...filter, suite: "v18" })).page, entries);
  assert.deepEqual((await call("history", { ...filter, suite: "v17" })).page, []);
  await assert.rejects(call("history", { ...filter, through: "2026-02-31" }), /cutoff/);
  const check = { key, at, suite: "v18", file, status: "passed", total: 7, skipped: 0, failed: 0,
    commit: "b".repeat(40), source: "github", workflow: "owner/repo · 101/1 · gates" };
  await assert.rejects(call("testRuns", { checks: [{ ...check, workflow: "invalid" }] }), /Invalid/);
  assert.equal(await call("testRuns", { checks: [check] }), 1);
  assert.deepEqual((await call("checks", { ...filter, suite: "v18" })).page, [check]);
  assert.deepEqual((await call("checks", { ...filter, through: "2026-10-02" })).page, []);
});

test("a recovered source applies to a clean Modal job or workflow commit, independently of the receipt", async () => {
  const { call, item } = await setup();
  const commit = "1234567";
  const entry = { suite: item.id, commit, version: item.version, files: item.files };
  assert.equal(await call("sources", { items: [entry] }), 1);
  assert.equal(await call("sources", { items: [entry] }), 0);
  await assert.rejects(call("sources", { items: [{ ...entry, version: key }] }), /conflict/);
  await assert.rejects(call("sources", { items: [{ ...entry, commit: "bad-id" }] }), /Unknown/);
  await record(call, { ...run, source: "modal", dirty: false, commit });
  const detail = await call("detail", { key, page: 0 });
  assert.equal(detail.revision.version, item.version);
  assert.deepEqual((await call("fingerprints", { keys: [key], verify: true })).revisions, [item.version]);
  assert.equal(detail.run.inputs, undefined);
  const action = "a".repeat(64);
  await record(call, { ...run, source: "github", key: action, commit });
  assert.equal((await call("detail", { key: action, page: 0 })).revision.version, item.version);
  for (const [i, fields] of [{ dirty: true }, { dirty: false, inputs: item.version }, { source: "command", dirty: false }, {}].entries()) {
    const id = String(i + 2).repeat(64);
    await record(call, { ...run, source: "modal", key: id, commit, ...fields });
    assert.equal((await call("detail", { key: id, page: 0 })).revision, undefined);
  }
});

test("public input views follow registered versions and reject sealed or unreviewed data", async () => {
  const { call, item } = await setup();
  const preview = [{ id: "probe", group: "Track A", title: "Probe name", records: ["record"] }];
  const publish = (fields = {}) => call("register", { items: [{ ...item, preview, ...fields }] });
  const fetch = (suite, version = item.version) => call("inputs", { suite, version });
  assert.equal(await publish(), 1);
  assert.equal(await publish(), 0);
  assert.deepEqual(await fetch(item.id), preview);
  const [suite] = await call("catalog");
  assert.equal(suite.inputCount, 1);
  assert.equal(suite.preview, undefined);
  await assert.rejects(publish({ preview: [{ ...preview[0], title: "different" }] }), /version conflict/);
  for (const id of ["ask-holdout", "cohort-evaluation", "other"]) {
    await assert.rejects(publish({ id, restricted: id !== "other" }), /Invalid public/);
    assert.equal(await fetch(id), null);
  }
  await assert.rejects(publish({ preview: [{ ...preview[0], rubric: [["/Users/private"]] }] }), /Invalid public/);
  const version = await put(call, "chart background");
  const chart = { ...preview[0], background: "Patient history." };
  await assert.rejects(publish({ id:"agent-ablation", version, preview:[{ ...chart, background:"/Users/private" }] }), /Invalid public/);
  await assert.rejects(publish({ id:"agent-ablation", version, preview:[{ ...chart, background:"x".repeat(401) }] }), /Invalid public/);
  await publish({ id:"agent-ablation", version, preview:[chart] });
  assert.deepEqual(await fetch("agent-ablation", version), [{...preview[0],title:"Patient history. Probe name"}]);
  const next = await put(call, "new inputs");
  await publish({ version: next, preview: [] });
  assert.equal((await call("catalog"))[0].inputCount, 0);
  assert.equal(await fetch(item.id, next), null);
  assert.deepEqual(await fetch(item.id), preview);
});

test("a publication snapshot must be keyed to an actual published report", async () => {
  const { call, item } = await setup();
  const version = await put(call, "files in publication");
  const recordId = "b".repeat(64);
  const entry = { suite: item.id, commit: "a2c489c", version, files: [item.entry], key: recordId };
  await call("register", { items: [{ ...item, files: [item.entry, file] }] });
  const action = { suite: item.id, version, files: [item.entry], commit: "918bef2" };
  for (const files of [[file], [file, item.entry], [item.entry, item.entry], [item.entry, "other.ts"]]) {
    await assert.rejects(call("sources", { items: [{ ...action, files }] }), /Unknown eval source files/);
  }
  assert.equal(await call("sources", { items: [action] }), 1);
  await assert.rejects(call("sources", { items: [entry] }), /Unknown published/);
  await record(call, { ...run, key: recordId, source: "public" });
  await record(call, run);
  await assert.rejects(call("sources", { items: [{ ...entry, key }] }), /Unknown published/);
  assert.equal(await call("sources", { items: [entry] }), 1);
  assert.equal(await call("sources", { items: [entry] }), 0);
  const detail = await call("detail", { key: recordId, page: 0 });
  assert.deepEqual(detail.revision, { version, files: [item.entry], commit: entry.commit });
  assert.equal(detail.run.commit, undefined);
  assert.equal((await call("detail", { key, page: 0 })).revision, undefined);
});

test("public run inspector exposes sanitized prompts, outputs, and grading only for agent-ablation", async () => {
  const { extractPublicRunReport } = await import("../convex/lib/evalInspectFormat.js");
  const raw = {
    model: "neon-medium",
    set: "holdout",
    revision: "abc123",
    results: [
      {
        id: "mcl-transplant",
        title: "Does skipping a stem cell transplant have the same proof?",
        category: "Evidence chart",
        arm: "guided-graph",
        model: "neon-medium",
        question: "Patient question\n\nSynthetic patient chart",
        result: "Line 1\nLine 2\nLine 3",
        audit: "/private/tmp/secret/path.jsonl",
        total_cost_usd: 0.42,
        toolCalls: 32,
        emptyLookups: 2,
        graphCalls: 23,
        graphReads: 13,
        toolNames: ["search_claims", "get_claim", "evaluate_decision"],
        readIds: [[], ["38705160", "42134356"], ["/Users/leak"]],
        responseSizes: [{ resultBytes: 120 }, { resultBytes: 2400 }, { resultBytes: 900 }],
        toolTrace: [
          { tool: "search_claims", found: true, isError: false, target: { query: "TRIANGLE" }, resultBytes: 120 },
          { tool: "get_claim", found: true, isError: false, target: { claimId: "iml-triangle-i-a-os" }, readIds: ["38705160", "42134356"], resultBytes: 2400 },
          { tool: "evaluate_decision", found: true, isError: false, target: { modelId: "mantle-cell-lymphoma-decision", query: "/Users/leak" }, resultBytes: 900 },
        ],
        grade: { overallPass: true, answerPass: true, citationPass: true, missingCaveats: [], traps: [], missingReferences: [] },
        evidence: { link: [1, 2], impact: [3] },
      },
    ],
  };
  const summary = extractPublicRunReport(raw);
  assert.equal(summary.cases.length, 1);
  assert.equal(summary.cases[0].id, "mcl-transplant");
  assert.equal(summary.cases[0].arms[0].hasResult, true);

  const detail = extractPublicRunReport(raw, "mcl-transplant");
  assert.equal(detail.caseDetail.question, "Patient question\n\nSynthetic patient chart");
  const arm = detail.caseDetail.arms[0];
  assert.equal(arm.result, "Line 1\nLine 2\nLine 3");
  assert.equal(arm.audit, undefined);
  assert.equal(arm.total_cost_usd, undefined);
  assert.deepEqual(arm.evidence, { link: [1, 2], impact: [3] });
  assert.deepEqual(arm.telemetry.readIds, ["38705160", "42134356"]);
  assert.equal(arm.telemetry.toolSteps.length, 3);
  assert.deepEqual(arm.telemetry.toolSteps[1].target, { claimId: "iml-triangle-i-a-os" });
  assert.deepEqual(arm.telemetry.toolSteps[2].target, { modelId: "mantle-cell-lymphoma-decision" });

  const { call } = await setup();
  const report = await put(call, JSON.stringify(raw));
  const abKey = "c".repeat(64);
  const abVer = await put(call, "ablation files");
  await call("register", {
    items: [{
      id: "agent-ablation", name: "Model comparison", family: "Agents", description: "Compare arms",
      entry: "scripts/eval-agent-ablation/run.ts", restricted: false,
      files: ["scripts/eval-agent-ablation/run.ts"], version: abVer,
    }],
  });
  await record(call, { ...run, key: abKey, suite: "agent-ablation", report });
  await record(call, { ...run, report });
  assert.equal((await call("readRunReportMeta", { key: abKey }))?.report, report);
  assert.equal(await call("readRunReportMeta", { key }), null);
  await call("exclude", { key: abKey, reason: "Excluded test" });
  assert.equal(await call("readRunReportMeta", { key: abKey }), null);
});

test("claim supplements only fill matching empty lookups on the correct answer", async () => {
  const { extractPublicRunReport } = await import("../convex/lib/evalInspectFormat.js");
  const raw = { graphSkill: true, results: [{ id: "q", arm: "full-graph",
    toolNames: ["get_claim", "get_claim", "get_entity", "get_claim"],
    toolTrace: [{tool:"get_claim", target:{id:"native"}}] }] };
  const detail = extractPublicRunReport(raw, "q", [
    ["q","full-graph",1,"wrong"], ["q","full-graph",2,"linked"], ["q","full-graph",3,"wrong"],
    ["other","full-graph",4,"wrong"], ["q","guided-graph",4,"wrong"], ["q","full-graph",4,"/private/tmp/no"],
  ]);
  assert.equal(detail.graphSkill, true);
  assert.deepEqual(detail.caseDetail.arms[0].telemetry.toolSteps.map(s=>s.target?.claimId),
    ["native","linked",undefined,undefined]);
});

test("search details are bounded, scoped to the step and distinguish replay from capture", async () => {
  const { extractPublicRunReport } = await import("../convex/lib/evalInspectFormat.js");
  const match = { id: "example", kind: "effect", statement: "Example" };
  const tool = "search_claims";
  const raw = { results: [{ id: "q", arm: "full-graph", toolTrace: [
    { tool, target: { query: "one", cancer: "c", limit: 3, drug: "/tmp/private", extra: true },
      matches: [{ ...match, private: "secret" }] },
    { tool }, { tool, matches: [] }, { tool, matches: [{ ...match, statement: "/Users/test" }] },
    { tool, isError: true, matches: [match] }, { tool: "get_entity", matches: [match] },
    { tool, matches: Array(31).fill(match) },
  ] }] };
  const entry = { target: { kind: "effect" }, matches: [match] };
  const detail = extractPublicRunReport(raw, "q", [1, 2, 3, 5, 6].map(i => ["q","full-graph",i,entry]));
  const steps = detail.caseDetail.arms[0].telemetry.toolSteps;
  assert.deepEqual(steps[0].target, { query: "one", cancer: "c", limit: 3 });
  assert.deepEqual(steps[0].matches, [match]);
  assert.equal(steps[0].replayed, undefined);
  assert.equal(steps[1].replayed, true);
  assert.deepEqual(steps[1].matches, [match]);
  assert.deepEqual(steps[2].matches, []);
  assert.ok(steps.slice(3).every(s => !s.matches));
  assert.ok(!JSON.stringify(extractPublicRunReport(raw)).includes("matches"));
});

test("paper searches keep bounded ranked matches and accept a replayed supplement", async () => {
  const { extractPublicRunReport } = await import("../convex/lib/evalInspectFormat.js");
  const tool = "search_papers";
  const hit = { pmid: "123", title: "A paper", year: 2020 };
  const raw = { results: [{ id: "q", arm: "paper-rag", toolTrace: [
    { tool, target: { query: "one", extra: true }, matches: [{ ...hit, private: "secret" }] },
    { tool, target: { query: "two" } },
    { tool, target: { query: "three" }, matches: [{ ...hit, pmid: "not-a-pmid" }] },
    { tool, isError: true, matches: [hit] },
    { tool, target: { query: "five" }, matches: Array(31).fill(hit) },
  ] }] };
  const entry = { target: { query: "two", limit: 10 }, matches: [hit, { pmid: "9", title: "Other" }] };
  const detail = extractPublicRunReport(raw, "q", [2, 3, 4].map(i => ["q", "paper-rag", i, entry]));
  const steps = detail.caseDetail.arms[0].telemetry.toolSteps;
  assert.deepEqual(steps[0].target, { query: "one" });
  assert.deepEqual(steps[0].matches, [hit]);
  assert.equal(steps[0].replayed, undefined);
  assert.deepEqual(steps[1].matches, [hit, { pmid: "9", title: "Other" }]);
  assert.equal(steps[1].replayed, true);
  assert.equal(steps[1].target.limit, 10);
  assert.equal(steps[1].found, true);
  assert.equal(steps[2].matches?.length, 2);
  assert.ok(!steps[3].matches);
  assert.ok(!steps[4].matches);
  assert.ok(!JSON.stringify(detail).includes("secret"));
});

test("session drafts appear only in synthetic Graph traces and never expose a session key", async () => {
  const { extractPublicRunReport } = await import("../convex/lib/evalInspectFormat.js");
  const data = { id: "draft-a", statement: "Inference", limitation: "Unknown", premises: ["source"] };
  const options = [{ label: "A", supports: ["draft-a"], opposes: [] }, { label: "B", supports: [], opposes: ["source"] }];
  const question = { ask: "Patient", question: "What matters most?", impact: "Changes the preference" };
  const toolTrace = [
    { tool:"create_claim", found:true, draft: { ...data, sessionKey: "private" } },
    { tool:"create_decision", found:true, draft: {modelId:"draft-model", title:"Choice", options,
      patientQuestions:[{...question, sessionKey:"private"}, {...question, question:"/Users/private"}]} },
    { tool:"get_claim", found:true, draftRead:true, target:{id:"draft-a"} },
    { tool:"create_claim", found:true, draft: {...data, statement:"/Users/private"} },
    { tool:"create_decision", found:true, draft: {modelId:"draft-next", revises:"draft-model", title:"Revision", options} },
  ];
  const raw = { sessionGraph: true, results:["full-graph","entities"].map(arm => ({arm,id:"q",toolTrace})) };
  const detail = extractPublicRunReport(raw,"q");
  const steps = detail.caseDetail.arms.find(a => a.arm === "full-graph").telemetry.toolSteps;
  assert.deepEqual(steps[0].draft, data);
  assert.deepEqual(steps[1].draft.options, options);
  assert.deepEqual(steps[1].draft.patientQuestions, [question]);
  assert.deepEqual(steps[4].draft.patientQuestions, [question]);
  assert.equal(steps[4].draft.revises, "draft-model");
  assert.equal(steps[2].target.claimId, undefined);
  assert.equal(steps[2].draftRead, true);
  assert.equal(steps[3].draft, undefined);
  assert.equal(detail.caseDetail.arms[0].telemetry.toolSteps[0].draft, undefined);
  assert.doesNotMatch(JSON.stringify(detail), /sessionKey|private/);
  assert.doesNotMatch(JSON.stringify(extractPublicRunReport({...raw, sessionGraph:false},"q")), /"draft":/);
});
