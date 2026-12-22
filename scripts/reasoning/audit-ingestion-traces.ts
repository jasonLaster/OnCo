/** Reconcile the public ledger with local request counters and Modal receipts.
 * No commands, paths, session IDs or message content leave the machine.
 * npx tsx scripts/reasoning/audit-ingestion-traces.ts [--raw] [--through 370]
 * npx tsx scripts/reasoning/audit-ingestion-traces.ts --overhead [--through 376]
 *   prints what workers' contexts held before they first read a paper (worker-overhead.ts), and nothing else.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { spanReceipt, antigravityIndex, claudeTranscriptsFor, gateTime, readLedger, report, revisions, rolloutIndex, type LedgerEvent } from "./ingestion-ledger";
import { trajectory } from "./worker-trajectory";
import { overhead, summarizeOverhead, type OverheadRow } from "./worker-overhead";

export function audit(events: LedgerEvent[]) {
  const assignments = events.filter(e => e.event === "assign");
  const jobs = [...revisions(events).values()];
  const rows = report(events).rows;
  const workers = rows.filter(r => r.kind === "pool");
  const failures = events.flatMap(e => e.event === "disposition" && e.failedAttempt ? [e.failedAttempt] : []);
  const papers = assignments.flatMap(a => {
    const pool = a.pool;
    const runs = jobs.filter(j => j.pool === pool);
    const merges = events.filter(e => e.event === "merge").filter(e => e.pool === pool);
    return a.pmids.map(pmid => {
      const reason = events.filter(e => e.event === "disposition").findLast(e => e.pool === pool && e.pmids.includes(pmid))?.reason;
      const r = runs.find(j => j.pmids.includes(pmid));
      const excluded = merges.some(m => m.noCancerResults?.includes(pmid)) ? "no-cancer-results" : reason;
      // An audit reopened this exclusion. The paper's later pool, if any, has its own row.
      const reopened = events.some(e => e.event === "reopen" && e.pool === pool && e.pmid === pmid);
      const state = merges.some(m => m.dropped.includes(pmid)) ? "dropped"
        : r ? r.kind === "coordinator" ? "coordinator" : merges.length ? "merged" : "unmerged"
        : excluded && reopened ? "reopened"
        : excluded ?? (runs.length || merges.length ? "unexplained" : "pending");
      return { pool, pmid, state, reason };
    });
  });
  const spend = [...jobs.filter(j => !j.kind || j.kind === "pool"), ...failures].flatMap(j => j.usage ? [j.usage] : []);
  return {
    assignments: assignments.length, papers: papers.length,
    recoveredBriefs: assignments.filter(a => !a.briefHash && events.some(e => e.event === "brief-replay" && e.pool === a.pool)).length,
    missingBrief: assignments.filter(a => !a.briefHash && !events.some(e => e.event === "brief-replay" && e.pool === a.pool)).length,
    missingRequest: assignments.filter(a => !a.requested).length,
    byState: Object.fromEntries([...new Set(papers.map(p => p.state))].map(s => [s, papers.filter(p => p.state === s).length])),
    exceptions: papers.filter(p => p.reason || p.state !== "merged"),
    superseded: events.filter(e => e.event === "run").length - jobs.length,
    workers: workers.length, failedWithoutCommit: failures.length,
    observedWorkerTokens: spend.reduce((s,u) => ({ uncached: s.uncached + u.input - u.cached,
      read: s.read + u.cached, output: s.output + u.output }), { uncached: 0, read: 0, output: 0 }),
    missingUsage: rows.filter(r => r.inputTokens === null).map(r => [r.pool,r.kind]),
    unknownSettings: workers.filter(r => r.setting === "unknown").map(r => r.pool),
    requestMismatch: workers.filter(r => r.matchedRequest === false).map(r => r.pool),
    noBoundary: workers.filter(r => !r.afterGate).map(r => r.pool),
    missingVerification: workers.filter(r => r.verifiedResults === null).map(r => r.pool),
  };
}

// Some interrupted batches wrote logs but never returned an exit for every job.
export function exits(names: string[], lines: string[], summaries: { job: string; exit: number }[] = []) {
  const ended = new Map<string, number[]>();
  for (const line of lines) {
    if (!line) continue;
    const e = JSON.parse(line);
    if (e.phase === "command" && e.event === "end" && Number.isInteger(e.exit))
      ended.set(e.job, [...ended.get(e.job) ?? [], e.exit]);
  }
  const missing = names.filter(n => ended.get(n)?.length !== 1);
  const recovered = missing.flatMap(n => {
    const rows = summaries.filter(s => s.job === n && Number.isInteger(s.exit));
    return rows.length === 1 ? [rows[0].exit] : [];
  });
  return { missing: missing.length, recovered,
    failed: names.filter(n => ended.get(n)?.some(code => code !== 0)).length };
}

type Receipt = ReturnType<typeof spanReceipt> & { papers?: number };
const receiptDir = join(homedir(), ".onco-modal", "span-traces");

// Recompute each status count as well as the digest. A changed public breakdown
// can otherwise give a body match credit for checking an appendix.
export function verifyReceipts(entries: { key: string; expected: Receipt }[], dir = receiptDir) {
  const files = existsSync(dir) ? readdirSync(dir) : [];
  const missing: string[] = [];
  for (const { key, expected } of entries) {
    if (!files.some(f => {
      if (!f.endsWith("-" + expected.digest + ".json")) return false;
      try {
        const data = JSON.parse(readFileSync(join(dir, f), "utf8"));
        const actual = spanReceipt(data.checks, data);
        return actual.digest === expected.digest && actual.spans === expected.spans &&
          actual.matched === expected.matched && actual.supplements === expected.supplements &&
          actual.strict === expected.strict && actual.includeSupplements === expected.includeSupplements &&
          isDeepStrictEqual(actual.statuses, expected.statuses) &&
          (expected.papers === undefined || expected.papers === new Set(data.checks.map((c: { pmid: string }) => c.pmid)).size);
      } catch { return false; }
    })) missing.push(key);
  }
  return { linked: entries.length, missing };
}

export function checkReceipts(events: LedgerEvent[], dir = receiptDir) {
  return verifyReceipts([...revisions(events).values()].flatMap(r =>
    r.verification?.receipt ? [{ key: r.pool, expected: r.verification.receipt }] : []), dir);
}

type Batch = { dir: string; start?: number; summary: boolean; logs: boolean; missing: number; failed: number; recovered: number[] };

/** Recorded worker revisions with the Modal batches of their branch and the one session directory those name.
 * A branch seen from two directories gets no transcripts: guessing would let another task's session in. */
