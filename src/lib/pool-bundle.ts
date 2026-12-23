/**
 * Self-contained ingestion pool bundles (`onco-pool-bundle-v1`).
 *
 * After the Convex cutover the repository holds no raw `src/data/` content, so a pool worker cannot add rows to a
 * file and see them. A worker writes one bundle, `src/data/pool-bundles/pool-<N>.json`, and runs its checks with
 *
 *   ONCO_POOL_OVERLAY=src/data/pool-bundles/pool-<N>.json npm run validate
 *
 * `convexEdition()` and `sitePaperResultReviews()` then apply the bundle in memory over the SHA-256-verified edition.
 * Nothing is written to `.convex-edition/` or to Convex. With the variable unset these facades behave exactly as
 * before and this module reads no disk. `packages/convex-mirror/src/pool-promote.ts` turns a reviewed bundle into
 * changeset rows for the real promotion.
 *
 * This file imports only types from the facades so that they can import it.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Edition } from "./convex-edition";
import type { Entity } from "./schema";
import type { PaperResult } from "./paper-result";

export const POOL_BUNDLE_FORMAT = "onco-pool-bundle-v1" as const;

/** Bundle graph collections and the edition collection each merges into. */
export const BUNDLE_COLLECTIONS = {
  cohorts: "cohorts",
  bindings: "bindings",
  claims: "claims",
  defeaters: "defeaters",
  modelInputs: "inputs",
  decisions: "decisions",
  consumers: "consumers",
} as const;
export type BundleCollection = keyof typeof BUNDLE_COLLECTIONS;

export type PaperResultReview = { pmid: string; [field: string]: unknown };
export type PaperResultReplacement = { matchSha256: string; result: PaperResult };
export type GraphSliceAdditions = Partial<Record<BundleCollection, unknown[]>>;
export type PoolBundle = {
  format: typeof POOL_BUNDLE_FORMAT;
  pool: string;
  wave: string;
  entities?: Entity[];
  retireEntities?: string[];
  paperResults?: Record<string, PaperResult[]>;
  paperResultUpdates?: Record<string, PaperResultReplacement[]>;
  graphSlices?: Record<string, GraphSliceAdditions>;
  paperResultReviews?: Record<string, PaperResultReview>;
};
export type LoadedBundle = PoolBundle & { file: string };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
/** A result row's id; not every result variant declares one in its type. */
export const resultId = (r: unknown): string | undefined => (r as { id?: string }).id;
const badKey = (key: string) => /[\t\n\r]/.test(key);
const HEX64 = /^[0-9a-f]{64}$/;

/** RFC 8785 canonical JSON for JSON-parsed values (matches packages/convex-mirror/convex/lib/canonical.js). */
function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number" && Number.isFinite(value)) return JSON.stringify(value);
  if (typeof value !== "object") throw Error("Not a JSON value");
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  const obj = value as Record<string, unknown>;
  return "{" + Object.keys(obj).sort().map(k => JSON.stringify(k) + ":" + canonicalJson(obj[k])).join(",") + "}";
}

/** SHA-256 of a result row's canonical JSON — the exact revision hash stored in Convex. */
export const resultSha256 = (row: unknown): string =>
  createHash("sha256").update(canonicalJson(JSON.parse(JSON.stringify(row)))).digest("hex");

/** Edition key of a graph member: a binding is keyed by its result, a consumer by tool and card, the rest by id. */
export function memberKey(collection: BundleCollection | string, member: unknown): string | undefined {
  if (!isObj(member)) return undefined;
  const pick = (v: unknown) => (nonEmpty(v) ? v : undefined);
  if (collection === "bindings") return pick(member.result);
  if (collection === "consumers") {
    const tool = pick(member.tool), card = pick(member.card);
    return tool && card ? `${tool}#${card}` : undefined;
  }
  return pick(member.id);
}

/** Decisions in a review, counted as the site table counts them: its groups plus its endpoints. */
export function countReviewDecisions(review: Obj): number {
  const size = (v: unknown) => (isObj(v) ? Object.keys(v).length : 0);
  return size(review.groups) + size(review.endpoints);
}

