/** Phase II monotherapy and combination studies, INTRIGUE and NAVIGATOR. */
import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { gastric } from "./gastric-gej-treatment/situations";
import { advancedD842v, d842v, eleven, second } from "./gist-treatment/situations";
import { later } from "./metastatic-colorectal/situations";

// The first two registrations have no trial entity. Preserve the registry identifiers in the cohort descriptions.
const upper: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p54-zol-treated", n: 54, description: "NCT01197885, previously treated gastric, junctional or oesophageal adenocarcinoma with moderate or strong CLDN18.2 staining in at least half the tumour cells. One participant had an oesophageal primary." },
    { id: "p54-zol-evaluable", n: 43, containedIn: "p54-zol-treated", description: "Received zolbetuximab and had efficacy data after treatment began." },
    { id: "p54-zol-week", n: 26, containedIn: "p54-zol-evaluable", overlapsWith: ["p54-zol-high"], description: "Assessable at week 11 or 12 on zolbetuximab at 600 mg per square metre." },
    { id: "p54-zol-high", n: 29, containedIn: "p54-zol-evaluable", description: "Assessable for best response with moderate or strong CLDN18.2 expression in at least 70% of tumour cells." },
  ],
};
const colorectal: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p54-cd-treated", n: 16, description: "NCT05167409, all participants who received study drugs in the safety run-in or expansion for refractory microsatellite-stable colorectal cancer." },
    { id: "p54-cd-initial", n: 6, containedIn: "p54-cd-treated", description: "First safety cohort receiving evorpacept at 15 mg per kg weekly before the protocol amendment." },
    { id: "p54-cd-typed", n: 11, containedIn: "p54-cd-treated", description: "Complete results for KRAS, NRAS and BRAF." },
    { id: "p54-cd-wild", containedIn: "p54-cd-typed", description: "Wild-type RAS and BRAF in the fully genotyped subset." },
    { id: "p54-cd-mut", containedIn: "p54-cd-typed", description: "A RAS or BRAF mutation in the fully genotyped subset." },
    { id: "p54-cd-liver", n: 13, containedIn: "p54-cd-treated", description: "Active liver metastases at study entry." },
    { id: "p54-cd-no-liver", n: 3, containedIn: "p54-cd-treated", description: "No active liver metastases at study entry, including one person after ablation." },
  ],
};
const gist: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p54-nav-dose", trial: "navigator", n: 38, containedIn: "gist-navigator", overlapsWith: ["p54-nav-naive"], description: "PDGFRA D842V, starting avapritinib at 300 or 400 mg daily." },
    { id: "p54-nav-naive", trial: "navigator", n: 11, containedIn: "gist-navigator", description: "PDGFRA D842V, no previous tyrosine kinase inhibitor." },
    { id: "p54-nav-first-dose", trial: "navigator", n: 5, containedIn: ["p54-nav-dose", "p54-nav-naive"], description: "PDGFRA D842V, no previous kinase inhibitor and starting at 300 or 400 mg daily." },
  ],
};

const response = "objective-response";
const complete = "complete-response";
const progression = "progression-free-survival";
const survival = "overall-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const received = "treatment-received";
const qol = "quality-of-life";

function study(slice: SliceAddition, prefix: string, situation: Situation, intervention: string[],
  design: { noControl: string } | { comparator: string[]; subgroup?: boolean }) {
  const single = "noControl" in design;
  const comparator = single ? [] : design.comparator;
  return (endpoint: Endpoint, keys: string[], statement: string, limit: string) => {
    const results = keys.map(key => prefix + key);
    const id = results[0] + "-claim";
    const safety = endpoint === ae || endpoint === stop;
    const comparison = !single && endpoint === progression;
    const inference = single ? "single-arm" : !comparison ? "rate-description"
      : design.subgroup ? "randomized-subgroup" : "randomized-comparison";
    for (const result of results) {
      slice.bindings.push({ result, endpoint, population: situation, intervention, comparator, comparatorKind: single ? "none" : "active" });
    }
    slice.claims.push({
      id, kind: safety ? "safety" : comparison ? "effect" : "rate",
      situation, intervention, comparator, statement, outcome: { endpoint },
      evidence: results.map((result, index) => ({
        result, direction: "supports", inference,
        applicability: {
          ...(!single && design.subgroup && !result.startsWith("p54-int-kit-") && { subgroup: "The mutation group is part of the randomised population. Its estimate alone cannot establish an interaction." }),
          ...(result.endsWith("-hr") && { imprecise: "The confidence interval includes no difference." }),
        },
        ...(index > 0 && { overlapNote: "These estimates come from the same participants and do not independently confirm one another." }),
      })),
    });
    const target = { claim: id };
    const basis = { result: results[0] };
    if (single) slice.defeaters.push({
      id: id + "-no-control", kind: "undercutting", status: "open", target, basis, statement: design.noControl,
    });
    slice.defeaters.push({ id: id + "-limit", kind: "undercutting", status: "residual", target, basis, statement: limit
      + (!single && design.subgroup ? " This subgroup alone cannot establish a treatment interaction." : "") });
  };
}

