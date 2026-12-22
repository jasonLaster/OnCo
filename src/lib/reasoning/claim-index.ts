import type { ApiClaim, ApiClaims, ApiDowngrade } from "./api-export";

// Browser-safe wire format for the two whole-index readers. Keep claims.json's public v1
// objects intact. Change the filename if the tuple order ever changes (cached clients).
export const CLAIM_INDEX_FILE = "claim-index-v2.json";

type Step = [domain: ApiDowngrade["domain"], steps: number, reason: string, status?: ApiDowngrade["status"]];
// Share the repeated classification tuple without changing row order or claim text.
type Classification = [slice: string, cancer: string, kind: ApiClaim["kind"], tier: ApiClaim["tier"]];
type Row = [
  id: string, classification: number, statement: string,
  downgrades: Step[], openDefeaters: string[], citedPmids: string[], ongoingTrials: string[], premises: string[],
  cuts?: ApiClaim["supersededByCuts"], supersededOnly?: true,
];
export type ClaimIndex = Omit<ApiClaims, "claims"> & { classifications: Classification[]; rows: Row[] };

export function packClaims({ claims, ...meta }: ApiClaims): ClaimIndex {
  const classifications: Classification[] = [];
  const ids = new Map<string, number>();
  const rows = claims.map((c): Row => {
    const steps = c.downgrades.map(({ domain, steps, reason, status }): Step =>
      status ? [domain, steps, reason, status] : [domain, steps, reason]);
    const classification: Classification = [c.slice, c.cancer, c.kind, c.tier];
    const key = JSON.stringify(classification);
    let index = ids.get(key);
    if (index === undefined) {
      index = classifications.length;
      ids.set(key, index);
      classifications.push(classification);
    }
    const row: Row = [c.id, index, c.statement, steps,
      c.openDefeaters, c.citedPmids, c.ongoingTrials, c.premises];
    if (c.supersededByCuts) row[8] = c.supersededByCuts;
    if (c.supersededOnly) row[9] = true;
    return row;
  });
  return { ...meta, classifications, rows };
}

export function unpackClaims({ classifications, rows, ...meta }: ClaimIndex): ApiClaims {
  const claims = rows.map(([id, index, statement, ledger, openDefeaters,
    citedPmids, ongoingTrials, premises, supersededByCuts, supersededOnly]): ApiClaim => {
    const [slice, cancer, kind, tier] = classifications[index];
    return {
      id, slice, cancer, kind, statement, tier,
      downgrades: ledger.map(([domain, steps, reason, status]) => ({ domain, steps, reason, ...(status ? { status } : {}) })),
      openDefeaters, citedPmids, ongoingTrials, premises,
      ...(supersededOnly ? { supersededOnly } : {}),
      ...(supersededByCuts ? { supersededByCuts } : {}),
    };
  });
  return { ...meta, claims };
}
