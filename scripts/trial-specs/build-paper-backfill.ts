/**
 * Build sharded static CDN JSON assets for all v3-backfill paper sidecars
 * (`src/data/v3-backfill/*.json`, cross-checked against `docs/ingestion/provenance.jsonl`).
 *
 * Output layout under `packages/convex-explorer/public/data/paper-backfill/`:
 *   - `index.json` — compact lookup map `pmid -> [quotedCount, inferredCount]` + corpus totals
 *   - `b-00.json` .. `b-99.json` — 100 shards keyed by `pmidBucket(pmid)` so a browser inspecting
 *     one paper only fetches `index.json` once + a single ~10–25 KB gzipped shard, with 0 extra Convex reads.
 *
 * Policy invariants:
 *   - Display & feedback only: inferred values never drive reasoning/Lean or verdicts.
 *   - Quoted entries carry `a: 1` when verified `audit: "full"` in `provenance.jsonl`.
 *   - Deduplicates quote strings per paper (`quotes: string[]` + index `q`) to keep static CDN footprint lean.
 *
 * Usage:
 *   node_modules/.bin/tsx scripts/trial-specs/build-paper-backfill.ts \
 *     --input src/data/v3-backfill \
 *     --provenance docs/ingestion/provenance.jsonl \
 *     --out packages/convex-explorer/public/data/paper-backfill
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { arg } from "./shared";

export type RawBackfillEntry = {
  target: "analysis" | "subgroupFamily" | "baseline";
  id?: string;
  field?: string;
  value?: unknown;
  variable?: string;
  level?: string;
  arm?: string;
  n?: number;
  percent?: number;
  decimals?: number;
  armN?: number;
  table?: string;
  basis: "quoted" | "inferred" | string;
  quote?: string;
};

export type RawBackfillSidecar = {
  pmid: string;
  pmcid?: string;
  model?: string;
  effort?: string;
  entries?: RawBackfillEntry[];
};

export type ProvenanceLine = {
  pmid: string;
  target: string;
  id?: string;
  fields?: string[];
  audit?: string;
  auditModel?: string | null;
};

export type CompactBackfillEntry = {
  /** Target kind: "a" (analysis), "s" (subgroupFamily), "b" (baseline). */
  t: "a" | "s" | "b";
  /** Field name (e.g., "dataCut", "followUp", "timing.at", or "baseline"). */
  f: string;
  /** Target entity ID (analysis-... or family-...) when applicable. */
  id?: string;
  /** Structured value (or formatted string for baseline). */
  v: unknown;
  /** Index into `PaperBackfillRecord.quotes`. */
  q: number;
  /** 1 when audited (`audit: "full"` in provenance.jsonl). */
  a?: 1;
  /** Baseline metadata when `t === "b"`. */
  arm?: string;
  var?: string;
  lvl?: string;
  tbl?: string;
};

export type PaperBackfillRecord = {
  pmid: string;
  pmcid?: string;
  model?: string;
  quotes: string[];
  quoted: CompactBackfillEntry[];
  inferred: CompactBackfillEntry[];
};

export type PaperBackfillIndexPayload = {
  version: 1;
  generatedAt: string;
  shardCount: 100;
  paperCount: number;
  totalQuoted: number;
  totalInferred: number;
  totalEntries: number;
  auditedQuotedCount: number;
  fieldCounts: Record<string, { quoted: number; inferred: number }>;
  /** Map of `pmid -> [quotedCount, inferredCount]`. */
  papers: Record<string, [number, number]>;
};

export type PaperBackfillBuildOutput = {
  index: PaperBackfillIndexPayload;
  shards: Record<string, Record<string, PaperBackfillRecord>>;
};

export function pmidBucket(pmid: string): string {
  const digits = pmid.replace(/\D/g, "");
  if (!digits) return "00";
  const n = Number(digits.slice(-2)) % 100;
  return String(n).padStart(2, "0");
}

