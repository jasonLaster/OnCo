/**
 * Credential-free materializer and verifier for the 9 public `siteSchema.js` tables on Convex.
 *
 * Usage:
 *   bun run packages/convex-mirror/src/site-materialize.ts materialize [--convex-url URL] [--out DIR] [--write-lock] [--force]
 *   bun run packages/convex-mirror/src/site-materialize.ts verify [--dir DIR]
 */
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  decodeConvexSafe,
  loadSiteTable,
  readSiteLock,
  SITE_FORMAT,
  OPTIONAL_SITE_TABLES,
  SITE_TABLES,
  verifySiteManifest,
  type SiteContentRawRow,
  type SiteLock,
  type SiteSimpleSummaryRawRow,
  type SiteTableMeta,
  type SiteTableName,
  type SiteTranslationRawRow,
} from "../../../src/lib/convex-site";
import { canonical } from "../convex/lib/canonical.js";
import {
  createPublicQueryClient,
  DEFAULT_PUBLIC_CONVEX_URL,
  mapPool,
  REPO_ROOT,
  sha256Hex,
  type RpcClient,
} from "./client";
import { recordDownload, restoreShared, saveShared, sharedRoot } from "./shared-cache";

function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export const SITE_TABLE_SORTERS: Record<
  SiteTableName,
  (a: Record<string, unknown>, b: Record<string, unknown>) => number
> = {
  paperResultReviews: (a, b) => cmp(String(a.pmid), String(b.pmid)),
  enrolmentEnvelopes: (a, b) => cmp(String(a.key), String(b.key)),
  regulatoryRecords: (a, b) => cmp(String(a.recordId), String(b.recordId)),
  rareDossiers: (a, b) => cmp(String(a.slug), String(b.slug)),
  siteTranslations: (a, b) =>
    cmp(String(a.lang), String(b.lang)) || cmp(String(a.entityId), String(b.entityId)),
  siteSimpleSummaries: (a, b) => cmp(String(a.entityId), String(b.entityId)),
  trialSites: (a, b) => cmp(String(a.trialId), String(b.trialId)),
  targetEnrichments: (a, b) => cmp(String(a.targetId), String(b.targetId)),
  siteContent: (a, b) =>
    cmp(String(a.category), String(b.category)) || cmp(String(a.slug), String(b.slug)),
  backfillSidecars: (a, b) => cmp(String(a.pmid), String(b.pmid)),
  backfillProvenance: (a, b) => cmp(String(a.pmid), String(b.pmid)) || cmp(String(a.key), String(b.key)),
};

export const SITE_TABLE_KEY_OF: Record<SiteTableName, (row: Record<string, unknown>) => string> = {
  paperResultReviews: row => String(row.pmid),
  enrolmentEnvelopes: row => String(row.key),
  regulatoryRecords: row => String(row.recordId),
  rareDossiers: row => String(row.slug),
  siteTranslations: row => `${String(row.lang)}:${String(row.entityId)}`,
  siteSimpleSummaries: row => String(row.entityId),
  trialSites: row => String(row.trialId),
  targetEnrichments: row => String(row.targetId),
  siteContent: row => `${String(row.category)}:${String(row.slug)}`,
  backfillSidecars: row => String(row.pmid),
  backfillProvenance: row => String(row.key),
};

type SitePageResponse = {
  rows: Array<Record<string, unknown>>;
  isDone: boolean;
  continueCursor: string;
};

function stripSystemFields(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (k === "_id" || k === "_creationTime" || v === undefined) continue;
    out[k] = v;
  }
  return out;
}

function atomicWrite(file: string, text: string): void {
  const tmp = file + "." + randomUUID();
  writeFileSync(tmp, text);
  renameSync(tmp, file);
}

/**
 * Small `siteContent` slugs imported by `"use client"` components, plus lazy per-language
 * TL;DR and simple-summary tables loaded on demand by `src/lib/tldr-tables.ts`.
 * Emitted under `.convex-edition/client/` (gitignored) so `next build` can alias
 * browser bundles away from `node:fs` without duplicating source data in Git.
 */
