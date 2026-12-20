import type { EvidenceView } from "./model";
import { kindSlug } from "./entityModel";

export function evidencePath(
  view: EvidenceView,
  sliceId = "",
  params: Record<string, string | undefined> = {},
): string {
  const base =
    view === "claims"
      ? "/evidence"
      : `/evidence/${view}${sliceId ? "/" + encodeURIComponent(sliceId) : ""}`;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) q.set(k, v);
  }
  const qs = q.toString();
  return qs ? `${base}?${qs}` : base;
}

/** Canonical URL to inspect a claim in the unified /evidence reader. */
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

/** Canonical URL to inspect a clinical decision model (optionally tracing a claim). */
export function decisionHref(sliceId: string, decisionId?: string, claimId?: string): string {
  return evidencePath("decisions", sliceId, {
    decision: decisionId || undefined,
    claim: claimId || undefined,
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

/** Classic Explorer legacy entity record. Always shown with an external/Explorer arrow. */
export function classicEntityHref(entityId: string): string {
  return "/entity/" + encodeURIComponent(entityId);
}

/** Classic Explorer legacy claim record. Always shown with an external/Explorer arrow. */
export function classicClaimHref(claimKey: string): string {
  return "/claims?claimKey=" + encodeURIComponent(claimKey);
}
