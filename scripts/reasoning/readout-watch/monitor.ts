import type { Net } from "../../recheck/lib";
import type { PubMedNotice } from "../../recheck/pubmed";
import { articleNotices, digest, europePmc, pubmedSearch, readStudy, type Paper, type Study } from "../../recheck/readout-sources";
import { parseStudy, readRegistry } from "../../recheck/trials";
import type { Manifest } from "./manifest";

export type Scope = "daily" | "weekly" | "pilot" | "questions";
export type Selection = { scope: Scope; graphSha256: string; registrations: { nct: string; name?: string }[]; pmids: string[] };

export function select(m: Manifest, scope: Scope): Selection {
  const pilots = new Map(m.targets.map(t => [t.nct, t.name]));
  const selected = m.registrations.filter(r => scope === "weekly" || (scope === "daily" ? r.daily :
    scope === "questions" ? r.questions.length : pilots.has(r.nct)));
  const evidence = new Set(selected.flatMap(r => r.evidence.map(e => e.result)));
  return { scope, graphSha256: m.graphSha256, registrations: selected.map(r => ({ nct: r.nct, name: pilots.get(r.nct) })),
    pmids: m.papers.filter(p => scope === "daily" || scope === "weekly" || p.results.some(r => evidence.has(r))).map(p => p.pmid) };
}

type Change = {
  id: string; at: string; graphSha256: string; source: string; kind: string; subject: string;
  before: unknown; after: unknown; disposition: "pending" | "reviewed" | "dismissed";
};
export type State = {
  version: 1;
  studies: Record<string, Study>;
  publications: Record<string, Record<string, Paper>>;
  notices: Record<string, PubMedNotice[]>;
  checked: Record<string, string>;
  events: Change[];
};

export const emptyState = (): State => ({ version: 1, studies: {}, publications: {}, notices: {}, checked: {}, events: [] });

/** Source checkpoints are independent. A failed or incomplete read never constitutes negative evidence. */
export async function scan(selection: Selection, prior: State, at: string, net: Net) {
  if (prior.version !== 1) throw new Error("Unknown readout checkpoint");
  const state = structuredClone(prior);
  const stale: { source: string; checked?: string; error: string }[] = [];
  function failed(source: string, e: unknown) {
    stale.push({ source, checked: prior.checked[source], error: String(e).slice(0, 300) });
  }
  function emit(source: string, kind: string, subject: string, before: unknown, after: unknown) {
    if (digest(before ?? null) === digest(after ?? null)) return;
    const id = digest([source, kind, subject, before ?? null, after ?? null, state.events.length]);
    state.events.push({ id, at, graphSha256: selection.graphSha256, source, kind, subject,
      before: before ?? null, after: after ?? null, disposition: "pending" });
  }
  const ids = selection.registrations.map(r => r.nct);
  const registry = await readRegistry(ids, net);
  for (const { nct, name } of selection.registrations) {
    const key = "registry/" + nct;
    const old = prior.studies[nct];
    try {
      const raw = registry.studies.get(nct);
      const summary = raw && parseStudy(raw);
      if (!summary?.overallStatus || !summary.lastUpdate || typeof raw?.hasResults !== "boolean")
        throw new Error(registry.failed.includes(nct) ? "Registry batch failed" : "Missing or incomplete registry record");
      const refresh = !old || digest(old.summary) !== digest(summary) || selection.scope === "weekly";
      const next = refresh ? await readStudy(net, summary) : old;
      if (old) {
        for (const field of ["overallStatus", "whyStopped", "resultsFirstPosted", "hasResults"] as const)
          emit(key, field, nct, old.summary[field], summary[field]);
        emit(key, "primary-completion", nct, [old.summary.primaryCompletion, old.summary.primaryCompletionType],
          [summary.primaryCompletion, summary.primaryCompletionType]);
        for (const field of ["design", "endpoints"] as const) emit(key, field, nct, old[field], next[field]);
      }
      // A citation can reach the registry before either literature index. Group its event with
      // the same PMID from the other providers, and retain losses of links for manual review.
      const referenceTypes = (study: Study | undefined, pmid: string) => study?.references
        .filter(ref => ref.pmid === pmid && ref.type !== "BACKGROUND").map(ref => ref.type ?? "unknown").sort() ?? [];
      for (const pmid of new Set([...(old?.references ?? []), ...next.references].map(ref => ref.pmid))) {
        emit(key, old ? "registry-reference" : "existing-reference", pmid,
          referenceTypes(old, pmid), referenceTypes(next, pmid));
      }
      emit(key, old ? "results-changed" : "existing-results", nct, old?.results, next.results);
      state.studies[nct] = next;
      state.checked[key] = at;
    } catch (e) { failed(key, e); }

    for (const provider of ["europe-pmc", "pubmed"] as const) {
      const source = provider + "/" + nct;
      try {
        const papers = provider === "pubmed" ? await pubmedSearch(net, nct) : await europePmc(net, nct, state.studies[nct], name);
        const known = state.publications[source] ??= {};
        for (const paper of papers.sort((a, b) => a.pmid.localeCompare(b.pmid))) {
          const was = known[paper.pmid];
          emit(source, was ? "publication-updated" : prior.checked[source] ? "publication-found" : "existing-publication",
            paper.pmid, was, paper);
          known[paper.pmid] = paper;
        }
        // An indexing omission is never a withdrawal. Only explicit notices can signal one.
        state.checked[source] = at;
      } catch (e) { failed(source, e); }
    }
  }

  const pmids = new Set(selection.pmids);
  for (const nct of ids) {
    for (const ref of state.studies[nct]?.references ?? []) if (ref.type !== "BACKGROUND") pmids.add(ref.pmid);
    for (const provider of ["europe-pmc", "pubmed"])
      for (const id of Object.keys(state.publications[provider + "/" + nct] ?? {})) pmids.add(id);
  }
  const sorted = [...pmids].sort();
  for (let i = 0; i < sorted.length; i += 25) {
    const batch = sorted.slice(i, i + 25);
    let notices;
    try { notices = await articleNotices(net, batch); }
    catch (e) { for (const id of batch) failed("notices/" + id, e); continue; }
    for (const id of batch) {
      const source = "notices/" + id;
      const after = notices.get(id);
      if (!after) { failed(source, "Missing PMID " + id); continue; }
      after.sort((a, b) => digest(a).localeCompare(digest(b)));
      emit(source, "pubmed-notice", id, state.notices[id] ?? [], after);
      state.notices[id] = after;
      state.checked[source] = at;
    }
  }
  // Keep distinct source events and their history, but give editors one task per paper or registration.
  const doi = new Map<string, string>();
  for (const papers of Object.values(state.publications)) for (const p of Object.values(papers))
    if (p.doi) doi.set(p.pmid, p.doi);
  const pending: Record<string, string[]> = {};
  for (const e of state.events) if (e.disposition === "pending") {
    const subject = e.subject.startsWith("NCT") ? e.subject : doi.has(e.subject) ? "doi:" + doi.get(e.subject) : "pmid:" + e.subject;
    (pending[subject] ??= []).push(e.id);
  }
  return { state, report: { at, scope: selection.scope, graphSha256: selection.graphSha256,
    registrations: ids.length, pmids: sorted.length, stale, changes: state.events.slice(prior.events.length), pending } };
}
