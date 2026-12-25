// The lookups convex/lib/semiFormal.js needs, over the pinned local edition instead of hosted Convex.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { tokenize } from "../../packages/convex-mirror/convex/lib/entitySearch.js";

/* eslint-disable @typescript-eslint/no-explicit-any -- rows are read straight from the edition's JSON */
type Row = any;

export function readEdition(root: string) {
  const lock = JSON.parse(readFileSync(join(root, "convex-edition.lock.json"), "utf8"));
  const read = (name: string) => JSON.parse(readFileSync(join(root, ".convex-edition", lock.manifestSha256, name), "utf8"));
  return { seq: lock.seq as number, entities: read("entities.json") as Row[], paperResults: read("paper-results.json") as Record<string, Row[]>, graph: read("graph.json") as Row };
}

export function editionDb({ entities, paperResults, graph }: { entities: Row[]; paperResults: Record<string, Row[]>; graph: Row }) {
  const withStatus = (e: Row) => ({ ...e, registryStatus: e.participation?.[0]?.overallStatus });
  const trials = entities.filter(e => e.kind === "trial");
  const papers = entities.filter(e => e.kind === "paper" && e.pmid);
  const trialById = new Map(trials.map(t => [t.id, t]));
  const byNct = new Map(trials.filter(t => t.nct).map(t => [t.nct, t]));
  const byPmid = new Map(papers.map(p => [String(p.pmid), p]));
  const byTrial = new Map<string, Row[]>();
  for (const p of papers) for (const id of p.trials ?? []) byTrial.set(id, [...(byTrial.get(id) ?? []), p]);
  const drugs = entities.filter(e => e.kind === "drug");
  const claimsByPmid = new Map<string, Set<string>>();
  const doubts = new Map<string, Row[]>();
  const pmidOfRow = new Map<string, string>();
  for (const [pmid, rows] of Object.entries(paperResults)) for (const r of rows) if (r.id) pmidOfRow.set(r.id, pmid);
  for (const [, slice] of graph.slices as [string, Row][]) {
    for (const c of slice.claims ?? []) for (const ev of Array.isArray(c.evidence) ? c.evidence : []) {
      const pmid = ev.pmid ?? pmidOfRow.get(ev.result);
      if (pmid) claimsByPmid.set(String(pmid), (claimsByPmid.get(String(pmid)) ?? new Set()).add(c.id));
    }
    for (const d of slice.defeaters ?? []) if (d.status !== "resolved" && d.target?.claim) doubts.set(d.target.claim, [...(doubts.get(d.target.claim) ?? []), d]);
  }
  return {
    // A deliberately loose net, like full-text search. resolveTrials decides which of these is the trial asked for.
    findTrials: async (text: string) => {
      const want = tokenize(text).filter(t => t.length > 1);
      return trials.filter(t => { const hay = [t.id, t.name, ...(t.aka ?? []), t.nct].join(" ").toLowerCase().replace(/[^a-z0-9]+/g, ""); return want.some(w => hay.includes(w)); });
    },
    trial: async (id: string) => { const t = trialById.get(id); return t ? withStatus(t) : null; },
    trialByNct: async (nct: string) => { const t = byNct.get(nct); return t ? withStatus(t) : null; },
    paper: async (pmid: string) => byPmid.get(pmid) ?? null,
    papersOfTrial: async (t: Row) => byTrial.get(t.id) ?? [],
    findPapers: async ({ text, drug, cancer }: { text?: string; drug?: string; cancer?: string }) => {
      const named = drug ? drugs.find(d => [d.id, d.name, d.brand, ...(d.aka ?? [])].some(n => n && String(n).toLowerCase() === drug.toLowerCase()))?.id ?? drug.toLowerCase() : undefined;
      const want = tokenize([text, cancer].filter(Boolean).join(" "));
      return papers.map(p => {
        const hay = new Set(tokenize([p.name, p.tldr, ...(p.cancers ?? [])].join(" ")));
        const drugHit = named ? (p.drugs ?? []).includes(named) : true;
        return { p, score: drugHit ? want.filter(w => hay.has(w)).length / Math.max(1, want.length) + (paperResults[p.pmid]?.length ? 0.2 : 0) + (p.year ?? 0) / 1e5 : 0 };
      }).filter(x => x.score > (want.length ? 0.35 : 0)).sort((a, b) => b.score - a.score).slice(0, 8).map(x => x.p);
    },
    results: async (pmid: string) => paperResults[pmid] ?? [],
    objections: async (pmids: string[]) => pmids.flatMap(p => [...(claimsByPmid.get(p) ?? [])]).flatMap(claim => (doubts.get(claim) ?? []).map(d => ({ id: d.id, claim, statement: d.statement }))),
  };
}
