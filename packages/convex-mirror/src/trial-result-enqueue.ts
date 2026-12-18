/**
 * Upsert the trial-result candidates file (scripts/trial-result-papers.ts build) into the ingest queue's
 * `trial-result` bucket, then store the summary counted from the table.
 *
 *   bun run packages/convex-mirror/src/trial-result-enqueue.ts [--file candidates.json] [--dry-run] [--allow-remote]
 *
 * Rows already in the queue are left alone: an upsert replaces every field but status and provenance, so it would
 * reset a row another bucket or a worker owns. The candidates file already drops queued keys when it is built; this
 * checks again against the live queue, because the queue moves while the file waits.
 */
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { byteBatches, createRpcClient, loadConfig, queryPublic, type RpcClient } from "./client";
import { cancerHintFor, recountSummary, type QueueRow } from "./ingest-queue-sync";

export type Candidate = {
  key: string;
  pmid: string;
  pmcid?: string;
  doi?: string;
  title: string;
  journal?: string;
  year?: number;
  priority: number;
};

export function candidateRow(c: Candidate, now: number): QueueRow {
  const title = c.title.trim();
  const cancerHint = cancerHintFor(title);
  const row: Omit<QueueRow, "searchText"> = {
    key: c.key,
    pmid: c.pmid,
    ...(c.pmcid && { pmcid: c.pmcid }),
    ...(c.doi && { doi: c.doi.toLowerCase() }),
    title,
    ...(c.journal && { journal: c.journal }),
    ...(c.year && { year: c.year }),
    sourceBucket: "trial-result",
    priority: Math.max(0, Math.min(100, Math.round(c.priority))),
    status: "pending",
    // Nothing is cached for these papers yet. Open access is a lead, not a stored article.
    hasFullText: false,
    hasPdf: false,
    articleCached: false,
    resultsCount: 0,
    claimsCount: 0,
    ...(cancerHint && { cancerHint }),
    updatedAt: now,
  };
  const searchText = [row.title, row.pmid, row.pmcid, row.doi, row.journal, row.cancerHint]
    .filter(Boolean).join(" ").toLowerCase().replace(/\s+/g, " ").slice(0, 1900);
  return { ...row, searchText };
}

type ListPage = { items: { key: string; sourceBucket: string }[]; hasMore: boolean; nextCursor: string | null };
export type ListQueue = (args: { sourceBucket?: string; cursor: string | null; limit: number }) => Promise<ListPage>;

export const publicLister = (convexUrl: string): ListQueue => async args =>
  (await queryPublic<ListPage>(convexUrl, "ingestQueue:list", args, 60_000)).value;

/** Every key in the queue, or in one bucket, read page by page from the public list. */
export async function queueKeys(list: ListQueue, sourceBucket?: string): Promise<Map<string, string>> {
  const keys = new Map<string, string>();
  let cursor: string | null = null;
  do {
    const page = await list({ ...(sourceBucket && { sourceBucket }), cursor, limit: 100 });
    for (const item of page.items) keys.set(item.key, item.sourceBucket);
    cursor = page.hasMore ? page.nextCursor : null;
  } while (cursor);
  return keys;
}

export async function enqueue(rpc: RpcClient, list: ListQueue, candidates: Candidate[], now = Date.now(), log = console.error) {
  const existing = await queueKeys(list);
  const alreadyQueued: Record<string, number> = {};
  const fresh: QueueRow[] = [];
  for (const c of candidates) {
    const bucket = existing.get(c.key);
    if (bucket) alreadyQueued[bucket] = (alreadyQueued[bucket] ?? 0) + 1;
    else fresh.push(candidateRow(c, now));
  }
  const batches = byteBatches(fresh, 100, 700_000);
  let inserted = 0, updated = 0, unchanged = 0;
  for (const [i, rows] of batches.entries()) {
    const r = await rpc<{ inserted: number; updated: number; unchanged: number }>("ingestQueueUpsertBatch", { rows });
    inserted += r.inserted;
    updated += r.updated;
    unchanged += r.unchanged;
    if ((i + 1) % 20 === 0 || i + 1 === batches.length) log(`[trial-result-enqueue] ${i + 1}/${batches.length} batches`);
  }
  const summary = await recountSummary(rpc, now);
  const trialResultRows = (await queueKeys(list, "trial-result")).size;
  return { candidates: candidates.length, queueBefore: existing.size, alreadyQueued, sent: fresh.length, inserted, updated, unchanged, trialResultRows, summary };
}

async function main() {
  const { values } = parseArgs({
    args: Bun.argv.slice(2),
    strict: true,
    options: { file: { type: "string" }, "dry-run": { type: "boolean" }, "allow-remote": { type: "boolean" }, config: { type: "string" } },
  });
  const file = values.file ?? join(homedir(), ".onco-modal", "ingestion-manager", "trial-result-candidates.json");
  const candidates: Candidate[] = JSON.parse(readFileSync(file, "utf8")).candidates;
  if (new Set(candidates.map(c => c.key)).size !== candidates.length) throw Error("Duplicate candidate key");
  const now = Date.now();
  if (values["dry-run"]) {
    const rows = candidates.map(c => candidateRow(c, now));
    console.log(JSON.stringify({ dryRun: true, rows: rows.length, sample: rows.slice(0, 2) }));
    return;
  }
  const config = loadConfig(values.config);
  if (!config.local && (!values["allow-remote"] || new URL(config.site).protocol !== "https:")) {
    throw Error("Remote targets require HTTPS and --allow-remote");
  }
  const rpc = createRpcClient(config.site, config.token, "/mirror", { allowRemote: values["allow-remote"] });
  console.log(JSON.stringify(await enqueue(rpc, publicLister(config.convexUrl), candidates, now)));
}

if (import.meta.main)
  main().catch(error => {
    // RPC errors can carry response bodies or configuration; print only the message.
    console.error("[trial-result-enqueue]", error instanceof Error ? error.message.slice(0, 300) : "failed");
    process.exitCode = 1;
  });
