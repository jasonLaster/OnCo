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
  expect(full.map(o => [o.id, o.eligibility])).toEqual(bare.map(o => [o.id, o.eligibility]));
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
