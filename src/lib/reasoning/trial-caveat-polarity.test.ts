import { describe, expect, it } from "vitest";
import { convexEditionBase } from "@/lib/convex-edition";
import { trialRulesFrom } from "./argument";
import { factKey, hasNegatedUnless, trusted, type Atom, type Criterion, type Fact, type Patient, type Rule } from "./criterion";
import { describeTrialCaveatReason, evaluateTrialRules, situationToPatient } from "./trial-eligibility";

const trials = convexEditionBase()!.entities.filter(e => e.kind === "trial");
const corpus = [...trialRulesFrom(trials).values()].flat();
const rule = (id: string): Rule => {
  const found = corpus.find(r => r.id === id);
  if (!found) throw new Error(`No corpus rule ${id}`);
  return found;
};
const reasons = (r: Rule, facts: Patient["facts"]) => evaluateTrialRules(r.subject.id, [r], { facts }).caveats.map(c => c.reason);
const synthetic = (statedAs: Rule["statedAs"], criterion: Criterion): Rule => ({ ...rule("euramos-1-reg-19"), id: "synthetic", statedAs, criterion });
const treatment = (agentOrClass: string, extra: Partial<Extract<Atom, { atom: "treatment" }>> = {}): Atom =>
  ({ atom: "treatment", agentOrClass, settings: ["prior"], ...extra });

type Facts = Record<string, Fact>;

/** A fact that makes one atom met (or not met), or none when a stated fact cannot decide it. */
function factFor(a: Atom, met: boolean): Fact | undefined {
  if (a.atom === "text") return undefined;
  if (a.atom === "treatment" && !a.count) return { values: [met ? "yes" : "no"] };
  if ("values" in a) return { values: met ? [a.values[0]!] : ["a value the rule does not list"] };
  const b = a.atom === "treatment" ? a.count! : (a as { min?: number; max?: number });
  if (!met) return b.max !== undefined ? { min: b.max + 1, max: b.max + 1 } : { min: b.min! - 1, max: b.min! - 1 };
  const x = b.min !== undefined && b.max !== undefined ? (b.min + b.max) / 2 : b.min !== undefined ? b.min + 1 : b.max! - 1;
  return { min: x, max: x };
}

/** Every distinct way to drive a criterion to a verdict: one fact map for each deciding branch. */
function waysTo(c: Criterion, met: boolean): Facts[] {
  if ("atom" in c) {
    const fact = factFor(c, met);
    return fact ? [{ [factKey(c)]: fact }] : [];
  }
  if ("not" in c) return waysTo(c.not, !met);
  const parts = "all" in c ? c.all : "any" in c ? c.any : [c.unless.rule, c.unless.except];
  if (("all" in c) !== met) return parts.flatMap(p => waysTo(p, met));
  return parts.reduce<Facts[]>((acc, p) => {
    const ways = waysTo(p, met);
    // Vary one part at a time from its first way, so the count stays additive rather than a product.
    return acc.length && ways.length
      ? [...acc.map(a => ({ ...a, ...ways[0]! })), ...ways.slice(1).map(w => ({ ...acc[0]!, ...w }))]
      : [];
  }, [{}]);
}

/** Atoms under an odd number of `not`s, read from the rule's structure alone: what the trial ruled out. */
function ruledOut(c: Criterion, negated = false, out = new Map<Atom, boolean>()): Map<Atom, boolean> {
  if ("atom" in c) out.set(c, negated);
  else if ("not" in c) ruledOut(c.not, !negated, out);
  else for (const p of "all" in c ? c.all : "any" in c ? c.any : [c.unless.rule, c.unless.except]) ruledOut(p, negated, out);
  return out;
}

// "required no prior|concurrent" is the treatment wording; a required finding can itself be named "no evidence of disease".
const SAYS_RULED_OUT = /^Trial (?:excluded|required no (?:prior|concurrent)) /;
const SAYS_REQUIRED = /^Trial required (?!no (?:prior|concurrent) )/;
const FALLBACK = "The stated clinical situation falls outside a checked entry criterion for this trial.";

