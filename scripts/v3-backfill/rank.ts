/** node_modules/.bin/tsx scripts/v3-backfill/rank.ts --out FILE --cache DIR [--map pmc-map.json]
 * A pre-screen with no model: how much each open-access paper could yield, so the richest are read first. DIR caches the
 * downloaded XML (untrusted data, only ever read) and must be outside the repository. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { BACKFILL_FIELDS, isEmpty } from "../../src/lib/v3-backfill";
import { cachedXml } from "./cache";
import { COUNT, headerArm, headerN, parseArticle } from "./checks";
import { download } from "./prepare";
import { arg, documentFor, paperRows } from "./shared";

async function main() {
  const cache = resolve(arg("cache")), out = resolve(arg("out"));
  if (cache.startsWith(process.cwd()) || out.startsWith(process.cwd())) throw Error("--cache and --out must be outside the repository");
  mkdirSync(cache, { recursive: true });
  const map: Record<string, { pmcid: string | null; oa: boolean }> =
    JSON.parse(readFileSync(arg("map", join(homedir(), "onco-evals/schema-v3-sync/backfill/pmc-map.json")), "utf8"));
  const pool = Object.keys(paperRows()).filter(p => map[p]?.oa && /^PMC\d+$/.test(map[p].pmcid ?? ""));
  const queue = [...pool];
  await Promise.all(Array.from({ length: 16 }, async () => {
    for (let pmid = queue.pop(); pmid; pmid = queue.pop()) {
      const file = join(cache, map[pmid].pmcid + ".xml");
      if (existsSync(file)) continue;
      const xml = await cachedXml(map[pmid].pmcid!, download);
      if (xml) writeFileSync(file, xml);
    }
  }));
  const ranked: Record<string, { matched: number; unmatched: number; empty: number }> = {};
  const failed: string[] = [];
  for (const pmid of pool) {
    await new Promise(setImmediate); // Closed documents are only freed between ticks.
    try {
      const a = parseArticle(readFileSync(join(cache, map[pmid].pmcid + ".xml"), "utf8"));
      const d = documentFor(pmid);
      const count = (target: keyof typeof BACKFILL_FIELDS, entries: object[]) => entries.reduce<number>((n, e) => n +
        Object.keys(BACKFILL_FIELDS[target]).filter(f => isEmpty(f.split(".").reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], e))).length, 0);
      const arms = [...new Set(Object.values(d.analyses).flatMap(x => x.arms.map(k => d.groups[k].label)))];
      let matched = 0, unmatched = 0;
      if (arms.length && !Object.keys(d.baselines).length) for (const t of a.tables) {
        for (const row of t.rows) for (const cell of row.slice(1)) {
          const head = t.head[cell.column] ?? [];
          if (!COUNT.test(cell.text) || !/\(/.test(cell.text)) continue;
          const named = [...head].reverse().find(h => headerArm(h, arms) !== undefined);
          if (headerN(named) !== undefined) matched++;
          else if (head.some(h => headerN(h) !== undefined)) unmatched++;
        }
      }
      ranked[pmid] = { matched, unmatched, empty: count("analysis", Object.values(d.analyses)) + count("subgroupFamily", Object.values(d.subgroupFamilies)) };
    } catch { failed.push(pmid); }
  }
  writeFileSync(out, JSON.stringify(ranked));
  const all = Object.values(ranked);
  console.log({ openAccess: pool.length, ranked: all.length, failed: failed.length,
    matchedCells: all.reduce((n, x) => n + x.matched, 0), unmatchedCells: all.reduce((n, x) => n + x.unmatched, 0),
    emptyFields: all.reduce((n, x) => n + x.empty, 0), papersWithMatched: all.filter(x => x.matched).length,
    papersWithAnyTable: all.filter(x => x.matched || x.unmatched).length });
}
if (process.argv[1]?.endsWith("rank.ts")) main();
