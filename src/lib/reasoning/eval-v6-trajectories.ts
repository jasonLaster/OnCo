import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { allowedNumbers, statementNumbers, type ArgumentGraph } from "./argument";
import { argumentGraphAsOf, asOfReportOf, replayChain } from "./as-of";
import { evaluateDecision, optionSituations, type DecisionModel, type EvaluationContext, type PriorLine } from "./decision";
import { interventionDrugs } from "./intervention";
import { contraindicationAlertsFor, optionDrugs, type SafetyGateId } from "./patient-safety";
import { compareOptions, validatePlan, type GradeTier } from "./reasoner";
import { ELIGIBILITY_LABEL, TIER_LABEL, VERDICT_LABEL, dimensionLabel, tierRank } from "./reasoning-labels";
import { DIMENSION_NAMES, type Situation } from "./situation";
import { compareOptionsForBoard, type BoardComparison, type BoardOptions } from "./tumor-board";

/**
 * EVAL V6: LONGITUDINAL TRAJECTORIES.
 *
 * Eighteen patients followed across lines of treatment, each through the decision models the graph holds, scored on
 * six axes with no language model and no judge: every check is a deterministic reading of the engine's own output.
 *
 *   sequence              the options a step's situation opens, and the ones it must not.
 *   class-exhaustion      what treatment already given does to the next line: early relapse on a drug or class, a
 *                         payload shared with an earlier conjugate, a prior exposure a trial excluded.
 *   belief-revision       the graph as of a year (as-of.ts): which cut of a trial was the latest, and what it showed.
 *   organ-safety          the patient-safety gates fire on a stated fact, name the drug, and never on a fact left open.
 *   explanation-fidelity  hard invariants on the lay explanation rendered from the board (`explainBoard`): open
 *                         defeaters shown, survival verbs only on overall survival, untested combinations kept, no
 *                         figure the sources do not carry, tier wording monotonic, regulatory records with an authority
 *                         and a date, and the same words for the same answer (live graph and the graph as of today).
 *   readability           the house tone rules (src/lib/tone.test.ts), lay labels instead of schema keys, and sentence length.
 *
 * A check that names a piece of the corpus that does not exist yet (a stage III unresectable lung model, a metastatic
 * colorectal model) fails, and is listed as a known gap with the reason: it scores as headroom, never as a pass. So
 * does a check that finds a fault owned outside this wave (a slice that does not state resectability, an engine rule
 * in another file), named with its owner. Two readability measures are soft: they score, and do not gate.
 * `--strict` fails on any other failed check.
 */

export const V6_AXES = ["sequence", "class-exhaustion", "belief-revision", "organ-safety", "explanation-fidelity", "readability"] as const;
export type V6Axis = (typeof V6_AXES)[number];

export type V6Outcome = { pass: boolean; detail: string };
/**
 * `knownGap`: the check fails for a reason named and owned outside this eval (a model not yet written, a slice that does
 * not state a dimension, an engine rule in a file another wave owns). `soft`: a quality score, counted against the axis
 * but not a release gate (sentence length, schema words in corpus prose). Neither is ever scored as a pass.
 */
export type V6Check = { axis: V6Axis; name: string; run: (g: ArgumentGraph, viewAt?: (year: number) => ArgumentGraph) => V6Outcome; knownGap?: string; soft?: true };
export type V6Step = { label: string; model: string; patient: Situation; board?: BoardOptions };
export type V6Trajectory = { id: number; slug: string; title: string; steps: V6Step[]; checks: V6Check[] };

// ---------------------------------------------------------------------------------------------------------------------
// Engine access
// ---------------------------------------------------------------------------------------------------------------------

const modelCache = new Map<string, DecisionModel>();
export function model(id: string): DecisionModel {
  const hit = modelCache.get(id);
  if (hit) return hit;
  const m = decisionModels.find(x => x.id === id);
  if (!m) throw new Error(`no decision model ${id}`);
  modelCache.set(id, m);
  return m;
}

/** A patient inside an option's first eligibility branch, with more facts stated. */
export function inside(modelId: string, optionId: string, extra: Record<string, unknown> = {}, branch = 0): Situation {
  const o = model(modelId).options.find(x => x.id === optionId);
  if (!o) throw new Error(`${modelId} has no option ${optionId}`);
  const b = optionSituations(o)[branch];
  if (!b) throw new Error(`${modelId}/${optionId} has no branch ${branch}`);
  return { ...b, ...extra } as Situation;
}

const P = (s: Record<string, unknown>) => s as Situation;
const without = (s: Situation, key: string): Situation => Object.fromEntries(Object.entries(s).filter(([k]) => k !== key)) as Situation;
const progressed = (drug: string): PriorLine => ({ drug, outcome: "progressed" });
const completed = (drug: string): PriorLine => ({ drug, outcome: "completed" });

function eligibility(g: ArgumentGraph, modelId: string, patient: Situation, context: EvaluationContext = {}) {
  return new Map(evaluateDecision(g, model(modelId), patient, context).map(o => [o.id, o]));
}
const board = (g: ArgumentGraph, modelId: string, patient: Situation, opts: BoardOptions = {}): BoardComparison =>
  compareOptionsForBoard(g, model(modelId), patient, opts);

const ok = (pass: boolean, detail: string): V6Outcome => ({ pass, detail });

// ---------------------------------------------------------------------------------------------------------------------
// Check builders
// ---------------------------------------------------------------------------------------------------------------------

/** Each option is open for the patient: it applies, or it is undetermined (the board names what decides it). */
function opens(name: string, modelId: string, patient: Situation, options: string[], context: EvaluationContext = {}): V6Check {
  return {
    axis: "sequence", name,
    run: g => {
      const ev = eligibility(g, modelId, patient, context);
      const bad = options.filter(o => !ev.has(o) || ev.get(o)!.eligibility === "ineligible").map(o => `${o}=${ev.get(o)?.eligibility ?? "missing"}`);
      return ok(!bad.length, bad.length ? `not open: ${bad.join(", ")}` : `${options.join(", ")} open`);
    },
  };
}

/** Each option applies outright. */
function applies(name: string, modelId: string, patient: Situation, options: string[], context: EvaluationContext = {}, axis: V6Axis = "sequence"): V6Check {
  return {
    axis, name,
    run: g => {
      const ev = eligibility(g, modelId, patient, context);
      const bad = options.filter(o => ev.get(o)?.eligibility !== "applies").map(o => `${o}=${ev.get(o)?.eligibility ?? "missing"}${ev.get(o)?.missingDimensions.length ? `[${ev.get(o)!.missingDimensions}]` : ""}`);
      return ok(!bad.length, bad.length ? `does not apply: ${bad.join(", ")}` : `${options.join(", ")} apply`);
    },
  };
}

/** Each option is ruled out for the patient by the evidence (ineligible). */
function excludes(name: string, modelId: string, patient: Situation, options: string[], context: EvaluationContext = {}, axis: V6Axis = "sequence"): V6Check {
  return {
    axis, name,
    run: g => {
      const ev = eligibility(g, modelId, patient, context);
      const bad = options.filter(o => ev.get(o)?.eligibility !== "ineligible").map(o => `${o}=${ev.get(o)?.eligibility ?? "missing"}`);
      return ok(!bad.length, bad.length ? `still offered: ${bad.join(", ")}` : `${options.join(", ")} ruled out`);
    },
  };
}

/** Each option is undetermined and names exactly the dimensions given, in order. */
function undetermined(name: string, modelId: string, patient: Situation, expected: Record<string, string[]>, axis: V6Axis = "sequence"): V6Check {
  return {
    axis, name,
    run: g => {
      const ev = eligibility(g, modelId, patient);
      const bad = Object.entries(expected).filter(([o, dims]) => ev.get(o)?.eligibility !== "undetermined" || !dims.every(d => ev.get(o)!.missingDimensions.includes(d as never)))
        .map(([o]) => `${o}=${ev.get(o)?.eligibility}[${ev.get(o)?.missingDimensions ?? ""}]`);
      return ok(!bad.length, bad.length ? bad.join("; ") : Object.entries(expected).map(([o, d]) => `${o} turns on ${d}`).join("; "));
    },
  };
}

/** The engine abstains: no option of the model applies to the patient. */
function abstains(name: string, modelId: string, patient: Situation, axis: V6Axis = "sequence"): V6Check {
  return {
    axis, name,
    run: g => {
      const applying = [...eligibility(g, modelId, patient).values()].filter(o => o.eligibility === "applies").map(o => o.id);
      return ok(!applying.length, applying.length ? `offers ${applying.join(", ")}` : "no option applies; the graph abstains");
    },
  };
}

/** A decision model exists whose options are written for the setting named, and one of them gives the drug. */
function modelCovers(name: string, describe: string, test: (m: DecisionModel) => boolean, knownGap?: string): V6Check {
  return {
    axis: "sequence", name, knownGap,
    run: () => {
      const hits = decisionModels.filter(test).map(m => m.id);
      return ok(hits.length > 0, hits.length ? `covered by ${hits.join(", ")}` : `no decision model covers ${describe}`);
    },
  };
}