const zol = study(upper, "p54-zol-", {
  ...gastric, phase: ["metastatic-later-line"], cldn182: ["positive"], performanceStatus: ["0-1"],
}, ["zolbetuximab"], {
  noControl: "Zolbetuximab monotherapy had no control arm. Sequential dose cohorts cannot establish a comparative effect.",
});
const cdPopulation: Situation = {
  ...later, mismatchRepair: ["proficient"], performanceStatus: ["0-1"],
};
const triple = (situation: Situation) => study(colorectal, "p54-cd-", situation,
  ["evorpacept", "cetuximab", "pembrolizumab"], {
    noControl: "The trial had no concurrent control arm. It cannot isolate the effect of any one drug in the combination.",
  });
const cd = triple(cdPopulation);
const wild = triple({ ...cdPopulation, rasStatus: ["wild-type"], brafStatus: ["wild-type"] });
const compare = (situation: Situation, subgroup = false) =>
  study(gist, "p54-int-", situation, ["ripretinib"], { comparator: ["sunitinib"], subgroup });
const intrigue = compare(second);
const kit = compare(eleven(second), true);
const exonNine = compare({ ...second, gistGenotype: ["kit-exon-9"] }, true);
const uncontrolled = {
  noControl: "NAVIGATOR had no control arm. Starting dose and prior treatment were not randomised, so subgroup comparisons cannot isolate treatment effects.",
};
const nav = study(gist, "p54-nav-", advancedD842v, ["avapritinib"], uncontrolled);
const naive = study(gist, "p54-nav-", d842v, ["avapritinib"], uncontrolled);

zol(response, ["orr", "benefit"],
  "In the zolbetuximab trial, objective responses occurred in 4 of 43 assessable people (9%). Including stable disease raised the clinical benefit rate to 23%.",
  "Only people with efficacy data contributed. Best response includes later scans and differs from the primary assessment.");
zol(response, ["week-pr", "week-sd"],
  "At week 11 or 12, 2 of 26 people assessed on the higher dose had a partial response and 7 had stable disease. Two more partial responses occurred later.",
  "The assessment excluded people without a scan at this time. Stable disease does not count as objective response.");
zol(response, ["high-pr", "high-sd"],
  "Among 29 people with higher CLDN18.2 expression, 4 had a partial response and 5 had stable disease on zolbetuximab.",
  "This expression subgroup overlaps the full analysis set. The study cannot establish a threshold for choosing treatment.");
zol(stop, ["early-stop"],
  "Of 54 people who started zolbetuximab, 26 stopped before completing five infusions.",
  "Stopping early includes all causes. This count alone does not establish intolerance.");
zol(ae, ["any", "related"],
  "Of 54 people on zolbetuximab, 52 had an adverse event during treatment. Investigators linked events to the drug in 44 people.",
  "Events during treatment can include symptoms of advanced cancer.");
zol(stop, ["stop"],
  "Adverse events led 11 of 54 people to leave the zolbetuximab study.",
  "Reported reasons included cancer progression. Some people had more than one reason to stop.");
zol(ae, ["vomit", "nausea"],
  "Grade 3 vomiting occurred in 12 of 54 people on zolbetuximab and grade 3 nausea in 8.",
  "The same person could experience both symptoms during an infusion.");
zol(ae, ["g4", "breath", "diarrhoea"],
  "Two people had grade 4 events during zolbetuximab treatment. One experienced breathlessness and one had diarrhoea.",
  "These events occurred during treatment. The report does not attribute both to zolbetuximab.");
zol(ae, ["serious", "serious-vomit", "blood"],
  "Five people had serious events attributed to zolbetuximab. The report lists grade 3 vomiting alone in 2 and vomiting blood in 1.",
  "The serious events also included nausea with vomiting. Seriousness and severity measure different things.");