export const CLIENT_SITE_CONTENT_SLUGS = [
  "guideline/interactions",
  "clinical-guide/irae",
  "matrix/tumour-tests",
  "guideline/regional-approvals",
  "clinical-guide/assistance-schemes",
  "catalog/body-regions",
  "clinical-guide/red-flags",
  "clinical-guide/referral-routes",
  "guideline/guideline-map",
  "catalog/manufacturing",
  "catalog/biomarkers",
  "guideline/coverage-rankings",
  "clinical-guide/recovery-matrix",
  "clinical-guide/report-fields",
  "clinical-guide/side-effect-guidance",
  "matrix/spread",
  "clinical-guide/survivorship",
  "matrix/survival-map",
  "matrix/globocan-map",
] as const;

export const CLIENT_I18N_LANGS = ["ar", "de", "es", "fr", "hi", "ja", "pt", "zh"] as const;

export function ensureClientBundles(root: string, siteDir: string, lock: SiteLock, force = false): void {
  const clientDir = join(root, ".convex-edition", "client");
  const contentDir = join(clientDir, "content");
  const markerPath = join(clientDir, "manifest.json");
  if (!force && existsSync(markerPath) && existsSync(join(clientDir, "reviewed.json")) && existsSync(contentDir)) {
    try {
      const marker = JSON.parse(readFileSync(markerPath, "utf8")) as { manifestSha256?: string; version?: number };
      if (marker.manifestSha256 === lock.manifestSha256 && marker.version === 3) return;
    } catch {
      // Regenerate below.
    }
  }

  mkdirSync(contentDir, { recursive: true });
  const contentRows = loadSiteTable<SiteContentRawRow>(siteDir, lock, "siteContent");
  const bySlug = new Map(contentRows.map(r => [r.slug, r]));
  for (const slug of CLIENT_SITE_CONTENT_SLUGS) {
    const row = bySlug.get(slug);
    if (!row) throw Error(`Missing required client siteContent slug: ${slug}`);
    const name = slug.split("/")[1];
    if (!name) throw Error(`Invalid client siteContent slug: ${slug}`);
    atomicWrite(
      join(contentDir, `${name}.json`),
      JSON.stringify(decodeConvexSafe(JSON.parse(row.payloadJson))),
    );
  }

  const translations = loadSiteTable<SiteTranslationRawRow>(siteDir, lock, "siteTranslations");
  const byLang: Record<string, Record<string, string>> = Object.fromEntries(
    CLIENT_I18N_LANGS.map(lang => [lang, {}]),
  );
  const reviewed: Record<string, Record<string, string>> = {};
  for (const row of translations) {
    if (Object.hasOwn(byLang, row.lang)) {
      byLang[row.lang][row.entityId] = row.text;
    }
    if (row.reviewed) {
      (reviewed[row.entityId] ??= {})[row.lang] = row.text;
    }
  }

  atomicWrite(join(clientDir, "reviewed.json"), JSON.stringify(reviewed));
  for (const lang of CLIENT_I18N_LANGS) {
    atomicWrite(
      join(clientDir, `i18n-${lang}.js`),
      `export const tldr_${lang} = ${JSON.stringify(byLang[lang])};\n`,
    );
  }

  const simpleRows = loadSiteTable<SiteSimpleSummaryRawRow>(siteDir, lock, "siteSimpleSummaries");
  const simple: Record<string, string> = {};
  for (const row of simpleRows) {
    simple[row.entityId] = row.text;
  }
  atomicWrite(join(clientDir, "simple.js"), `export const simple = ${JSON.stringify(simple)};\n`);
  atomicWrite(markerPath, JSON.stringify({ version: 3, manifestSha256: lock.manifestSha256 }, null, 2) + "\n");
}

/** The tables a lock pins: an optional table an older lock does not list is neither fetched nor verified. */
const lockedTables = (lock: SiteLock) => SITE_TABLES.filter(table => lock.tables[table] || !OPTIONAL_SITE_TABLES.has(table));

