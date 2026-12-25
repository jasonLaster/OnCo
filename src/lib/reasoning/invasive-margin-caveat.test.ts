import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { evaluateDecision } from "./decision";
import { INK_ON_TUMOUR_RULE, INVASIVE_UNDER_1MM_RULE } from "./invasive-margin-caveat";
import type { Situation } from "./situation";
import { projectChartToPatient } from "./trial-eligibility";

const g = argumentGraph();
const conserved: Situation = { cancer: "breast-cancer", breastProcedure: ["conservation"] };

function read(value: number, situation: Situation = conserved, extra: { quantity?: string; qualifier?: "less-than" } = {}) {
  const patientFacts = projectChartToPatient({ id: "t", situation, facts: [{ id: "f", kind: "number", status: "live",
    quantity: extra.quantity ?? "radial-margin-clearance", value, unit: "mm", quote: `Clearance ${value} mm.`, ...(extra.qualifier ? { qualifier: extra.qualifier } : {}) }] }, g.cancerParents);
  const rows = (f?: typeof patientFacts) => decisionModels.flatMap(m => evaluateDecision(g, m, situation, f ? { patientFacts: f } : {}));
  const bare = rows(), full = rows(patientFacts);
  // Owner rule: a failed check is a caveat and never removes an option.
  // A close margin only reopens the choice of operation, which the first operation had closed.
  const moved = full.filter((o, i) => o.eligibility !== bare[i].eligibility);
  for (const o of moved) {
    expect(["mst-nsm", "mst-ssm", "mst-bct"]).toContain(o.id);
    expect([bare.find(b => b.id === o.id)!.eligibility, o.eligibility]).toEqual(["ineligible", "undetermined"]);
  }
  return Object.fromEntries(full.map(o => [o.id, o.trialCaveats.filter(c => c.trialId === "nice-ng101")]).filter(([, c]) => c.length)) as Record<string, ReturnType<typeof evaluateDecision>[number]["trialCaveats"]>;
}

it("quotes the guideline exactly as the corpus holds it", () => {
  const texts = g.claims.get("bsurg-margin")!.evidence.map(e => e.quote?.text);
  for (const { source } of [INK_ON_TUMOUR_RULE, INVASIVE_UNDER_1MM_RULE]) {
    if (!("quote" in source)) throw new Error("no quote");
    expect(texts).toContain(source.quote);
    expect(createHash("sha256").update(source.quote).digest("hex")).toBe(source.quoteSha256);
  }
});

it("warns beside breast radiotherapy when invasive cancer is under 1 mm from the edge", () => {
  const close = read(0.5);
  expect(close["whole-breast"][0]).toMatchObject({ ruleId: INVASIVE_UNDER_1MM_RULE.id, chartQuotes: ["Clearance 0.5 mm."] });
  expect(close["whole-breast"][0].reason).toContain("not a settled clear margin");
  expect(read(0)["whole-breast"][0].ruleId).toBe(INK_ON_TUMOUR_RULE.id);
  expect(read(1, conserved, { qualifier: "less-than" })["whole-breast"]).toHaveLength(1);
});

it("stays silent at the threshold, for DCIS, for a non-radial margin, and after mastectomy", () => {
  expect(read(1)).toEqual({});
  expect(read(5)).toEqual({});
  expect(read(0.5, { ...conserved, cancer: "ductal-carcinoma-in-situ" })).toEqual({});
  expect(read(0.5, conserved, { quantity: "anterior-margin-clearance" })).toEqual({});
  expect(read(0.5, { ...conserved, breastProcedure: ["mastectomy"] })).toEqual({});
});

it("keeps the closest margin and its own quotation when two share a name, in either order and unit", () => {
  const caveat = (...margins: [quantity: string, value: number, unit?: string][]) => {
    const patientFacts = projectChartToPatient({ id: "t", situation: conserved, facts: margins.map(([quantity, value, unit = "mm"]) => (
      { kind: "number" as const, status: "live" as const, quantity, value, unit, quote: `${quantity} ${value} ${unit}` })) }, g.cancerParents);
    return evaluateDecision(g, decisionModels.find(m => m.id === "breast-surgery-decision")!, conserved, { patientFacts })
      .find(o => o.id === "whole-breast")!.trialCaveats;
  };
  const radial = "radial-margin-clearance";
  for (const order of [[0.5, 5], [5, 0.5]]) {
    const [c, ...rest] = caveat(...order.map((v): [string, number] => [radial, v]));
    expect(rest).toEqual([]);
    expect(c.reason).toContain("clearance is 0.5 mm");
    expect(c.chartQuotes).toEqual([`${radial} 0.5 mm`]);
  }
  expect(caveat([radial, 5], [radial, 0.05, "cm"])[0]).toMatchObject({ ruleId: INVASIVE_UNDER_1MM_RULE.id, chartQuotes: [`${radial} 0.05 cm`] });
  expect(caveat([radial, 5], [radial, 1])).toEqual([]);
  expect(caveat([radial, 0.5, "cm"])).toEqual([]);
});
