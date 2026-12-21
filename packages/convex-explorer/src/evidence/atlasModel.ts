import type {
  ClaimRow,
  DecisionCardRow,
  DecisionReportRow,
  Edge,
  EntityDetail,
  Fields,
  HeadRow,
  Row,
  Slice,
} from "../api";
import { isDesignDefeater } from "../claimView";
import { estimateParts, formatPaperResultEstimate, label, object, text } from "../format";
import type { DecisionCitation, IndirectDecisionCitation } from "../sliceGraph";
import { claimHref, decisionHref, entityHref } from "./links";
import { claimStanding, type ClaimStanding } from "./model";

export type AtlasNodeKind = "claim" | "decision" | "card" | "entity" | "result";

export interface ParsedAtlasNode {
  raw: string;
  kind: AtlasNodeKind;
  id: string;
  sliceId?: string;
  claimId?: string;
  decisionId?: string;
  optionId?: string;
}

export interface AtlasLabel {
  key: string;
  type: string;
  title: string;
  detail?: string;
  relation?: string;
  study?: string;
  year?: number;
  value?: string;
  context?: string;
  cohort?: string;
  pmid?: string;
  sliceId?: string;
  entityId?: string;
}

export interface AtlasSelection {
  label: AtlasLabel;
  left: AtlasLabel[];
  right: AtlasLabel[];
  siblings: AtlasLabel[];
  body: Fields | null;
  sliceId?: string;
  paperId?: string;
  pmid?: string;
  claimRow?: ClaimRow;
  entityDetail?: EntityDetail;
  standing?: ClaimStanding;
  dossierHref?: string;
  dossierLabel?: string;
}

export function humanizeAtlas(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = raw.replace(/[-_]+/g, " ").trim();
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : "";
}

export function atlasKindLabel(type: string): string {
  if (type === "result") return "Paper result";
  if (type === "decision") return "Decision";
  if (type === "card") return "Compiled card";
  if (type === "defeater") return "Objection";
  return humanizeAtlas(type) || type;
}

export function filterByType(items: AtlasLabel[], value: string) {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item.type, (counts.get(item.type) || 0) + 1);
  }
  const types = [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || atlasKindLabel(a[0]).localeCompare(atlasKindLabel(b[0])),
  );
  const active = counts.has(value) ? value : "";
  return [
    types,
    active,
    active ? items.filter(i => i.type === active) : items,
  ] as const;
}

export function parseAtlasNodeKey(raw: string, fallbackSliceId = ""): ParsedAtlasNode | null {
  const clean = raw.trim();
  if (!clean) return null;
  const colon = clean.indexOf(":");
  if (colon <= 0) {
    return { raw: `entity:${clean}`, kind: "entity", id: clean };
  }
  const prefix = clean.slice(0, colon);
  const rest = clean.slice(colon + 1);
  if (!rest) return null;

  if (prefix === "claim") {
    const slash = rest.indexOf("/");
    if (slash > 0) {
      return {
        raw: clean,
        kind: "claim",
        id: rest,
        sliceId: rest.slice(0, slash),
        claimId: rest.slice(slash + 1),
      };
    }
    return {
      raw: fallbackSliceId ? `claim:${fallbackSliceId}/${rest}` : clean,
      kind: "claim",
      id: fallbackSliceId ? `${fallbackSliceId}/${rest}` : rest,
      sliceId: fallbackSliceId || undefined,
      claimId: rest,
    };
  }
  if (prefix === "decision") {
    const slash = rest.indexOf("/");
    if (slash > 0) {
      return {
        raw: clean,
        kind: "decision",
        id: rest,
        sliceId: rest.slice(0, slash),
        decisionId: rest.slice(slash + 1),
      };
    }
    return {
      raw: fallbackSliceId ? `decision:${fallbackSliceId}/${rest}` : clean,
      kind: "decision",
      id: fallbackSliceId ? `${fallbackSliceId}/${rest}` : rest,
      sliceId: fallbackSliceId || undefined,
      decisionId: rest,
    };
  }
  if (prefix === "card") {
    const parts = rest.split("/").filter(Boolean);
    if (parts.length >= 3) {
      const [sliceId, decisionId, ...optParts] = parts;
      const optionId = optParts.join("/");
      return {
        raw: `card:${sliceId}/${decisionId}/${optionId}`,
        kind: "card",
        id: `${decisionId}/${optionId}`,
        sliceId,
        decisionId,
        optionId,
      };
    }
    if (parts.length === 2) {
      const [decisionId, optionId] = parts;
      return {
        raw: fallbackSliceId ? `card:${fallbackSliceId}/${decisionId}/${optionId}` : clean,
        kind: "card",
        id: `${decisionId}/${optionId}`,
        sliceId: fallbackSliceId || undefined,
        decisionId,
        optionId,
      };
    }
    return null;
  }
  if (prefix === "result") {
    return { raw: clean, kind: "result", id: rest };
  }
  return { raw: `entity:${rest}`, kind: "entity", id: rest };
}

