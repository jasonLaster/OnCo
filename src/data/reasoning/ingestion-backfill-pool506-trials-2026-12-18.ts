import batch from "../paper-results-fulltext-pool506-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "cll-treatment": {
    cohorts: [
      { id: "p506-progression", trial: "alpine", containedIn: "cll-alpine", n: 57, description: "ALPINE patients sampled at progression." },
      { id: "p506-pairs", trial: "alpine", containedIn: "p506-progression", n: 52, description: "Paired blood samples without Richter transformation at progression." },
      { id: "p506-no-hold", trial: "alpine", containedIn: "p506-pairs", n: 33, description: "Investigator-assessed progression during treatment without a recent drug hold." },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-her2": {
    cohorts: [
      { id: "p506-precious", trial: "precious", n: 217, description: "PRECIOUS intention-to-treat population after two exclusions from the pertuzumab group." },
      { id: "p506-prior-first-line", trial: "precious", containedIn: "p506-precious", n: 170, description: "Figure 3 reports previous first-line pertuzumab duration for 39 people below 180 days and 131 at or above 180 days." },
      { id: "p506-review", trial: "precious", containedIn: "p506-precious", n: 203, description: "PRECIOUS patients with independent imaging review." },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "hcc-treatment": {
    cohorts: [
      { id: "p506-itt", trial: "amethista", n: 152, description: "All patients enrolled in AMETHISTA." },
      { id: "p506-treated", trial: "amethista", containedIn: "p506-itt", n: 149, description: "Patients who received study treatment." },
      { id: "p506-pps", trial: "amethista", containedIn: "p506-itt", n: 73, description: "Patients evaluated for survival after progression." },
      { id: "p506-varices", trial: "amethista", containedIn: "p506-treated", n: 32, description: "Treated patients with varices at baseline." },
      { id: "p506-b", trial: "amethista", containedIn: "p506-itt", n: 49, description: "Patients with Barcelona Clinic Liver Cancer stage B disease in the exploratory analysis." },
      { id: "p506-b-safety", trial: "amethista", containedIn: ["p506-b", "p506-treated"], n: 48, description: "Evaluable stage B patients in the safety analysis." },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const designs = {
  precious: {
    slice: "metastatic-her2", population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["III", "IV"] },
    intervention: ["pertuzumab", "trastuzumab"], comparator: ["trastuzumab"], comparatorKind: "active",
    regimen: "Physician choice of chemotherapy in both arms after previous pertuzumab treatment",
  },
  amethista: {
    slice: "hcc-treatment", population: { cancer: "hcc", hccSetting: ["unresectable-first-line"], performanceStatus: ["0-1"], childPugh: ["a"] },
    intervention: ["atezolizumab", "bevacizumab"], comparator: [], comparatorKind: "none",
  },
  alpine: {
    slice: "cll-treatment", population: { cancer: "cll", cllLine: ["relapsed-refractory"] },
    intervention: ["zanubrutinib"], comparator: ["ibrutinib"], comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  survival: "Survival was secondary and the earlier primary analysis used the available significance level. The two groups also differed in their later treatment.",
  investigator: "Investigators knew which treatment people received. The primary test had already been done. Independent imaging review found equal medians in a smaller group.",
  prior: "The subgroup analysis used only people with prior first-line pertuzumab. The authors did not report an interaction test to establish a difference in benefit.",
  independent: "Reviewers used imaging alone and excluded people without treatment or scans. The Results and Discussion disagree about the total number of events.",
  interim: "These interim results apply to people with preserved liver function who had an endoscopy before starting treatment.",
  harm: "The study counted events after treatment began. Liver disease itself can also cause complications, including bleeding.",
  related: "Investigators judged whether treatment contributed. Their assessment cannot establish the cause.",
  fatal: "The report gives conflicting accounts of which fatal bleeds investigators linked to bevacizumab. This count covers all fatal bleeds.",
  disposition: "The disposition table lists a reason for stopping across everyone enrolled. The safety table counts events that led to stopping either drug among treated patients.",
  progression: "Only people with a sample at progression entered this exploratory analysis. Selection after randomisation prevents a fair comparison between treatments.",
};

const breast = "In PRECIOUS, people with previously treated HER2-positive locally advanced or metastatic breast cancer received trastuzumab and chemotherapy with or without pertuzumab retreatment.";
const liver = "AMETHISTA studied first-line atezolizumab and bevacizumab for unresectable liver cancer.";
const treated = "In AMETHISTA, among people treated with first-line atezolizumab and bevacizumab for unresectable liver cancer,";

export const pool506 = definePool({
  pool: 506, results: batch, additions, designs, limits,
  rules: {
    kind(row, { design }) {
      if (row.endpointType === "safety") return "safety";
      return design === designs.precious && row.analysisSet === "intention-to-treat" ? "effect" : "rate";
    },
    inference(row, { design }) {
      if (design === designs.precious) {
        if (row.subgroup) return "randomized-subgroup";
        return row.analysisSet === "evaluable" ? "rate-description" : "randomized-comparison";
      }
      return row.endpointType === "safety" || design === designs.alpine ? "rate-description" : "single-arm";
    },
    uncontrolled: { when: (_, { design }) => design.slice === "hcc-treatment", note: "AMETHISTA had no comparison group. " },
  },
  readings: [
    ["39853273-next-line", "alpine", "treatment-received", "progression", "In ALPINE, among people with relapsed or refractory chronic lymphocytic leukaemia sampled at progression, 18 of 26 on zanubrutinib and 21 of 31 on ibrutinib went on to further treatment."],
    ["39854662-os-median", "precious", "overall-survival", "survival", `${breast} After two exclusions from the 110 assigned pertuzumab, median survival was 36.2 months among 108 people with pertuzumab and 26.5 months among 109 without it.`],
    ["39854662-os-hr", "precious", "overall-survival", "survival", `${breast} Among 217 people analysed, the hazard ratio for death with pertuzumab was 0.73, with a one-sided 95% upper confidence limit of 0.97.`],
    ["39854662-pfs-median", "precious", "progression-free-survival", "investigator", `${breast} Investigators reported median time without progression of 5.5 months among 108 people with pertuzumab and 4.2 months among 109 without it.`],
    ["39854662-pfs-hr", "precious", "progression-free-survival", "investigator", `${breast} In 217 people, the investigator-assessed hazard ratio for progression or death with pertuzumab was 0.81. The one-sided 95% upper confidence limit was 1.02.`],
    ["39854662-review-median", "precious", "progression-free-survival", "independent", `${breast} Independent reviewers found the same median time without progression, 4.4 months among 98 people with pertuzumab and 105 without it.`],
    ["39854662-review-hr", "precious", "progression-free-survival", "independent", `${breast} In the 203 people with independent review, the hazard ratio for progression or death with pertuzumab was 1.03. The one-sided 95% upper confidence limit was 1.36.`],
    ["39854662-os-prior", "precious", "overall-survival", "prior", `${breast} The authors suggested that survival benefit from retreatment might be smaller after a shorter course of first-line pertuzumab. This difference remains uncertain.`],
    ["39854662-os-events", "precious", "overall-survival", "survival", `${breast} By the final analysis, 61 of 108 people with pertuzumab and 77 of 109 without it had died.`],
    ["39854662-pfs-events", "precious", "progression-free-survival", "investigator", `${breast} Investigators recorded progression or death in 94 of 108 people with pertuzumab and 96 of 109 without it.`],
    ["39854662-review-events", "precious", "progression-free-survival", "independent", `${breast} Independent review recorded progression or death in 66 of 98 people with pertuzumab and 72 of 105 without it.`],
    ["39874903-hcc-os", "amethista", "overall-survival", "interim", `${liver} Median survival in the analysis of 152 people enrolled was 18.2 months at the interim cutoff.`],
    ["39874903-hcc-pfs", "amethista", "progression-free-survival", "interim", `${liver} Among 152 people enrolled, median time without progression was 8.5 months at the interim cutoff.`],
    ["39874903-response", "amethista", "objective-response", "interim", `${liver} At the interim analysis, 41 of 152 people enrolled had a complete or partial response.`],
    ["39874903-complete", "amethista", "complete-response", "interim", `${liver} At the interim analysis, 3 of 152 people enrolled had a complete response.`],
    ["39874903-ae-disposition", "amethista", "treatment-discontinuation", "disposition", `${liver} The study listed an adverse event as the reason for stopping treatment in 14 of 152 people enrolled.`],
    ["39874903-bleeding", "amethista", "adverse-event", "harm", `${treated} 17 of 149 had severe to fatal bleeding by the interim cutoff.`],
    ["39874903-any-bleeding", "amethista", "adverse-event", "harm", `${treated} 46 of 149 had bleeding of any grade by the interim cutoff.`],
    ["39874903-major-bleeding", "amethista", "adverse-event", "harm", `${treated} 14 of 149 had severe or life-threatening bleeding as their worst bleeding event by the interim cutoff.`],
    ["39874903-fatal-bleeding", "amethista", "adverse-event", "fatal", `${treated} 3 of 149 died from bleeding by the interim cutoff.`],
    ["39874903-ae", "amethista", "adverse-event", "harm", `${treated} 143 of 149 had an adverse event by the interim cutoff.`],
    ["39874903-trae", "amethista", "adverse-event", "related", `${treated} 106 of 149 had an event investigators linked to treatment by the interim cutoff.`],
    ["39874903-severe", "amethista", "adverse-event", "harm", `${treated} 90 of 149 had a grade 3 or 4 adverse event by the interim cutoff.`],
    ["39874903-severe-related", "amethista", "adverse-event", "related", `${treated} 60 of 149 had a grade 3 or 4 event linked to treatment by the interim cutoff.`],
    ["39874903-serious", "amethista", "adverse-event", "harm", `${treated} 53 of 149 had a serious adverse event by the interim cutoff.`],
    ["39874903-serious-related", "amethista", "adverse-event", "related", `${treated} 27 of 149 had a serious event linked to treatment by the interim cutoff.`],
    ["39874903-fatal", "amethista", "adverse-event", "harm", `${treated} 14 of 149 had a fatal adverse event by the interim cutoff.`],
    ["39874903-immune", "amethista", "adverse-event", "harm", `${treated} 23 of 149 had an immune-mediated event by the interim cutoff.`],
    ["39874903-immune-severe", "amethista", "adverse-event", "harm", `${treated} 9 of 149 had a grade 3 or 4 immune-mediated event by the interim cutoff.`],
    ["39874903-special", "amethista", "adverse-event", "harm", `${treated} 57 of 149 had an adverse event of special interest by the interim cutoff.`],
    ["39874903-special-severe", "amethista", "adverse-event", "harm", `${treated} 49 of 149 had a grade 3 or 4 event of special interest by the interim cutoff.`],
    ["39874903-special-severe-related", "amethista", "adverse-event", "related", `${treated} 38 of 149 had a grade 3 or 4 event of special interest linked to treatment by the interim cutoff.`],
    ["39874903-special-fatal", "amethista", "adverse-event", "harm", `${treated} 4 of 149 had a fatal event of special interest by the interim cutoff.`],
    ["39874903-stop-any", "amethista", "treatment-discontinuation", "harm", `${treated} 44 of 149 stopped at least one drug permanently after an adverse event by the interim cutoff.`],
    ["39874903-stop-both", "amethista", "treatment-discontinuation", "harm", `${treated} 30 of 149 stopped both drugs permanently after an adverse event by the interim cutoff.`],
    ["39874903-permanent-discontinuation-atezolizumab", "amethista", "treatment-discontinuation", "harm", `${treated} 32 of 149 stopped atezolizumab permanently after an adverse event by the interim cutoff.`],
    ["39874903-permanent-discontinuation-bevacizumab", "amethista", "treatment-discontinuation", "harm", `${treated} 42 of 149 stopped bevacizumab permanently after an adverse event by the interim cutoff.`],
    ["39874903-temporary-interruption-atezolizumab", "amethista", "adverse-event", "harm", `${treated} 76 of 149 paused atezolizumab after an adverse event by the interim cutoff.`],
    ["39874903-temporary-interruption-bevacizumab", "amethista", "adverse-event", "harm", `${treated} 83 of 149 paused bevacizumab after an adverse event by the interim cutoff.`],
    ["39874903-temporary-interruption-both", "amethista", "adverse-event", "harm", `${treated} 57 of 149 paused both drugs after an adverse event by the interim cutoff.`],
    ["39874903-temporary-interruption-either", "amethista", "adverse-event", "harm", `${treated} 94 of 149 paused at least one drug after an adverse event by the interim cutoff.`],
    ["39874903-bleed-gastrointestinal", "amethista", "adverse-event", "harm", `${treated} 13 of 149 had severe to fatal bleeding classified under gastrointestinal disorders by the interim cutoff.`],
    ["39874903-bleed-respiratory", "amethista", "adverse-event", "harm", `${treated} 1 of 149 had severe to fatal bleeding classified under respiratory or chest disorders by the interim cutoff.`],
    ["39874903-bleed-skin", "amethista", "adverse-event", "harm", `${treated} 1 of 149 had severe to fatal bleeding classified under skin disorders by the interim cutoff.`],
    ["39874903-bleed-vascular", "amethista", "adverse-event", "harm", `${treated} 3 of 149 had severe to fatal bleeding classified under vascular disorders by the interim cutoff.`],
  ],
});
