/** One arm per process. No file, URL, code execution or arbitrary graph query tool. */
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { claimInput, decisionInput, DraftError, GraphSession } from "./session-graph";
import { z } from "zod";
import { launchPolicy, userSession } from "./user-sessions";
import { CANONICAL_ENDPOINTS } from "../../src/lib/paper-result-v2";

export const arms = ["bare", "paper-rag", "entities", "full-graph"] as const;
export type Arm = typeof arms[number];
const key = z.string().trim().min(1).max(500);
const limit = z.number().int().min(1).max(30).optional();
const pmid = z.string().regex(/^\d{1,9}$/);
const entity = ["entities", "full-graph"];
const paper = ["paper-rag"];
const full = ["full-graph"];
const range = z.object({
  offset: z.number().int().nonnegative().optional(),
  find: z.string().trim().min(1).max(160).optional(),
});
function tool(allowed: string[], description: string, shape: z.ZodRawShape, paged = false, graph?: { shape: z.ZodRawShape; description: string }) {
  const schema = (s: z.ZodRawShape) => z.strictObject(paged ? { ...s, ...range.shape } : s);
  const suffix = paged ? " Long responses are paged. Use offset=nextOffset for more or find for a literal, case-insensitive passage." : "";
  return {
    allowed, paged,
    description: description + suffix,
    schema: schema(shape),
    // Parameters and wording only the graph arm gets. Other arms never see them listed and cannot pass them.
    graph: graph && { description: description + " " + graph.description + suffix, schema: schema({ ...shape, ...graph.shape }) },
  };
}
const paperView = ["index", "subgroups", "full"] as const;
const paperResults = {
  pmid, view: z.enum(paperView).optional(),
  canonicalEndpoint: z.enum(CANONICAL_ENDPOINTS).optional(),
  subgroupOnly: z.boolean().optional(), safetyOnly: z.boolean().optional(),
  resultIds: z.array(key).min(1).max(50).optional(),
};
// Graph arm only: what a protocol spec's gate obliges. A trial's entry bar describes whom the evidence covers.
const GATE_STRENGTH = "In studyLineage.protocolSpecs, gateStrength \"trial-eligibility\" means whom the trial enrolled, so the population " +
  "its evidence covers; it is not a treatment contraindication, and falling outside it does not bar treatment. " +
  "Only \"safety-contraindication\" marks a safety bar; \"label-indication\", \"consensus-recommendation\" and " +
  "\"conclusion-condition\" say what a label, a panel or a study's authors covered.";
const spec = new Map([
  ["search_papers", tool(paper, "Find papers by title, author, text or PMID.", { query: key, limit })],
  ["read_paper", tool(paper, "Read one paper's available excerpts.", { pmid }, true)],
  ["search_entities", tool(entity, "Find records by name, text, PMID or NCT. Optional kind e.g. paper, trial, drug.", { query: key, kind: key.optional(), limit })],
  ["get_entity", tool(entity, "Read an entity by the exact id returned by search_entities. A PMID is not an entity id.", { id: key }, true,
    { shape: {}, description: GATE_STRENGTH })],
  ["get_paper_results", tool(entity, "Read extracted numeric results by PMID digits. Replies are normalized: a paper header with study lineage, then shared, then results, then the groups, endpoints, populations and biomarkers they name by key. paper.defaults gives values most results share; a result without that field has the default. view=full gives source passages and context. paper.sourceAnchor supplies common source fields. In any view, a passage or block several results use appears once under shared, which comes before the results, and is referenced as @key (\"@s1\" is shared.s1). view=index gives compact estimates, and is the default when the full reply would be long (the header says so). view=subgroups adds subgroup families and interaction tests. Narrow with canonicalEndpoint, subgroupOnly, safetyOnly or resultIds. Filters combine with AND: a result is returned only if it passes every filter given. When filters narrow the reply, the header can list unmatchedResultIds (ids this paper lacks), availableCanonicalEndpoints and unreviewedCanonicalCount (results whose endpoint has no reviewed canonical id, which no canonicalEndpoint filter matches). A resultIds read leaves out the study lineage.",
    paperResults, true, {
      shape: { view: z.enum([...paperView, "conflicts"]).optional(), onlyConflicts: z.boolean().optional() },
      description: "Where the source prints a different value, the header lists the result ids under conflicts. Use onlyConflicts or view=conflicts to read only those rows; they combine with the other filters by AND. " + GATE_STRENGTH,
    })],
  ["search_claims", tool(full, "Find claims with cited PMIDs, cohort IDs and decision models by keywords. Filter by cancer or drug ID or kind (including absence, cohort, model).", { query: key.optional(), cancer: key.optional(), drug: key.optional(), kind: key.optional(), limit })],
  ["get_claim", tool(full, "Open a claim with its evidence and limitations. Use view=map for linked premises, PMIDs, cohorts, objections and later results.", {
    id: key, view: z.enum(["map", "full"]).optional(),
  }, true)],
  ["create_claim", tool(full, "Create a session-only inference from opened claims. Use a unique draft- prefixed kebab-case id and state a limitation.", claimInput.shape)],
  ["create_decision", tool(full, "Compare 2–5 choices using a unique draft- prefixed modelId. Link opened claim IDs under supports or opposes for each option, including a draft claim. Use [] for an empty side. Add patientQuestions for unknowns only the patient or care team can settle (ask = who, question = what to check, impact = how it changes the choice). Set revises to a previous draft decision ID to inherit its open questions. No treatment or safety validation.", decisionInput.shape)],
  ["get_cohort", tool(full, "Read population relationships and protocol eligibility. " + GATE_STRENGTH, { id: key }, true)],
  ["get_supersession", tool(full, "Trace earlier and later estimates by result ID or PMID.", { resultIdOrPmid: key }, true)],
  ["evaluate_decision", tool(full, "Compare options and validate each plan. Supply modelId alone to see acceptable situation fields and options. Supply modelId and fieldQuery alone to find categorical input names and values by substring. Situation uses cancer ID and arrays of categorical values. Atoms are measurements or history.", {
    modelId: key, fieldQuery: key.optional(), patientSituation: z.record(key, z.unknown()).optional(),
    priorDrugs: z.array(key).optional(), atoms: z.record(key, z.union([key, z.number()])).optional(),
    selectedOptionIds: z.array(key).min(1).optional(),
  }, true)],
]);

