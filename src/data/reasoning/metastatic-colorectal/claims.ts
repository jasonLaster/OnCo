import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import { comparisons, type Comparison } from "./bindings";
import { regulatoryClaims } from "./claims-regulatory";
import { absenceClaims } from "./claims-absence";
import { breakwater, io } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;
const repeated = "Another measure or analysis of the same people, not independent confirmation.";
const interim = { immature: "The report describes an interim analysis." };
const uncertain = { imprecise: "The interval includes both benefit and harm." };
const left = { subgroup: "The left-sided population became the primary analysis population through a protocol amendment." };
const right = { analysis: "The right-sided comparison was a predefined exploratory analysis." };
const os = "overall-survival", pfs = "progression-free-survival", ae = "adverse-event", stop = "treatment-discontinuation";

function line(id: string, applicability: Notes = {}, overlapNote?: string, inference: Line["inference"] = "randomized-comparison"): Line {
  return { result: "mcrc-" + id, direction: "supports", inference, applicability, overlapNote };
}
function claim(arm: Comparison, id: string, endpoint: Endpoint, statement: string, notes: Notes = {}, ...others: Line[]): ClaimInput {
  const { population, ...treatments } = comparisons[arm];
  const safety = endpoint === ae || endpoint === stop;
  const rate = endpoint === "treatment-received";
  const inference = arm === "mount" ? "single-arm" : safety || rate ? "rate-description"
    : arm === "pooled" ? "systematic-review" : arm === "left" || arm === "right" ? "randomized-subgroup" : "randomized-comparison";
  const timeOrigin = endpoint !== os && endpoint !== pfs || arm === "pooled" ? undefined
    : id === "beacon-pfs" ? "start-of-treatment" : arm === "mount" ? "not-stated" : "randomization";
  return {
    id: "mcrc-" + id, kind: safety ? "safety" : rate ? "rate" : "effect",
    situation: Array.isArray(population) ? breakwater : population, ...treatments, outcome: { endpoint, timeOrigin }, statement,
    evidence: [line(id, notes, undefined, inference), ...others],
  };
}

