import type {
  ClaimEvidenceItem,
  ClaimFacets,
  ClaimRow,
  ClaimSearchArgs,
  ClaimSort,
  FacetOption,
  Fields,
} from "../api";
import { bridgeSummary, drugRoles, humanize, mergeSettings, openDefeaters } from "../claimView";
import { estimateParts, label, object, percentOf, printedNumber, text } from "../format";
import { kindFromSlug } from "./entityModel";

export type EvidenceView = "home" | "claims" | "decisions" | "graph" | "entities" | "docs" | "blog";
export type FocusMode = "all" | "decisions" | "contested" | "safety" | "transfer";
export type InspectorTab = "evidence" | "reasoning" | "article" | "context";
export type StandingTone = "supported" | "contested" | "conditional" | "neutral";

export interface EvidenceRoute {
  view: EvidenceView;
  sliceId: string;
  entityKind?: string;
  entityId?: string;
  docSlug?: string;
  blogSlug?: string;
}

export function parseEvidencePath(pathname: string): EvidenceRoute {
  const clean = pathname.replace(/\/+$/, "");
  if (!clean) {
    return { view: "home", sliceId: "" };
  }
  if (clean === "/docs" || clean.startsWith("/docs/")) {
    const rest = clean.replace(/^\/docs\/?/, "");
    return { view: "docs", sliceId: "", docSlug: rest ? decodeURIComponent(rest) : "" };
  }
  if (clean === "/blog" || clean.startsWith("/blog/")) {
    const rest = clean.replace(/^\/blog\/?/, "");
    return { view: "blog", sliceId: "", blogSlug: rest ? decodeURIComponent(rest) : "" };
  }
  if (clean === "/claims" || clean.startsWith("/claims/")) {
    return { view: "claims", sliceId: "" };
  }
  if (clean === "/decisions" || clean.startsWith("/decisions/")) {
    const rest = clean.replace(/^\/decisions\/?/, "");
    return { view: "decisions", sliceId: rest ? decodeURIComponent(rest) : "" };
  }
  if (clean === "/graph" || clean.startsWith("/graph/")) {
    const rest = clean.replace(/^\/graph\/?/, "");
    return { view: "graph", sliceId: rest ? decodeURIComponent(rest) : "" };
  }
  if (clean === "/entities" || clean.startsWith("/entities/")) {
    const rest = clean.replace(/^\/entities\/?/, "");
    if (!rest) return { view: "entities", sliceId: "", entityKind: "", entityId: "" };
    const [seg1 = "", ...tail] = rest.split("/");
    const seg2 = tail.length ? decodeURIComponent(tail.join("/")) : "";
    if (seg1 === "id" && seg2) {
      return { view: "entities", sliceId: "", entityKind: "", entityId: seg2 };
    }
    const kind = kindFromSlug(decodeURIComponent(seg1));
    if (kind) {
      return { view: "entities", sliceId: "", entityKind: kind, entityId: seg2 };
    }
    return { view: "entities", sliceId: "", entityKind: "", entityId: decodeURIComponent(rest) };
  }
  const rest = clean.replace(/^\/evidence\/?/, "");
  if (!rest) return { view: "claims", sliceId: "" };
  const [head = "", ...tail] = rest.split("/");
  const sliceId = tail.length ? decodeURIComponent(tail.join("/")) : "";
  if (head === "decisions") return { view: "decisions", sliceId };
  if (head === "graph") return { view: "graph", sliceId };
  if (head === "entities") {
    const [sub1 = "", ...subTail] = tail;
    const sub2 = subTail.length ? decodeURIComponent(subTail.join("/")) : "";
    if (sub1 === "id" && sub2) return { view: "entities", sliceId: "", entityKind: "", entityId: sub2 };
    const kind = sub1 ? kindFromSlug(decodeURIComponent(sub1)) : "";
    if (kind) return { view: "entities", sliceId: "", entityKind: kind, entityId: sub2 };
    return { view: "entities", sliceId: "", entityKind: "", entityId: sub1 ? decodeURIComponent(tail.join("/")) : "" };
  }
  return { view: "claims", sliceId: "" };
}

export function buildEvidencePath(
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
            ? `/docs${sliceId ? "/" + encodeURIComponent(sliceId) : ""}`
            : `/${view}${sliceId ? "/" + encodeURIComponent(sliceId) : ""}`;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) q.set(k, v);
  }
  const qs = q.toString();
  return qs ? `${base}?${qs}` : base;
}

export const EVIDENCE_PAGE_SIZE = 40;

export const FOCUS_MODES: readonly { id: FocusMode; label: string }[] = [
  { id: "all", label: "All" },
  { id: "decisions", label: "In decisions" },
  { id: "contested", label: "Contested" },
  { id: "safety", label: "Safety" },
  { id: "transfer", label: "Transfer" },
];

