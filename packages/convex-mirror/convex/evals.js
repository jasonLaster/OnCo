import {
  internalMutationGeneric as internalMutation, internalQueryGeneric as internalQuery,
  paginationOptsValidator, queryGeneric as query,
} from "convex/server";
import { v } from "convex/values";
import { caseRow, definition, display, fileCheck, input, revision, summary } from "./evalSchema.js";
import { canonical, pick, sha256 } from "./lib/canonical.js";

const lookup = (ctx, table, field, value) =>
  ctx.db.query(table).withIndex("by_" + field, q => q.eq(field, value)).unique();
const runFor = (ctx, key) => lookup(ctx, "evalRuns", "key", key);
const suiteFor = (ctx, id) => ctx.db.query("evalSuites").withIndex("by_suite_id", q => q.eq("id", id)).unique();
const artifact = (ctx, hash) => lookup(ctx, "evalArtifacts", "hash", hash);
function project(row) {
  const result = pick(row, Object.keys(display));
  if (!row.exclusion) return result;
  delete result.gate;
  return { ...result, metrics: [], cases: 0, misses: 0 };
}
const hashPattern = /^[a-f0-9]{64}$/;
const restricted = id => ["ask-holdout", "cohort-evaluation"].includes(id);
const pageSize = 40;

export const put = internalMutation({
  args: { blobs: v.array(v.object({ hash: v.string(), body: v.string() })) },
  handler: async (ctx, { blobs }) => {
    let added = 0;
    for (const { hash, body } of blobs) {
      if (await artifact(ctx, hash)) continue;
      if (!body || await sha256(body) !== hash) throw Error("Eval archive checksum mismatch");
      const size = 400000;
      const pages = Math.ceil(body.length / size);
      for (let page = 0; page < pages; page++) {
        await ctx.db.insert("evalChunks", { hash, page, body: body.slice(page * size, (page + 1) * size) });
      }
      await ctx.db.insert("evalArtifacts", { hash, pages });
      added++;
    }
    return added;
  },
});

export const read = internalQuery({
  args: { hash: v.string(), page: v.number() },
  handler: async (ctx, { hash, page }) => {
    const doc = await artifact(ctx, hash);
    if (!doc) return null;
    const part = await ctx.db.query("evalChunks").withIndex("by_page",
      q => q.eq("hash", hash).eq("page", page)).unique();
    return part ? { body: part.body, pages: doc.pages } : null;
  },
});

export const readRunReportMeta = internalQuery({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const run = await runFor(ctx, key);
    if (!run || run.exclusion || restricted(run.suite) || run.suite !== "agent-ablation" || !run.report) return null;
    return {
      key: run.key,
      suite: run.suite,
      at: run.at,
      mode: run.mode,
      variant: run.variant,
      commit: run.commit,
      report: run.report,
    };
  },
});

const inputsFor = (ctx, suite, version) => ctx.db.query("evalInputs").withIndex("by_version",
  q => q.eq("suite", suite).eq("version", version)).unique();
const browsable = id => /^(clinical-ask|safety-ask|observational-ask|ask-recall|ask-retrieval-diag|benchmark-(ask|run|score)|claim-search|agent-ablation|extraction-gold|real-world(-multicancer)?|multicancer-specialty|vignettes|v([6-9]|1[0-8])|link-sense-audit|mobile-audit|page-weight|perf-lighthouse)$/.test(id);

export const inputs = query({
  args: { suite: v.string(), version: v.string() },
  handler: async (ctx, { suite, version }) => {
    if (!browsable(suite) || restricted(suite)) return null;
    const rows = (await inputsFor(ctx, suite, version))?.items;
    return rows?.map(({ background, ...row }) =>
      background ? { ...row, title: background + " " + row.title } : row) ?? null;
  },
});