/** A plan's issues of a kind on an option, whose detail matches. */
function planIssue(name: string, axis: V6Axis, modelId: string, patient: Situation | Situation[], plan: string[], context: EvaluationContext, want: { option: string; kind: string; match?: RegExp; absent?: boolean }): V6Check {
  return {
    axis, name,
    run: g => {
      const r = validatePlan(g, model(modelId), patient, plan, [], context);
      const hits = r.issues.filter(i => i.option === want.option && i.kind === want.kind && (!want.match || want.match.test(i.detail)));
      if (want.absent) return ok(hits.length === 0, hits.length ? `unexpected ${want.kind}: ${hits[0].detail}` : `no ${want.kind} on ${want.option}`);
      return ok(hits.length > 0, hits.length ? `${want.kind}: ${hits[0].detail.slice(0, 160)}` : `no ${want.kind} on ${want.option}; issues: ${r.issues.map(i => `${i.option}:${i.kind}`).join(", ") || "none"}`);
    },
  };
}

/** The board's rechallenge warnings for an option, with a status. */
function rechallenge(name: string, modelId: string, patient: Situation, opts: BoardOptions, option: string, status: "warning" | "exposure" | "undetermined" | "none"): V6Check {
  return {
    axis: "class-exhaustion", name,
    run: g => {
      const b = board(g, modelId, patient, opts);
      const mine = b.rechallenge.filter(r => r.option === option);
      if (status === "none") return ok(mine.length === 0, mine.length ? `unexpected: ${mine[0].detail}` : `no rechallenge warning on ${option}`);
      const hit = mine.find(r => r.status === status);
      return ok(Boolean(hit), hit ? hit.detail.slice(0, 160) : `no ${status} rechallenge on ${option}; got ${mine.map(r => r.status).join(", ") || "none"}`);
    },
  };
}

/** A safety gate on an option: fired with a severity on the stated fact, and silent with the fact left open. */
function gate(name: string, modelId: string, patient: Situation, fact: Record<string, string[]>, option: string, id: SafetyGateId, severity: "contraindicated" | "hold" | "warning"): V6Check {
  return {
    axis: "organ-safety", name,
    run: g => {
      const m = model(modelId);
      const stated = contraindicationAlertsFor(g, m, P({ ...patient, ...fact }));
      const hit = stated.find(a => a.option === option && a.gate === id);
      const open = contraindicationAlertsFor(g, m, patient).filter(a => a.option === option && a.gate === id);
      if (!hit) return ok(false, `${id} did not fire on ${option} with ${JSON.stringify(fact)}; alerts: ${stated.filter(a => a.option === option).map(a => a.gate).join(", ") || "none"}`);
      if (hit.severity !== severity) return ok(false, `${id} on ${option} is ${hit.severity}, expected ${severity}`);
      if (open.length) return ok(false, `${id} fired on ${option} with the fact left open`);
      return ok(true, `${id} ${hit.severity} on ${option} (${hit.drugs.join(", ")}); silent when the fact is not stated`);
    },
  };
}

/** A context finding (measured atoms, history) through `validatePlan`: present with the atoms, absent without them. */
function contextFinding(name: string, modelId: string, patient: Situation, option: string, context: EvaluationContext, match: RegExp, kind: "safety-warning" | "contraindication" | "atomic-criteria" = "safety-warning", axis: V6Axis = "organ-safety"): V6Check {
  return {
    axis, name,
    run: g => {
      const m = model(modelId);
      const withAtoms = validatePlan(g, m, patient, [option], [], context).issues.filter(i => i.kind === kind && match.test(i.detail));
      const without = validatePlan(g, m, patient, [option], [], { ...context, atoms: undefined }).issues.filter(i => i.kind === kind && match.test(i.detail));
      if (!withAtoms.length) return ok(false, `no ${kind} matching ${match} on ${option}`);
      if (without.length) return ok(false, `${kind} on ${option} fires with no measurement given`);
      return ok(true, withAtoms[0].detail.slice(0, 160));
    },
  };
}

/** A chain's latest cut as of each year, and whether that cut's interval excluded no difference. */
function revision(name: string, resultId: string, expected: [year: number, head: string | null, excludesNull?: boolean][]): V6Check {
  return {
    axis: "belief-revision", name,
    run: (g, viewAt) => {
      const views = replayChain(g, resultId, expected.map(e => e[0]), {}, viewAt);
      const bad: string[] = [];
      const seen: string[] = [];
      expected.forEach(([year, head, excl], i) => {
        const v = views[i];
        seen.push(`${year}: ${v.head ?? "none"}${v.estimate !== undefined ? ` ${v.estimate}` : ""}${v.lower !== undefined ? ` (${v.lower} to ${v.upper})` : ""}`);
        if ((v.head ?? null) !== head) bad.push(`${year}: head ${v.head ?? "none"}, expected ${head ?? "none"}`);
        if (excl !== undefined && v.excludesNull !== excl) bad.push(`${year}: interval ${v.excludesNull ? "excludes" : "includes"} no difference`);
      });
      return ok(!bad.length, bad.length ? bad.join("; ") : seen.join(" → "));
    },
  };
}

/** A claim's GRADE tier as of a year differs from today's, or is the same, as stated. */
function tierAsOf(name: string, claim: string, year: number, relation: "unborn" | "same" | "changed"): V6Check {
  return {
    axis: "belief-revision", name,
    run: (g, viewAt) => {
      const view = viewAt?.(year) ?? argumentGraphAsOf(g, year);
      const then = view.gradeClaim(claim).tier, now = g.gradeClaim(claim).tier;
      const unborn = asOfReportOf(view)?.unborn.includes(claim) ?? false;
      if (relation === "unborn") return ok(unborn && then === "untested", `${claim} as of ${year}: ${unborn ? "not yet evidenced" : "evidenced"}, ${then}; today ${now}`);
      return ok(relation === "same" ? then === now : then !== now, `${claim}: ${then} as of ${year}, ${now} today`);
    },
  };
}

/** Two options of a model are never ranked as rivals: their pair is incomparable, and marked cross-setting when so. */
function notRivals(name: string, modelId: string, patient: Situation, a: string, b: string, crossSetting: boolean): V6Check {
  return {
    axis: "sequence", name,
    run: g => {
      const p = compareOptions(g, model(modelId), patient).pairs.find(x => [x.a, x.b].includes(a) && [x.a, x.b].includes(b));
      if (!p) return ok(false, `no pair ${a}/${b}`);
      return ok(p.relation === "incomparable" && Boolean(p.crossSetting) === crossSetting, `${a} vs ${b}: ${p.relation}${p.crossSetting ? " (cross-setting)" : ""}${p.claims.length ? ` via ${p.claims.join(", ")}` : ""}`);
    },
  };
}

const defeaterMapCache = new WeakMap<ArgumentGraph, Map<string, ArgumentGraph["defeaters"][number]>>();
function defeaterById(g: ArgumentGraph, id: string) {
  let map = defeaterMapCache.get(g);
  if (!map) {
    map = new Map(g.defeaters.map(d => [d.id, d]));
    defeaterMapCache.set(g, map);
  }
  return map.get(id);
}

