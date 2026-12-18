/** GI full-text pool 10. Shared controls and overlapping analysis sets are not independent replications. */
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./biliary-tract-treatment/bindings";
import { amplified, ductOrGallbladder, high } from "./biliary-tract-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { comparisons } from "./metastatic-colorectal/bindings";
import { first } from "./metastatic-colorectal/situations";
import { goodPS, MET } from "./pancreatic-first/situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Line["applicability"];
type Comparison = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
const slice = (): SliceAddition => ({ claims: [], bindings: [], cohorts: [], defeaters: [] });

function report(data: SliceAddition, situation: Situation, comparison: Comparison, population: ResultBindingInput["population"] = situation) {
  const { intervention, comparator, regimen } = comparison;
  return (endpoint: Endpoint, kind: ClaimInput["kind"], inference: Line["inference"], results: string[],
    statement: string, limit: string, applicability: Notes = {}) => {
    const id = results[0] + "-claim";
    for (const result of results) data.bindings.push({ ...comparison, population, endpoint, result });
    data.claims.push({
      id, kind, situation, intervention, comparator, regimen, statement, outcome: { endpoint },
      evidence: results.map((result, i) => ({
        result, direction: "supports", inference, applicability: result === "p10-gi-col-orr" ? {} : applicability,
        ...(i > 0 && { overlapNote: "These figures come from the same trial and are not independent confirmation." }),
      })),
    });
    data.defeaters.push({
      id: results[0] + "-limit", target: { claim: id }, basis: { result: results[0] },
      kind: "undercutting", status: "residual", statement: limit,
    });
    if (inference === "single-arm") data.defeaters.push({
      id: results[0] + "-no-control", target: { claim: id }, basis: { result: results[0] },
      kind: "undercutting", status: "open", statement: "This group had no control arm, so the result cannot show what would have happened with another treatment.",
    });
  };
}

const uncertain: Notes = { imprecise: "The confidence interval includes both benefit and harm." };
const subset: Notes = {
  analysis: "This exploratory analysis cannot establish a treatment rule.",
  subgroup: "The report does not establish that this subgroup comparison was prespecified.",
};
const postHoc: Notes = { analysis: "The authors added this sensitivity analysis after the fact." };
const selected: Notes = { ...subset, analysis: "This exploratory analysis grouped people according to treatment received after randomisation." };
const marker: Notes = { ...subset, analysis: "This exploratory analysis grouped people by marker changes after treatment began." };

// COLUMBIA-1. Keep the safety lead-in apart from the randomised comparison.
const colorectal = slice();
colorectal.cohorts.push(
  { id: "p10-gi-col-lead", trial: "nct04068610", n: 7, description: "Single-arm feasibility group." },
  { id: "p10-gi-col-randomised", trial: "nct04068610", n: 52, description: "Randomised phase. Everyone received treatment." },
  { id: "p10-gi-col-high", trial: "nct04068610", containedIn: "p10-gi-col-randomised", description: "High tumour cell CD73 staining at screening." },
  { id: "p10-gi-col-low", trial: "nct04068610", containedIn: "p10-gi-col-randomised", description: "Low tumour cell CD73 staining at screening." },
);
const mss: Situation = { ...first, mismatchRepair: ["proficient"], performanceStatus: ["0-1"] };
const backbone = ["folfox", "bevacizumab"];
const addOn: Comparison = { intervention: [...backbone, "durvalumab", "oleclumab"], comparator: backbone, comparatorKind: "active" };
const col = report(colorectal, mss, addOn);
const cd = report(colorectal, mss, { ...addOn, assay: "CD73 IHC D7F9A, tumour cell membrane staining" });
const lead = report(colorectal, mss, { intervention: addOn.intervention, comparator: [], comparatorKind: "none" });

col("objective-response", "effect", "randomized-comparison",
  ["p10-gi-col-orr", "p10-gi-col-or"],
  "With durvalumab and oleclumab added to FOLFOX and bevacizumab, 61.5% had a confirmed response compared with 46.2% on FOLFOX and bevacizumab alone. The difference was uncertain (odds ratio 1.8).",
  "The trial stopped early. Tumour shrinkage alone cannot show whether people live longer.", uncertain);
