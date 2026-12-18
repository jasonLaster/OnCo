/** Full-text GI pool 18. Keep the analysis sets and evidence limits attached to each outcome. */
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./gastric-gej-treatment/bindings";
import { deficient } from "./gastric-gej-treatment/situations";
import { hcc } from "./hcc-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { UNRESECTABLE } from "./pancreatic-first/situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Comparison = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
const slice = (): SliceAddition => ({ claims: [], bindings: [], cohorts: [], defeaters: [] });
const subset = { subgroup: "The authors did not establish that these strata were prespecified." };

function report(data: SliceAddition, situation: Situation, comparison: Comparison) {
  const { intervention, comparator, regimen, assay } = comparison;
  return (endpoint: Endpoint, kind: ClaimInput["kind"], inference: Line["inference"], results: string[],
    statement: string, limit: string, applicability: Line["applicability"] = {}) => {
    const id = results[0] + "-claim";
    for (const result of results) {
      data.bindings.push({ ...comparison, population: situation, endpoint, result });
      if (inference === "single-arm") data.defeaters.push({
        id: result + "-no-control", target: { result }, basis: { result }, kind: "undercutting", status: "open",
        statement: "This cohort had no randomised control arm. It cannot establish what would have happened with another treatment.",
      });
    }
    data.claims.push({
      id, kind, situation, intervention, comparator, regimen, assay, statement, outcome: { endpoint },
      evidence: results.map((result, i) => ({
        result, direction: "supports", inference, applicability: applicability.imprecise && !result.endsWith("-hr") ? {} : applicability,
        ...(i > 0 && { overlapNote: "These figures describe the same study and do not provide independent confirmation." }),
      })),
    });
    data.defeaters.push({
      id: results[0] + "-limit", target: { claim: id }, basis: { result: results[0] },
      kind: "undercutting", status: "residual", statement: limit,
    });
  };
}

// NOTABLE. Table 3 gives the treated denominators. The efficacy analysis excluded patients after allocation.
const pancreatic = slice();
pancreatic.cohorts.push(
  { id: "p18-gi-not-safety", trial: "notable-trial", n: 90, description: "NOTABLE, received study antibody or placebo with gemcitabine." },
  { id: "p18-gi-not-fas", trial: "notable-trial", n: 82, containedIn: "p18-gi-not-safety", description: "Full analysis set after confirmation of pancreatic cancer and wild-type KRAS." },
  { id: "p18-gi-not-clear", trial: "notable-trial", containedIn: "p18-gi-not-fas", description: "No previous biliary obstruction." },
);
const notable = report(pancreatic, { ...UNRESECTABLE, phase: ["metastatic-first-line"] }, {
  intervention: ["nimotuzumab", "gemcitabine"], comparator: ["gemcitabine"], comparatorKind: "active",
  regimen: "nimotuzumab-or-placebo-with-gemcitabine-kras-wild-type",
});
notable("overall-survival", "effect", "randomized-comparison",
  ["p18-gi-not-os", "p18-gi-not-os-hr", "p18-gi-not-os-mean", "p18-gi-not-os-1y", "p18-gi-not-os-3y"],
  "In KRAS wild-type pancreatic cancer, median survival was 10.9 months with nimotuzumab plus gemcitabine and 8.5 with placebo plus gemcitabine. The log-rank test was inconclusive (P = 0.08). Average time alive over 75 months was 18.05 versus 11.14 months (P = 0.036).",
  "The curves separated late, so a single hazard ratio is hard to interpret. Recruitment ended after a sample size revision and the analysis excluded some people after allocation.",
  { imprecise: "The confidence interval for the hazard ratio includes no difference." });
notable("progression-free-survival", "effect", "randomized-comparison",
  ["p18-gi-not-pfs", "p18-gi-not-pfs-hr", "p18-gi-not-pfs-mean"],
  "Median time without progression was 4.2 months with added nimotuzumab and 3.6 months with placebo (hazard ratio 0.60). Over 31 months the corresponding means were 8.08 and 4.76 months.",
  "This was a secondary outcome in a small trial restricted to KRAS wild-type tumours.");