function workerSessions(events: LedgerEvent[]) {
  const index = rolloutIndex();
  const agIndex = antigravityIndex();
  const workers = [...revisions(events).values()].filter(r => !r.kind || r.kind === "pool");
  const branches = new Set(workers.map(r => r.branch));
  const root = join(homedir(), ".onco-modal", "traces");
  const traces = new Map<string, Batch[]>();
  for (const entry of existsSync(root) ? readdirSync(root) : []) {
    const path = join(root, entry);
    if (!existsSync(join(path, "meta.json"))) continue;
    const m = JSON.parse(readFileSync(join(path,"meta.json"), "utf8"));
    if (!branches.has(m.branch)) continue;
    const batch = traces.get(m.branch) ?? [];
    const eventsPath = join(path, "events.jsonl");
    const summaryFile = join(path, "summary.json");
    const summary = existsSync(summaryFile) ? JSON.parse(readFileSync(summaryFile, "utf8")) : undefined;
    const status = exits(m.jobs.map((j: {name: string}) => j.name),
      existsSync(eventsPath) ? readFileSync(eventsPath, "utf8").split("\n") : [], summary?.jobs);
    batch.push({ ...status, dir: m.worktree, start: gateTime(m), summary: existsSync(join(path,"summary.json")),
      logs: !!m.jobs?.length && m.jobs.every((j: {name:string}) => existsSync(join(path,"jobs",j.name+".log"))) });
    traces.set(m.branch,batch);
  }
  return workers.map(r => {
    const batches = traces.get(r.branch) ?? [];
    const dirs = [...new Set(batches.map(b => b.dir).filter(Boolean))];
    const files = dirs.length === 1 ? [...(index.get(dirs[0]) ?? []), ...claudeTranscriptsFor(dirs[0]), ...(agIndex.get(dirs[0]) ?? [])] : [];
    const gate = Math.min(...batches.map(b => b.start ?? Infinity));
    return { r, batches, files, gate: Number.isFinite(gate) ? gate : undefined };
  });
}

