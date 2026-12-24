/** Run on the host that owns the Git history, local queue and Modal traces.
 * None of the commands execute a scorer or make a model request. */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { canonical } from "../../packages/convex-mirror/convex/lib/canonical.js";
import { queuedChecks, type FileCheck } from "./checks";
import { byId, suites } from "./catalog";
import { published, spanReceipts, studies } from "./history";
import { definition, digest, type Bundle, type CatalogEntry, type Run } from "./model";
import { destination, recoverSources, saveSources, writeSources, type Revision } from "./revisions";
import { connection, home, queue, readRequest, register, restore, rpc, save, saveChecks, type Connection, type Send } from "./store";
import { alive, readTrace, traces, traceRoot } from "./traces";

/** Suite ids this machine has already seen registered on a store. */
export function knownSuites(site: string, file = join(home, "registered-suites.json")) {
  let saved: Record<string, string[]> = {};
  try { saved = JSON.parse(readFileSync(file, "utf8")); } catch { /* None yet. */ }
  return {
    ids: new Set(saved[site] ?? []),
    save(ids: string[]) {
      if (ids.every(id => saved[site]?.includes(id))) return;
      mkdirSync(home, { recursive: true });
      writeFileSync(file, JSON.stringify({ ...saved, [site]: ids }));
    },
  };
}

export function pending(dir: string, imported = false) {
  const items: { path: string; bundle: Bundle }[] = [];
  if (!existsSync(dir)) return items;
  for (const file of readdirSync(dir).sort()) {
    if (!/^[a-f0-9]{64}\.json$/.test(file)) continue;
    const path = join(dir, file);
    const { pid, run, rows, blobs }: Bundle & { pid: number } = JSON.parse(readFileSync(path, "utf8"));
    if (run.key + ".json" !== file || !byId.has(run.suite)) throw Error("Invalid local eval receipt");
    if (!imported && alive(pid)) continue;
    if (run.status === "running") run.status = "interrupted";
    items.push({ path, bundle: { run, rows, blobs } });
  }
  return items;
}

// CI artifacts can be downloaded separately from the writer. Export only what the
// Explorer can read. In particular, never include the private blobs or their input files.
export function exportSummaries(dir: string, out: string) {
  const files = pending(dir, true);
  const tests = queuedChecks(dir);
  if (files.length || tests.length) mkdirSync(out, { recursive: true, mode: 0o700 });
  for (const { bundle: { run, rows } } of files) {
    const summary = { ...run, inputs: undefined, report: undefined };
    writeFileSync(join(out, run.key + ".json"), JSON.stringify({ run: summary, rows, blobs: [] }), { flag: "wx", mode: 0o600 });
  }
  for (const { check } of tests) {
    writeFileSync(join(out, "test-" + check.key + ".json"), JSON.stringify(check), { flag: "wx", mode: 0o600 });
  }
  return files.length + tests.length;
}

type Catalog = (CatalogEntry & { count: number; testCount: number; inputCount: number; recent: Run[] })[];
export async function query<T>(config: Connection, path: string, args: Record<string, unknown>): Promise<T> {
  const url = config.site.replace(/\.convex\.site$/, ".convex.cloud").replace(":3211", ":3210");
  const response = await readRequest(url + "/api/query", {
    method: "POST", headers: { "content-type": "application/json" }, redirect: "error",
    body: JSON.stringify({ path: "evals:" + path, args, format: "json" }),
  });
  if (!response.ok) throw Error("Cannot query evals:" + path + " (" + response.status + ")");
  const data = await response.json();
  if (data.status !== "success") throw Error("Query failed for evals:" + path);
  return data.value;
}

type Fingerprints = { checksums: (string | null)[]; revisions: string[] };
export async function changed(send: Send, batch: Bundle[]) {
  const updates: Bundle[] = [];
  for (let i = 0; i < batch.length; i += 150) {
    const page = batch.slice(i, i + 150);
    const { checksums } = await send<Fingerprints>("fingerprints", { keys: page.map(b => b.run.key) });
    for (const [j, b] of page.entries()) {
      // Strip undefined properties exactly as on the wire. Matching a key alone
      // could hide a recovered completion or a conflicting archived payload.
      if (!checksums[j] || checksums[j] !== digest(canonical(JSON.parse(JSON.stringify({ run: b.run, rows: b.rows }))))) {
        updates.push(b);
      }
    }
  }
  return updates;
}