export function verifySiteDir(dir: string, lock: SiteLock): {
  ok: true;
  dir: string;
  manifestSha256: string;
  rows: number;
  bytes: number;
  tables: Record<SiteTableName, SiteTableMeta>;
} {
  verifySiteManifest(dir, lock);
  for (const table of lockedTables(lock)) {
    loadSiteTable(dir, lock, table);
  }
  return {
    ok: true,
    dir,
    manifestSha256: lock.manifestSha256,
    rows: lock.rows,
    bytes: lock.bytes,
    tables: lock.tables,
  };
}

export async function fetchSiteTable(
  client: RpcClient,
  table: SiteTableName,
): Promise<Array<Record<string, unknown>>> {
  const rows: Array<Record<string, unknown>> = [];
  let cursor: string | null = null;
  do {
    const page = await client<SitePageResponse>("sitePage", {
      table,
      paginationOpts: { cursor, numItems: 500 },
    });
    for (const row of page.rows) {
      rows.push(stripSystemFields(row));
    }
    cursor = page.isDone ? null : page.continueCursor;
  } while (cursor !== null);

  rows.sort(SITE_TABLE_SORTERS[table]);

  const seen = new Set<string>();
  const keyOf = SITE_TABLE_KEY_OF[table];
  for (const row of rows) {
    const key = keyOf(row);
    if (!key || seen.has(key)) {
      throw Error(`Duplicate or empty key in ${table}: ${key}`);
    }
    seen.add(key);
  }

  return rows;
}

function siteDirs(roots: string[]): string[] {
  return roots.flatMap(root => existsSync(root) ? readdirSync(root).map(name => join(root, name)) : []);
}

function heldTable(dirs: string[], table: SiteTableName, meta: SiteTableMeta): string | undefined {
  for (const dir of dirs) {
    const file = join(dir, `${table}.json`);
    if (!existsSync(file) || statSync(file).size !== meta.bytes) continue;
    const json = readFileSync(file, "utf8");
    if (sha256Hex(json) === meta.sha256) return json;
  }
}