// Added to two graph-arm descriptions only in protocol runs, where `reason` also reads the standalone decision gates
// (argument-tools.ts). No tool is added for them: the per-arm tool count is pinned at ablation.test.ts:142. Without `protocols` the descriptions are the ones every earlier run had, byte for byte.
const GATE_DESCRIPTIONS: Record<string, string> = {
  search_claims: " kind=gate lists standalone safety and eligibility decision gates by the query alone: the cancer and drug filters do not apply to gates.",
  get_claim: " With view=map it also lists decision gates. An id that is no claim opens a standalone decision gate, or a protocol spec such gates cite.",
};

// The graph arm can also use entity tools. Its name alone says nothing about
// which evidence a model actually consulted.
export function graphOnly(name: string) {
  const rule = spec.get(name);
  return !!rule && rule.allowed.includes("full-graph") && !rule.allowed.includes("entities");
}

export const writesDraft = (name: string) => name === "create_claim" || name === "create_decision";

export const questionInput = z.strictObject({
  question: key, provisional: z.string().trim().min(1).max(2400), forecast: z.string().trim().min(1).max(1800),
});
export function listTools(arm: Arm, writable = false, consult = false, protocols = false) {
  const tools = [...spec].filter(([name, t]) => t.allowed.includes(arm) && (writable || !writesDraft(name))).map(([name, t]) => {
    const rule = arm === "full-graph" && t.graph ? t.graph : t;
    const gates = arm === "full-graph" && protocols ? GATE_DESCRIPTIONS[name] ?? "" : "";
    return {
      name, description: arm === "full-graph" && name === "get_paper_results"
        ? rule.description + " Follow citingClaims with get_claim to check objections and eligibility, and supersededBy for updates."
        : rule.description + gates,
      inputSchema: z.toJSONSchema(rule.schema, { target: "draft-7" }),
    };
  });
  if (consult) tools.push({
    name: "ask_care_team",
    description: "Commit once, at the end. Give your provisional recommendation with evidence, one question about a single missing fact and your forecast for two possible replies. The coordinator will deliver a reply in the next turn.",
    inputSchema: z.toJSONSchema(questionInput, { target: "draft-7" }),
  });
  return tools;
}

export async function invoke(arm: Arm, name: string, args: unknown, protocols = false, session?: GraphSession) {
  const t = spec.get(name);
  if (!t?.allowed.includes(arm) || (writesDraft(name) && !session)) throw new Error("Tool unavailable");
  const parsed = (arm === "full-graph" && t.graph ? t.graph.schema : t.schema).safeParse(args);
  if (!parsed.success || (parsed.data.fieldQuery && ["patientSituation", "priorDrugs", "atoms", "selectedOptionIds"]
    .some(k => parsed.data[k] !== undefined))) throw new Error("Invalid arguments");
  if (writesDraft(name)) return session!.create(name, parsed.data);
  // Initialize stdio before loading the corpus. No benchmark tasks or grader imported.
  const { lookup } = await import("./corpus");
  return lookup(arm, name, parsed.data, protocols, arm === "full-graph" ? session : undefined);
}