export const claims: ClaimInput[] = [
  claim("kn", "kn-pfs", pfs,
    "Over the first 24 months, people assigned pembrolizumab averaged 13.7 months alive without progression compared with 10.8 months on chemotherapy. The progression curves crossed early.",
    {}, line("kn-pfs-median-interim", { superseded: "The final analysis gives the same medians, with intervals, after longer follow-up." },
      "A different expression of the same participants' outcome at the same data cut."), line("kn-pfs-mean", {}, repeated)),
  claim("kn", "kn-os", os,
    "Five-year survival was 54.8% with pembrolizumab and 44.2% with chemotherapy. Longer follow-up does not change the earlier finding that the planned survival test missed its threshold.",
    { analysis: "This extended follow-up is descriptive after the planned final test." },
    line("kn-five-year", {}, repeated),
    line("kn-os-final", { ...uncertain, superseded: "The update adds follow-up. The planned final analysis remains the formal test." }, repeated),
    line("kn-rmst", {}, repeated)),
  claim("switch", "kn-switch", "treatment-received",
    "In the chemotherapy arm, 62% received checkpoint inhibition either through study crossover or outside the trial."),
  claim("kn", "kn-safety", ae, "Severe treatment-related events affected 33 of 153 people receiving pembrolizumab and 95 of 143 receiving chemotherapy."),
  claim("kn", "kn-stop", stop, "Treatment-related events led 15 people to stop pembrolizumab and 10 to stop chemotherapy."),
  claim("cm", "cm-first-pfs", pfs,
    "At 24 months, 72% were alive without progression with first-line nivolumab plus ipilimumab compared with 14% with chemotherapy in centrally confirmed disease.", interim),
  claim("cm", "cm-first-safety", ae, "Severe treatment-related events occurred in 23% with first-line nivolumab plus ipilimumab and 48% with chemotherapy."),
  claim("mono", "cm-all-pfs", pfs,
    "Across treatment lines in people new to immunotherapy, adding ipilimumab to nivolumab prolonged progression-free survival compared with nivolumab alone, with a hazard ratio of 0.62.", interim),
  claim("mono", "cm-all-safety", ae, "Across treatment lines, severe treatment-related events occurred in 22% with dual therapy and 14% with nivolumab alone."),
  ...absenceClaims,
  ...regulatoryClaims,
  {
    id: "mcrc-io-choice", kind: "translation", situation: io,
    statement: "Both approaches delayed progression compared with chemotherapy. The comparison against nivolumab alone cannot rank dual therapy against pembrolizumab.",
    premises: ["mcrc-kn-pfs", "mcrc-cm-first-pfs", "mcrc-cm-all-pfs", "mcrc-no-direct-io"],
    assumptions: [
      {
        id: "nivolumab-comparison-in-first-line",
        kind: "effect-homogeneity",
        statement: "The direction of the comparison with nivolumab alone across treatment lines may also hold in first-line treatment. A comparison across these trials would need comparable populations, confirmation of mismatch repair status and follow-up.",
        from: ["mcrc-cm-all-pfs"],
        bridges: ["phase"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: "mcrc-no-direct-io",
      },
    ],
  },

  claim("left", "left-os", os,
    "In PARADIGM for left-sided RAS wild-type metastatic colorectal cancer, panitumumab plus mFOLFOX6 prolonged overall survival versus bevacizumab plus mFOLFOX6 (hazard ratio 0.82, CI 0.68 to 0.99, P = 0.03; 5-year survival 32% versus 21%).",
    left, line("left-landmark", left, repeated, "randomized-subgroup")),
  claim("left", "left-pfs", pfs, "In PARADIGM for left-sided RAS wild-type tumours, progression-free survival did not clearly differ between panitumumab and bevacizumab plus mFOLFOX6 (median 13.1 versus 11.9 months; hazard ratio 1.00, 95% CI 0.83 to 1.20).", { ...left, ...uncertain }),
  claim("right", "right-os", os, "In PARADIGM for right-sided RAS wild-type tumours, the exploratory comparison found no clear overall survival advantage with panitumumab over bevacizumab plus mFOLFOX6 (median 20.2 versus 23.2 months; stratified hazard ratio 1.09, 95% CI 0.79 to 1.51).", { ...right, ...uncertain }),
  claim("right", "right-pfs", pfs, "In PARADIGM for right-sided RAS wild-type tumours, progression-free survival favoured bevacizumab over panitumumab plus mFOLFOX6 (median 7.2 versus 9.4 months; hazard ratio 1.43, 95% CI 1.03 to 1.97).", right),
  claim("paradigm", "paradigm-safety", ae, "Across tumour locations, severe adverse events occurred in 71.8% with panitumumab and 64.9% with bevacizumab alongside modified FOLFOX."),
  claim("pooled", "side-interaction", os,
    "In the Arnold et al. pooled analysis of EGFR-antibody trials, overall survival benefit differed significantly by primary tumour side (interaction P < 0.001), with benefit in left-sided tumours (hazard ratio 0.75, 0.67 to 0.84) and no significant benefit in right-sided tumours.",
    { analysis: "The retrospective analysis pooled patients with known side and RAS status across different comparators and lines." }),
  {
    id: "mcrc-first-doublet", kind: "practice", situation: { cancer: "colorectal", phase: ["metastatic-first-line"], mismatchRepair: ["proficient"] },
    intervention: [{ kind: "strategy", id: "folfox-or-folfiri" }, "bevacizumab"],
    statement: "For initially unresectable metastatic disease with proficient mismatch repair, ASCO recommends offering doublet chemotherapy. The evidence included combinations with antibodies against VEGF.",
    evidence: [{ direction: "supports", inference: "guideline", quote: { label: "ASCO guideline on treatment of metastatic colorectal cancer",
      url: "https://pubmed.ncbi.nlm.nih.gov/36252154/", checkedOn: "2026-12-11",
      text: "Doublet chemotherapy should be offered, or triplet therapy may be offered to patients with previously untreated, initially unresectable mCRC, on the basis of included studies of chemotherapy in combination with anti-vascular endothelial growth factor antibodies." } }],
  },
  claim("tribe", "tribe-pfs", pfs,
    "In TRIBE2 with bevacizumab in both groups, upfront FOLFOXIRI with planned reintroduction prolonged progression-free survival 2 versus mFOLFOX6 followed by FOLFIRI (median 19.2 versus 16.4 months; hazard ratio 0.74, 95% CI 0.63 to 0.88, P = 0.0005)."),
  claim("tribe", "tribe-safety", ae, "In TRIBE2 during first-line treatment, grade 3 to 4 diarrhoea occurred in 17% (57 patients) with FOLFOXIRI plus bevacizumab versus 5% (18 patients) with mFOLFOX6 plus bevacizumab."),

  claim("breakwater", "breakwater-pfs", pfs, "In BREAKWATER for BRAF V600E-mutant metastatic colorectal cancer, first-line encorafenib plus cetuximab and mFOLFOX6 prolonged progression-free survival versus standard care (median 12.8 versus 7.1 months; hazard ratio 0.53, 95% CI 0.407 to 0.677, P < 0.0001)."),
  claim("breakwater", "breakwater-os", os, "At interim analysis in BREAKWATER, first-line encorafenib plus cetuximab and mFOLFOX6 improved overall survival versus standard care (median 30.3 versus 15.1 months; hazard ratio 0.49, 95% CI 0.375 to 0.632, P < 0.0001); patients with deficient mismatch repair eligible for immunotherapy were excluded.", interim),
  claim("breakwater", "breakwater-safety", ae, "Severe adverse events occurred in 81.5% with the targeted combination and chemotherapy and 66.8% with standard care."),
  claim("raise", "raise-os", os, "In RAISE after progression on first-line bevacizumab, oxaliplatin and a fluoropyrimidine, adding ramucirumab to FOLFIRI improved overall survival versus placebo plus FOLFIRI (median 13.3 versus 11.7 months; hazard ratio 0.844, 95% CI 0.730 to 0.976, P = 0.0219)."),
  claim("raise", "raise-safety", ae, "Severe neutropenia occurred in 38% with ramucirumab and FOLFIRI and 23% with placebo and FOLFIRI."),
  claim("beacon", "beacon-os", os, "In BEACON CRC after progression on prior therapy for BRAF V600E-mutant disease, encorafenib plus cetuximab improved overall survival versus irinotecan or FOLFIRI plus cetuximab (hazard ratio 0.61, 95% CI 0.48 to 0.77)."),
  claim("beacon", "beacon-pfs", pfs, "In BEACON CRC, encorafenib plus cetuximab also prolonged progression-free survival versus irinotecan or FOLFIRI plus cetuximab (median 4.3 versus 1.5 months; hazard ratio 0.44, 95% CI 0.35 to 0.55)."),
  claim("beacon", "beacon-safety", ae, "Severe adverse events occurred in 57% with encorafenib plus cetuximab and 64% with the chemotherapy control."),
  claim("code", "code-os", os,
    "In CodeBreaK 300, sotorasib 960 mg plus panitumumab did not establish an overall survival advantage over investigator's choice (hazard ratio 0.70, 95% CI 0.41 to 1.18, P = 0.20); the secondary analysis had limited statistical power.", uncertain),
  claim("code", "code-pfs", pfs, "In CodeBreaK 300 for KRAS G12C-mutant chemorefractory disease, sotorasib 960 mg plus panitumumab prolonged progression-free survival versus trifluridine-tipiracil or regorafenib (hazard ratio 0.49, 95% CI 0.30 to 0.80, P = 0.006)."),
  claim("code", "code-safety", ae, "In CodeBreaK 300, grade 3 or higher treatment-related adverse events occurred in 35.8% with higher-dose sotorasib plus panitumumab versus 43.1% with standard care."),
  claim("mount", "mount-orr", "objective-response", "In the same combination cohorts, confirmed response to tucatinib plus trastuzumab was 38.1% at primary analysis and 39.3% at final follow-up.",
    {}, line("mount-initial", { superseded: "The later report updates response in the same combination cohorts." }, repeated, "single-arm")),
  claim("mount", "mount-os", os, "Median survival in the combination cohorts was 23.9 months. Without a control group this does not measure a survival gain."),
  claim("mount", "mount-safety", ae, "In MOUNTAINEER (cohorts A and B), grade 3 or worse hypertension occurred in 7% (6 of 86 patients) receiving tucatinib plus trastuzumab."),
  claim("mount", "mount-stop", stop, "In MOUNTAINEER, adverse events led 5.8% (5 patients) to discontinue tucatinib."),
  claim("sunlight", "sunlight-neutropenia", ae,
    "In SUNLIGHT, grade 3 or 4 neutropenia occurred in 43.1% (106 patients) with trifluridine-tipiracil plus bevacizumab versus 32.1% (79 patients) with trifluridine-tipiracil alone."),
  claim("sunlight", "sunlight-os", os, "In SUNLIGHT for refractory metastatic colorectal cancer, adding bevacizumab to trifluridine-tipiracil improved overall survival versus trifluridine-tipiracil alone (median 10.8 versus 7.5 months; hazard ratio 0.61, 95% CI 0.49 to 0.77, P < 0.001)."),
  claim("sunlight", "sunlight-pfs", pfs, "In SUNLIGHT, adding bevacizumab to trifluridine-tipiracil prolonged progression-free survival versus trifluridine-tipiracil alone (median 5.6 versus 2.4 months; hazard ratio 0.44, 95% CI 0.36 to 0.54, P < 0.001)."),
  claim("fresco", "fresco-os", os, "In FRESCO-2 after standard treatments and prior salvage therapy, fruquintinib improved overall survival versus placebo with best supportive care (median 7.4 versus 4.8 months; hazard ratio 0.66, 95% CI 0.55 to 0.80, P < 0.0001)."),
  claim("fresco", "fresco-safety", ae, "Severe adverse events occurred in 63% receiving fruquintinib and 50% receiving placebo."),
];