export const register = internalMutation({
  args: { items: v.array(v.object({ ...definition, preview: v.optional(v.array(input)) })) },
  handler: async (ctx, { items }) => {
    let changed = 0;
    for (const { preview, ...item } of items) {
      if (restricted(item.id) !== item.restricted || !await artifact(ctx, item.version)) throw Error("Invalid eval definition");
      const old = await suiteFor(ctx, item.id);
      let inputCount = old?.version === item.version ? old.inputCount ?? 0 : 0;
      if (preview?.length) {
        if (item.restricted || !browsable(item.id) || preview.length > 500 || JSON.stringify(preview).length > 200000 ||
          preview.some(p => !p.id || !p.title || !p.group ||
            (p.background !== undefined && (item.id !== "agent-ablation" || !safeText(p.background))) ||
            ![p.id, p.title, p.group, p.topic ?? "",
            ...(p.records ?? []), ...(p.rubric ?? []).flat()].every(safeText))) throw Error("Invalid public eval inputs");
        const prior = await inputsFor(ctx, item.id, item.version);
        if (prior && canonical(prior.items) !== canonical(preview)) throw Error("Eval input version conflict");
        if (!prior) await ctx.db.insert("evalInputs", { suite: item.id, version: item.version, items: preview });
        inputCount = preview.length;
      }
      if (old && (old.inputCount ?? 0) === inputCount && canonical(pick(old, Object.keys(definition))) === canonical(item)) continue;
      if (old) await ctx.db.patch(old._id, { ...item, inputCount });
      else await ctx.db.insert("evalSuites", { ...item, inputCount, count: 0, recent: [] });
      changed++;
    }
    return changed;
  },
});

const safeText = value => value.length <= 400 && !/[\r\n\x00-\x1f]|(?:\/Users\/|\/home\/|\/tmp\/|Bearer |https?:\/\/|@|sk-[a-z0-9]{16})/i.test(value);
function checkMetrics(metrics) {
  if (metrics.length > 96) throw Error("Too many metrics");
  for (const m of metrics) {
    if (!safeText(m.name) || ![m.value, m.total ?? 0, m.target ?? 0].every(Number.isFinite) ||
      (m.unit === "fraction" && (!Number.isInteger(m.total) || m.total < 0 || m.value < 0 || m.value > m.total))) {
      throw Error("Invalid eval metric");
    }
  }
}

export function validateRun(run, rows) {
  if (!hashPattern.test(run.key) || !/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d\.\d{3}Z)?$/.test(run.at) ||
    !Number.isFinite(Date.parse(run.at)) || (run.commit && !/^[a-f0-9]{7,40}$/.test(run.commit)) ||
    ![run.variant, run.mode, run.reference].every(s => !s || safeText(s)) ||
    run.cases !== rows.length || run.misses !== rows.filter(c => ["miss", "alarm", "gap"].includes(c.state)).length ||
    (run.status === "running" && (run.metrics.length || rows.length || run.report)) ||
    (run.durationMs != null && (!Number.isFinite(run.durationMs) || run.durationMs < 0))) throw Error("Invalid eval run");
  if (restricted(run.suite) && (rows.length || run.metrics.some(m => !/^(?:(?:Clinical|Safety|Observational) · )?(?:Questions|Retrieved|Figures|Traps avoided|Caveats|Eligible rows|Proposed rows|Correct rows|Recall ceiling|Reviewed matches|Reference coverage|Submission coverage|Recall|Precision|Test recall|Flagged rows|Unresolved rows|Papers)$/.test(m.name)))) {
    throw Error("Sealed evaluation accepts aggregate metrics only");
  }
  checkMetrics(run.metrics);
  for (const row of rows) {
    if (![row.id, row.group, row.title, row.detail].every(s => !s || safeText(s))) throw Error("Invalid public case");
    checkMetrics(row.metrics);
  }
}