export function resolveAtlasNodeKey(
  routeSliceId: string,
  params: URLSearchParams,
): string {
  const explicit = params.get("node")?.trim();
  if (explicit) return explicit;
  const claimId = params.get("claim")?.trim();
  if (claimId) {
    if (claimId.includes("/")) return `claim:${claimId}`;
    return routeSliceId ? `claim:${routeSliceId}/${claimId}` : `claim:${claimId}`;
  }
  const decisionId = params.get("decision")?.trim();
  if (decisionId) {
    if (decisionId.includes("/")) return `decision:${decisionId}`;
    return routeSliceId ? `decision:${routeSliceId}/${decisionId}` : `decision:${decisionId}`;
  }
  return "";
}

export function atlasNodeHref(
  nodeKey: string,
  currentParams?: URLSearchParams,
  overrides?: Record<string, string | undefined>,
): string {
  const next = new URLSearchParams();
  // Preserve tab preference across node navigation if set to json.
  if (currentParams?.get("tab") === "json") next.set("tab", "json");
  // Preserve active eval trace dock context across graph navigation.
  for (const k of ["run", "case", "arm", "step"] as const) {
    const v = currentParams?.get(k);
    if (v) next.set(k, v);
  }
  next.set("node", nodeKey);
  if (overrides) {
    for (const [k, v] of Object.entries(overrides)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
  }
  return `/graph?${next.toString()}`;
}

export function pickDefaultSlice(slices: Slice[], routeSliceId: string): Slice | undefined {
  if (!slices.length) return undefined;
  if (routeSliceId) {
    const exact = slices.find(s => s.id === routeSliceId);
    if (exact) return exact;
  }
  // Default landing slice: TNBC post-chemotherapy (capecitabine / olaparib / pembrolizumab decision model).
  const flagship = slices.find(s => s.id === "tnbc-residual" && s.decisions > 0);
  if (flagship) return flagship;
  // Fallback: prefer a rich slice with both claims and decision models.
  const sorted = [...slices].sort(
    (a, b) =>
      Number(b.decisions > 0) - Number(a.decisions > 0) ||
      b.claims - a.claims ||
      a.id.localeCompare(b.id),
  );
  return sorted[0];
}

function paperResultLabel(
  row: { key: string; body?: Fields | null; pmid?: string | null; paperTitle?: string | null; paperYear?: number | null; direction?: string },
  fallbackStudy?: string,
): AtlasLabel {
  const b = row.body ?? {};
  const parts = row.body ? estimateParts(row.body) : { value: "" };
  const endpoint = text(b.endpoint) || label(text(b.kind)) || "Outcome";
  const value = parts.value || (row.body ? formatPaperResultEstimate(row.body) : "");
  const study =
    text(b.trialName) ||
    text(b.study) ||
    row.paperTitle ||
    fallbackStudy ||
    (row.pmid ? `PMID ${row.pmid}` : undefined);
  const ctx = [text(b.analysisSet), text(b.population)].filter(Boolean).join(" · ");
  return {
    key: `result:${row.key}`,
    type: "result",
    title: endpoint,
    value: value.length > 64 ? value.slice(0, 61).trimEnd() + "…" : value || undefined,
    study: study && study.length > 56 ? study.slice(0, 53).trimEnd() + "…" : study,
    year: row.paperYear ?? undefined,
    context: ctx || undefined,
    cohort: text(b.cohort) || undefined,
    relation: row.direction || undefined,
    pmid: row.pmid ?? undefined,
    detail: text(object(b.source).text) || text(b.population) || undefined,
  };
}

function dedupeByKey(items: AtlasLabel[]): AtlasLabel[] {
  const seen = new Map<string, AtlasLabel>();
  for (const item of items) {
    if (!seen.has(item.key)) seen.set(item.key, item);
  }
  return [...seen.values()];
}

export function buildClaimSelection(
  claim: ClaimRow,
  downstreamClaims: ClaimRow[],
  directDecisions: DecisionCitation[],
  indirectDecisions: IndirectDecisionCitation[],
): AtlasSelection {
  const standing = claimStanding(claim);
  const left: AtlasLabel[] = [];
  const seenPapers = new Set<string>();

  for (const ev of claim.evidenceItems) {
    left.push(
      paperResultLabel({
        key: ev.key,
        body: ev.body,
        pmid: ev.pmid,
        paperTitle: ev.paperTitle,
        paperYear: ev.paperYear,
        direction: ev.direction || "supports",
      }),
    );
    const paperKey = ev.paperId ? `entity:${ev.paperId}` : ev.pmid ? `entity:${ev.pmid}` : "";
    if (paperKey && !seenPapers.has(paperKey)) {
      seenPapers.add(paperKey);
      left.push({
        key: paperKey,
        type: "paper",
        title: ev.paperTitle || (ev.pmid ? `PMID ${ev.pmid}` : ev.paperId || "Paper"),
        detail: [ev.pmid ? `PMID ${ev.pmid}` : "", ev.paperYear ? String(ev.paperYear) : ""].filter(Boolean).join(" · "),
        relation: ev.direction || "Source",
        year: ev.paperYear ?? undefined,
        pmid: ev.pmid ?? undefined,
      });
    }
  }

  for (const p of claim.premises) {
    left.push({
      key: `claim:${p.sliceId}/${p.id}`,
      type: "claim",
      title: p.statement,
      detail: `${label(p.kind)} · ${p.id}`,
      relation: "Premise",
      sliceId: p.sliceId,
    });
  }

  // Link primary cancer/drug entities as light references if claim has no paper results or premises yet.
  if (claim.paperId && !seenPapers.has(`entity:${claim.paperId}`)) {
    left.push({
      key: `entity:${claim.paperId}`,
      type: "paper",
      title: claim.paperTitle || (claim.pmid ? `PMID ${claim.pmid}` : claim.paperId),
      detail: [claim.pmid ? `PMID ${claim.pmid}` : "", claim.paperYear ? String(claim.paperYear) : ""].filter(Boolean).join(" · "),
      relation: "Source",
      year: claim.paperYear ?? undefined,
      pmid: claim.pmid ?? undefined,
    });
  }

  const right: AtlasLabel[] = [];
  const directDecisionIds = new Set<string>();
  for (const cit of directDecisions) {
    directDecisionIds.add(cit.decisionId);
    const primaryRole = cit.matches[0]?.role;
    const relation =
      primaryRole === "for" ? "For" : primaryRole === "against" ? "Against" : "Uncertain";
    const firstOpt = cit.matches[0]?.optionLabel;
    right.push({
      key: `decision:${claim.sliceId}/${cit.decisionId}`,
      type: "decision",
      title: cit.title,
      detail: firstOpt
        ? `${firstOpt}${cit.matches.length > 1 ? ` (+${cit.matches.length - 1} more)` : ""}`
        : `${cit.matches.length} option citations`,
      relation,
      sliceId: claim.sliceId,
    });
  }

  for (const dec of claim.decisions) {
    if (directDecisionIds.has(dec.id)) continue;
    right.push({
      key: `decision:${dec.sliceId}/${dec.id}`,
      type: "decision",
      title: dec.title,
      relation: "Decision",
      sliceId: dec.sliceId,
    });
  }

  for (const down of downstreamClaims) {
    const via = indirectDecisions.find(i => i.viaClaimId === down.claimId);
    right.push({
      key: `claim:${down.sliceId}/${down.claimId}`,
      type: "claim",
      title: down.statement,
      detail: via?.citations.length
        ? `Feeds ${via.citations.length} ${via.citations.length === 1 ? "decision" : "decisions"}`
        : `${label(down.claimKind)} · ${down.claimId}`,
      relation: "Downstream",
      sliceId: down.sliceId,
    });
  }

  const openDefs = claim.defeaters.filter(d => d.status === "open" && !isDesignDefeater(d));
  for (const def of openDefs) {
    right.push({
      key: `claim:${claim.key}#defeater:${def.id}`,
      type: "defeater",
      title: def.statement,
      detail: `${humanizeAtlas(def.kind)} · ${def.id}`,
      relation: "disputes",
      sliceId: claim.sliceId,
    });
  }

  const primaryEst = claim.evidenceItems[0]?.body
    ? formatPaperResultEstimate(claim.evidenceItems[0].body)
    : "";

  return {
    label: {
      key: `claim:${claim.key}`,
      type: "claim",
      title: claim.statement,
      detail: primaryEst || [claim.cancer ? label(claim.cancer) : "", claim.endpoint ? label(claim.endpoint) : ""].filter(Boolean).join(" · "),
      sliceId: claim.sliceId,
      pmid: claim.pmid ?? undefined,
    },
    left: dedupeByKey(left),
    right: dedupeByKey(right),
    siblings: [],
    body: claim.body ?? ({ id: claim.claimId, statement: claim.statement } as Fields),
    sliceId: claim.sliceId,
    paperId: claim.paperId ?? undefined,
    pmid: claim.pmid ?? undefined,
    claimRow: claim,
    standing,
    dossierHref: claimHref({ claimKey: claim.key }),
    dossierLabel: "Open full claim dossier",
  };
}

export function buildDecisionSelection(
  decisionRow: Row,
  sliceId: string,
  sliceClaims: ClaimRow[],
  report?: DecisionReportRow | null,
  activeOptionIds?: ReadonlySet<string>,
): AtlasSelection {
  const b = decisionRow.body ?? {};
  const decisionId = text(b.id) || decisionRow.key.split("/").pop() || decisionRow.key;
  const title = report?.questionTitle || text(b.title) || humanizeAtlas(decisionId);
  const options = Array.isArray(b.options) ? b.options.map(object) : [];
  const claimMap = new Map(sliceClaims.map(c => [c.claimId, c]));

  const left: AtlasLabel[] = [];
  const right: AtlasLabel[] = [];
  const filteredOptions = activeOptionIds?.size
    ? options.filter(o => activeOptionIds.has(text(o.id)))
    : options;

  for (const opt of filteredOptions) {
    const optId = text(opt.id);
    const optLabel = text(opt.label) || humanizeAtlas(optId);
    const args: [string, string][] = [
      ["argumentsFor", "For"],
      ["argumentsAgainst", "Against"],
      ["uncertainties", "Uncertain"],
    ];
    for (const [field, relation] of args) {
      const list = Array.isArray(opt[field]) ? opt[field] : [];
      for (const rawArg of list) {
        const argObj = typeof rawArg === "string" ? { claim: rawArg, summary: "" } : object(rawArg);
        const cId = text(argObj.claim);
        if (!cId) continue;
        const matched = claimMap.get(cId);
        left.push({
          key: `claim:${matched ? matched.key : `${sliceId}/${cId}`}`,
          type: "claim",
          title: matched?.statement || text(argObj.summary) || humanizeAtlas(cId),
          detail: text(argObj.summary) || (matched?.cancer ? label(matched.cancer) : cId),
          relation,
          sliceId: matched?.sliceId || sliceId,
        });
      }
    }

    const compiledCard = report?.cards.find(c => c.optionId === optId);
    const tierVal = compiledCard
      ? compiledCard.tierDisplay === "guideline"
        ? "Guideline"
        : compiledCard.tierDisplay === "untested"
          ? "Unmeasured"
          : `${humanizeAtlas(compiledCard.tierDisplay)}`
      : undefined;
    right.push({
      key: `card:${sliceId}/${decisionId}/${optId}`,
      type: "card",
      title: compiledCard?.shortName || optLabel,
      detail: compiledCard
        ? `${compiledCard.studyLabel} · ${compiledCard.comparisonLabel}`
        : `${Array.isArray(opt.argumentsFor) ? opt.argumentsFor.length : 0} for · ${Array.isArray(opt.argumentsAgainst) ? opt.argumentsAgainst.length : 0} against`,
      value: tierVal,
      relation: "Compiled card",
      sliceId,
    });
  }

  return {
    label: {
      key: `decision:${sliceId}/${decisionId}`,
      type: "decision",
      title,
      detail: `${filteredOptions.length} compiled ${filteredOptions.length === 1 ? "card" : "cards"} · ${sliceId}`,
      sliceId,
    },
    left: dedupeByKey(left),
    right: dedupeByKey(right),
    siblings: [],
    body: b,
    sliceId,
    dossierHref: decisionHref(sliceId, decisionId),
    dossierLabel: "Open in Decisions",
  };
}

export function buildCardSelection(
  report: DecisionReportRow,
  card: DecisionCardRow,
  sliceClaims: ClaimRow[],
): AtlasSelection {
  const claimMap = new Map(sliceClaims.map(c => [c.claimId, c]));
  const left: AtlasLabel[] = card.claims.map(c => {
    const matched = claimMap.get(c.id);
    const rel = c.role === "for" ? "For" : c.role === "against" ? "Against" : "Uncertain";
    return {
      key: `claim:${matched ? matched.key : `${card.sliceId}/${c.id}`}`,
      type: "claim",
      title: matched?.statement || c.statement || humanizeAtlas(c.id),
      detail: c.summary || c.id,
      value: c.tierDisplay === "guideline" ? "Guideline" : c.tierDisplay === "untested" ? "Unmeasured" : humanizeAtlas(c.tierDisplay),
      relation: rel,
      sliceId: matched?.sliceId || card.sliceId,
    };
  });

  const right: AtlasLabel[] = [
    {
      key: `decision:${card.sliceId}/${card.decisionId}`,
      type: "decision",
      title: report.questionTitle || report.title,
      detail: `Parent decision · ${report.optionCount} compiled cards`,
      relation: "Decision",
      sliceId: card.sliceId,
    },
  ];

  for (const p of card.papers.slice(0, 6)) {
    right.push({
      key: `entity:${p.pmid}`,
      type: "paper",
      title: `PMID ${p.pmid}`,
      detail: "Source publication",
      relation: "Source",
      pmid: p.pmid,
    });
  }

  const tierWord =
    card.tierDisplay === "guideline"
      ? "Guideline pathway"
      : card.tierDisplay === "untested"
        ? "Unmeasured"
        : `${humanizeAtlas(card.tierDisplay)} certainty`;

  return {
    label: {
      key: `card:${card.sliceId}/${card.decisionId}/${card.optionId}`,
      type: "card",
      title: card.shortName,
      detail: `${card.studyLabel} · ${card.comparisonLabel} · ${tierWord}`,
      sliceId: card.sliceId,
    },
    left: dedupeByKey(left),
    right: dedupeByKey(right),
    siblings: [],
    body: card as unknown as Fields,
    sliceId: card.sliceId,
    dossierHref: decisionHref(card.sliceId, card.decisionId),
    dossierLabel: "Open in Decisions",
  };
}

export function buildEntitySelection(
  detail: EntityDetail,
  linkedClaims: ClaimRow[],
  paperResults?: HeadRow[],
): AtlasSelection {
  const e = detail.entity;
  const leftMap = new Map<string, AtlasLabel>();
  const rightMap = new Map<string, AtlasLabel>();

  const allEdges: Edge[] = Object.values(detail.edgesByKind).flat();
  for (const edge of allEdges) {
    const dest = edge.direction === "out" ? leftMap : rightMap;
    const key = `entity:${edge.toId}`;
    if (!dest.has(key) && edge.toName) {
      dest.set(key, {
        key,
        type: edge.toKind,
        title: edge.toName,
        detail: edge.toTldr || undefined,
        relation: edge.relation,
        entityId: edge.toId,
      });
    }
  }

  // Match Atlas V2 reciprocal edge resolution: keep papers downstream of the trials they report.
  for (const [key, link] of leftMap) {
    if (e.kind === "trial" && link.type === "paper" && rightMap.has(key)) {
      leftMap.delete(key);
    } else {
      rightMap.delete(key);
    }
  }

  const resultsList = paperResults && paperResults.length ? paperResults : detail.paperResults;
  for (const row of resultsList) {
    const resLabel = paperResultLabel(
      { key: row.key, body: row.body, pmid: e.pmid, paperTitle: e.name, paperYear: e.year },
      e.name,
    );
    if (!rightMap.has(resLabel.key)) rightMap.set(resLabel.key, resLabel);
  }

  for (const claim of linkedClaims) {
    const cKey = `claim:${claim.key}`;
    if (!rightMap.has(cKey)) {
      rightMap.set(cKey, {
        key: cKey,
        type: "claim",
        title: claim.statement,
        detail: [claim.cancer ? label(claim.cancer) : "", label(claim.claimKind)].filter(Boolean).join(" · "),
        relation: "Cites",
        sliceId: claim.sliceId,
      });
    }
  }

  return {
    label: {
      key: `entity:${e.entityId}`,
      type: e.kind,
      title: e.name,
      detail:
        e.tldr ||
        [e.pmid ? `PMID ${e.pmid}` : e.nctId || "", e.phase ? `Phase ${e.phase}` : "", e.year ? String(e.year) : ""]
          .filter(Boolean)
          .join(" · "),
      pmid: e.pmid,
      entityId: e.entityId,
    },
    left: [...leftMap.values()],
    right: [...rightMap.values()],
    siblings: [],
    body: detail.payload,
    paperId: e.kind === "paper" ? e.entityId : undefined,
    pmid: e.pmid,
    entityDetail: detail,
    dossierHref: entityHref(e.entityId, e.kind),
    dossierLabel: `Open ${atlasKindLabel(e.kind).toLowerCase()} dossier`,
  };
}

export function buildResultSelection(
  resultKey: string,
  body: Fields,
  paperDetail: EntityDetail | null | undefined,
  citingClaims: ClaimRow[],
  paperResults: HeadRow[],
): AtlasSelection {
  const pmid = text(body.pmid) || resultKey.split("/")[0] || "";
  const paper = paperDetail?.entity;
  const resLabel = paperResultLabel(
    {
      key: resultKey,
      body,
      pmid,
      paperTitle: paper?.name,
      paperYear: paper?.year,
    },
    paper?.name,
  );

  const left: AtlasLabel[] = [];
  if (paper) {
    left.push({
      key: `entity:${paper.entityId}`,
      type: "paper",
      title: paper.name,
      detail: [paper.journal, paper.year, paper.pmid ? `PMID ${paper.pmid}` : ""].filter(Boolean).join(" · "),
      relation: "Source",
      pmid: paper.pmid,
      entityId: paper.entityId,
    });
    for (const edge of Object.values(paperDetail.edgesByKind).flat()) {
      if (edge.toKind === "trial") {
        left.push({
          key: `entity:${edge.toId}`,
          type: "trial",
          title: edge.toName,
          detail: edge.toTldr || undefined,
          relation: "Via paper",
          entityId: edge.toId,
        });
      }
    }
  } else if (pmid) {
    left.push({
      key: `entity:${pmid}`,
      type: "paper",
      title: `PMID ${pmid}`,
      relation: "Source",
      pmid,
    });
  }

  const right: AtlasLabel[] = citingClaims.map(c => ({
    key: `claim:${c.key}`,
    type: "claim",
    title: c.statement,
    detail: `${label(c.claimKind)} · ${c.sliceId}`,
    relation: "Cites",
    sliceId: c.sliceId,
  }));

  const siblings: AtlasLabel[] = paperResults
    .filter(r => r.key !== resultKey)
    .slice(0, 40)
    .map(r =>
      paperResultLabel(
        { key: r.key, body: r.body, pmid, paperTitle: paper?.name, paperYear: paper?.year },
        paper?.name,
      ),
    );

  return {
    label: resLabel,
    left: dedupeByKey(left),
    right: dedupeByKey(right),
    siblings,
    body,
    paperId: paper?.entityId,
    pmid,
    dossierHref: paper
      ? entityHref(paper.entityId, "paper", { tab: "results" })
      : pmid
        ? entityHref(pmid, "paper", { tab: "results" })
        : undefined,
    dossierLabel: "Open source paper",
  };
}
