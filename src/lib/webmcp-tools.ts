import { CLAIM_INDEX_FILE, unpackClaims, type ClaimIndex } from "./reasoning/claim-index";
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
  return function reasoningFile<T, Wire = T>(path: string, decode?: (wire: Wire) => T): Promise<T | null> {
    let p = loaded.get(path);
    if (!p) {
      p = fetch(`${REASONING}/${path}`).then(async (response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error("Reasoning data unavailable");
        const wire = await response.json();
        return decode ? decode(wire) : wire;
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

/** A claim that cites an earlier data cut says so, and names the newer one: the figures it prints may have been replaced. */
function supersessionNote(c: ApiClaims["claims"][number]): { supersession?: string } {
  const cuts = c.supersededByCuts ?? [];
  if (!cuts.length) return {};
  const named = cuts.map((x) => `${x.earlier} (a later cut is ${x.latest})`).join("; ");
  return { supersession: c.supersededOnly ? `Every supporting result of this claim is an earlier data cut: ${named}.` : `This claim cites earlier data cuts whose latest cut it does not cite: ${named}.` };
}

type PageUrl = (search?: string) => string;
type ClaimRow = ApiClaims["claims"][number];

/** The answer to a decision lookup by id: the model, or `found: false` with the ids that exist. Pure, so a probe can call it with no network. */
export function decisionReply(d: ApiDecision | null, index: ApiIndex | null, id: string, url: PageUrl = page) {
  if (!d) return { found: false, id, error: "No decision model has this id; use one of available.", available: index?.decisions.map((x) => x.id) ?? [] };
  return { found: true, ...d, note: reasoningNote, url: url(`?decision=${encodeURIComponent(id)}`) };
}

/** The answer to a claim lookup: one claim by id, or a filtered list. A claim that cites an earlier data cut says what the newer cut is. */
export function claimReply(file: ApiClaims, input: z.infer<typeof claimInput>, url: PageUrl = page) {
  const { id, query, cancer, tier, openDefeaters, limit } = input;
  const withLinks = (c: ClaimRow) => ({ ...c, pubmed: c.citedPmids.map(pubmed), trials: c.ongoingTrials.map((n) => `https://clinicaltrials.gov/study/${n}`) });
  if (id) {
    const c = file.claims.find((x) => x.id === id);
    return c ? { found: true, claim: withLinks(c), note: reasoningNote, ...supersessionNote(c) } : { found: false, id, error: "No claim has this id; search by keywords or cancer." };
  }
  const terms = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const hits = file.claims.filter((c) =>
    (!cancer || c.cancer === cancer)
    && (!tier || c.tier === tier)
    && (openDefeaters === undefined || (c.openDefeaters.length > 0) === openDefeaters)
    && terms.every((t) => `${c.id} ${c.statement}`.toLowerCase().includes(t)));
  return { total: hits.length, claims: hits.slice(0, limit).map(withLinks), note: reasoningNote, url: url() };
}

/**
 * The open questions, corpus-wide or for one cancer. A cancer is looked up as an own property of the index: "constructor"
 * and "toString" are not cancers and never reach a prototype's function. `total` is the whole count, not the length of
 * the list, which the index cuts to 25.
 */
export function openQuestionsReply(index: ApiIndex, input: z.infer<typeof questionsInput>, url: PageUrl = page) {
  const { cancer, limit } = input;
  const cancers = Object.keys(index.openQuestionsByCancer);
  if (cancer && !Object.hasOwn(index.openQuestionsByCancer, cancer)) {
    return { found: false, cancer, error: "No decision model in OnCo is about this cancer id; use one of cancers.", questions: [], total: 0, cancers };
  }
  const list = cancer ? index.openQuestionsByCancer[cancer]! : index.openQuestions;
  const total = cancer ? (Object.hasOwn(index.openQuestionCountsByCancer ?? {}, cancer) ? index.openQuestionCountsByCancer[cancer]! : list.length) : index.counts.openQuestions;
  return {
    questions: list.slice(0, limit),
    total,
    cancers,
    note: "Option ids are <decision>/<option>. unblocksOptions are options for which this is the last open question.",
    url: url("#open-questions"),
  };
}

/** What a tool says when its arguments do not parse: a typed answer, never a run. */
export function invalidArguments(error: z.ZodError) {
  return { isError: true, found: false, error: "Invalid arguments", issues: error.issues.map(({ path, message }) => ({ path, message })), attribution: EXPORT_LICENCE, disclaimer };
}

/** The input schemas of the reasoning tools, for callers that check a hostile input without running a tool. */
export const REASONING_INPUTS = { decision: decisionInput, claim: claimInput, questions: questionsInput } as const;

const disclaimer = "OnCo is an orientation tool, not medical advice. Records may be incomplete or out of date; verify claims at their linked primary sources.";

function tool<T>(name: string, description: string, schema: z.ZodType<T>, run: (input: T) => Promise<unknown>): WebMCPTool {
  return {
    name, description,
    inputSchema: z.toJSONSchema(schema, { io: "input" }),
    annotations: { readOnlyHint: true, untrustedContentHint: true },
    async execute(input) {
      const parsed = schema.safeParse(input);
      // Anything the schema refuses (an id with a slash, "__proto__", a string of thousands of characters) is answered, never run.
      if (!parsed.success) return invalidArguments(parsed.error);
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
      if (response.status === 404) return { found: false, id, error: "No record has this id; use onco_search for an exact id." };
      if (!response.ok) throw new Error("Record unavailable");
      const record = await response.json();
      return { found: true, ...record, url: new URL(record.route, window.location.origin).href };
    }),
    tool("onco_reason_decision", "Read one of OnCo's structured clinical decision models by ID, or list the models (optionally for one cancer). A model returns every option with its eligibility, GRADE certainty for and against with the itemized downgrade ledger, head-to-head versus incomparable option pairs, conflicts, prerequisites, open uncertainties and ongoing NCT trials. Not personalised medical advice.", decisionInput, async ({ id, cancer }) => {
      if (id) {
        const d = await reasoningFile<ApiDecision>(`decisions/${id}.json`);
        return decisionReply(d, d ? null : await reasoningFile<ApiIndex>("index.json"), id);
      }
      const index = await reasoningFile<ApiIndex>("index.json");
      if (!index) throw new Error("Reasoning index unavailable");
      const models = index.decisions.filter((d) => !cancer || d.cancer === cancer)
        .map((d) => ({ ...d, url: page(`?decision=${encodeURIComponent(d.id)}`) }));
      return { models, cancers: [...new Set(index.decisions.map((d) => d.cancer))].sort(), note: reasoningNote, url: page() };
    }),
    tool("onco_grade_claim", "Look up OnCo's structured evidence claims by exact claim ID, keywords, cancer, certainty tier or open-defeater status. Each claim returns its deterministic GRADE tier (high, moderate, low, very-low, or untested for absence and quoted claims), the itemized downgrade ledger, open defeaters, premises, primary PubMed IDs and ongoing NCT trials, and, where it rests on an earlier data cut, the newer cut that replaces it. Not personalised medical advice.", claimInput, async (input) => {
      const file = await reasoningFile<ApiClaims, ClaimIndex>(CLAIM_INDEX_FILE, unpackClaims);
      if (!file) throw new Error("Claims unavailable");
      return claimReply(file, input);
    }),
    tool("onco_open_questions", "List the open clinical questions in OnCo's argument graph ranked by value of information: open defeaters and ongoing NCT trials ordered by how many decision options, claims and model inputs an answer would move. Optionally filter by cancer. The ranking counts what an answer would move; it does not predict the answer. Not medical advice.", questionsInput, async (input) => {
      const index = await reasoningFile<ApiIndex>("index.json");
      if (!index) throw new Error("Reasoning index unavailable");
      return openQuestionsReply(index, input);
    }),
  ];
}