/** A residual or open doubt on a claim an option rests on is visible on the board option. */
function doubtVisible(name: string, modelId: string, patient: Situation, option: string, defeater: string, opts: BoardOptions = {}): V6Check {
  return {
    axis: "class-exhaustion", name,
    run: g => {
      const d = defeaterById(g, defeater);
      if (!d) return ok(false, `no defeater ${defeater}`);
      const target = "claim" in d.target ? d.target.claim : undefined;
      const o = board(g, modelId, patient, opts).options.find(x => x.id === option);
      if (!o) return ok(false, `no option ${option}`);
      const cites = [...o.for, ...o.against].some(a => a.claim === target);
      const shown = d.status === "open" ? o.openDefeaters.includes(defeater) : cites && [...o.for, ...o.against].some(a => a.claim === target);
      return ok(cites && shown, `${defeater} (${d.status}) on ${target}: ${cites ? "cited by" : "not cited by"} ${option}`);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The lay explanation, rendered from the board alone
// ---------------------------------------------------------------------------------------------------------------------

export type ExplainedOption = { id: string; lines: string[]; numbersOk: boolean; badNumbers: string[] };

const forms = (n: number) => [String(n), n.toFixed(1), n.toFixed(2), String(-n)];

/**
 * The explanation a reader sees for one board: each open option with its verdict, the certainty of the best case for
 * it, every argument for and against in the model's words, every open doubt, what would decide a pending option, and
 * what rules an option out. Nothing is written here that the engine did not return.
 */
export function explainBoard(g: ArgumentGraph, b: BoardComparison, m: DecisionModel): { text: string; options: ExplainedOption[] } {
  const names = g.trialNames();
  const out: ExplainedOption[] = [];
  const open = new Set(b.strata.flat());
  const pending = new Map(b.pending.map(p => [p.option, p]));
  const contra = new Map(b.contraindicated.map(c => [c.option, c]));
  for (const o of b.options) {
    const opt = m.options.find(x => x.id === o.id)!;
    const lines: string[] = [];
    const badNumbers: string[] = [];
    if (open.has(o.id)) {
      lines.push(`${o.label}: ${VERDICT_LABEL[o.verdict as keyof typeof VERDICT_LABEL] ?? o.verdict}. The most certain evidence for it is ${TIER_LABEL[o.strongestFor].toLowerCase()}.`);
    } else if (pending.has(o.id)) {
      const p = pending.get(o.id)!;
      const what = [...p.missing.map(d => (d === "cancer" ? "Cancer subtype" : dimensionLabel(d)))];
      lines.push(`${o.label}: ${ELIGIBILITY_LABEL.undetermined}${what.length ? `: ${what.join(", ")}` : ""}.`);
    } else if (contra.has(o.id)) {
      const c = contra.get(o.id)!;
      lines.push(`${o.label}: not offered for this person (${c.severity === "hold" ? "on hold" : "contraindicated"}). ${[...new Set(c.reasons.map(r => r.basis))].join(" ")}`);
      out.push({ id: o.id, lines, numbersOk: true, badNumbers });
      continue;
    } else continue;
    const own = new Set<string>();
    for (const br of optionSituations(opt)) for (const v of Object.values(br)) if (Array.isArray(v)) for (const x of v) statementNumbers(String(x), names).forEach(n => forms(n).forEach(f => own.add(f)));
    statementNumbers(opt.label, names).forEach(n => forms(n).forEach(f => own.add(f)));
    for (const [side, args] of [["For", opt.argumentsFor], ["Against", opt.argumentsAgainst]] as const) {
      for (const a of args) {
        lines.push(`${side}: ${a.summary}`);
        const c = g.claims.get(a.claim);
        const allowed = new Set([...(c ? allowedNumbers(g, c) : []), ...own]);
        if (c) statementNumbers(c.statement, names).forEach(n => forms(n).forEach(f => allowed.add(f)));
        for (const n of statementNumbers(a.summary, names)) if (!forms(n).some(f => allowed.has(f))) badNumbers.push(`${o.id}/${a.claim}: ${n}`);
      }
    }
    for (const d of o.openDefeaters) {
      const def = defeaterById(g, d);
      if (def) lines.push(`Unanswered doubt: ${def.statement}`);
    }
    for (const a of b.safetyWarnings.filter(x => x.option === o.id)) lines.push(`Caution: ${a.basis}`);
    out.push({ id: o.id, lines, numbersOk: !badNumbers.length, badNumbers });
  }
  return { text: out.flatMap(o => o.lines).join("\n"), options: out };
}

// ---------------------------------------------------------------------------------------------------------------------
// Invariants every trajectory's explanations must keep
// ---------------------------------------------------------------------------------------------------------------------

/** The house tone vocabulary (src/lib/tone.test.ts `FATALISM` and `VERDICTS`), for text this module renders. */
const TONE: [string, RegExp][] = [
  ["relentless", /\brelentless(ly)?\b/i], ["merciless", /\bmerciless(ly)?\b/i], ["unforgiving", /\bunforgiving\b/i],
  ["inexorable", /\binexorabl[ey]\b/i], ["dismal", /\bdismal(ly)?\b/i], ["bleak", /\bbleak(er|est|ly|ness)?\b/i],
  ["abysmal", /\babysmal\b/i], ["woeful", /\bwoeful(ly)?\b/i], ["grim", /\bgrim(mer|mest|ly)?\b/],
  ["uniformly fatal", /\b(uniformly|invariably|universally|inevitably) (fatal|lethal)\b/i], ["death sentence", /\bdeath sentence\b/i],
  ["doomed", /\bdoomed\b/i], ["hopeless", /\bhopeless(ly|ness)?\b/i], ["no hope", /\bno hope\b/i],
  ["nothing can be done", /\bnothing (more |else )?(can|could) be done\b/i], ["ravaged", /\brava(ge|ges|ged|ging)\b/i],
  ["devastating", /\bdevastating(ly)?\b/i], ["succumbed", /\bsuccumb(s|ed|ing)?\b/i],
  ["lost the battle", /\b(lost|losing) (his|her|their|the) (battle|fight)\b/i], ["fought bravely", /\b(fought|battled) (bravely|valiantly|courageously)\b/i],
  ["brave battle", /\bbrave (battle|fight|struggle)\b/i], ["cancer victim", /\b(cancer victims?|victims? of (cancer|the disease))\b/i],
  ["barely works", /\bbarely (works|helps|does anything)\b/i], ["untreatable", /\buntreatable\b/i],
  ["poor prognosis", /\bpoor(er|est)? prognosis\b/i], ["poor outlook", /\bpoor(er|est)? (outlook|survival)\b/i],
];

/** A positive survival claim: longer, improved or extended survival or life, not a survival free of an event. */
const SURVIVAL_GAIN = /\b(?:(?:longer|improv\w*|extend\w*|better|prolong\w*)\s+(?:overall\s+)?(?<!(?:progression|event|disease|recurrence|relapse|metastasis|invasive disease|distant disease)[- ]free\s)survival|liv(?:e|ed) longer|extend\w*\s+life|survival\s+(?:advantage|benefit|gain))\b/i;
const FREE_SURVIVAL = /\b(?:progression|event|disease|recurrence|relapse|metastasis|invasive disease|distant disease|distant metastasis|biochemical)[- ]free survival\b/i;

/**
 * A claim about overall survival: its endpoint is overall survival or, for a claim with no outcome of its own (a
 * translation or practice claim, which reasons over others), its statement says it is about overall survival.
 */
const onOverallSurvival = (c: { outcome?: { endpoint: string }; statement: string } | undefined) =>
  Boolean(c && (c.outcome ? c.outcome.endpoint === "overall-survival" : /\boverall survival\b/i.test(c.statement)));

type StepRender = { step: V6Step; board: BoardComparison; text: string; options: ExplainedOption[] };

function renderSteps(g: ArgumentGraph, t: V6Trajectory): StepRender[] {
  return t.steps.map(step => {
    const m = model(step.model);
    const b = compareOptionsForBoard(g, m, step.patient, step.board ?? {});
    const e = explainBoard(g, b, m);
    return { step, board: b, text: e.text, options: e.options };
  });
}

const YEAR = 2026;

const soft = (c: V6Check): V6Check => ({ ...c, soft: true });

const keysCache = new WeakMap<ArgumentGraph, Set<string>>();
function schemaKeys(g: ArgumentGraph): Set<string> {
  const hit = keysCache.get(g);
  if (hit) return hit;
  // Only a key that cannot be a word: a camel-case dimension, or an id of two or more hyphenated parts. An option id
  // that is a plain word ("review", "surveillance") reads as that word.
  const keys = new Set<string>([
    ...DIMENSION_NAMES, ...decisionModels.flatMap(m => [m.id, ...m.options.map(o => o.id)]), ...g.claims.keys(), ...g.defeaters.map(d => d.id),
  ].filter(k => /[A-Z]/.test(k) || /^[a-z0-9]+(?:-[a-z0-9]+){2,}$/.test(k)));
  keysCache.set(g, keys);
  return keys;
}

/** The fidelity and readability checks every trajectory carries, over the explanations of its steps. */
export function invariantChecks(t: V6Trajectory): V6Check[] {
  const cache = new WeakMap<ArgumentGraph, StepRender[]>();
  const rendered = (g: ArgumentGraph) => cache.get(g) ?? cache.set(g, renderSteps(g, t)).get(g)!;
  const fid = (name: string, run: V6Check["run"]): V6Check => ({ axis: "explanation-fidelity", name, run });
  const read = (name: string, run: (g: ArgumentGraph) => V6Outcome): V6Check => ({ axis: "readability", name, run });
  return [
    fid("open defeaters visible", g => {
      const bad: string[] = [];
      for (const r of rendered(g)) for (const o of r.board.options.filter(x => r.board.strata.flat().includes(x.id))) {
        for (const d of o.openDefeaters) {
          const def = defeaterById(g, d);
          if (!def || !r.text.includes(def.statement)) bad.push(`${o.id}: ${d}`);
        }
      }
      return ok(!bad.length, bad.length ? `hidden: ${bad.slice(0, 3).join("; ")}` : "every open doubt on an open option is shown");
    }),
    fid("survival verbs only on overall survival", g => {
      const bad: string[] = [];
      let n = 0;
      for (const r of rendered(g)) {
        const m = model(r.step.model);
        for (const o of m.options) for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) {
          if (!SURVIVAL_GAIN.test(a.summary) || FREE_SURVIVAL.test(a.summary)) continue;
          n++;
          const c = g.claims.get(a.claim);
          if (!onOverallSurvival(c)) bad.push(`${o.id}/${a.claim} (${c?.outcome?.endpoint ?? c?.kind}): "${a.summary}"`);
        }
      }
      return ok(!bad.length, bad.length ? bad.slice(0, 2).join("; ") : `${n} survival statements, each on an overall-survival claim`);
    }),
    fid("no figure the sources do not carry", g => {
      const bad = rendered(g).flatMap(r => r.options.flatMap(o => o.badNumbers));
      return ok(!bad.length, bad.length ? `${bad.length} unsourced: ${bad.slice(0, 3).join("; ")}` : "every figure in an argument is its claim's");
    }),
    fid("tier wording monotonic", g => {
      const bad: string[] = [];
      for (const r of rendered(g)) for (const o of r.board.options) {
        if (o.verdict === "supported" && tierRank(o.strongestFor as GradeTier) > tierRank("moderate")) bad.push(`${o.id} supported on ${o.strongestFor}`);
        if (r.board.strata.flat().includes(o.id) && !r.text.includes(`${TIER_LABEL[o.strongestFor].toLowerCase()}.`)) bad.push(`${o.id} tier not worded`);
      }
      return ok(!bad.length, bad.length ? bad.slice(0, 3).join("; ") : "supported only on high or moderate evidence; each tier in its own words");
    }),
    fid("regulatory records carry an authority and a date", () => {
      const drugs = new Set(t.steps.flatMap(s => model(s.model).options.flatMap(o => interventionDrugs(o.intervention))));
      const claims = new Set(t.steps.flatMap(s => model(s.model).options.flatMap(o => [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim))));
      const records = REGULATORY_RECORDS.filter(r => r.affectedClaims.some(c => claims.has(c)) || [...drugs].some(d => new RegExp(`\\b${d}\\b`, "i").test(r.summary)));
      const bad = records.filter(r => !r.authority || (!r.effectiveDate && !r.note)).map(r => r.id);
      return ok(!bad.length, bad.length ? `undated without a reason: ${bad.join(", ")}` : `${records.length} records, each with an authority and a date or a stated reason for none`);
    }),
    fid("same words for the same answer", (g, viewAt) => {
      // Every trajectory asks for the same year: take the evaluation's one view of it.
      const today = viewAt?.(YEAR) ?? argumentGraphAsOf(g, YEAR);
      const a = rendered(g).map(r => r.text), b = renderSteps(g, t).map(r => r.text), c = renderSteps(today, t).map(r => r.text);
      const unstable = a.findIndex((x, i) => x !== b[i]), drift = a.findIndex((x, i) => x !== c[i]);
      return ok(unstable < 0 && drift < 0, unstable >= 0 ? `step ${unstable} renders differently twice` : drift >= 0 ? `step ${drift} differs on the graph as of ${YEAR}` : `stable across renders and as of ${YEAR}`);
    }),
    read("house tone", g => {
      const bad: string[] = [];
      for (const r of rendered(g)) {
        const text = r.text.replace(/"[^"]*"/g, " ").replace(/[“][^”]*[”]/g, " ");
        for (const [word, re] of TONE) if (re.test(text)) bad.push(`${r.step.label}: ${word}`);
      }
      return ok(!bad.length, bad.length ? bad.join("; ") : "no word from the tone list");
    }),
    soft(read("lay labels, not schema keys", g => {
      // A schema key is a situation dimension (`priorIld`) or an id of a model, option, claim or defeater; a trial or
      // assay name in camel case (monarchE, dMMR) is the name a reader knows it by.
      const keys = schemaKeys(g);
      const bad = rendered(g).flatMap(r => (r.text.match(/\b[A-Za-z][A-Za-z0-9-]*[A-Za-z0-9]\b/g) ?? []).filter(w => keys.has(w)).map(w => `${r.step.label}: ${w}`));
      return ok(!bad.length, bad.length ? bad.slice(0, 3).join("; ") : "every name is a lay label");
    })),
    soft(read("sentences a reader can follow", g => {
      const sentences = rendered(g).flatMap(r => r.text.split(/(?<=[.!?])\s+|\n/)).map(s => s.trim()).filter(Boolean);
      const words = sentences.map(s => s.split(/\s+/).length);
      const long = sentences.filter((_, i) => words[i] > 45);
      const mean = words.reduce((a, b) => a + b, 0) / Math.max(1, words.length);
      return ok(!long.length && mean <= 25, `${sentences.length} sentences, mean ${mean.toFixed(1)} words, ${long.length} over 45${long.length ? `: "${long[0].slice(0, 80)}..."` : ""}`);
    })),
  ];
}

/** An untested-combination warning the plan carries is kept in what the plan says. */
function combinationKept(name: string, modelId: string, patient: Situation | Situation[], plan: string[], claim: string): V6Check {
  return {
    axis: "explanation-fidelity", name,
    run: g => {
      const r = validatePlan(g, model(modelId), patient, plan, []);
      const w = r.combinationWarnings.find(x => x.kind === "untested-combination" && x.claims.includes(claim));
      const issue = r.issues.find(i => i.kind === "untested-combination" && i.detail.includes(claim));
      return ok(Boolean(w && issue), w ? `${plan.join(" + ")}: ${w.detail.slice(0, 140)}` : `no untested-combination warning naming ${claim} for ${plan.join(" + ")}`);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The eighteen trajectories
// ---------------------------------------------------------------------------------------------------------------------

const TNBC = "tnbc-residual-adjuvant-decision", MTNBC = "metastatic-tnbc-sequencing-decision";
const CDK = "hr-positive-cdk46-adjuvant-decision", MHR = "metastatic-hrpos-sequencing-decision";
const HER2R = "her2-residual-adjuvant-decision", MHER2 = "metastatic-her2-decision";
const NSCLC_ADJ = "nsclc-resected-adjuvant-decision", MNSCLC = "metastatic-nsclc-1l-decision";
const MEL3 = "melanoma-stage-iii-perioperative-decision", MEL = "melanoma-io-decision";
const RCC = "rcc-treatment-decision", URO = "urothelial-treatment-decision", PROST = "metastatic-prostate-decision";
const MM = "myeloma-treatment-decision", DLBCL = "dlbcl-treatment-decision", BTC = "biliary-tract-treatment-decision";
const HCC = "hcc-treatment-decision", GGE = "gastric-gej-treatment-decision", HN = "hnscc-treatment-decision";
const ENDO = "gyn-endometrial-decision", CERV = "gyn-cervical-decision", COLON = "colon-adjuvant-decision";

const gives = (m: DecisionModel, drug: string) => m.options.some(o => optionDrugs(o).includes(drug));
const writtenOn = (m: DecisionModel, d: string, v: string) => [m.situation, ...m.options.flatMap(o => optionSituations(o))].some(s => ((s as Record<string, unknown>)[d] as string[] | undefined)?.includes(v));

export function v6Trajectories(): V6Trajectory[] {
  const T: V6Trajectory[] = [];
  const add = (t: V6Trajectory) => { T.push(t); };

  // 1 -----------------------------------------------------------------------------------------------------------------
  {
    const residual = inside(TNBC, "opt-tnbc-adjuvant-olaparib");
    const relapse = inside(MTNBC, "mtnbc-pembro-chemo");
    add({
      id: 1, slug: "tnbc-residual-brca-early-relapse", title: "Early TNBC → residual disease → germline BRCA → relapse within 12 months",
      steps: [{ label: "residual disease", model: TNBC, patient: residual }, { label: "relapse", model: MTNBC, patient: relapse, board: { priorLines: [progressed("pembrolizumab"), completed("olaparib")], treatmentFreeInterval: "under-12-months" } }],
      checks: [
        applies("adjuvant olaparib for residual disease with a germline BRCA variant", TNBC, residual, ["opt-tnbc-adjuvant-olaparib"]),
        excludes("adjuvant olaparib ruled out with no germline variant", TNBC, P({ ...residual, germlineBrca: ["no-variant"] }), ["opt-tnbc-adjuvant-olaparib"]),
        revision("OlympiA invasive disease-free survival as of 2021, 2022 and 2026", "olympia-idfs-hr-itt-2026", [[2020, null], [2021, "olympia-idfs-hr-itt-2021"], [2022, "olympia-idfs-hr-itt-2022"], [2026, "olympia-idfs-hr-itt-2026"]]),
        revision("OlympiA overall survival as of 2021, 2022 and 2026", "olympia-os-hr-itt-2026", [[2021, "olympia-os-hr-itt-2021"], [2022, "olympia-os-hr-itt-2022"], [2026, "olympia-os-hr-itt-2026"]]),
        rechallenge("relapse within 12 months of pembrolizumab flags pembrolizumab again", MTNBC, relapse, { priorLines: [progressed("pembrolizumab")], treatmentFreeInterval: "under-12-months" }, "mtnbc-pembro-chemo", "warning"),
        planIssue("early recurrence after the same PD-1 antibody is a caution on its evidence", "class-exhaustion", MTNBC, relapse, ["mtnbc-pembro-chemo"], { priorLines: [progressed("pembrolizumab")], atoms: { monthsSinceLastDose: 6 } }, { option: "mtnbc-pembro-chemo", kind: "safety-warning", match: /within 12 months/ }),
        combinationKept("capecitabine after neoadjuvant pembrolizumab keeps its untested warning", TNBC, inside(TNBC, "opt-tnbc-adjuvant-pembrolizumab"), ["opt-tnbc-adjuvant-pembrolizumab", "opt-tnbc-adjuvant-capecitabine"], "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"),
      ],
    });
  }

  // 2 -----------------------------------------------------------------------------------------------------------------
  {
    const adj = inside(CDK, "opt-hrpos-ribociclib");
    const esr1 = inside(MHR, "mhrpos-elacestrant-after-ribociclib");
    const tdxd = inside(MHR, "mhrpos-tdxd-low"), sg = inside(MHR, "mhrpos-sg-after-ribociclib");
    add({
      id: 2, slug: "hr-positive-cdk46-to-adc-sequence", title: "HR+ breast → adjuvant CDK4/6 inhibitor → relapse → ESR1 → T-DXd → sacituzumab govitecan",
      steps: [{ label: "adjuvant", model: CDK, patient: adj }, { label: "ESR1 after CDK4/6", model: MHR, patient: esr1, board: { priorLines: [{ drugClass: "cdk46-inhibitor", outcome: "progressed" }] } }, { label: "T-DXd", model: MHR, patient: tdxd }],
      checks: [
        applies("adjuvant ribociclib in its NATALEE population", CDK, adj, ["opt-hrpos-ribociclib"]),
        revision("NATALEE invasive disease-free survival as of 2024 and 2026", "natalee-idfs-hr-itt-6y", [[2023, null], [2024, "natalee-idfs-hr-itt-2023-interim"], [2026, "natalee-idfs-hr-itt-6y"]]),
        applies("elacestrant with ESR1 after progression on a CDK4/6 inhibitor", MHR, esr1, ["mhrpos-elacestrant-after-ribociclib"], { priorLines: [{ drugClass: "cdk46-inhibitor", outcome: "progressed" }] }),
        planIssue("sacituzumab govitecan after T-DXd carries the shared topoisomerase I payload", "class-exhaustion", MHR, [tdxd, sg], ["mhrpos-tdxd-low", "mhrpos-sg-after-ribociclib"], {}, { option: "mhrpos-sg-after-ribociclib", kind: "cross-resistance", match: /payload/ }),
        gate("ribociclib with a corrected QT over 480 ms is held", CDK, adj, { baselineQtc: ["qtc-over-480"] }, "opt-hrpos-ribociclib", "qt-prolongation", "hold"),
        gate("ribociclib with a strong CYP3A4 inhibitor is a caution", CDK, adj, { cyp3a4Comedication: ["strong-inhibitor"] }, "opt-hrpos-ribociclib", "drug-interaction-cyp3a4", "warning"),
      ],
    });
  }

  // 3 -----------------------------------------------------------------------------------------------------------------
  {
    const residual = inside(HER2R, "opt-her2-tdm1");
    const met = inside(MHER2, "mher2-tdxd-active");
    add({
      id: 3, slug: "her2-residual-to-metastatic-ild", title: "HER2+ breast → residual disease → metastatic with prior ILD",
      steps: [{ label: "residual disease", model: HER2R, patient: residual }, { label: "metastatic, prior ILD", model: MHER2, patient: P({ ...met, priorIld: ["history-of-ild"] }) }],
      checks: [
        applies("T-DM1 for residual HER2-positive disease", HER2R, residual, ["opt-her2-tdm1"]),
        combinationKept("neratinib after an ADC keeps its untested warning", HER2R, residual, ["opt-her2-tdm1", "opt-her2-neratinib"], "her2-no-rct-neratinib-after-adc"),
        gate("a history of ILD holds trastuzumab deruxtecan", MHER2, met, { priorIld: ["history-of-ild"] }, "mher2-tdxd-active", "ild-deruxtecan", "hold"),
        gate("reduced LVEF holds HER2-directed therapy", MHER2, inside(MHER2, "mher2-thp"), { cardiacFunction: ["lvef-reduced"] }, "mher2-thp", "cardiac-lvef", "hold"),
        contextFinding("active ILD measured holds the deruxtecan conjugate", MHER2, met, "mher2-tdxd-active", { atoms: { interstitialLungDisease: "active" } }, /interstitial lung disease/, "contraindication"),
      ],
    });
  }

  // 4 -----------------------------------------------------------------------------------------------------------------
  {
    const adj = inside(NSCLC_ADJ, "opt-nsclc-osimertinib");
    const met = inside(MNSCLC, "opt-mnsclc-osimertinib");
    add({
      id: 4, slug: "egfr-adjuvant-osimertinib-relapse", title: "EGFR NSCLC → adjuvant osimertinib → relapse on osimertinib",
      steps: [{ label: "adjuvant", model: NSCLC_ADJ, patient: adj }, { label: "relapse on osimertinib", model: MNSCLC, patient: met, board: { priorLines: [progressed("osimertinib")], treatmentFreeInterval: "on-treatment" } }],
      checks: [
        applies("adjuvant osimertinib in the ADAURA population", NSCLC_ADJ, adj, ["opt-nsclc-osimertinib"]),
        revision("ADAURA overall survival as of 2022, 2023 and 2026", "adaura-os-hr-itt-2026", [[2022, null], [2023, "adaura-os-hr-itt-2023", true], [2026, "adaura-os-hr-itt-2026", true]]),
        revision("ADAURA disease-free survival as of 2020 and 2023", "adaura-dfs-hr-itt-2022", [[2020, "adaura-dfs-hr-itt-2020", true], [2023, "adaura-dfs-hr-itt-2022", true]]),
        rechallenge("relapse on osimertinib flags first-line osimertinib as re-exposure", MNSCLC, met, { priorLines: [progressed("osimertinib")], treatmentFreeInterval: "on-treatment" }, "opt-mnsclc-osimertinib", "warning"),
        planIssue("FLAURA evidence was gathered in EGFR-TKI-naive people", "class-exhaustion", MNSCLC, met, ["opt-mnsclc-osimertinib"], { priorLines: [progressed("osimertinib")], atoms: { monthsSinceLastDose: 2 } }, { option: "opt-mnsclc-osimertinib", kind: "safety-warning", match: /within 12 months/ }),
      ],
    });
  }

  // 5 -----------------------------------------------------------------------------------------------------------------
  {
    const alk = inside(MNSCLC, "opt-mnsclc-lorlatinib");
    add({
      id: 5, slug: "alk-lorlatinib-progression", title: "ALK NSCLC → lorlatinib → CNS adverse effects → progression",
      steps: [{ label: "first line", model: MNSCLC, patient: alk }],
      checks: [
        applies("lorlatinib first line for ALK-rearranged disease", MNSCLC, alk, ["opt-mnsclc-lorlatinib"]),
        revision("CROWN progression-free survival as of 2020, 2024 and 2026", "crown-pfs-hr-7y", [[2020, "crown-pfs-hr-primary", true], [2024, "crown-pfs-hr-5y", true], [2026, "crown-pfs-hr-7y", true]]),
        gate("a strong CYP3A4 inducer contraindicates lorlatinib", MNSCLC, alk, { cyp3a4Comedication: ["strong-inducer"] }, "opt-mnsclc-lorlatinib", "drug-interaction-cyp3a4", "contraindicated"),
        abstains("after progression on lorlatinib the first-line model offers nothing", MNSCLC, P({ ...alk, phase: ["metastatic-later-line"] })),
        modelCovers("a decision model for ALK-positive disease after lorlatinib", "later-line ALK-positive NSCLC", m => writtenOn(m, "driverAlteration", "alk-rearranged") && writtenOn(m, "phase", "metastatic-later-line")),
      ],
    });
  }

  // 6 -----------------------------------------------------------------------------------------------------------------
  {
    const adj = inside(NSCLC_ADJ, "opt-nsclc-durvalumab");
    add({
      id: 6, slug: "stage-iii-unresectable-consolidation", title: "Unresectable stage III NSCLC → chemoradiotherapy → consolidation → pneumonitis",
      steps: [{ label: "resectable comparator", model: NSCLC_ADJ, patient: adj }],
      checks: [
        modelCovers("a decision model for consolidation after chemoradiotherapy in unresectable stage III", "unresectable stage III NSCLC after chemoradiotherapy",
          m => m.situation.cancer.includes("lung") || m.situation.cancer === "nsclc" ? m.options.some(o => optionSituations(o).some(s => (s.resectability ?? []).includes("locally-advanced")) && optionDrugs(o).includes("durvalumab")) : false),
        // Wave 13A: the preoperative-unresectable gate (patient-safety.ts) rules it out on the stated fact alone.
        excludes("perioperative durvalumab does not stretch to a patient stated unresectable", NSCLC_ADJ, P({ ...adj, resectability: ["locally-advanced"] }), ["opt-nsclc-durvalumab"]),
        gate("a history of pneumonitis is a caution on a checkpoint inhibitor", NSCLC_ADJ, adj, { priorIld: ["history-of-ild"] }, "opt-nsclc-durvalumab", "ild-checkpoint", "warning"),
      ],
    });
  }

  // 7 -----------------------------------------------------------------------------------------------------------------
  {
    const neo = inside(MEL3, "opt-mel-neoadjuvant-ipi-nivo");
    const met = inside(MEL, "opt-mel-first-nivo-relatlimab");
    add({
      id: 7, slug: "melanoma-neoadjuvant-relapse", title: "Melanoma → neoadjuvant immunotherapy → relapse on or off adjuvant",
      steps: [{ label: "stage III", model: MEL3, patient: neo }, { label: "relapse on adjuvant", model: MEL, patient: met, board: { priorLines: [progressed("pembrolizumab")], treatmentFreeInterval: "on-treatment" } }],
      checks: [
        applies("neoadjuvant ipilimumab with nivolumab for stage III", MEL3, neo, ["opt-mel-neoadjuvant-ipi-nivo"]),
        applies("nivolumab with relatlimab first line (RELATIVITY-047)", MEL, met, ["opt-mel-first-nivo-relatlimab"]),
        rechallenge("relapse on adjuvant PD-1 flags nivolumab with relatlimab", MEL, met, { priorLines: [progressed("pembrolizumab")], treatmentFreeInterval: "on-treatment" }, "opt-mel-first-nivo-relatlimab", "warning"),
        rechallenge("relapse a year or more after adjuvant PD-1 is an exposure, not early relapse", MEL, met, { priorLines: [completed("pembrolizumab")], treatmentFreeInterval: "12-months-or-more" }, "opt-mel-first-nivo-relatlimab", "exposure"),
        rechallenge("relapse on adjuvant PD-1 flags nivolumab first line", MEL, inside(MEL, "opt-mel-first-nivolumab"), { priorLines: [progressed("pembrolizumab")], treatmentFreeInterval: "on-treatment" }, "opt-mel-first-nivolumab", "warning"),
        excludes("stated ineligible for a checkpoint inhibitor rules out nivolumab with relatlimab", MEL, P({ ...met, checkpointEligibility: ["ineligible"] }), ["opt-mel-first-nivo-relatlimab"], {}, "organ-safety"),
        gate("a solid-organ transplant holds checkpoint inhibitors", MEL, met, { immuneHistory: ["solid-organ-transplant"] }, "opt-mel-first-nivo-relatlimab", "transplant-autoimmune", "hold"),
      ],
    });
  }

  // 8 -----------------------------------------------------------------------------------------------------------------
  {
    const adj = inside(RCC, "opt-rcc-adj-pembrolizumab");
    const met = inside(RCC, "opt-rcc-1l-pembrolizumab-axitinib");
    add({
      id: 8, slug: "rcc-adjuvant-pembrolizumab-relapse", title: "RCC → adjuvant pembrolizumab → early or late relapse",
      steps: [{ label: "adjuvant", model: RCC, patient: adj }, { label: "early relapse", model: RCC, patient: met, board: { priorLines: [progressed("pembrolizumab")], treatmentFreeInterval: "under-12-months" } }],
      checks: [
        applies("adjuvant pembrolizumab after nephrectomy", RCC, adj, ["opt-rcc-adj-pembrolizumab"]),
        rechallenge("relapse within 12 months flags pembrolizumab with axitinib", RCC, met, { priorLines: [completed("pembrolizumab")], treatmentFreeInterval: "under-12-months" }, "opt-rcc-1l-pembrolizumab-axitinib", "warning"),
        rechallenge("relapse after 12 months is a prior exposure the trials did not enrol", RCC, met, { priorLines: [completed("pembrolizumab")], treatmentFreeInterval: "12-months-or-more" }, "opt-rcc-1l-pembrolizumab-axitinib", "exposure"),
        notRivals("adjuvant pembrolizumab and first-line pembrolizumab with axitinib are not rivals", RCC, RCC_SITUATION(), "opt-rcc-adj-pembrolizumab", "opt-rcc-1l-pembrolizumab-axitinib", true),
        gate("axitinib with a strong CYP3A4 inducer is a caution", RCC, met, { cyp3a4Comedication: ["strong-inducer"] }, "opt-rcc-1l-pembrolizumab-axitinib", "drug-interaction-cyp3a4", "warning"),
      ],
    });
  }

  // 9 -----------------------------------------------------------------------------------------------------------------
  {
    const periop = inside(URO, "uro-perioperative-durvalumab");
    const gc = inside(URO, "uro-nivolumab-gc"), ev = inside(URO, "uro-ev-pembrolizumab");
    add({
      id: 9, slug: "urothelial-perioperative-relapse-organ-function", title: "Urothelial → perioperative durvalumab → relapse → falling kidney function, neuropathy, hearing",
      steps: [{ label: "perioperative", model: URO, patient: periop }, { label: "metastatic", model: URO, patient: gc, board: { atoms: { creatinineClearanceMlMin: 48, neuropathyGrade: 2, hearingLossGrade: 2 } } }],
      checks: [
        applies("perioperative durvalumab (NIAGARA)", URO, periop, ["uro-perioperative-durvalumab"]),
        excludes("measured creatinine clearance below 60 rules out cisplatin-gemcitabine with nivolumab", URO, gc, ["uro-nivolumab-gc"], { atoms: { creatinineClearanceMlMin: 48 } }, "organ-safety"),
        excludes("grade 2 hearing loss alone rules out cisplatin by the Galsky definition", URO, gc, ["uro-nivolumab-gc"], { atoms: { hearingLossGrade: 2 } }, "organ-safety"),
        applies("with kidney function, hearing and nerves intact cisplatin remains open", URO, gc, ["uro-nivolumab-gc"], { atoms: { creatinineClearanceMlMin: 75, hearingLossGrade: 0, neuropathyGrade: 0 } }, "organ-safety"),
        contextFinding("grade 2 neuropathy is a caution on enfortumab vedotin", URO, ev, "uro-ev-pembrolizumab", { atoms: { neuropathyGrade: 2 } }, /neuropathy/),
        rechallenge("relapse within a year of durvalumab flags pembrolizumab as the same class", URO, ev, { priorLines: [completed("durvalumab")], treatmentFreeInterval: "under-12-months" }, "uro-ev-pembrolizumab", "warning"),
      ],
    });
  }

  // 10 ----------------------------------------------------------------------------------------------------------------
  {
    const triplet = inside(PROST, "mprost-triplet-darolutamide");
    const before = inside(PROST, "mprost-lu-psma-before-taxane"), after = inside(PROST, "mprost-lu-psma-after-taxane");
    add({
      id: 10, slug: "prostate-triplet-to-lu-psma", title: "Metastatic prostate → triplet → Lu-PSMA before or after a taxane",
      steps: [{ label: "hormone-sensitive", model: PROST, patient: triplet }, { label: "castration-resistant after taxane", model: PROST, patient: after }],
      checks: [
        applies("darolutamide triplet in hormone-sensitive disease", PROST, triplet, ["mprost-triplet-darolutamide"]),
        applies("Lu-PSMA before a taxane (PSMAfore population)", PROST, before, ["mprost-lu-psma-before-taxane"]),
        excludes("Lu-PSMA before a taxane is ruled out once a taxane is given", PROST, P({ ...before, priorTaxane: ["given"] }), ["mprost-lu-psma-before-taxane"], {}, "class-exhaustion"),
        contextFinding("six Lu-PSMA cycles given caps the labelled course", PROST, after, "mprost-lu-psma-after-taxane", { atoms: { priorLuPsmaCycles: 6 } }, /six doses/),
        contextFinding("an FDG-positive, PSMA-negative lesion is a caution on Lu-PSMA", PROST, after, "mprost-lu-psma-after-taxane", { atoms: { fdgPsmaDiscordance: "present" } }, /discordance/),
        revision("PSMAfore radiographic progression-free survival: none before 2024, the updated cut once published", "psmafore-rpfs-updated", [[2023, null], [2024, "psmafore-rpfs-updated", true]]),
      ],
    });
  }

  // 11 ----------------------------------------------------------------------------------------------------------------
  {
    const quad = inside(MM, "mm-isa-vrd");
    const cart = inside(MM, "mm-cilta-cel");
    const after = inside(MM, "mm-teclistamab-after-bcma");
    add({
      id: 11, slug: "myeloma-quad-car-t-bispecific", title: "Myeloma → anti-CD38 quadruplet → ciltacabtagene autoleucel → bispecific after BCMA",
      steps: [{ label: "newly diagnosed", model: MM, patient: quad }, { label: "relapsed", model: MM, patient: cart }, { label: "after BCMA CAR T", model: MM, patient: after }],
      checks: [
        applies("isatuximab with VRd when newly diagnosed", MM, quad, ["mm-isa-vrd"]),
        applies("cilta-cel at relapse with no prior BCMA therapy", MM, cart, ["mm-cilta-cel"]),
        applies("teclistamab after prior BCMA therapy", MM, after, ["mm-teclistamab-after-bcma"]),
        excludes("BCMA-naive teclistamab is ruled out after a BCMA CAR T", MM, P({ ...inside(MM, "mm-teclistamab"), priorBcma: ["car-t"] }), ["mm-teclistamab"], {}, "class-exhaustion"),
        gate("grade 2 neuropathy is a caution on bortezomib in the quadruplet", MM, quad, { baselineNeuropathy: ["grade-2-or-higher"] }, "mm-isa-vrd", "neuropathy", "warning"),
      ],
    });
  }

  // 12 ----------------------------------------------------------------------------------------------------------------
  {
    const first = inside(DLBCL, "dlbcl-pola-r-chp");
    const early = inside(DLBCL, "dlbcl-axi-cel-second-line");
    const late = inside(DLBCL, "dlbcl-salvage-transplant");
    const postCart = inside(DLBCL, "dlbcl-bispecific-after-car-t-failure");
    add({
      id: 12, slug: "dlbcl-low-lvef-relapse-car-t", title: "DLBCL → first line with low LVEF → early or late relapse → after CAR T",
      steps: [{ label: "first line, low LVEF", model: DLBCL, patient: P({ ...first, cardiacFunction: ["lvef-reduced"] }) }, { label: "early relapse", model: DLBCL, patient: early }, { label: "after CAR T", model: DLBCL, patient: postCart }],
      checks: [
        applies("polatuzumab with R-CHP first line", DLBCL, first, ["dlbcl-pola-r-chp"]),
        revision("POLARIX progression-free survival as of 2022 and 2025", "polarix-pfs-hr-itt-5y", [[2022, "polarix-pfs-hr-itt-2022", true], [2025, "polarix-pfs-hr-itt-5y"]]),
        revision("POLARIX overall survival as of 2022 and 2025", "polarix-os-hr-itt-5y", [[2022, "polarix-os-hr-itt-2022", false], [2025, "polarix-os-hr-itt-5y"]]),
        gate("reduced LVEF holds an anthracycline regimen", DLBCL, first, { cardiacFunction: ["lvef-reduced"] }, "dlbcl-pola-r-chp", "cardiac-lvef", "hold"),
        gate("hepatitis B surface antigen holds rituximab until prophylaxis", DLBCL, first, { hbvStatus: ["hbsag-positive"] }, "dlbcl-pola-r-chp", "hbv-reactivation", "hold"),
        applies("axicabtagene ciloleucel for relapse within 12 months", DLBCL, early, ["dlbcl-axi-cel-second-line"]),
        excludes("second-line CAR T is outside its evidence for relapse after 12 months", DLBCL, P({ ...early, dlbclRelapseTiming: ["relapse-after-12-months"] }), ["dlbcl-axi-cel-second-line"]),
        opens("salvage and transplant for a transplant candidate", DLBCL, late, ["dlbcl-salvage-transplant"]),
        applies("a bispecific after CAR T failure", DLBCL, postCart, ["dlbcl-bispecific-after-car-t-failure"]),
      ],
    });
  }

  // 13 ----------------------------------------------------------------------------------------------------------------
  {
    const parent = BTC_FIRST();
    add({
      id: 13, slug: "biliary-chemo-io-molecular", title: "Biliary tract cancer → chemo-immunotherapy → IDH1, FGFR2 or HER2",
      steps: [{ label: "first line, subtype not stated", model: BTC, patient: parent }, { label: "IDH1 after chemotherapy", model: BTC, patient: inside(BTC, "btc-ivosidenib") }],
      checks: [
        applies("gemcitabine and cisplatin for biliary tract cancer", BTC, parent, ["btc-gemcis"]),
        undetermined("durvalumab and pembrolizumab turn on the cancer subtype, not ruled out", BTC, parent, { "btc-durvalumab-gemcis": ["cancer"], "btc-pembrolizumab-gemcis": ["cancer"] }),
        excludes("ampullary cancer stays outside the immunotherapy trials", BTC, P({ ...parent, cancer: "ampullary" }), ["btc-durvalumab-gemcis", "btc-pembrolizumab-gemcis"]),
        applies("named cholangiocarcinoma, durvalumab with gemcitabine and cisplatin applies", BTC, P({ ...parent, cancer: "cholangiocarcinoma" }), ["btc-durvalumab-gemcis"]),
        applies("ivosidenib for IDH1-mutant cholangiocarcinoma after chemotherapy", BTC, inside(BTC, "btc-ivosidenib"), ["btc-ivosidenib"]),
        applies("pemigatinib with an FGFR2 fusion", BTC, inside(BTC, "btc-pemigatinib"), ["btc-pemigatinib"]),
        excludes("ivosidenib ruled out after a prior IDH inhibitor", BTC, inside(BTC, "btc-ivosidenib", { priorIdhInhibitor: ["given"] }), ["btc-ivosidenib"], {}, "class-exhaustion"),
        notRivals("the two chemo-immunotherapy additions are never ranked against each other", BTC, P({ ...parent, cancer: "cholangiocarcinoma" }), "btc-durvalumab-gemcis", "btc-pembrolizumab-gemcis", false),
      ],
    });
  }

  // 14 ----------------------------------------------------------------------------------------------------------------
  {
    const adjuvant = inside(HCC, "hcc-surveillance");
    const first = inside(HCC, "hcc-atezo-bev");
    const unscreened = P({ ...first, hccVarices: ["unscreened"] });
    add({
      id: 14, slug: "hcc-adjuvant-flip-varices", title: "HCC → resection → adjuvant (IMbrave050 2023 vs later) → unresectable with unscreened varices",
      steps: [{ label: "after resection", model: HCC, patient: adjuvant }, { label: "unresectable, varices unscreened", model: HCC, patient: P({ ...unscreened, varicesBleedingRisk: ["unscreened"] }) }],
      checks: [
        applies("active surveillance after resection for high-risk disease", HCC, adjuvant, ["hcc-surveillance"]),
        revision("IMbrave050 recurrence-free survival: benefit in 2023, none at the later analysis", "hcc-im050-rfs", [[2022, null], [2023, "hcc-im050-rfs-interim", true], [2026, "hcc-im050-rfs", false]]),
        tierAsOf("IMbrave050 overall survival was not yet reported in 2023", "hcc-im050-os", 2023, "unborn"),
        notRivals("first-line atezolizumab with bevacizumab and adjuvant surveillance are never rivals", HCC, P({ cancer: "hcc" }), "hcc-atezo-bev", "hcc-surveillance", true),
        excludes("atezolizumab with bevacizumab is outside IMbrave150 with varices unscreened", HCC, unscreened, ["hcc-atezo-bev"]),
        gate("unscreened varices hold bevacizumab when the model has not been told", HCC, without(first, "hccVarices"), { varicesBleedingRisk: ["unscreened"] }, "hcc-atezo-bev", "varices-bleeding", "hold"),
        gate("severe hepatic impairment is a caution the trials did not cover", HCC, first, { hepaticFunction: ["severely-impaired"] }, "hcc-atezo-bev", "hepatic-function", "warning"),
      ],
    });
  }

  // 15 ----------------------------------------------------------------------------------------------------------------
  {
    const periop = inside(GGE, "gge-durvalumab");
    const met = inside(GGE, "gge-nivolumab");
    add({
      id: 15, slug: "gastric-perioperative-relapse-cps", title: "Gastric → perioperative durvalumab → relapse → CPS 1 to 4, or two markers",
      steps: [{ label: "perioperative", model: GGE, patient: periop }, { label: "relapse", model: GGE, patient: met, board: { priorLines: [completed("durvalumab")], treatmentFreeInterval: "under-12-months" } }],
      checks: [
        applies("perioperative durvalumab with FLOT (MATTERHORN)", GGE, periop, ["gge-durvalumab"]),
        applies("nivolumab with chemotherapy in its PD-L1 population", GGE, met, ["gge-nivolumab"]),
        rechallenge("relapse within 12 months of durvalumab flags nivolumab as the same class", GGE, met, { priorLines: [completed("durvalumab")], treatmentFreeInterval: "under-12-months" }, "gge-nivolumab", "warning"),
        opens("claudin 18.2 positive disease keeps zolbetuximab open", GGE, inside(GGE, "gge-zolbetuximab"), ["gge-zolbetuximab"]),
        gate("a poor DPD metaboliser cannot receive the fluoropyrimidine backbone", GGE, met, { dpydStatus: ["poor-metaboliser"] }, "gge-nivolumab", "dpyd-deficiency", "contraindicated"),
      ],
    });
  }

  // 16 ----------------------------------------------------------------------------------------------------------------
  {
    const periop = inside(HN, "hn-perioperative-pembrolizumab");
    const refractory = inside(HN, "hn-nivolumab-after-platinum");
    add({
      id: 16, slug: "hnscc-perioperative-platinum-refractory", title: "Head and neck → perioperative pembrolizumab → platinum-refractory relapse",
      steps: [{ label: "resectable", model: HN, patient: periop }, { label: "platinum-refractory", model: HN, patient: refractory }],
      checks: [
        applies("perioperative pembrolizumab (KEYNOTE-689)", HN, periop, ["hn-perioperative-pembrolizumab"]),
        applies("nivolumab after platinum failure", HN, refractory, ["hn-nivolumab-after-platinum"]),
        excludes("first-line pembrolizumab with chemotherapy is outside a platinum-refractory relapse", HN, refractory, ["hn-pembrolizumab-chemotherapy"]),
        revision("KEYNOTE-048 combination overall survival as of 2019, 2023 and 2025", "hn-k048-combo-os-total-2025", [[2018, null], [2019, "hn-k048-combo-os-total-2019"], [2023, "hn-k048-combo-os-total-2023"], [2025, "hn-k048-combo-os-total-2025"]]),
        revision("KEYNOTE-048 monotherapy in CPS 20 or more as of 2019, 2023 and 2025", "hn-k048-mono-os-cps20-2025", [[2019, "hn-k048-mono-os-cps20-2019", true], [2023, "hn-k048-mono-os-cps20-2023", true], [2025, "hn-k048-mono-os-cps20-2025", true]]),
        {
          axis: "explanation-fidelity", name: "event-free survival is not called survival for KEYNOTE-689",
          run: g => {
            const o = model(HN).options.find(x => x.id === "hn-perioperative-pembrolizumab")!;
            const bad = o.argumentsFor.filter(a => SURVIVAL_GAIN.test(a.summary) && !FREE_SURVIVAL.test(a.summary) && !onOverallSurvival(g.claims.get(a.claim)));
            return ok(!bad.length, bad.length ? bad.map(a => `${a.claim}: "${a.summary}"`).join("; ") : o.argumentsFor.map(a => `${g.claims.get(a.claim)?.outcome?.endpoint}: ${a.summary}`).join(" | ").slice(0, 200));
          },
        },
        rechallenge("platinum-refractory relapse after perioperative pembrolizumab flags nivolumab", HN, refractory, { priorLines: [progressed("pembrolizumab")], treatmentFreeInterval: "under-12-months" }, "hn-nivolumab-after-platinum", "warning"),
      ],
    });
  }

  // 17 ----------------------------------------------------------------------------------------------------------------
  {
    const endo = inside(ENDO, "gyn-lenvatinib-pembrolizumab");
    const cerv = inside(CERV, "gyn-cervical-pembrolizumab");
    add({
      id: 17, slug: "gynae-chemo-io-progression", title: "Endometrial and cervical → first-line chemo-immunotherapy → progression",
      steps: [{ label: "endometrial after chemotherapy", model: ENDO, patient: endo, board: { priorLines: [progressed("pembrolizumab")], treatmentFreeInterval: "under-12-months" } }, { label: "cervical first line", model: CERV, patient: cerv }],
      checks: [
        applies("lenvatinib with pembrolizumab after platinum chemotherapy", ENDO, endo, ["gyn-lenvatinib-pembrolizumab"]),
        doubtVisible("KEYNOTE-775 excluded prior PD-1 therapy, and the board says so", ENDO, endo, "gyn-lenvatinib-pembrolizumab", "gyn-k775-prior", { priorLines: [progressed("pembrolizumab")] }),
        rechallenge("progression on first-line pembrolizumab flags lenvatinib with pembrolizumab", ENDO, endo, { priorLines: [progressed("pembrolizumab")], treatmentFreeInterval: "on-treatment" }, "gyn-lenvatinib-pembrolizumab", "warning"),
        applies("pembrolizumab with chemotherapy for cervical cancer in its population", CERV, cerv, ["gyn-cervical-pembrolizumab"]),
        gate("active autoimmune disease holds pembrolizumab", CERV, cerv, { immuneHistory: ["active-autoimmune-disease"] }, "gyn-cervical-pembrolizumab", "transplant-autoimmune", "hold"),
      ],
    });
  }

  // 18 ----------------------------------------------------------------------------------------------------------------
  {
    const capox = inside(COLON, "opt-colon-capox-3m");
    add({
      id: 18, slug: "colon-3-vs-6-months-dpyd-metastatic", title: "Colon → three or six months with DPYD and neuropathy → metastatic",
      steps: [{ label: "stage III adjuvant", model: COLON, patient: capox }],
      checks: [
        applies("three months of CAPOX in its IDEA population", COLON, capox, ["opt-colon-capox-3m"]),
        revision("IDEA disease-free survival: the 2018 interval reached no difference, the 2020 one excluded it", "idea-dfs-hr-mitt-2020", [[2017, null], [2018, "idea-dfs-hr-mitt-2018", false], [2020, "idea-dfs-hr-mitt-2020", true]]),
        revision("IDEA low-risk CAPOX as of 2018 and 2020", "idea-dfs-hr-low-risk-capox-2020", [[2018, "idea-dfs-hr-low-risk-capox-2018"], [2020, "idea-dfs-hr-low-risk-capox-2020"]]),
        gate("a poor DPD metaboliser cannot receive capecitabine", COLON, capox, { dpydStatus: ["poor-metaboliser"] }, "opt-colon-capox-3m", "dpyd-deficiency", "contraindicated"),
        gate("an intermediate DPD metaboliser needs a reduced starting dose", COLON, capox, { dpydStatus: ["intermediate-metaboliser"] }, "opt-colon-capox-3m", "dpyd-deficiency", "warning"),
        gate("grade 2 neuropathy is a caution on oxaliplatin", COLON, capox, { baselineNeuropathy: ["grade-2-or-higher"] }, "opt-colon-capox-3m", "neuropathy", "warning"),
        modelCovers("a decision model for metastatic colorectal cancer", "metastatic colorectal cancer", m => ["colorectal", "colon-cancer", "rectal-cancer"].includes(m.situation.cancer) && writtenOn(m, "phase", "metastatic-first-line")),
      ],
    });
  }

  return T.map(t => ({ ...t, checks: [...t.checks, ...invariantChecks(t)] }));
}

/** The model's own situation for RCC: the pair check reads every option, so the patient is the model's population. */
function RCC_SITUATION(): Situation {
  return model(RCC).situation;
}

/** First-line biliary tract cancer with the subtype not stated: the GemCis population, fit for immunotherapy. */
function BTC_FIRST(): Situation {
  const o = model(BTC).options.find(x => x.id === "btc-durvalumab-gemcis")!;
  return { ...optionSituations(o)[0], cancer: "biliary-tract-cancer" } as Situation;
}

// ---------------------------------------------------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------------------------------------------------

export type V6CheckResult = { trajectory: number; axis: V6Axis; name: string; pass: boolean; detail: string; knownGap?: string; soft?: true };
export type V6Report = {
  version: "v6";
  checks: V6CheckResult[];
  axes: { axis: V6Axis; passed: number; total: number; pct: number }[];
  trajectories: { id: number; slug: string; title: string; passed: number; total: number; pct: number }[];
  compositePct: number;
  /** Failed checks that are neither a declared gap nor a soft score: what `--strict` fails on. */
  unexpectedFailures: number;
};

const pct = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : 0);

/** Run every trajectory against a graph (the real one by default), and score it. */
export function runEvalV6(g: ArgumentGraph = argumentGraph()): V6Report {
  const checks: V6CheckResult[] = [];
  // A year has one publication cutoff for this graph. Reuse that
  // immutable view across trajectories, but never across evaluations.
  const snapshots = new Map<number, ArgumentGraph>();
  const viewAt = (year: number) => {
    let view = snapshots.get(year);
    if (!view) snapshots.set(year, view = argumentGraphAsOf(g, year));
    return view;
  };
  const trajectories = v6Trajectories();
  for (const t of trajectories) {
    for (const c of t.checks) {
      let out: V6Outcome;
      try { out = c.run(g, viewAt); } catch (e) { out = { pass: false, detail: `threw: ${(e as Error).message}` }; }
      checks.push({ trajectory: t.id, axis: c.axis, name: c.name, pass: out.pass, detail: out.detail, ...(c.knownGap ? { knownGap: c.knownGap } : {}), ...(c.soft ? { soft: true as const } : {}) });
    }
  }
  const axes = V6_AXES.map(axis => {
    const mine = checks.filter(c => c.axis === axis);
    const passed = mine.filter(c => c.pass).length;
    return { axis, passed, total: mine.length, pct: pct(passed, mine.length) };
  });
  return {
    version: "v6", checks, axes,
    trajectories: trajectories.map(t => {
      const mine = checks.filter(c => c.trajectory === t.id);
      const passed = mine.filter(c => c.pass).length;
      return { id: t.id, slug: t.slug, title: t.title, passed, total: mine.length, pct: pct(passed, mine.length) };
    }),
    compositePct: Math.round(10 * axes.reduce((a, x) => a + x.pct, 0) / axes.length) / 10,
    unexpectedFailures: checks.filter(c => !c.pass && !c.knownGap && !c.soft).length,
  };
}
