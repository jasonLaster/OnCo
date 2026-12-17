import type { ClaimEvidenceItem, ClaimRow, Fields } from "./api";
import { object, text } from "./format";
import { parseUrl, setParams } from "./router";

export function evidenceFor(row: ClaimRow): ClaimEvidenceItem[] {
  if (row.evidenceItems?.length) return row.evidenceItems;
  if (!row.evidenceBody && !row.pmid) return [];
  return [
    {
      resultId: row.evidenceKey ?? "",
      key: row.evidenceKey ?? "",
      rev: row.rev,
      pmid: row.pmid,
      paperId: row.paperId,
      paperTitle: row.paperTitle,
      paperYear: row.paperYear,
      hasConflict: row.hasConflict,
      body: row.evidenceBody ?? null,
    },
  ];
}

export type Annotation = {
  claim: ClaimRow;
  item: ClaimEvidenceItem;
  source: Fields;
  article: string;
  passage: string;
  conflict: boolean;
  pmcid?: string;
};

export function annotation(row: ClaimRow, item: ClaimEvidenceItem, index: number, conflict = false): Annotation {
  const primary = object(item.body?.source);
  const source = conflict ? object(item.body?.sourceConflict) : primary;
  const url = text(source.url) || text(primary.url) || item.quoteUrl || "";
  const pmcid = url.match(/\bPMC\d+\b/i)?.[0].toUpperCase();
  const pmid = url.match(/(?:pubmed\.ncbi\.nlm\.nih\.gov|\/pubmed|\/MED)\/(\d+)\b/i)?.[1];
  const ownPaper = conflict && text(source.url) && text(source.url) !== text(primary.url);
  const article = (ownPaper && (pmid || pmcid)) || item.pmid || pmid || pmcid || "quote";
  return {
    claim: row,
    item,
    article,
    pmcid,
    conflict,
    passage: (item.resultId || "quote-" + index) + (conflict ? "~conflict" : ""),
    source: { ...source, url, text: text(source.text) || item.quoteText || "" },
  };
}

export function annotationsFor(row: ClaimRow) {
  return evidenceFor(row).flatMap((item, index) => {
    const kept = annotation(row, item, index);
    return text(object(item.body?.sourceConflict).text) ? [kept, annotation(row, item, index, true)] : [kept];
  });
}

export function preferred(items: Annotation[]) {
  const rank = (a: Annotation) =>
    (a.article === "quote" ? 0 : 8) +
    (a.item.direction === "disputes" ? 0 : 4) +
    (a.pmcid ? 2 : 0) +
    (text(a.source.text) ? 1 : 0);
  return items.filter(a => !a.conflict).sort((a, b) => rank(b) - rank(a))[0];
}

export const closedReader = { article: undefined, passage: undefined, annotation: undefined };
export function openAnnotation(a: Annotation) {
  const { params } = parseUrl(location.hash.startsWith("#/") ? location.hash : location.pathname + location.search);
  if (
    params.get("article") === a.article &&
    params.get("passage") === a.passage &&
    params.get("annotation") === a.claim.key
  ) {
    window.dispatchEvent(new Event("onco:revisit-passage"));
    return;
  }
  setParams({ article: a.article, passage: a.passage, annotation: a.claim.key });
}
