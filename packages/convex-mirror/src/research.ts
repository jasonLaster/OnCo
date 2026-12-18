/** Private Phase 0 operator tools. No HTTP route, public file or deploy credential is required. */
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { ConvexHttpClient } from "convex/browser";
import { makeFunctionReference } from "convex/server";
import { z } from "zod";
import { canonical } from "../convex/lib/canonical.js";
import { MIRROR_DIR, REPO_ROOT } from "./client";
import { sandbox } from "./research-sandbox";
import { bylineOf } from "../../../src/lib/reasoning/research-events";
import { checkResearchBook, researchByEntity, researchDigest, validateResearch, verifyResearchCapture } from "../../../src/lib/reasoning/research-admission";
import { ResearchNodeSchema, ResearchRefSchema, sourceOf, type ResearchRow } from "../../../src/lib/reasoning/research-schema";

type Book = "editorial" | "sandbox";
const config = () => z.object({
  deploymentName: z.string().startsWith("anonymous-"),
  ports: z.object({ cloud: z.int().min(1).max(65535) }), adminKey: z.string().min(1),
}).parse(JSON.parse(readFileSync(join(MIRROR_DIR, ".convex/local/default/config.json"), "utf8")));

// Only the anonymous deployment in this worktree. Never look up a hosted site from the environment.
async function localClient() {
  const { deploymentName, ports, adminKey } = config();
  const origin = "http://127.0.0.1:" + ports.cloud;
  const instance = await fetch(origin + "/instance_name", { redirect: "error", signal: AbortSignal.timeout(3000) })
    .catch((e: NodeJS.ErrnoException) => { if (e.code === "ConnectionRefused" || e.code === "ECONNREFUSED") return null; throw e; });
  if (!instance) return null;
  if (!instance.ok || await instance.text() !== deploymentName) throw Error("Start the worktree's local Convex deployment");
  const localFetch = Object.assign(
    (...[url, options]: Parameters<typeof fetch>) => fetch(url, { ...options, redirect: "error" }),
    { preconnect: fetch.preconnect },
  );
  const client = new ConvexHttpClient(origin, { logger: false, fetch: localFetch });
  // The CLI's internal function transport, pinned to this package's Convex SDK.
  (client as ConvexHttpClient & { setAdminAuth(token: string): void }).setAdminAuth(adminKey);
  return client;
}

async function read<T>(name: "verify" | "read", book: Book): Promise<T> {
  const client = await localClient();
  if (client) return client.query(makeFunctionReference<"query">("research:" + name), { book });
  // The CLI can open a stopped local deployment for the duration of one command.
  const { deploymentName } = config();
  const env = readFileSync(join(MIRROR_DIR, ".env.local"), "utf8");
  if (!env.split(/\r?\n/).some(s => s.split(/\s+/)[0] === "CONVEX_DEPLOYMENT=anonymous:" + deploymentName) ||
      /^(?:CONVEX_DEPLOY_KEY|CONVEX_SELF_HOSTED_URL|CONVEX_SELF_HOSTED_ADMIN_KEY)=/m.test(env)) throw Error("Anonymous local deployment required");
  const p = Bun.spawn([join(MIRROR_DIR, "node_modules/.bin/convex"), "run", "research:" + name, JSON.stringify({ book })], {
    cwd: MIRROR_DIR, env: { PATH: process.env.PATH, HOME: process.env.HOME, CONVEX_AGENT_MODE: "anonymous" },
    stdout: "pipe", stderr: "inherit",
  });
  const output = await new Response(p.stdout).text();
  if (await p.exited) throw Error("Local Convex " + name + " failed");
  return JSON.parse(output) as T;
}

function outsideRepo(path: string) {
  const dir = realpathSync(dirname(resolve(path)));
  for (let current = dir; current !== dirname(current); current = dirname(current)) {
    if (current === REPO_ROOT || existsSync(join(current, ".git"))) throw Error("Keep review files outside Git");
  }
}

