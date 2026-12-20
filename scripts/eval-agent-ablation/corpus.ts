import type { GraphSession } from "./session-graph";
import { methods } from "./protocols";
import { graph } from "../../src/lib/graph";
import { paperResults } from "../../src/data/paper-results";
import type { Arm } from "./mcp-server";

type Hit = { id?: string; kind?: string; name?: string; pmid?: string; nct?: string; tldr?: string; year?: number };
export type Args = {
  query?: string; cancer?: string; drug?: string; kind?: string; limit?: number;
  id?: string; pmid?: string; modelId?: string; resultIdOrPmid?: string;
  view?: "map" | "full" | "index"; fieldQuery?: string;
  patientSituation?: unknown; atoms?: Record<string, string | number>;
  priorDrugs?: string[]; selectedOptionIds?: string[];
};

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function rank<T>(items: T[], args: Args, describe: (item: T) => string) {
  const query = normalize(args.query ?? "");
  const terms = [...new Set(query.split(" ").filter(Boolean))];
  return items.map(item => {
    const text = " " + normalize(describe(item)) + " ";
    const score = (text.includes(" " + query + " ") ? 10 : 0) +
      terms.filter(term => text.includes(" " + term + " ")).length +
      (query && text.startsWith(" " + query + " ") ? 5 : 0);
    return { item, score };
  }).filter(x => x.score || !query).sort((a, b) => b.score - a.score)
    .slice(0, args.limit ?? 8).map(x => x.item);
}

// Drop keys at every depth, including nested rows and cross-references.
const restricted = /^(?:sourceConflict|supersed\w*|claims?|defeaters?|cohorts?|containedIn|overlapsWith|envelopes?|searches|ongoingTrials|decisionModels?|premises|applicability|overlapNote|argumentsFor|argumentsAgainst|bindings|appliesTo)$/i;
export function redact(value: unknown) {
  return JSON.parse(JSON.stringify(value, (k, v) => restricted.test(k) ? undefined : v));
}

function summary({ id, kind, name, pmid, nct, tldr, year }: Hit) {
  return { id, kind, name, pmid, nct, year, tldr };
}

function rows(pmid: string) {
  return Object.hasOwn(paperResults, pmid) ? paperResults[pmid] : [];
}

// Navigation fields only. Keep the endpoint, analysis set and units with
// the value. Open the full row to verify a source passage or discrepancy.
export function resultIndex(result: object) {
  const fields = new Set(["id", "kind", "endpoint", "estimate", "measure", "unit", "measureUnit", "groups", "timepoint",
    "assessment", "difference",
    "timeOrigin", "landmark", "group", "referenceGroup", "population", "analysis", "analysisSet",
    "hypothesisTest", "confidenceInterval", "cohort", "supersedes", "sourceConflict"]);
  return Object.fromEntries(Object.entries(result).filter(([key]) => fields.has(key))
    .map(([key, value]) => [key, key === "sourceConflict" ? !!value : value]));
}

export async function lookup(arm: Arm, name: string, args: Args, protocols = false, session?: GraphSession) {
  const g = graph();
  const note = (id: string) => protocols ? methods.get(id) : undefined;
  const pmid = args.pmid ?? "";
  if (arm === "paper-rag") {
    const papers = g.kind("paper").filter(p => p.pmid);
    // Search only the same public fields the reader can see. Never rank by hidden annotations.
    if (name === "search_papers") {
      return rank(papers, args, p => [p.pmid, p.name, p.authors, p.tldr].join(" "))
        .map(p => [p.pmid, p.name, p.tldr].join("\n")).join("\n\n");
    }
    if (name !== "read_paper") throw new Error("Tool unavailable");
    const p = papers.find(p => p.pmid === pmid);
    const excerpts = rows(pmid).flatMap(r => [
      "source" in r && r.source?.text, "context" in r && r.context?.text,
    ]).filter(Boolean);
    return [...new Set([p?.name, p && note(pmid), p?.tldr, ...excerpts].filter(Boolean))].join("\n\n");
  }
  if (arm === "bare") throw new Error("Tool unavailable");
  switch (name) {
    case "search_entities": {
      const hits = rank(g.entities.filter(e => !args.kind || e.kind === args.kind), args,
        e => [e.name, e.id, e.aka.join(" "), e.tldr, "pmid" in e ? e.pmid : "", "nct" in e ? e.nct : ""].join(" "))
        .map(summary);
      if (arm !== "full-graph" || !hits.some(h => h.pmid)) return hits;
      const { resultUpdate } = await import("./argument-tools");
      return hits.map(hit => {
        if (!hit.pmid) return hit;
        const newer = rows(hit.pmid).map(resultUpdate).flatMap(r => r && r.pmid !== hit.pmid ? [r.pmid] : []);
        return newer.length ? { ...hit, laterReportsForSomeResults: [...new Set(newer)] } : hit;
      });
    }
    case "get_entity": {
      const entity = redact(g.byId.get(args.id!) ?? null);
      const protocol = note(entity?.pmid ?? entity?.nct);
      return protocol ? { protocol, ...entity } : entity;
    }
    case "get_paper_results": {
      const source = rows(pmid);
      const protocol = /^\d+$/.test(pmid) ? note(pmid) : undefined;
      const header = protocol ? [{ protocol }] : [];
      const project = (r: object) => args.view === "index" ? resultIndex(r) : r;
      if (arm !== "full-graph") return [...header, ...redact(source).map(project)];
      const { citingClaims, resultUpdate } = await import("./argument-tools");
      return [...header, ...source.map(r => {
        const update = resultUpdate(r);
        const claims = citingClaims(r);
        return { ...project(r), ...(update && { supersededBy: update }), ...(claims && { citingClaims: claims }) };
      })];
    }
    default:
      if (arm !== "full-graph") throw new Error("Tool unavailable");
      return (await import("./argument-tools")).reason(name, args, session);
  }
}
