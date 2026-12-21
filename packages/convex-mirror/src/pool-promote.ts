/**
 * Promote reviewed `onco-pool-bundle-v1` files (src/lib/pool-bundle.ts) to Convex.
 *
 *   npx tsx packages/convex-mirror/src/pool-promote.ts --bundle src/data/pool-bundles/pool-901.json [--bundle ...]
 *       Dry run (the default). Validates the bundles against the pinned edition, builds the exact changeset rows
 *       `edition-cutover.ts` would write, and prints row counts by kind. It never contacts Convex.
 *   ... --apply [--config FILE] [--allow-remote]
 *       Stages and promotes the evidence rows through the evidence endpoint (`--as stage`, then `--as promote`
 *       tokens), upserts `paperResultReviews` through the mirror endpoint, and prints the lock-bump commands.
 *
 * Rows are built against the verified edition in `.convex-edition/` and keep its conventions: an entity row carries
 * `_editionOrder` over the entity and its attached results, a slice row carries it over the whole slice, a binding is
 * keyed by its result and a consumer by tool#card. A paper whose results change gets its entity row again, because its
 * field order covers them.
 */
import { createHash } from "node:crypto";
import { parseArgs } from "node:util";
import { convexEditionBase, type Edition } from "../../../src/lib/convex-edition";
import {
  applyPoolBundles, BUNDLE_COLLECTIONS, countReviewDecisions, loadPoolBundles, memberKey, paperPmid, resultId,
  type BundleCollection, type LoadedBundle,
} from "../../../src/lib/pool-bundle";
import { canonical } from "../convex/lib/canonical.js";
import { COLLECTIONS } from "../convex/lib/collections.js";
import { fieldOrder, sliceEvidenceBody } from "./edition-cutover";
import { assertRevisionRuntime, isEntryPoint } from "./revision-runtime";

export type PromoteRow = {
  kind: string; key: string; op: "put"; ordinal: number; group?: string; graphId?: string; json: string; expectedHeadRev?: string | null;
};
export type ReviewUpsert = { pmid: string; decisionCount: number; sha256: string; payloadJson: string };
export type Promotion = {
  bundles: { file: string; pool: string; wave: string }[];
  rows: PromoteRow[];
  reviews: ReviewUpsert[];
  counts: Record<string, number>;
  problems: string[];
};

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
const MAX_BODY = 512 * 1024; // as edition-cutover
const MAX_REVIEW = 750_000; // as the retired site-sync-reasoning