export interface EvidenceQueryState {
  q: string;
  cancer: string;
  setting: string;
  claimKind: string;
  focus: FocusMode;
  drug: string;
  target: string;
  endpoint: string;
  subtype: string;
  stage: string;
  sliceId: string;
  sort?: ClaimSort;
  offset: number;
  claim: string;
  claimId: string;
  tab: InspectorTab;
  full: boolean;
  article: string;
  passage: string;
}

const VALID_FOCUS = new Set<string>(FOCUS_MODES.map(m => m.id));
const VALID_TABS = new Set<string>(["evidence", "reasoning", "article", "context"]);

export function parseEvidenceParams(params: URLSearchParams): EvidenceQueryState {
  const focusRaw = params.get("focus") ?? "";
  const focus: FocusMode = VALID_FOCUS.has(focusRaw) ? (focusRaw as FocusMode) : "all";
  const tabRaw = params.get("tab") ?? "";
  const tab: InspectorTab = VALID_TABS.has(tabRaw) ? (tabRaw as InspectorTab) : "evidence";
  const sortRaw = params.get("sort");
  const sort: ClaimSort | undefined =
    sortRaw === "priority" || sortRaw === "relevance" || sortRaw === "newest" ? sortRaw : undefined;
  const offsetRaw = Number(params.get("offset") ?? "0");
  const offset = Number.isFinite(offsetRaw) && offsetRaw > 0 ? Math.floor(offsetRaw) : 0;

  return {
    q: params.get("q") ?? "",
    cancer: params.get("cancer") ?? "",
    setting: params.get("setting") ?? "",
    claimKind: params.get("claimKind") ?? "",
    focus,
    drug: params.get("drug") ?? "",
    target: params.get("target") ?? "",
    endpoint: params.get("endpoint") ?? "",
    subtype: params.get("subtype") ?? "",
    stage: params.get("stage") ?? "",
    sliceId: params.get("sliceId") ?? "",
    sort,
    offset,
    claim: params.get("claim") ?? params.get("claimKey") ?? "",
    claimId: params.get("claimId") ?? "",
    tab,
    full: params.get("mode") === "full",
    article: params.get("article") ?? "",
    passage: params.get("passage") ?? "",
  };
}

export function buildEvidenceUrl(
  current: URLSearchParams,
  changes: Record<string, string | undefined>,
): string {
  const next = new URLSearchParams(current);
  if ("claim" in changes) next.delete("claimKey");
  for (const [key, value] of Object.entries(changes)) {
    if (!value) next.delete(key);
    else next.set(key, value);
  }
  const qs = next.toString();
  return qs ? "/claims?" + qs : "/claims";
}

export function searchArgsFromState(state: EvidenceQueryState): ClaimSearchArgs {
  const args: ClaimSearchArgs = {
    q: state.q.trim() || undefined,
    cancer: state.cancer || undefined,
    setting: state.setting || undefined,
    claimKind: state.claimKind || undefined,
    drug: state.drug || undefined,
    target: state.target || undefined,
    endpoint: state.endpoint || undefined,
    subtype: state.subtype || undefined,
    stage: state.stage || undefined,
    sliceId: state.sliceId || undefined,
    sort: state.sort,
    offset: state.offset || undefined,
    limit: EVIDENCE_PAGE_SIZE,
  };
  if (state.focus === "decisions") args.inDecision = true;
  else if (state.focus === "contested") args.hasConflict = true;
  else if (state.focus === "safety") args.signal = "safety";
  else if (state.focus === "transfer") args.claimKind = state.claimKind || "translation";
  return args;
}

export function optionLabel(options: readonly FacetOption[] | undefined, value: string): string {
  return options?.find(o => o.value === value)?.label ?? humanize(value);
}

export function hasSecondaryFilters(state: EvidenceQueryState): boolean {
  return Boolean(
    state.drug || state.target || state.endpoint || state.subtype || state.stage || state.sliceId || state.sort,
  );
}

export function activeExtraFilterCount(state: EvidenceQueryState): number {
  return [state.drug, state.target, state.endpoint, state.subtype, state.stage, state.sliceId].filter(Boolean).length;
}

export function countDistinctStudies(items: ClaimEvidenceItem[]): number {
  const ids = new Set<string>();
  for (let i = 0; i < items.length; i++) {
    const e = items[i]!;
    ids.add(e.paperId || e.pmid || e.quoteLabel || e.resultId || String(i));
  }
  return ids.size;
}

export interface ClaimStanding {
  tone: StandingTone;
  label: string;
  detail: string;
  substantiveDefeaters: number;
  singleArm: boolean;
  hasConflict: boolean;
  studyCount: number;
}

