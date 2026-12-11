import { z } from "zod";
import { KINDS } from "./kinds";
import { EXPORT_LICENCE } from "./csv";
import type { WebMCPTool } from "./webmcp";
// Types only: the builder itself loads the argument graph and must never reach the browser (src/lib/client-bundle.test.ts).
import type { ApiClaims, ApiDecision, ApiIndex } from "./reasoning/api-export";

const searchInput = z.object({
  query: z.string().trim().min(1).max(300),
  kind: z.enum(KINDS).optional(),
  limit: z.number().int().min(1).max(20).default(10),
}).strict();
const entityInput = z.object({
  id: z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
}).strict();
const kebab = z.string().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const TIERS = ["high", "moderate", "low", "very-low", "untested"] as const;
const decisionInput = z.object({
  id: kebab.optional(),
  cancer: kebab.optional(),
}).strict();
const claimInput = z.object({
  id: kebab.optional(),
  query: z.string().trim().min(1).max(300).optional(),
  cancer: kebab.optional(),
  tier: z.enum(TIERS).optional(),
  openDefeaters: z.boolean().optional(),
  limit: z.number().int().min(1).max(50).default(10),
}).strict().refine((x) => x.id || x.query || x.cancer || x.tier || x.openDefeaters !== undefined, "Give an id, a query, a cancer, a tier or openDefeaters");
const questionsInput = z.object({
  cancer: kebab.optional(),
  limit: z.number().int().min(1).max(25).default(10),
}).strict();

const REASONING = "/api/v1/reasoning";
/** A loader for the reasoning files that fetches each once. A failed fetch is not kept, so the next call tries again; a missing file is null. */
function reasoningLoader() {
  const loaded = new Map<string, Promise<unknown>>();
  return function reasoningFile<T>(path: string): Promise<T | null> {
    let p = loaded.get(path);
    if (!p) {
      p = fetch(`${REASONING}/${path}`).then(async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error("Reasoning data unavailable");
        return response.json();
      });
      loaded.set(path, p);
      p.catch(() => loaded.delete(path));
    }
    return p as Promise<T | null>;
  };
}
const page = (search = "") => new URL(`/reasoning/${search}`, window.location.origin).href;
const pubmed = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const reasoningNote = "Certainty tiers (GRADE) say how sure the evidence is, not how large a benefit is. Options are compared at the decision's own situation; an undetermined option turns on a detail of the person's situation that the model leaves open.";

const disclaimer = "OnCo is an orientation tool, not medical advice. Records may be incomplete or out of date; verify claims at their linked primary sources.";

function tool<T>(name: string, description: string, schema: z.ZodType<T>, run: (input: T) => Promise<unknown>): WebMCPTool {
  return {
    name, description,
    inputSchema: z.toJSONSchema(schema, { io: "input" }),
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    async execute(input) {
      const parsed = schema.safeParse(input);
      if (!parsed.success) return { isError: true, error: "Invalid arguments", issues: parsed.error.issues.map(({ path, message }) => ({ path, message })), attribution: EXPORT_LICENCE, disclaimer };
      try {
        return { data: await run(parsed.data), attribution: EXPORT_LICENCE, disclaimer };
      } catch {
        return { isError: true, error: "OnCo data could not be loaded. Check the connection and try again, or use the site search.", attribution: EXPORT_LICENCE, disclaimer };
      }
    },
  };
}

