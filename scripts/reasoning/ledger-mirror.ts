import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { canonical, checkPublic, parseLine } from "../../packages/convex-mirror/convex/ledgerFormat.js";
import type { LedgerEvent, Run, SpanCheck } from "./ingestion-ledger";

const state = resolve("packages/convex-mirror/.convex");
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const identity = (line: string) => sha(canonical(parseLine(line)));
type Credentials = { site: string; token: string };

export function credentials(dir = state, env = process.env): Credentials | undefined {
  const config = join(dir, "onco-local.json");
  let { ONCO_MIRROR_SITE: site, ONCO_MIRROR_TOKEN: token } = env;
  const saved = !site;
  if (saved) {
    if (!existsSync(config)) return;
    ({ site, token } = JSON.parse(readFileSync(config, "utf8")));
  }
  if (typeof site !== "string" || (!/^http:\/\/127\.0\.0\.1:\d+$/.test(site) &&
      (saved || !/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.convex\.site$/.test(site))) ||
      typeof token !== "string" || token.length < 32) throw Error("Invalid mirror configuration");
  return { site, token };
}

export function mirror(config = credentials(), dir = state) {
  if (!config) throw Error("Configure the Convex mirror first");
  const { site, token } = config;
  async function post<T>(op: string, args: object): Promise<T> {
    const response = await fetch(site + "/mirror", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        "User-Agent": "OnCo-Internal-Check/1.0 (ledger-mirror)",
      },
      body: JSON.stringify({ op, args }),
    });
    if (!response.ok) throw Error(`${op} failed (HTTP ${response.status})`);
    return response.json();
  }
  const queue = join(dir, "ledger-" + sha(site).slice(0, 24));
  return { post, queue };
}
type Client = ReturnType<typeof mirror>;

export async function exportLedger(client: Client) {
  const lines: string[] = [];
  let through: number | undefined;
  do {
    const page: { through: number; rows: { seq: number; digest: string; json: string }[] } =
      await client.post("ledgerPage", { after: lines.length, through });
    through ??= page.through;
    if (!Number.isSafeInteger(through) || through < 0 || page.through !== through ||
        (!page.rows.length && lines.length < through)) throw Error("Incomplete ledger export");
    for (const { seq, digest, json } of page.rows) {
      if (seq !== lines.length + 1 || seq > through || identity(json) !== digest) throw Error("Invalid ledger sequence or hash");
      lines.push(json);
    }
  } while (lines.length < through);
  return lines.length ? lines.join("\n") + "\n" : "";
}

// The verifier can include error details, URLs and local filenames. Only these fields travel.
function publicChecks(run: Run, checks: SpanCheck[]) {
  const receipt = run.verification?.receipt;
  if (!receipt || receipt.spans !== checks.length || sha(JSON.stringify(checks)) !== receipt.digest) {
    throw Error("Span receipt mismatch");
  }
  return checks.map(({ pmid, result, location, status, quoteHash, sha256 }) => {
    const row = { pmid, rid: result, location, status, quoteSha256: quoteHash, artifactSha256: sha256 };
    checkPublic(row);
    if (!/^[1-9]\d*$/.test(pmid) || !quoteHash || !/^[a-f0-9]{64}$/.test(quoteHash) ||
        (sha256 !== undefined && !/^[a-f0-9]{64}$/.test(sha256))) {
      throw Error("Invalid span fingerprint");
    }
    return row;
  });
}
type Checks = ReturnType<typeof publicChecks>;

async function uploadChecks(client: Client, line: string, checks: Checks) {
  const runKey = identity(line);
  const receipt = JSON.parse(line).verification.receipt.digest;
  let added = 0;
  for (let start = 0; start < checks.length; start += 128) {
    added += await client.post<number>("ledgerChecks", { runKey, receipt, start, checks: checks.slice(start, start + 128) });
  }
  return added;
}

