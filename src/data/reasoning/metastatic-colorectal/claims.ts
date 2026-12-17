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
    {}, line("kn-pfs-mean", {}, repeated)),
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
    "For left-sided RAS wild-type tumours, estimated survival at 5 years was 32% with panitumumab and 21% with bevacizumab, each with modified FOLFOX.",
    left, line("left-landmark", left, repeated, "randomized-subgroup")),
  claim("left", "left-pfs", pfs, "For left-sided tumours the trial found no clear difference in progression-free survival between the antibodies.", { ...left, ...uncertain }),
  claim("right", "right-os", os, "For right-sided RAS wild-type tumours, the exploratory comparison found no clear survival advantage with panitumumab over bevacizumab.", { ...right, ...uncertain }),
  claim("right", "right-pfs", pfs, "In the right-sided subgroup, progression-free survival favoured bevacizumab over panitumumab with the same chemotherapy.", right),
  claim("paradigm", "paradigm-safety", ae, "Across tumour locations, severe adverse events occurred in 71.8% with panitumumab and 64.9% with bevacizumab alongside modified FOLFOX."),
  claim("pooled", "side-interaction", os,
    "The pooled trials found that the survival effect of adding an EGFR antibody differed by side. They found benefit on the left and no clear benefit on the right.",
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
    "With bevacizumab in both groups, upfront FOLFOXIRI with planned reintroduction prolonged time to progression on subsequent therapy or death compared with modified FOLFOX followed by FOLFIRI."),
  claim("tribe", "tribe-safety", ae, "Severe diarrhoea during first-line treatment occurred in 17% with the triplet and 5% with the doublet."),

  claim("breakwater", "breakwater-pfs", pfs, "First-line encorafenib plus cetuximab and modified FOLFOX delayed progression compared with standard chemotherapy with or without bevacizumab."),
  claim("breakwater", "breakwater-os", os, "At interim analysis, first-line encorafenib plus cetuximab and modified FOLFOX improved overall survival versus standard care. People with deficient mismatch repair who could receive immunotherapy were excluded.", interim),
  claim("breakwater", "breakwater-safety", ae, "Severe adverse events occurred in 81.5% with the targeted combination and chemotherapy and 66.8% with standard care."),
  claim("raise", "raise-os", os, "After progression on first-line bevacizumab, oxaliplatin and a fluoropyrimidine, adding ramucirumab to FOLFIRI improved survival versus placebo plus FOLFIRI."),
  claim("raise", "raise-safety", ae, "Severe neutropenia occurred in 38% with ramucirumab and FOLFIRI and 23% with placebo and FOLFIRI."),
  claim("beacon", "beacon-os", os, "After progression on prior treatment, encorafenib and cetuximab improved survival compared with irinotecan or FOLFIRI plus cetuximab in the secondary comparison."),
  claim("beacon", "beacon-pfs", pfs, "Progression-free survival also favoured encorafenib plus cetuximab over irinotecan-based chemotherapy plus cetuximab."),
  claim("beacon", "beacon-safety", ae, "Severe adverse events occurred in 57% with encorafenib plus cetuximab and 64% with the chemotherapy control."),
  claim("code", "code-os", os,
    "The higher-dose combination did not establish a survival advantage over standard care. The hazard ratio for death was 0.70 (95% confidence interval 0.41 to 1.18). The secondary analysis had limited statistical power.", uncertain),
  claim("code", "code-pfs", pfs, "Higher-dose sotorasib plus panitumumab prolonged progression-free survival compared with a choice of trifluridine-tipiracil or regorafenib."),
  claim("code", "code-safety", ae, "Severe treatment-related events occurred in 35.8% with higher-dose sotorasib plus panitumumab and 43.1% with standard care."),
  claim("mount", "mount-orr", "objective-response", "In the same combination cohorts, confirmed response to tucatinib plus trastuzumab was 38.1% at primary analysis and 39.3% at final follow-up.",
    {}, line("mount-initial", { superseded: "The later report updates response in the same combination cohorts." }, repeated, "single-arm")),
  claim("mount", "mount-os", os, "Median survival in the combination cohorts was 23.9 months. Without a control group this does not measure a survival gain."),
  claim("mount", "mount-safety", ae, "Severe hypertension occurred in 7% of those receiving tucatinib with trastuzumab."),
  claim("mount", "mount-stop", stop, "Adverse events led 5.8% of patients to discontinue tucatinib."),
  claim("sunlight", "sunlight-neutropenia", ae,
    "Grade 3 or 4 neutropenia occurred in 43.1% with trifluridine-tipiracil plus bevacizumab and 32.1% with trifluridine-tipiracil alone."),
  claim("sunlight", "sunlight-os", os, "Adding bevacizumab to trifluridine-tipiracil improved overall survival in refractory disease compared with trifluridine-tipiracil alone."),
  claim("sunlight", "sunlight-pfs", pfs, "Adding bevacizumab to trifluridine-tipiracil also prolonged progression-free survival."),
  claim("fresco", "fresco-os", os, "After standard treatments and prior salvage therapy, fruquintinib improved survival versus placebo with supportive care in both groups."),
  claim("fresco", "fresco-safety", ae, "Severe adverse events occurred in 63% receiving fruquintinib and 50% receiving placebo."),
];
