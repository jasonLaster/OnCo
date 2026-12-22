import * as A from "./argument";

/**
 * Each grade mutation needs a fresh graph, but rebuilding every unrelated trial for
 * every claim is quadratic. Keep the claims being graded and all their premises.
 * Include uncited results by root cohort and paper (interaction tests and subsequent
 * therapy), plus later cuts. Check the complete unmodified ledgers against the full
 * graph before running the same mutations, including the cross-design donor from g.
 */
export function gradeFixtures(g: A.ArgumentGraph) {
  const bySource = new Map<string, string[]>();
  const order = new Map([...g.results.keys()].map((id, i) => [id, i]));
  const sources = (id: string) => {
    const { pmid, result } = g.results.get(id)!;
    const roots = "cohort" in result && result.cohort ? g.rootCohorts(result.cohort) : [];
    return [`pmid:${pmid}`, ...roots];
  };
  for (const id of g.results.keys()) for (const key of sources(id)) {
    const list = bySource.get(key);
    if (list) list.push(id); else bySource.set(key, [id]);
  }
  return (ids: string[]) => {
    const claims = [...new Set(ids.flatMap(id => [id, ...g.premisesOf(id)]))].map(id => g.claims.get(id)!);
    const cited = claims.flatMap(c => c.evidence.flatMap(l => l.result ? [l.result] : []));
    const results = new Set(cited.flatMap(id => sources(id).flatMap(key => bySource.get(key)!)));
    for (const id of results) {
      const next = g.supersededBy(id);
      if (next) results.add(next);
    }
    // Keep the original order when several interaction tests inform a ledger entry.
    const ordered = [...results].sort((a, b) => order.get(a)! - order.get(b)!);
    const cohorts = new Set(ordered.flatMap(id => {
      const r = g.results.get(id)!.result;
      return "cohort" in r && r.cohort ? g.cohortChain(r.cohort) : [];
    }));
    const fixture = new A.ArgumentGraph({
      claims, consumers: [], defeaters: [...new Set(claims.flatMap(c => g.defeatersOn(c.id)))],
      cohorts: [...cohorts].flatMap(id => g.cohorts.get(id) ?? []),
      bindings: ordered.flatMap(id => g.bindings.get(id) ?? []),
    }, new Map(ordered.map(id => [id, g.results.get(id)!])), { cancerParents: g.cancerParents });
    for (const id of ids) {
      if (JSON.stringify(fixture.gradeClaim(id)) !== JSON.stringify(g.gradeClaim(id))) {
        throw new Error(`Grade fixture changed the ledger for ${id}`);
      }
    }
    return fixture;
  };
}
