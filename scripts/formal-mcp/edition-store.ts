// Local pinned-edition reader for scripts/formal-mcp/.
// Zero hosted Convex reads, zero network calls, zero repo writes.
// Enforces strict purity on the 5 shared evidence tools so Arms 1, 2 and 3
// receive byte-for-byte identical evidence replies with zero graph leakage.
import { tokenize } from "../../packages/convex-mirror/convex/lib/entitySearch.js";
import { checkTrialFitAndSafety, getClinicalDossier } from "../../packages/convex-mirror/convex/lib/semiFormal.js";
import { editionDb, readEdition } from "../semiformal-mcp/edition-db";

/* eslint-disable @typescript-eslint/no-explicit-any -- edition JSON rows are untyped */
export type EditionRow = any;

export interface RawEditionData {
  seq: number;
  entities: EditionRow[];
  paperResults: Record<string, EditionRow[]>;
  graph: EditionRow;
}

/**
 * Graph-only keys that MUST NEVER appear in any shared evidence tool reply
 * (get_clinical_dossier, check_trial_fit_and_safety, search_entities, get_entity, get_paper_results).
 */
export const FORBIDDEN_EVIDENCE_KEYS = new Set([
  "openObjections",
  "defeater",
  "defeaters",
  "premises",
  "assumptions",
  "verify_argument",
  "citingClaims",
  "supersedes",
  "supersededBy",
  "cohort",
  "containedIn",
]);

/** Recursively strip graph-only keys from any JSON-serializable evidence payload. */
export function stripGraphFields<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripGraphFields(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_EVIDENCE_KEYS.has(k)) continue;
      out[k] = stripGraphFields(v);
    }
    return out as T;
  }
  return value;
}

export interface CorpusDefeaterRecord {
  id: string;
  kind: string;
  status: string;
  target: { claim?: string; result?: string; assumption?: string; defeater?: string };
  basis?: Record<string, unknown>;
  statement: string;
  slice: string;
}

export interface CorpusClaimRecord {
  id: string;
  statement: string;
  kind?: string;
  slice: string;
  situation?: Record<string, unknown>;
  intervention?: Array<string | Record<string, unknown>>;
  evidence?: EditionRow[];
  premises?: EditionRow[];
  assumptions?: EditionRow[];
  decisions?: string[];
  pmids: string[];
  resultIds: string[];
  openObjections: CorpusDefeaterRecord[];
  defeaters: CorpusDefeaterRecord[];
}

export interface SupersessionLink {
  olderResultId: string;
  olderPmid?: string;
  olderYear?: number;
  olderEndpoint?: string;
  olderPopulation?: string;
  olderQuote?: string;
  newerResultId: string;
  newerPmid?: string;
  newerYear?: number;
  newerEndpoint?: string;
  newerPopulation?: string;
  newerQuote?: string;
}

export interface IndexedPaperResult {
  pmid: string;
  row: EditionRow;
  year?: number;
}

