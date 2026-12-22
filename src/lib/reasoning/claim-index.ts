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
export type ClaimIndex = Omit<ApiClaims, "claims"> & { byTrial: Record<string, number[]>; classifications: Classification[]; rows: Row[] };

export function packClaims({ claims, ...meta }: ApiClaims, trialsOf?: (id: string) => readonly string[]): ClaimIndex {
  const classifications: Classification[] = [];
  const ids = new Map<string, number>();
  // Row offsets keep trial links exact without repeating claim IDs or changing claims.json.
  const byTrial: Record<string, number[]> = Object.create(null);
  const rows = claims.map((c, offset): Row => {
    for (const trial of trialsOf?.(c.id) ?? []) (byTrial[trial] ??= []).push(offset);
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
  return { ...meta, byTrial, classifications, rows };
}

export function unpackClaims({ classifications, rows, byTrial, ...meta }: ClaimIndex): ApiClaims {
  void byTrial; // Search-only offsets are not part of the public claims.json object.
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
