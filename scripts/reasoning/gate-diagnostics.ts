import { allowedNumbers, statementNumbers, type ArgumentGraph, type Claim } from "@/lib/reasoning/argument";
import type { DecisionModel } from "@/lib/reasoning/decision";

export function unsourcedClaimNumbers(g: ArgumentGraph, claim: Claim) {
  const ok = allowedNumbers(g, claim);
  return statementNumbers(claim.statement).filter(n => ![String(n), n.toFixed(1), n.toFixed(2)].some(f => ok.has(f)));
}

export function poolFindings(g: ArgumentGraph, models: readonly DecisionModel[], pmids: Set<string>) {
  const results = new Set<string>();
  const matched = new Set<string>();
  for (const [id, { pmid }] of g.results) {
    if (!pmids.has(pmid)) continue;
    results.add(id);
    matched.add(pmid);
  }
  const direct = [...g.claims.values()].filter(c => c.evidence.some(l => l.result && results.has(l.result)));
  const citedBy = new Set(direct.map(c => c.id));
  const touches = (id: string) => citedBy.has(id) || g.premisesOf(id).some(p => citedBy.has(p));

  // A new result can expose a gap on an older claim or a decision that never cited the new paper.
  const strata = g.citeClosure().filter(r => results.has(r.cited) || results.has(r.stratum));
  const numbers = [...g.claims.values()].filter(c => touches(c.id))
    .flatMap(c => unsourcedClaimNumbers(g, c).map(n => `${c.id}: ${n}`));
  const touchedModels = new Set(models.filter(m => m.options.some(o =>
    [...o.argumentsFor, ...o.argumentsAgainst].some(a => touches(a.claim)),
  )).map(m => m.id));
  const surrogates = g.surrogateClosure(models).filter(r => touchedModels.has(r.model) || r.survivalClaims.some(touches));
  const stale = direct.flatMap(c => g.staleNotes(c.id).filter(r => results.has(r.line)));
  return { results, matched, strata, numbers, surrogates, stale };
}