notable("objective-response", "rate", "rate-description", ["p18-gi-not-orr"],
  "Investigators recorded a response in 7.3% with added nimotuzumab and 9.8% with placebo.",
  "Few tumours responded and the estimates have wide confidence intervals.");
const obstruction = "This test compares treatments within a small subgroup. No interaction test establishes a different effect by obstruction history.";
notable("overall-survival", "effect", "randomized-subgroup", ["p18-gi-not-clear-os", "p18-gi-not-clear-os-hr"],
  "Without previous biliary obstruction, median survival was 11.9 months with added nimotuzumab and 8.4 with placebo (hazard ratio 0.54, P = 0.035).", obstruction);
notable("progression-free-survival", "effect", "randomized-subgroup", ["p18-gi-not-clear-pfs", "p18-gi-not-clear-pfs-hr"],
  "Without previous biliary obstruction, median time without progression was 5.5 months with added nimotuzumab and 3.4 with placebo (hazard ratio 0.5, P = 0.035).", obstruction);
notable("adverse-event", "safety", "rate-description", ["p18-gi-not-adr", "p18-gi-not-serious", "p18-gi-not-fatal"],
  "Drug reactions affected 31 of 45 people with added nimotuzumab and 29 of 45 with placebo. Serious reactions affected 1 and 2, respectively. The table lists 1 death from a reaction with placebo, although the text reports no grade 4 or 5 events.",
  "The discrepancy between the safety table and the text leaves fatal toxicity uncertain.");
notable("treatment-discontinuation", "safety", "rate-description", ["p18-gi-not-reduce", "p18-gi-not-withdraw"],
  "Drug reactions led to dose reduction or discontinuation in 4 of 45 people with added nimotuzumab and 6 of 45 with placebo. The table lists 2 and 1 withdrawals, respectively.",
  "The combined outcome does not separate dose reductions from stopping treatment.");

// CheckMate 040 randomised schedules of the same drugs, with no monotherapy control.
const liver = slice();
liver.cohorts.push(
  { id: "p18-gi-cm-itt", n: 148, description: "CheckMate 040 (NCT01658878), all randomised to nivolumab and ipilimumab schedules." },
  { id: "p18-gi-cm-safety", n: 146, containedIn: "p18-gi-cm-itt", description: "Received at least one dose." },
  { id: "p18-gi-cm-a", n: 50, containedIn: "p18-gi-cm-itt", description: "Assigned to arm A, the higher ipilimumab induction dose." },
  { id: "p18-gi-cm-a-treated", n: 49, containedIn: ["p18-gi-cm-a", "p18-gi-cm-safety"], description: "Treated in arm A." },
  { id: "p18-gi-cm-negative", containedIn: "p18-gi-cm-itt", description: "Neither hepatitis B nor hepatitis C." },
  { id: "p18-gi-cm-hbv", containedIn: "p18-gi-cm-itt", description: "Hepatitis B at baseline." },
  { id: "p18-gi-cm-hcv", containedIn: "p18-gi-cm-itt", description: "Hepatitis C at baseline." },
  { id: "p18-gi-cm-treated-hbv", n: 82, containedIn: ["p18-gi-cm-hbv", "p18-gi-cm-safety"], description: "Treated, with hepatitis B." },
  { id: "p18-gi-cm-treated-hcv", n: 39, containedIn: ["p18-gi-cm-hcv", "p18-gi-cm-safety"], description: "Treated, with hepatitis C." },
);
const dual = ["nivolumab", "ipilimumab"];
const schedules = report(liver, { ...hcc, childPugh: ["a"], performanceStatus: ["0-1"], hccSetting: ["other"] }, {
  intervention: dual, comparator: dual, comparatorKind: "active", regimen: "checkmate-040-dosing-schedules-a-b-c",
});
const doseLimit = "The trial compared dosing schedules and was too small to establish which was best. There was no nivolumab-only control.";
schedules("objective-response", "rate", "rate-description", ["p18-gi-cm-inv", "p18-gi-cm-central", "p18-gi-cm-modified"],
  "With nivolumab and ipilimumab, investigators recorded responses in 32%, 27% and 29% in arms A, B and C. Independent reviewers recorded 32%, 31% and 31% using the same criteria and 34%, 33% and 31% using modified criteria.", doseLimit);
