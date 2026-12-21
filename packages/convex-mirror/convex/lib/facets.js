/**
 * Joining schema v3 facets onto result rows. Pure, so the join can be tested without a database.
 *
 * Facets describe one revision of a result: the reviewed endpoint code, the subgroup family and its conflict flag were
 * read from that body. The index row carries the revision it was built from (`rev`). When a head has moved on and the
 * index has not caught up, the old facets must not be shown on the new body: a "reviewed" provenance badge would claim
 * a review the new text never had. A row gets facets only when the index row's revision is the row's own.
 */
export function joinFacets(rows, docs, facetSummary) {
  const byKey = new Map();
  for (const doc of docs) byKey.set(doc.key, doc);
  return rows.map(row => {
    const doc = byKey.get(row.key);
    if (!doc || doc.rev !== row.rev) return row;
    const facets = facetSummary(doc);
    return facets && Object.keys(facets).length ? { ...row, facets } : row;
  });
}

/**
 * Whether an index row describes the document that is live now. An index row is written from one revision of one head;
 * a head that has advanced since (a partial sync, a promotion that ran first) leaves the old row behind. Search shows
 * current results, so such a row is dropped rather than shown with the previous body and its facets as if they were
 * the head's. A retired or missing head is not current either.
 */
export function describesLiveHead(head, doc) {
  return Boolean(head) && head.status === "live" && head.rev === doc.rev;
}

/**
 * How many index rows a current-results search reads for `take` results: enough to step over rows whose head has moved
 * on, bounded so one query stays small. With no stale rows the first `take` are used and the rest are never hydrated.
 */
export function candidateWindow(take) {
  return Math.min(take * 5 + 20, 400);
}
