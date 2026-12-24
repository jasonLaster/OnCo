/**
 * "Pages like this": similarity between records that are not directly linked, from the links they share.
 *
 *   score = weighted Jaccard of neighbour sets + 0.5 x Jaccard of tag sets
 *
 * A shared neighbour counts 1 / log2(2 + degree), so sharing a rarely linked object (a specific trial)
 * says more than sharing a hub (a front or a common term). Fronts are ignored entirely. Direct neighbours
 * are excluded because they already appear under "Connected". Server-side only (imports the corpus);
 * scripts/build-similar.ts writes the result to public/api/v1/similar.json.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { graph } from "./graph";
import { publicTags } from "./tags";
import { routeFor, type Kind } from "./kinds";
import { nonMedicineClass, type ProductClass } from "./product-class";
import { protocolsFor } from "./members";

export type Similar = { id: string; score: number; shared: string[]; sharedTags: string[] };
export type SimilarLink = { id: string; kind: Kind; /** A product that is not a medicine (src/lib/product-class.ts), so its chip says Test rather than Treatment. */ cls?: ProductClass; name: string; route: string; score: number; shared: Array<{ id: string; name: string; route: string }>; sharedTags: string[] };

export const TOP_N = 8;
const MIN_SCORE = 0.04;
/** Nodes with more links than this are not used to find candidates (they would nominate everything), but still count when shared. */
const HUB = 250;

let cache: Map<string, Similar[]> | undefined;
const recordCache = new Map<string, Similar[]>();
let index: ReturnType<typeof buildIndex> | undefined;
let precomputedExport: Record<string, Similar[]> | null | undefined;

/**
 * During `next build` static export workers (`NEXT_IS_EXPORT_WORKER === "true"`), `npm run build:api` has already
 * written `public/api/v1/similar.json`. Reusing it avoids building a ~400 MB similarity index and recomputing
 * Jaccard scores across all 28k+ records inside every export worker.
 */
function exportSimilarTable(): Record<string, Similar[]> | null {
  if (precomputedExport !== undefined) return precomputedExport;
  if (process.env.NEXT_IS_EXPORT_WORKER !== "true") {
    precomputedExport = null;
    return null;
  }
  const candidates = process.env.ONCO_STAGE_API_OUT === "1"
    ? [join(process.cwd(), ".next-api-stage", "v1", "similar.json"), join(process.cwd(), "public", "api", "v1", "similar.json")]
    : [join(process.cwd(), "public", "api", "v1", "similar.json")];
  const file = candidates.find((p) => existsSync(p));
  if (!file) {
    precomputedExport = null;
    return null;
  }
  const parsed = JSON.parse(readFileSync(file, "utf8")) as { similar?: Record<string, Similar[]> };
  precomputedExport = parsed.similar ?? null;
  return precomputedExport;
}

function buildIndex() {
  const g = graph();
  const ids = g.entities.filter((e) => e.kind !== "section").map((e) => e.id);
  const sets = new Map<string, Set<string>>();
  const weight = new Map<string, number>();
  for (const id of ids) {
    const s = new Set<string>();
    for (const [k, list] of g.neighbours(id)) if (k !== "section") for (const n of list) s.add(n.id);
    sets.set(id, s);
    weight.set(id, 1 / Math.log2(2 + s.size));
  }
  const tagSets = new Map<string, Set<string>>();
  const tagLists = new Map<string, string[]>();
  for (const id of ids) {
    const unique = [...new Set(publicTags(g.must(id).tags))];
    tagSets.set(id, new Set(unique));
    tagLists.set(id, unique);
  }
  // Which records carry each tag, so finding records that share one is a lookup rather than a scan of the corpus.
  const byTag = new Map<string, string[]>();
  for (const id of ids) for (const t of tagLists.get(id)!) { const l = byTag.get(t); if (l) l.push(id); else byTag.set(t, [id]); }
  const w = (id: string) => weight.get(id) ?? 1 / Math.log2(2 + g.degree(id));
  // Each record's total link weight, so a comparison needs only the shared links: union = total(A) + total(B) - shared.
  const total = new Map(ids.map((id) => { let t = 0; for (const n of sets.get(id)!) t += w(n); return [id, t]; }));
  return { g, ids, sets, tagSets, tagLists, byTag, w, total };
}

function similarityIndex() { return index ??= buildIndex(); }