schedules("overall-survival", "rate", "rate-description", ["p18-gi-cm-os", "p18-gi-cm-a-12m", "p18-gi-cm-a-24m"],
  "Median survival was 22.8 months in arm A, 12.5 in arm B and 12.7 in arm C. In arm A, which used the higher ipilimumab induction dose, an estimated 61% were alive at 12 months and 48% at 24 months.", doseLimit);
schedules("overall-survival", "rate", "rate-description", ["p18-gi-cm-negative", "p18-gi-cm-hbv", "p18-gi-cm-hcv"],
  "In arms A, B and C, median survival in months was 22.2, 11.8 and 7.4 without hepatitis B or C, 22.8, 12.1 and 9.6 with hepatitis B, and 14.9, 16.1 and 33.0 with hepatitis C.",
  "Small subgroups and the lack of a reported interaction test preclude choosing a schedule by hepatitis status.", subset);
schedules("overall-survival", "rate", "rate-description", ["p18-gi-cm-by-response"],
  "Across dosing schedules, median survival was not reached in people with a response. It was 14.5 months with stable disease and 8.3 months with progressive disease.",
  "Response was assessed after treatment began. People had to live long enough for a response to be seen, so this comparison cannot establish causation.");
schedules("adverse-event", "safety", "rate-description", ["p18-gi-cm-ae", "p18-gi-cm-severe", "p18-gi-cm-fatal"],
  "Treatment-related events affected 46 of 49 people in arm A, 35 of 49 in B and 38 of 48 in C. Among those stopping either drug, 5, 2 and 1 had grade 3 or 4 events. One person in A died of treatment-related pneumonitis.",
  "The severe event counts refer only to people who stopped a drug. They do not capture all severe events.");
schedules("treatment-discontinuation", "safety", "rate-description", ["p18-gi-cm-stop", "p18-gi-cm-regimen"],
  "Treatment-related events led 9 of 49 people in arm A, 3 of 49 in B and 1 of 48 in C to stop either drug. The report separately gives regimen discontinuation rates for toxicity of 22%, 6% and 2%.",
  "The report gives different definitions for stopping either drug and stopping the regimen. The counts cannot be added.");
schedules("adverse-event", "safety", "rate-description", ["p18-gi-cm-breakthrough-hbv", "p18-gi-cm-breakthrough-hcv"],
  "Across schedules, viral levels rose enough to meet the trial definition of breakthrough in 7 of 82 people with hepatitis B and 4 of 39 with hepatitis C.",
  "A rise in viral levels does not by itself show liver injury or establish the cause.", subset);

// The vaccine paper describes a single-arm study plus external comparisons, despite its catalogue classification.
liver.cohorts.push(
  { id: "p18-gi-vac-treated", n: 45, description: "GPC3 peptide vaccine study (UMIN000002614), all vaccinated." },
  { id: "p18-gi-vac-safety", n: 44, containedIn: "p18-gi-vac-treated", description: "Adequate toxicity follow-up." },
  { id: "p18-gi-vac-eval", n: 41, containedIn: "p18-gi-vac-safety", description: "Efficacy population after excluding protocol violations." },
  { id: "p18-gi-vac-historical", overlapsWith: ["p18-gi-vac-eval"], description: "Efficacy population and historical surgical controls." },
  { id: "p18-gi-vac-concurrent", overlapsWith: ["p18-gi-vac-eval", "p18-gi-vac-historical"], description: "Vaccinated surgical subset and contemporaneous surgery-only controls." },
  { id: "p18-gi-vac-positive", containedIn: "p18-gi-vac-concurrent", description: "Primary tumours staining positive for GPC3." },
);
const vaccine = [{ kind: "strategy" as const, id: "adjuvant-gpc3-peptide-vaccination" }];
const postLocal: Situation = { ...hcc, childPugh: ["a"], performanceStatus: ["0-1"] };
const vac = report(liver, postLocal, { intervention: vaccine, comparator: [], comparatorKind: "none" });
const controls = report(liver, postLocal, {
  intervention: vaccine, comparator: [{ kind: "procedure", id: "resection" }], comparatorKind: "active",
  regimen: "vaccination-after-local-treatment-versus-surgery-alone",
});
vac("time-to-recurrence", "rate", "single-arm", ["p18-gi-vac-main-1y", "p18-gi-vac-main-2y"],
  "After surgery or ablation and vaccination, recurrence was 24.4% at 1 year and 53.7% at 2 years. The trial missed its prespecified targets.",
  "The tests compare the observed recurrence rates with expected rates. The clock starts at local treatment, before vaccination.");