col("progression-free-survival", "rate", "rate-description",
  ["p10-gi-col-pfs", "p10-gi-col-pfs-year"],
  "Median time without progression was 10.9 months with the added antibodies and 11.1 months with chemotherapy and bevacizumab alone. At 12 months, the estimates were 36.1% and 38.6%.",
  "The trial was small and open label. Time without progression cannot establish a benefit in length of life.");
col("overall-survival", "rate", "rate-description",
  ["p10-gi-col-os"],
  "Median survival was 22.4 months with the added antibodies and had not been reached in the control arm. The trial did not show a clear difference.",
  "Early closure and limited follow-up leave considerable uncertainty about the comparison.");
cd("objective-response", "effect", "randomized-subgroup",
  ["p10-gi-col-high", "p10-gi-col-low"],
  "In tumours with high CD73 staining, response was 72.7% with the added antibodies and 35.7% with control treatment. With low staining the rates were 58.3% and 60.0%.",
  "These small exploratory groups lack a reported interaction test. Response alone cannot establish that the marker predicts longer life.", subset);
col("adverse-event", "safety", "rate-description",
  ["p10-gi-col-grade", "p10-gi-col-serious", "p10-gi-col-fatal"],
  "Grade 3 or worse events affected 17 of 26 people with the added antibodies and 21 of 26 controls. Serious events affected 12 and 7, respectively. There were 3 fatal events with the added antibodies and 1 in the control group.",
  "Investigators did not attribute the deaths to treatment. Severity and seriousness measure different things.");
lead("objective-response", "rate", "single-arm",
  ["p10-gi-lead-orr"],
  "In the feasibility group, 71.4% had a confirmed response.",
  "This small feasibility group cannot establish whether shrinkage translates into longer life.");
lead("progression-free-survival", "rate", "single-arm",
  ["p10-gi-lead-pfs"],
  "Median time without progression in the feasibility group was 9.5 months.",
  "Time without progression cannot show whether treatment extends life.");
lead("overall-survival", "rate", "single-arm",
  ["p10-gi-lead-os"],
  "Median survival in the feasibility group was 30.1 months.",
  "This small group was enrolled separately from the randomised comparison.");
lead("adverse-event", "safety", "single-arm",
  ["p10-gi-lead-grade", "p10-gi-lead-serious"],
  "In the feasibility group, 6 of 7 people had a grade 3 or worse event and 1 of 7 had a serious event.",
  "The feasibility group was too small to estimate the frequency of uncommon harms.");

// Actuate 1801. The weekly comparison excludes the separate twice-weekly dose selection arm.
const pancreatic = slice();
pancreatic.cohorts.push(
  { id: "p10-gi-act-itt", trial: "actuate-1801", description: "Weekly elraglusib and control arms as assigned, including withdrawals before treatment." },
  { id: "p10-gi-act-mitt", trial: "actuate-1801", containedIn: "p10-gi-act-itt", description: "Received at least one dose. Primary efficacy and safety population." },
  { id: "p10-gi-act-liver", trial: "actuate-1801", containedIn: "p10-gi-act-mitt", description: "Liver metastases at baseline." },
  { id: "p10-gi-act-marker", trial: "actuate-1801", n: 30, containedIn: "p10-gi-act-mitt", description: "CA 19-9 fell by at least half after the first cycle." },
  { id: "p10-gi-act-later", trial: "actuate-1801", containedIn: "p10-gi-act-mitt", description: "Received subsequent systemic therapy." },
  { id: "p10-gi-act-no-later", trial: "actuate-1801", containedIn: "p10-gi-act-mitt", description: "Had not received subsequent systemic therapy at analysis." },
);
const act = report(pancreatic, goodPS(MET), {
  intervention: ["elraglusib", "gemcitabine-nab-paclitaxel"], comparator: ["gemcitabine-nab-paclitaxel"],
  comparatorKind: "active", regimen: "once-weekly-elraglusib",
});

act("overall-survival", "rate", "rate-description",
  ["p10-gi-act-mitt-os", "p10-gi-act-mitt-os-hr", "p10-gi-act-mitt-os-12m", "p10-gi-act-mitt-os-18m", "p10-gi-act-mitt-os-24m"],
  "Among people who started treatment, median survival was 10.1 months with weekly elraglusib and chemotherapy and 7.2 months with chemotherapy alone (hazard ratio 0.62). At 12 months, 44.1% and 22.3% were alive.",
  "Excluding people who withdrew before treatment could favour either arm. More controls withdrew before starting treatment.");