// Publish each run, all its case pages and its contribution to the catalogue atomically.
// A run can finish once. A delayed start or repeated import cannot replace the finished result.
export const record = internalMutation({
  args: { entries: v.array(v.object({ run: v.object(summary), rows: v.array(caseRow) })) },
  handler: async (ctx, { entries }) => {
    const counts = new Map();
    let inserted = 0, finished = 0;
    for (const { run, rows } of entries) {
      validateRun(run, rows);
      const old = await runFor(ctx, run.key);
      const checksum = await sha256(canonical({ run, rows }));
      if (old) {
        if (old.suite !== run.suite || old.at !== run.at) throw Error("Run identity conflict");
        if (old.checksum === checksum || run.status === "running") continue;
        if (old.status !== "running") throw Error("Cannot overwrite a finished evaluation");
      }
      for (const hash of [run.inputs, run.report]) {
        if (hash && !await artifact(ctx, hash)) throw Error("Missing eval archive");
      }
      if (old) {
        await ctx.db.replace(old._id, { ...run, checksum });
        finished++;
      } else {
        await ctx.db.insert("evalRuns", { ...run, checksum });
        inserted++;
      }
      for (let i = 0; i < rows.length; i += pageSize) {
        await ctx.db.insert("evalCases", { key: run.key, page: i / pageSize, rows: rows.slice(i, i + pageSize) });
      }
      counts.set(run.suite, (counts.get(run.suite) ?? 0) + (old ? 0 : 1));
    }
    for (const [id, delta] of counts) {
      const suite = await suiteFor(ctx, id);
      if (!suite) throw Error("Register the suite before uploading runs");
      const recent = await ctx.db.query("evalRuns").withIndex("by_suite", q => q.eq("suite", id)).order("desc").take(12);
      await ctx.db.patch(suite._id, { count: suite.count + delta, recent: recent.map(project) });
    }
    return { inserted, finished, unchanged: entries.length - inserted - finished };
  },
});

// A bad run is still part of the audit trail. Suppress its measurements and comparison
// rows, preserving the original private report, timestamp and immutable receipt checksum.
export const exclude = internalMutation({
  args: { key: v.string(), reason: v.string() },
  handler: async (ctx, { key, reason }) => {
    const run = await runFor(ctx, key);
    if (!run || run.status === "running" || !reason.trim() || !safeText(reason) || restricted(run.suite)) {
      throw Error("Cannot annotate this evaluation");
    }
    if (run.exclusion) {
      if (run.exclusion.reason !== reason) throw Error("Exclusion already recorded");
      return false;
    }
    const exclusion = { at: new Date().toISOString(), reason };
    await ctx.db.patch(run._id, { exclusion });
    const suite = await suiteFor(ctx, run.suite);
    await ctx.db.patch(suite._id, { recent: suite.recent.map(r => r.key === key ? project({ ...r, exclusion }) : r) });
    return true;
  },
});

export const catalog = query({
  args: {},
  handler: async ctx => (await ctx.db.query("evalSuites").withIndex("by_suite_id").take(128))
    .map(s => ({ ...pick(s, Object.keys(definition)), count: s.count, testCount: s.testCount ?? 0, inputCount: s.inputCount ?? 0,
      // The directory only charts each record's primary metric. Full results, input
      // versions and report references are fetched on demand via history and detail.
      recent: s.recent.map(r => ({ ...pick(r, ["key", "suite", "at", "source", "status", "exit", "gate", "cases", "misses", "reference", "variant", "mode", "exclusion"]),
        metrics: r.metrics.slice(0, 1) })),
    })),
});

// A cutoff seeks directly to a UTC day even with thousands of newer records.
const historyArgs = { suite: v.optional(v.string()), through: v.optional(v.string()), paginationOpts: paginationOptsValidator };
function chronological(ctx, table, { suite, source, through }) {
  if (through && (!/^\d{4}-\d\d-\d\d$/.test(through) || !Number.isFinite(Date.parse(through)) ||
    new Date(through).toISOString().slice(0, 10) !== through)) throw Error("Invalid history cutoff");
  const index = suite ? source ? "by_suite_source" : "by_suite" : source ? "by_source" : "by_time";
  return ctx.db.query(table).withIndex(index, q => {
    if (suite) q = q.eq("suite", suite);
    if (source) q = q.eq("source", source);
    return through ? q.lte("at", through + "T23:59:59.999Z") : q;
  });
}

export const history = query({
  args: { ...historyArgs, source: v.optional(summary.source) },
  handler: async (ctx, args) => {
    const { paginationOpts } = args;
    const index = chronological(ctx, "evalRuns", args);
    const result = await index.order("desc").paginate({ ...paginationOpts, numItems: Math.min(60, paginationOpts.numItems), maximumBytesRead: 500000 });
    return { ...result, page: result.page.map(project) };
  },
});