export async function importLedger(client: Client, file: string, spans?: string) {
  if (file && !file.endsWith("\n")) throw Error("Expected newline-terminated ledger");
  const lines = file ? file.slice(0, -1).split("\n") : [];
  const digests = new Set(lines.map(identity));
  if (digests.size !== lines.length) throw Error("Duplicate ledger event");
  let added = 0, checks = 0, missingReceipts = 0;
  for (let i = 0; i < lines.length; i += 64) {
    const batch = lines.slice(i, i + 64);
    const result = await client.post<{ added: number }>("ledgerAppend", { start: i + 1, lines: batch });
    added += result.added;
  }
  if (await exportLedger(client) !== file) throw Error("Ledger round trip differs");
  if (spans) {
    const files = existsSync(spans) ? readdirSync(spans) : [];
    for (const line of lines) {
      const run = JSON.parse(line);
      const digest = run.verification?.receipt?.digest;
      if (!digest) continue;
      const name = files.find(f => f.endsWith("-" + digest + ".json"));
      if (!name) { missingReceipts++; continue; }
      const raw = JSON.parse(readFileSync(join(spans, name), "utf8"));
      checks += await uploadChecks(client, line, publicChecks(run, raw.checks));
    }
  }
  return { events: lines.length, added, sha256: sha(file), checks, missingReceipts };
}

export const spanDirectory = join(homedir(), ".onco-modal", "span-traces");

export async function reserve(client: Client, lines: string[]) {
  const result = await client.post<{ conflict?: string; pmid?: string; claimed?: number }>("ledgerClaim", { lines });
  if (result.conflict) throw Error(`Claim conflict with pool ${result.conflict}${result.pmid ? " for PMID " + result.pmid : ""}. Replan.`);
  if (result.claimed !== lines.reduce((n, line) => n + parseLine(line).pmids.length, 0)) throw Error("Incomplete claim");
}

type Job = { line: string; previous?: string; checks?: Checks };

// Destination-specific, immutable jobs. Concurrent drainers can replay the same job safely.
// Stop at the first failure so a later merge cannot overtake its assignment.
export async function drain(client: Client, file?: string) {
  let drained = 0;
  if (!existsSync(client.queue)) return drained;
  for (const name of readdirSync(client.queue).filter(f => f.endsWith(".pending")).sort()) {
    const path = join(client.queue, name);
    let job: Job;
    try { job = JSON.parse(readFileSync(path, "utf8")); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
      throw error;
    }
    const result = await client.post<{ missingPrevious?: boolean }>("ledgerAppend", { lines: [job.line], previous: job.previous });
    if (result.missingPrevious) {
      // Bootstrap from the authoritative file only if the queued event is still in that file.
      const text = file && readFileSync(file, "utf8");
      if (!text || !text.split("\n").includes(job.line)) throw Error("Missing ledger prefix. Reconcile before draining.");
      await importLedger(client, text);
    }
    if (job.checks) await uploadChecks(client, job.line, job.checks);
    rmSync(path, { force: true });
    drained++;
  }
  return drained;
}

let scheduled = false;
function backgroundDrain() {
  if (scheduled) return;
  scheduled = true;
  setImmediate(() => {
    const cli = fileURLToPath(new URL("./ingestion-ledger.ts", import.meta.url));
    const child = spawn(process.execPath, ["--import", "tsx", cli, "drain"], { detached: true, stdio: "ignore" });
    child.on("error", () => console.error("Ledger queued. Run drain to retry."));
    child.unref();
  });
}

export function appendEvent(file: string, event: LedgerEvent, checks?: SpanCheck[], dir = state, launch = backgroundDrain) {
  const line = JSON.stringify(event);
  parseLine(line);
  appendFileSync(file, line + "\n");
  try {
    const config = credentials(dir);
    if (!config) return;
    const { queue } = mirror(config, dir);
    mkdirSync(queue, { recursive: true, mode: 0o700 });
    const lines = readFileSync(file, "utf8").split("\n");
    const position = lines.lastIndexOf(line);
    if (position < 0) throw Error("Ledger changed during enqueue");
    const job: Job = { line, previous: position ? identity(lines[position - 1]) : undefined };
    if (checks && event.event === "run") {
      try { job.checks = publicChecks(event, checks); }
      catch { console.error("Span checks rejected. The ledger event is still queued."); }
    }
    const name = String(position).padStart(16, "0") + "-" + identity(line);
    const temp = join(queue, randomUUID() + ".tmp");
    writeFileSync(temp, JSON.stringify(job), { flag: "wx", mode: 0o600 });
    renameSync(temp, join(queue, name + ".pending"));
    launch();
  } catch {
    console.error("Ledger saved locally. Check mirror settings and retry with import --write.");
  }
}
