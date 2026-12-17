/**
 * Runs the rare-disease pipeline down scripts/rare/queue.json, highest score first (owner, 11 December 2026: "do it
 * and extend into doing all the rare diseases working from oncology related out").
 *
 *   npx tsx scripts/rare/batch.ts --budget 250 --parallel 3
 *
 * Stops starting new diseases once the money spent would pass --budget (dollars). What happened to each disease is kept
 * in .cache/rare/batch.json, so a second run picks up where the first stopped and never pays for a page twice. A
 * failure (an approved medicine missing, an opening sentence that did not survive) is recorded and not retried; run
 * the pipeline on that disease by hand to see why. src/data/rare/generated/index.ts is rewritten after every page.
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const STATE = join(ROOT, ".cache", "rare", "batch.json");
const GEN = join(ROOT, "src", "data", "rare", "generated");
const arg = (k: string, d: number) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const budget = arg("--budget", 0), parallel = arg("--parallel", 3);
if (!(budget > 0)) throw new Error("give a budget in dollars, for example --budget 250");

type Done = { status: "written" | "failed"; name: string; slug?: string; spent: number; error?: string; at: string };
const state: Record<string, Done> = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {};
const queue = (JSON.parse(readFileSync(join(ROOT, "scripts/rare/queue.json"), "utf8")).diseases as Array<{ orpha: string; name: string; route?: string }>).filter((d) => !state[d.orpha] && d.route !== "cancer-page");
const total = () => Object.values(state).reduce((n, d) => n + d.spent, 0);
/** The most one page has cost so far, as the margin kept below the budget before starting another. */
const margin = () => Math.max(5, ...Object.values(state).map((d) => d.spent));

/** The list of pages the site shows: every JSON file the pipeline has written. */
function writeIndex() {
  const files = readdirSync(GEN).filter((f) => f.endsWith(".json")).sort();
  const name = (f: string) => f.replace(/\.json$/, "").replace(/-(\w)/g, (_, c: string) => c.toUpperCase()).replace(/^(\d)/, "_$1");
  writeFileSync(join(GEN, "index.ts"), [
    "/** Every page the pipeline has written. Rewritten by scripts/rare/batch.ts; nothing appears until it is listed here. */",
    'import type { Generated } from "../generated";',
    ...files.map((f) => `import ${name(f)} from "./${f}";`),
    "",
    `export const GENERATED: Generated[] = [${files.map(name).join(", ")}];`,
    "",
  ].join("\n"));
}

function run(d: { orpha: string; name: string }): Promise<void> {
  return new Promise((done) => {
    const child = spawn("npx", ["tsx", "scripts/rare/pipeline.ts", d.orpha], { cwd: ROOT });
    let out = "";
    child.stdout.on("data", (b) => { out += b; });
    child.stderr.on("data", (b) => { out += b; });
    child.on("close", (code) => {
      const slug = /wrote src\/data\/rare\/generated\/([^.]+)\.json/.exec(out)?.[1];
      const spent = Number([...out.matchAll(/\$(\d+\.\d\d)/g)].pop()?.[1] ?? 0);
      state[d.orpha] = code === 0 && slug
        ? { status: "written", name: d.name, slug, spent, at: new Date().toISOString() }
        : { status: "failed", name: d.name, spent, error: out.trim().split("\n").slice(-2).join(" ").slice(0, 400), at: new Date().toISOString() };
      writeFileSync(STATE, JSON.stringify(state, null, 1));
      if (slug) writeIndex();
      console.log(`${state[d.orpha].status} ${d.name} (ORPHA:${d.orpha}) $${spent.toFixed(2)}; total $${total().toFixed(2)}${state[d.orpha].error ? `: ${state[d.orpha].error}` : ""}`);
      done();
    });
  });
}

async function main() {
  // First, so the list matches the files: with a held page moved out and the list unchanged, every disease that got as
  // far as loading the corpus failed on the missing file, ADA-SCID among them (13 December 2026).
  writeIndex();
  const running = new Set<Promise<void>>();
  for (const d of queue) {
    while (running.size >= parallel) await Promise.race(running);
    // Every page in flight could cost as much as the dearest so far.
    if (total() + margin() * (running.size + 1) > budget) { console.log(`stopping: $${total().toFixed(2)} spent of $${budget}`); break; }
    const p = run(d).finally(() => running.delete(p));
    running.add(p);
  }
  await Promise.all(running);
  writeIndex();
  const s = Object.values(state);
  console.log(`done: ${s.filter((x) => x.status === "written").length} written, ${s.filter((x) => x.status === "failed").length} failed, $${total().toFixed(2)} spent`);
}

main();