cd(response, ["orr", "dcr"],
  "With evorpacept, cetuximab and pembrolizumab, 1 of 16 people had a partial response (6.3%). Including stable disease, 2 had disease control (12.5%).",
  "Two treatment-related deaths halted enrolment. The investigators did not perform the planned test against a historical response rate.");
cd(progression, ["pfs"],
  "Median progression-free survival on the three-drug regimen was 2.3 months.",
  "The estimate pools two evorpacept dose levels. The study stopped enrolling early for safety reasons.");
cd(survival, ["os"],
  "Median overall survival was 10.9 months. The lower confidence limit was 3.3 months and the upper limit was unbounded.",
  "Follow-up continued and some people received subsequent therapy. The median cannot isolate the effect of the combination.");
cd(received, ["next"],
  "After the trial, 7 of 16 people received further systemic treatment.",
  "The number who received another treatment does not indicate whether it helped.");
cd(response, ["liver-orr", "liver-dcr"],
  "Among 13 people with active liver metastases at entry, the response rate was 0% and disease control was 7.7%.",
  "This small subgroup included one person with stable disease. The study cannot establish a difference in treatment effect by metastatic site.");
cd(response, ["other-orr", "other-dcr"],
  "Among the 3 people without active liver metastases at entry, the same partial response accounted for both the response and disease control rates of 33.3%.",
  "One response in a small subgroup cannot establish that absence of liver metastases predicts benefit.");
cd(ae, ["reduce", "cetux"],
  "One person needed a lower evorpacept dose. No one needed a lower cetuximab dose.",
  "The protocol restricted when investigators could reduce the cetuximab dose.");
cd(ae, ["g1", "g3", "g5"],
  "On triple therapy, 5 of 16 people had grade 1 or 2 events, 8 had grade 3 or 4 events and 3 had fatal events.",
  "The fatal events included respiratory failure attributed to progressive disease.");
cd(ae, ["fatal"],
  "Two treatment-related deaths led the monitoring committee to recommend stopping enrolment on triple therapy.",
  "The investigators considered haemophagocytic lymphohistiocytosis and cytokine release syndrome probably related to all three drugs. Progressive cancer may also have contributed.");
cd(ae, ["anaemia"],
  "Anaemia affected 25% of people receiving triple therapy.",
  "One severe case occurred alongside a life-threatening inflammatory syndrome.");
cd(ae, ["dlt"],
  "In the initial safety cohort, 1 of 6 people experienced fatal haemophagocytic lymphohistiocytosis.",
  "This death prompted a protocol amendment and also counts in the treatment-related death total.");
wild(response, ["wild-orr", "wild-dcr"],
  "Among participants with wild-type RAS and BRAF, 14.3% responded to triple therapy and 28.6% had disease control.",
  "Only a subset had complete genotyping. The report gives a combined sample size across genotypes, so the percentages cannot establish a predictive effect.");
cd(response, ["mut-orr", "mut-dcr"],
  "In the subgroup with a RAS or BRAF mutation, the response and disease control rates were both 0%.",
  "Genotyping was incomplete across the trial. These observed rates do not exclude benefit in other people with a mutation.");

intrigue(progression, ["central"],
  "By independent review, median progression-free survival was 8.0 months with ripretinib and 8.3 months with sunitinib across all randomised participants.",
  "The first test in the hierarchy did not establish superiority. The overall comparison had only nominal significance testing.");
intrigue(progression, ["local", "hr"],
  "Across INTRIGUE, investigators estimated median progression-free survival of 10.6 months with ripretinib and 10.3 months with sunitinib (hazard ratio 1.03).",
  "Investigators knew the assigned treatment. Independent review was primary and gave shorter medians. The secondary test was nominal.");
intrigue(response, ["orr"],
  "Across all randomised participants, 21.7% responded to ripretinib and 17.6% to sunitinib.",
  "The primary test failed to show superiority. The response comparison was nominal and cannot establish a survival advantage.");
kit(progression, ["kit-central"],
  "By independent review in the KIT exon 11 group, median progression-free survival was 8.3 months with ripretinib and 7.0 months with sunitinib.",
  "The primary test did not establish superiority. The medians describe the same people as the published hazard ratio.");
kit(progression, ["kit-local", "kit-hr"],
  "In the KIT exon 11 group, investigators estimated median progression-free survival of 13.3 months with ripretinib and 10.8 months with sunitinib (hazard ratio 0.92).",
  "Investigators knew the assigned treatment. Independent review was primary and gave shorter medians. The secondary test was nominal.");
