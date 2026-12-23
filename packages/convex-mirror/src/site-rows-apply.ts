/**
 * Replace a few reviewed rows of the enrolment-envelope site table (an `onco-site-rows-v1` file) on Convex.
 *
 *   npx tsx packages/convex-mirror/src/site-rows-apply.ts --file FILE            dry run: reads nothing remote
 *   npx tsx packages/convex-mirror/src/site-rows-apply.ts --file FILE --apply [--config FILE] [--allow-remote]
 *
 * Each row names the hash it replaces (`baseSha256`). The server compares it inside the write's own transaction
 * (`siteUpsertBatch` with `expected`), so a row that moved or went missing after the first read still stops the whole
 * batch. A row already at the new hash passes, so a retry is safe. It never inserts or prunes. The deployment must carry
 * `expected`: an older one refuses the argument and writes nothing. Afterwards the site lock has to be re-pinned
 * (site-materialize.ts materialize --write-lock) before any reader sees the rows.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { createRpcClient, loadConfig } from "./client";

type Row = { key: string; wave: string; trial?: string; payloadJson: string; sha256: string };
export type SiteRowsFile = { format: string; table: string; rows: (Row & { baseSha256: string })[] };
type Rpc = <T>(op: string, args?: Record<string, unknown>) => Promise<T>;

/** The rows to send and the hash each replaces. Throws on any row that is altered, repeated or filed under another key. */
export function readSiteRows(file: SiteRowsFile): { rows: Row[]; expected: { key: string; sha256: string }[] } {
  if (file.format !== "onco-site-rows-v1" || file.table !== "enrolmentEnvelopes" || !file.rows?.length) throw Error("Not an enrolment envelope rows file");
  const seen = new Set<string>();
  const rows: Row[] = [];
  const expected: { key: string; sha256: string }[] = [];
  for (const { baseSha256, sha256, ...row } of file.rows) {
    if (createHash("sha256").update(JSON.stringify(row)).digest("hex") !== sha256) throw Error(`${row.key}: hash does not match the row`);
    if (!/^[0-9a-f]{64}$/.test(baseSha256 ?? "")) throw Error(`${row.key}: no hash of the row it replaces`);
    if (seen.has(row.key)) throw Error(`${row.key}: named twice`);
    seen.add(row.key);
    const { cohortId } = JSON.parse(row.payloadJson) as { cohortId?: string };
    if (row.key !== `${row.wave}/${row.trial}/${cohortId}`) throw Error(`${row.key}: the row describes another cohort (${row.wave}/${row.trial}/${cohortId})`);
    rows.push({ ...row, sha256 });
    expected.push({ key: row.key, sha256: baseSha256 });
  }
  return { rows, expected };
}

export async function applySiteRows(rpc: Rpc, file: SiteRowsFile): Promise<unknown> {
  const { rows, expected } = readSiteRows(file);
  const remote = new Map<string, string>();
  for (let cursor: string | null = null; ;) {
    const page: { rows: { key: string; sha256: string }[]; isDone: boolean; continueCursor: string } =
      await rpc("siteHashes", { table: file.table, cursor, numItems: 500 });
    for (const r of page.rows) remote.set(r.key, r.sha256);
    if (page.isDone) break;
    cursor = page.continueCursor;
  }
  // Names every moved row at once; the server's own check is the one that protects the write.
  const moved = rows.filter((r, i) => remote.get(r.key) !== expected[i].sha256 && remote.get(r.key) !== r.sha256);
  if (moved.length) throw Error(`Refusing: live rows moved or are missing: ${moved.map(r => r.key).join(", ")}`);
  return rpc("siteUpsertBatch", { table: file.table, rows, expected });
}

async function main() {
  const { values } = parseArgs({ options: { file: { type: "string" }, apply: { type: "boolean" }, config: { type: "string" }, "allow-remote": { type: "boolean" } } });
  if (!values.file) throw Error("Usage: site-rows-apply.ts --file FILE [--apply [--config FILE] [--allow-remote]]");
  const file = JSON.parse(readFileSync(values.file, "utf8")) as SiteRowsFile;
  const { rows } = readSiteRows(file);
  console.log(`${rows.length} rows of ${file.table}: ${rows.map(r => r.key).join(", ")}`);
  if (!values.apply) return console.log("Dry run. Nothing written.");
  const cfg = loadConfig(values.config);
  console.log(await applySiteRows(createRpcClient(cfg.site, cfg.token, "/mirror", { allowRemote: values["allow-remote"] }), file));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main().catch(error => { console.error(error); process.exitCode = 1; });
}
