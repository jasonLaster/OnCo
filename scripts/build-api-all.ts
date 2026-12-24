/**
 * Orchestrates `npm run build:api` in bounded-parallel waves so independent generators use available
 * CI cores without exceeding the 10 GiB CI memory cap or racing on `public/api/v1/` cleanup.
 *
 * Every individual generator still runs standalone with its own `npx tsx scripts/<name>.ts` invocation.
 *
 * Dependency order preserved:
 *   1. Pre-steps (parallel, tiny): github-stars.ts, changelog-sync.ts, build-redirect-stubs.ts
 *      (`changelog-sync.ts` must finish before `build-api.ts` feeds and `newsletter.ts`).
 *   2. Clean `public/api/v1/*` once (preserving `rdf/` for incremental Turtle rewrites in `build-triples.ts`).
 *   3. Heavy wave (max 2 concurrent):
 *      - Lane A: `build-reasoning-api.ts --no-clean` (includes `build-proof-api.ts`, writes `reasoning/` + `reasoning/proofs/`)
 *      - Lane B: `build-api.ts --no-clean`, then `build-lineage-api.ts` (writes `reasoning/lineage/`)
 *   4. Light wave (max 3 concurrent, longest-first):
 *      build-ask-reasoning.ts, build-context.ts, embed.ts, build-ask.ts,
 *      build-triples.ts, build-similar.ts, freshness.ts, build-openapi.ts, newsletter.ts
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { performance } from "node:perf_hooks";

const tsx = createRequire(__filename).resolve("tsx/cli");

interface Task {
  name: string;
  script: string;
  args?: string[];
}

function runTask(task: Task): Promise<{ name: string; ms: number }> {
  const start = performance.now();
  const scriptPath = join(__dirname, task.script);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [tsx, scriptPath, ...(task.args ?? [])], {
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on("data", (d: Buffer) => out.push(d));
    child.stderr.on("data", (d: Buffer) => err.push(d));
    child.on("error", (e) => reject(new Error(`${task.name}: failed to spawn: ${e.message}`)));
    child.on("close", (code, signal) => {
      const ms = performance.now() - start;
      const stdout = Buffer.concat(out).toString("utf8");
      const stderr = Buffer.concat(err).toString("utf8");
      if (stdout) process.stdout.write(stdout);
      if (stderr) process.stderr.write(stderr);
      if (code !== 0) {
        reject(new Error(`${task.name} failed (${signal ? `signal ${signal}` : `exit ${code}`}) after ${(ms / 1000).toFixed(1)}s`));
        return;
      }
      console.log(`build:api: ${task.name} done in ${(ms / 1000).toFixed(1)}s`);
      resolve({ name: task.name, ms });
    });
  });
}

async function runWeightedPool(tasks: Array<Task & { weight: number }>, maxWeight: number, maxTasks: number): Promise<void> {
  const pending = [...tasks];
  let activeWeight = 0;
  let activeTasks = 0;
  let failed: unknown;

  await new Promise<void>((resolve, reject) => {
    const launch = () => {
      if (failed) {
        if (activeTasks === 0) reject(failed);
        return;
      }
      if (pending.length === 0 && activeTasks === 0) {
        resolve();
        return;
      }
      while (activeTasks < maxTasks) {
        const idx = pending.findIndex((t) => activeWeight + t.weight <= maxWeight);
        if (idx === -1) break;
        const [task] = pending.splice(idx, 1);
        activeWeight += task.weight;
        activeTasks++;
        runTask(task)
          .catch((err) => {
            if (!failed) failed = err;
          })
          .finally(() => {
            activeWeight -= task.weight;
            activeTasks--;
            launch();
          });
      }
    };
    launch();
  });
}

async function main() {
  const totalStart = performance.now();

  // 1. Lightweight pre-steps (changelog-sync must complete before build-api and newsletter).
  await Promise.all([
    runTask({ name: "github-stars", script: "github-stars.ts" }),
    runTask({ name: "changelog-sync", script: "changelog-sync.ts" }),
    runTask({ name: "build-redirect-stubs", script: "build-redirect-stubs.ts" }),
  ]);

  // 2. Clean public/api/v1/ once, preserving rdf/ for incremental Turtle rewrites.
  const apiOut = join(process.cwd(), "public", "api", "v1");
  if (existsSync(apiOut)) {
    for (const name of readdirSync(apiOut)) {
      if (name !== "rdf") rmSync(join(apiOut, name), { recursive: true, force: true });
    }
  }
  mkdirSync(apiOut, { recursive: true });

  // 3. Heavy + light generators in one bounded-memory scheduler:
  //    Each heavy task counts as 2 memory units (~3–4 GiB RSS), each light task as 1 unit (~1.5–2 GiB RSS).
  //    Budget = 5 units, max 4 concurrent => up to 2 heavy + 1 light (~9.5 GiB), 1 heavy + 3 light (~9.5 GiB),
  //    or 4 light (~7.5 GiB), keeping all 4 CI vCPUs busy without exceeding the 16 GiB runner.
  interface WeightedTask extends Task {
    weight: number;
  }
  const tasks: WeightedTask[] = [
    { name: "build-api", script: "build-api.ts", args: ["--no-clean"], weight: 2 },
    { name: "build-reasoning-api", script: "build-reasoning-api.ts", args: ["--no-clean"], weight: 2 },
    { name: "build-lineage-api", script: "build-lineage-api.ts", weight: 2 },
    { name: "build-ask-reasoning", script: "build-ask-reasoning.ts", weight: 1 },
    { name: "build-context", script: "build-context.ts", weight: 1 },
    { name: "build-similar", script: "build-similar.ts", weight: 1 },
    { name: "embed", script: "embed.ts", weight: 1 },
    { name: "build-ask", script: "build-ask.ts", weight: 1 },
    { name: "build-triples", script: "build-triples.ts", weight: 1 },
    { name: "freshness", script: "freshness.ts", weight: 1 },
    { name: "build-openapi", script: "build-openapi.ts", weight: 1 },
    { name: "newsletter", script: "newsletter.ts", weight: 1 },
  ];
  await runWeightedPool(tasks, 5, 4);

  console.log(`build:api: all generators finished in ${((performance.now() - totalStart) / 1000).toFixed(1)}s`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