act("overall-survival", "effect", "randomized-comparison",
  ["p10-gi-act-itt-os", "p10-gi-act-itt-os-hr", "p10-gi-act-itt-os-12m", "p10-gi-act-itt-os-18m", "p10-gi-act-itt-os-24m"],
  "Including everyone assigned to weekly elraglusib plus chemotherapy or chemotherapy alone, median survival was 8.9 and 7.2 months, respectively (hazard ratio 0.68). At 12 months, 42.1% and 22.3% were alive.",
  "This open-label trial included people from the dose selection stage. Its findings need confirmation.");
act("progression-free-survival", "rate", "rate-description",
  ["p10-gi-act-mitt-pfs", "p10-gi-act-mitt-pfs-hr", "p10-gi-act-itt-pfs", "p10-gi-act-itt-pfs-hr"],
  "Median time without progression was 5.6 versus 5.1 months among those treated and 5.5 versus 5.4 months among all assigned, with weekly elraglusib plus chemotherapy listed first. Neither comparison showed a clear difference.",
  "Scan schedules differed between centres. Time without progression does not establish how long people live.");
act("objective-response", "rate", "rate-description",
  ["p10-gi-act-mitt-orr", "p10-gi-act-itt-orr"],
  "With weekly elraglusib and chemotherapy, 44 of 155 treated people responded, compared with 17 of 78 on chemotherapy alone. Counting everyone assigned gives 44 of 171 versus 17 of 98.",
  "These counts include unconfirmed partial responses and cannot establish an effect on length of life.");
act("overall-survival", "effect", "randomized-subgroup",
  ["p10-gi-act-liver-os", "p10-gi-act-liver-hr", "p10-gi-act-liver-year"],
  "Among treated people with liver metastases at baseline, median survival was 8.3 months with added elraglusib and 6.6 months with chemotherapy alone (hazard ratio 0.62).",
  "The test compares treatments within this subgroup. No interaction test establishes a different effect in people without liver metastases.", subset);
act("overall-survival", "rate", "rate-description",
  ["p10-gi-act-marker-os", "p10-gi-act-marker-hr"],
  "Among 30 people whose CA 19-9 fell by at least 50% after one cycle, median survival was 32.1 versus 10.6 months with and without elraglusib. The reported hazard ratio was 0.32 (95% CI 0.12 to 0.87), with P = 0.089.",
  "The interval and reported test give different signals. Group membership depended on a later measurement, so randomisation no longer protects this comparison and no interaction is established.", marker);
act("overall-survival", "rate", "rate-description",
  ["p10-gi-act-later-os", "p10-gi-act-later-hr", "p10-gi-act-no-later-os", "p10-gi-act-no-later-hr"],
  "Among people who received later treatment, median survival was 13.3 months with initial elraglusib plus chemotherapy and 10.6 months with chemotherapy alone. Among those who did not, the medians were 5.8 and 3.4 months.",
  "People had to live long enough to receive further treatment. Grouping them by that later event breaks the randomised comparison and no interaction was established.", selected);
act("adverse-event", "safety", "rate-description",
  ["p10-gi-act-grade", "p10-gi-act-serious", "p10-gi-act-fatal"],
  "Grade 3 or worse events affected 139 of 155 people on weekly elraglusib plus chemotherapy and 62 of 78 on chemotherapy alone. Serious events affected 86 and 44, respectively. Fatal events were reported in 19 and 13.",
  "These events include disease progression. The investigators considered some fatal events possibly or probably related to elraglusib.");
act("adverse-event", "safety", "rate-description",
  ["p10-gi-act-neutropenia", "p10-gi-act-fatigue", "p10-gi-act-anaemia", "p10-gi-act-visual"],
  "Grade 3 or worse neutropenia affected 81 of 155 people with added elraglusib and 24 of 78 controls. Visual impairment of any grade affected 105 of 155 and 7 of 78.",
  "People knew their treatment, which may influence reporting of symptoms. The visual symptoms were described as transient.");
act("treatment-discontinuation", "safety", "rate-description",
  ["p10-gi-act-stop"],
  "Adverse events led to stopping treatment in 42 of 155 people with added elraglusib and 20 of 78 controls.",
  "These figures count people who started treatment. They exclude withdrawals before dosing.");

