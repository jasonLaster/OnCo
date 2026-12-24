import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import policy from "../packages/convex-mirror/convex/opsPrivacy.json";
import {
  assertPublic, branchIds, chart, check, checkHours, computeHours, hourlyChart, ptLabel, computeDays, computeWaves, CPU_USD_S, gaps, MEM_USD_S, mergeSeries, opportunities,
  readModal, readSlowestTimings, readTestReports, type Day, type Inputs,
} from "./ops-trends";

// The same rule as clean() in packages/convex-mirror/src/ops.ts, which imports Bun-only modules.
const privateText = new RegExp(policy.private.join("|"), "i");
const clean = (s: string) => (privateText.test(s.trim()) ? "Redacted" : s.trim().slice(0, 512));
const kindOf = (text: string) => (/\bvitest\b/.test(text) ? "vitest" : /typecheck/.test(text) ? "typecheck" : "other");

const root = mkdtempSync(join(tmpdir(), "ops-trends-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
function trace(name: string, meta: object, events: object[], summary?: object, extra: Record<string, object> = {}) {
  const dir = join(root, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "meta.json"), JSON.stringify({ where: "modal", ...meta }));
  writeFileSync(join(dir, "events.jsonl"), events.map(e => JSON.stringify(e)).join("\n") + "\n");
  if (summary) writeFileSync(join(dir, "summary.json"), JSON.stringify(summary));
  for (const [file, body] of Object.entries(extra)) {
    mkdirSync(join(dir, file, ".."), { recursive: true });
    writeFileSync(join(dir, file), JSON.stringify(body));
  }
}

// Directory named in local time on the 16th; the command started at 03:00 UTC on the 17th.
trace("20261216-190000-t3-ingest-pool-433-w75-modal-aaaa", {
  branch: "t3/ingest-pool-433-w75", head: "abc", dirty_files: 0, started: "2026-12-17T02:59:58+00:00",
  jobs: [{ name: "typecheck", cmd: "npm run -s typecheck", cpu: 1.5, mem: 8192 }, { name: "t", cmd: "npx vitest run src/a.test.ts", cpu: 4, mem: 12288 }],
}, [
  { at: "2026-12-17T03:00:00+00:00", phase: "command", event: "start", job: "typecheck" },
  { at: "2026-12-17T03:00:00+00:00", phase: "command", event: "start", job: "t" },
], {
  total_s: 200, jobs: [
    { job: "typecheck", where: "modal", cpu: 1.5, memory_mb: 8192, wall_s: 100, user_s: 120, sys_s: 0, max_rss_mb: 4096, exit: 0, est_usd: 0.01 },
    { job: "t", where: "modal", cpu: 4, memory_mb: 12288, wall_s: 200, user_s: 400, sys_s: 0, max_rss_mb: 6000, exit: 1 },
  ],
}, { "vitest/t.json": { testResults: [{ name: "/repo/src/a.test.ts", startTime: Date.parse("2026-12-17T03:00:10Z"), endTime: Date.parse("2026-12-17T03:01:10Z") }, { name: "/private/x.test.ts", startTime: 0, endTime: 1 }] } });
// Same command, same commit, clean tree: a repeat.
trace("20261216-200000-t3-ingest-pool-433-w75-modal-bbbb", {
  branch: "t3/ingest-pool-433-w75", head: "abc", dirty_files: 0, started: "2026-12-17T04:00:00+00:00",
  jobs: [{ name: "typecheck", cmd: "npm run -s typecheck", cpu: 1.5, mem: 8192 }],
}, [{ at: "2026-12-17T04:00:00+00:00", phase: "command", event: "start", job: "typecheck" }], {
  total_s: 100, jobs: [{ job: "typecheck", where: "modal", cpu: 1.5, memory_mb: 8192, wall_s: 100, user_s: 120, sys_s: 0, max_rss_mb: 4096, exit: 0, est_usd: 0.01 }],
});
// Interrupted: no summary, reaped long after its last event.
trace("20261216-210000-t3-w75-pool437-x-modal-cccc", {
  branch: "t3/w75-pool437-x", started: "2026-12-17T05:00:00+00:00", pid: 0, argv: ["runner", "run", "--timeout", "600"],
  jobs: [{ name: "lint", cmd: "npm run -s lint", cpu: 1, mem: 1024 }],
}, [
  { at: "2026-12-17T05:00:00+00:00", phase: "sandbox", event: "start", job: "lint" },
  { at: "2026-12-17T05:01:40+00:00", phase: "overlay", event: "end", job: "lint" },
], undefined, { "reaped.json": { at: "2026-12-17T09:00:00+00:00" } });
mkdirSync(join(root, "20261216-220000-empty-modal-dddd"));

const modal = readModal(root, { kindOf });
const billing = [{ day: "2026-12-17", resource: "CPU", usd: 0.03 }, { day: "2026-12-17", resource: "Memory", usd: 0.02 }];
const ledger = { extras: new Map(), waveOfPool: new Map(), assigned: new Map(), merged: new Map() };
const input: Inputs = { modal, billing, tokens: [], ledger, tests: readTestReports(root) };

describe("ops trends", () => {
  it("reads pool and wave numbers from branch names", () => {
    expect(branchIds("t3/ingest-pool-432-w74")).toEqual({ pool: "432", wave: 74 });
    expect(branchIds("t3/ingest-wave77-pool440-tacito-pout-1")).toEqual({ pool: "440", wave: 77 });
    expect(branchIds("t3/ingest-wave-78-pool444")).toEqual({ pool: "444", wave: 78 });
    expect(branchIds("t3/structured-reasoning-graph-study")).toEqual({ pool: undefined, wave: undefined });
  });

  it("puts a job on the UTC day its command started, not the directory's local date", () => {
    expect(modal.jobs.map(j => j.day)).toEqual(["2026-12-17", "2026-12-17", "2026-12-17"]);
    const t = modal.jobs.find(j => j.kind === "vitest")!;
    // No est_usd in the summary: the runner's formula, max(request, used) cores and memory over wall time.
    expect(t.estUsd).toBeCloseTo(200 * (4 * CPU_USD_S + 12 * MEM_USD_S), 8);
  });

  it("prices an interrupted run between its last event and its reap or timeout", () => {
    expect(modal.unfinished).toHaveLength(1);
    const u = modal.unfinished[0];
    const rate = CPU_USD_S + MEM_USD_S;
    expect(u.floorUsd).toBeCloseTo(100 * rate, 8);   // to the last traced event
    expect(u.ceilingUsd).toBeCloseTo(600 * rate, 8); // the 600 s timeout came before the reap
    expect(modal.emptyDirs).toHaveLength(1);
  });

  it("computes a day's Modal figures and the gaps it cannot see", () => {
    const [day] = computeDays(input, "2026-12-17", "2026-12-17");
    expect(day.modal.jobs).toBe(3);
    expect(day.modal.failedJobs).toBe(1);
    expect(day.modal.billedUsd).toBe(0.05);
    expect(day.modal.requestedCoreS).toBe(1100);
    expect(day.modal.usedCoreS).toBe(640);
    expect(day.wall.typecheck).toEqual({ jobs: 2, p50S: 100, p90S: 100, hours: 0.06 });
    expect(day.tests?.slowest).toEqual([{ file: "src/a.test.ts", runs: 1, medianS: 60, totalS: 60 }]);
    const waves = computeWaves(input);
    expect(waves.map(w => w.wave)).toEqual(["2026-12-w75"]);
    expect(waves[0].criticalPathMin).toBe(5); // pool 433: 200 s + 100 s, run after run
    const notes = gaps([day], waves);
    expect(notes).toContain("Pools 433, 437 have Modal traces but no ledger run event, so no tokens or verified results");
    expect(notes.some(n => n.includes("1 jobs in interrupted runs"))).toBe(true);
  });

  it("finds repeated and failed work and ranks it by share", () => {
    const days = computeDays(input, "2026-12-17", "2026-12-17");
    const opps = opportunities(input, days);
    expect(opps[0].title).toBe("Stop paying for failed jobs");
    expect(opps.map(o => o.title)).toContain("Reuse results of a command already run on the same commit");
    expect(opps.every((o, i) => i === 0 || o.sharePct <= opps[i - 1].sharePct)).toBe(true);
    expect(() => assertPublic(opps, clean)).not.toThrow();
  });

  it("flags only a regression past both margins", () => {
    const day = (d: string, billedUsd: number) => ({ day: d, modal: { billedUsd }, wall: {}, tokens: null }) as unknown as Day;
    const flat = ["11", "12", "13", "14", "15", "16", "17"].map(d => day(`2026-12-${d}`, 10));
    expect(check(flat).find(v => v.path === "modal.billedUsd")!.status).toBe("ok");
    const worse = [...flat.slice(0, 4), ...["15", "16", "17"].map(d => day(`2026-12-${d}`, 14))];
    expect(check(worse).find(v => v.path === "modal.billedUsd")!.status).toBe("regressed"); // 14 against a median of 10
    const slight = [...flat.slice(0, 4), ...["15", "16", "17"].map(d => day(`2026-12-${d}`, 12))];
    expect(check(slight).find(v => v.path === "modal.billedUsd")!.status).toBe("ok"); // 20% is inside the 25% margin
    expect(check(flat.slice(-2)).find(v => v.path === "modal.billedUsd")!.status).toBe("insufficient");
  });

  it("refuses private text and keeps test paths only when they look like the repository's", () => {
    expect(() => assertPublic({ gaps: ["Pools 433 to 441 lack ledger events"] }, clean)).not.toThrow();
    expect(() => assertPublic({ gaps: ["run on worktree t3-123bd678"] }, clean)).toThrow();
    expect(() => assertPublic({ files: [{ file: "src/app/a11y.test.ts" }] }, clean)).not.toThrow();
    expect(() => assertPublic({ files: [{ file: "/private/x.test.ts" }] }, clean)).toThrow();
    expect(input.tests.map(t => t.file)).toEqual(["src/a.test.ts"]);
  });

  it("allows seven consecutive digits in commit hashes only", () => {
    expect(() => assertPublic({ runs: [{ commit: "7f9681276" }] }, clean)).not.toThrow();
    expect(() => assertPublic({ gaps: ["7f9681276"] }, clean)).toThrow();
  });

  it("rejects ordinary text in a commit field even when it passes clean()", () => {
    expect(() => assertPublic({ runs: [{ commit: "main" }] }, clean)).toThrow("Invalid commit hash");
  });

  it("keeps older days, replaces recomputed ones, appends the run and draws every panel", () => {
    const days = computeDays(input, "2026-12-16", "2026-12-17");
    const prev = mergeSeries(null, [{ ...days[0], day: "2026-12-10" } as Day, days[1]], [], [], { atMs: 1 });
    const next = mergeSeries(prev, days, computeWaves(input), gaps(days, []), { atMs: 2 });
    expect(next.days.map(d => d.day)).toEqual(["2026-12-10", "2026-12-16", "2026-12-17"]);
    expect(next.runs).toHaveLength(2);
    expect(() => assertPublic(next, clean)).not.toThrow();
    const svg = chart(next.days, next.waves);
    expect(svg.match(/class="t"/g)).toHaveLength(6);
    expect(svg).not.toContain("NaN");
  });

  it("reads slowest test timings with backward compatibility and timing age", () => {
    const nowMs = Date.parse("2026-12-24T12:00:00Z");
    const timings = {
      "src/app/nested-anchors.test.ts": 101.44,
      "scripts/search-health.test.ts": 277.12,
      "src/lib/legacy.test.ts": 42.0,
      "src/lib/object-entry.test.ts": { seconds: 55.5, updated_at: "2026-12-23T12:00:00Z" },
      "/private/ignored.test.ts": 999,
      _updated_at: {
        "src/app/nested-anchors.test.ts": "2026-12-22T12:00:00Z",
        "scripts/search-health.test.ts": "2026-12-17T12:00:00Z",
      },
    };
    const slowest = readSlowestTimings(timings, 10, nowMs);
    expect(slowest).toEqual([
      { file: "scripts/search-health.test.ts", seconds: 277.1, updatedDay: "2026-12-17", ageDays: 7 },
      { file: "src/app/nested-anchors.test.ts", seconds: 101.4, updatedDay: "2026-12-22", ageDays: 2 },
      { file: "src/lib/object-entry.test.ts", seconds: 55.5, updatedDay: "2026-12-23", ageDays: 1 },
      { file: "src/lib/legacy.test.ts", seconds: 42 },
    ]);
    expect(() => assertPublic({ slowestTestsNow: slowest }, clean)).not.toThrow();
  });
});

describe("ops trends after the runner checks known failures and keeps a heartbeat (18 Dec 2026)", () => {
  const root2 = mkdtempSync(join(tmpdir(), "ops-trends-known-"));
  afterAll(() => rmSync(root2, { recursive: true, force: true }));
  function write(name: string, meta: object, events: object[], summary?: object) {
    const dir = join(root2, name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "meta.json"), JSON.stringify({ where: "modal", ...meta }));
    writeFileSync(join(dir, "events.jsonl"), events.map(e => JSON.stringify(e)).join("\n") + "\n");
    if (summary) writeFileSync(join(dir, "summary.json"), JSON.stringify(summary));
  }
  const start = (job: string, at: string) => ({ at, phase: "command", event: "start", job });
  // Checked: one failure repeats a recorded one, one is new, one job passed.
  write("20261217-200000-t3-x-modal-eeee", {
    branch: "t3/x", started: "2026-12-18T04:00:00+00:00",
    jobs: [{ name: "a", cmd: "npx vitest run --bail=1 src/a.test.ts", cpu: 1, mem: 4096 }, { name: "b", cmd: "npx vitest run --bail=1 src/b.test.ts", cpu: 1, mem: 4096 },
      { name: "c", cmd: "npm run -s lint", cpu: 1, mem: 4096 }],
  }, [start("a", "2026-12-18T04:00:00+00:00"), start("b", "2026-12-18T04:00:00+00:00"), start("c", "2026-12-18T04:00:00+00:00")], {
    total_s: 10, known_failures: ["a"], jobs: [
      { job: "a", where: "modal", cpu: 1, memory_mb: 4096, wall_s: 10, exit: 1, est_usd: 0.03, known_failure: { level: "same-tree" } },
      { job: "b", where: "modal", cpu: 1, memory_mb: 4096, wall_s: 10, exit: 1, est_usd: 0.01 },
      { job: "c", where: "modal", cpu: 1, memory_mb: 4096, wall_s: 10, exit: 0, est_usd: 0.06 },
    ],
  });
  // Unchecked: a runner from before the check. Its failure is unknown, not zero.
  write("20261216-200000-t3-y-modal-ffff", {
    branch: "t3/y", started: "2026-12-17T04:00:00+00:00", jobs: [{ name: "a", cmd: "npx vitest run src/a.test.ts", cpu: 1, mem: 4096 }],
  }, [start("a", "2026-12-17T04:00:00+00:00")], { total_s: 10, jobs: [{ job: "a", where: "modal", cpu: 1, memory_mb: 4096, wall_s: 10, exit: 1, est_usd: 0.02 }] });
  // Refused before any sandbox: a rerun of a failure on the same tree.
  write("20261217-200100-t3-x-modal-gggg", { branch: "t3/x", started: "2026-12-18T04:01:00+00:00", jobs: [] }, [],
    { total_s: 0, jobs: [], refused: "known failure on this tree", known_failures: { a: {} } });
  // Interrupted with a heartbeat and a sized 900 s timeout: the ceiling is the job's own timeout, not 2,400 s.
  write("20261217-200200-t3-x-modal-hhhh", {
    branch: "t3/x", started: "2026-12-18T04:02:00+00:00", pid: 0, heartbeat_s: 300, argv: ["runner", "run"],
    jobs: [{ name: "t", cmd: "npx vitest run --bail=1 src/a.test.ts", cpu: 1, mem: 1024, timeout_s: 900 }],
  }, [{ at: "2026-12-18T04:02:00+00:00", phase: "sandbox", event: "start", job: "t" }, start("t", "2026-12-18T04:12:00+00:00")]);
  const m = readModal(root2, { kindOf });
  const inp: Inputs = { modal: m, billing: null, tokens: [], ledger: { extras: new Map(), waveOfPool: new Map(), assigned: new Map(), merged: new Map() }, tests: [] };

  it("counts dollars spent rediscovering recorded failures only on days the runner checked", () => {
    const [before, after] = computeDays(inp, "2026-12-17", "2026-12-18");
    expect(before.modal.knownFailureSharePct).toBeNull();
    expect(before.modal.knownFailureUsd).toBeNull();
    expect(after.modal.knownFailureJobs).toBe(1);
    expect(after.modal.knownFailureUsd).toBe(0.03);
    expect(after.modal.knownFailureSharePct).toBe(30); // of the 0.10 dollars the runner checked
    expect(after.modal.refusedReruns).toBe(1);
  });

  it("prices an interrupted run's ceiling at its job's own timeout and says it had a heartbeat", () => {
    expect(m.unfinished).toHaveLength(1);
    expect(m.unfinished[0].heartbeat).toBe(true);
    expect(m.unfinished[0].ceilingUsd).toBeCloseTo(900 * (CPU_USD_S + MEM_USD_S), 8);
    const days = computeDays(inp, "2026-12-17", "2026-12-18");
    const opps = opportunities(inp, days);
    expect(opps.find(o => o.title === "Stop paying for failed jobs")!.evidence).toContain("1 of them, $0.03, repeating a failure already recorded");
    expect(opps.find(o => o.title === "Close sandboxes when a run is interrupted")!.evidence).toContain("1 of 1 interrupted runs had a heartbeat");
    expect(() => assertPublic(opps, clean)).not.toThrow();
    expect(chart(days, [])).not.toContain("NaN");
  });
});

