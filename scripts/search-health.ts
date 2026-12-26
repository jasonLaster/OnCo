/**
 * Daily search health check: can a reader find a record on the live site by typing its name?
 *
 * Asked for on 4 November 2026, after the owner searched for "Jaime Leandro Foundation" and saw nothing. The fork's live
 * site is the Convex Explorer at onco.jlast.io, whose catalogue search is the public query `explorer:searchEntities`, so
 * this asks that query. It first lists every record the catalogue holds, then searches the exact name of today's share
 * of them: one in ROTATION_DAYS, chosen by a hash of the id so every record comes up about once a month, plus SENTINELS.
 * Searching all of them daily would read tens of gigabytes a month from the hosted deployment.
 *
 * A record is unfindable when its own name does not return it within MAX_HITS, the most the catalogue page shows. Only
 * that fails the run. A record below the first three results is counted, not failed: Convex ranks by text relevance
 * alone and names such as a cancer's are shared by thousands of records.
 *
 * It reads public queries and writes nothing. Content sync is manual, so the synced commit is reported for context.
 *
 *   node scripts/search-health.ts               today's share, report to stdout, exit 1 if a record is unfindable
 *   node scripts/search-health.ts --slice=4     another day's share
 */
import { createHash } from "node:crypto";

const CONVEX = process.env.CONVEX_URL ?? "https://expert-gazelle-103.convex.cloud";
const ROTATION_DAYS = 30;
/** Searched first; a record not among these is searched again with MAX_HITS. */
const FIRST_HITS = 20;
const MAX_HITS = 100;
const PARALLEL = 6;
/** The record whose absence started this check. */
const SENTINELS = ["jaime-leandro-foundation"];

type Entity = { entityId: string; kind: string; name: string };
type Page = { items: Entity[]; continueCursor: string | null; isDone: boolean };

async function query<T>(path: string, args: Record<string, unknown>): Promise<T> {
  let failure: unknown;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 2000 * attempt));
    try {
      const res = await fetch(`${CONVEX}/api/query`, {
        method: "POST",
        headers: { "content-type": "application/json", "user-agent": "OnCo-Internal-Check/1.0 (search-health)" },
        body: JSON.stringify({ path, args, format: "json" }),
        signal: AbortSignal.timeout(60_000),
      });
      const body = (await res.json()) as { status: string; value?: T; errorMessage?: string };
      if (body.status === "success") return body.value as T;
      failure = new Error(`${path}: ${body.errorMessage ?? res.status}`);
    } catch (e) {
      failure = e;
    }
  }
  throw failure;
}

async function main(): Promise<void> {
  const { stats } = await query<{ stats: { commit: string; syncedAt: number | string; totalEntities: number; entityCounts: Array<{ kind: string; count: number }> } | null }>("explorer:overview", {});
  if (!stats) throw new Error("the catalogue has no statistics, so there is nothing to check");

  const all: Entity[] = [];
  const short: string[] = [];
  for (const [kind, expected] of stats.entityCounts.map((c) => [c.kind, c.count] as const)) {
    let cursor: string | null = null;
    let listed = 0;
    do {
      const page: Page = await query<Page>("explorer:searchEntities", { kind, sort: "name", limit: MAX_HITS, ...(cursor ? { cursor } : {}) });
      all.push(...page.items);
      listed += page.items.length;
      cursor = page.isDone ? null : page.continueCursor;
    } while (cursor);
    if (listed < expected) short.push(`${kind}: ${listed} of ${expected}`);
  }
  if (!all.length) throw new Error("the catalogue listed no records");

  const arg = process.argv.find((a) => a.startsWith("--slice="))?.slice("--slice=".length);
  const slice = (arg === undefined ? Math.floor(Date.now() / 864e5) : Number(arg)) % ROTATION_DAYS;
  const chosen = all.filter((e) => SENTINELS.includes(e.entityId) || createHash("sha1").update(e.entityId).digest().readUInt32BE(0) % ROTATION_DAYS === slice);
  const absent = SENTINELS.filter((id) => !all.some((e) => e.entityId === id));

  const unfindable: Entity[] = [];
  let low = 0;
  let next = 0;
  const position = async (e: Entity, limit: number) => (await query<Page>("explorer:searchEntities", { q: e.name, limit })).items.findIndex((h) => h.entityId === e.entityId);
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (next < chosen.length) {
      const e = chosen[next++];
      let at = await position(e, FIRST_HITS);
      if (at < 0) at = await position(e, MAX_HITS);
      if (at < 0) unfindable.push(e);
      else if (at >= 3) low++;
    }
  }));
  unfindable.sort((a, b) => a.kind.localeCompare(b.kind) || a.entityId.localeCompare(b.entityId));

  const synced = new Date(stats.syncedAt).toLocaleString("en-US", { timeZone: "America/Los_Angeles" });
  const lines = [
    "### Search health, onco.jlast.io",
    "",
    `- Catalogue content synced from \`${stats.commit.slice(0, 12)}\` on ${synced} PT. Listed ${all.length} records; the catalogue counts ${stats.totalEntities}.`,
    `- Searched the exact name of ${chosen.length} records (share ${slice + 1} of ${ROTATION_DAYS}).`,
    `- Unfindable (not in the first ${MAX_HITS} results): ${unfindable.length}. Found, but below the first three: ${low}.`,
    ...short.map((s) => `- Listed fewer records than counted, ${s}`),
    ...absent.map((id) => `- Missing from the catalogue: \`${id}\``),
  ];
  if (unfindable.length) lines.push("", "| Kind | Record | Name |", "|---|---|---|", ...unfindable.map((e) => `| ${e.kind} | \`${e.entityId}\` | ${e.name.replaceAll("|", "\\|")} |`));
  console.log(lines.join("\n"));
  if (unfindable.length || short.length || absent.length) process.exitCode = 1;
}

main().catch((e: unknown) => { console.error(`search health failed: ${e instanceof Error ? e.message : String(e)}`); process.exit(1); });