export function buildAuditedSet(lines: ProvenanceLine[]): {
  fullFieldKeys: Set<string>;
  fullBaselinePmids: Set<string>;
} {
  const fullFieldKeys = new Set<string>();
  const fullBaselinePmids = new Set<string>();
  for (const row of lines) {
    if (row.audit !== "full") continue;
    const pmid = String(row.pmid ?? "").trim();
    if (!pmid) continue;
    if (row.target === "baseline") {
      fullBaselinePmids.add(pmid);
      continue;
    }
    const id = String(row.id ?? "").trim();
    for (const f of row.fields ?? []) {
      fullFieldKeys.add(`${pmid}::${row.target}::${id}::${f}`);
    }
  }
  return { fullFieldKeys, fullBaselinePmids };
}

function formatBaselineCompactValue(entry: RawBackfillEntry): string {
  const parts: string[] = [];
  if (typeof entry.n === "number") {
    parts.push(typeof entry.armN === "number" ? `${entry.n}/${entry.armN}` : String(entry.n));
  }
  if (typeof entry.percent === "number") {
    const dec = typeof entry.decimals === "number" ? entry.decimals : 1;
    parts.push(`(${entry.percent.toFixed(dec)}%)`);
  }
  return parts.join(" ") || "Reported";
}

export function buildPaperBackfillShards(
  sidecars: RawBackfillSidecar[],
  provenanceLines: ProvenanceLine[],
  opts?: { generatedAt?: string },
): PaperBackfillBuildOutput {
  const { fullFieldKeys, fullBaselinePmids } = buildAuditedSet(provenanceLines);

  const shards: Record<string, Record<string, PaperBackfillRecord>> = {};
  for (let i = 0; i < 100; i++) {
    shards[String(i).padStart(2, "0")] = {};
  }

  const papers: Record<string, [number, number]> = {};
  const fieldCounts: Record<string, { quoted: number; inferred: number }> = {};

  let totalQuoted = 0;
  let totalInferred = 0;
  let auditedQuotedCount = 0;

  const sorted = [...sidecars].sort((a, b) => a.pmid.localeCompare(b.pmid));

  for (const sc of sorted) {
    const pmid = String(sc.pmid ?? "").trim();
    if (!pmid) continue;
    const rawEntries = sc.entries ?? [];
    if (!rawEntries.length) continue;

    const quoteToIdx = new Map<string, number>();
    const quotes: string[] = [];
    const internQuote = (qRaw?: string): number => {
      const q = String(qRaw ?? "").trim();
      const existing = quoteToIdx.get(q);
      if (existing !== undefined) return existing;
      const idx = quotes.length;
      quotes.push(q);
      quoteToIdx.set(q, idx);
      return idx;
    };

    const quoted: CompactBackfillEntry[] = [];
    const inferred: CompactBackfillEntry[] = [];

    for (const entry of rawEntries) {
      if (entry.basis !== "quoted" && entry.basis !== "inferred") continue;
      const isQuoted = entry.basis === "quoted";
      const qIdx = internQuote(entry.quote);

      if (entry.target === "baseline") {
        const fieldName = "baseline";
        const audited = isQuoted && fullBaselinePmids.has(pmid);
        const item: CompactBackfillEntry = {
          t: "b",
          f: fieldName,
          v: formatBaselineCompactValue(entry),
          q: qIdx,
          ...(audited ? { a: 1 } : {}),
          ...(entry.arm ? { arm: entry.arm } : {}),
          ...(entry.variable ? { var: entry.variable } : {}),
          ...(entry.level && entry.level !== entry.variable ? { lvl: entry.level } : {}),
          ...(entry.table ? { tbl: entry.table } : {}),
        };
        if (isQuoted) {
          quoted.push(item);
          totalQuoted++;
          if (audited) auditedQuotedCount++;
        } else {
          inferred.push(item);
          totalInferred++;
        }
        fieldCounts[fieldName] = fieldCounts[fieldName] ?? { quoted: 0, inferred: 0 };
        fieldCounts[fieldName][isQuoted ? "quoted" : "inferred"]++;
      } else if (entry.target === "analysis" || entry.target === "subgroupFamily") {
        const fieldName = String(entry.field ?? "").trim();
        if (!fieldName) continue;
        const id = entry.id ? String(entry.id).trim() : undefined;
        const key = `${pmid}::${entry.target}::${id ?? ""}::${fieldName}`;
        const audited = isQuoted && fullFieldKeys.has(key);
        const item: CompactBackfillEntry = {
          t: entry.target === "analysis" ? "a" : "s",
          f: fieldName,
          ...(id ? { id } : {}),
          v: entry.value,
          q: qIdx,
          ...(audited ? { a: 1 } : {}),
        };
        if (isQuoted) {
          quoted.push(item);
          totalQuoted++;
          if (audited) auditedQuotedCount++;
        } else {
          inferred.push(item);
          totalInferred++;
        }
        fieldCounts[fieldName] = fieldCounts[fieldName] ?? { quoted: 0, inferred: 0 };
        fieldCounts[fieldName][isQuoted ? "quoted" : "inferred"]++;
      }
    }

    if (quoted.length === 0 && inferred.length === 0) continue;

    const bucket = pmidBucket(pmid);
    shards[bucket]![pmid] = {
      pmid,
      ...(sc.pmcid ? { pmcid: sc.pmcid } : {}),
      ...(sc.model ? { model: sc.model } : {}),
      quotes,
      quoted,
      inferred,
    };
    papers[pmid] = [quoted.length, inferred.length];
  }

  return {
    index: {
      version: 1,
      generatedAt: opts?.generatedAt ?? new Date().toISOString(),
      shardCount: 100,
      paperCount: Object.keys(papers).length,
      totalQuoted,
      totalInferred,
      totalEntries: totalQuoted + totalInferred,
      auditedQuotedCount,
      fieldCounts,
      papers,
    },
    shards,
  };
}