export interface EditionStore {
  readonly seq: number;
  readonly db: ReturnType<typeof editionDb>;
  // Shared evidence tools (strictly pure, byte-for-byte identical in evidence-only & formal modes)
  getClinicalDossierPure: (args: Record<string, unknown>, today: string) => Promise<Record<string, unknown>>;
  checkTrialFitAndSafetyPure: (args: Record<string, unknown>) => Promise<Record<string, unknown>>;
  searchEntitiesPure: (args: { query: string; kind?: string; limit?: number }) => Record<string, unknown>[];
  getEntityPure: (args: { id: string }) => Record<string, unknown> | null;
  getPaperResultsPure: (args: { pmid: string; onlyConflicts?: boolean; include_provenance?: boolean }) => Record<string, unknown>;
  // Formal-mode corpus graph lookups
  getGraphClaims: (args: {
    claimId?: string;
    pmid?: string;
    resultId?: string;
    query?: string;
    cancer?: string;
    drug?: string;
    kind?: string;
    limit?: number;
  }) => {
    covered: boolean;
    note?: string;
    totalMatched: number;
    claims: CorpusClaimRecord[];
    openObjections: CorpusDefeaterRecord[];
  };
  getSupersession: (args: {
    pmid?: string;
    resultId?: string;
    pmids?: string[];
    resultIds?: string[];
  }) => {
    covered: boolean;
    note?: string;
    links: SupersessionLink[];
  };
  // Internal lookup helpers for verifier
  getPaperResultById: (resultId: string) => IndexedPaperResult | undefined;
  getPaperResultsForPmid: (pmid: string) => EditionRow[];
  getSupersessionForResult: (resultId: string) => SupersessionLink[];
  getCorpusClaimById: (claimId: string) => CorpusClaimRecord | undefined;
  getCorpusDefeatersForClaim: (claimId: string) => CorpusDefeaterRecord[];
  getCorpusDefeatersForResult: (resultId: string) => CorpusDefeaterRecord[];
  getCorpusDefeatersForPmid: (pmid: string) => CorpusDefeaterRecord[];
}

function clip(s: unknown, n: number): string {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "…" : t;
}

function interventionText(item: unknown): string {
  if (typeof item === "string") return item;
  if (item && typeof item === "object") {
    const obj = item as Record<string, unknown>;
    return [obj.id, obj.name, obj.drug, obj.label, obj.kind]
      .filter((v): v is string => typeof v === "string" && v.length > 0)
      .join(" ");
  }
  return "";
}