export function claimStanding(row: ClaimRow): ClaimStanding {
  const { substantive, singleArm } = openDefeaters(row);
  const hasConflict = Boolean(row.hasConflict || row.evidenceItems.some(e => e.hasConflict));
  const typed = row.assumptions?.length ? bridgeSummary(row.assumptions) : null;
  const studyCount = countDistinctStudies(row.evidenceItems);
  const premiseCount = row.premises?.length ?? 0;

  const baseCount =
    studyCount > 0
      ? `${studyCount} ${studyCount === 1 ? "study" : "studies"}`
      : premiseCount > 0
        ? `${premiseCount} ${premiseCount === 1 ? "premise" : "premises"}`
        : row.claimKind === "absence"
          ? "Registry search"
          : "No linked study";

  if (hasConflict) {
    return {
      tone: "contested",
      label: "Source conflict",
      detail:
        substantive > 0
          ? `${substantive} open ${substantive === 1 ? "objection" : "objections"}`
          : baseCount,
      substantiveDefeaters: substantive,
      singleArm,
      hasConflict,
      studyCount,
    };
  }
  if (substantive > 0) {
    return {
      tone: "contested",
      label: `${substantive} open ${substantive === 1 ? "objection" : "objections"}`,
      detail: baseCount,
      substantiveDefeaters: substantive,
      singleArm,
      hasConflict,
      studyCount,
    };
  }
  if (typed?.status === "contested") {
    return {
      tone: "contested",
      label: "Contested transfer",
      detail: `${typed.total} ${typed.total === 1 ? "assumption" : "assumptions"}`,
      substantiveDefeaters: substantive,
      singleArm,
      hasConflict,
      studyCount,
    };
  }
  if (typed) {
    return {
      tone: "conditional",
      label: "Conditional",
      detail: `${typed.total} typed ${typed.total === 1 ? "assumption" : "assumptions"}`,
      substantiveDefeaters: substantive,
      singleArm,
      hasConflict,
      studyCount,
    };
  }
  if (row.isExtrapolated) {
    return {
      tone: "conditional",
      label: "Extrapolated",
      detail: baseCount,
      substantiveDefeaters: substantive,
      singleArm,
      hasConflict,
      studyCount,
    };
  }
  if (singleArm) {
    return {
      tone: "neutral",
      label: "Single-arm",
      detail: baseCount,
      substantiveDefeaters: substantive,
      singleArm,
      hasConflict,
      studyCount,
    };
  }
  if (row.claimKind === "absence") {
    return {
      tone: "neutral",
      label: "No direct trial",
      detail: baseCount,
      substantiveDefeaters: substantive,
      singleArm,
      hasConflict,
      studyCount,
    };
  }
  return {
    tone: "supported",
    label: "Direct evidence",
    detail: baseCount,
    substantiveDefeaters: substantive,
    singleArm,
    hasConflict,
    studyCount,
  };
}

/** Concise 3-part overline for a ledger row: Cancer · Primary Setting · Claim Kind. */
export function claimOverline(row: ClaimRow, facets?: ClaimFacets | null): string[] {
  const parts: string[] = [];
  if (row.cancer) parts.push(optionLabel(facets?.cancers, row.cancer));
  const settings = mergeSettings(row.settings);
  if (settings[0]) parts.push(optionLabel(facets?.settings, settings[0]));
  else if (row.subtypes[0]) parts.push(optionLabel(facets?.subtypes, row.subtypes[0]));
  if (row.claimKind) parts.push(label(row.claimKind));
  return parts;
}

/** Single sharpest headline figure for a ledger row, never a wall of text. */
export function headlineFigure(row: ClaimRow): string {
  const primary = row.evidenceItems.find(e => e.body) ?? row.evidenceItems[0];
  if (!primary?.body) {
    const comp = row.compositions?.[0];
    if (comp && Number.isFinite(comp.centralPercent)) {
      return `Composed ${comp.centralPercent.toFixed(1)}%`;
    }
    return "";
  }
  if (primary.body.kind === "adverse-event-table") {
    const events = Array.isArray(primary.body.events) ? primary.body.events.length : 0;
    const attr = text(primary.body.attribution);
    return [attr ? humanize(attr) : "Safety table", events ? `${events} terms` : ""].filter(Boolean).join(" · ");
  }
  const { value } = estimateParts(primary.body);
  if (!value) return "";
  const singleLine = value.replace(/\s+/g, " ").trim();
  return singleLine.length > 92 ? singleLine.slice(0, 89).trimEnd() + "…" : singleLine;
}

/** Primary study attribution for a ledger row. */
export function primaryStudyCaption(row: ClaimRow): string {
  const primary = row.evidenceItems[0];
  const title = row.paperTitle || primary?.paperTitle;
  const year = row.paperYear || primary?.paperYear;
  const pmid = row.pmid || primary?.pmid;
  if (title) {
    const short = title.length > 74 ? title.slice(0, 71).trimEnd() + "…" : title;
    return year ? `${short} (${year})` : short;
  }
  if (pmid) return `PMID ${pmid}`;
  if (primary?.quoteLabel) return primary.quoteLabel;
  if (row.premises?.length) {
    return `Synthesised from ${row.premises.length} ${row.premises.length === 1 ? "premise" : "premises"}`;
  }
  return "";
}