kit(response, ["kit-orr"],
  "In the KIT exon 11 group, 23.9% responded to ripretinib and 14.6% to sunitinib.",
  "The primary test failed to show superiority. The response comparison was nominal and cannot establish a survival advantage.");
exonNine(progression, ["nine"],
  "In the KIT exon 9 subgroup, median progression-free survival was 5.5 months with ripretinib and 13.8 months with sunitinib.",
  "The authors reported a subgroup estimate. Without a formal interaction test here, it cannot establish that genotype changes the relative effect.");
intrigue(ae, ["related"],
  "Investigators attributed grade 3 or 4 events to treatment in 59 of 223 people on ripretinib and 122 of 221 on sunitinib.",
  "The trial was open label and investigators judged which events were drug related.");
intrigue(ae, ["bp", "lipid"],
  "With ripretinib versus sunitinib, grade 3 or 4 high blood pressure occurred in 8.5% versus 26.7% and high triglycerides in 0.4% versus 3.2%.",
  "These events occurred during treatment, irrespective of the cause assigned by investigators.");
intrigue(ae, ["neut", "lymph"],
  "With ripretinib versus sunitinib, grade 3 or 4 low neutrophil counts occurred in 0% versus 13.1% and low lymphocyte counts in 0.4% versus 2.3%.",
  "People can have both abnormalities. An observed zero does not rule out rare events.");
intrigue(ae, ["hand", "gut", "mouth"],
  "Grade 3 or 4 hand-foot syndrome affected 1.3% on ripretinib versus 10% on sunitinib, diarrhoea 0.9% versus 2.7% and mouth inflammation 0% versus 2.7%.",
  "These percentages cover severe events only. Milder symptoms can also affect daily activities.");
intrigue(ae, ["drug-bp"],
  "Investigators attributed grade 3 or 4 high blood pressure to treatment in 5.8% on ripretinib and 22.6% on sunitinib.",
  "These cases also count towards the overall hypertension rates.");
intrigue(ae, ["modify", "hold", "reduce"],
  "With ripretinib versus sunitinib, 38.1% versus 63.3% needed dose changes. Adverse events led to interruptions in 29.1% versus 41.6% and reductions in 20.2% versus 48.0%.",
  "The same person could have an interruption and a reduction. The drugs had different schedules.");
intrigue(stop, ["stop"],
  "Adverse events led 3.6% on ripretinib and 7.7% on sunitinib to stop treatment.",
  "This excludes stopping because of progression alone. Safety comparisons were descriptive.");
intrigue(ae, ["serious", "sae"],
  "Serious events affected 25.6% on ripretinib and 25.8% on sunitinib. Investigators attributed serious events to treatment in 7.6% and 9.0% respectively.",
  "Seriousness and severity have different definitions. The trial did not prespecify statistical tests for safety.");
intrigue(qol, ["skin"],
  "At the assessment before the scheduled sunitinib break, skin problems affected quality of life for 14.3% on ripretinib and 26.0% on sunitinib.",
  "The excerpt gives no questionnaire completion counts. Symptoms fluctuated across the sunitinib treatment cycle.");
intrigue(qol, ["role"],
  "Before the scheduled sunitinib break, the mean change in role functioning from baseline was −8.7 points on ripretinib and −22.7 points on sunitinib.",
  "The questionnaire asked about work and leisure activities. The assessment occurred before the scheduled break from sunitinib and may differ from scores after that break.");

nav(stop, ["all", "ae", "pd"],
  "At a median follow-up of 27.5 months, 30 of 56 people in the mutation-selected group had stopped avapritinib. Adverse events accounted for 19 stops and progression for 5.",
  "The adverse event count includes events investigators did not attribute to treatment.");
nav(stop, ["nerve", "psych", "gi"],
  "Treatment-related problems leading people to stop avapritinib included nervous system disorders in 8 people, psychiatric disorders in 4 and digestive disorders in 1.",
  "These counts describe events that led to stopping treatment. Other participants may have had similar symptoms and continued treatment.");
nav(ae, ["nausea", "gut", "anaemia"],
  "During avapritinib treatment, 38 of 56 people reported nausea, 37 had diarrhoea and 37 had anaemia.",
  "These are events of any cause across starting doses. The same person can appear in several counts.");
nav(ae, ["modify", "hold", "reduce"],
  "Of 56 people in the mutation-selected group, 54 needed dose changes. Treatment was interrupted for 50 and doses were reduced for 41.",
  "These categories overlap. A temporary interruption differs from permanently stopping treatment.");