export function similarAll(): Map<string, Similar[]> {
  if (!cache) cache = new Map(similarityIndex().ids.map((id) => [id, similarFor(id)]));
  return cache;
}

/** A page needs only its own matches; the export explicitly requests the whole corpus. */
export function similarFor(id: string): Similar[] {
  const precomputed = exportSimilarTable();
  if (precomputed) return precomputed[id] ?? [];
  const hit = recordCache.get(id);
  if (hit) return hit;
  const { g, sets, tagSets, tagLists, byTag, w, total } = similarityIndex();
  const A = sets.get(id);
  if (!A) return [];
  const tagsA = tagSets.get(id)!;
  const tagsAList = tagLists.get(id)!;
  const totalA = total.get(id)!;
  const candidates = new Set<string>();
  for (const n of A) {
    const ns = sets.get(n);
    if ((ns?.size ?? g.degree(n)) <= HUB && ns) for (const c of ns) if (c !== id && !A.has(c) && sets.has(c)) candidates.add(c);
  }
  for (let i = 0; i < tagsAList.length; i++) {
    const list = byTag.get(tagsAList[i]);
    if (list) for (let j = 0; j < list.length; j++) { const c = list[j]; if (c !== id && !A.has(c)) candidates.add(c); }
  }
  const scored: Similar[] = [];
  let posA: Map<string, number> | undefined;
  for (const c of candidates) {
    const B = sets.get(c)!;
    const tagsB = tagSets.get(c)!;
    let inter = 0;
    let sharedCount = 0;
    if (A.size <= B.size) {
      for (const n of A) if (B.has(n)) { inter += w(n); sharedCount++; }
    } else {
      for (const n of B) if (A.has(n)) { inter += w(n); sharedCount++; }
    }
    let sharedTagCount = 0;
    for (let i = 0; i < tagsAList.length; i++) if (tagsB.has(tagsAList[i])) sharedTagCount++;
    if (sharedCount + sharedTagCount < 2) continue;
    const union = totalA + total.get(c)! - inter;
    const tagUnion = tagsA.size + tagsB.size - sharedTagCount;
    const score = (union ? inter / union : 0) + 0.5 * (tagUnion ? sharedTagCount / tagUnion : 0);
    if (score < MIN_SCORE) continue;

    // Collect shared lists only for candidates that pass the score floor, preserving A's iteration order for ties.
    const shared: string[] = [];
    if (sharedCount > 0) {
      if (A.size <= B.size) {
        for (const n of A) if (B.has(n)) shared.push(n);
      } else {
        if (!posA) {
          posA = new Map();
          let idx = 0;
          for (const n of A) posA.set(n, idx++);
        }
        for (const n of B) if (A.has(n)) shared.push(n);
        shared.sort((x, y) => posA!.get(x)! - posA!.get(y)!);
      }
      shared.sort((x, y) => w(y) - w(x));
    }
    const sharedTags = sharedTagCount > 0 ? tagsAList.filter((t) => tagsB.has(t)) : [];
    scored.push({ id: c, score: Math.round(score * 1000) / 1000, shared, sharedTags });
  }
  scored.sort((x, y) => y.score - x.score || x.id.localeCompare(y.id));
  const result = scored.slice(0, TOP_N);
  recordCache.set(id, result);
  return result;
}

/**
 * Resolved for rendering: names and routes of the similar page and of the links that explain the match (up to `explain`).
 *
 * A care protocol the page already lists in its own Protocols section (src/lib/members.ts `protocolsFor`) is not named
 * again as a shared link: two devices that share a care protocol put that protocol under "Shares" on each other's
 * page, so the implanted-ports page carried the same protocol link twice (11 November 2026). A card left with nothing
 * else to explain the match is dropped rather than shown with an empty "Shares".
 */
export function similarLinks(id: string, explain = 4): SimilarLink[] {
  const g = graph();
  const self = g.get(id);
  const listed = new Set(self ? protocolsFor(self, g).map((m) => m.protocol.id) : []);
  return similarFor(id).flatMap((s) => {
    const shared = s.shared.filter((n) => !listed.has(n));
    if (!shared.length && !s.sharedTags.length) return [];
    const e = g.must(s.id);
    return [{ id: e.id, kind: e.kind, cls: nonMedicineClass(e), name: e.name, route: routeFor(e), score: s.score, shared: shared.slice(0, explain).map((n) => { const x = g.must(n); return { id: x.id, name: x.name, route: routeFor(x) }; }), sharedTags: s.sharedTags }];
  });
}