function main() {
  const inputDir = resolve(arg("input", "src/data/v3-backfill"));
  const provPath = resolve(arg("provenance", "docs/ingestion/provenance.jsonl"));
  const outDir = resolve(arg("out", "packages/convex-explorer/public/data/paper-backfill"));

  const files = readdirSync(inputDir)
    .filter(f => f.endsWith(".json"))
    .sort();
  const sidecars: RawBackfillSidecar[] = files.map(f =>
    JSON.parse(readFileSync(join(inputDir, f), "utf8")) as RawBackfillSidecar,
  );

  const provenanceLines: ProvenanceLine[] = existsSync(provPath)
    ? readFileSync(provPath, "utf8")
        .trim()
        .split("\n")
        .filter(Boolean)
        .map(line => JSON.parse(line) as ProvenanceLine)
    : [];

  const { index, shards } = buildPaperBackfillShards(sidecars, provenanceLines);

  if (existsSync(outDir)) {
    rmSync(outDir, { recursive: true, force: true });
  }
  mkdirSync(outDir, { recursive: true });

  const indexRaw = JSON.stringify(index);
  writeFileSync(join(outDir, "index.json"), indexRaw);
  const indexGz = gzipSync(indexRaw);

  let totalShardRaw = 0;
  let totalShardGz = 0;
  let maxShardRaw = 0;
  let maxShardGz = 0;

  for (const [bucket, data] of Object.entries(shards)) {
    const raw = JSON.stringify(data);
    writeFileSync(join(outDir, `b-${bucket}.json`), raw);
    const gz = gzipSync(raw);
    totalShardRaw += raw.length;
    totalShardGz += gz.length;
    if (raw.length > maxShardRaw) maxShardRaw = raw.length;
    if (gz.length > maxShardGz) maxShardGz = gz.length;
  }

  console.log(
    `[paper-backfill] wrote ${outDir}: ${index.paperCount} papers, ${index.totalQuoted} quoted ` +
      `(audited=${index.auditedQuotedCount}), ${index.totalInferred} inferred, ${index.totalEntries} total`,
  );
  console.log(
    `[paper-backfill] index.json: raw=${(indexRaw.length / 1024).toFixed(1)} KB, gzip=${(indexGz.length / 1024).toFixed(1)} KB`,
  );
  console.log(
    `[paper-backfill] 100 shards: total raw=${(totalShardRaw / 1024 / 1024).toFixed(2)} MB, ` +
      `total gzip=${(totalShardGz / 1024 / 1024).toFixed(2)} MB, ` +
      `avg shard gzip=${(totalShardGz / 100 / 1024).toFixed(1)} KB, max shard gzip=${(maxShardGz / 1024).toFixed(1)} KB`,
  );
}

const isMain = process.argv[1]?.endsWith("build-paper-backfill.ts");
if (isMain) {
  main();
}
