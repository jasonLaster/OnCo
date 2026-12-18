import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as cns } from "./pcnsl-treatment/bindings";
import { arms as tcell } from "./t-cell-lymphoma/bindings";
import { arms as wm } from "./waldenstrom-treatment/bindings";
import { mutated, symptomatic } from "./waldenstrom-treatment/situations";

const alliance: SliceAddition = {
  cohorts: [
    { id: "pcnsl-alliance-consolidation", trial: "alliance-51101", n: 72, containedIn: "pcnsl-alliance",
      overlapsWith: ["pcnsl-alliance-completed"], description: "Alliance participants who began consolidation, including those who stopped during stem cell collection" },
  ],
  bindings: [], claims: [], defeaters: [],
};
const lymphoma: SliceAddition = {
  cohorts: [
    { id: "p167-ec-salcl", trial: "echelon-2", n: 316, containedIn: "tcl-echelon", description: "Systemic anaplastic large cell lymphoma at enrolment in ECHELON-2, including both ALK groups." },
    { id: "p167-ec-pn", trial: "echelon-2", containedIn: "tcl-echelon-treated", n: 241, description: "ECHELON-2 patients with peripheral neuropathy, 117 and 124 by arm." },
    { id: "tcl-lumiere-treated", trial: "lumiere", n: 264, containedIn: "tcl-lumiere", description: "LUMIERE participants given at least one dose" },
    { id: "tcl-lumiere-response", trial: "lumiere", n: 194, containedIn: "tcl-lumiere-treated", description: "LUMIERE response analysis, 102 given alisertib and 92 given the investigator's choice" },
    { id: "tcl-echelon-ongoing-pn", trial: "echelon-2", n: 89, containedIn: "tcl-echelon-treated", description: "Ongoing peripheral neuropathy at last follow-up in ECHELON-2, 47 and 42 patients by treatment" },
    { id: "tcl-echelon-treated", trial: "echelon-2", n: 449, containedIn: "tcl-echelon", description: "ECHELON-2 safety population, 223 and 226 treated in Supplementary Figure S1" },
  ],
  bindings: [], claims: [], defeaters: [],
};
const waldenstrom: SliceAddition = {
  cohorts: [
    { id: "wm-innovate-ibrutinib", trial: "innovate-wm", n: 75, containedIn: "wm-innovate", description: "iNNOVATE participants treated in the ibrutinib plus rituximab arm" },
  ],
  bindings: [], claims: [], defeaters: [],
};

export const hemeLymphoidBackfill: Record<string, SliceAddition> = {
  "pcnsl-treatment": alliance,
  "t-cell-lymphoma": lymphoma,
  "waldenstrom-treatment": waldenstrom,
};

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & { population: Situation };
const imprecise = { imprecise: "The interval includes no difference and allows both benefit and harm." };

function report(slice: SliceAddition, arms: Arms) {
  return (id: string, endpoint: Endpoint, statement: string, limitation?: string,
    applicability?: Record<string, string>, subgroup = false) => {
    const { population, intervention, comparator } = arms;
    const safety = endpoint === "adverse-event";
    slice.bindings.push({ result: id, endpoint, ...arms });
    slice.claims.push({
      id, statement, situation: population, intervention, comparator, outcome: { endpoint },
      kind: safety ? "safety" : "effect",
      evidence: [{ result: id, direction: "supports", applicability,
        inference: safety ? "rate-description" : subgroup ? "randomized-subgroup" : "randomized-comparison" }],
    });
    if (limitation) slice.defeaters.push({
      id: id + "-limit", target: { claim: id }, kind: "undercutting", status: "open",
      basis: { result: id }, statement: limitation,
    });
  };
}

const planned = report(alliance, cns.alliance);
planned("pcnsl-alliance-os", "overall-survival",
  "After a median follow-up of 4.1 years, the trial had recorded 26 deaths. It found no clear survival difference between the planned consolidation strategies.",
  "Patients were assigned before induction. Neither group had reached median survival.", imprecise);
planned("pcnsl-alliance-efs", "event-free-survival",
  "Two years after randomisation, 66% assigned to transplant and 49% assigned to etoposide and cytarabine were alive without progression or a switch to alternative therapy.",
  "Events could occur during the common induction treatment. The comparison cannot isolate the effect of consolidation.");
const selected = "The comparison excludes patients who progressed or died before reaching consolidation.";
planned("pcnsl-alliance-blood", "adverse-event",
  "Among those who began consolidation, severe blood-related side effects occurred in 92% with the transplant strategy and 94% with etoposide and cytarabine.", selected);
planned("pcnsl-alliance-other", "adverse-event",
  "Severe adverse events outside the blood system occurred in 79% with the transplant strategy and 68% with etoposide and cytarabine.", selected);

const lumiere = report(lymphoma, tcell.lumiere);
lumiere("tcl-lumiere-os", "overall-survival",
  "The later survival analysis found no clear difference between alisertib and the investigator's choice of treatment. The hazard ratio for death was 0.98.",
  "The comparison pooled several drugs. It cannot establish how alisertib compares with each one.", imprecise);
lumiere("tcl-lumiere-severe", "adverse-event",
  "Severe adverse events from any cause occurred in 85% with alisertib and 79% with the investigator's choice.");
lumiere("tcl-lumiere-related", "adverse-event",
  "Investigators attributed severe adverse events to treatment in 70% with alisertib and 68% with the comparison drugs.");
lumiere("tcl-lumiere-stop", "adverse-event",
  "Adverse events led 9% of people taking alisertib and 14% taking a comparison drug to stop the study drug.");
lumiere("tcl-lumiere-region", "objective-response",
  "The authors saw a larger gap in response rates in North America than in other regions.",
  "The choice of comparison drugs varied by region. The report gives no interaction test to establish a regional difference.", undefined, true);

