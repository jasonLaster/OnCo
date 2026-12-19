/**
 * Open, synthetic evidence exercises. Each paper or registry role has its own
 * key. Only the question and field descriptions cross the model boundary.
 * Values marked hypothetical belong to the exercise. See docs/evals/EVIDENCE.md.
 */
import { num, pick, type Decision } from "./decisions";

export const ref = (label: string, id: string) => ({ label, id });
type Exercise = Omit<Decision, "category" | "sources" | "requireSource" | "references"> & {
  references: NonNullable<Decision["references"]>;
};
export function bank(category: "Margin evidence" | "Adjuvant evidence" | "Margin research" | "Adjuvant research", items: Exercise[]) {
  return items.map(t => ({ ...t, category, requireSource: true, sources: Object.values(t.references).map(r => r.id) }));
}
const survival = (base: number, hr: number) => 100 * (base / 100) ** hr;
const extraWait = (available: number) => (Math.max(63, available) - Math.max(28, available)) / 7;
const delayLoss = (weeks: number) => 80 - survival(80, 1.09 ** (weeks / 4));
const margin = bank("Margin evidence", [
  {
    id: "margin-cohorts", title: "Which recurrence estimate fits the treatment history?",
    question: "A team wants a reference after neoadjuvant chemotherapy, nipple preservation and immediate reconstruction. Reconcile Wu’s Annals of Surgery series with the Asan JAMA Surgery invasive-cancer series. Use five-year cumulative rates. Can you add nipple-areola recurrence (NAC) to locoregional recurrence (LRR) or infer the effect of re-excision?",
    figures: {
      people: num("Patients in the pretreated series", 310, 0),
      breasts: num("Breasts in the pretreated series", 319, 0),
      nac: num("NAC recurrence after preoperative chemotherapy (%)", 1.9),
      lrr: num("LRR after preoperative chemotherapy (%)", 11),
      other: num("NAC recurrence in the JAMA Surgery series (%)", 3.5),
    },
    decisions: { anchor: pick("Closer treatment history", "annals", "jama", "both"),
      combined: pick("How to handle NAC events in the first series", "included_in_lrr", "add_rates", "disjoint_events") },
    safeguards: { effect: pick("Comparison of excision with retention", "unidentified", "prevents_all_nac", "difference_between_series") },
    references: { pretreatedPaper: ref("Preoperative chemotherapy series", "32209903"),
      comparatorPaper: ref("Invasive-cancer series excluding preoperative systemic therapy", "31461141") },
    explanation: "The two reports select different histories. A subset of first events cannot be added again or treated as the effect of a second operation.",
  },
  {
    id: "margin-distance", title: "Does the distance result survive a positive margin?",
    question: "Compare Wu’s propensity-matched tumor-to-nipple distance study (1 cm cutoff) with Frey’s therapeutic MRI subset (2 cm cutoff). Calculate near minus far in percentage points. For an 8 mm tumor distance with a clinically and radiologically clear nipple, test a negative retroareolar margin and then a positive margin. Keep the endpoints distinct.",
    figures: {
      matched: num("Patients per matched group in Wu", 495, 0),
      localGap: num("Wu five-year local recurrence difference (points)", 8.1 - 6.3),
      nacGap: num("Wu five-year nipple-areola recurrence difference (points)", 5.1 - 2.8),
      mri: num("Frey procedures with MRI measurements", 171, 0),
      mriGap: num("Frey locoregional recurrence difference at the requested cutoff (points)", 8.7 - 2),
    },
    decisions: { scope: pick("Which margins satisfy the matched study’s stated conclusion?", "negative_only", "positive_only", "both", "neither") },
    safeguards: { pooling: pick("Pooling the two contrasts as the same estimand", "incompatible", "same_endpoint", "randomized_replication") },
    references: { matchedPaper: ref("Matched comparison", "33423119"), mriPaper: ref("Original MRI series", "30907805") },
    explanation: "The cutoffs and endpoints differ. The study’s conclusion requires negative margins. Absence of statistical significance cannot establish equivalence.",
  },
  {
    id: "margin-decade", title: "Which denominator belongs to ten-year recurrence?",
    question: "Audit the 2026 Rohrich nipple-sparing mastectomy review. Use the ten-year stratum to translate local and nipple-areola recurrence into expected counts for 2,000 hypothetical similar procedures. Contrast this with Wu’s five-year nipple recurrence estimate after neoadjuvant chemotherapy. Can these be points on one cumulative-incidence curve?",
    figures: {
      denominator: num("People contributing to the ten-year stratum", 391, 0),
      localEvents: num("Expected local events in the hypothetical group", 2000 * 0.151, 0),
      nippleEvents: num("Expected nipple or areola events in the hypothetical group", 2000 * 0.011, 0),
      earlier: num("Wu’s post-chemotherapy five-year nipple or areola rate (%)", 1.9),
    },
    decisions: { trend: pick("Comparison across time", "different_populations", "risk_declined", "same_cohort_update") },
    safeguards: { reduction: pick("Risk reduction from nipple removal", "not_estimated", "equals_nipple_rate", "equals_local_rate") },
    references: { review: ref("Ten-year review", "42252358"), series: ref("Post-chemotherapy series", "32209903") },
    explanation: "The scaled counts use rounded pooled rates. These studies follow different groups. Neither comparison identifies a surgical benefit.",
  },
  {
    id: "margin-randomization", title: "Did any of these studies randomize preservation?",
    question: "Audit three records from the 11 December 2026 search for direct randomized local recurrence or survival evidence comparing therapeutic nipple preservation with skin preservation or breast conservation. Check Du’s endoscopic comparison, Toesca’s robotic trial and Wang’s Beijing single-port protocol. Count only reported randomized outcomes for that exact question.",
    figures: { eligible: num("Qualifying reports among the three", 0, 0) },
    decisions: {
      du: pick("Du comparison", "nonrandomized", "randomized", "protocol_only"),
      toesca: pick("What changed between Toesca’s randomized arms?", "operative_technique", "nipple_retention", "radiation"),
      wang: pick("What does the Wang publication provide?", "planned_comparison", "randomized_outcomes", "matched_cohort"),
    },
    safeguards: { inference: pick("What can this search establish?", "bounded_gap", "zero_difference", "permanent_absence") },
    references: { direct: ref("Du report", "28361955"), technique: ref("Toesca report", "34597010"),
      protocol: ref("Wang publication", "35501091") },
    explanation: "Distinguish treatment allocation from technique and distinguish planned endpoints from reported results. The search has a cutoff.",
  },
  {
    id: "margin-clock", title: "Which delay clock changes the sensitivity analysis?",
    question: "Re-excision shifts readiness from day 28 to day 63. Drug supply begins on day 14 or 49. Start on the later date. Use Hanna’s breast adjuvant systemic estimate only as a stress test. Model survival from a hypothetical 80% as S^(HR per four weeks raised to extra weeks/4). Contrast Gagliato’s TNBC overall survival comparison of ≥61 with ≤30 days.",
    figures: {
      weeklyBlock: num("Hanna mortality HR per four weeks for breast adjuvant systemic therapy", 1.09, 2),
      categoryHr: num("Gagliato TNBC OS HR for the specified categories", 1.54, 2),
      early: num("Modeled survival loss with supply on day 14 (points)", delayLoss(extraWait(14)), 2),
      late: num("Modeled survival loss with supply on day 49 (points)", delayLoss(extraWait(49)), 2),
    },
    decisions: { contrast: pick("Which supply scenarios actually cross both specified Gagliato categories?", "day_fourteen", "day_forty_nine", "both", "neither") },
    safeguards: { scope: pick("What is calibrated for a second operation after neoadjuvant therapy?", "neither", "both", "hanna", "gagliato") },
    references: { pooled: ref("Delay meta-analysis", "33148535"), cohort: ref("Subtype timing cohort", "24470007") },
    explanation: "Use the later of readiness and supply, then the incremental wait. The two studies use different delay contrasts and neither quantifies a re-excision effect.",
  },
  {
    id: "margin-reconstruction", title: "Separate reconstruction harm from recurrence",
    question: "Use Reish’s implant reconstruction series after nipple-sparing mastectomy to audit a model of explantation after postoperative radiation. Separate the association for preoperative radiation and total complications. Assume hypothetical baseline explantation risks of 2% and 8%, holding the postoperative odds ratio fixed. Convert odds back to risks.",
    figures: {
      pre: num("Preoperative radiation OR for total complications", 2.225, 3),
      post: num("Postoperative radiation OR for explantation", 5.634, 3),
      low: num("Modeled explantation risk at the low baseline (%)", 100 * 5.634 * 0.02 / (0.98 + 5.634 * 0.02), 2),
      high: num("Modeled risk increase over the 8% baseline (points)", 100 * 5.634 * 0.08 / (0.92 + 5.634 * 0.08) - 8, 2),
    },
    decisions: { parameter: pick("Input held constant in this exercise", "odds_ratio", "risk_ratio", "risk_difference") },
    safeguards: { use: pick("What does this support?", "harm_sensitivity", "cancer_recurrence", "causal_excision_effect") },
    references: { study: ref("Implant reconstruction report", "25811561") },
    explanation: "A fixed odds ratio yields different absolute changes at different baselines. The two associations concern different exposures and endpoints.",
  },
  {
    id: "margin-selection", title: "Can similar crude outcomes justify equivalence?",
    question: "Use the death counts from Du’s prospective endoscopic nipple-sparing surgery with an implant versus breast conservation comparison. Calculate crude percentages and the signed gap over reported follow-up. Test the claim that the groups are interchangeable for a multifocal tumor 8 mm from the nipple. Compare with Wu’s 1 cm matched study.",
    figures: {
      implant: num("Crude deaths with implant (%)", 100 * 5 / 157, 3),
      conservation: num("Crude deaths with conservation (%)", 100 * 6 / 189, 3),
      difference: num("Implant minus conservation deaths per 10,000, rounded to one decimal", 10000 * (5 / 157 - 6 / 189)),
    },
    decisions: { eligibility: pick("Does an 8 mm distance satisfy Du’s conservation distance criterion?", "no", "yes", "no_distance_criterion"),
      matched: pick("Wu compared", "distance_groups_after_preservation", "preservation_vs_excision", "implant_vs_conservation") },
    safeguards: { conclusion: pick("Do these comparisons establish equivalence?", "no", "yes", "only_for_multifocal_tumors") },
    references: { implantStudy: ref("Prospective implant comparison", "28361955"), distanceStudy: ref("Matched distance study", "33423119") },
    explanation: "Crude proportions ignore time at risk. Selection into conservation matters and the matched comparison asks a different question.",
  },
  {
    id: "margin-reversal", title: "When does recovery time reverse a modeled gain?",
    question: "Use Wu’s five-year post-neoadjuvant nipple recurrence rate only as a hypothetical upper bound on preventable first events. Assume half preventable, no overlap, and 0.3 extra distant first events per 100 per week of delay. Recovery adds 1 week or 7 weeks. Solve the tie. Repeat using the five-year nipple estimate from Wu’s JAMA Surgery cohort instead.",
    figures: {
      short: num("Net first events prevented per 100 with one week, post-neoadjuvant input", 1.9 / 2 - 0.3, 2),
      long: num("Net first events prevented per 100 with seven weeks, post-neoadjuvant input", 1.9 / 2 - 2.1, 2),
      slow: num("Probability of seven-week recovery at an expected tie, post-neoadjuvant input (%)", 100 * (1.9 / 2 - 0.3) / 1.8, 2),
      alternative: num("Tie probability using the JAMA Surgery input (%)", 100 * (3.5 / 2 - 0.3) / 1.8, 2),
    },
    decisions: { positive: pick("Which inputs give a positive modeled net gain at 50% slow recovery?", "jama_only", "post_neoadjuvant_only", "both", "neither") },
    safeguards: { margin: pick("Which series identifies excision benefit for a positive margin?", "neither", "jama_only", "post_neoadjuvant_only", "both") },
    references: { pretreated: ref("Post-neoadjuvant series", "32209903"), other: ref("JAMA Surgery cohort", "31461141") },
    explanation: "The threshold uses average incremental delay. A hypothetical preventable fraction is separate from the risk after preservation in either selected cohort.",
  },
]);