describe("trial caveat polarity", () => {
  it.each([
    ["checkmate-227-reg-1", "Trial required no prior systemic anticancer therapy; the stated history includes it."],
    ["checkmate-9la-reg-2", "Trial required no prior systemic anticancer therapy; the stated history includes it."],
    ["mosaic-reg-6", "Trial required no prior chemotherapy treatment; the stated history includes it."],
    ["prodige-24-reg-5", "Trial required no prior chemotherapy treatment; the stated history includes it."],
    ["euramos-1-reg-19", "Trial required no prior chemotherapy treatment; the stated history includes it."],
    ["maps-reg-7", "Trial excluded prior chemotherapy treatment matching the stated history."],
  ])("says %s ruled out the prior treatment a patient has had", (id, expected) => {
    const patient = situationToPatient(
      { cancer: "lung-adenocarcinoma" }, undefined, undefined, undefined, [{ drug: "carboplatin", outcome: "progressed", line: 1 }],
    );
    expect(evaluateTrialRules(rule(id).subject.id, [rule(id)], patient).caveats.map(c => c.reason)).toEqual([expected]);
  });

  it("says a trial required prior treatment when the patient has not had it, however the rule is stored", () => {
    expect(reasons(rule("arasens-reg-4"), { [factKey(treatment("androgen-deprivation-therapy"))]: { values: ["no"] } }))
      .toEqual(["Trial required prior androgen deprivation therapy not matched by the stated history."]);
    // "Has not received prior bevacizumab treatment", listed as an exclusion, is a requirement for bevacizumab.
    expect(reasons(rule("rosella-reg-18"), { [factKey(treatment("bevacizumab"))]: { values: ["no"] } }))
      .toEqual(["Trial required prior bevacizumab treatment not matched by the stated history."]);
  });

  it("states counted and concurrent treatment as the rule does", () => {
    const atMostTwo = treatment("chemotherapy", { count: { max: 2, unit: "lines" } });
    const three = { [factKey(atMostTwo)]: { min: 3, max: 3 } };
    expect(reasons(synthetic("required", atMostTwo), three))
      .toEqual(["Trial required at most 2 lines of prior chemotherapy treatment; the stated history is 3 lines."]);
    const atLeastThree = treatment("chemotherapy", { count: { min: 3, unit: "lines" } });
    expect(reasons(synthetic("excluded", { not: atLeastThree }), three))
      .toEqual(["Trial excluded at least 3 lines of prior chemotherapy treatment; the stated history is 3 lines."]);
    const concurrent = treatment("biologic-therapy", { settings: ["concurrent"] });
    expect(reasons(synthetic("required", { not: concurrent }), { [factKey(concurrent)]: { values: ["yes"] } }))
      .toEqual(["Trial required no concurrent biologic therapy; the stated history includes it."]);
  });

  it("reads number and window bounds from the criterion, not from the heading the rule was listed under", () => {
    const grade: Atom = { atom: "number", quantity: "peripheralMotorNeuropathyGrade", unit: "grade", min: 2 };
    expect(reasons(rule("atomic-reg-23"), { [factKey(grade)]: { min: 3, max: 3 } }))
      .toEqual([expect.stringMatching(/^Trial excluded peripheral motor neuropathy grade at least 2\b/)]);

    const recent: Atom = { atom: "window", from: "last-surgery", to: "randomization", max: 4, unit: "weeks" };
    const twoWeeks = { [factKey(recent)]: { min: 2, max: 2 } };
    expect(reasons(synthetic("excluded", { not: recent }), twoWeeks))
      .toEqual(["Trial excluded a time from last surgery to randomization of at most 4 weeks; the stated interval is 2 weeks."]);
    const washout: Atom = { ...recent, min: 4, max: undefined };
    expect(reasons(synthetic("required", washout), twoWeeks))
      .toEqual(["Trial required time from last surgery to randomization of at least 4 weeks; the stated interval is 2 weeks."]);
  });

  it("calls an unmet exception to an exclusion an exception, not a requirement", () => {
    const malignancy: Atom = { atom: "finding", finding: "prior-malignancy", values: ["yes"] };
    const skin: Atom = { atom: "finding", finding: "treated-skin-cancer", values: ["yes"] };
    expect(reasons(synthetic("excluded", { unless: { rule: { not: malignancy }, except: skin } }), {
      [factKey(malignancy)]: { values: ["yes"] }, [factKey(skin)]: { values: ["no"] },
    })).toEqual([
      "Trial excluded patients when prior malignancy is yes; the stated finding is yes. "
      + "Trial made an exception when treated skin cancer is yes; the stated finding is no.",
    ]);
  });

  it("has no checked rule with an unless wrapped under an odd number of nots", () => {
    const invertedUnless = corpus
      .filter(r => trusted(r) && hasNegatedUnless(r.criterion))
      .map(r => r.id);
    expect(invertedUnless).toEqual([]);
  });

  it("inverts no checked rule in the corpus", () => {
    const inverted: string[] = [];
    const ruledOutTreatment = new Set<string>();
    const requiredTreatment = new Set<string>();
    const fired = new Set<string>();
    const kinds = new Set<string>();
    const constraining = corpus.filter(r => trusted(r) && r.statedAs !== "permitted");
    for (const r of constraining) {
      const polarity = ruledOut(r.criterion);
      for (const facts of waysTo(r.criterion, false)) {
        const patient: Patient = { facts, ...(r.reach.kind === "all" ? {} : { reach: { [r.reach.kind]: r.reach.text } }) };
        const caveat = evaluateTrialRules(r.subject.id, [r], patient).caveats[0];
        if (!caveat) continue; // Two atoms of one rule needed different values of the same fact.
        fired.add(r.id);
        const signs = caveat.atoms.map(a => polarity.get(a)!);
        if (!signs.includes(true) && /Trial (?:excluded|required no (?:prior|concurrent) |made an exception)/.test(caveat.reason)) inverted.push(`${r.id}: ${caveat.reason}`);
        if ((!signs.includes(false) || r.statedAs === "excluded") && signs.includes(true) && /Trial required (?!no (?:prior|concurrent) )/.test(caveat.reason)) {
          inverted.push(`${r.id}: ${caveat.reason}`);
        }
        for (const atom of caveat.atoms) {
          const negated = polarity.get(atom)!;
          const text = describeTrialCaveatReason(r, { ruleIds: [r.id], atoms: [atom] }, patient);
          kinds.add(`${atom.atom}:${negated}`);
          if (atom.atom === "treatment") (negated ? ruledOutTreatment : requiredTreatment).add(r.id);
          if (text === FALLBACK || !(negated ? SAYS_RULED_OUT : SAYS_REQUIRED).test(text)) inverted.push(`${r.id}: ${text}`);
        }
      }
    }
    console.info(`Polarity audit: ${constraining.length} checked rules, ${fired.size} can fire, `
      + `${ruledOutTreatment.size} rule out and ${requiredTreatment.size} require prior treatment, `
      + `${new Set(inverted.map(x => x.split(": ")[0])).size} inverted.`);
    expect([...new Set(inverted)]).toEqual([]);
    for (const kind of ["treatment", "number", "window", "finding", "dimension"]) {
      expect(kinds).toContain(`${kind}:true`);
      expect(kinds).toContain(`${kind}:false`);
    }
    expect(ruledOutTreatment.size).toBeGreaterThan(100);
    expect(requiredTreatment.size).toBeGreaterThan(50);
  });
});
