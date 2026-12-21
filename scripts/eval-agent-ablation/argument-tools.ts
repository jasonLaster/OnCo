import type { GraphSession } from "./session-graph";
import { argumentGraph, decisionModels } from "../../src/data/reasoning";
import { interventionKey } from "../../src/lib/reasoning/argument";
import { compareOptionsForBoard, envelopeGraph } from "../../src/lib/reasoning/tumor-board";
import { resolveCohortEnvelope } from "../../src/lib/reasoning/enrolment-envelope";
import { validatePlan } from "../../src/lib/reasoning/reasoner";
import { DIMENSIONS, DIMENSION_NAMES, SituationSchema, dimensionInScope, situationDimensions } from "../../src/lib/reasoning/situation";
import { evaluateDecision, optionSituations } from "../../src/lib/reasoning/decision";
import { rank, resultIndex, type Args } from "./corpus";
import { cohortEligibility, cohortLineage, protocolSummary } from "./study-lineage";
import { gateIndex } from "../../src/lib/reasoning/decision-gate-index";
import { flagshipDecisionGates } from "../../src/data/reasoning/protocol-specs-flagship";
import { protocolSpecsAuthored } from "../../src/data/reasoning/protocol-specs-authored";

/**
 * Decision gates a reader can reach. The edition holds no claim with `decisionGates`, so the authored flagship gates are
 * read standalone, by the claim ids they name (decision-gate-index.ts). Until they are attached in Convex they are
 * code-side content, not edition content, so they follow the authored specs they cite: served only with `protocols`
 * (the eval's `--protocols` flag, on for chart and clinical-case suites). Without it `reason` uses `noGates`, an empty
 * index, and every gate read is as it was before the gates existed: the core and briefs suites keep their baselines.
 */
const authoredGates = gateIndex(flagshipDecisionGates, protocolSpecsAuthored);
const noGates = gateIndex([], []);
type GateIndex = typeof authoredGates;
type Gate = (typeof flagshipDecisionGates)[number];
/** A gate as a navigation entry: its id, strength and the met branch. `get_claim` on its id gives the rest. */
const gateBrief = ({ id, gateStrength, branches }: Gate) => ({ id, gateStrength, met: branches.met });
const GATE_NOTE = "Standalone gate: authored beside the edition. No claim in it holds this gate in decisionGates, so it is returned by the " +
  "claim ids and spec ids it names. It states a rule of the cited label or protocol, not this patient's facts: check each trigger against the chart.";

/** `get_claim` on an id that is no claim: a standalone gate, or a spec some standalone gate cites. */
function gateLookup(gates: GateIndex, id: string, g: ReturnType<typeof argumentGraph>) {
  const gate = gates.gate(id);
  if (gate) {
    return { kind: "decision-gate", origin: "standalone", note: GATE_NOTE, ...gates.resolve(gate),
      claims: gate.claimIds.map(c => ({ id: c, statement: g.claims.get(c)?.statement })) };
  }
  const spec = gates.spec(id);
  const citing = gates.gatesForSpec(id);
  if (!spec || !citing.length) return null;
  return { kind: "protocol-spec", note: "A spec cited by standalone decision gates. Open a gate by id with get_claim for its branches and reversal triggers.",
    spec: protocolSummary(spec), gates: citing.map(gateBrief) };
}