async function deepCheck(send: Send, keys: string[], hashes: Set<string>) {
  const sources = new Set<string>();
  for (let i = 0; i < keys.length; i += 24) {
    const page = keys.slice(i, i + 24);
    const { checksums, revisions } = await send<Fingerprints>("fingerprints", { keys: page, verify: true });
    if (checksums.length !== page.length || checksums.includes(null)) throw Error("Missing run during archive verification");
    for (const version of revisions) sources.add(version);
  }
  for (const version of sources) hashes.add(version);
  const all = [...hashes];
  for (let i = 0; i < all.length;) {
    const checked = await send<number>("verifyBlobs", { hashes: all.slice(i, i + 64) });
    if (checked < 1 || !Number.isSafeInteger(checked)) throw Error("Could not verify private archives");
    i += checked;
  }
  console.log("Verified all case pages and referenced archives", { runs: keys.length, artifacts: hashes.size, recoveredVersions: sources.size });
}

async function verify(config: Connection, deep = false) {
  const send = rpc(config);
  const catalog = await query<Catalog>(config, "catalog", {});
  const definitions = new Map(catalog.map(s => [s.id, s]));
  const hashes = new Set(catalog.map(s => s.version));
  const counts = new Map<string, number>(), seen = new Set<string>(), reports = new Map<string, string>();
  let cursor: string | null = null, cases = 0, scored = 0, complete = 0, last = "";
  do {
    const result: { page: Run[]; isDone: boolean; continueCursor: string } =
      await query(config, "history", { paginationOpts: { cursor, numItems: 60 } });
    for (const run of result.page) {
      const suite = definitions.get(run.suite);
      if (!suite || seen.has(run.key) || (last && last < run.at)) throw Error("Unexpected history ordering or identity");
      if (suite.restricted && run.cases) throw Error("Sealed case count is public");
      if (run.report && !reports.has(run.suite)) reports.set(run.suite, run.report);
      if (run.report) hashes.add(run.report);
      if (run.inputs) hashes.add(run.inputs);
      seen.add(run.key);
      last = run.at;
      cases += run.cases;
      if (run.status === "complete" && !run.exclusion) complete++;
      if (run.metrics.length) scored++;
      counts.set(run.suite, (counts.get(run.suite) ?? 0) + 1);
    }
    cursor = result.isDone ? null : result.continueCursor;
  } while (cursor);
  const fileCounts = new Map<string, number>(), tests = new Set<string>();
  last = "";
  do {
    const result: { page: FileCheck[]; isDone: boolean; continueCursor: string } =
      await query(config, "checks", { paginationOpts: { cursor, numItems: 60 } });
    for (const check of result.page) {
      if (!definitions.get(check.suite)?.files.includes(check.file) || tests.has(check.key) || (last && last < check.at)) {
        throw Error("Unexpected file history ordering or identity");
      }
      last = check.at;
      tests.add(check.key);
      fileCounts.set(check.suite, (fileCounts.get(check.suite) ?? 0) + 1);
    }
    cursor = result.isDone ? null : result.continueCursor;
  } while (cursor);
  let versions = 0, pages = 0, inputs = 0;
  for (const suite of catalog) {
    if ((fileCounts.get(suite.id) ?? 0) !== suite.testCount || (counts.get(suite.id) ?? 0) !== suite.count || suite.recent.some(r => !seen.has(r.key))) {
      throw Error("Run count changed during verification for " + suite.id + ". Retry on a stable catalog.");
    }
    const files = await restore(send, suite.version);
    if (!Array.isArray(files) || files.length !== suite.files.length ||
      files.some((f, i) => f.file !== suite.files[i] || typeof f.content !== "string")) throw Error("Invalid archived inputs for " + suite.id);
    versions++;
    if (suite.inputCount || suite.restricted) {
      const preview = await query<unknown[] | null>(config, "inputs", { suite: suite.id, version: suite.version });
      if ((suite.restricted && preview !== null) || (preview?.length ?? 0) !== suite.inputCount) throw Error("Incorrect input list for " + suite.id);
      inputs += suite.inputCount;
    }
    const report = reports.get(suite.id);
    if (report) await restore(send, report);
    const run = suite.recent[0];
    if (!run) continue;
    let rows = 0;
    for (let page = 0; ; page++) {
      const data = await query<{ run: Run; pages: number; rows: unknown[] }>(config, "detail", { key: run.key, page });
      if (!data || data.run.key !== run.key || (suite.restricted && data.rows.length)) throw Error("Incorrect run detail");
      rows += data.rows.length;
      pages++;
      if (page + 1 >= data.pages) break;
    }
    if (rows !== run.cases) throw Error("Missing cases for " + suite.id);
  }
  for (const suite of suites) if (!definitions.has(suite.id)) throw Error("Missing suite " + suite.id);
  if (deep) await deepCheck(send, [...seen], hashes);
  console.log("Verified Convex archive", { versions, inputs, runs: seen.size, complete, scored, cases, testFiles: tests.size, latestDetailPages: pages, sampleReports: reports.size });
}