export function createWebMCPTools(): WebMCPTool[] {
  const reasoningFile = reasoningLoader();
  return [
    tool("onco_search", "Search OnCo's public oncology records by name, alias, or keywords (lexical search). Returns record IDs, summaries and page URLs; optionally filter by kind. Not personalised medical advice.", searchInput, async ({ query, kind, limit }) => {
      const { loadSearch } = await import("@/lib/search-client");
      const { ms, byId } = await loadSearch();
      const results = ms.search(query)
        .map((hit) => byId.get(String(hit.id)))
        .filter((doc) => doc && (!kind || doc.kind === kind))
        .slice(0, limit)
        .map((doc) => ({ id: doc!.id, kind: doc!.kind, name: doc!.name, tldr: doc!.tldr, status: doc!.status, url: new URL(doc!.route, window.location.origin).href }));
      return { results, searchUrl: new URL(`/search/?q=${encodeURIComponent(query)}`, window.location.origin).href };
    }),
    tool("onco_get_entity", "Read a public OnCo record using an exact ID from onco_search. Returns the full dated record, primary-source links and connected records. Verify facts at source; not medical advice.", entityInput, async ({ id }) => {
      const response = await fetch(`/api/v1/entities/${id}.json`);
      if (response.status === 404) return { found: false, id };
      if (!response.ok) throw new Error("Record unavailable");
      const record = await response.json();
      return { found: true, ...record, url: new URL(record.route, window.location.origin).href };
    }),
    tool("onco_reason_decision", "Read one of OnCo's structured clinical decision models by ID, or list the models (optionally for one cancer). A model returns every option with its eligibility, GRADE certainty for and against with the itemized downgrade ledger, head-to-head versus incomparable option pairs, conflicts, prerequisites, open uncertainties and ongoing NCT trials. Not personalised medical advice.", decisionInput, async ({ id, cancer }) => {
      if (id) {
        const d = await reasoningFile<ApiDecision>(`decisions/${id}.json`);
        if (!d) {
          const index = await reasoningFile<ApiIndex>("index.json");
          return { found: false, id, available: index?.decisions.map((x) => x.id) ?? [] };
        }
        return { found: true, ...d, note: reasoningNote, url: page(`?decision=${encodeURIComponent(id)}`) };
      }
      const index = await reasoningFile<ApiIndex>("index.json");
      if (!index) throw new Error("Reasoning index unavailable");
      const models = index.decisions.filter((d) => !cancer || d.cancer === cancer)
        .map((d) => ({ ...d, url: page(`?decision=${encodeURIComponent(d.id)}`) }));
      return { models, cancers: [...new Set(index.decisions.map((d) => d.cancer))].sort(), note: reasoningNote, url: page() };
    }),
    tool("onco_grade_claim", "Look up OnCo's structured evidence claims by exact claim ID, keywords, cancer, certainty tier or open-defeater status. Each claim returns its deterministic GRADE tier (high, moderate, low, very-low, or untested for absence and quoted claims), the itemized downgrade ledger, open defeaters, premises, primary PubMed IDs and ongoing NCT trials. Not personalised medical advice.", claimInput, async ({ id, query, cancer, tier, openDefeaters, limit }) => {
      const file = await reasoningFile<ApiClaims>("claims.json");
      if (!file) throw new Error("Claims unavailable");
      const withLinks = (c: ApiClaims["claims"][number]) => ({ ...c, pubmed: c.citedPmids.map(pubmed), trials: c.ongoingTrials.map((n) => `https://clinicaltrials.gov/study/${n}`) });
      if (id) {
        const c = file.claims.find((x) => x.id === id);
        return c ? { found: true, claim: withLinks(c), note: reasoningNote } : { found: false, id };
      }
      const terms = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
      const hits = file.claims.filter((c) =>
        (!cancer || c.cancer === cancer)
        && (!tier || c.tier === tier)
        && (openDefeaters === undefined || (c.openDefeaters.length > 0) === openDefeaters)
        && terms.every((t) => `${c.id} ${c.statement}`.toLowerCase().includes(t)));
      return { total: hits.length, claims: hits.slice(0, limit).map(withLinks), note: reasoningNote, url: page() };
    }),
    tool("onco_open_questions", "List the open clinical questions in OnCo's argument graph ranked by value of information: open defeaters and ongoing NCT trials ordered by how many decision options, claims and model inputs an answer would move. Optionally filter by cancer. The ranking counts what an answer would move; it does not predict the answer. Not medical advice.", questionsInput, async ({ cancer, limit }) => {
      const index = await reasoningFile<ApiIndex>("index.json");
      if (!index) throw new Error("Reasoning index unavailable");
      const list = cancer ? index.openQuestionsByCancer[cancer] ?? [] : index.openQuestions;
      return {
        questions: list.slice(0, limit),
        total: cancer ? list.length : index.counts.openQuestions,
        cancers: Object.keys(index.openQuestionsByCancer),
        note: "Option ids are <decision>/<option>. unblocksOptions are options for which this is the last open question.",
        url: page("#open-questions"),
      };
    }),
  ];
}