const revisionFor = (ctx, suite, commit) => ctx.db.query("evalSourceRevisions")
  .withIndex("by_commit", q => q.eq("suite", suite).eq("commit", commit)).unique();

function sourceFor(ctx, run) {
  if (run.inputs) return null;
  if (run.source === "public") return lookup(ctx, "evalPublishedSources", "key", run.key);
  return run.commit && ((run.source === "modal" && run.dirty === false) || run.source === "github")
    ? revisionFor(ctx, run.suite, run.commit) : null;
}

// A bulk sync compares whole records, including their cases, before it sends any
// archives. A deep check also reads every persisted case and verifies page boundaries.
export const fingerprints = internalQuery({
  args: { keys: v.array(v.string()), verify: v.optional(v.boolean()) },
  handler: async (ctx, { keys, verify }) => {
    if (keys.length > (verify ? 40 : 180)) throw Error("Eval verification batch too large");
    const revisions = new Set();
    const checksums = await Promise.all(keys.map(async key => {
      const row = await runFor(ctx, key);
      if (!row) return null;
      if (verify) {
        const run = pick(row, Object.keys(summary));
        const pages = await ctx.db.query("evalCases").withIndex("by_run", q => q.eq("key", key))
          .take(Math.ceil(row.cases / pageSize) + 1);
        const rows = pages.flatMap(p => p.rows);
        if (pages.some((p, i) => p.page !== i || p.rows.length !== Math.min(pageSize, row.cases - i * pageSize)) ||
          row.cases !== rows.length || await sha256(canonical({ run, rows })) !== row.checksum) {
          throw Error("Eval case archive mismatch");
        }
        const source = await sourceFor(ctx, run);
        if (source) revisions.add(source.version);
      }
      return row.checksum;
    }));
    return { checksums, revisions: [...revisions] };
  },
});

export const verifyBlobs = internalQuery({
  args: { hashes: v.array(v.string()) },
  handler: async (ctx, { hashes }) => {
    // Cap the bytes read and hashed per transaction, even for large link reports.
    let pages = 0, checked = 0;
    for (const hash of hashes.slice(0, 64)) {
      const doc = await artifact(ctx, hash);
      if (!doc) throw Error("Missing eval archive");
      if (checked && pages + doc.pages > 18) break;
      const parts = await ctx.db.query("evalChunks").withIndex("by_page", q => q.eq("hash", hash)).take(doc.pages + 1);
      if (parts.length !== doc.pages || parts.some((p, i) => p.page !== i) ||
        await sha256(parts.map(p => p.body).join("")) !== hash) throw Error("Damaged eval archive");
      checked++;
      pages += doc.pages;
    }
    return checked;
  },
});

// Never edit an old receipt to imply its input was recorded. A publication can be
// newer than its run. A workflow head is distinct from a confirmed clean Modal checkout.
export const sources = internalMutation({
  args: { items: v.array(v.object({ ...revision, key: v.optional(v.string()) })) },
  handler: async (ctx, { items }) => {
    let inserted = 0;
    for (const item of items) {
      const { suite, commit, version, files, key } = item;
      const old = key ? await lookup(ctx, "evalPublishedSources", "key", key) : await revisionFor(ctx, suite, commit);
      if (old) {
        if (old.suite !== suite || old.commit !== commit || (canonical(old.files) === canonical(files) && old.version !== version)) throw Error("Git source revision conflict");
        continue;
      }
      const definition = await suiteFor(ctx, suite);
      if (!definition || !/^[a-f0-9]{7,40}$/.test(commit) || !await artifact(ctx, version)) throw Error("Unknown eval source revision");
      // An older evaluator may predate today's fixtures. Only a canonical subset
      // including the executable itself is a usable Git source snapshot.
      const present = new Set(files);
      if (!present.has(definition.entry) || canonical(definition.files.filter(f => present.has(f))) !== canonical(files)) {
        throw Error("Unknown eval source files");
      }
      if (key) {
        const run = await runFor(ctx, key);
        if (run?.source !== "public" || run.suite !== suite) throw Error("Unknown published eval");
        await ctx.db.insert("evalPublishedSources", item);
      } else {
        await ctx.db.insert("evalSourceRevisions", item);
      }
      inserted++;
    }
    return inserted;
  },
});

