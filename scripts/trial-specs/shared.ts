/** What the trial-spec scripts share: the edition's trials and their linked papers, and the registry. */
import { createHash } from "node:crypto";
import { convexEdition } from "../../src/lib/convex-edition";

export { arg } from "../v3-backfill/shared";

export type Trial = { id: string; kind: "trial"; name: string; aka?: string[]; nct?: string; keyPapers?: string[] };
type Paper = { id: string; kind: "paper"; pmid?: string; pubmedIndex?: { pmid?: string }; trials?: string[] };

export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function trialsWithPapers() {
  const entities = convexEdition()!.entities as unknown as (Trial | Paper)[];
  const trials = entities.filter((e): e is Trial => e.kind === "trial");
  const papers = entities.filter((e): e is Paper => e.kind === "paper");
  const pmidOf = (p?: Paper) => p?.pmid ?? p?.pubmedIndex?.pmid;
  const byId = new Map(papers.map(p => [p.id, p]));
  const linked = new Map(trials.map(t => [t.id, new Set<string>()]));
  for (const t of trials) for (const key of t.keyPapers ?? []) {
    const pmid = pmidOf(byId.get(key));
    if (pmid) linked.get(t.id)!.add(pmid);
  }
  for (const p of papers) for (const t of p.trials ?? []) {
    const pmid = pmidOf(p);
    if (pmid) linked.get(t)?.add(pmid);
  }
  return trials.map(trial => ({ trial, pmids: [...linked.get(trial.id)!].sort() }));
}

export async function getJson(url: string): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url, { headers: { "User-Agent": "research-backfill" }, signal: AbortSignal.timeout(120_000) });
    if (r.ok) return r.json();
    if (r.status === 404) return;
    if (attempt === 4) throw Error(`${r.status} ${url.slice(0, 200)}`);
    await new Promise(done => setTimeout(done, 3000 * (attempt + 1)));
  }
}