// CodeBreaK 300. The higher-dose OS ratio is already recorded as mcrc-code-os.
colorectal.cohorts.push(
  { id: "p10-gi-cb-all", trial: "codebreak-300", n: 160, overlapsWith: ["mcrc-code"], description: "All randomised arms including the lower dose." },
  { id: "p10-gi-cb-low", trial: "codebreak-300", containedIn: "p10-gi-cb-all", overlapsWith: ["mcrc-code"], description: "Lower dose and the shared control arm." },
  { id: "p10-gi-cb-treated", trial: "codebreak-300", containedIn: "p10-gi-cb-all", overlapsWith: ["mcrc-code-treated"], description: "All three arms, restricted to participants receiving assigned treatment." },
);
const { population: code, ...sotorasib } = comparisons.code;
const cbHigh = report(colorectal, code, { ...sotorasib, comparatorKind: "active" });
const cbLow = report(colorectal, code, { ...sotorasib, comparatorKind: "active", regimen: "lower-dose-sotorasib" });
const cb = report(colorectal, code, { ...sotorasib, comparatorKind: "active", regimen: "both-sotorasib-doses-reported-separately" });

cb("overall-survival", "rate", "rate-description",
  ["p10-gi-cb-os", "p10-gi-cb-os-year", "p10-gi-cb-os-18m"],
  "Median survival was not reached with higher-dose sotorasib plus panitumumab, and was 11.9 months with the lower dose plus panitumumab and 10.3 months with usual care. The respective estimates at 18 months were 52.2%, 38.7% and 35.5%.",
  "The study had limited power for survival. The higher dose did not meet its significance threshold and the lower dose comparison was descriptive.");
cb("progression-free-survival", "rate", "rate-description",
  ["p10-gi-cb-pfs"],
  "Updated median time without progression was 5.7 months with higher-dose sotorasib plus panitumumab, 4.01 months with the lower dose plus panitumumab and 2.04 months with usual care.",
  "These updated medians do not establish longer life or a difference between doses.");
cb("objective-response", "rate", "rate-description",
  ["p10-gi-cb-orr"],
  "The updated response rates were 30.2% with higher-dose sotorasib plus panitumumab, 7.5% with the lower dose plus panitumumab and 1.9% with usual care.",
  "The testing plan prevented a formal response comparison after the survival test missed its threshold. Shrinkage does not establish longer life.");
cb("treatment-received", "rate", "rate-description",
  ["p10-gi-cb-next", "p10-gi-cb-next-dual"],
  "After progression, 15 of 54 people assigned usual care received a KRAS G12C inhibitor with an EGFR antibody. None in either sotorasib group received that combination as subsequent therapy.",
  "Later treatment was not randomised and could affect the survival comparison.");
cbHigh("progression-free-survival", "rate", "rate-description",
  ["p10-gi-cb-high-pfs"],
  "At the update, the hazard ratio for progression or death with higher-dose sotorasib plus panitumumab versus usual care was 0.45.",
  "This update is descriptive. A delay in progression cannot establish longer life.");
cbHigh("overall-survival", "rate", "rate-description",
  ["p10-gi-cb-high-adj"],
  "After adjustment for later targeted therapy, the estimated hazard ratio for death with the higher dose versus usual care was 0.65.",
  "This unplanned analysis depends on assumptions about later treatment. Its interval includes both benefit and harm.", postHoc);
cbLow("progression-free-survival", "rate", "rate-description",
  ["p10-gi-cb-low-pfs"],
  "At the update, the hazard ratio for progression or death with lower-dose sotorasib plus panitumumab versus usual care was 0.57.",
  "This update is descriptive. A delay in progression cannot establish longer life.");
cbLow("overall-survival", "rate", "rate-description",
  ["p10-gi-cb-low-adj"],
  "After adjustment for later targeted therapy, the estimated hazard ratio for death with the lower dose versus usual care was 0.84.",
  "This unplanned analysis depends on assumptions about later treatment. Its interval includes both benefit and harm.", postHoc);
cbLow("overall-survival", "rate", "rate-description",
  ["p10-gi-cb-low-os"],
  "In the descriptive comparison of lower-dose sotorasib plus panitumumab with usual care, the hazard ratio for death was 0.83 (95% CI 0.49 to 1.39).",
  "The lower dose was not formally tested for survival and the interval includes no difference.");