function search(a: Args, g: ReturnType<typeof argumentGraph>, models: typeof decisionModels, gates: GateIndex) {
  const hits: { id: string; kind: string; statement: string; keywords: string }[] = [];
  for (const c of g.claims.values()) {
    if ((a.kind && a.kind !== c.kind) || (a.cancer && c.situation.cancer !== a.cancer)) continue;
    const drugs = [...c.intervention, ...c.comparator].map(interventionKey);
    if (a.drug && !drugs.includes(a.drug)) continue;
    const refs = c.evidence.flatMap(e => e.result ? [e.result, g.results.get(e.result)?.pmid] : []);
    const related = c.searches.flatMap(s => [s.reading, ...(s.ongoingTrials ?? [])]);
    const assumptions = c.assumptions?.flatMap(x => [x.id, x.kind, x.statement, ...x.bridges, x.untestedPer ?? ""]) ?? (c.assumption ? [c.assumption] : []);
    hits.push({ id: c.id, kind: c.kind, statement: c.statement,
      keywords: [c.situation.cancer, ...drugs, ...refs, ...c.premises, ...related, ...assumptions].join(" ") });
  }
  // Gates join the search only when asked for (kind "gate"): a generic drug query would otherwise fill its limit with them.
  // A gate names no cancer or drug, so those two filters do not apply to gates: they are listed by the query alone.
  if (a.kind === "gate") {
    for (const gate of gates.standalone) {
      const cited = gate.specIds.flatMap(id => gates.spec(id) ?? []);
      hits.push({ id: gate.id, kind: "gate", statement: gate.branches.met,
        keywords: [gate.authorityKind, gate.gateStrength, ...gate.specIds, ...gate.claimIds,
          ...cited.flatMap(x => [x.studyLabel ?? "", x.pmid ?? "", x.nctId ?? ""]), ...gate.reversalTriggers.map(t => t.specimenOrVerification)].join(" ") });
    }
  }
  if ((!a.kind || a.kind === "cohort") && !a.drug && !a.cancer) {
    for (const c of g.cohorts.values()) hits.push({ id: c.id, kind: "cohort", statement: c.description, keywords: c.trial ?? "" });
  }
  if (!a.kind || a.kind === "model") {
    for (const m of models) {
      if (a.cancer && m.situation.cancer !== a.cancer) continue;
      const drugs = m.options.flatMap(o => o.intervention.map(interventionKey));
      if (a.drug && !drugs.includes(a.drug)) continue;
      hits.push({ id: m.id, kind: "model", statement: m.situation.cancer,
        keywords: [m.title, ...drugs, ...m.options.map(o => o.label)].join(" ") });
    }
  }
  return rank(hits, a, h => [h.id, h.statement, h.keywords].join(" "))
    .map(({ id, kind, statement }) => {
      const claim = g.claims.get(id);
      if (!claim) {
        const gate = kind === "gate" ? gates.gate(id) : undefined;
        return gate ? { id, kind, statement, specIds: gate.specIds, claimIds: gate.claimIds } : { id, kind, statement };
      }
      const pmids = claim.evidence.map(e => e.result && g.results.get(e.result)?.pmid).filter(Boolean);
      const claimGates = gates.gatesForClaim(id, claim.decisionGates).map(x => x.gate.id);
      return { id, kind, statement, pmids: [...new Set(pmids)], premises: claim.premises, ...(claimGates.length && { decisionGates: claimGates }) };
    });
}

type ClaimLink = { id: string; objections?: string[] };
let citations: Map<string, ClaimLink[]> | undefined;

// Reverse only explicit result links. A second estimate from the same
// paper can have a different population or no claim at all. The graph is
// immutable for the lifetime of this stdio process.
export function citingClaims(row: object) {
  if (!("id" in row) || typeof row.id !== "string" || !row.id) return;
  if (!citations) {
    const graph = argumentGraph();
    citations = new Map();
    for (const claim of graph.claims.values()) {
      const results = new Set(claim.evidence.flatMap(e => e.result ? [e.result] : []));
      if (!results.size) continue;
      const objections = graph.defeatersOn(claim).map(d => d.id);
      const link = { id: claim.id, ...(objections.length > 0 && { objections }) };
      for (const result of results) {
        const links = citations.get(result) ?? [];
        links.push(link);
        citations.set(result, links);
      }
    }
  }
  return citations.get(row.id);
}

// Links belong to individual estimates. A later paper can update one
// endpoint without updating another outcome or the same time horizon.
export function resultUpdate(row: object) {
  if (!("id" in row) || typeof row.id !== "string" || !row.id) return;
  const g = argumentGraph();
  const result = g.supersededBy(row.id);
  const pmid = result && g.results.get(result)?.pmid;
  if (pmid) return { result, pmid, sameEstimand: g.supersededForEstimand(row.id) };
}

function trace(key: string) {
  const g = argumentGraph();
  const queue = g.results.has(key) ? [key] : [...g.results].filter(([, r]) => r.pmid === key).map(([id]) => id);
  const seen = new Set<string>();
  const chain = [];
  for (const id of queue) {
    if (seen.has(id)) continue;
    seen.add(id);
    const row = g.results.get(id);
    if (!row) continue;
    const { pmid, result } = row;
    const supersedes = "supersedes" in result ? result.supersedes : undefined;
    const supersededBy = g.supersededBy(id);
    chain.push({ id, pmid, supersedes, supersededBy,
      endpoint: "endpoint" in result ? result.endpoint : undefined,
      estimate: "estimate" in result ? result.estimate : undefined,
      cohort: "cohort" in result ? result.cohort : undefined });
    if (supersedes) queue.push(supersedes);
    if (supersededBy) queue.push(supersededBy);
  }
  return chain;
}