/** The changeset rows and site-table payloads a set of bundles adds to an edition. Pure: no network, no disk. */
export function planPromotion(base: Edition, bundles: LoadedBundle[]): Promotion {
  const problems: string[] = [];
  const merged = applyPoolBundles(base, bundles);
  const rows: PromoteRow[] = [];
  const seen = new Set<string>();
  const add = (kind: string, key: string, ordinal: number, value: unknown, group?: string, graphId?: string) => {
    const id = kind + "\t" + key;
    if (!key || /[\t\n]/.test(key) || seen.has(id)) return problems.push("Invalid or duplicate key " + id);
    seen.add(id);
    const json = canonical(JSON.parse(JSON.stringify(value)));
    if (Buffer.byteLength(json) > MAX_BODY) return problems.push("Oversize body " + id);
    rows.push({ kind, key, op: "put", ordinal, ...(group !== undefined && { group }), ...(graphId !== undefined && { graphId }), json });
  };

  // Entities: those the bundles write, and papers whose attached results they change.
  const upserted = new Set(bundles.flatMap(b => (b.entities ?? []).map(e => e.id)));
  const touched = new Set(bundles.flatMap(b => Object.keys(b.paperResults ?? {})));
  const papers = new Set<string>();
  merged.entities.forEach((e, i) => {
    const pmid = e.kind === "paper" ? paperPmid(e) : undefined;
    if (pmid) papers.add(pmid);
    if (!upserted.has(e.id) && !(pmid && touched.has(pmid))) return;
    const body: Record<string, unknown> = { ...e };
    let attached: unknown = [];
    if (e.kind === "paper") {
      attached = (pmid && merged.paperResults[pmid]) || [];
      delete body.reportedResults;
    }
    add("entity", e.id, i, { ...body, _editionOrder: fieldOrder([body, attached]) }, e.kind, e.id);
  });
  for (const pmid of touched) if (!papers.has(pmid)) problems.push(`Results for PMID ${pmid} have no paper entity in the edition or the bundles`);

  // Results.
  for (const b of bundles) for (const [pmid, results] of Object.entries(b.paperResults ?? {})) {
    const all = merged.paperResults[pmid];
    for (const r of results) { const id = resultId(r)!; add("paper-result", `${pmid}/${id}`, all.findIndex(x => resultId(x) === id), r, pmid, id); }
  }

  // Slices: the slice row again (its order covers every member) and a row for each member a bundle writes.
  const sliceAt = new Map(merged.graph.slices.map(([name], i) => [name, i] as const));
  const written = new Map<string, Set<string>>();
  for (const b of bundles) for (const [name, collections] of Object.entries(b.graphSlices ?? {}))
    for (const [collection, members] of Object.entries(collections) as [BundleCollection, unknown[]][])
      for (const m of members) {
        const keys = written.get(name + "\t" + collection) ?? new Set<string>();
        keys.add(memberKey(collection, m)!);
        written.set(name + "\t" + collection, keys);
      }
  for (const name of new Set(bundles.flatMap(b => Object.keys(b.graphSlices ?? {})))) {
    const i = sliceAt.get(name)!;
    const slice = merged.graph.slices[i][1];
    add("slice", name, i, sliceEvidenceBody(slice));
    for (const collection of Object.keys(BUNDLE_COLLECTIONS) as BundleCollection[]) {
      const keys = written.get(name + "\t" + collection);
      if (!keys) continue;
      const target = BUNDLE_COLLECTIONS[collection];
      const kind = COLLECTIONS[target as keyof typeof COLLECTIONS];
      (slice[target] ?? []).forEach((m, j) => {
        const key = memberKey(collection, m)!;
        if (!keys.has(key)) return;
        const id = kind === "consumer" ? undefined : key;
        add(kind, name + "/" + key, j, m, name, id);
      });
    }
  }

  // Reviews, in the site table's own row shape.
  const reviews: ReviewUpsert[] = [];
  for (const b of bundles) for (const [pmid, review] of Object.entries(b.paperResultReviews ?? {})) {
    const decisionCount = countReviewDecisions(review);
    const payloadJson = JSON.stringify(review);
    if (Buffer.byteLength(payloadJson) >= MAX_REVIEW) { problems.push(`paperResultReviews:${pmid} is too large`); continue; }
    const row = { pmid, decisionCount, sha256: sha256(JSON.stringify({ pmid, decisionCount, payloadJson })), payloadJson };
    const old = reviews.findIndex(r => r.pmid === pmid);
    if (old >= 0) reviews[old] = row; else reviews.push(row);
  }

  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.kind] = (counts[r.kind] ?? 0) + 1;
  if (reviews.length) counts.paperResultReviews = reviews.length;
  return { bundles: bundles.map(({ file, pool, wave }) => ({ file, pool, wave })), rows, reviews, counts, problems };
}

export const FOLLOW_UP = [
  "Cut and publish the edition: bun run packages/convex-mirror/src/evidence-cli.ts --as export cut --out <empty dir> --publish",
  "Bump the content lock: npx tsx packages/convex-mirror/src/edition-cutover.ts materialize --write-lock",
  "Bump the site lock: npx tsx packages/convex-mirror/src/site-materialize.ts materialize --write-lock",
  "Then remove the promoted bundle from ONCO_POOL_OVERLAY and run npm run validate on Modal.",
];