/** Every problem in a bundle, none when it is valid. */
export function bundleProblems(value: unknown, label = "bundle"): string[] {
  const out: string[] = [];
  const at = (where: string, what: string) => out.push(`${label}: ${where}: ${what}`);
  if (!isObj(value)) return [`${label}: not a JSON object`];
  const known = new Set(["format", "pool", "wave", "entities", "retireEntities", "paperResults", "paperResultUpdates", "graphSlices", "paperResultReviews"]);
  for (const key of Object.keys(value)) if (!known.has(key)) at(key, "unknown field");
  if (value.format !== POOL_BUNDLE_FORMAT) at("format", `expected ${POOL_BUNDLE_FORMAT}`);
  if (!nonEmpty(value.pool)) at("pool", "expected a non-empty string");
  if (!nonEmpty(value.wave)) at("wave", "expected a non-empty string");

  const entityIds = new Set<string>();
  if (value.entities !== undefined) {
    if (!Array.isArray(value.entities)) at("entities", "expected an array");
    else {
      value.entities.forEach((e, i) => {
        const where = `entities[${i}]`;
        if (!isObj(e) || !nonEmpty(e.id) || !nonEmpty(e.kind)) return at(where, "needs a string id and kind");
        if (badKey(e.id)) at(where, "id holds a tab or newline");
        if (entityIds.has(e.id)) at(where, `duplicate id ${e.id}`);
        entityIds.add(e.id);
        if (e.reportedResults !== undefined) at(where, "results live in paperResults, not reportedResults");
      });
    }
  }

  if (value.retireEntities !== undefined) {
    if (!Array.isArray(value.retireEntities)) at("retireEntities", "expected an array");
    else {
      const seen = new Set<string>();
      value.retireEntities.forEach((id, i) => {
        const where = `retireEntities[${i}]`;
        if (!nonEmpty(id)) return at(where, "needs a non-empty string id");
        if (badKey(id)) at(where, "id holds a tab or newline");
        if (seen.has(id)) at(where, `duplicate id ${id}`);
        if (entityIds.has(id)) at(where, `id ${id} is both upserted and retired`);
        seen.add(id);
      });
    }
  }

  if (value.paperResults !== undefined) {
    if (!isObj(value.paperResults)) at("paperResults", "expected an object keyed by PMID");
    else for (const [pmid, rows] of Object.entries(value.paperResults)) {
      const where = `paperResults.${pmid}`;
      if (!/^\d+$/.test(pmid)) at(where, "key is not a PMID");
      if (!Array.isArray(rows)) { at(where, "expected an array"); continue; }
      const seen = new Set<string>();
      rows.forEach((r, i) => {
        if (!isObj(r) || !nonEmpty(r.id)) return at(`${where}[${i}]`, "needs a string id");
        if (badKey(r.id)) at(`${where}[${i}]`, "id holds a tab or newline");
        if (seen.has(r.id)) at(`${where}[${i}]`, `duplicate id ${r.id}`);
        seen.add(r.id);
      });
    }
  }

  if (value.paperResultUpdates !== undefined) {
    if (!isObj(value.paperResultUpdates)) at("paperResultUpdates", "expected an object keyed by PMID");
    else for (const [pmid, rows] of Object.entries(value.paperResultUpdates)) {
      const where = `paperResultUpdates.${pmid}`;
      if (!/^\d+$/.test(pmid)) at(where, "key is not a PMID");
      if (!Array.isArray(rows)) { at(where, "expected an array"); continue; }
      const seen = new Set<string>();
      rows.forEach((entry, i) => {
        const item = `${where}[${i}]`;
        if (!isObj(entry)) return at(item, "expected { matchSha256, result }");
        for (const k of Object.keys(entry)) if (k !== "matchSha256" && k !== "result") at(`${item}.${k}`, "unknown field");
        if (typeof entry.matchSha256 !== "string" || !HEX64.test(entry.matchSha256)) at(`${item}.matchSha256`, "expected a 64-char lowercase hex SHA-256");
        else if (seen.has(entry.matchSha256)) at(`${item}.matchSha256`, `duplicate matchSha256 ${entry.matchSha256}`);
        else seen.add(entry.matchSha256);
        if (!isObj(entry.result)) at(`${item}.result`, "expected a result object");
        else if (nonEmpty(entry.result.id)) at(`${item}.result`, "rows with an id belong in paperResults");
      });
    }
  }

  if (value.graphSlices !== undefined) {
    if (!isObj(value.graphSlices)) at("graphSlices", "expected an object keyed by slice id");
    else for (const [slice, collections] of Object.entries(value.graphSlices)) {
      const where = `graphSlices.${slice}`;
      if (!nonEmpty(slice) || badKey(slice)) at(where, "invalid slice id");
      if (!isObj(collections)) { at(where, "expected an object"); continue; }
      for (const [name, members] of Object.entries(collections)) {
        if (!Object.hasOwn(BUNDLE_COLLECTIONS, name)) { at(`${where}.${name}`, "unknown collection"); continue; }
        if (!Array.isArray(members)) { at(`${where}.${name}`, "expected an array"); continue; }
        const seen = new Set<string>();
        members.forEach((m, i) => {
          const key = memberKey(name, m);
          if (!key) return at(`${where}.${name}[${i}]`, name === "bindings" ? "needs a result" : name === "consumers" ? "needs a tool and card" : "needs a string id");
          if (badKey(key)) at(`${where}.${name}[${i}]`, "key holds a tab or newline");
          if (seen.has(key)) at(`${where}.${name}[${i}]`, `duplicate key ${key}`);
          seen.add(key);
        });
      }
    }
  }

  if (value.paperResultReviews !== undefined) {
    if (!isObj(value.paperResultReviews)) at("paperResultReviews", "expected an object keyed by PMID");
    else for (const [pmid, review] of Object.entries(value.paperResultReviews)) {
      const where = `paperResultReviews.${pmid}`;
      if (!/^\d+$/.test(pmid)) at(where, "key is not a PMID");
      else if (!isObj(review) || review.pmid !== pmid) at(where, "needs a review whose pmid matches its key");
    }
  }
  return out;
}

