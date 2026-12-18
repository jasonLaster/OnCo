import type { ClaimDecision, ClaimRow, ClaimSearchArgs } from "./api";
import { object, text } from "./format";
import type { ParsedClaimFilters } from "./smartSearchParams";

/**
 * Pure helpers for the Ask page: a plain-English question goes through `aiSearch:parseClaimQuery`, and these turn
 * the parsed filters into the three claim searches the page runs and the ingest-queue search it links to.
 */

const SCOPE_KEYS = ["cancer", "subtype", "drug", "target", "payload"] as const;

/** Every filter the parser set, as `searchClaims` arguments: the claims that match the question itself. */
export function claimArgsFromFilters(f: ParsedClaimFilters): ClaimSearchArgs {
  const s = (v: string | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  return {
    q: s(f.q),
    cancer: s(f.cancer),
    subtype: s(f.subtype),
    setting: s(f.setting),
    stage: s(f.stage),
    rcb: s(f.rcb),
    drug: s(f.drug),
    target: s(f.target),
    payload: s(f.payload),
    endpoint: s(f.endpoint),
    claimKind: s(f.claimKind),
    signal: s(f.signal),
    inDecision: f.onlyDecisions ? true : undefined,
    hasConflict: f.onlyConflicts ? true : undefined,
    hideZero: f.hideZero ? true : undefined,
  };
}

/**
 * The question's subject only (cancer, subtype and agent), for the searches that look around it: logged absence
 * searches and typed transfers are worded about a comparison, so an endpoint, a signal or free text would hide them.
 */
export function scopeArgsFromFilters(f: ParsedClaimFilters): Partial<Record<(typeof SCOPE_KEYS)[number], string>> {
  const out: Partial<Record<(typeof SCOPE_KEYS)[number], string>> = {};
  for (const key of SCOPE_KEYS) {
    const v = f[key];
    if (typeof v === "string" && v.trim()) out[key] = v.trim();
  }
  return out;
}

export const hasScope = (f: ParsedClaimFilters) => Object.keys(scopeArgsFromFilters(f)).length > 0;

const STOP = new Set(
  (
    "a an and any are as at be been but by can could did do does for from had has have how i if in into is it its " +
    "me my of on or our should so than that the their them then there these they this to was we were what when " +
    "which while who why will with would you your after before still help work better best patient patients"
  ).split(" "),
);

const words = (slug: string) => slug.replace(/[-_]+/g, " ").trim();

/**
 * Terms for the ingest queue's full-text search: the agents and disease the parser recognised, then any free text
 * it kept, else the question's own content words. Short, because the queue ranks on every term.
 */
export function ingestQueryFor(question: string, f: ParsedClaimFilters | null | undefined): string {
  const parts: string[] = [];
  const push = (t: string | undefined) => {
    const w = t ? words(t).toLowerCase() : "";
    if (w && !parts.includes(w)) parts.push(w);
  };
  if (f) {
    push(f.drug);
    push(f.target);
    push(f.payload);
    push(f.subtype);
    push(f.cancer);
  }
  if (!parts.length) {
    const source = (f?.q && f.q.trim()) || question;
    for (const w of source.toLowerCase().split(/[^a-z0-9+]+/))
      if (w.length > 2 && !STOP.has(w) && !parts.includes(w)) parts.push(w);
  }
  return parts.slice(0, 6).join(" ").slice(0, 120);
}

/** Decision models that cite any of the claims, once each, in first-seen order. */
export function uniqueDecisions(rows: readonly Pick<ClaimRow, "decisions">[]): ClaimDecision[] {
  const seen = new Map<string, ClaimDecision>();
  for (const r of rows) for (const d of r.decisions ?? []) seen.set(d.sliceId + "/" + d.id, seen.get(d.sliceId + "/" + d.id) ?? d);
  return [...seen.values()];
}

/** The latest date an absence claim's searches were run, as recorded ("2026-11-02"), or "". */
export function lastChecked(row: Pick<ClaimRow, "body">): string {
  const searches = Array.isArray(row.body?.searches) ? row.body.searches : [];
  return searches
    .map(s => text(object(s).on))
    .filter(Boolean)
    .sort()
    .at(-1) ?? "";
}
