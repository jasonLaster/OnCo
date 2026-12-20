import { z } from "zod";
import { ClaimSchema } from "../../src/lib/reasoning/argument-schema";
import type { ArgumentGraph } from "../../src/lib/reasoning/argument";
import { DecisionModelSchema, type DecisionModel } from "../../src/lib/reasoning/decision-schema";

const ref = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(180);
const draftId = ref.regex(/^draft-/);
const text = z.string().trim().min(1).max(600);
const refs = z.array(ref).max(6);
export const claimInput = z.strictObject({
  id: draftId, statement: text, premises: refs.min(1), limitation: text,
});
const patientQuestion = z.strictObject({
  ask: text, question: text, impact: text,
});
type PatientQuestion = z.infer<typeof patientQuestion>;
export const decisionInput = z.strictObject({
  revises: draftId.optional(),
  patientQuestions: z.array(patientQuestion).max(4).optional(),
  modelId: draftId, title: text,
  options: z.array(z.strictObject({
    id: ref, label: text, supports: refs, opposes: refs,
  })).min(2).max(5),
});
export type Draft = z.infer<typeof claimInput> | z.infer<typeof decisionInput>;
export class DraftError extends Error {}

// One capability per answer, selected by the runner, never by a tool argument.
// Only the process-local derived graph is writable. Its journal is the existing
// answer audit. Reconnection replays this key's successful events in order.
export class GraphSession {
  private opened = new Set<string>();
  private created = new Set<string>();
  // Patient-specific unknowns are neither claims nor evidence. Literature
  // lookups cannot close them. Each revision retains its parent's questions.
  private questions = new Map<string, readonly PatientQuestion[]>();

  patientQuestions(modelId: string) { return this.questions.get(modelId); }

  graph: ArgumentGraph;
  models: DecisionModel[];
  constructor(readonly key: string, base: ArgumentGraph, models: DecisionModel[]) {
    this.graph = base;
    this.models = models.slice();
  }

  restore(events: { sessionKey?: string; tool: string; args: unknown; found: boolean; isError: boolean }[]) {
    for (const e of events) {
      if (e.sessionKey !== this.key || !e.found || e.isError) continue;
      if (e.tool === "get_claim") this.open((e.args as {id:string}).id.trim());
      if (e.tool === "create_claim" || e.tool === "create_decision") this.create(e.tool, e.args);
    }
  }

  open(id: string) {
    if (this.graph.claims.has(id)) this.opened.add(id);
  }

  has(id: string) { return this.created.has(id); }

  private premise(id: string) {
    const c = this.graph.claims.get(id);
    if (!c || (!this.opened.has(id) && !this.has(id))) throw new DraftError("Open each premise with get_claim first. Missing " + id);
    return c;
  }

  create(tool: string, args: unknown) {
    if (this.created.size >= 12) throw new DraftError("Session limit reached (12 drafts).");
    const g = this.graph;
    const draft = tool === "create_claim" ? claimInput.parse(args) : decisionInput.parse(args);
    const id = "id" in draft ? draft.id : draft.modelId;
    if (g.claims.has(id) || g.cohorts.has(id) || this.models.some(m => m.id === id)) throw new DraftError("Choose a new draft ID.");
    if ("premises" in draft) {
      const sources = draft.premises.map(p => this.premise(p));
      // A synthesis has premises and an explicit assumption, never primary evidence.
      const claim = ClaimSchema.parse({ id, kind: "translation", statement: draft.statement,
        situation: { cancer: sources[0].situation.cancer }, premises: [...new Set(draft.premises)], assumption: draft.limitation });
      this.graph = g.derive({ claims: [...g.claims.values(), claim], bindings: [...g.bindings.values()],
        cohorts: [...g.cohorts.values()], defeaters: g.defeaters, consumers: g.consumers, inputs: g.inputs });
    } else {
      if (new Set(draft.options.map(o => o.id)).size !== draft.options.length) throw new DraftError("Give each option a unique ID.");
      const ids = draft.options.flatMap(o => [...o.supports, ...o.opposes]);
      const anchor = ids.find(p => this.has(p) && g.claims.has(p));
      if (!anchor) throw new DraftError("Link at least one session claim to a decision option.");
      const situation = { cancer: this.premise(anchor).situation.cancer };
      const argument = (claim: string) => ({ claim, summary: this.premise(claim).statement });
      const options = draft.options.map(o => {
        if (!o.supports.length && !o.opposes.length) throw new DraftError("Link each option to a claim.");
        return { id: o.id, label: o.label, appliesTo: situation,
          argumentsFor: o.supports.map(argument), argumentsAgainst: o.opposes.map(argument) };
      });
      const inherited = draft.revises ? this.questions.get(draft.revises) : [];
      if (!inherited) throw new DraftError("Revise a decision from this session.");
      const questions = new Map(inherited.map(q => [q.question, q]));
      for (const q of draft.patientQuestions ?? []) {
        if (!questions.has(q.question)) questions.set(q.question, q);
      }
      this.models.push(DecisionModelSchema.parse({ id, title: draft.title, situation, options }));
      this.questions.set(id, [...questions.values()]);
    }
    this.created.add(id);
    return { id, status: "Unreviewed session draft", next: tool === "create_claim" ? "get_claim" : "evaluate_decision" };
  }
}
