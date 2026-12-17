import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { id } from "./cohorts";
import * as s from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const uncertain = { imprecise: "The confidence interval includes no difference." };
const stratum = { subgroup: "This estimate is confined to a histological subgroup of the same trial." };

function claim(key: string, statement: string, inference: Line["inference"] = "randomized-comparison",
  applicability?: Record<string, string>, companion?: string): ClaimInput {
  const result = id(key);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing sarcoma binding for " + result);
  const { population, intervention, comparator, endpoint } = binding;
  const kind = inference === "rate-description" ? "safety" : inference === "single-arm" ? "rate" : "effect";
  const evidence: Line[] = [{ result, direction: "supports", inference, applicability }];
  if (companion) evidence.push({ result: id(companion), direction: "supports", inference,
    overlapNote: "The medians and adjusted hazard ratio describe the same survival analysis." });
  return { id: result, kind, situation: population, intervention, comparator, outcome: { endpoint }, statement, evidence };
}
const safety = (key: string, statement: string) => claim(key, statement, "rate-description");
const nullResult = (key: string, statement: string) => claim(key, statement, "randomized-comparison", uncertain);

export const claims: ClaimInput[] = [
  claim("isg-dfs", "At the final analysis, tailoring preoperative chemotherapy to histology showed no clear disease-free survival advantage over epirubicin plus ifosfamide."),
  claim("isg-os", "Five-year overall survival favoured standard epirubicin plus ifosfamide over histology-tailored chemotherapy."),
  safety("isg-neutropenia", "Severe low neutrophil counts were more common with standard chemotherapy."),
  nullResult("strass-rfs", "Adding preoperative radiotherapy did not significantly improve abdominal recurrence-free survival overall."),
  safety("strass-lymphopenia", "Severely low lymphocyte counts were more frequent with radiotherapy before surgery."),
  safety("strass-serious", "Serious adverse events occurred more often with radiotherapy plus surgery than with surgery alone."),
  claim("strexit-rfs", "In the pooled liposarcoma subgroup, preoperative radiotherapy was associated with longer abdominal recurrence-free survival.",
    "observational-comparison", { ...stratum, analysis: "Exploratory pooled analysis.", confounded: "Off-trial patients were matched but residual treatment selection is possible." }),

  nullResult("eortc-os", "Adding ifosfamide to doxorubicin did not demonstrate an overall survival benefit in advanced soft-tissue sarcoma."),
  claim("eortc-pfs", "Doxorubicin plus ifosfamide prolonged progression-free survival over doxorubicin alone."),
  claim("eortc-response", "Tumours shrank in 26% with ifosfamide plus doxorubicin and 14% with doxorubicin alone."),
  safety("eortc-fever", "Severe febrile neutropenia occurred in 46% with the combination versus 13% with doxorubicin alone."),
  claim("lms-os", "Median survival in leiomyosarcoma was 33 months with doxorubicin plus trabectedin followed by maintenance and 24 months with doxorubicin alone.",
    "randomized-comparison", undefined, "lms-os-months"),
  claim("lms-pfs", "In leiomyosarcoma, the combination and maintenance strategy prolonged progression-free survival."),
  safety("lms-fever", "Severe febrile neutropenia was more frequent when trabectedin was added to doxorubicin."),
  claim("geddis-landmark", "At 24 weeks the proportion alive without progression was similar with gemcitabine plus docetaxel and doxorubicin."),
  nullResult("geddis-pfs", "Gemcitabine plus docetaxel did not outperform doxorubicin on progression-free survival."),
  nullResult("geddis-os", "GeDDiS found no significant survival advantage for gemcitabine plus docetaxel."),
  safety("geddis-fatigue", "Severe fatigue occurred more often with gemcitabine plus docetaxel."),
  safety("geddis-delay", "Dose delays were more frequent with gemcitabine plus docetaxel."),
  safety("geddis-stop", "More people stopped gemcitabine plus docetaxel early because of toxicity."),
  nullResult("announce-os", "The confirmatory trial found no clear overall survival benefit from adding olaratumab to doxorubicin."),
  claim("announce-lms", "Adding olaratumab also failed to establish longer survival in the planned leiomyosarcoma population.", "randomized-subgroup", uncertain),
  safety("announce-fever", "Severe febrile neutropenia occurred in both groups in ANNOUNCE."),

  claim("palette-pfs", "After chemotherapy for metastatic non-adipocytic sarcoma, pazopanib prolonged progression-free survival over placebo."),
  nullResult("palette-os", "PALETTE did not show a clear overall survival gain with pazopanib."),
  safety("palette-hypertension", "High blood pressure was more common with pazopanib than with placebo."),
  claim("trab-pfs", "Trabectedin delayed progression or death compared with dacarbazine in previously treated liposarcoma or leiomyosarcoma."),
  nullResult("trab-os", "The final analysis found no clear overall survival gain for trabectedin over dacarbazine."),
  safety("trab-stop", "Discontinuation for toxicity was more frequent with trabectedin."),
  safety("trab-ck", "Severe elevations of the muscle enzyme creatine phosphokinase occurred more often with trabectedin."),
  claim("eri-os", "Across the two histologies, eribulin improved overall survival compared with dacarbazine."),
  safety("eri-severe", "Across both histologies severe adverse events were more frequent with eribulin."),
  claim("eri-lipo-os", "Survival favoured eribulin over dacarbazine in the liposarcoma subgroup.", "randomized-subgroup", stratum),
  claim("eri-lipo-pfs", "Progression-free survival also favoured eribulin in liposarcoma.", "randomized-subgroup", stratum),
  claim("eri-lms-os", "In leiomyosarcoma the trial showed no clear survival difference between eribulin and dacarbazine.", "randomized-subgroup", { ...stratum, ...uncertain }),
  claim("eri-lms-pfs", "Progression-free survival was similar between treatments in leiomyosarcoma.", "randomized-subgroup", { ...stratum, ...uncertain }),
  safety("eri-lms-severe", "In leiomyosarcoma severe events were more common with eribulin than with dacarbazine."),
  claim("spear-all", "Responses were observed after afami-cel in the mixed cohort of infused patients.", "single-arm"),
  claim("spear-response", "Among 44 infused patients with synovial sarcoma, 17 responded to afami-cel.", "single-arm", stratum),
  claim("spear-os", "Median overall survival from infusion was 15.4 months across both sarcoma types. There was no comparison group.", "single-arm"),
  safety("spear-crs", "Cytokine release syndrome occurred in 71% of the mixed cohort after afami-cel."),
  safety("spear-icans", "One participant in the mixed cohort developed immune effector cell-associated neurotoxicity syndrome (ICANS)."),
  safety("spear-neutropenia", "Severely low neutrophil counts were common after lymphodepletion and afami-cel."),
  ...absenceClaims,
  {
    id: id("lms-first-line-choice"), kind: "translation", situation: s.lms,
    premises: ["lms-os", "lms-fever", "geddis-landmark", "geddis-stop", "eortc-response", "eortc-os", "no-lms-doublets"].map(id),
    statement: "Discuss the survival and toxicity trade-off for trabectedin in leiomyosarcoma separately from the shrinkage seen with ifosfamide and the early disease control measured with gemcitabine plus docetaxel.",
    assumptions: [
      {
        id: "mixed-histology-doublets-apply-to-lms",
        kind: "effect-homogeneity",
        statement: "The efficacy and toxicity of gemcitabine plus docetaxel (GeDDiS) and doxorubicin plus ifosfamide (EORTC 62012) against doxorubicin across mixed soft-tissue sarcoma histologies apply to leiomyosarcoma; different populations, maintenance treatment and outcomes prevent ranking the combinations from those comparisons alone.",
        from: ["geddis-landmark", "geddis-stop", "eortc-response", "eortc-os"].map(id),
        bridges: ["stsHistology"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: id("no-lms-doublets"),
      },
    ],
  },
  {
    id: id("afami-discussion"), kind: "translation", situation: s.synovial,
    premises: ["spear-response", "spear-os", "spear-crs", "spear-icans", "no-afami-comparison"].map(id),
    statement: "For an eligible person, discuss the chance of tumour shrinkage after infusion alongside cytokine release syndrome and neurological toxicity. A survival advantage over chemotherapy remains unknown.",
    assumptions: [
      {
        id: "mixed-histology-survival-safety-apply-to-synovial",
        kind: "baseline-exchangeability",
        statement: "Overall survival, cytokine release syndrome and ICANS observed across the mixed SPEARHEAD-1 cohort (synovial sarcoma and high-grade myxoid liposarcoma) apply to synovial sarcoma alone, though neither group had a randomised control.",
        from: ["spear-os", "spear-crs", "spear-icans"].map(id),
        bridges: ["stsHistology"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: id("no-afami-comparison"),
      },
    ],
  },
];