describe("hourly loop", () => {
  const now = Date.parse("2026-12-18T19:31:00Z");
  const job = (ago: number, estUsd: number) => ({
    hour: new Date(now - 31 * 60000 - ago * 3600000).toISOString(), estUsd,
    failed: true, usedCoreS: 6, wallS: 10, cpu: 2, memoryMb: 100, maxRssMb: 101,
  });

  it("excludes partial hours and needs at least four active baseline hours", () => {
    const rows = computeHours({
      job: [job(0, 99), job(1, 2), job(2, 1), job(3, 1), job(4, 1), job(26, 22)],
      run: [{hour: job(1, 0).hour, fullSuite: true}],
      usage: [{hour: job(1, 0).hour, verifiedKnown: true, uncached: 10, cacheRead: 15, output: 5, verifiedResults: 2}],
    }, 25, now);
    expect(rows.at(-1)).toMatchObject({estUsd: 2, failedUsd: 2, cpuUtilPct: 30, memOverPct: 100,
      meanWallS: 10, fullSuiteRuns: 1, tokensPerVerified: 15});
    expect(checkHours(rows)[0]).toMatchObject({recent: 2, median24: 1, samples: 3, status: "insufficient"});
    expect(checkHours(rows)[5].status).toBe("insufficient");
    expect(hourlyChart(rows)).toContain("Fri 18 Dec 10:00 AM PT");
    expect(hourlyChart(rows)).not.toContain("NaN");
  });

  const baseline = [2, 3, 4, 25].map(ago => job(ago, 1));

  it("skips idle hours by source and retains active zeroes", () => {
    const rows = computeHours({
      job: [...baseline.map((j, i) => ({ ...j, failed: i === 0 })), job(1, 1)],
      run: [6, 7, 8, 9].map(ago => ({ hour: job(ago, 0).hour, fullSuite: ago !== 9 })),
    }, 25, now);
    expect(rows.at(-2)).toMatchObject({ usdPerJob: 1, failedUsdPct: 100 });
    expect(rows.at(-6)).toMatchObject({ usdPerJob: null, failedUsdPct: null });
    expect(checkHours(rows)).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "estUsd", median24: 1, samples: 4, status: "ok" }),
      expect.objectContaining({ key: "failedUsd", median24: 0, samples: 4, status: "regressed" }),
      expect.objectContaining({ key: "fullSuiteRuns", median24: 1, samples: 4, status: "ok" }),
    ]));
  });

  it("weights failures by dollars and leaves zero-spend shares undefined", () => {
    const rows = computeHours({ job: [job(2, 0), job(1, 1), { ...job(1, 3), failed: false }] }, 2, now);
    expect(rows[0]).toMatchObject({ usdPerJob: 0, failedUsdPct: null });
    expect(rows[1]).toMatchObject({ usdPerJob: 2, failedUsdPct: 25 });
  });

  it("accepts more jobs at the usual cost and failed-dollar share", () => {
    const rows = computeHours({ job: [...baseline, job(1, 1), job(1, 1), job(1, 1)] }, 25, now);
    const checks = checkHours(rows);
    for (const key of ["estUsd", "failedUsd", "usdPerJob", "failedUsdPct"]) {
      expect(checks.find(v => v.key === key)?.status).toBe("ok");
    }
  });

  it("flags doubled per-job cost even when fewer jobs keep total spend flat", () => {
    const rows = computeHours({ job: [...baseline, ...baseline, job(1, 2)] }, 25, now);
    expect(checkHours(rows).find(v => v.key === "usdPerJob")).toMatchObject({
      recent: 2, median24: 1, samples: 4, status: "regressed",
    });
  });

  it("keeps the two Pacific fall-back hours distinct and skips the spring gap", () => {
    const rows = computeHours({}, 2, Date.parse("2026-11-01T10:15:00Z"));
    expect(rows[0].start).not.toBe(rows[1].start);
    expect(rows.map(r => ptLabel(r.start))).toEqual(["Sun 1 Nov 1:00 AM PT", "Sun 1 Nov 1:00 AM PT"]);
    expect(ptLabel("2026-03-08T10:00:00Z")).toContain("3:00 AM PT");
  });
});
