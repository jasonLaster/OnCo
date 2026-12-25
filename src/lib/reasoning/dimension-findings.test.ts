import { expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import type { Criterion } from "./criterion";
import { evaluateDecision } from "./decision";
import { DIMENSION_FINDINGS, entailedFindings } from "./dimension-findings";
import { DIMENSIONS, type Situation } from "./situation";
import { evaluateTrialRules, projectChartToPatient, situationToPatient } from "./trial-eligibility";

const g = argumentGraph();
const failed = (trial: string, situation: Situation) =>
  evaluateTrialRules(trial, [...g.trialRulesFor(trial)], situationToPatient(situation, g.cancerParents)).caveats.map(c => c.ruleId);

it("names only findings a checked rule uses, and only real dimension values", () => {
  const used = new Set<string>();
  const walk = (c: Criterion): void => {
    if ("not" in c) walk(c.not);
    else if ("unless" in c) { walk(c.unless.rule); walk(c.unless.except); }
    else if ("all" in c) c.all.forEach(walk);
    else if ("any" in c) c.any.forEach(walk);
    else if (c.atom === "finding") used.add(c.finding);
  };
  for (const rules of g.trialRules.values()) for (const r of rules) if (r.trust === "checked") walk(r.criterion);
  for (const claim of g.claims.values()) {
    const sp = claim.safetyProfile;
    if (sp?.trust === "checked" && !sp.lost.length && sp.elevatedRiskWhen) walk(sp.elevatedRiskWhen);
  }
  for (const e of DIMENSION_FINDINGS) {
    for (const v of e.values) expect(DIMENSIONS[e.dimension] as readonly string[], e.dimension).toContain(v);
    expect(e.findings.filter(f => !used.has(f)), e.dimension).toEqual([]);
  }
});

it.each<[string, string, Situation]>([
  ["clear", "clear-reg-27", { cancer: "rcc", priorIld: ["history-of-ild"] }],
  ["mirasol", "mirasol-reg-28", { cancer: "ovarian", priorIld: ["history-of-ild"] }],
  ["keynote-048", "keynote-048-reg-18", { cancer: "head-and-neck", immuneHistory: ["solid-organ-transplant"] }],
  ["checkmate-067", "checkmate-067-reg-9", { cancer: "melanoma", immuneHistory: ["active-autoimmune-disease"] }],
  ["mountaineer", "mountaineer-reg-18", { cancer: "colorectal", hbvStatus: ["hbsag-positive"] }],
  ["katherine", "katherine-reg-22", { cancer: "breast-cancer", baselineNeuropathy: ["grade-2-or-higher"] }],
  ["elevate-tn", "elevate-tn-reg-29", { cancer: "cll", pregnancyStatus: ["pregnant"] }],
  ["profound", "profound-reg-10", { cancer: "prostate", cnsMetastasisStatus: ["stable-treated"] }],
  ["codebreak-300", "codebreak-300-reg-13", { cancer: "colorectal", cnsMetastasisStatus: ["leptomeningeal"] }],
])("shows the %s exclusion a stated dimension fails (%s)", (trial, rule, situation) => {
  expect(failed(trial, situation)).toContain(rule);
  expect(failed(trial, { cancer: situation.cancer })).not.toContain(rule);
});

it("leaves near misses unknown", () => {
  // Steroids were needed: not stated by a history of the disease.
  expect(failed("keynote-024-189", { cancer: "nsclc", priorIld: ["history-of-ild"] })).not.toContain("keynote-024-189-reg-22");
  // Warfarin: not stated by therapeutic anticoagulation.
  expect(failed("elevate-tn", { cancer: "cll", anticoagulation: ["therapeutic"] })).not.toContain("elevate-tn-reg-27");
  // Treated and stable is not active.
  expect(failed("ev-302", { cancer: "urothelial", cnsMetastasisStatus: ["stable-treated"] })).not.toContain("ev-302-reg-14");
  // A set with an unaffected value settles nothing, and a stated absence writes no fact.
  expect(entailedFindings({ cancer: "nsclc", priorIld: ["none", "history-of-ild"] })).toEqual([]);
  expect(entailedFindings({ cancer: "nsclc", priorIld: ["none"], immuneHistory: ["none"], pregnancyStatus: ["not-pregnant"] })).toEqual([]);
});

it("shows unresolved ground-glass opacities beside T-DXd without removing it", () => {
  const model = decisionModels.find(m => m.options.some(o => o.id === "mher2-tdxd-after-docetaxel"))!;
  const option = model.options.find(o => o.id === "mher2-tdxd-after-docetaxel")!;
  const situation = [option.appliesTo].flat()[0] as Situation;
  const chart = (status: "live" | "replaced") => projectChartToPatient({ id: "t", situation, facts: [{ id: "f", kind: "text", status,
    schemaGap: "unresolved-prior-chest-ct-ggo-for-ild-risk", value: "x", quote: "Prior CT showed patchy ground-glass opacities." }] }, g.cancerParents);
  const at = (patientFacts?: ReturnType<typeof chart>) => evaluateDecision(g, model, situation, patientFacts ? { patientFacts } : {}).find(o => o.id === option.id)!;
  const caveat = at(chart("live")).trialCaveats.find(c => c.ruleId === "destiny-breast03-reg-9");
  expect(caveat?.chartQuotes).toEqual(["Prior CT showed patchy ground-glass opacities."]);
  expect(at(chart("live")).eligibility).toBe(at().eligibility);
  expect(at().eligibility).toBe("applies");
  expect(at(chart("replaced")).trialCaveats.map(c => c.ruleId)).not.toContain("destiny-breast03-reg-9");
});
