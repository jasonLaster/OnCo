import type { ClaimCompositionSummary, ClaimRow } from "./api";

/**
 * The Claims page's transferability filter (`?transfer=typed|contested`).
 *
 * The published `searchClaims` query has no transferability argument, and adding one would break every reader
 * whose deployment predates it, so this filter runs in the client. In the synced corpus every claim that carries
 * typed assumptions is a `translation` claim (53 of 98 on 17 December 2026), so the page asks the server for
 * translation claims and keeps those with typed assumptions. `TRANSFER_SCAN` bounds how many it reads; past
 * that, the page says so rather than imply it has shown every match.
 */
export type TransferFilter = "typed" | "contested";

export const TRANSFER_CLAIM_KIND = "translation";
/** Rows per request (the server's maximum) and the number of requests the filter may make. */
export const TRANSFER_PAGE = 80;
export const TRANSFER_SCAN = 2 * TRANSFER_PAGE;

export const TRANSFER_OPTIONS: ReadonlyArray<{ value: TransferFilter; label: string; short: string }> = [
  { value: "typed", label: "Typed transfer assumptions", short: "Typed assumptions" },
  { value: "contested", label: "Contested assumptions", short: "Contested assumptions" },
];

export function parseTransfer(raw: string | null | undefined): TransferFilter | undefined {
  return raw === "typed" || raw === "contested" ? raw : undefined;
}

export const transferLabel = (filter: TransferFilter) => TRANSFER_OPTIONS.find(o => o.value === filter)!.short;

export function hasTypedTransfer(row: Pick<ClaimRow, "hasTypedAssumptions" | "assumptions">): boolean {
  return Boolean(row.hasTypedAssumptions || row.assumptions?.length);
}

/** A contested assumption is one an open defeater argues against; unknown statuses are not counted as contested. */
export function hasContestedAssumption(row: Pick<ClaimRow, "assumptions">): boolean {
  return (row.assumptions ?? []).some(a => a.status === "contested");
}

export function matchesTransfer(row: Pick<ClaimRow, "hasTypedAssumptions" | "assumptions">, filter: TransferFilter) {
  return filter === "contested" ? hasContestedAssumption(row) : hasTypedTransfer(row);
}

type Page = {
  items: ClaimRow[];
  totalMatched: number;
  offset: number;
  hasMore: boolean;
  truncated: boolean;
  truncationReason?: "scan" | "search" | null;
};

/**
 * Merge the scanned server pages, keep the claims the filter wants and cut the page the reader asked for.
 * `truncated` is set when the scan stopped before the server ran out of translation claims.
 */
export function transferPage(pages: (Page | null | undefined)[], filter: TransferFilter, offset: number, size: number) {
  const scanned = pages.filter((p): p is Page => Boolean(p));
  const seen = new Set<string>();
  const matched: ClaimRow[] = [];
  for (const p of scanned)
    for (const row of p.items)
      if (!seen.has(row.key) && matchesTransfer(row, filter)) {
        seen.add(row.key);
        matched.push(row);
      }
  const last = scanned.at(-1);
  const scanCut = Boolean(last?.hasMore);
  return {
    items: matched.slice(offset, offset + size),
    totalMatched: matched.length,
    offset,
    hasMore: matched.length > offset + size,
    truncated: scanCut || scanned.some(p => p.truncated),
    truncationReason: scanCut ? ("scan" as const) : (scanned.find(p => p.truncated)?.truncationReason ?? null),
    scanned: scanned.reduce((n, p) => n + p.items.length, 0),
  };
}

export type WhatIf = {
  /** The assumption's id within its claim. */
  id: string;
  claim: string;
  label: string;
  valuePercent: number;
  /** Fallback minus central, in percentage points. */
  deltaPoints: number;
};

/** The scenarios a reader can switch to: one per assumption whose failure the composition prices. */
export function whatIfScenarios(c: Pick<ClaimCompositionSummary, "scenarios" | "centralPercent">): WhatIf[] {
  const out: WhatIf[] = [];
  for (const s of c.scenarios ?? []) {
    if (s.kind !== "assumption-fails" || !s.assumption?.assumption || !Number.isFinite(s.valuePercent)) continue;
    if (out.some(w => w.id === s.assumption!.assumption)) continue;
    out.push({
      id: s.assumption.assumption,
      claim: s.assumption.claim,
      label: s.label,
      valuePercent: s.valuePercent,
      deltaPoints: Number.isFinite(c.centralPercent) ? s.valuePercent - c.centralPercent : Number.NaN,
    });
  }
  return out;
}

/** "−9.4 points": the difference between two printed percentages, rounded as they are printed. */
export function deltaLabel(points: number): string {
  if (!Number.isFinite(points)) return "";
  const rounded = Math.round(points * 10) / 10;
  if (rounded === 0) return "no change";
  return (rounded < 0 ? "−" : "+") + Math.abs(rounded).toFixed(1) + " points";
}