/** `protocols` is the eval's opt-in study-notes condition: only then does a cohort's lineage carry the authored specs, and only then are the standalone decision gates read. */
export async function reason(name: string, a: Args, session?: GraphSession, protocols = false) {
  const g = session?.graph ?? argumentGraph();
  const models = session?.models ?? decisionModels;
  const id = a.id ?? "";
  const gates = protocols ? authoredGates : noGates;
  switch (name) {
    case "search_claims": return search(a, g, models, gates);
    case "get_claim": {
      const c = g.claims.get(id);
      if (!c) return gateLookup(gates, id, g);
      if (session?.has(id)) return {
        status: "Unreviewed session inference", ...c, standing: g.standing(id),
        sources: c.premises.map(p => ({ id: p, statement: g.claims.get(p)?.statement, doubts: g.doubts(g.claims.get(p)!) })),
      };
      // Attached gates and the standalone gates that name this claim. The map lists each with its branches; open one by
      // id for its triggers. A claim without gates gains no field.
      const claimGates = gates.gatesForClaim(id, c.decisionGates);
      // Keep pointers to both supporting and contrary evidence. The compact
      // view is for navigation. The original record is still available.
      if (a.view === "map") return {
        id, kind: c.kind, statement: c.statement, situation: c.situation,
        premises: c.premises.map(p => ({ id: p, statement: g.claims.get(p)?.statement })),
        assumptions: c.assumptions ?? c.assumption,
        objections: g.defeatersOn(c).map(d => ({ id: d.id, status: d.status, statement: d.statement, basis: d.basis })),
        evidence: c.evidence.map(e => {
          const row = e.result ? g.results.get(e.result) : undefined;
          const r = row?.result;
          return { ...e, pmid: row?.pmid, gaps: g.lineGaps(c, e),
            ...(r && resultIndex(r)),
            laterResult: e.result ? g.supersededBy(e.result) : undefined };
        }),
        searches: c.searches,
        ...(claimGates.length && { decisionGates: claimGates.map(({ origin, gate }) => ({ origin, ...gateBrief(gate) })) }),
      };
      return { ...c, defeaters: g.defeatersOn(c), doubts: g.doubts(c),
        ...(claimGates.length && { decisionGates: claimGates.map(({ origin, gate }) => ({ origin, ...gates.resolve(gate) })) }),
        ongoingTrials: c.searches.flatMap(s => s.ongoingTrials ?? []),
        evidence: c.evidence.map(e => ({ ...e, gaps: g.lineGaps(c, e),
          cited: e.result ? g.results.get(e.result) : undefined })) };
    }
    case "get_cohort": {
      const eg = envelopeGraph(g);
      const cohort = eg.cohorts.get(id);
      if (!cohort) return null;
      // The quoted envelope as the board reads it, then where its bounds came from, the registry rows' protocol notes
      // and the cohort's relatives and trial reports. Session drafts never add cohorts, so the shared graph serves.
      const [eligibility, studyLineage] = await Promise.all([cohortEligibility(id), cohortLineage(id, { protocols })]);
      return { ...cohort, envelope: resolveCohortEnvelope(eg, id).envelope,
        ...(eligibility && { eligibility }), ...(studyLineage && { studyLineage }) };
    }
    case "get_supersession": return trace(a.resultIdOrPmid!);
    case "evaluate_decision": {
      const model = models.find(m => m.id === a.modelId);
      if (!model) return null;
      if (session?.has(model.id)) {
        // Draft decisions compare arguments only. Do not imply medical eligibility
        // or safety from a model authored without validated patient gates.
        const patientQuestions = session.patientQuestions(model.id);
        return { id: model.id, title: model.title,
          ...(patientQuestions?.length && { patientQuestions }),
          status: "Unreviewed session comparison. No eligibility, treatment or safety assessment.",
          options: evaluateDecision(g, model, model.situation).map(({ id, label, argumentsFor, argumentsAgainst }) =>
            ({ id, label, argumentsFor, argumentsAgainst })) };
      }
      // Let callers discover the schema, including gates absent from the
      // model's entry criteria, without guessing patient values.
      const fields = situationDimensions(model.situation, ...model.options.flatMap(optionSituations));
      if (a.fieldQuery) {
        const q = a.fieldQuery.toLowerCase().replace(/[^a-z0-9]/g, "");
        return DIMENSION_NAMES.filter(k => fields.includes(k) || dimensionInScope(k, model.situation.cancer))
          .filter(k => q && [k, ...DIMENSIONS[k]].some(term => term.toLowerCase().replace(/[^a-z0-9]/g, "").includes(q)))
          .map(field => ({ field, values: DIMENSIONS[field] }));
      }
      if (!a.patientSituation) return { ...model, inputGuide: {
        cancer: model.situation.cancer, categoricalArrays: Object.fromEntries(fields.map(f => [f, DIMENSIONS[f]])),
        otherFields: "Use fieldQuery with part of a field name or category to look up additional situation inputs.",
      } };
      const parsed = SituationSchema.safeParse(a.patientSituation);
      if (!parsed.success) return { invalidSituation: parsed.error.issues };
      const patient = parsed.data;
      const options = { priorDrugs: a.priorDrugs, atoms: a.atoms };
      const board = compareOptionsForBoard(g, model, patient, options);
      const selections = a.selectedOptionIds ? [a.selectedOptionIds] : model.options.map(o => [o.id]);
      const plans = selections.map(ids => ({
        ids, ...validatePlan(g, model, patient, ids, a.priorDrugs ?? [], options),
      }));
      return { board: { ...board, options: board.options.map(({ id, verdict, safety, enrolment, caveats }) =>
        ({ id, verdict, safety, enrolment, caveats })) }, plans };
    }
    default: throw new Error("Tool unavailable");
  }
}
