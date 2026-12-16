import { makeFunctionReference } from "convex/server";

export type Json = string | number | boolean | null | Json[] | Fields;
export type Fields = { [field: string]: Json };
export type Slice = {
  id: string;
  title: string;
  claims: number;
  defeaters: number;
  openDefeaters?: number;
  bindings: number;
  cohorts: number;
  decisions: number;
  inputs: number;
  consumers: number;
};
type Counts = { kind: string; count: number }[];
export type Stats = {
  commit: string;
  syncedAt: string;
  editionSeq: number | null;
  editionManifestSha256: string | null;
  editionContentSha256: string | null;
  totalEntities: number;
  totalEdges: number;
  totalEvidenceRows: number;
  totalPaperResults: number;
  totalClaims: number;
  totalDefeaters: number;
  totalOpenDefeaters?: number | null;
  totalBindings: number;
  totalCohorts: number;
  totalDecisionModels: number;
  totalSlices: number;
  totalConflicts: number;
  conflictPapers: number;
  fullTextPapers: number;
  entityCounts: Counts;
  evidenceCounts: Counts;
  slices: Slice[];
};
export type Edition = {
  seq: number;
  manifestSha256: string;
  contentSha256: string;
  rows: number;
  bytes: number;
  parentSeq: number | null;
};
export type OverviewData = {
  stats: Stats | null;
  tip: { seq: number; inFlight: string | null; published: number | null };
  editions: Edition[];
};
export type Entity = {
  entityId: string;
  kind: string;
  name: string;
  tldr: string;
  pmid?: string;
  doi?: string;
  nctId?: string;
  year?: number;
  status?: string;
  phase?: string;
  paperType?: string;
  journal?: string;
  hasFullText: boolean;
  resultCount: number;
  conflictCount: number;
  edgeCount: number;
  tags: string[];
};
export type Edge = {
  toId: string;
  toKind: string;
  toName: string;
  toTldr?: string;
  direction: "out" | "in";
  relation: string;
};
export type Identity = { kind: string; key: string };
export type Row = Identity & { rev: string; group?: string | null; body: Fields | null };
export type HeadRow = Row & { ordinal?: number; seq: number };
export type Evidence = Row & {
  group: string | null;
  title: string;
  subtitle: string | null;
  hasConflict: boolean;
  conflictNote: string | null;
  resultKind: string | null;
  entityId: string | null;
};
export type EntityDetail = {
  entity: Entity;
  payload: Fields;
  edgesByKind: Record<string, Edge[]>;
  totalEdgesLoaded: number;
  linkedPmids: string[];
  paperResults: HeadRow[];
};
export type HistoryData = Identity & {
  head: {
    status: "live" | "retired";
    rev: string | null;
    seq: number;
    group: string | null;
    ordinal: number | null;
  } | null;
  body: Fields | null;
  revisions: {
    op: "put" | "retire";
    rev: string | null;
    bytes: number;
    createdSeq: number;
    supersededSeq: number | null;
    changeset: string;
    author: string;
  }[];
};
export type Sort = "name" | "results" | "conflicts";
type SearchArgs = { q?: string; kind?: string; limit?: number };

export const api = {
  overview: makeFunctionReference<"query", Record<string, never>, OverviewData>("explorer:overview"),
  searchEntities: makeFunctionReference<
    "query",
    SearchArgs & { hasFullText?: boolean; sort?: Sort },
    { items: Entity[]; mode: "browse" | "search" }
  >("explorer:searchEntities"),
  getEntity: makeFunctionReference<"query", { entityId: string }, EntityDetail | null>("explorer:getEntity"),
  getPaperResults: makeFunctionReference<
    "query",
    { pmid: string; onlyConflicts?: boolean; limit?: number },
    { pmid: string; paper: Entity | null; rows: HeadRow[] }
  >("explorer:getPaperResults"),
  searchEvidence: makeFunctionReference<
    "query",
    SearchArgs & { group?: string; hasConflict?: boolean },
    { items: Evidence[] }
  >("explorer:searchEvidence"),
  getSlice: makeFunctionReference<
    "query",
    { sliceId: string; kind?: string; limit?: number },
    { sliceId: string; sections: Record<string, HeadRow[]> }
  >("explorer:getSlice"),
  getRevisionHistory: makeFunctionReference<"query", Identity, HistoryData>("explorer:getRevisionHistory"),
};