const echelon = report(lymphoma, tcell.echelon);
const followUp = "Investigators assessed progression at this exploratory follow-up. The primary analysis used independent review of the same trial.";
echelon("p167-ec-pfs", "progression-free-survival",
  "In ECHELON-2 for previously untreated CD30-positive peripheral T-cell lymphoma, investigators reported a hazard ratio for progression or death of 0.70 (95% CI 0.53 to 0.91) with brentuximab vedotin plus CHP versus CHOP.",
  followUp, { analysis: followUp });
echelon("p167-ec-pfs-rate", "progression-free-survival",
  "In ECHELON-2, investigators estimated five-year progression-free survival at 51.4% with brentuximab vedotin plus CHP and 43.0% with CHOP.",
  followUp, { analysis: followUp });
echelon("p167-ec-recovery", "adverse-event",
  "Among ECHELON-2 patients who developed peripheral neuropathy, symptoms improved or resolved in 84 of 117 with brentuximab vedotin plus CHP and 97 of 124 with CHOP.",
  "This comparison includes only people who developed neuropathy. Follow-up varied.");
echelon("tcl-echelon-os-histology", "overall-survival",
  "In the exploratory 5-year ECHELON-2 update, median overall survival was not reached in either arm and subtype estimates were generally consistent with the overall comparison: 5-year overall survival with brentuximab vedotin plus CHP versus CHOP was 75.8% (95% CI 68.2% to 81.9%) versus 68.7% (95% CI 60.5% to 75.6%) in ALCL, 67.8% (95% CI 46.8% to 81.9%) versus 62.5% (95% CI 37.7% to 79.7%) in AITL, and 46.2% (95% CI 26.1% to 64.2%) versus 35.9% (95% CI 21.0% to 51.1%) in PTCL-NOS.",
  "The subtype estimates do not show whether the survival effect differs by subtype. The report gives no interaction test.",
  { analysis: "The longer follow-up was exploratory." }, true);
echelon("tcl-echelon-pn", "adverse-event",
  "At last follow-up, 21% with brentuximab vedotin plus CHP and 19% with CHOP still had peripheral neuropathy.",
  "Deaths, withdrawals and loss to follow-up limited assessment of nerve recovery.");

echelon("tcl-echelon-pn-severe", "adverse-event",
  "Among people who still had peripheral neuropathy at last follow-up, one person in each group had grade 3 symptoms.",
  "These percentages describe only people who still had symptoms. They cannot estimate the risk for everyone starting treatment.");

const aspen = report(waldenstrom, { ...wm.aspen, population: mutated });
aspen("wm-aspen-os", "overall-survival",
  "ASPEN found no clear overall survival difference between zanubrutinib and ibrutinib. Neither group had reached median survival.",
  "The randomised comparison included only people with a MYD88 mutation.", imprecise);
aspen("wm-aspen-pfs", "progression-free-survival",
  "The hazard ratio for progression or death with zanubrutinib versus ibrutinib was 0.63. The difference was uncertain.",
  "Neither group had reached the median time to progression or death.", imprecise);
aspen("wm-aspen-stop", "adverse-event",
  "Adverse events led 8.9% taking zanubrutinib and 20.4% taking ibrutinib to stop treatment.",
  "Patients and clinicians knew which drug they were using. That could influence decisions to stop.");

aspen("wm-aspen-cxcr4", "objective-response",
  "The authors saw numerically higher rates of complete or very good partial response with zanubrutinib both with and without a CXCR4 mutation.",
  "Some mutation results were missing and the groups differed in mutation frequency. The report gives no treatment interaction test.", undefined, true);

const innovate = report(waldenstrom, { ...wm.innovate, population: symptomatic });
innovate("wm-innovate-os", "overall-survival",
  "In the final iNNOVATE analysis at 50 months median follow-up, median overall survival was not reached with ibrutinib plus rituximab or placebo plus rituximab (hazard ratio 0.81, 95% CI 0.33 to 1.99, P = 0.643), with 54-month overall survival of 86% (95% CI 74 to 93) versus 84% (95% CI 71 to 92) and 9 versus 10 deaths.",
  "People assigned to placebo could later receive ibrutinib, complicating the survival comparison.", imprecise);
innovate("wm-innovate-genotype", "progression-free-survival",
  "The authors reported longer disease control with ibrutinib plus rituximab across the genetic groups studied.",
  "The estimates within genetic groups do not test whether the benefit differs between groups.", undefined, true);
innovate("wm-innovate-prior", "progression-free-survival",
  "The authors reported better disease control with ibrutinib plus rituximab in both previously untreated and previously treated patients.",
  "The authors give separate estimates without an interaction test for previous treatment.", undefined, true);

// The final report gives extended safety follow-up only for the combination arm.
const combination = report(waldenstrom, {
  population: symptomatic, intervention: wm.innovate.intervention, comparator: [], comparatorKind: "none",
});
const exposure = "The final report gives no matching placebo rate over this follow-up period.";
combination("wm-innovate-final-af", "adverse-event",
  "By the final analysis, 16% of people treated with ibrutinib plus rituximab had experienced grade 3 or 4 atrial fibrillation.", exposure);
combination("wm-innovate-final-hypertension", "adverse-event",
  "By the final analysis, 15% of people treated with ibrutinib plus rituximab had experienced grade 3 or 4 high blood pressure.", exposure);
combination("wm-innovate-stop", "adverse-event",
  "In iNNOVATE, 8 of 75 people treated with ibrutinib plus rituximab stopped ibrutinib because of an adverse event.",
  "The median treatment duration was longer with ibrutinib than with placebo. The groups had different amounts of time to experience side effects.");