async function load(file: string, catalogue: string) {
  outsideRepo(realpathSync(file));
  const refs = z.array(ResearchRefSchema).parse(JSON.parse(readFileSync(catalogue, "utf8")));
  const nodes = z.array(ResearchNodeSchema).min(1).parse(JSON.parse(readFileSync(file, "utf8")));
  researchByEntity(nodes, id => refs.find(r => r.id === id));
  const artifacts = new Map<string, Uint8Array>();
  for (const n of nodes) {
    checkResearchBook(n, "editorial");
    const source = sourceOf(n);
    if (!source) continue;
    const artifact = realpathSync(join(dirname(file), "artifacts", source.artifactSha256));
    outsideRepo(artifact);
    const bytes = readFileSync(artifact);
    if (!bytes.length || bytes.length > 512 * 1024) throw Error("Expected a 1–524288 byte capture");
    await verifyResearchCapture(source, bytes, bylineOf(n));
    artifacts.set(source.artifactSha256, bytes);
  }
  const knownAt = new Date().toISOString();
  return { rows: nodes.map(node => ({ node, knownAt })), artifacts };
}

async function ingest(book: Book, { rows, artifacts }: Awaited<ReturnType<typeof load>>, dryRun: boolean) {
  const prior = await read<(ResearchRow & { rev: string })[]>("read", book);
  const revisions = new Map(prior.map(r => [r.node.id, r.rev]));
  const fresh = [];
  for (const row of rows) {
    const rev = revisions.get(row.node.id);
    if (!rev) fresh.push(row);
    else if (rev !== await researchDigest(canonical(row.node))) throw Error("Cannot overwrite " + row.node.id);
  }
  const parsed = validateResearch([...prior, ...fresh]);
  if (dryRun) return { book, fresh: fresh.length, total: parsed.length, artifacts: artifacts.size };
  const client = await localClient();
  if (!client) throw Error("Start the worktree's local Convex deployment before importing");
  for (const [sha256, bytes] of artifacts) {
    await client.mutation(makeFunctionReference<"mutation">("research:capture"),
      { book, sha256, bytes: Uint8Array.from(bytes).buffer });
  }
  const entries = rows.map(r => ({ json: JSON.stringify(r.node), ...(book === "sandbox" && { simulatedAt: r.knownAt }) }));
  const receipt = await client.mutation(makeFunctionReference<"mutation">("research:append"), { book, entries });
  return { ...receipt, ...await read<object>("verify", book) };
}

async function main() {
  const [action, file, catalogue, analysis] = process.argv.slice(2);
  if (action === "sandbox") return ingest("sandbox", await sandbox(), false);
  if ((action === "check" || action === "import") && file && catalogue) {
    return ingest("editorial", await load(file, catalogue), action === "check");
  }
  if (action === "verify") return [await read("verify", "editorial"), await read("verify", "sandbox")];
  if (action === "prepare" && file && catalogue?.endsWith(".json")) {
    outsideRepo(realpathSync(file));
    outsideRepo(catalogue);
    const { prepareRelease } = await import("./research-release");
    const before = await read<{ sha256: string }>("verify", "editorial");
    const rows = await read<ResearchRow[]>("read", "editorial");
    const after = await read<{ sha256: string }>("verify", "editorial");
    if (before.sha256 !== after.sha256) throw Error("Journal changed during review");
    if (analysis) outsideRepo(realpathSync(analysis));
    const edition = prepareRelease(rows, JSON.parse(readFileSync(file, "utf8")), new Date().toISOString().slice(0, 10),
      analysis ? JSON.parse(readFileSync(analysis, "utf8")) : undefined);
    if (analysis) {
      const { checkRoster } = await import("./research-roster");
      await checkRoster(edition, rows, hash => {
        const artifact = realpathSync(join(dirname(analysis), "artifacts", hash));
        outsideRepo(artifact);
        return readFileSync(artifact);
      });
    }
    const json = canonical(edition);
    const hash = await researchDigest(json);
    writeFileSync(catalogue, JSON.stringify({ hash, json }), { mode: 0o600, flag: "wx" });
    return { questions: edition.cards.length, themes: edition.analysis?.themes.length,
      hash, bytes: Buffer.byteLength(json), journal: after.sha256 };
  }
  if (action === "report" && file?.endsWith(".html")) {
    outsideRepo(file);
    const { report } = await import("./research-report");
    const result = await report(await read<ResearchRow[]>("read", "editorial"), await read<ResearchRow[]>("read", "sandbox"));
    writeFileSync(file, result, { mode: 0o600, flag: "wx" });
    return { file, bytes: Buffer.byteLength(result) };
  }
  throw Error("Usage: bun run research [check FILE REFS | import FILE REFS | sandbox | verify | report NEW.html | prepare PLAN NEW.json [ANALYSIS.json]]");
}

if (import.meta.main) console.log(JSON.stringify(await main(), null, 2));