export const detail = query({
  args: { key: v.string(), page: v.number() },
  handler: async (ctx, { key, page }) => {
    const run = await runFor(ctx, key);
    if (!run || !Number.isSafeInteger(page) || page < 0) return null;
    const pages = run.exclusion ? 0 : Math.ceil(run.cases / pageSize);
    const cases = restricted(run.suite) || page >= pages ? null : await ctx.db.query("evalCases")
      .withIndex("by_run", q => q.eq("key", key).eq("page", page)).unique();
    const source = await sourceFor(ctx, run);
    return { run: project(run), pages, rows: cases?.rows ?? [],
      ...(source ? { revision: pick(source, ["version", "files", "commit"]) } : {}) };
  },
});


// The run detail includes the first page. Fetch the rest only when someone explores the cases.
// Keep the page boundary in the response so the client's pager handles large runs consistently.
export const cases = query({
  args: { key: v.string(), paginationOpts: paginationOptsValidator },
  handler: async (ctx, { key, paginationOpts }) => {
    const run = await runFor(ctx, key);
    if (!run || run.exclusion || restricted(run.suite)) return { page: [], isDone: true, continueCursor: "" };
    const result = await ctx.db.query("evalCases").withIndex("by_run",
      q => q.eq("key", key).gt("page", 0))
      .paginate({ ...paginationOpts, numItems: Math.min(8, paginationOpts.numItems), maximumBytesRead: 500000 });
    return { ...result, page: result.page.map(p => p.rows) };
  },
});

// Store the outcome of a whole test module, including setup failures with zero failed
// assertions. The data model has no field for test names, exception text or model output.
export const testRuns = internalMutation({
  args: { checks: v.array(v.object(fileCheck)) },
  handler: async (ctx, { checks }) => {
    let inserted = 0;
    const counts = new Map();
    for (const check of checks) {
      const old = await lookup(ctx, "evalTestRuns", "key", check.key);
      if (old) {
        if (canonical(pick(old, Object.keys(fileCheck))) !== canonical(check)) throw Error("Test receipt conflict");
        continue;
      }
      if (!counts.has(check.suite)) counts.set(check.suite, { suite: await suiteFor(ctx, check.suite), count: 0 });
      const row = counts.get(check.suite);
      if (!hashPattern.test(check.key) || !row.suite?.files.includes(check.file) ||
        (check.source === "github" ? !/^[\w-]+\/[\w-]+ · \d+\/\d+ · (gates|build|check)$/.test(check.workflow ?? "") ||
          !/^[a-f0-9]{40}$/.test(check.commit ?? "") : check.workflow !== undefined) ||
        !/^(?:src|scripts)\/[\w/-]+\.test\.ts$/.test(check.file) ||
        (check.commit && !/^[a-f0-9]{7,40}$/.test(check.commit)) || (check.trace && !/^[a-f0-9]{12}$/.test(check.trace)) ||
        !Number.isFinite(Date.parse(check.at)) || check.at !== new Date(check.at).toISOString() ||
        ![check.total, check.skipped, check.failed, check.durationMs ?? 0].every(n => Number.isSafeInteger(n) && n >= 0) ||
        check.failed + check.skipped > check.total || (check.failed && check.status !== "failed")) throw Error("Invalid test receipt");
      await ctx.db.insert("evalTestRuns", check);
      row.count++;
      inserted++;
    }
    for (const { suite, count } of counts.values()) await ctx.db.patch(suite._id, { testCount: (suite.testCount ?? 0) + count });
    return inserted;
  },
});

export const checks = query({
  args: { ...historyArgs, source: v.optional(fileCheck.source) },
  handler: async (ctx, args) => {
    const { paginationOpts } = args;
    const index = chronological(ctx, "evalTestRuns", args);
    const result = await index.order("desc").paginate({ ...paginationOpts, numItems: Math.min(60, paginationOpts.numItems) });
    return { ...result, page: result.page.map(row => pick(row, Object.keys(fileCheck))) };
  },
});
