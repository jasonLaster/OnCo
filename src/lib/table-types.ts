import { graph } from "@/lib/graph";
import { type Kind } from "@/lib/kinds";
import { type Institution, type Target } from "@/lib/schema";
import { readPublicJson } from "@/lib/feed-meta";
import type { ResearchIndex } from "@/lib/research";
import openalex from "../../public/openalex/institutions.json";

export type TargetSchematicTarget = Pick<Target, "id" | "name" | "targetClass" | "tldr">;

export type CellObj = {
  text: string;
  v?: string | number;
  href?: string;
  ext?: boolean;
  sub?: string;
  chip?: string;
  mono?: boolean;
  muted?: boolean;
  strong?: boolean;
  title?: string;
  className?: string;
  avatar?: string;
  round?: boolean;
  bar?: number;
  bars?: number[];
};
export type Cell = string | number | boolean | null | undefined | CellObj | CellObj[];

export type StaticColumn = {
  key: string;
  label: string;
  filterable?: boolean;
  sortable?: boolean;
  numeric?: boolean;
  hide?: string;
  className?: string;
  tip?: string;
  order?: string[];
  optionLabels?: Record<string, string>;
};

export type StaticRow = { id: string } & Record<string, Cell>;

export type SortState = { key: string; dir: 1 | -1 };

export type LinkItem = { label: string; href: string; tip?: string };
export type LinkList = LinkItem[];
export type FacetLink = { facet: string; value: string; label?: string; tip?: string };
export type RichText = { text: string; marks: Array<{ s: number; e: number; label: string; tip: string; href: string }> };
export type YearRange = { first: number; last?: number; regions?: string[]; facet?: string };
export type CellValue = string | number | undefined | RichText | FacetLink | YearRange | Array<LinkItem | FacetLink>;

export type BrowserRow = {
  id: string;
  name: string;
  tldr: string;
  route: string;
  status?: string;
  molecule?: string;
  modality?: string;
  target?: TargetSchematicTarget;
  schematic?: { id: string; sections: string[] };
  term?: { category: string };
  cancerIcon?: string;
  sectionIcon?: string;
  facets: Record<string, string[]>;
  cols: Record<string, CellValue>;
  sortKeys?: Record<string, number>;
  tie?: number;
  sub?: string;
  logo?: string;
  round?: boolean;
  avatar?: "org" | "person";
  kind?: Kind;
};

export type FacetDef = { key: string; label: string; searchable?: boolean; width?: string; order?: string[]; normalise?: "phase" | "cancer" };
export type ColDef = {
  key: string;
  label: string;
  sortable?: boolean;
  hide?: string;
  className?: string;
  numeric?: boolean;
  chip?: boolean;
  tip?: string;
  valueTips?: Record<string, string>;
  facet?: string | null;
  cap?: number;
  plain?: boolean;
};
export type FacetCounts = Record<string, Array<[value: string, count: number]>>;

export type RankingRow = {
  key: string;
  name: string;
  sub?: string;
  href?: string;
  avatar?: string;
  members?: Array<{ id: string; name: string; href: string }>;
  openalexId?: string;
  openalexName?: string;
  works2024: number;
  works2025: number;
  cited2yr: number | null;
  works5: number | null;
  cited5: number | null;
  rank?: number;
};

export type StoryStep = { era: string; title: string; status: "historic" | "current" | "emerging" | "speculative" };

export type CatalystRef = { id: string; name: string; route: string; kind: string };
export type CatalystEvent = {
  id: string;
  date: string;
  kind: string;
  kindLabel: string;
  tone: string;
  title: string;
  note: string;
  confidence: "confirmed" | "expected";
  source?: string;
  companies: CatalystRef[];
  refs: CatalystRef[];
  past: boolean;
  origin: "calendar" | "catalyst";
};

export type BodyCancer = { id: string; name: string; tldr: string; route: string; products: number };
export type BodyTech = { id: string; name: string; tldr: string; route: string; status?: string };
export type BodyFamily = { cancers: number; trials: number; drugs: number; ideas: number; lead: string };

export type OpenAlexRow = { openalexId: string; openalexName: string; works2024: number; works2025: number; cited2024: number | null; cited2025: number | null; matchedBy: "override" | "search" };
export type OpenAlexFile = { fetched: string; subfield: number; subfieldName: string; source: string; license: string; note?: string; institutions: Record<string, OpenAlexRow> };
export const OPENALEX = openalex as OpenAlexFile;

export const readResearchIndex = () => readPublicJson<ResearchIndex>("openalex/research-index.json");

export type OutputRow = {
  institution: Institution;
  openalexId: string;
  openalexName: string;
  works2024: number;
  works2025: number;
  cited2yr: number | null;
  works5: number | null;
  cited5: number | null;
  rank?: number;
};

export function outputRows(): OutputRow[] {
  const g = graph();
  const research = readResearchIndex();
  const rows: OutputRow[] = [];
  for (const inst of g.kind("institution")) {
    const oa = OPENALEX.institutions[inst.id];
    const r = research?.institutions[inst.id];
    if (!oa && !r) continue;
    const works2024 = oa ? oa.works2024 : (r!.byYear["2024"] ?? 0);
    const works2025 = oa ? oa.works2025 : (r!.byYear["2025"] ?? 0);
    const cited2yr = oa && oa.cited2024 !== null && oa.cited2025 !== null ? oa.cited2024 + oa.cited2025 : null;
    rows.push({ institution: inst, openalexId: (oa ?? r!).openalexId, openalexName: (oa ?? r!).openalexName, works2024, works2025, cited2yr, works5: r ? r.works : null, cited5: r ? r.cited : null, rank: 0 });
  }
  rows.sort((a, b) => b.works2024 + b.works2025 - (a.works2024 + a.works2025) || (b.works5 ?? 0) - (a.works5 ?? 0));
  rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}

export type UniversityOutputRow = {
  university: string;
  institutions: Institution[];
  works2024: number;
  works2025: number;
  works: number;
  cited: number | null;
  works5: number | null;
  cited5: number | null;
  rank?: number;
};

export function universityOutputRows(): UniversityOutputRow[] {
  const rows = outputRows();
  const map = new Map<string, UniversityOutputRow>();
  const seen = new Map<string, Set<string>>();
  for (const r of rows) {
    const key = r.institution.university ?? r.institution.name;
    const row = map.get(key) ?? { university: key, institutions: [], works2024: 0, works2025: 0, works: 0, cited: null as number | null, works5: null as number | null, cited5: null as number | null, rank: 0 };
    const ids = seen.get(key) ?? new Set<string>();
    const dupe = ids.has(r.openalexId);
    ids.add(r.openalexId);
    seen.set(key, ids);
    row.institutions.push(r.institution);
    if (!dupe) {
      row.works2024 += r.works2024;
      row.works2025 += r.works2025;
      row.works += r.works2024 + r.works2025;
      if (r.cited2yr !== null) row.cited = (row.cited ?? 0) + r.cited2yr;
      if (r.works5 !== null) row.works5 = (row.works5 ?? 0) + r.works5;
      if (r.cited5 !== null) row.cited5 = (row.cited5 ?? 0) + r.cited5;
    }
    map.set(key, row);
  }
  const out = [...map.values()].sort((a, b) => b.works - a.works || (b.works5 ?? 0) - (a.works5 ?? 0));
  out.forEach((r, i) => (r.rank = i + 1));
  return out;
}
