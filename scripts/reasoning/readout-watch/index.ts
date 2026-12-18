import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { Net, type RequestOptions } from "../../recheck/lib";
import { digest, sha256 } from "../../recheck/readout-sources";
import { emptyState, scan, select, type Selection, type State } from "./monitor";

function save(path: string, data: unknown) {
  writeFileSync(path + ".tmp", JSON.stringify(data) + "\n", { mode: 0o600 });
  renameSync(path + ".tmp", path);
}
function load<T>(path: string): T { return JSON.parse(readFileSync(path, "utf8")); }

class Collector extends Net {
  readonly captures: { url: string; at: string; status: number; bodySha256: string; etag: string | null }[] = [];
  constructor(recordDir: string, private offline: boolean) {
    super({ recordDir, replay: offline, perHostDelayMs: 600, userAgent: "OnCo readout watch (+https://github.com/judegomila/OnCo)",
      sleep: ms => offline ? Promise.resolve() : new Promise(done => setTimeout(done, ms + Math.random() * 250)) });
  }
  override async get(url: string, init: RequestOptions = {}) {
    const r = await super.get(url, { ...init, tries: this.offline ? 1 : 3 });
    if (r.status === 429) {
      const retry = Number(r.headers.get("retry-after"));
      this.rest(url, Math.max(60, Number.isFinite(retry) ? retry : 0) * 1000);
    }
    this.captures.push({ url, at: new Date().toISOString(), status: r.status,
      bodySha256: sha256(r.text ?? ""), etag: r.headers.get("etag") });
    return r;
  }
}

function tapeHashes(dir: string) {
  return Object.fromEntries(readdirSync(dir).sort().map(file => [file, sha256(readFileSync(join(dir, file), "utf8"))]));
}

async function replay(dir: string) {
  const input = load<{ selection: Selection; prior: State; at: string }>(join(dir, "input.json"));
  const receipts = load<{ input: string; tapes: Record<string, string>; output: string }>(join(dir, "receipts.json"));
  const tapes = join(dir, "responses");
  if (digest(input) !== receipts.input || digest(tapeHashes(tapes)) !== digest(receipts.tapes))
    throw new Error("Recording missing or changed");
  const output = await scan(input.selection, input.prior, input.at, new Collector(tapes, true));
  if (digest(output) !== receipts.output || digest(output.report) !== digest(load(join(dir, "report.json"))))
    throw new Error("Readout replay differs");
  console.log("Offline replay matched", receipts.output);
}

async function run() {
  const { values } = parseArgs({ options: {
    scope: { type: "string", default: "inventory" }, replay: { type: "string" },
    dir: { type: "string", default: ".cache/readout-watch" },
  } });
  if (values.replay) return replay(resolve(values.replay));
  const scope = values.scope;
  if (scope !== "inventory" && scope !== "pilot" && scope !== "questions" && scope !== "daily" && scope !== "weekly")
    throw new Error("Expected --scope inventory, pilot, questions, daily or weekly");
  const root = resolve(values.dir);
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const lock = join(root, "writer.lock");
  writeFileSync(lock, String(process.pid), { flag: "wx" });
  try {
    const { buildManifest } = await import("./manifest");
    const manifest = buildManifest();
    save(join(root, "manifest.json"), manifest);
    console.log(JSON.stringify(manifest.counts));
    if (scope === "inventory") return;
    const at = new Date().toISOString();
    const dir = join(root, "runs", at.replaceAll(":", "-"));
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const checkpoint = join(root, "state.json");
    const prior = existsSync(checkpoint) ? load<State>(checkpoint) : emptyState();
    const selection = select(manifest, scope);
    const input = { prior, selection, at };
    save(join(dir, "input.json"), input);
    const tapes = join(dir, "responses");
    const net = new Collector(tapes, false);
    const output = await scan(selection, prior, at, net);
    save(join(dir, "receipts.json"), { input: digest(input), manifest: digest(manifest), tapes: tapeHashes(tapes),
      output: digest(output), captures: net.captures });
    save(join(dir, "report.json"), output.report);
    await replay(dir);
    save(checkpoint, output.state);
    save(join(root, "latest.json"), output.report);
    const { registrations, pmids, changes, stale } = output.report;
    console.log(JSON.stringify({ dir, registrations, pmids, changes: changes.length, stale: stale.length }));
    if (stale.length) process.exitCode = 1;
  } finally { unlinkSync(lock); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