vac("time-to-recurrence", "rate", "single-arm", ["p18-gi-vac-recurrence"],
  "Cancer returned in 31 of 41 people during a median follow-up of 40.4 months.",
  "The paper labels a median as overall survival even though the plotted survival curve never reaches the halfway point. The conflicting median is excluded.");
controls("overall-survival", "rate", "observational-comparison", ["p18-gi-vac-os"],
  "The authors found no longer overall survival with vaccination after surgery than with surgery alone.",
  "The comparison used selected controls and cannot establish equivalent outcomes.");
controls("recurrence-free-survival", "rate", "observational-comparison", ["p18-gi-vac-rfs"],
  "The authors found no longer recurrence-free survival with vaccination after surgery than with surgery alone.",
  "The comparison was nonrandomised and the text gives no effect size for this outcome.");
vac("adverse-event", "safety", "single-arm", ["p18-gi-vac-severe", "p18-gi-vac-grade-four", "p18-gi-vac-fever", "p18-gi-vac-site"],
  "Among 44 vaccine recipients with safety follow-up, 8 had grade 3 events and none had grade 4 events. All 44 had an injection site reaction and 6 had fever.",
  "The investigators considered the severe laboratory abnormalities unlikely to be due to vaccination. Follow-up for toxicity was incomplete for one recipient.");
controls("time-to-recurrence", "rate", "observational-comparison", ["p18-gi-vac-history-1y", "p18-gi-vac-history-2y"],
  "Recurrence after vaccination versus historical surgery controls was 24.4% versus 42.5% at 1 year and 53.7% versus 66.2% at 2 years.",
  "The groups differed at baseline and came from different periods. Some vaccine recipients had ablation instead of surgery.");
controls("time-to-recurrence", "rate", "observational-comparison", ["p18-gi-vac-surgery-1y", "p18-gi-vac-surgery-2y"],
  "In the concurrent surgical comparison, recurrence with and without vaccination was 28.6% versus 39.4% at 1 year and 54.3% versus 54.5% at 2 years.",
  "The study selected controls from the same period without random assignment. Differences may reflect patient selection.");
controls("time-to-recurrence", "rate", "observational-comparison", ["p18-gi-vac-positive-1y", "p18-gi-vac-positive-2y"],
  "For tumours staining positive for GPC3, recurrence with and without vaccination was 24% versus 52.4% at 1 year (P = 0.047) and 48% versus 61.9% at 2 years (P = 0.387).",
  "This small nonrandomised comparison depended on available tissue. Neither test asks whether vaccination works differently by staining status.", subset);

