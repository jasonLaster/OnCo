/**
 * Upsert a reviewed `onco-site-rows-v1` file (a few corrected rows of one site table) to Convex.
 *
 *   npx tsx packages/convex-mirror/src/site-rows-apply.ts --file FILE            dry run: reads nothing remote
 *   npx tsx packages/convex-mirror/src/site-rows-apply.ts --file FILE --apply [--config FILE] [--allow-remote]
 *
 * Each row names the hash it replaces (`baseSha256`). `--apply` reads the table's hashes first and writes nothing
 * unless every row is still at that hash (or already at the new one). It never prunes. Afterwards the site lock has to
 * be re-pinned (site-materialize.ts materialize --write-lock) before any reader sees the rows.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { createRpcClient, loadConfig } from "./client";

const { values } = parseArgs({ options: { file: { type: "string" }, apply: { type: "boolean" }, config: { type: "string" }, "allow-remote": { type: "boolean" } } });
if (!values.file) throw Error("Usage: site-rows-apply.ts --file FILE [--apply [--config FILE] [--allow-remote]]");

type Row = { key: string; wave: string; trial?: string; payloadJson: string; sha256: string; baseSha256: string };
const file = JSON.parse(readFileSync(values.file, "utf8")) as { format: string; table: string; rows: Row[] };
if (file.format !== "onco-site-rows-v1" || file.table !== "enrolmentEnvelopes" || !file.rows.length) throw Error("Not an enrolment envelope rows file");
const rows = file.rows.map(({ baseSha256, sha256, ...row }) => {
  if (createHash("sha256").update(JSON.stringify(row)).digest("hex") !== sha256) throw Error(`${row.key}: hash does not match the row`);
  return { row: { ...row, sha256 }, baseSha256 };
});
console.log(`${rows.length} rows of ${file.table}: ${rows.map(r => r.row.key).join(", ")}`);

async function apply() {
  const cfg = loadConfig(values.config);
  const rpc = createRpcClient(cfg.site, cfg.token, "/mirror", { allowRemote: values["allow-remote"] });
  const remote = new Map<string, string>();
  for (let cursor: string | null = null; ;) {
    const page: { rows: { key: string; sha256: string }[]; isDone: boolean; continueCursor: string } =
      await rpc("siteHashes", { table: file.table, cursor, numItems: 500 });
    for (const r of page.rows) remote.set(r.key, r.sha256);
    if (page.isDone) break;
    cursor = page.continueCursor;
  }
  const moved = rows.filter(r => remote.get(r.row.key) !== r.baseSha256 && remote.get(r.row.key) !== r.row.sha256);
  if (moved.length) throw Error(`Refusing: live rows moved or are missing: ${moved.map(r => r.row.key).join(", ")}`);
  console.log(await rpc("siteUpsertBatch", { table: file.table, rows: rows.map(r => r.row) }));
}
if (values.apply) void apply().catch(error => { console.error(error); process.exitCode = 1; });
else console.log("Dry run. Nothing written.");