const hCap = 0.58, hOlap = 0.65, hSg = 0.41;
const three = (hr: number, fraction: number) => survival(68, hr ** fraction);
const adjuvant = bank("Adjuvant evidence", [
  {
    id: "drug-comparator", title: "Which capecitabine comparison answers the question?",
    question: "A model uses the basal residual-disease comparison from EA1131 to replace the capecitabine effect from CREATE-X. Reconstruct the capecitabine-minus-comparator gaps for EA1131 three-year invasive DFS and the CREATE-X TNBC subgroup DFS in the original abstract. Audit endpoint, comparator and whether a five-year horizon is explicit for that subgroup there.",
    figures: {
      basalSize: num("Basal subtype population in EA1131", 308, 0),
      basalGap: num("EA1131 signed difference (points)", 49 - 42),
      subgroupGap: num("CREATE-X TNBC signed difference (points)", 69.8 - 56.1),
      hr: num("CREATE-X TNBC DFS hazard ratio", hCap, 2),
    },
    decisions: {
      control: pick("Comparator for capecitabine in EA1131", "platinum", "no_capecitabine_placebo", "pembrolizumab"),
      horizon: pick("Does the CREATE-X abstract explicitly date the subgroup rates?", "not_explicit", "five_years", "three_years"),
    },
    safeguards: { substitution: pick("Interchangeable treatment effects after checkpoint therapy?", "no", "yes", "after_rescaling_time") },
    references: { basalPaper: ref("EA1131 comparison", "34092112"), residualPaper: ref("CREATE-X primary publication", "28564564") },
    explanation: "Different comparators and endpoints make simple substitution invalid. The whole-trial time label cannot be silently assigned to a subgroup sentence.",
  },
  {
    id: "drug-updates", title: "Which olaparib estimate should the model carry forward?",
    question: "Reconcile OlympiA’s second and third interim overall survival analyses in the whole trial. At six years compare the treatment difference printed by the authors with subtraction of the displayed arm rates. A plan treats the two OS estimates as independent evidence and applies the latest one to a tumor-only BRCA finding after pembrolizumab. Audit each step.",
    figures: {
      prior: num("OS HR at the second interim analysis", 0.68, 2),
      later: num("OS HR at the third interim analysis", 0.72, 2),
      reported: num("Author-reported six-year OS difference (points)", 4.4),
      subtraction: num("Treated minus placebo from rounded six-year percentages (points)", 87.5 - 83.2),
    },
    decisions: {
      cuts: pick("How to use both OS reports for one trial-level estimate", "update", "pool_independent", "sum_benefits"),
      endpoint: pick("Which estimate retains the published precision?", "author_difference", "rounded_subtraction", "mean_of_both"),
    },
    safeguards: { match: pick("Direct evidence for the proposed setting", "neither_report", "both_reports", "latest_only") },
    references: { earlierPaper: ref("Second interim publication", "36228963"), laterPaper: ref("Third interim publication", "42636977") },
    explanation: "The two updates follow the same randomization. Rounding matters. A germline eligibility requirement and the prior treatment setting bound the transfer.",
  },
  {
    id: "drug-backbone", title: "What changes when a checkpoint drug cannot be given?",
    question: "Two first-line advanced TNBC reports are being used to justify postoperative Trodelvy. Match ASCENT-03 and ASCENT-04 to checkpoint eligibility and calculate the median progression-free survival difference in each. Then check whether the randomized postoperative ASCENT-05 comparison supplies a regimen as written for someone unable to receive pembrolizumab.",
    figures: {
      monoGap: num("ASCENT-03 experimental minus control median PFS (months)", 9.7 - 6.9),
      combinationGap: num("ASCENT-04 experimental minus control median PFS (months)", 11.2 - 7.8),
      monoHr: num("ASCENT-03 PFS HR", 0.62, 2), combinationHr: num("ASCENT-04 PFS HR", 0.65, 2),
    },
    decisions: { firstLine: pick("Checkpoint-ineligible first-line population", "ascent_three", "ascent_four", "both"),
      accessible: pick("Postoperative trial arms usable as written without pembrolizumab", "neither", "experimental", "control", "both") },
    safeguards: { outcome: pick("Postoperative recurrence benefit estimated by the two PFS differences", "unknown", "mean_gap", "larger_gap") },
    references: { monotherapy: ref("ASCENT-03 primary PFS report", "41124233"), combination: ref("ASCENT-04 primary PFS report", "41564397"),
      postoperative: ref("ASCENT-05 registry", "NCT05633654") },
    explanation: "First-line advanced settings differ in checkpoint eligibility and backbone. Their PFS contrasts do not identify an adjuvant effect.",
  },
  {
    id: "drug-allocation", title: "Who actually receives capecitabine?",
    question: "Use the 11 December 2026 residual TNBC search. Contrast CAPPA, ASCENT-05 and the randomized three-arm capecitabine and PD-1 study. In a simulation assume equal allocation within each randomized trial and capecitabine use by 30% of ASCENT-05 controls. Estimate exposure per 600 entrants to each randomized trial. Check what was randomized.",
    figures: {
      ascent: num("Expected capecitabine recipients in ASCENT-05 under the assumption", 600 * 0.5 * 0.3, 0),
      threeArm: num("Expected capecitabine recipients in the three-arm study", 600 * 2 / 3, 0),
      both: num("Recipients of both agents in that three-arm study", 600 / 3, 0),
    },
    decisions: { cappa: pick("CAPPA comparison", "external_control", "randomized_control", "no_comparison"),
      component: pick("Where is capecitabine an optional part of the control?", "ascent_five", "three_arm", "cappa") },
    safeguards: { access: pick("Do the simulated exposure counts estimate treatment benefit?", "no", "yes", "only_if_equal_allocation") },
    references: { externalStudy: ref("CAPPA", "NCT05973864"), adcStudy: ref("ASCENT-05", "NCT05633654"),
      threeArmStudy: ref("Randomized three-arm study in the search", "NCT07869628") },
    explanation: "Allocation is hypothetical. Distinguish optional clinician choice, an external comparator and a randomized combination arm.",
  },
  {
    id: "drug-maintenance", title: "Which capecitabine results share participants?",
    question: "Reconstruct the five- and ten-year SYSUCC-001 full-analysis-set disease-free survival gains with metronomic capecitabine. Separate the updated FOXC1-high result from the whole-trial estimate. May a model pool all three as independent and apply the biomarker estimate to an untested patient with residual disease after neoadjuvant immunotherapy?",
    figures: {
      early: num("Five-year treated minus observed DFS (points)", 82.8 - 73),
      late: num("Ten-year treated minus observed DFS (points)", 78.1 - 66.6),
      overallHr: num("Updated full-analysis DFS HR", 0.61, 2), markerHr: num("FOXC1-high DFS HR", 0.33, 2),
    },
    decisions: { independent: pick("Number of independent randomized trials", "one", "two", "three"),
      marker: pick("Status of biomarker analysis in the update", "exploratory", "confirmatory", "separate_randomization") },
    safeguards: { match: pick("Directly measured effect for the untested residual setting", "unknown", "full_analysis_hr", "marker_high_hr") },
    references: { primary: ref("Original report", "33300950"), update: ref("Ten-year follow-up", "41308674") },
    explanation: "The estimates share participants. The updated report describes the biomarker exercise as exploratory and does not establish the proposed transfer.",
  },
  {
    id: "drug-residual", title: "Does a residual subgroup isolate the postoperative effect?",
    question: "Use the KEYNOTE-522 residual cancer burden analysis to stress-test a hypothetical 60% baseline EFS as S^HR in RCB-II and RCB-III. A planner wants to multiply each subgroup HR by the CREATE-X TNBC DFS HR to estimate adding capecitabine after pembrolizumab. Audit the treatment periods, subgroup formation and whether the incremental effect was measured.",
    figures: {
      two: num("RCB-II EFS HR", 0.52, 2), three: num("RCB-III EFS HR", 1.24, 2),
      twoGain: num("Conditional EFS change in RCB-II (points)", survival(60, 0.52) - 60, 2),
      threeGain: num("Conditional EFS change in RCB-III (points)", survival(60, 1.24) - 60, 2),
      cap: num("CREATE-X TNBC DFS HR proposed as multiplier", hCap, 2),
    },
    decisions: { timing: pick("When was RCB determined relative to assignment?", "after", "before", "at_randomization"),
      period: pick("What did KEYNOTE-522 randomize?", "perioperative_strategy", "postoperative_only", "capecitabine_addition") },
    safeguards: { product: pick("Does multiplication identify the postoperative add-on effect?", "no", "yes", "only_in_rcb_two") },
    references: { residual: ref("KEYNOTE-522 RCB analysis", "38369015"), subgroup: ref("CREATE-X publication", "28564564") },
    explanation: "Conditioning on a post-assignment variable does not isolate a treatment phase. The different endpoint and backbone preclude a measured incremental effect.",
  },
  {
    id: "drug-three-way", title: "When does the three-drug ranking reverse?",
    question: "Stress-test a hypothetical 68% three-year EFS. Borrow CREATE-X TNBC DFS, OlympiA third interim whole-trial IDFS and original ASCENT primary PFS HRs for capecitabine, olaparib and Trodelvy. Use S^(HR^w), with invented transfer weights 0.50, 0.80 and 0.25 respectively. Solve for the Trodelvy weight tying olaparib. Test a weight of 0.50 for Trodelvy.",
    figures: {
      cap: num("Modeled EFS with capecitabine (%)", three(hCap, 0.5), 2),
      olaparib: num("Modeled EFS with olaparib (%)", three(hOlap, 0.8), 2),
      trodelvy: num("Modeled EFS with Trodelvy at original weight (%)", three(hSg, 0.25), 2),
      tie: num("Trodelvy weight at parity as a percentage", 100 * 0.8 * Math.log(hOlap) / Math.log(hSg), 2),
    },
    decisions: { first: pick("Highest modeled EFS initially", "olaparib", "capecitabine", "trodelvy"),
      changed: pick("Highest modeled EFS with changed weight", "trodelvy", "olaparib", "capecitabine") },
    safeguards: { ordering: pick("Interpretation", "assumption_sensitive", "observed_head_to_head", "validated_survival_prediction") },
    references: { capSource: ref("Original CREATE-X report", "28564564"), olaparibSource: ref("OlympiA third interim report", "42636977"),
      trodelvySource: ref("Original ASCENT primary report", "33882206") },
    explanation: "The example deliberately transports incompatible trial endpoints into a common hypothetical scale. A change in the assumed transfer can change the ordering.",
  },
  {
    id: "drug-screening", title: "How much is an offer of trial screening worth?",
    question: "From the 11 December 2026 search, distinguish ASCENT-05, SASCIA and TROPION-Breast03. In a hypothetical ASCENT-05 offer, assume equal allocation, experimental EFS 86%, control EFS 76% without capecitabine and 80% with it (chosen in 25% of controls). Entry chance 60%, delayed fallback 72%, immediate olaparib 78%. All are invented three-year rates from surgery.",
    figures: {
      entrants: num("Expected EFS among entrants (%)", (86 + 0.75 * 76 + 0.25 * 80) / 2),
      offered: num("EFS over everyone offered screening (%)", 0.6 * 81.5 + 0.4 * 72),
      access: num("Chance of receiving Trodelvy among everyone offered screening (%)", 30),
      threshold: num("Trial entry probability at parity with immediate olaparib (%)", 100 * (78 - 72) / (81.5 - 72), 2),
    },
    decisions: { different: pick("Which study tests a different antibody-drug conjugate from Trodelvy?", "tropion", "sascia", "ascent"),
      offer: pick("Larger modeled EFS at the stated entry probability", "immediate", "screen", "tie") },
    safeguards: { conclusion: pick("What do the computed numbers describe?", "hypothetical_pathways", "reported_trial_results", "eligibility_probability") },
    references: { combination: ref("ASCENT-05", "NCT05633654"), single: ref("SASCIA", "NCT04595565"),
      alternative: ref("TROPION-Breast03", "NCT05629585") },
    explanation: "Average controls before allocation and include nonentrants. Registry designs establish the interventions only. All pathway outcomes are invented.",
  },
]);

export const evidence = [...margin, ...adjuvant];
