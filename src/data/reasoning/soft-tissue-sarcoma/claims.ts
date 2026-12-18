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
  claim("isg-dfs", "In ISG-STS-1001 at a median follow-up of 52 months, projected 60-month disease-free survival in localised high-risk limb or trunk wall soft-tissue sarcoma was 0.47 with histology-tailored preoperative chemotherapy versus 0.55 with standard epirubicin plus ifosfamide (log-rank P = 0.323)."),
  claim("isg-os", "In ISG-STS-1001 at a median follow-up of 52 months, projected 60-month overall survival in localised high-risk limb or trunk wall soft-tissue sarcoma favoured standard epirubicin plus ifosfamide over histology-tailored preoperative chemotherapy (0.76 versus 0.66, log-rank P = 0.018)."),
  safety("isg-neutropenia", "In ISG-STS-1001, grade 3 or worse neutropenia occurred in 86% (107 of 125) with standard epirubicin plus ifosfamide versus 26% (30 of 114) with histology-tailored preoperative chemotherapy."),
  nullResult("strass-rfs", "In STRASS (EORTC 62092) for operable primary retroperitoneal sarcoma, preoperative radiotherapy plus surgery did not significantly improve abdominal recurrence-free survival over surgery alone (median 4.5 versus 5.0 years; hazard ratio 1.01, 95% CI 0.71 to 1.44; log-rank P = 0.95)."),
  safety("strass-lymphopenia", "In STRASS (EORTC 62092), grade 3 or 4 lymphopenia occurred in 77% (98 of 127) with preoperative radiotherapy plus surgery versus 1% (1 of 128) with surgery alone."),
  safety("strass-serious", "In STRASS (EORTC 62092), serious adverse events occurred in 24% (30 of 127) with preoperative radiotherapy plus surgery versus 10% (13 of 128) with surgery alone."),
  claim("strexit-rfs", "In the pooled liposarcoma subgroup, preoperative radiotherapy was associated with longer abdominal recurrence-free survival.",
    "observational-comparison", { ...stratum, analysis: "Exploratory pooled analysis.", confounded: "Off-trial patients were matched but residual treatment selection is possible." }),

  nullResult("eortc-os", "In EORTC 62012 for first-line advanced high-grade soft-tissue sarcoma, adding intensified ifosfamide to doxorubicin did not demonstrate an overall survival benefit over doxorubicin alone (median 14.3 versus 12.8 months; hazard ratio 0.83, 95.5% CI 0.67 to 1.03; P = 0.076)."),
  claim("eortc-pfs", "In EORTC 62012 for first-line advanced high-grade soft-tissue sarcoma, doxorubicin plus ifosfamide prolonged progression-free survival over doxorubicin alone (median 7.4 versus 4.6 months; hazard ratio 0.74, 95% CI 0.60 to 0.90; P = 0.003)."),
  claim("eortc-response", "In EORTC 62012 for first-line advanced high-grade soft-tissue sarcoma, objective response occurred in 26% (60 of 227) with doxorubicin plus ifosfamide versus 14% (31 of 228) with doxorubicin alone (P < 0.0006)."),
  safety("eortc-fever", "In EORTC 62012, grade 3 or 4 febrile neutropenia occurred in 46% (103 of 224) with doxorubicin plus ifosfamide versus 13% (30 of 223) with doxorubicin alone."),
  claim("lms-os", "In LMS-04 at a median follow-up of 55 months in previously untreated metastatic or unresectable leiomyosarcoma, median overall survival was 33 months (95% CI 26 to 48) with doxorubicin plus trabectedin followed by trabectedin maintenance versus 24 months (95% CI 19 to 31) with doxorubicin alone (adjusted hazard ratio 0.65, 95% CI 0.44 to 0.95).",
    "randomized-comparison", undefined, "lms-os-months"),
  claim("lms-pfs", "In LMS-04 for previously untreated metastatic or unresectable leiomyosarcoma, doxorubicin plus trabectedin followed by trabectedin maintenance prolonged progression-free survival over doxorubicin alone (median 12 versus 6 months; adjusted hazard ratio 0.37, 95% CI 0.26 to 0.53)."),
  safety("lms-fever", "In LMS-04 for previously untreated metastatic or unresectable leiomyosarcoma, grade 3 or 4 febrile neutropenia occurred in 28% (21 patients) with doxorubicin plus trabectedin versus 9% (7 of 75) with doxorubicin alone."),
  claim("geddis-landmark", "In GeDDiS for previously untreated advanced soft-tissue sarcoma, 24-week progression-free survival was similar with gemcitabine plus docetaxel (46.4%, 95% CI 37.5 to 54.8) versus doxorubicin (46.3%, 95% CI 37.5 to 54.6)."),
  nullResult("geddis-pfs", "Gemcitabine plus docetaxel did not outperform doxorubicin on progression-free survival."),
  nullResult("geddis-os", "In GeDDiS for previously untreated advanced soft-tissue sarcoma, gemcitabine plus docetaxel did not significantly improve overall survival over doxorubicin (median 67.3 versus 76.3 weeks; unadjusted hazard ratio 1.14, 95% CI 0.83 to 1.57; P = 0.41)."),
  safety("geddis-fatigue", "In GeDDiS, grade 3 or 4 fatigue occurred in 14% (17 of 126) with gemcitabine plus docetaxel versus 6% (8 of 128) with doxorubicin."),
  safety("geddis-delay", "In GeDDiS, dose delays occurred in 56% (71 of 126) with gemcitabine plus docetaxel versus 46% (59 of 128) with doxorubicin."),
  safety("geddis-stop", "In GeDDiS, early treatment discontinuation for toxicity occurred in 10% (13 of 126) with gemcitabine plus docetaxel versus 1% (1 of 128) with doxorubicin."),
  nullResult("announce-os", "In ANNOUNCE for anthracycline-naive advanced soft-tissue sarcoma, adding olaratumab to doxorubicin did not improve overall survival over doxorubicin plus placebo (median 20.4 versus 19.7 months; hazard ratio 1.05, 95% CI 0.84 to 1.30; P = 0.69)."),
  claim("announce-lms", "Adding olaratumab also failed to establish longer survival in the planned leiomyosarcoma population.", "randomized-subgroup", uncertain),
  safety("announce-fever", "Severe febrile neutropenia occurred in both groups in ANNOUNCE."),

  claim("palette-pfs", "In PALETTE for metastatic non-adipocytic soft-tissue sarcoma after chemotherapy, pazopanib prolonged progression-free survival over placebo (median 4.6 versus 1.6 months; hazard ratio 0.31, 95% CI 0.24 to 0.40; P < 0.0001)."),
  nullResult("palette-os", "In PALETTE for metastatic non-adipocytic soft-tissue sarcoma after chemotherapy, pazopanib did not show a clear overall survival gain over placebo (median 12.5 versus 10.7 months; hazard ratio 0.86, 95% CI 0.67 to 1.11; P = 0.25)."),
  safety("palette-hypertension", "In PALETTE, hypertension occurred in 41% (99 patients) with pazopanib versus 7% (8 patients) with placebo."),
  claim("trab-pfs", "In ET743-SAR-3007 for previously treated metastatic liposarcoma or leiomyosarcoma, trabectedin prolonged progression-free survival over dacarbazine (hazard ratio 0.55, 95% CI 0.44 to 0.70; P < 0.001)."),
  nullResult("trab-os", "In the final analysis of ET743-SAR-3007 (381 deaths) for previously treated liposarcoma or leiomyosarcoma, trabectedin did not improve overall survival over dacarbazine (median 13.7 versus 13.1 months; hazard ratio 0.93, 95% CI 0.75 to 1.15; P = 0.49)."),
  safety("trab-stop", "In ET743-SAR-3007, discontinuation for toxicity including death occurred in 12.6% with trabectedin versus 7.7% with dacarbazine."),
  safety("trab-ck", "In ET743-SAR-3007, grade 3 or 4 creatine phosphokinase elevations occurred in 5.3% with trabectedin versus 0.6% with dacarbazine."),
  claim("eri-os", "In the phase 3 trial by Schöffski and colleagues in previously treated advanced liposarcoma or leiomyosarcoma, eribulin improved overall survival over dacarbazine (median 13.5 versus 11.5 months; hazard ratio 0.77, 95% CI 0.62 to 0.95; P = 0.0169)."),
  safety("eri-severe", "In the phase 3 trial by Schöffski and colleagues in previously treated liposarcoma or leiomyosarcoma, grade 3 or worse adverse events occurred in 67% (152 patients) with eribulin versus 56% (126 patients) with dacarbazine."),
  claim("eri-lipo-os", "In the liposarcoma subgroup analysis by Demetri and colleagues, eribulin improved overall survival over dacarbazine (median 15.6 versus 8.4 months; hazard ratio 0.51, 95% CI 0.35 to 0.75; P < 0.001).", "randomized-subgroup", stratum),
  claim("eri-lipo-pfs", "In the liposarcoma subgroup analysis by Demetri and colleagues, eribulin improved progression-free survival over dacarbazine (median 2.9 versus 1.7 months; hazard ratio 0.52, 95% CI 0.35 to 0.78; P = 0.0015).", "randomized-subgroup", stratum),
  claim("eri-lms-os", "In leiomyosarcoma the trial showed no clear survival difference between eribulin and dacarbazine.", "randomized-subgroup", { ...stratum, ...uncertain }),
  claim("eri-lms-pfs", "Progression-free survival was similar between treatments in leiomyosarcoma.", "randomized-subgroup", { ...stratum, ...uncertain }),
  safety("eri-lms-severe", "In leiomyosarcoma severe events were more common with eribulin than with dacarbazine."),
  claim("spear-all", "Responses were observed after afami-cel in the mixed cohort of infused patients.", "single-arm"),
  claim("spear-response", "In SPEARHEAD-1 among 44 infused patients with synovial sarcoma, 17 responded to afami-cel (39%, 95% CI 24 to 55).", "single-arm", stratum),
  claim("spear-os", "In SPEARHEAD-1, median overall survival from infusion was 15.4 months across both sarcoma types, with no comparison group.", "single-arm"),
  safety("spear-crs", "In SPEARHEAD-1, cytokine release syndrome occurred in 71% (37 of 52) of the mixed cohort after afami-cel."),
  safety("spear-icans", "In SPEARHEAD-1, 1 patient (2%) in the mixed cohort developed grade 1 immune effector cell-associated neurotoxicity syndrome (ICANS), which resolved 1 day later."),
  safety("spear-neutropenia", "In SPEARHEAD-1, grade 3 or worse neutropenia occurred in 85% (44 of 52) of infused patients after lymphodepletion and afami-cel."),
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