// NEONIPIGA. Table 5 percentages run down the columns. Use the printed cell and row counts.
const gastric = slice();
gastric.cohorts.push(
  { id: "p18-gi-neo-pp", n: 31, containedIn: "gge-neo", overlapsWith: ["gge-neo-surgery"], description: "Eligible patients followed for progression or death." },
  { id: "p18-gi-neo-adj", n: 23, containedIn: "gge-neo-surgery", description: "Started nivolumab after resection." },
  { id: "p18-gi-neo-low", n: 10, containedIn: "gge-neo-surgery", description: "PD-L1 CPS below 5." },
  { id: "p18-gi-neo-high", n: 12, containedIn: "gge-neo-surgery", description: "PD-L1 CPS at least 5." },
  { id: "p18-gi-neo-missing", n: 7, containedIn: "gge-neo-surgery", description: "Unknown CPS." },
  { id: "p18-gi-neo-lynch", n: 7, containedIn: "gge-neo-surgery", description: "Lynch syndrome." },
  { id: "p18-gi-neo-sporadic", n: 11, containedIn: "gge-neo-surgery", description: "Sporadic cancer." },
  { id: "p18-gi-neo-unknown", n: 11, containedIn: "gge-neo-surgery", description: "Unknown Lynch syndrome status." },
);
const neo = report(gastric, deficient, { ...arms.neo, comparatorKind: "none" });
const cps = report(gastric, deficient, { ...arms.neo, comparatorKind: "none", assay: "PD-L1 IHC QR1 (Diagomics), pretreatment biopsy CPS" });
const adjuvant = report(gastric, { ...deficient, phase: ["adjuvant-after-primary-surgery"] }, {
  intervention: ["nivolumab"], comparator: [], comparatorKind: "none", regimen: "postoperative-nivolumab-after-neoadjuvant-dual-immunotherapy",
});
neo("adverse-event", "safety", "single-arm", ["p18-gi-neo-grade", "p18-gi-neo-bowel", "p18-gi-neo-liver"],
  "Before surgery, 6 of 32 people had grade 3 or 4 treatment-related events on nivolumab and ipilimumab. These included bowel inflammation in 2 and hepatitis in 2.",
  "Small numbers limit estimates of individual side effects and the categories can overlap.");
neo("treatment-discontinuation", "safety", "single-arm", ["p18-gi-neo-stop"],
  "Severe treatment-related events led 5 of 32 people to stop immunotherapy before surgery.",
  "This counts early stopping during preoperative therapy only.");
neo("adverse-event", "safety", "single-arm", ["p18-gi-neo-complications", "p18-gi-neo-death"],
  "Of 29 people who had surgery, 16 experienced complications within 90 days. One died from a cardiovascular event within 3 days of surgery.",
  "Investigators did not attribute the death to immunotherapy. The study could not separate the effects of surgery and prior treatment on complications.");
adjuvant("treatment-discontinuation", "safety", "single-arm", ["p18-gi-neo-adj"],
  "Of 23 people starting nivolumab after surgery, 5 stopped because of treatment-related events.",
  "Only selected people started postoperative therapy and some were still receiving it at the data cutoff.");
neo("event-free-survival", "rate", "single-arm", ["p18-gi-neo-efs"],
  "At data cutoff, 30 of 31 eligible people were alive without recurrence or progression. Median follow-up in the trial was 14.9 months.",
  "The analysis excluded a participant with metastatic disease at entry. This is a count at data cutoff, with different follow-up times.");
const regressionLimit = "The grading describes the primary tumour alone. Small groups, missing results and the absence of a control arm preclude testing whether the marker predicts treatment benefit.";
cps("pathologic-complete-response", "rate", "single-arm", ["p18-gi-neo-low", "p18-gi-neo-high", "p18-gi-neo-missing"],
  "Central review found complete regression of the primary tumour in 6 of 10 resections with CPS below 5, 7 of 12 with CPS at least 5 and 4 of 7 with unknown CPS.", regressionLimit, subset);
neo("pathologic-complete-response", "rate", "single-arm", ["p18-gi-neo-lynch", "p18-gi-neo-sporadic", "p18-gi-neo-unknown"],
  "Central review found complete primary tumour regression in 5 of 7 people with Lynch syndrome, 4 of 11 with sporadic cancer and 8 of 11 with unknown status.", regressionLimit, subset);

export const pool18GiBackfill: Record<string, SliceAddition> = {
  "pancreatic-first": pancreatic,
  "hcc-treatment": liver,
  "gastric-gej-treatment": gastric,
};