async function exportArchive(config: Connection, hash: string, out?: string) {
  if (!/^[a-f0-9]{64}$/.test(hash) || !out) throw Error("Supply --restore <sha256> --out <new file outside the checkout>");
  const path = destination(out);
  writeFileSync(path, JSON.stringify(await restore(rpc(config), hash), null, 2) + "\n", { flag: "wx", mode: 0o600 });
  console.log("Restored and verified " + hash);
}

async function materialize(config: Connection, id: string, key?: string, out?: string) {
  if (!out || !byId.has(id)) throw Error("Supply --materialize <suite> [--run <record ID>] --out <new directory outside the checkout>");
  let hash: string | undefined, source = "Current registered inputs";
  if (key) {
    const detail = await query<{ run: Run; revision?: Revision } | null>(config, "detail", { key, page: 0 });
    if (detail?.run.suite !== id) throw Error("Record does not belong to this suite");
    hash = detail.run.inputs ?? detail.revision?.version;
    source = detail.run.inputs ? "Archived run inputs" : detail.run.source === "public" ? "Files at publication" : "Recovered Git sources";
  } else {
    hash = (await query<Catalog>(config, "catalog", {})).find(s => s.id === id)?.version;
  }
  if (!hash) throw Error("No input version is available for this selection");
  const files = writeSources(id, await restore(rpc(config), hash), out);
  console.log(source, { id, hash, files });
  if (files < byId.get(id)!.files.length) console.log("This version contains only a subset of the current suite files.");
}

