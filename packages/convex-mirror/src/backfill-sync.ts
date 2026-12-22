/**
 * Sync local per-paper backfill sidecars (`src/data/v3-backfill/*.json`) and
 * provenance lines (`docs/ingestion/provenance.jsonl`) into the Convex site tables
 * (`backfillSidecars` and `backfillProvenance`).
 *
 * Dry-run by default. Pass `--apply` to upsert changed rows and prune removed ones.
 *
 * Usage:
 *   bun run packages/convex-mirror/src/backfill-sync.ts [--apply] [--dry-run] [--sidecars DIR] [--provenance FILE]
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { SidecarSchema, type Sidecar } from "../../../src/lib/v3-backfill";
import { canonical } from "../convex/lib/canonical.js";
import { createRpcClient, loadConfig, REPO_ROOT, sha256Hex, type RpcClient } from "./client";

const UPSERT_BATCH = 200;
const PRUNE_BATCH = 200;

export type BackfillSidecarRow = {
  pmid: string;
  pmcid: string;
  model: string;
  effort: string;
  entryCount: number;
  quotedCount: number;
  sha256: string;
  payloadJson: string;
};

export type BackfillProvenanceRow = {
  key: string;
  pmid: string;
  target: string;
  entryId: string;
  model: string;
  effort: string;
  audit: string;
  auditModel?: string;
  date: string;
  sha256: string;
  payloadJson: string;
};

export function loadLocalBackfillSidecars(dir = join(REPO_ROOT, "src/data/v3-backfill")): Sidecar[] {
  if (!existsSync(dir)) return [];
  const out: Sidecar[] = [];
  for (const file of readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort()) {
    const raw = JSON.parse(readFileSync(join(dir, file), "utf8"));
    out.push(SidecarSchema.parse(raw));
  }
  return out;
}

export function buildBackfillSidecarRows(sidecars: readonly Sidecar[]): BackfillSidecarRow[] {
  return [...sidecars]
    .sort((a, b) => (a.pmid < b.pmid ? -1 : a.pmid > b.pmid ? 1 : 0))
    .map(sidecar => {
      const payloadJson = canonical(sidecar);
      return {
        pmid: sidecar.pmid,
        pmcid: sidecar.pmcid,
        model: sidecar.model,
        effort: sidecar.effort,
        entryCount: sidecar.entries.length,
        quotedCount: sidecar.entries.filter(e => e.basis === "quoted").length,
        sha256: sha256Hex(payloadJson),
        payloadJson,
      };
    });
}

export type ProvenanceInputLine = {
  pmid: string;
  target: string;
  id: string;
  fields: string[];
  model: string;
  effort: string;
  audit: string;
  auditModel?: string | null;
  date: string;
};

export function loadLocalBackfillProvenance(
  file = join(REPO_ROOT, "docs/ingestion/provenance.jsonl"),
): ProvenanceInputLine[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map(line => JSON.parse(line) as ProvenanceInputLine);
}

export function buildBackfillProvenanceRows(lines: readonly ProvenanceInputLine[]): BackfillProvenanceRow[] {
  const byKey = new Map<string, BackfillProvenanceRow>();
  for (const line of lines) {
    const payloadJson = canonical(line);
    const sha256 = sha256Hex(payloadJson);
    const key = `${line.pmid}:${line.target}:${line.id}:${line.model}:${sha256.slice(0, 12)}`;
    byKey.set(key, {
      key,
      pmid: String(line.pmid),
      target: String(line.target),
      entryId: String(line.id),
      model: String(line.model),
      effort: String(line.effort),
      audit: String(line.audit),
      ...(line.auditModel ? { auditModel: String(line.auditModel) } : {}),
      date: String(line.date),
      sha256,
      payloadJson,
    });
  }
  return [...byKey.values()].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

async function listRemoteHashes(client: RpcClient, table: string): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  let cursor: string | null = null;
  for (;;) {
    const page = await client<{
      rows: Array<{ key: string; sha256: string }>;
      isDone: boolean;
      continueCursor: string;
    }>("siteHashes", {
      table,
      cursor,
      numItems: 500,
    });
    for (const item of page.rows) out.set(item.key, item.sha256);
    if (page.isDone) break;
    cursor = page.continueCursor;
  }
  return out;
}

async function syncSiteTable<T extends { sha256: string }>(
  client: RpcClient,
  table: "backfillSidecars" | "backfillProvenance",
  rows: readonly T[],
  keyOf: (row: T) => string,
  apply: boolean,
): Promise<{ total: number; toUpsert: number; toPrune: number; upserted: number; pruned: number }> {
  const remote = await listRemoteHashes(client, table);
  const localKeys = new Set<string>();
  const changed: T[] = [];
  for (const row of rows) {
    const k = keyOf(row);
    localKeys.add(k);
    if (remote.get(k) !== row.sha256) changed.push(row);
  }
  const missingKeys = [...remote.keys()].filter(k => !localKeys.has(k));
  let upserted = 0;
  let pruned = 0;
  if (apply) {
    for (let i = 0; i < changed.length; i += UPSERT_BATCH) {
      const batch = changed.slice(i, i + UPSERT_BATCH);
      await client("siteUpsertBatch", { table, rows: batch });
      upserted += batch.length;
    }
    for (let i = 0; i < missingKeys.length; i += PRUNE_BATCH) {
      const batch = missingKeys.slice(i, i + PRUNE_BATCH);
      await client("sitePrune", { table, keys: batch });
      pruned += batch.length;
    }
  }
  return {
    total: rows.length,
    toUpsert: changed.length,
    toPrune: missingKeys.length,
    upserted,
    pruned,
  };
}

export async function syncBackfillToConvex(opts: {
  client: RpcClient;
  sidecarsDir?: string;
  provenanceFile?: string;
  apply?: boolean;
}) {
  const sidecars = buildBackfillSidecarRows(loadLocalBackfillSidecars(opts.sidecarsDir));
  const provenance = buildBackfillProvenanceRows(loadLocalBackfillProvenance(opts.provenanceFile));
  const apply = Boolean(opts.apply);
  const sidecarResult = await syncSiteTable(opts.client, "backfillSidecars", sidecars, r => r.pmid, apply);
  const provenanceResult = await syncSiteTable(opts.client, "backfillProvenance", provenance, r => r.key, apply);
  return { apply, backfillSidecars: sidecarResult, backfillProvenance: provenanceResult };
}

async function main() {
  const { values } = parseArgs({
    options: {
      apply: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      "allow-remote": { type: "boolean", default: false },
      config: { type: "string" },
      sidecars: { type: "string" },
      provenance: { type: "string" },
    },
  });
  const apply = Boolean(values.apply) && !values["dry-run"];
  const cfg = loadConfig(values.config);
  const client = createRpcClient(cfg.site, cfg.token, "/mirror", {
    allowRemote: Boolean(values["allow-remote"]),
  });
  const result = await syncBackfillToConvex({
    client,
    sidecarsDir: values.sidecars ? resolve(values.sidecars) : undefined,
    provenanceFile: values.provenance ? resolve(values.provenance) : undefined,
    apply,
  });
  console.log(JSON.stringify(result, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}