// Oversized MCP replies can be moved to a file by the CLI. The isolated model
// has no file reader. Window the *already projected* output, never the source
// records, so a text search cannot reveal fields hidden from this arm.
export function readPage(text: string, options: z.infer<typeof range>) {
  const size = 12_000, { find, offset = 0 } = options;
  if (!offset && !find && text.length <= size) return text;
  if (offset > 0 && offset >= text.length) throw Error("Invalid arguments");
  let start = offset;
  if (find) {
    const exact = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu");
    const index = text.slice(offset).search(exact);
    if (index < 0) return "No literal match in the requested text range.";
    start += Math.max(0, index - 1500);
  }
  // Keep surrogate pairs together. Repeating each returned nextOffset must
  // reconstruct the original text byte for byte, including JSON punctuation.
  const low = (i: number) => /[\uD800-\uDBFF]/.test(text.charAt(i - 1)) && /[\uDC00-\uDFFF]/.test(text.charAt(i));
  if (low(start)) start--;
  let end = Math.min(start + size, text.length);
  if (low(end)) end--;
  const more = end < text.length ? ", nextOffset=" + end : ", end of result";
  return "[Text offset=" + start + more + "]\n" + text.slice(start, end);
}

// Diagnostic only. Count explicitly requested papers and identifiers visible
// on a returned page, including pointers to other reports. Never load the
// answer key here. A mention cannot establish that any claim was verified.
const idsInText = (text: string) => {
  const ids = new Set<string>();
  for (const m of text.matchAll(/\bNCT[- :#]*(\d{8})\b/gi)) ids.add("NCT" + m[1]);
  for (const m of text.matchAll(/\bpmid\b["\s:#]*(\d{1,9})\b/gi)) ids.add(m[1]);
  return ids;
};
export function identifiersInRead(tool: string, args: unknown, text: string) {
  if (tool.startsWith("search_") || writesDraft(tool)) return [];
  const ids = idsInText(text);
  if ((tool === "get_paper_results" || tool === "read_paper") && args && typeof args === "object" &&
    "pmid" in args && typeof args.pmid === "string") ids.add(args.pmid);
  return [...ids];
}

// Identifiers a search reply shows the model (entity summaries and claim hits carry PMIDs). They are leads. The
// model has not asked for the record behind them, so they are logged apart (seenIds) and never count as requested.
// The grader allows only requestedIds (corpus.identifiersRequested). readIds stay a diagnostic of every id a page showed.
export function identifiersInSearch(tool: string, text: string) {
  return tool.startsWith("search_") ? [...idsInText(text)] : [];
}

const request = z.object({
  jsonrpc: z.literal("2.0"), id: z.union([z.string(), z.number(), z.null()]).optional(),
  method: z.string(), params: z.record(z.string(), z.unknown()).optional(),
});

// A transport reconnect cannot restore spent lookups. Each invocation has
// its own log and one stdio server. There is no cross-question state.
export function lookupBudget(limit: number, log?: string) {
  const spent = log && existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean).length : 0;
  return { remaining: Math.max(0, limit - spent) };
}
export async function handle(arm: Arm, line: string, log?: string, budget?: ReturnType<typeof lookupBudget>, protocols = false, session?: GraphSession | (() => Promise<GraphSession>), consult = false) {
  const failure = (code: number, message: string, id: unknown = null) =>
    ({ jsonrpc: "2.0", id, error: { code, message } });
  let raw: unknown;
  try { raw = JSON.parse(line); } catch { return failure(-32700, "Parse error"); }
  const parsed = request.safeParse(raw);
  if (!parsed.success) return failure(-32600, "Invalid request");
  const { id, method, params = {} } = parsed.data;
  if (id === undefined) return;
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id, result });
  switch (method) {
    case "initialize":
      return ok({
        protocolVersion: ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"].includes(String(params.protocolVersion))
          ? params.protocolVersion : "2025-11-25",
        capabilities: { tools: {} }, serverInfo: { name: "onco", version: "1.0.0" },
      });
    case "ping": return ok({});
    case "tools/list": return ok({ tools: listTools(arm, !!session, consult, protocols) });
    case "tools/call": {
      const tool = typeof params.name === "string" ? params.name : "";
      const args = params.arguments ?? {};
      let draftRead = false;
      let matches:
        | { id: string; kind: string; statement: string }[]
        | { pmid: string; title: string; year?: number }[]
        | undefined;
      let text: string, originalBytes: number | undefined, isError = false, found = false;
      const asking = consult && tool === "ask_care_team";
      const blocked = !asking && budget?.remaining === 0;
      if (asking) {
        // No case bank, replies or rubric in this process. The runner reads
        // the first valid commitment from the durable journal after exit.
        const prior = log && existsSync(log) && readFileSync(log, "utf8").split("\n").filter(Boolean)
          .some(line => { const e = JSON.parse(line); return e.tool === tool && e.found; });
        found = !!log && !prior && questionInput.safeParse(args).success;
        isError = !found;
        text = found ? "Recorded. End this turn now." : prior ? "Question already recorded." : "Invalid arguments";
      } else if (blocked) {
        text = "Lookup allowance exhausted. Answer now using available evidence. Leave unknown fields null.";
        isError = true;
      } else try {
        if (budget) budget.remaining--;
        if (typeof session === "function") session = await session();
        const value = await invoke(arm, tool, args, protocols, session);
        // Keep the ranked search projection separate from identifiers actually read.
        if (log && tool === "search_claims" && Array.isArray(value)) {
          matches = value.map(({ id, kind, statement }) => ({ id, kind, statement }));
        } else if (log && tool === "search_papers" && typeof value === "string") {
          const { searchPapers } = await import("./corpus");
          matches = searchPapers(args as import("./corpus").Args).map(p => ({
            pmid: p.pmid!,
            title: p.name,
            ...(typeof p.year === "number" && Number.isFinite(p.year) ? { year: p.year } : {}),
          }));
        }
        found = value != null && value !== "" && !(Array.isArray(value) && !value.length) &&
          !(tool === "get_paper_results" && value.paper?.returned === 0) &&
          !(typeof value === "object" && "invalidSituation" in value);
        text = typeof value === "string" ? value : JSON.stringify(value ?? null);
        if (spec.get(tool)?.paged) {
          const page = readPage(text, range.parse(args));
          if (page === "No literal match in the requested text range.") found = false;
          if (page !== text) originalBytes = Buffer.byteLength(text);
          text = page;
        }
        if (found && session && (tool === "get_claim" || tool === "evaluate_decision")) {
          const target = args as {id: string; modelId: string};
          const id = (tool === "get_claim" ? target.id : target.modelId).trim();
          if (tool === "get_claim") session.open(id);
          draftRead = session.has(id);
        }
      } catch (error) {
        isError = true;
        text = error instanceof DraftError ? error.message : error instanceof Error && ["Tool unavailable", "Invalid arguments"].includes(error.message)
          ? error.message : "Lookup failed. Check IDs and input schema.";
      }
      // Identifiers the model itself asked for (its PMID argument, or the paper or trial entity it opened).
      const requestedIds = found && !isError && !draftRead && !asking
        ? (await import("./corpus")).identifiersRequested(tool, args as import("./corpus").Args) : [];
      if (budget && !blocked) text += "\n[Evidence lookups remaining: " + budget.remaining + "]";
      if (log) appendFileSync(log, JSON.stringify({
        ts: new Date().toISOString(), arm, tool, args, matches, sessionKind: "eval", sessionKey: typeof session === "function" ? undefined : session?.key, ...(draftRead && { draftRead }),
        readIds: found && !isError && !draftRead ? identifiersInRead(tool, args, text) : [],
        ...(found && !isError && identifiersInSearch(tool, text).length ? { seenIds: identifiersInSearch(tool, text) } : {}),
        ...(found && !isError && requestedIds.length ? { requestedIds } : {}), resultBytes: Buffer.byteLength(text), originalBytes, isError, found, ...(budget && { blocked, remaining: budget.remaining }),
      }) + "\n");
      return ok({ content: [{ type: "text", text }], isError });
    }
    default: return failure(-32601, "Method not found", id);
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    consult: { type: "boolean" }, "session-kind": { type: "string" }, "read-only": { type: "boolean" }, resume: { type: "string" },
    session: { type: "string" }, protocols: { type: "boolean" }, arm: { type: "string" }, log: { type: "string" }, lookups: { type: "string" } } });
  const arm = z.enum(["paper-rag", "entities", "full-graph"]).parse(values.arm);
  const budget = values.lookups === undefined ? undefined :
    lookupBudget(z.coerce.number().int().positive().parse(values.lookups), values.log);
  let session: (() => Promise<GraphSession>) | undefined;
  const policy = launchPolicy(arm, values);
  if (policy.kind !== "readonly") {
    // Answer the MCP handshake before loading the corpus.
    let active: GraphSession | undefined;
    session = async () => {
      if (active) return active;
      const { argumentGraph, decisionModels } = await import("../../src/data/reasoning");
      if (policy.kind === "user") return active = userSession(argumentGraph(), decisionModels, policy.resume);
      const graph = new GraphSession(policy.key, argumentGraph(), decisionModels);
      if (values.log && existsSync(values.log)) {
        graph.restore(readFileSync(values.log, "utf8").split("\n").filter(Boolean).map(line => JSON.parse(line)));
      }
      return active = graph;
    };
  }
  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    if (!line.trim()) continue;
    const response = await handle(arm, line, values.log, budget, values.protocols, session, values.consult);
    if (response) process.stdout.write(JSON.stringify(response) + "\n");
  }
}

if (process.argv[1]?.endsWith("/mcp-server.ts")) void main();
