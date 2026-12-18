import type { ApiClaim, ApiClaims, ApiDowngrade } from "./api-export";

// Browser-safe wire format for the two whole-index readers. Keep claims.json's public v1
// objects intact. Change the filename if the tuple order ever changes (cached clients).
export const CLAIM_INDEX_FILE = "claim-index-v1.json";

type Step = [domain: ApiDowngrade["domain"], steps: number, reason: string, status?: ApiDowngrade["status"]];
type Row = [
  id: string, slice: string, cancer: string, kind: ApiClaim["kind"], statement: string, tier: ApiClaim["tier"],
  downgrades: Step[], openDefeaters: string[], citedPmids: string[], ongoingTrials: string[], premises: string[],
  cuts?: ApiClaim["supersededByCuts"], supersededOnly?: true,
];
export type ClaimIndex = Omit<ApiClaims, "claims"> & { rows: Row[] };

export function packClaims({ claims, ...meta }: ApiClaims): ClaimIndex {
  const rows = claims.map((c): Row => {
    const steps = c.downgrades.map(({ domain, steps, reason, status }): Step =>
      status ? [domain, steps, reason, status] : [domain, steps, reason]);
    const row: Row = [c.id, c.slice, c.cancer, c.kind, c.statement, c.tier, steps,
      c.openDefeaters, c.citedPmids, c.ongoingTrials, c.premises];
    if (c.supersededByCuts) row[11] = c.supersededByCuts;
    if (c.supersededOnly) row[12] = true;
    return row;
  });
  return { ...meta, rows };
}

export function unpackClaims({ rows, ...meta }: ClaimIndex): ApiClaims {
  const claims = rows.map(([id, slice, cancer, kind, statement, tier, ledger, openDefeaters,
    citedPmids, ongoingTrials, premises, supersededByCuts, supersededOnly]): ApiClaim => ({
    id, slice, cancer, kind, statement, tier,
    downgrades: ledger.map(([domain, steps, reason, status]) => ({ domain, steps, reason, ...(status ? { status } : {}) })),
    openDefeaters, citedPmids, ongoingTrials, premises,
    ...(supersededOnly ? { supersededOnly } : {}),
    ...(supersededByCuts ? { supersededByCuts } : {}),
  }));
  return { ...meta, claims };
}