export function validatePoolBundle(value: unknown, label = "bundle"): PoolBundle {
  const problems = bundleProblems(value, label);
  if (problems.length) throw Error(`Invalid ${POOL_BUNDLE_FORMAT}:\n  ` + problems.join("\n  "));
  return value as PoolBundle;
}

/** Bundle files named by a list of file or directory paths. A directory contributes its `*.json` files, sorted. */
export function bundleFiles(paths: string[]): string[] {
  return paths.flatMap(p => {
    const full = resolve(p);
    let stat;
    try { stat = statSync(full); } catch { throw Error(`Pool overlay path not found: ${p}`); }
    if (!stat.isDirectory()) return [full];
    return readdirSync(full).filter(f => f.endsWith(".json")).sort().map(f => join(full, f));
  });
}

/** Read and validate bundles. Throws on the first unreadable or invalid file, listing its problems. */
export function loadPoolBundles(paths: string[]): LoadedBundle[] {
  const files = bundleFiles(paths);
  if (!files.length) throw Error("Pool overlay names no bundle files: " + paths.join(", "));
  return files.map(file => {
    let parsed: unknown;
    try { parsed = JSON.parse(readFileSync(file, "utf8")); } catch (e) { throw Error(`Pool bundle ${file} is not valid JSON: ${(e as Error).message}`); }
    return { ...validatePoolBundle(parsed, file), file };
  });
}

/** Paths from ONCO_POOL_OVERLAY (comma-separated files or directories). Empty when unset: no disk is touched. */
export function poolOverlayPaths(env: string | undefined = process.env.ONCO_POOL_OVERLAY): string[] {
  return (env ?? "").split(",").map(s => s.trim()).filter(Boolean);
}

/** Where a paper's results attach, as `loadEdition` finds them. */
export const paperPmid = (e: Entity): string | undefined => {
  const paper = e as unknown as { pmid?: string; pubmedIndex?: { pmid?: string } };
  return paper.pmid ?? paper.pubmedIndex?.pmid;
};

/**
 * Apply bundles in order over an edition and return a new one. The base is not changed. Entities merge by id, results
 * by result id within a PMID, graph members by edition key within a slice, and a new slice is appended. Papers get
 * `reportedResults` exactly as `loadEdition` attaches them.
 */