export function createEditionStoreFromData(data: RawEditionData): EditionStore {
  const { seq, entities, paperResults, graph } = data;
  const db = editionDb({ entities, paperResults, graph });

  // Pure DB adapter for getClinicalDossier: returns empty objections so no graph data ever enters
  const pureDb = {
    ...db,
    objections: async () => [],
  };

  // Entity indexes
  const entityById = new Map<string, EditionRow>();
  const entityByPmid = new Map<string, EditionRow>();
  const entityByNct = new Map<string, EditionRow>();
  const paperYearByPmid = new Map<string, number>();

  for (const e of entities) {
    if (e.id) entityById.set(String(e.id), e);
    if (e.pmid) {
      entityByPmid.set(String(e.pmid), e);
      if (typeof e.year === "number") paperYearByPmid.set(String(e.pmid), e.year);
    }
    if (e.nct) entityByNct.set(String(e.nct).toUpperCase(), e);
  }

  // Paper result indexes & supersession edges
  const resultById = new Map<string, IndexedPaperResult>();
  const supersededByMap = new Map<string, Set<string>>(); // olderId -> Set<newerId>
  const supersedesMap = new Map<string, Set<string>>(); // newerId -> Set<olderId>

  for (const [pmid, rows] of Object.entries(paperResults)) {
    const year = paperYearByPmid.get(pmid);
    for (const row of rows ?? []) {
      if (row.id) {
        resultById.set(String(row.id), { pmid, row, year });
      }
    }
  }

  const addSupEdge = (newerId: string, olderId: string) => {
    if (!newerId || !olderId || newerId === olderId) return;
    if (!supersededByMap.has(olderId)) supersededByMap.set(olderId, new Set());
    supersededByMap.get(olderId)!.add(newerId);
    if (!supersedesMap.has(newerId)) supersedesMap.set(newerId, new Set());
    supersedesMap.get(newerId)!.add(olderId);
  };

  for (const rows of Object.values(paperResults)) {
    for (const row of rows ?? []) {
      if (!row.id) continue;
      const id = String(row.id);
      const sups = Array.isArray(row.supersedes) ? row.supersedes : row.supersedes ? [row.supersedes] : [];
      for (const older of sups) addSupEdge(id, String(older));
      const supBy = Array.isArray(row.supersededBy) ? row.supersededBy : row.supersededBy ? [row.supersededBy] : [];
      for (const newer of supBy) addSupEdge(String(newer), id);
    }
  }

  // Graph claim & defeater indexes (formal mode only)
  const claimsById = new Map<string, CorpusClaimRecord>();
  const allClaims: CorpusClaimRecord[] = [];
  const defeatersByClaim = new Map<string, CorpusDefeaterRecord[]>();
  const defeatersByResult = new Map<string, CorpusDefeaterRecord[]>();
  const defeatersByPmid = new Map<string, CorpusDefeaterRecord[]>();
  const claimsByPmid = new Map<string, Set<string>>();
  const claimsByResult = new Map<string, Set<string>>();

  const pushUniqueDefeater = (map: Map<string, CorpusDefeaterRecord[]>, key: string, rec: CorpusDefeaterRecord) => {
    const existing = map.get(key) ?? [];
    if (!existing.some((x) => x.id === rec.id)) {
      map.set(key, [...existing, rec]);
    }
  };

  const slices: [string, EditionRow][] = Array.isArray(graph?.slices) ? graph.slices : [];
  const decisionByClaim = new Map<string, Set<string>>();

  // Pass 1: index all defeaters and decisions across ALL slices first so cross-slice
  // defeaters (e.g. a defeater in nsclc-stage3 targeting a claim in nsclc-resected)
  // are attached to their target claims during Pass 2.
  for (const [sliceName, slice] of slices) {
    for (const d of slice?.defeaters ?? []) {
      const rec: CorpusDefeaterRecord = {
        id: String(d.id),
        kind: String(d.kind ?? "undercutting"),
        status: String(d.status ?? "open"),
        target: d.target ?? {},
        ...(d.basis ? { basis: d.basis } : {}),
        statement: String(d.statement ?? ""),
        slice: sliceName,
      };
      if (rec.target.claim) {
        pushUniqueDefeater(defeatersByClaim, String(rec.target.claim), rec);
      }
      if (rec.target.result) {
        const rid = String(rec.target.result);
        pushUniqueDefeater(defeatersByResult, rid, rec);
        const pmid = resultById.get(rid)?.pmid;
        if (pmid) {
          pushUniqueDefeater(defeatersByPmid, pmid, rec);
        }
      }
    }

    for (const dec of slice?.decisions ?? []) {
      const decId = String(dec.id ?? dec.modelId ?? "");
      if (!decId) continue;
      for (const opt of dec.options ?? []) {
        for (const cid of [...(opt.supports ?? []), ...(opt.opposes ?? [])]) {
          const s = decisionByClaim.get(String(cid)) ?? new Set<string>();
          s.add(decId);
          decisionByClaim.set(String(cid), s);
        }
      }
    }
  }

  // Pass 2: index all claims with complete cross-slice defeaters (both claim-targeted and result-targeted).
  for (const [sliceName, slice] of slices) {
    for (const c of slice?.claims ?? []) {
      const cid = String(c.id);
      const pmids = new Set<string>();
      const resultIds = new Set<string>();
      for (const ev of Array.isArray(c.evidence) ? c.evidence : []) {
        if (ev?.result) {
          const rid = String(ev.result);
          resultIds.add(rid);
          const pmid = resultById.get(rid)?.pmid;
          if (pmid) pmids.add(pmid);
        }
        if (ev?.pmid) pmids.add(String(ev.pmid));
      }

      const attachedDefeaters: CorpusDefeaterRecord[] = [];
      const seenAttached = new Set<string>();
      const addAttached = (d: CorpusDefeaterRecord) => {
        if (!seenAttached.has(d.id)) {
          seenAttached.add(d.id);
          attachedDefeaters.push(d);
        }
      };
      for (const d of defeatersByClaim.get(cid) ?? []) addAttached(d);
      for (const rid of resultIds) {
        for (const d of defeatersByResult.get(rid) ?? []) addAttached(d);
      }
      const openObjections = attachedDefeaters.filter((d) => d.status !== "resolved");

      const rec: CorpusClaimRecord = {
        id: cid,
        statement: String(c.statement ?? ""),
        ...(c.kind ? { kind: String(c.kind) } : {}),
        slice: sliceName,
        ...(c.situation ? { situation: c.situation } : {}),
        ...(Array.isArray(c.intervention) ? { intervention: c.intervention } : {}),
        ...(Array.isArray(c.evidence) ? { evidence: c.evidence } : {}),
        ...(Array.isArray(c.premises) ? { premises: c.premises } : {}),
        ...(Array.isArray(c.assumptions) ? { assumptions: c.assumptions } : {}),
        ...(decisionByClaim.has(cid) ? { decisions: [...decisionByClaim.get(cid)!] } : {}),
        pmids: [...pmids],
        resultIds: [...resultIds],
        openObjections,
        defeaters: attachedDefeaters,
      };

      claimsById.set(cid, rec);
      allClaims.push(rec);

      for (const p of pmids) {
        if (!claimsByPmid.has(p)) claimsByPmid.set(p, new Set());
        claimsByPmid.get(p)!.add(cid);
        for (const d of attachedDefeaters) {
          pushUniqueDefeater(defeatersByPmid, p, d);
        }
      }
      for (const r of resultIds) {
        if (!claimsByResult.has(r)) claimsByResult.set(r, new Set());
        claimsByResult.get(r)!.add(cid);
      }
    }
  }

  function collectDefeatersForResult(resultId: string): CorpusDefeaterRecord[] {
    const out: CorpusDefeaterRecord[] = [];
    const seen = new Set<string>();
    for (const d of defeatersByResult.get(resultId) ?? []) {
      if (!seen.has(d.id)) {
        seen.add(d.id);
        out.push(d);
      }
    }
    for (const cid of claimsByResult.get(resultId) ?? []) {
      for (const d of defeatersByClaim.get(cid) ?? []) {
        if (!seen.has(d.id)) {
          seen.add(d.id);
          out.push(d);
        }
      }
    }
    return out;
  }

  function collectDefeatersForClaim(claimId: string): CorpusDefeaterRecord[] {
    const out: CorpusDefeaterRecord[] = [];
    const seen = new Set<string>();
    const add = (d: CorpusDefeaterRecord) => {
      if (!seen.has(d.id)) {
        seen.add(d.id);
        out.push(d);
      }
    };
    for (const d of defeatersByClaim.get(claimId) ?? []) add(d);
    for (const rid of claimsById.get(claimId)?.resultIds ?? []) {
      for (const d of collectDefeatersForResult(rid)) add(d);
    }
    return out;
  }

  function makeSupLink(olderId: string, newerId: string): SupersessionLink {
    const older = resultById.get(olderId);
    const newer = resultById.get(newerId);
    return {
      olderResultId: olderId,
      ...(older?.pmid ? { olderPmid: older.pmid } : {}),
      ...(older?.year !== undefined ? { olderYear: older.year } : {}),
      ...(older?.row?.endpoint ? { olderEndpoint: String(older.row.endpoint) } : {}),
      ...(older?.row?.population ? { olderPopulation: clip(older.row.population, 200) } : {}),
      ...(older?.row?.source?.text ? { olderQuote: clip(older.row.source.text, 240) } : {}),
      newerResultId: newerId,
      ...(newer?.pmid ? { newerPmid: newer.pmid } : {}),
      ...(newer?.year !== undefined ? { newerYear: newer.year } : {}),
      ...(newer?.row?.endpoint ? { newerEndpoint: String(newer.row.endpoint) } : {}),
      ...(newer?.row?.population ? { newerPopulation: clip(newer.row.population, 200) } : {}),
      ...(newer?.row?.source?.text ? { newerQuote: clip(newer.row.source.text, 240) } : {}),
    };
  }

  return {
    seq,
    db,

    async getClinicalDossierPure(args, today) {
      const raw = await getClinicalDossier(pureDb, args, today);
      return stripGraphFields(raw) as Record<string, unknown>;
    },

    async checkTrialFitAndSafetyPure(args) {
      const raw = await checkTrialFitAndSafety(pureDb, args);
      return stripGraphFields(raw) as Record<string, unknown>;
    },

    searchEntitiesPure({ query, kind, limit = 10 }) {
      const q = String(query ?? "").trim();
      const qLower = q.toLowerCase();
      const qUpper = q.toUpperCase();
      const tokens = tokenize(q);
      const pool = kind ? entities.filter((e) => e.kind === kind) : entities;

      const scored: { e: EditionRow; score: number }[] = [];
      for (const e of pool) {
        let score = 0;
        if (String(e.id ?? "").toLowerCase() === qLower) score += 100;
        if (e.pmid && String(e.pmid) === q) score += 100;
        if (e.nct && String(e.nct).toUpperCase() === qUpper) score += 100;
        if (String(e.name ?? "").toLowerCase() === qLower) score += 80;
        const hay = [e.id, e.name, e.brand, ...(e.aka ?? []), e.pmid, e.nct, e.tldr]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (qLower && hay.includes(qLower)) score += 30;
        if (tokens.length > 0) {
          const hayTokens = new Set(tokenize(hay));
          let hits = 0;
          for (const t of tokens) if (hayTokens.has(t)) hits++;
          if (hits > 0) score += (hits / tokens.length) * 20;
        }
        if (score > 0) scored.push({ e, score });
      }
      scored.sort((a, b) => b.score - a.score || String(a.e.id ?? "").localeCompare(String(b.e.id ?? "")));
      return scored.slice(0, limit).map(({ e }) =>
        stripGraphFields({
          id: e.id,
          kind: e.kind,
          name: e.name,
          ...(e.pmid ? { pmid: e.pmid } : {}),
          ...(e.nct ? { nct: e.nct } : {}),
          ...(e.year ? { year: e.year } : {}),
          ...(e.tldr ? { tldr: clip(e.tldr, 300) } : {}),
        }),
      );
    },

    getEntityPure({ id }) {
      const key = String(id ?? "").trim();
      const found =
        entityById.get(key) ??
        entityByPmid.get(key) ??
        entityByNct.get(key.toUpperCase()) ??
        null;
      if (!found) return null;
      return stripGraphFields(found) as Record<string, unknown>;
    },

    getPaperResultsPure({ pmid, onlyConflicts }) {
      const key = String(pmid ?? "").trim();
      const rows = paperResults[key] ?? [];
      const filtered = onlyConflicts ? rows.filter((r) => Boolean(r.sourceConflict)) : rows;
      return stripGraphFields({
        pmid: key,
        totalRows: rows.length,
        returnedRows: filtered.length,
        rows: filtered,
      }) as Record<string, unknown>;
    },

    getGraphClaims({ claimId, pmid, resultId, query, cancer, drug, kind, limit = 10 }) {
      let candidates: CorpusClaimRecord[] = [];
      if (claimId) {
        const c = claimsById.get(claimId);
        if (c) candidates = [c];
      } else if (resultId) {
        const ids = claimsByResult.get(resultId);
        if (ids) candidates = [...ids].map((id) => claimsById.get(id)!).filter(Boolean);
      } else if (pmid) {
        const ids = claimsByPmid.get(pmid);
        if (ids) candidates = [...ids].map((id) => claimsById.get(id)!).filter(Boolean);
      } else {
        candidates = allClaims;
      }

      if (cancer) {
        const cLower = cancer.toLowerCase();
        candidates = candidates.filter((c) => String(c.situation?.cancer ?? "").toLowerCase().includes(cLower));
      }
      if (drug) {
        const dLower = drug.toLowerCase();
        candidates = candidates.filter(
          (c) =>
            (c.intervention ?? []).some((i) => interventionText(i).toLowerCase().includes(dLower)) ||
            c.statement.toLowerCase().includes(dLower),
        );
      }
      if (kind) {
        candidates = candidates.filter((c) => c.kind === kind);
      }
      if (query) {
        const tokens = tokenize(query);
        candidates = candidates
          .map((c) => {
            const hay = [c.id, c.statement, c.slice, ...(c.intervention ?? []).map(interventionText), ...c.pmids]
              .join(" ")
              .toLowerCase();
            const hits = tokens.filter((t) => hay.includes(t)).length;
            return { c, hits };
          })
          .filter((x) => x.hits > 0)
          .sort((a, b) => b.hits - a.hits)
          .map((x) => x.c);
      }

      // Also gather direct claim/result/pmid defeaters (including cross-slice & claim-linked result defeaters)
      // so get_graph_claims surfaces 100% of the limits verify_argument_graph enforces.
      const directObjections: CorpusDefeaterRecord[] = [];
      const seenDef = new Set<string>();
      const pushDef = (d: CorpusDefeaterRecord) => {
        if (d.status !== "resolved" && !seenDef.has(d.id)) {
          seenDef.add(d.id);
          directObjections.push(d);
        }
      };
      for (const c of candidates.slice(0, limit)) {
        for (const d of c.openObjections) pushDef(d);
      }
      if (claimId) {
        for (const d of collectDefeatersForClaim(claimId)) pushDef(d);
      }
      if (resultId) {
        for (const d of collectDefeatersForResult(resultId)) pushDef(d);
      }
      if (pmid) {
        for (const d of defeatersByPmid.get(pmid) ?? []) pushDef(d);
        for (const row of paperResults[pmid] ?? []) {
          if (row.id) {
            for (const d of collectDefeatersForResult(String(row.id))) pushDef(d);
          }
        }
      }

      const slice = candidates.slice(0, limit);
      const covered = slice.length > 0 || directObjections.length > 0;
      return {
        covered,
        ...(!covered ? { note: "not covered" } : {}),
        totalMatched: candidates.length,
        claims: slice,
        openObjections: directObjections,
      };
    },

    getSupersession({ pmid, resultId, pmids, resultIds }) {
      const targetResultIds = new Set<string>();
      if (resultId) targetResultIds.add(resultId);
      for (const rid of resultIds ?? []) targetResultIds.add(rid);
      const allPmids = [...(pmid ? [pmid] : []), ...(pmids ?? [])];
      for (const p of allPmids) {
        for (const row of paperResults[p] ?? []) {
          if (row.id) targetResultIds.add(String(row.id));
        }
      }

      const links: SupersessionLink[] = [];
      const seen = new Set<string>();
      const addLink = (older: string, newer: string) => {
        const key = `${older}->${newer}`;
        if (seen.has(key)) return;
        seen.add(key);
        links.push(makeSupLink(older, newer));
      };

      for (const rid of targetResultIds) {
        for (const newer of supersededByMap.get(rid) ?? []) addLink(rid, newer);
        for (const older of supersedesMap.get(rid) ?? []) addLink(older, rid);
      }

      const covered = links.length > 0;
      return {
        covered,
        ...(!covered ? { note: "not covered" } : {}),
        links,
      };
    },

    getPaperResultById(resultId) {
      return resultById.get(resultId);
    },

    getPaperResultsForPmid(pmid) {
      return paperResults[pmid] ?? [];
    },

    getSupersessionForResult(resultId) {
      const links: SupersessionLink[] = [];
      for (const newer of supersededByMap.get(resultId) ?? []) {
        links.push(makeSupLink(resultId, newer));
      }
      return links;
    },

    getCorpusClaimById(claimId) {
      return claimsById.get(claimId);
    },

    getCorpusDefeatersForClaim(claimId) {
      return collectDefeatersForClaim(claimId);
    },

    getCorpusDefeatersForResult(resultId) {
      return collectDefeatersForResult(resultId);
    },

    getCorpusDefeatersForPmid(pmid) {
      return defeatersByPmid.get(pmid) ?? [];
    },
  };
}

export function loadLocalEditionStore(repoRoot: string): EditionStore {
  const data = readEdition(repoRoot);
  return createEditionStoreFromData(data);
}