export interface SubgroupProvenance {
  definition: string;
  basis?: string;
  prespecified?: boolean;
  formedAt?: string;
  containedIn?: string;
}

export function extractSubgroup(body: Fields | null | undefined): SubgroupProvenance | null {
  if (!body || !body.subgroup) return null;
  if (typeof body.subgroup === "string") return { definition: body.subgroup };
  const s = object(body.subgroup);
  const definition = text(s.definition);
  if (!definition) return null;
  return {
    definition,
    basis: text(s.basis) || undefined,
    prespecified: typeof s.prespecified === "boolean" ? s.prespecified : undefined,
    formedAt: text(s.formedAt) || undefined,
    containedIn: text(s.containedIn) || undefined,
  };
}

export interface ParsedSafetyTable {
  attribution?: string;
  leadingTo?: string;
  gradingSystem?: string;
  groups: { group: string; denominator?: number }[];
  rows: {
    term: string;
    grade: string;
    cells: Record<string, string>;
  }[];
}

export function parseSafetyTable(body: Fields | null | undefined): ParsedSafetyTable | null {
  if (!body || body.kind !== "adverse-event-table") return null;
  const rawGroups = Array.isArray(body.groups) ? body.groups.map(object) : [];
  const rawEvents = Array.isArray(body.events) ? body.events.map(object) : [];
  if (!rawGroups.length || !rawEvents.length) return null;

  const num = printedNumber(text(object(body.source).text));
  const groups = rawGroups
    .map(g => ({
      group: text(g.group),
      denominator: typeof g.denominator === "number" ? g.denominator : undefined,
    }))
    .filter(g => g.group);
  const denoms = new Map(groups.map(g => [g.group, g.denominator]));

  const rows = rawEvents.map(ev => {
    const gr = object(ev.adverseEventGrade);
    const min = gr.minimum;
    const max = gr.maximum;
    const grade =
      min == null
        ? "Any"
        : max == null
          ? `≥${min}`
          : min === max
            ? String(min)
            : `${min}–${max}`;
    const cells: Record<string, string> = {};
    const counts = Array.isArray(ev.counts) ? ev.counts.map(object) : [];
    for (const c of counts) {
      const grp = text(c.group);
      if (!grp) continue;
      const denom = denoms.get(grp);
      const pct = c.percent != null ? `${num(c.percent)}%` : "";
      const rate = object(c.exposureRate);
      let cell = "";
      if (typeof c.n === "number" && typeof denom === "number") {
        const shownPct = pct || percentOf(c.n, denom);
        cell = `${c.n}/${denom}${shownPct ? ` (${shownPct})` : ""}`;
      } else if (typeof c.n === "number") {
        cell = pct ? `${pct} (n=${c.n})` : `n=${c.n}`;
      } else if (pct) {
        cell = pct;
      }
      if (rate.value != null) {
        const rStr = `${num(rate.value)} / ${rate.perPatientYears} pt-yr`;
        cell = cell ? `${cell} · ${rStr}` : rStr;
      }
      cells[grp] = cell || "—";
    }
    return { term: text(ev.term) || "Event", grade, cells };
  });

  return {
    attribution: text(body.attribution) || undefined,
    leadingTo: text(body.leadingTo) || undefined,
    gradingSystem: text(body.gradingSystem) || undefined,
    groups,
    rows,
  };
}

export function hasReasoningDepth(row: ClaimRow): boolean {
  const rawSearches = Array.isArray(row.body?.searches) ? row.body.searches : [];
  return Boolean(
    row.assumptions?.length ||
      row.compositions?.length ||
      row.premises?.length ||
      rawSearches.length ||
      text(row.body?.assumption),
  );
}

export function claimDrugComparison(row: ClaimRow, facets?: ClaimFacets | null) {
  const name = (d: string) => optionLabel(facets?.drugs, d);
  const roles = drugRoles(row, name);
  return {
    intervention: roles.intervention.map(name),
    comparator: roles.comparator.map(name),
    other: roles.other.map(name),
  };
}

export function availableTabs(row: ClaimRow, hasArticle: boolean): { id: InspectorTab; label: string }[] {
  const tabs: { id: InspectorTab; label: string }[] = [{ id: "evidence", label: "Evidence" }];
  if (hasReasoningDepth(row)) tabs.push({ id: "reasoning", label: "Reasoning" });
  if (hasArticle) tabs.push({ id: "article", label: "Source text" });
  tabs.push({ id: "context", label: "Context" });
  return tabs;
}