export function applyPoolBundles(base: Edition, bundles: PoolBundle[]): Edition {
  const entities = base.entities.slice();
  const entityAt = new Map(entities.map((e, i) => [e.id, i] as const));
  const upserted = new Set<number>();
  const retired = new Set<string>();
  const paperResults: Edition["paperResults"] = { ...base.paperResults };
  const touched = new Set<string>();
  const slices = base.graph.slices.map(([name, slice]) => [name, { ...slice }] as [string, Record<string, unknown[]>]);
  const sliceAt = new Map(slices.map(([name], i) => [name, i] as const));

  for (const bundle of bundles) {
    for (const e of bundle.entities ?? []) {
      retired.delete(e.id);
      const i = entityAt.get(e.id);
      if (i === undefined) { entityAt.set(e.id, entities.length); upserted.add(entities.length); entities.push(e); }
      else { entities[i] = e; upserted.add(i); }
    }
    for (const id of bundle.retireEntities ?? []) {
      if (!entityAt.has(id) || retired.has(id)) throw Error(`retireEntities: entity ${id} does not exist`);
      retired.add(id);
    }
    for (const [pmid, rows] of Object.entries(bundle.paperResults ?? {})) {
      const current = (paperResults[pmid] ?? []).slice();
      const at = new Map(current.map((r, i) => [resultId(r), i] as const));
      for (const r of rows) {
        const i = at.get(resultId(r));
        if (i === undefined) { at.set(resultId(r), current.length); current.push(r); } else current[i] = r;
      }
      paperResults[pmid] = current;
      touched.add(pmid);
    }
    for (const [pmid, updates] of Object.entries(bundle.paperResultUpdates ?? {})) {
      const current = (paperResults[pmid] ?? []).slice();
      for (const { matchSha256, result } of updates) {
        const matches: number[] = [];
        for (let i = 0; i < current.length; i++) if (resultSha256(current[i]) === matchSha256) matches.push(i);
        if (matches.length === 0) throw Error(`paperResultUpdates.${pmid}: no row matches sha256 ${matchSha256}`);
        if (matches.length > 1) throw Error(`paperResultUpdates.${pmid}: ambiguous sha256 ${matchSha256} (matched rows ${matches.join(", ")})`);
        const existingId = resultId(current[matches[0]]);
        if (existingId) throw Error(`paperResultUpdates.${pmid}: matched row at index ${matches[0]} has id ${existingId}; use paperResults instead`);
        current[matches[0]] = result;
      }
      paperResults[pmid] = current;
      touched.add(pmid);
    }
    for (const [name, additions] of Object.entries(bundle.graphSlices ?? {})) {
      let i = sliceAt.get(name);
      if (i === undefined) { i = slices.length; sliceAt.set(name, i); slices.push([name, {}]); }
      const slice = slices[i][1];
      for (const [collection, members] of Object.entries(additions) as [BundleCollection, unknown[]][]) {
        const target = BUNDLE_COLLECTIONS[collection];
        const current = (slice[target] ?? []).slice();
        const at = new Map(current.map((m, j) => [memberKey(collection, m), j] as const));
        for (const m of members) {
          const key = memberKey(collection, m);
          const j = at.get(key);
          if (j === undefined) { at.set(key, current.length); current.push(m); } else current[j] = m;
        }
        slice[target] = current;
      }
    }
  }

  entities.forEach((e, i) => {
    if (e.kind !== "paper") return;
    const pmid = paperPmid(e);
    if (pmid && paperResults[pmid] && (touched.has(pmid) || upserted.has(i))) {
      entities[i] = { ...e, reportedResults: paperResults[pmid] } as Entity;
    }
  });
  if (retired.size) fillRetired(entities, retired);
  return { entities, paperResults, graph: { ...base.graph, slices } };
}

/**
 * Remove retired entities without leaving a gap. The edition reader requires entity ordinals to run 0..n-1
 * (`ordered` in edition-cutover.ts) and refuses the whole edition otherwise, so each hole is filled by the last
 * entity: one row moves per retirement and every other entity keeps its ordinal.
 */
function fillRetired(entities: Entity[], retired: Set<string>): void {
  for (let i = 0; i < entities.length; i++) {
    if (!retired.has(entities[i].id)) continue;
    let last = entities.pop()!;
    while (entities.length > i && retired.has(last.id)) last = entities.pop()!;
    if (entities.length > i) entities[i] = last;
  }
}

export type ReviewRow = { pmid: string; decisionCount: number; payload: unknown };

/** Bundle reviews replace a PMID's row or add one. The base rows are not changed. */
export function applyReviewBundles(base: ReviewRow[], bundles: PoolBundle[]): ReviewRow[] {
  const rows = base.slice();
  const at = new Map(rows.map((r, i) => [r.pmid, i] as const));
  for (const bundle of bundles) {
    for (const [pmid, review] of Object.entries(bundle.paperResultReviews ?? {})) {
      const row = { pmid, decisionCount: countReviewDecisions(review), payload: review };
      const i = at.get(pmid);
      if (i === undefined) { at.set(pmid, rows.length); rows.push(row); } else rows[i] = row;
    }
  }
  return rows;
}
