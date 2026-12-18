import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { id } from "./cohorts";
import * as s from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const imprecise = { imprecise: "The confidence interval includes no difference between treatments." };

function claim(key: string, statement: string, inference: Line["inference"] = "randomized-comparison",
  applicability: Line["applicability"] = {}, companion?: string): ClaimInput {
  const result = id(key);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing bone sarcoma binding for " + result);
  const { population, intervention, comparator, endpoint } = binding;
  const kind = endpoint === "adverse-event" ? "safety" : inference === "single-arm" || inference === "rate-description" ? "rate" : "effect";
  const evidence: Line[] = [{ result, direction: "supports", inference, applicability }];
  if (companion) evidence.push({ result: id(companion), direction: "supports", inference,
    overlapNote: "The hazard ratio and absolute figures summarise the same outcome in the same participants." });
  return { id: result, kind, statement, situation: population, intervention, comparator, outcome: { endpoint }, evidence };
}

export const claims: ClaimInput[] = [
  claim("mapie-efs", "After a poor response, adding ifosfamide and etoposide to postoperative MAP did not improve event-free survival. The hazard ratio was 0.98 and the relative hazard changed over time.", "randomized-comparison", imprecise),
  claim("mapie-toxicity", "Grade 4 side effects outside the blood occurred in 24% with MAPIE and 12% with MAP.", "rate-description"),
  claim("ifn-efs", "After a good response, adding maintenance pegylated interferon to MAP did not clearly improve event-free survival. The hazard ratio was 0.83.", "randomized-comparison", imprecise),
  claim("mtp-os", "In the factorial analysis, six-year overall survival was 78% with mifamurtide and 70% without it across the chemotherapy groups.", "randomized-comparison", {}, "mtp-hr"),
  claim("rego-control", "In REGOBONE, 17 of 26 evaluable adults (65%) had no progression on regorafenib at eight weeks. No participant on placebo met this endpoint.", "rate-description"),
  claim("rego-serious", "Serious treatment-related side effects affected 7 of 29 people on regorafenib and none of 14 on placebo.", "rate-description"),
  claim("sarc-pfs", "Median time alive without progression was 3.6 months with regorafenib and 1.7 months with placebo.", "randomized-comparison", {}, "sarc-hr"),
  claim("cabo-osteo-orr", "In CABONE, 5 of 42 evaluable people with osteosarcoma (12%) had a partial response to cabozantinib by six months.", "single-arm"),
  claim("cabo-osteo-lung", "In the osteosarcoma cohort, 9% had a grade 3 or 4 pneumothorax (collapsed lung).", "single-arm"),
  claim("cabo-ewing-orr", "In CABONE, 10 of 39 evaluable people with Ewing sarcoma (26%) had a partial response to cabozantinib by six months.", "single-arm"),
  claim("cabo-ewing-lung", "In the Ewing sarcoma cohort, 2% had a grade 3 or 4 pneumothorax (collapsed lung).", "single-arm"),

  claim("int-efs", "In the INT-0091 nonmetastatic Ewing sarcoma subgroup (398 patients), 5-year event-free survival was 69% with alternating ifosfamide and etoposide (198 patients) versus 54% with standard four-drug chemotherapy alone (200 patients; P = 0.005).", "randomized-subgroup"),
  claim("int-os", "In the INT-0091 nonmetastatic Ewing sarcoma subgroup, overall survival was 72% with alternating ifosfamide and etoposide versus 61% with standard chemotherapy alone (P = 0.01).", "randomized-subgroup"),
  claim("interval-efs", "In AEWS0031 for localised Ewing sarcoma at a median follow-up of 5 years, event-free survival was 73% with interval-compressed VDC/IE every two weeks versus 65% with standard three-weekly cycles (P = 0.048)."),
  claim("euro-efs", "Across stages, three-year event-free survival was 67% with the VDC/IE strategy and 61% with the VIDE strategy."),
  claim("euro-fever", "Fever with a low neutrophil count of grade 3 to 5 occurred in 58% with the VDC/IE strategy and 74% with the VIDE strategy.", "rate-description"),
  claim("vtc-efs", "Adding vincristine, topotecan and cyclophosphamide cycles did not clearly improve five-year event-free survival (79% versus 78%)."),
  claim("vtc-os", "In AEWS1031 for nonmetastatic Ewing sarcoma, 5-year overall survival did not differ significantly between topotecan-containing interval-compressed cycles and standard interval-compressed therapy (88% versus 86%, P = 0.159)."),
  claim("high-risk-efs", "For selected people with localised high-risk disease after VIDE, busulfan and melphalan improved event-free survival compared with VAI (hazard ratio 0.64)."),
  claim("high-risk-os", "In the randomised trial by Whelan and colleagues for localised high-risk Ewing sarcoma after VIDE induction, busulfan and melphalan consolidation improved overall survival over VAI (hazard ratio 0.63, 95% CI 0.41 to 0.95, P = 0.028)."),
  claim("high-risk-deaths", "In the randomised trial by Whelan and colleagues for localised high-risk Ewing sarcoma, 2 patients died from busulfan and melphalan toxicity versus 1 after VAI chemotherapy.", "rate-description"),
  claim("pulmonary-efs", "With lung or pleural metastases only, busulfan and melphalan showed no clear event-free survival benefit over VAI with lung irradiation (hazard ratio 0.79).", "randomized-comparison", imprecise),
  claim("pulmonary-os", "Overall survival showed no clear difference between the strategies for lung or pleural metastases (hazard ratio 1.00).", "randomized-comparison", imprecise),
  claim("pulmonary-deaths", "In the randomised R2Pulm trial by Dirksen and colleagues for Ewing sarcoma with pulmonary or pleural metastases only, 4 patients died from busulfan and melphalan toxicity versus 0 after VAI with whole-lung irradiation.", "rate-description"),
  {
    id: id("map-choice"), kind: "translation", situation: s.poor, premises: ["mapie-efs", "mapie-toxicity"].map(id),
    statement: "A poor response alone does not justify adding ifosfamide and etoposide. Discuss continuing MAP after surgery.",
    assumption: "This applies to resectable high-grade osteosarcoma when the person can continue MAP. The trial included people with and without metastases.",
  },
  {
    id: id("interval-choice"), kind: "translation", situation: s.local, premises: ["interval-efs", "euro-efs", "euro-fever", "vtc-efs", "vtc-os"].map(id),
    statement: "For newly diagnosed localised Ewing sarcoma, favour interval-compressed VDC/IE when blood counts recover sufficiently between cycles.",
    assumptions: [
      {
        id: "euro-ewing-all-stage-applies-to-localised",
        kind: "effect-homogeneity",
        statement: "The event-free survival and febrile neutropenia advantage of the VDC/IE strategy over VIDE measured across localised and metastatic Ewing sarcoma holds in newly diagnosed localised disease, alongside growth factor support, local treatment and differing consolidation strategies.",
        from: ["euro-efs", "euro-fever"].map(id),
        bridges: ["boneSarcomaSetting"],
        carries: "direction-only",
        failsTo: "smaller-effect",
      },
    ],
  },
];
