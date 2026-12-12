import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { answerAt, answerSpace, ENUMERATION_LIMIT } from "@/lib/decision-tool-core";
import { DECISION_TOOLS, enumerateAnswers } from "@/lib/decision-tools";
import { evaluateDecision, optionSituations } from "./decision";
import { compileLookupTable, evaluateEligibilityLite } from "./eligibility";
import { DIMENSIONS, DIMENSION_NAMES, type Situation } from "./situation";

describe("browser eligibility", () => {
  it("has no module dependencies, including schemas and corpus data", () => {
    const source = readFileSync("src/lib/reasoning/eligibility.ts", "utf8");
    expect(source).not.toMatch(/\b(?:import|require|zod)\b|\bfrom\s*["']|(?:@|src)\/data\//);
  });

  it("reports every dimension in schema order, regardless of branch order", () => {
    const patient = { cancer: "test" };
    const rules = [...DIMENSION_NAMES].reverse().map(d => ({ ...patient, [d]: [DIMENSIONS[d][0]] }));
    expect(evaluateEligibilityLite(rules, patient).missingDimensions).toEqual(DIMENSION_NAMES);
  });

  it("distinguishes partial overlap, a contradicted branch and a narrower cancer", () => {
    const parents = new Map([["child", "parent"], ["parent", "root"]]);
    const rule = { cancer: "root", clinicalStage: ["II", "III"] };
    const patient = { cancer: "child", clinicalStage: ["II", "IV"] };
    expect(evaluateEligibilityLite([{ ...rule, phase: ["adjuvant-after-primary-surgery"], clinicalStage: ["I"] }, rule], patient, parents))
      .toEqual({ eligibility: "undetermined", missingDimensions: ["clinicalStage"] });
    expect(evaluateEligibilityLite([rule, { cancer: "parent" }], patient, parents).eligibility).toBe("applies");
    // A person stated at a parent cancer is not outside a branch on its subtype: the subtype decides (Wave 11A).
    expect(evaluateEligibilityLite([patient], rule, parents)).toEqual({ eligibility: "undetermined", missingDimensions: ["cancer", "clinicalStage"] });
    expect(evaluateEligibilityLite([patient], { ...rule, clinicalStage: ["I"] }, parents).eligibility).toBe("ineligible");
    expect(evaluateEligibilityLite([patient], { ...rule, cancer: "elsewhere" }, parents).eligibility).toBe("ineligible");
  });

  it.each(["idh-mutant-astrocytoma", "oligodendroglioma", "dipg-dmg", "paediatric-low-grade-glioma"])("keeps %s outside every glioblastoma branch in both engines", cancer => {
    const g = argumentGraph();
    const model = decisionModels.find(m => m.id === "glioblastoma-1l-decision")!;
    expect(g.cancerParents.get(cancer)).toBe("glioblastoma");
    expect(model.options.map(o => o.id)).toEqual(expect.arrayContaining(["standard", "short", "fields"]));
    for (const option of model.options) {
      const branches = optionSituations(option);
      for (const branch of branches) {
        const compare = (patient: Situation, expected: string) => {
          const full = evaluateDecision(g, model, patient).find(o => o.id === option.id)!;
          expect(full.eligibility, option.id).toBe(expected);
          expect(evaluateEligibilityLite(branches, patient, g.cancerParents), option.id)
            .toEqual({ eligibility: expected, missingDimensions: [] });
        };
        compare(branch, "applies");
        compare({ ...branch, cancer }, "ineligible");
      }
    }
  });

  it.each(["melanoma-io-decision", "melanoma-stage-iii-perioperative-decision"])(
    "keeps uveal melanoma out of %s even when the primary is entered as cutaneous", modelId => {
      const g = argumentGraph();
      const model = decisionModels.find(m => m.id === modelId)!;
      expect(g.cancerParents.get("uveal-melanoma")).toBe("melanoma");
      expect(model.options.length).toBeGreaterThan(0);
      for (const option of model.options) {
        const branches = optionSituations(option);
        for (const branch of branches) {
          for (const [cancer, expected] of [["melanoma", "applies"], ["uveal-melanoma", "ineligible"]] as const) {
            const patient: Situation = { ...branch, cancer, melanomaPrimary: ["cutaneous"] };
            const full = evaluateDecision(g, model, patient).find(o => o.id === option.id)!;
            expect(full.eligibility, option.id).toBe(expected);
            expect(evaluateEligibilityLite(branches, patient, g.cancerParents), option.id)
              .toEqual({ eligibility: expected, missingDimensions: [] });
          }
        }
      }
    });

  it("matches every option on every branch and each single-dimension omission", () => {
    const g = argumentGraph();
    expect(decisionModels.length).toBeGreaterThanOrEqual(18);
    let branches = 0, omissions = 0, comparisons = 0;
    for (const model of decisionModels) {
      function compare(patient: Situation) {
        const expected = evaluateDecision(g, model, patient).map(({ eligibility, missingDimensions }) => ({ eligibility, missingDimensions }));
        const actual = model.options.map(opt => evaluateEligibilityLite(optionSituations(opt), patient, g.cancerParents));
        expect(actual, model.id + " " + JSON.stringify(patient)).toEqual(expected);
        comparisons += actual.length;
      }
      for (const option of model.options) for (const branch of optionSituations(option)) {
        compare(branch);
        branches++;
        for (const d of DIMENSION_NAMES) {
          if (!branch[d]) continue;
          const partial = { ...branch };
          delete partial[d];
          compare(partial);
          omissions++;
        }
      }
    }
    console.info({ models: decisionModels.length, branches, omissions, comparisons });
  });

  it("round-trips every tool's ordered cards through a JSON table and rejects ambiguous keys", () => {
    for (const tool of DECISION_TOOLS) {
      const space = answerSpace(tool);
      const answers = space <= ENUMERATION_LIMIT
        ? enumerateAnswers(tool)
        : Array.from({ length: 1000 }, (_, k) => answerAt(tool, Math.floor((k * space) / 1000)));
      const keys = answers.map(a => JSON.stringify(tool.inputs.map(i => a[i.id])));
      const table = compileLookupTable(keys, key => {
        const values: string[] = JSON.parse(key);
        return tool.decide(Object.fromEntries(tool.inputs.map((input, i) => [input.id, values[i]])));
      });
      const shipped = JSON.parse(JSON.stringify(table));
      expect(keys.map(k => shipped[k])).toEqual(answers.map(a => tool.decide(a)));
    }
    expect(() => compileLookupTable(["a", "a"], () => [])).toThrow("Duplicate answer key");
  });
});