function rawAudit(events: LedgerEvent[]) {
  const results = workerSessions(events).map(({ r, batches, files, gate }) => {
    const recorded = r.trajectory ?? events.filter(e => e.event === "trajectory").find(e => e.pool === r.pool && e.commit === r.commit)?.trajectory;
    let counters = "missing";
    if (files.length) {
      try {
        const t = trajectory(files.map(f => readFileSync(f,"utf8").split("\n")), gate);
        counters = t.complete && files.length === r.usage?.sessions && t.total.output === r.usage.output &&
          t.total.read === r.usage.cached && t.total.uncached === r.usage.input - r.usage.cached &&
          JSON.stringify(t) === JSON.stringify(recorded) ? "matched" : "different";
      } catch { counters = "unreadable"; }
    }
    return { pool: r.pool, counters, batches: batches.length, expected: r.modalRuns,
      missingExits: batches.reduce((n,b) => n+b.missing,0),
      summaryOnlyExits: batches.flatMap(b => b.recovered).sort((a,b) => a-b),
      unknownExits: batches.reduce((n,b) => n + b.missing - b.recovered.length, 0),
      knownFailuresWithoutSummary: batches.filter(b => !b.summary).reduce((n,b) => n+b.failed,0),
      missingSummary: batches.filter(b => !b.summary).length, missingLogs: batches.filter(b => !b.logs).length };
  });
  return { receipts: checkReceipts(events), matched: results.filter(r => r.counters === "matched").length,
    batches: results.reduce((n,r) => n+r.batches,0),
    exceptions: results.filter(r => r.counters !== "matched" || r.batches !== r.expected || r.missingSummary || r.missingExits || r.missingLogs) };
}

/** Fixed overhead and the read-file split, for workers whose one local session reproduces the ledger's counters.
 * Anything else is left out and counted, so another task's session cannot enter the figures. */
function overheadAudit(events: LedgerEvent[]) {
  const settings = new Map(report(events).rows.filter(r => r.kind === "pool").map(r => [r.pool, r]));
  const rows: OverheadRow[] = [];
  const excluded: string[] = [];
  for (const { r, files } of workerSessions(events)) {
    const u = r.usage, row = settings.get(r.pool);
    try {
      if (files.length !== 1 || !u || !row) throw Error("out of scope");
      const lines = readFileSync(files[0], "utf8").split("\n");
      const a = events.find(e => e.event === "assign" && e.pool === r.pool);
      const ids = a?.event === "assign" ? a.pmids.flatMap(id => [id, ...(a.sources?.[id]?.pmcid ? [a.sources[id].pmcid] : [])]) : r.pmids;
      const o = overhead(lines, r.pool, ids);
      if (!o.complete || o.total.output !== u.output || o.total.read !== u.cached || o.total.uncached !== u.input - u.cached)
        throw Error("counters differ");
      rows.push({ pool: r.pool, setting: row.setting, overhead: o, afterGateUncached: row.afterGate?.uncached ?? null });
    } catch { excluded.push(r.pool); }
  }
  return { ...summarizeOverhead(rows), excluded };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({options:{overhead:{type:"boolean"},snapshot:{type:"string"},raw:{type:"boolean"},through:{type:"string"}}});
  if (values.through && !/^\d+$/.test(values.through)) throw Error("Expected a numeric pool");
  const events = readLedger().filter(e => e.event === "improve" || !values.through || Number(e.pool) <= Number(values.through));
  if (values.overhead && (values.raw || values.snapshot)) throw Error("Run --overhead separately from receipt reconciliation");
  if (values.overhead) {
    // A diagnostic, not a reconciliation: it never fails the audit.
    console.log(JSON.stringify({ through: values.through ? Number(values.through) : null, ...overheadAudit(events) }, null, 1));
  } else {
    const summary = audit(events);
    const raw = values.raw ? rawAudit(events) : undefined;
    // A snapshot can also cover independent replays that have no worker run.
    let snapshot;
    if (values.snapshot) {
      const receipts: (Receipt & { revision: string })[] = JSON.parse(readFileSync(values.snapshot, "utf8")).receipts;
      if (!Array.isArray(receipts) || !receipts.length) throw Error("Expected nonempty snapshot receipts");
      snapshot = verifyReceipts(receipts.map(expected => ({ key: expected.revision, expected })));
    }
    console.log(JSON.stringify({ ...summary, raw, snapshot },null,2));
    if (snapshot?.missing.length || summary.missingBrief || summary.missingRequest || summary.missingUsage.length || summary.noBoundary.length ||
      summary.missingVerification.length || raw?.receipts.missing.length || summary.byState.blocked || summary.byState.failed ||
      summary.byState.unexplained || summary.byState.pending || summary.byState.unmerged ||
      summary.unknownSettings.length || summary.requestMismatch.length || raw?.exceptions.length) process.exitCode = 1;
  }
}
