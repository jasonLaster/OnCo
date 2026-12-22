/**
 * Derived read-only schema constant usage snapshot synced into `explorerStats.schemaCatalogJson`.
 *
 * The source of truth for every constant stays in TypeScript (`src/lib/`). This helper counts
 * how often each constant value is actually used across the live corpus so `/docs/schema/*` can
 * show live usage counts with zero extra Convex queries.
 */
import { DIMENSION_NAMES } from "../../../src/lib/reasoning/situation/dimensions";

export type SchemaCatalogSnapshot = {
  generatedAt: string;
  usage: {
    kinds: Record<string, number>;
    statuses: Record<string, number>;
    paperResultKinds: Record<string, number>;
    groupBases: Record<string, number>;
    timeOrigins: Record<string, number>;
    endpoints: Record<string, number>;
    claimKinds: Record<string, number>;
    inferences: Record<string, number>;
    transferKinds: Record<string, number>;
    defeaterKinds: Record<string, number>;
    defeaterStatuses: Record<string, number>;
    situationDimensions: Record<string, number>;
  };
  totals: {
    entities: number;
    paperResults: number;
    claims: number;
    bindings: number;
    cohorts: number;
    defeaters: number;
    decisionModels: number;
    backfillSidecars?: number;
    backfillProvenance?: number;
  };
};

function inc(map: Record<string, number>, key: unknown) {
  if (typeof key !== "string" || !key) return;
  map[key] = (map[key] ?? 0) + 1;
}

const DIMENSION_SET = new Set<string>(DIMENSION_NAMES);

function countSituation(map: Record<string, number>, sit: unknown) {
  if (!sit || typeof sit !== "object") return;
  if (Array.isArray(sit)) {
    for (const item of sit) countSituation(map, item);
    return;
  }
  for (const [k, v] of Object.entries(sit as Record<string, unknown>)) {
    if (DIMENSION_SET.has(k) && v !== undefined && v !== null) inc(map, k);
  }
}

export function buildSchemaCatalog(input: {
  entities: ReadonlyArray<{ kind?: string; status?: string }>;
  paperResults: ReadonlyArray<{ kind?: string; groupBasis?: string; timeOrigin?: string }>;
  claims: ReadonlyArray<{
    kind?: string;
    situation?: unknown;
    outcome?: { endpoint?: string };
    evidence?: ReadonlyArray<{ inference?: string }>;
    assumptions?: ReadonlyArray<{ kind?: string }>;
  }>;
  bindings: ReadonlyArray<{ endpoint?: string; population?: unknown }>;
  cohorts: ReadonlyArray<unknown>;
  defeaters: ReadonlyArray<{ kind?: string; status?: string }>;
  decisionModels: ReadonlyArray<unknown>;
  backfillSidecars?: number;
  backfillProvenance?: number;
  generatedAt?: string;
}): SchemaCatalogSnapshot {
  const kinds: Record<string, number> = {};
  const statuses: Record<string, number> = {};
  for (const e of input.entities) {
    inc(kinds, e.kind);
    inc(statuses, e.status);
  }

  const paperResultKinds: Record<string, number> = {};
  const groupBases: Record<string, number> = {};
  const timeOrigins: Record<string, number> = {};
  for (const r of input.paperResults) {
    inc(paperResultKinds, r.kind);
    inc(groupBases, r.groupBasis);
    inc(timeOrigins, r.timeOrigin);
  }

  const endpoints: Record<string, number> = {};
  const situationDimensions: Record<string, number> = {};
  for (const b of input.bindings) {
    inc(endpoints, b.endpoint);
    countSituation(situationDimensions, b.population);
  }

  const claimKinds: Record<string, number> = {};
  const inferences: Record<string, number> = {};
  const transferKinds: Record<string, number> = {};
  for (const c of input.claims) {
    inc(claimKinds, c.kind);
    inc(endpoints, c.outcome?.endpoint);
    countSituation(situationDimensions, c.situation);
    for (const ev of c.evidence ?? []) inc(inferences, ev.inference);
    for (const a of c.assumptions ?? []) inc(transferKinds, a.kind);
  }

  const defeaterKinds: Record<string, number> = {};
  const defeaterStatuses: Record<string, number> = {};
  for (const d of input.defeaters) {
    inc(defeaterKinds, d.kind);
    inc(defeaterStatuses, d.status);
  }

  return {
    generatedAt: input.generatedAt ?? new Date().toISOString(),
    usage: {
      kinds,
      statuses,
      paperResultKinds,
      groupBases,
      timeOrigins,
      endpoints,
      claimKinds,
      inferences,
      transferKinds,
      defeaterKinds,
      defeaterStatuses,
      situationDimensions,
    },
    totals: {
      entities: input.entities.length,
      paperResults: input.paperResults.length,
      claims: input.claims.length,
      bindings: input.bindings.length,
      cohorts: input.cohorts.length,
      defeaters: input.defeaters.length,
      decisionModels: input.decisionModels.length,
      ...(input.backfillSidecars !== undefined && { backfillSidecars: input.backfillSidecars }),
      ...(input.backfillProvenance !== undefined && { backfillProvenance: input.backfillProvenance }),
    },
  };
}