nav(ae, ["death", "related"],
  "Among 56 people with the mutation, 9 died from adverse events. Investigators considered 1 death related to avapritinib.",
  "The overall death count due to adverse events includes causes unrelated to the drug.");
nav(response, ["benefit"],
  "The clinical benefit rate with avapritinib was 98% (55 of 56) across starting doses.",
  "Clinical benefit can include stable disease. The rate does not measure how long a response lasted.");
nav(progression, ["pfs-3", "pfs-6", "pfs-12"],
  "Across avapritinib starting doses, estimated progression-free survival was 100% at 3 months, 92% at 6 months and 83% at 12 months.",
  "These estimates follow the same people. The first estimate cannot rule out early progression in a larger population.");
nav(survival, ["os-12", "os-24", "os-36"],
  "Estimated overall survival on avapritinib was 93% at 12 months, 75% at 24 months and 61% at 36 months.",
  "Overall survival was exploratory. Median follow-up was shorter than the last landmark.");
nav(stop, ["dose-all", "dose-ae", "dose-drug", "dose-pd"],
  "Of 38 people starting avapritinib at 300 or 400 mg, 19 stopped. Adverse events led 13 to stop, including 8 with treatment-related events. Progression led 2 to stop.",
  "These participants also count towards the results across all doses. Starting doses could change during treatment.");
nav(response, ["dose-orr", "dose-pr"],
  "Of 38 people starting avapritinib at 300 or 400 mg, 36 responded, including 31 with a partial response.",
  "Starting doses were not randomised. These results cannot establish which dose works better.");
nav(complete, ["dose-cr"],
  "At the two higher starting doses combined, 5 of 38 people had a complete response.",
  "A complete response on imaging does not establish cure.");
nav(progression, ["dose-pfs"],
  "Median progression-free survival was 27.6 months for those starting at 300 or 400 mg.",
  "The upper confidence limit had yet to be reached. The estimate pools people with different treatment histories.");
nav(survival, ["dose-os-12", "dose-os-24", "dose-os-36"],
  "For people starting at 300 or 400 mg, estimated survival was 91% at 12 months and 71% at both 24 and 36 months.",
  "The later estimates have wide confidence intervals. Identical estimates do not mean that the risk of death disappeared.");
naive(response, ["first-orr", "first-pr"],
  "Among 11 people who had never taken a tyrosine kinase inhibitor, 10 responded to avapritinib, including 7 partial responses.",
  "Few participants started avapritinib before any other kinase inhibitor. The estimate is imprecise.");
naive(complete, ["first-cr"],
  "Before any other kinase inhibitor, 3 of 11 people had a complete response on avapritinib.",
  "These responses also count in the overall response rate.");
naive(progression, ["first-pfs"],
  "Median progression-free survival was 27.6 months among 11 people without prior kinase inhibitor treatment.",
  "The confidence interval had no finite upper limit at this analysis.");
naive(survival, ["first-os", "first-os-24", "first-os-36"],
  "In people without prior kinase inhibitor treatment, median survival had yet to be reached. Estimated survival was 82% at 24 months and 72% at 36 months.",
  "These exploratory estimates come from a small group. The confidence intervals are wide.");
naive(response, ["both-orr", "both-pr"],
  "All 5 people starting at 300 or 400 mg without prior kinase inhibitor treatment responded. Three responses were partial.",
  "This subset contributes to both the starting-dose and prior-treatment analyses. Five responses cannot establish that everyone would respond.");
naive(complete, ["both-cr"],
  "At 300 or 400 mg, 2 of the 5 people without prior kinase inhibitor treatment had a complete response.",
  "The denominator is too small for a precise estimate of complete response.");
naive(progression, ["both-pfs"],
  "For people starting at 300 or 400 mg without prior kinase inhibitor treatment, median progression-free survival was 27.6 months.",
  "The lower confidence limit was only 5.5 months in this small subset.");
naive(survival, ["both-os-24", "both-os-36"],
  "For those starting at 300 or 400 mg without prior kinase inhibitor treatment, estimated survival at 24 months was 80%. Survival at 36 months could not be estimated.",
  "The interval at 24 months was wide. Missing later estimates do not imply that nobody survived.");

const additions: Record<string, SliceAddition> = {
  "gastric-gej-treatment": upper,
  "metastatic-colorectal": colorectal,
  "gist-treatment": gist,
};

export function appendPool54(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
