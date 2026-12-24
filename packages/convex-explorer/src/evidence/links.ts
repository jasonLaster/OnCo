import type { EvidenceView } from "./model";
import { kindSlug } from "./entityModel";

function encodeDocSlug(slug: string): string {
  return slug
    .split("/")
    .map(segment => encodeURIComponent(segment))
    .join("/");
}

export function evidencePath(
  view: EvidenceView,
  sliceId = "",
  params: Record<string, string | undefined> = {},
): string {
  const base =
    view === "home"
      ? "/"
      : view === "claims"
        ? "/claims"
        : view === "entities"
          ? "/entities"
          : view === "docs"
            ? `/docs${sliceId ? "/" + encodeDocSlug(sliceId) : ""}`
            : `/${view}${sliceId ? "/" + encodeURIComponent(sliceId) : ""}`;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) q.set(k, v);
  }
  const qs = q.toString();
  return qs ? `${base}?${qs}` : base;
}

/** Canonical URL to open the Claims engine documentation (/docs or /docs/:slug). */
export function docsHref(slug = "", hash = ""): string {
  const base = slug ? `/docs/${encodeDocSlug(slug)}` : "/docs";
  return hash ? `${base}#${encodeURIComponent(hash)}` : base;
}

/** Canonical URL to inspect a claim in the unified Claims & Evidence reader. */
export function claimHref(opts: {
  claimKey?: string;
  claimId?: string;
  sliceId?: string;
  tab?: string;
  full?: boolean;
}): string {
  if (opts.claimKey) {
    return evidencePath("claims", "", {
      claim: opts.claimKey,
      tab: opts.tab && opts.tab !== "evidence" ? opts.tab : undefined,
      mode: opts.full ? "full" : undefined,
    });
  }
  return evidencePath("claims", "", {
    claimId: opts.claimId || undefined,
    sliceId: opts.sliceId || undefined,
    tab: opts.tab && opts.tab !== "evidence" ? opts.tab : undefined,
    mode: opts.full ? "full" : undefined,
  });
}

/** Canonical URL to inspect a clinical decision model (optionally tracing a claim, preserving a filter query, or comparing options). */
export function decisionHref(
  sliceId: string,
  decisionId?: string,
  claimId?: string,
  q?: string,
  compare?: string,
): string {
  return evidencePath("decisions", sliceId, {
    decision: decisionId || undefined,
    claim: claimId || undefined,
    q: q || undefined,
    compare: compare || undefined,
  });
}

/** Canonical URL to inspect a slice's reasoning graph (optionally focused on a claim or section). */
export function graphHref(sliceId: string, claimId?: string, section?: string): string {
  return evidencePath("graph", sliceId, {
    claim: claimId || undefined,
    section: section && section !== "graph" ? section : undefined,
  });
}

/** Canonical URL to filter the Claims Ledger to a specific slice or facet. */
export function filterClaimsHref(params: Record<string, string | undefined>): string {
  return evidencePath("claims", "", params);
}

/** Canonical URL to browse the top-level /entities directory (optionally scoped to a kind or filters). */
export function entitiesHref(
  kind = "",
  params: Record<string, string | undefined> = {},
): string {
  const slug = kind ? (kind === "payloads" ? "payloads" : kindSlug(kind)) : "";
  const base = slug ? `/entities/${encodeURIComponent(slug)}` : "/entities";
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) q.set(k, v);
  }
  const qs = q.toString();
  return qs ? `${base}?${qs}` : base;
}

/** Canonical URL to browse the Trial Specs Explorer (/trials or /trials/:trialId). */
export function trialsHref(trialId = "", params: Record<string, string | undefined> = {}): string {
  const base = trialId ? `/trials/${encodeURIComponent(trialId)}` : "/trials";
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) q.set(k, v);
  }
  const qs = q.toString();
  return qs ? `${base}?${qs}` : base;
}

/** Canonical URL to open an entity dossier inside the unified editorial reader (/entities/:kind/:id). */
export function entityHref(
  entityId: string,
  kind?: string,
  params: Record<string, string | undefined> = {},
): string {
  const base = kind
    ? `/entities/${encodeURIComponent(kindSlug(kind))}/${encodeURIComponent(entityId)}`
    : `/entities/id/${encodeURIComponent(entityId)}`;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) q.set(k, v);
  }
  const qs = q.toString();
  return qs ? `${base}?${qs}` : base;
}