export async function materializeSite(
  client: RpcClient,
  opts: {
    out?: string;
    writeLock?: boolean;
    force?: boolean;
    root?: string;
    concurrency?: number;
  } = {},
): Promise<{ dir: string; lock: SiteLock; cached: boolean }> {
  const root = opts.root ?? REPO_ROOT;
  const writeLock = Boolean(opts.writeLock);
  const force = Boolean(opts.force);
  const shouldEmitClient = !opts.out && !opts.root;
  const lockPath = join(root, "convex-site.lock.json");
  const pinned = !writeLock && existsSync(lockPath) ? readSiteLock(root) : undefined;

  if (!writeLock && !force && pinned) {
    const targetDir = opts.out
      ? resolve(opts.out)
      : join(root, ".convex-edition", "site", pinned.manifestSha256);
    if (existsSync(targetDir)) {
      try {
        verifySiteDir(targetDir, pinned);
        if (shouldEmitClient) ensureClientBundles(root, targetDir, pinned);
        if (shouldEmitClient) saveShared(join("site", pinned.manifestSha256), targetDir);
        return { dir: targetDir, lock: pinned, cached: true };
      } catch {
        // Corrupt or incomplete local cache; re-materialize below.
      }
    }
    if (shouldEmitClient && restoreShared(join("site", pinned.manifestSha256), targetDir, dir => verifySiteDir(dir, pinned))) {
      ensureClientBundles(root, targetDir, pinned);
      return { dir: targetDir, lock: pinned, cached: true };
    }
  }

  // A table whose pinned SHA-256 an earlier materialization already holds is not fetched again.
  const earlier = pinned && !force ? siteDirs([
    join(root, ".convex-edition", "site"),
    ...(shouldEmitClient && sharedRoot() ? [join(sharedRoot()!, "site")] : []),
  ]) : [];
  let fetchedBytes = 0, fetchedRows = 0;
  const fetched = await mapPool(pinned ? lockedTables(pinned) : SITE_TABLES, opts.concurrency ?? 3, async table => {
    const held = pinned && heldTable(earlier, table, pinned.tables[table]);
    if (held) return { table, json: held, meta: pinned!.tables[table] };
    const rows = await fetchSiteTable(client, table);
    const json = canonical(JSON.parse(JSON.stringify(rows)));
    const bytes = Buffer.byteLength(json, "utf8");
    const sha256 = sha256Hex(json);
    fetchedBytes += bytes;
    fetchedRows += rows.length;
    return { table, json, meta: { rows: rows.length, bytes, sha256 } as SiteTableMeta };
  });

  const tables = {} as Record<SiteTableName, SiteTableMeta>;
  let totalRows = 0;
  let totalBytes = 0;
  for (const entry of fetched) {
    tables[entry.table] = entry.meta;
    totalRows += entry.meta.rows;
    totalBytes += entry.meta.bytes;
  }

  const manifestText = canonical({
    format: SITE_FORMAT,
    rows: totalRows,
    bytes: totalBytes,
    tables,
  });
  const manifestSha256 = sha256Hex(manifestText);

  if (!writeLock && pinned && manifestSha256 !== pinned.manifestSha256) {
    throw Error(
      `Convex site manifestSha256 mismatch: remote ${manifestSha256} !== pinned ${pinned.manifestSha256}. Re-run with --write-lock to update convex-site.lock.json.`,
    );
  }

  const dir = opts.out ? resolve(opts.out) : join(root, ".convex-edition", "site", manifestSha256);
  if (dir === root) throw Error("Choose a dedicated site dataset directory");
  mkdirSync(dir, { recursive: true });

  for (const entry of fetched) {
    atomicWrite(join(dir, `${entry.table}.json`), entry.json);
  }
  atomicWrite(join(dir, "manifest.json"), manifestText);

  const lock: SiteLock = {
    format: SITE_FORMAT,
    manifestSha256,
    rows: totalRows,
    bytes: totalBytes,
    tables,
    cutAt: new Date().toISOString(),
  };

  verifySiteDir(dir, pinned ?? lock);

  const lockText = JSON.stringify(lock, null, 2) + "\n";
  atomicWrite(join(dir, "convex-site.lock.json"), lockText);
  if (writeLock) {
    atomicWrite(lockPath, lockText);
  }
  recordDownload({ dataset: "site", sha: manifestSha256, bytes: fetchedBytes, rows: fetchedRows });
  if (shouldEmitClient) {
    saveShared(join("site", manifestSha256), dir);
    ensureClientBundles(root, dir, pinned ?? lock, true);
  }

  return { dir, lock, cached: false };
}

export function verifySiteCommand(dirArg?: string, root = REPO_ROOT) {
  if (dirArg) {
    const dir = resolve(dirArg);
    const lock = readSiteLock(dir);
    return verifySiteDir(dir, lock);
  }
  const lock = readSiteLock(root);
  const dir = join(root, ".convex-edition", "site", lock.manifestSha256);
  return verifySiteDir(dir, lock);
}

async function main() {
  const { positionals, values } = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      "convex-url": { type: "string" },
      out: { type: "string" },
      dir: { type: "string" },
      "write-lock": { type: "boolean" },
      force: { type: "boolean" },
    },
  });
  const [cmd] = positionals;
  if (positionals.length !== 1 || !["materialize", "verify"].includes(cmd)) {
    throw Error(
      "Expected materialize [--convex-url URL] [--out DIR] [--write-lock] [--force] | verify [--dir DIR]",
    );
  }
  if (cmd === "verify") {
    return verifySiteCommand(values.dir);
  }
  const convexUrl = values["convex-url"] ?? process.env.ONCO_CONVEX_URL ?? DEFAULT_PUBLIC_CONVEX_URL;
  const client = createPublicQueryClient(convexUrl, "publicExport");
  return materializeSite(client, {
    out: values.out,
    writeLock: Boolean(values["write-lock"]),
    force: Boolean(values.force),
  });
}

const isMain =
  import.meta.main ||
  (Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url));
if (isMain) {
  main()
    .then(result => console.log(JSON.stringify(result, null, 2)))
    .catch(error => {
      console.error(error);
      process.exitCode = 1;
    });
}
