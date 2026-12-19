import { allowedNumbers, statementNumbers, type ArgumentGraph, type Claim } from "@/lib/reasoning/argument";
import type { DecisionModel } from "@/lib/reasoning/decision";

export function unsourcedClaimNumbers(g: ArgumentGraph, claim: Claim) {
  const ok = allowedNumbers(g, claim);
  return statementNumbers(claim.statement).filter(n => ![String(n), n.toFixed(1), n.toFixed(2)].some(f => ok.has(f)));
}

/** Return the supporting cuts only when every one has been replaced. */
export function supersededSupport(g: ArgumentGraph, claim: Claim) {
  const cuts = [];
  for (const line of claim.evidence) {
    if (!line.result || line.direction !== "supports") continue;
    const supersededBy = g.supersededBy(line.result);
    if (!supersededBy) return [];
    cuts.push({ claim: claim.id, result: line.result, supersededBy });
  }
  return cuts;
}

export function openRandomizedDoubts(g: ArgumentGraph, claim: Claim) {
  return g.doubts(claim).filter(d => d.status === "open" && !d.advisory &&
    claim.evidence.find(l => l.result === d.on.result)?.inference.startsWith("randomized"));
}

export function poolFindings(g: ArgumentGraph, models: readonly DecisionModel[], pmids: Set<string>) {
  const results = new Set<string>();
  const matched = new Set<string>();
  for (const [id, { pmid }] of g.results) {
    if (!pmids.has(pmid)) continue;
    results.add(id);
    matched.add(pmid);
  }
  const claims = [...g.claims.values()];
  const direct = claims.filter(c => c.evidence.some(l => l.result && results.has(l.result)));
  const citedBy = new Set(direct.map(c => c.id));
  const touches = (id: string) => citedBy.has(id) || g.premisesOf(id).some(p => citedBy.has(p));

  // A new result can expose a gap on an older claim or a decision that never cited the new paper.
  const strata = g.citeClosure().filter(r => results.has(r.cited) || results.has(r.stratum));
  // The pool may hold the replacing report, or an interim one whose final report is already recorded.
  const superseded = claims.flatMap(c => supersededSupport(g, c))
    .filter(row => results.has(row.supersededBy) || citedBy.has(row.claim));
  const doubts = direct.flatMap(c => openRandomizedDoubts(g, c))
    .filter(d => d.on.result && results.has(d.on.result)).map(d => d.key);
  const numbers = claims.filter(c => touches(c.id))
    .flatMap(c => unsourcedClaimNumbers(g, c).map(n => `${c.id}: ${n}`));
  const touchedModels = new Set(models.filter(m => m.options.some(o =>
    [...o.argumentsFor, ...o.argumentsAgainst].some(a => touches(a.claim)),
  )).map(m => m.id));
  const surrogates = g.surrogateClosure(models).filter(r => touchedModels.has(r.model) || r.survivalClaims.some(touches));
  const stale = direct.flatMap(c => g.staleNotes(c.id).filter(r => results.has(r.line)));
  return { results, matched, strata, numbers, surrogates, stale, superseded, doubts };
}

/** A prompt to check transcription, never a test of whether adjustment was appropriate.
 * Compare assigned arms only, leaving out interaction coefficients on either side. */
export function ratioReview(results: ArgumentGraph["results"], pmids: Set<string>) {
  type Estimate = { id: string; estimate: number };
  const main = new Map<string, Estimate[]>();
  const adjusted = [];
  for (const [id, { pmid, result: r }] of results) {
    if (!pmids.has(pmid) || r.kind !== "relative-effect" || r.groupBasis !== "assigned-treatment" || !r.group) continue;
    const label = `${id} ${r.endpointDefinition ?? ""}`;
    if (r.model?.interactionTerms || /interaction/i.test(`${label} ${r.group} ${r.referenceGroup}`)) continue;

    // The graph holds schema-parsed results, including the subgroup fields in schema order.
    const key = JSON.stringify([pmid, r.cohort, r.population, r.endpoint, r.measure, r.group, r.referenceGroup, r.subgroup]);
    const estimate = { id, estimate: r.estimate };
    if (r.adjustment === "adjusted" || r.model?.covariates || /(?<!un)adjusted|sensitiv|multivaria/i.test(label)) {
      if (r.confidenceInterval) adjusted.push({ ...estimate, key, pmid, interval: r.confidenceInterval });
    } else {
      main.set(key, [...main.get(key) ?? [], estimate]);
    }
  }
  const comparable = adjusted.flatMap(({ key, ...row }) => {
    const candidates = main.get(key);
    return candidates ? [{ ...row, main: candidates }] : [];
  });
  const flagged = comparable.filter(({ interval, main }) =>
    main.every(({ estimate }) => estimate < interval.lower || estimate > interval.upper));
  return { comparable, flagged };
}

const SOURCE_PART = String.raw`(?:figures?|figs?\.|tables?|etables?|efigures?|supplement\w*|appendi\w+|images?|plots?|curves?)`;
const UNREAD = new RegExp([
  String.raw`image[- ]only|\bimages? (?:only|without)|text layer|unreadable|hosted externally`,
  String.raw`\b${SOURCE_PART}\b.*\b(?:(?:could|can|did|was|were|is|are|has|have)(?: not|n't)|cannot)(?: been| be)? (?:read|retrieved|opened|accessed|extracted|transcribed|archived|linked|available|accessible)\b(?! as\b)`,
  String.raw`\b${SOURCE_PART}\b.*\b(?:unavailable|not (?:archived|linked|retrieved|accessible)|(?:is|are|only|stored|printed|supplied) (?:as |in )?(?:an? )?images?)\b`,
  String.raw`\b(?:appears?|printed|given|shown) (?:only )?(?:as an image|in (?:extended data |supplementary )?(?:figures?|tables?)\b.{0,30} only)\b`,
].join("|"), "i");

/** Sentences saying part of a paper could not be read. Advice only: some are right, and the wording cannot tell which.
 * Source quotations are left out, because the paper's own words are not a claim about our access to it. */
export function unreadableNotes(records: Iterable<{ id: string }>) {
  const found = new Map<string, Set<string>>();
  const visit = (id: string, value: unknown) => {
    if (typeof value === "string") {
      for (const sentence of value.split(/(?<=[.!?])\s+(?=[A-Z])/)) {
        if (UNREAD.test(sentence)) found.set(sentence, (found.get(sentence) ?? new Set()).add(id));
      }
    } else if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) if (key !== "source" && key !== "quote") visit(id, child);
    }
  };
  for (const record of records) visit(record.id, record);
  return [...found].map(([sentence, ids]) => ({ sentence, ids: [...ids] }));
}
