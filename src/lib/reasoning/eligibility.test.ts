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

  describe("in-situ and precursor subtype exclusions", () => {
    const g = argumentGraph();
    const openFor = (cancer: string) => {
      const open: string[] = [];
      for (const model of decisionModels) {
        for (const option of model.options) {
          const branches = optionSituations(option);
          const full = evaluateDecision(g, model, { cancer }, {}, [option])[0]!;
          const lite = evaluateEligibilityLite(branches, { cancer }, g.cancerParents);
          expect(lite, `${cancer} ${model.id}/${option.id}`).toEqual({
            eligibility: full.situationEligibility,
            missingDimensions: full.situationEligibility === "undetermined" ? full.missingDimensions : [],
          });
          if (full.situationEligibility !== "ineligible") open.push(`${model.id}/${option.id}`);
        }
      }
      return open;
    };

    const assertExcludedEvenWithBranchDimensions = (cancer: string, modelIds: readonly string[]) => {
      for (const modelId of modelIds) {
        const model = decisionModels.find(m => m.id === modelId)!;
        expect(model, modelId).toBeDefined();
        for (const option of model.options) {
          const branches = optionSituations(option);
          for (const branch of branches) {
            const patient: Situation = { ...branch, cancer };
            const full = evaluateDecision(g, model, patient, {}, [option])[0]!;
            const lite = evaluateEligibilityLite(branches, patient, g.cancerParents);
            expect(full.situationEligibility, `${cancer} ${modelId}/${option.id}`).toBe("ineligible");
            expect(lite, `${cancer} ${modelId}/${option.id}`).toEqual({ eligibility: "ineligible", missingDimensions: [] });
          }
        }
      }
    };

    it("excludes invasive/metastatic breast options for DCIS while keeping local surgery and WBI options", () => {
      expect(g.cancerParents.get("ductal-carcinoma-in-situ")).toBe("breast-cancer");
      expect(openFor("ductal-carcinoma-in-situ")).toEqual([
        "breast-surgery-decision/conserve-rt",
        "breast-surgery-decision/mastectomy",
        "breast-surgery-decision/reconstruction",
        "breast-surgery-decision/whole-breast",
      ]);
      assertExcludedEvenWithBranchDimensions("ductal-carcinoma-in-situ", [
        "tnbc-residual-adjuvant-decision",
        "tnbc-neoadjuvant-backbone-decision",
        "metastatic-tnbc-sequencing-decision",
        "her2-residual-adjuvant-decision",
        "metastatic-her2-decision",
        "hr-positive-cdk46-adjuvant-decision",
        "metastatic-hrpos-sequencing-decision",
        "breast-axilla-nodal-rt-decision",
        "mastectomy-type-decision",
        "breast-radiotherapy-decision",
        "breast-survivorship-decision",
      ]);
      // Invasive breast cancer controls remain eligible on systemic/metastatic models.
      const metHer2 = decisionModels.find(m => m.id === "metastatic-her2-decision")!;
      const thp = metHer2.options.find(o => o.id === "mher2-thp")!;
      const invPatient: Situation = { ...optionSituations(thp)[0]!, cancer: "invasive-breast-carcinoma-no-special-type" };
      expect(evaluateDecision(g, metHer2, invPatient, {}, [thp])[0]!.situationEligibility).toBe("applies");
      expect(evaluateEligibilityLite(optionSituations(thp), invPatient, g.cancerParents).eligibility).toBe("applies");
    });

    it("excludes all invasive and local carcinoma breast options for LCIS", () => {
      expect(g.cancerParents.get("lobular-carcinoma-in-situ")).toBe("breast-cancer");
      expect(openFor("lobular-carcinoma-in-situ")).toEqual([]);
      assertExcludedEvenWithBranchDimensions("lobular-carcinoma-in-situ", [
        "metastatic-hrpos-sequencing-decision",
        "hr-positive-cdk46-adjuvant-decision",
        "breast-surgery-decision",
      ]);
      // Invasive lobular carcinoma control stays eligible.
      const metHr = decisionModels.find(m => m.id === "metastatic-hrpos-sequencing-decision")!;
      const ribo = metHr.options.find(o => o.id === "mhrpos-first-ribociclib")!;
      const ilcPatient: Situation = { ...optionSituations(ribo)[0]!, cancer: "invasive-lobular-carcinoma" };
      expect(evaluateDecision(g, metHr, ilcPatient, {}, [ribo])[0]!.situationEligibility).toBe("applies");
      expect(evaluateEligibilityLite(optionSituations(ribo), ilcPatient, g.cancerParents).eligibility).toBe("applies");
    });

    it("excludes Stage IB–IV NSCLC systemic/CRT options for lung AIS/MIA while keeping Stage IA local options", () => {
      expect(g.cancerParents.get("lung-adenocarcinoma-in-situ-and-minimally-invasive")).toBe("nsclc");
      expect(openFor("lung-adenocarcinoma-in-situ-and-minimally-invasive")).toEqual([
        "nsclc-early-local-decision/nsclc-early-lobectomy",
        "nsclc-early-local-decision/nsclc-early-sublobar-or-sabr",
        "nsclc-early-local-decision/nsclc-early-sabr-declining-surgery",
        "nsclc-early-local-decision/nsclc-early-lung-function-tests",
      ]);
      assertExcludedEvenWithBranchDimensions("lung-adenocarcinoma-in-situ-and-minimally-invasive", [
        "nsclc-resected-adjuvant-decision",
        "metastatic-nsclc-1l-decision",
        "nsclc-stage3-decision",
      ]);
      // Invasive lung adenocarcinoma control stays eligible for metastatic 1L.
      const metNsclc = decisionModels.find(m => m.id === "metastatic-nsclc-1l-decision")!;
      const osi = metNsclc.options.find(o => o.id === "opt-mnsclc-osimertinib")!;
      const invLung: Situation = { ...optionSituations(osi)[0]!, cancer: "lung-adenocarcinoma" };
      expect(evaluateDecision(g, metNsclc, invLung, {}, [osi])[0]!.situationEligibility).toBe("applies");
      expect(evaluateEligibilityLite(optionSituations(osi), invLung, g.cancerParents).eligibility).toBe("applies");
    });

    it("excludes invasive PDAC options for IPMN cystic precursors while leaving IPMN-associated carcinoma untouched", () => {
      expect(g.cancerParents.get("ipmn-cystic-precursors")).toBe("pancreatic");
      expect(openFor("ipmn-cystic-precursors")).toEqual([]);
      assertExcludedEvenWithBranchDimensions("ipmn-cystic-precursors", ["pancreatic-first-decision"]);
      // Invasive IPMN-associated carcinoma control retains all 18 PDAC options.
      expect(openFor("ipmn-associated-carcinoma")).toHaveLength(18);
    });

    it("excludes unresectable/metastatic biliary systemic options for gallbladder CIS while keeping polyp pathway options", () => {
      expect(g.cancerParents.get("gallbladder-carcinoma-in-situ-and-dysplasia")).toBe("gallbladder");
      expect(openFor("gallbladder-carcinoma-in-situ-and-dysplasia")).toEqual([
        "gallbladder-polyp-decision/ultrasound",
        "gallbladder-polyp-decision/cholecystectomy",
        "gallbladder-polyp-decision/reached",
        "gallbladder-polyp-decision/review-growth",
        "gallbladder-polyp-decision/surveillance",
        "gallbladder-polyp-decision/discharge",
      ]);
      assertExcludedEvenWithBranchDimensions("gallbladder-carcinoma-in-situ-and-dysplasia", [
        "biliary-tract-treatment-decision",
      ]);
      // Invasive gallbladder adenocarcinoma control stays eligible for biliary systemic therapy.
      const btc = decisionModels.find(m => m.id === "biliary-tract-treatment-decision")!;
      const gemcis = btc.options.find(o => o.id === "btc-gemcis")!;
      const invGb: Situation = { ...optionSituations(gemcis)[0]!, cancer: "gallbladder-adenocarcinoma" };
      expect(evaluateDecision(g, btc, invGb, {}, [gemcis])[0]!.situationEligibility).toBe("applies");
      expect(evaluateEligibilityLite(optionSituations(gemcis), invGb, g.cancerParents).eligibility).toBe("applies");
    });

    it("keeps both engines in agreement when ruling out primary mastectomy options after surgery", () => {
      const mst = decisionModels.find(m => m.id === "mastectomy-type-decision")!;
      const postSurg: Situation = { cancer: "tnbc", clinicalStage: ["III"], phase: ["post-neoadjuvant"], breastProcedure: ["conservation"] };
      const full = evaluateDecision(g, mst, postSurg).map(({ id, eligibility }) => [id, eligibility]);
      const lite = mst.options.map(o => [o.id, evaluateEligibilityLite(optionSituations(o), postSurg, g.cancerParents).eligibility]);
      expect(full).toEqual(lite);
      expect(full).toEqual([
        ["mst-nsm", "ineligible"],
        ["mst-ssm", "ineligible"],
        ["mst-bct", "ineligible"],
        ["mst-cpm", "undetermined"],
      ]);
    });
  });
});