export async function main(args: string[]) {
  const { values: opts } = parseArgs({ args, options: {
    backfill: { type: "boolean" }, verify: { type: "boolean" }, deep: { type: "boolean" }, "dry-run": { type: "boolean" },
    exclude: { type: "string" }, reason: { type: "string" },
    restore: { type: "string" }, out: { type: "string" }, since: { type: "string" },
    materialize: { type: "string" }, run: { type: "string" },
    github: { type: "string" }, "zip-cache": { type: "string" },
    "ci-history": { type: "string" }, "ci-cache": { type: "string" },
    trace: { type: "string" }, receipts: { type: "string" }, register: { type: "boolean" },
    "queue-only": { type: "boolean" }, "ci-export": { type: "string" },
  } });
  if (opts["ci-export"]) {
    console.log("Exported eval summaries", exportSummaries(queue, opts["ci-export"]));
    return;
  }
  const config = connection();
  if (opts.run && !opts.materialize) throw Error("--run requires --materialize");
  if (opts["dry-run"] && (opts.restore || opts.materialize || opts.verify)) throw Error("Cannot restore or verify in a dry run");
  if (!config && !opts["dry-run"]) throw Error("Configure the eval writer first. See docs/evals/ARCHIVE.md.");
  if (opts.exclude) {
    if (!/^[a-f0-9]{64}$/.test(opts.exclude) || !opts.reason) throw Error("Supply --exclude <record ID> --reason <public explanation>");
    if (!opts["dry-run"]) console.log("Excluded", await rpc(config!)("exclude", { key: opts.exclude, reason: opts.reason }));
    return;
  }
  if (opts.restore) return exportArchive(config!, opts.restore, opts.out);
  if (opts.materialize) return materialize(config!, opts.materialize, opts.run, opts.out);
  if (opts.verify) return verify(config!, opts.deep);
  if (opts.deep) throw Error("--deep requires --verify");
  const definitions = suites.map(s => definition(s));
  const remote = opts.register || opts.trace || opts.github || opts["ci-history"];
  const pendingRuns = remote ? [] : pending(opts.receipts ?? queue, !!opts.receipts);
  const localTests = remote ? [] : queuedChecks(opts.receipts ?? queue);
  const checks = localTests.map(item => item.check);
  const batch: Bundle[] = pendingRuns.map(item => item.bundle);
  // A normal sync includes every completed Modal trace. A failed import can be retried
  // months later, even after the writer moves to a different computer.
  const since = opts.since ? new Date(opts.since).toISOString() : "";
  if (opts["ci-history"]) {
    const { ciHistory } = await import("./ci-history");
    for (const record of ciHistory(opts["ci-history"], since, checks, opts["ci-cache"])) batch.push(record);
  } else if (opts.github) {
    const { github } = await import("./github");
    for (const record of github(opts.github, since, opts["zip-cache"])) batch.push(record);
  } else if (!opts.register && !opts.receipts && !opts["queue-only"]) {
    if (opts.trace) batch.push(...readTrace(resolve(opts.trace), since, checks));
    else for (const item of traces(traceRoot, since, checks)) batch.push(item);
    if (opts.backfill) for (const source of [published, studies, spanReceipts]) {
      for (const item of source()) if (item.run.at >= since) batch.push(item);
    }
  }
  const seen = new Set<string>(), counts: Record<string, number> = {};
  let rows = 0, scored = 0;
  for (const item of batch) {
    if (seen.has(item.run.key)) throw Error("Duplicate source key " + item.run.key);
    for (const blob of item.blobs) if (digest(blob.body) !== blob.hash) throw Error("Damaged eval receipt");
    seen.add(item.run.key);
    counts[item.run.source] = (counts[item.run.source] ?? 0) + 1;
    if (item.run.metrics.length) scored++;
    rows += item.rows.length;
  }
  if (new Set(checks.map(t => t.key)).size !== checks.length) throw Error("Duplicate test receipt");
  console.log("Eval archive", { suites: definitions.length, runs: seen.size, scored, rows, tests: checks.length, sources: counts });
  const recovered = opts.backfill || opts.github || opts["ci-history"] ? recoverSources(batch.map(item => item.run)) : null;
  if (recovered) console.log("Git sources", { revisions: recovered.revisions.length, publications: recovered.revisions.filter(r => r.key).length,
    subsets: recovered.revisions.filter(r => r.files.length < byId.get(r.suite)!.files.length).length,
    versions: recovered.blobs.length, unavailable: recovered.unavailable });
  if (opts["dry-run"]) return;
  if (!opts.register && !batch.length && !checks.length) return;
  const send = rpc(config!);
  // Only an explicit registration promotes new authoring inputs. An old worktree can
  // upload a measurement without resetting the suite version for all other readers.
  // The catalogue read is about 350 KB and every upload invalidates it, so ask only about suites not seen before.
  // Ephemeral CI runners (`--queue-only`) lack a local cache; skip the preemptive read and register only on failure.
  const ensureRegistered = async (force = false) => {
    const known = knownSuites(config!.site);
    const existing = new Set(!force && definitions.every(d => known.ids.has(d.item.id)) && !opts.register
      ? known.ids : opts.register ? [] : (await query<Catalog>(config!, "catalog", {})).map(s => s.id));
    const missing = definitions.filter(d => !existing.has(d.item.id));
    let count = 0;
    if (missing.length) {
      const { inputs } = await import("./datasets");
      count = await register(send, missing.map(d => ({ ...d, item: { ...d.item, preview: inputs(d) } })));
    }
    known.save(definitions.map(d => d.item.id));
    return count;
  };
  let registered = 0;
  let checkedRegistration = !opts["queue-only"] || !!opts.register;
  if (checkedRegistration) registered = await ensureRegistered();
  const updates = batch.length > 50 ? await changed(send, batch) : batch;
  let result: { inserted: number; finished: number; unchanged: number };
  try {
    result = await save(send, updates);
  } catch (error) {
    if (checkedRegistration) throw error;
    checkedRegistration = true;
    registered = await ensureRegistered(true);
    result = await save(send, updates);
  }
  result.unchanged += batch.length - updates.length;
  if (recovered) console.log("Archived revisions", await saveSources(send, recovered));
  if (!opts.receipts) for (const { path } of pendingRuns) rmSync(path, { force: true });
  console.log("Convex evaluations", { registered, ...result });
  if (checks.length) {
    let testResult: { inserted: number; unchanged: number };
    try {
      testResult = await saveChecks(send, checks);
    } catch (error) {
      if (checkedRegistration) throw error;
      checkedRegistration = true;
      registered = await ensureRegistered(true);
      testResult = await saveChecks(send, checks);
    }
    console.log("Convex test history", testResult);
    if (!opts.receipts) for (const { path } of localTests) rmSync(path, { force: true });
  }
}

if (process.argv[1]?.endsWith("/evals/sync.ts")) main(process.argv.slice(2)).catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});