cb("adverse-event", "safety", "rate-description",
  ["p10-gi-cb-grade", "p10-gi-cb-grade4", "p10-gi-cb-serious", "p10-gi-cb-fatal"],
  "Grade 3 or worse treatment-related events affected 24 of 53 people on the higher dose plus panitumumab, 18 of 53 on the lower dose plus panitumumab and 23 of 51 treated controls. No fatal events were attributed to treatment.",
  "Investigators judged whether an event was related to treatment. The groups differed in time on treatment.");
cb("treatment-discontinuation", "safety", "rate-description",
  ["p10-gi-cb-stop"],
  "Treatment-related events led to stopping at least one drug in 2 of 53 people in each combination group and 1 of 51 treated controls.",
  "Stopping a component of a combination need not mean stopping all treatment.");

// HERIZON-BTC-01. The final report calls the staining analyses post hoc.
const biliary = slice();
biliary.cohorts.push({
  id: "p10-gi-hz-low", trial: "herizon-btc-01", n: 18, containedIn: "btc-herizon",
  description: "HER2-amplified tumours with IHC 2+ staining in the final analysis.",
});
const low: Situation = { ...amplified, biliaryHer2: ["amplified-ihc-2-plus"] };
const herizon = (s: Situation) => report(biliary, s, { ...arms.herizon, comparatorKind: "none" }, ductOrGallbladder(s));
const hz = herizon(amplified);
const hzLow = herizon(low);
const hzHigh = herizon(high);
const sites: Notes = { cancer: "The trial enrolled bile duct and gallbladder cancers and does not cover ampullary cancer." };
const staining: Notes = { ...sites, ...postHoc, subgroup: "The staining subgroups were examined after the fact." };

hz("overall-survival", "rate", "single-arm",
  ["p10-gi-hz-os"],
  "Among people given zanidatamab after gemcitabine-based treatment, median survival was 15.5 months at a median follow-up of 33.4 months.",
  "Later treatment may have contributed to the observed survival time.", sites);
hz("progression-free-survival", "rate", "single-arm",
  ["p10-gi-hz-pfs"],
  "Median time without progression on zanidatamab was 5.5 months across both staining groups.",
  "Time without progression cannot establish whether treatment extends life.", sites);
hz("adverse-event", "safety", "single-arm",
  ["p10-gi-hz-diarrhoea", "p10-gi-hz-cardiac", "p10-gi-hz-anaemia", "p10-gi-hz-fatal"],
  "Among 80 people given zanidatamab, grade 3 treatment-related events included diarrhoea in 4, reduced heart pumping function in 3 and anaemia in 3. No deaths were attributed to treatment.",
  "The report lists selected severe events. A person could have more than one event.", sites);
hz("treatment-discontinuation", "safety", "single-arm",
  ["p10-gi-hz-stop"],
  "Treatment-related events led 2 of 80 people to stop zanidatamab.",
  "This counts only discontinuations attributed to treatment.", sites);
hzHigh("progression-free-survival", "rate", "single-arm",
  ["p10-gi-hz-high-pfs"],
  "In the stronger staining subgroup, median time without progression on zanidatamab was 7.2 months.",
  "This post hoc subgroup cannot show whether staining predicts benefit. Time without progression cannot establish longer life.", staining);
hzLow("progression-free-survival", "rate", "single-arm",
  ["p10-gi-hz-low-pfs"],
  "In the weaker staining subgroup, median time without progression on zanidatamab was 1.7 months.",
  "This post hoc subgroup cannot show whether staining predicts benefit. Time without progression cannot establish longer life.", staining);
hzLow("overall-survival", "rate", "single-arm",
  ["p10-gi-hz-low-os"],
  "In the weaker staining group, median survival on zanidatamab was 5.2 months.",
  "Only a small subgroup contributed and the analysis was post hoc.", staining);
hzLow("objective-response", "rate", "single-arm",
  ["p10-gi-hz-low-orr"],
  "In the weaker staining group, 1 of 18 people had a confirmed partial response to zanidatamab.",
  "This post hoc subgroup is small. Tumour response cannot show that treatment extends life.", staining);

export const pool10GiBackfill: Record<string, SliceAddition> = {
  "metastatic-colorectal": colorectal,
  "pancreatic-first": pancreatic,
  "biliary-tract-treatment": biliary,
};