export async function apply(plan: Promotion, opts: { config?: string; allowRemote?: boolean }) {
  // Entity and slice rows store `_editionOrder`, whose bytes depend on the runtime's zlib: refuse before any credential is read.
  if (plan.rows.some(r => r.kind === "entity" || r.kind === "slice")) assertRevisionRuntime("pool-promote --apply");
  const { config, evidenceClient, head } = await import("./evidence-cli");
  const { fetchLiveHeads, stage, promote } = await import("./evidence");
  const { byteBatches, createRpcClient, loadConfig } = await import("./client");
  const saved = config(opts.config);
  const stager = evidenceClient(saved, "stage", opts.allowRemote);
  const promoter = evidenceClient(saved, "promote", opts.allowRemote);
  const result: Record<string, unknown> = {};

  if (plan.rows.length) {
    // Compare with the live heads as edition-cutover does: skip an identical row, guard the rest with its head.
    const live = new Map<string, Awaited<ReturnType<typeof fetchLiveHeads>>>();
    for (const kind of new Set(plan.rows.map(r => r.kind))) live.set(kind, await fetchLiveHeads(stager, kind));
    const dirty = plan.rows.flatMap(row => {
      const old = live.get(row.kind)!.get(row.key);
      if (old && old.rev === sha256(row.json) && old.group === row.group && old.ordinal === row.ordinal && old.graphId === row.graphId) return [];
      return [{ ...row, expectedHeadRev: old?.rev ?? null }];
    });
    const changeset = `cs-pool-${plan.bundles.map(b => b.pool).join("-")}-${Date.now()}`.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 120);
    result.changeset = changeset;
    result.unchangedRows = plan.rows.length - dirty.length;
    if (dirty.length) {
      const staged = await stage(stager, { key: changeset, author: "pool-promote", schemaGitSha: head(), rows: dirty });
      if (!staged.ok) throw Error("Stage refused: " + JSON.stringify((staged as { refused?: unknown }).refused ?? staged).slice(0, 800));
      const promoted = await promote(promoter, changeset);
      if (!promoted.ok || !promoted.done) throw Error("Promotion not complete: " + JSON.stringify(promoted).slice(0, 500));
      result.promotedSeq = promoted.seq;
    }
  }
  if (plan.reviews.length) {
    const cfg = loadConfig(opts.config);
    const rpc = createRpcClient(cfg.site, cfg.token, "/mirror", { allowRemote: opts.allowRemote });
    const totals = { inserted: 0, updated: 0, unchanged: 0 };
    for (const rows of byteBatches(plan.reviews, 100, 2 * 1024 * 1024)) {
      const r = await rpc<typeof totals>("siteUpsertBatch", { table: "paperResultReviews", rows });
      for (const k of Object.keys(totals) as (keyof typeof totals)[]) totals[k] += r[k];
    }
    result.reviews = totals;
  }
  return result;
}

async function main() {
  const { values } = parseArgs({ args: process.argv.slice(2), options: {
    bundle: { type: "string", multiple: true }, "dry-run": { type: "boolean" }, apply: { type: "boolean" },
    config: { type: "string" }, "allow-remote": { type: "boolean" },
  } });
  if (!values.bundle?.length) throw Error("Usage: pool-promote.ts --bundle FILE [--bundle FILE...] [--dry-run | --apply [--config FILE] [--allow-remote]]");
  if (values.apply && values["dry-run"]) throw Error("Choose --dry-run or --apply");
  const base = convexEditionBase();
  if (!base) throw Error("The Convex edition is unavailable (ONCO_CONTENT_SOURCE=git). Run: bun run convex:materialize");
  const plan = planPromotion(base, loadPoolBundles(values.bundle));
  const summary = { mode: values.apply ? "apply" : "dry-run", bundles: plan.bundles, rows: plan.rows.length, counts: plan.counts, errors: plan.problems };
  if (plan.problems.length) { console.error(JSON.stringify(summary, null, 2)); return 1; }
  if (!values.apply) { console.log(JSON.stringify(summary, null, 2)); return 0; }
  const applied = await apply(plan, { config: values.config, allowRemote: values["allow-remote"] });
  console.log(JSON.stringify({ ...summary, applied }, null, 2));
  console.log("\nNext:\n" + FOLLOW_UP.map(l => "  " + l).join("\n"));
  return 0;
}

if (isEntryPoint(import.meta)) main().then(code => { process.exitCode = code; }).catch(error => { console.error(error); process.exitCode = 1; });
