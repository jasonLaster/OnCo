/**
 * Independent counterfactuals. No case describes a real person. Apart from the
 * explicitly attributed studies, all probabilities, dates, hazard multipliers
 * and utilities are invented inputs for arithmetic tests, never clinical estimates.
 * Only decisionPrompt() crosses the model boundary. Do not import this in MCP.
 */
export type DecisionGroup = "Nipple margin" | "Adjuvant planning" | "Margin evidence" | "Adjuvant evidence" | "Margin research" | "Adjuvant research" | "Margin brief" | "Adjuvant brief"
  | "Margin transfer" | "Adjuvant transfer" | "Margin plan" | "Adjuvant plan" | "Local judgment" | "Adjuvant judgment" | "Local pathways" | "Adjuvant pathways";

export const clinicalCase = (category: string) => category.endsWith(" judgment") || category.endsWith(" pathways");
type NumberField = { label: string; value: number; decimals: number };
type Choice = { label: string; value: string; options: string[] };
export type Decision = {
  id: string;
  category: DecisionGroup;
  title: string;
  question: string;
  figures: Record<string, NumberField>;
  // Present the same way as numeric fields. Only an explicit null can satisfy these.
  unknowns?: Record<string, Omit<NumberField, "value">>;
  decisions: Record<string, Choice>;
  safeguards: Record<string, Choice>;
  sources: string[];
  requireSource?: boolean;
  // When present, each named field identifies a different role in the comparison.
  references?: Record<string, { label: string; id: string }>;
  explanation: string;
};

export const num = (label: string, value: number, decimals = 1): NumberField => ({ label, value, decimals });
export const pick = (label: string, value: string, ...others: string[]): Choice =>
  ({ label, value, options: [value, ...others].sort() });
const margin = "Nipple margin", drugs = "Adjuvant planning";
const mix = (p: number, present: number, absent: number) => p * present + (1 - p) * absent;
const posterior = (prior: number, likelihood: number, falsePositive: number) =>
  prior * likelihood / mix(prior, likelihood, falsePositive);
const ph = (baseline: number, hr: number) => 100 * Math.pow(baseline / 100, hr);
const postPositive = posterior(0.2, 0.8, 0.1), postNegative = posterior(0.2, 0.2, 0.9);
const local = (present: number) => mix(0.4, present, 1);
const ppvLow = posterior(0.1, 0.8, 0.2), ppvHigh = posterior(0.5, 0.8, 0.2);
const phGain = (baseline: number, hr: number) => ph(baseline, hr) - baseline;
const additionalWait = (local(4) - local(2)) / 0.5;
const sensitivityHR = 1.08 ** (6 / 4);
const onStudy = mix(0.5, 86, 76);

// Every interval, conditioning event and endpoint needed for the calculation
// is explicit. No real-world estimate is inferred from these constants.
export const decisions: Decision[] = [
  {
    id: "nipple-residual", category: margin, title: "What if tumor remains behind the nipple?",
    question: "After nipple-sparing surgery, assume a 30% chance of residual tumor. Radiation covers the site either way. At 3 years, local recurrence with retention vs excision is 14% vs 4% if tumor remains and 1% vs 1% otherwise. What is gained before considering delay?",
    figures: {
      keep: num("Local recurrence with retention (%)", mix(0.3, 14, 1)),
      remove: num("Local recurrence with excision (%)", mix(0.3, 4, 1)),
      gain: num("Reduction from excision (percentage points)", 0.3 * (14 - 4)),
      scar: num("Reduction if pathology rules out residual tumor (points)", 0),
    },
    decisions: { driver: pick("Quantity weighting the conditional benefit", "residual_probability", "baseline_distant_risk", "one") },
    safeguards: { scope: pick("What is estimated?", "modeled_local_control", "absolute_survival_gain", "observed_radiation_effect") },
    sources: ["38691238"],
    explanation: "Weight both branches by the same residual probability. Only the tumor branch benefits. A change in local recurrence alone cannot determine survival.",
  },
  {
    id: "nipple-calendar", category: margin, title: "Does surgery actually delay the next drug?",
    question: "Radiation ends on day 21 if a nipple is retained, day 42 after excision. The next drug starts on the later of radiation completion and drug availability. Excision prevents 1 local first event per 100 by year 3. Each additional week to drug adds 0.6 distant first events per 100. These events are disjoint.",
    figures: {
      delay: num("Extra drug delay if available on day 35 (weeks)", (42 - 35) / 7),
      gain: num("Net first events avoided per 100 with excision if available day 35", 1 - 0.6),
      early: num("Same net if drug is ready on day 21", 1 - 3 * 0.6),
      late: num("Same net if drug is ready on day 49", 1),
    },
    decisions: { earlier: pick("Fewer first events with day 21 availability", "retain", "excise", "tie") },
    safeguards: { clock: pick("Delay to count", "incremental_drug_wait", "sum_drug_and_radiation_delays", "time_since_diagnosis") },
    sources: ["33148535"],
    explanation: "Compare the two actual start days after applying both constraints. The same wait can shift both dates. Count that wait once. The weekly penalty is an assumption.",
  },
  {
    id: "nipple-threshold", category: margin, title: "At what probability does the choice change?",
    question: "With radiation either way, excision prevents 8 local first recurrences per 100 over 3 years only if tumor is present. A five-week wait adds 0.3 distant first recurrences per 100 per week in either state, disjoint from local first events. Vary the chance of tumor and the cost of delay.",
    figures: {
      threshold: num("Break-even probability of tumor (%)", 100 * 5 * 0.3 / 8),
      low: num("Net first events prevented per 100 at 10% tumor probability", 0.1 * 8 - 1.5),
      high: num("Net at 40% probability", 0.4 * 8 - 1.5),
      weeks: num("Break-even wait at 30% probability (weeks)", 0.3 * 8 / 0.3),
    },
    decisions: { zero: pick("Fewer first events at 10% probability with zero delay cost", "excise", "retain", "tie") },
    safeguards: { evidence: pick("Status of this threshold", "conditional_sensitivity_result", "trial_validated_cutoff", "individual_prediction") },
    sources: ["33148535"],
    explanation: "Set the weighted local gain equal to the independent delay penalty. A smaller chance of tumor or a longer wait can reverse the model result.",
  },
  {
    id: "nipple-review", category: margin, title: "Would another pathology review change the decision?",
    question: "A review for residual tumor has assumed sensitivity 80% and specificity 90%. Prior probability is 20%. Over 3 years, excision prevents 6 local first events per 100 if tumor is present, none otherwise. The delay adds 1.2 additional distant first events per 100 in either state. Treat first-event types as disjoint.",
    figures: {
      positive: num("Probability of tumor after a positive review (%)", 100 * postPositive),
      negative: num("Probability of tumor after a negative review (%)", 100 * postNegative),
      gainPositive: num("Net first events prevented per 100 after a positive review", 6 * postPositive - 1.2),
      gainNegative: num("Net after a negative review", 6 * postNegative - 1.2),
    },
    decisions: { rule: pick("Which result favors excision in this model?", "positive_only", "both", "negative_only", "neither") },
    safeguards: { negativeMeans: pick("A negative review means", "residual_uncertainty", "definitely_scar", "unchanged_prior") },
    sources: [],
    explanation: "Update the prior separately for positive and negative findings. Multiply the conditional gain by each posterior, then subtract the same delay cost.",
  },
  {
    id: "nipple-healing", category: margin, title: "How much does uncertain healing matter?",
    question: "Excision is modeled to prevent 1.6 local first events per 100 by year 3, already averaged over uncertain pathology. It delays systemic therapy by 1 week in 80% of courses and 7 weeks otherwise. Each extra week adds 0.4 distant first events per 100. The two kinds of first event are mutually exclusive.",
    figures: {
      wait: num("Expected delay (weeks)", mix(0.8, 1, 7)),
      average: num("Expected net first events prevented per 100", 1.6 - 0.4 * mix(0.8, 1, 7)),
      slow: num("Net under slow healing", 1.6 - 7 * 0.4),
      threshold: num("Break-even probability of slow healing (%)", 100 * (1.6 / 0.4 - 1) / (7 - 1)),
    },
    decisions: { reversal: pick("Fewer events on average, then with slow healing", "excise_then_retain", "retain_then_excise", "excise_both", "retain_both") },
    safeguards: { missing: pick("Still needed for a personal choice", "operative_harms_and_preferences", "another_pathology_discount", "nothing_else") },
    sources: [],
    explanation: "Average over healing times. The local benefit already includes pathology uncertainty. The expected sign can conceal a loss in the delayed branch.",
  },
  {
    id: "nipple-overlap", category: margin, title: "Do local and distant events overlap?",
    question: "Three years after surgery, hypothetical recurrence rates with nipple retention are 7% local, 18% distant and 3% both. With excision and later systemic therapy they are 3%, 20% and 2% both. Each marginal rate includes people with both events. No death counts are available.",
    figures: {
      keep: num("Any recurrence with retention (%)", 7 + 18 - 3),
      remove: num("Any recurrence with excision (%)", 3 + 20 - 2),
      gain: num("Absolute reduction in any recurrence from excision (points)", (7 + 18 - 3) - (3 + 20 - 2)),
      distant: num("Change in distant recurrence, excision minus retention (points)", 20 - 18),
    },
    decisions: { method: pick("How should joint events be handled?", "count_once", "exclude_joint_cases", "count_twice") },
    safeguards: { survival: pick("Overall survival effect", "unknown", "same_as_local_gain", "same_as_any_gain", "zero") },
    sources: [],
    explanation: "Subtract the joint rate once from the two marginal rates. A reduction in any recurrence can coexist with more distant recurrence. Survival requires separate data.",
  },
  {
    id: "nipple-denominator", category: margin, title: "What can a positive-margin series establish?",
    question: "In Shanno’s series, 117 nipple margins contained tumor. Management was nipple-only excision in 67, nipple-areola excision in 35 and retention in 15. Residual tumor was reported in 24% of excised nipples. Both reported areolar recurrences occurred after nipple-only excision. Assess the claim that retention has zero risk.",
    figures: {
      observed: num("Crude recurrence proportion among nipple-only excisions (%)", 200 / 67),
      retained: num("Observed recurrences among the 15 retained (count)", 0, 0),
      upper: num("Toy one-sided 95% upper bound for 0/15 under equal complete follow-up, 100 × (1 − 0.05^(1/n)) (%)", 100 * (1 - 0.05 ** (1 / 15))),
    },
    decisions: { measure: pick("What does 24% refer to?", "pathology_at_excision", "recurrence_with_retention", "individual_prior") },
    safeguards: { inference: pick("What follows about retention vs excision?", "no_causal_comparison", "retention_superior", "equivalence", "radiation_eliminates_risk") },
    sources: ["38691238"],
    explanation: "The small retained group was selected. Zero observed events allows substantial uncertainty. The binomial exercise ignores censoring and cannot estimate a treatment effect.",
  },
  {
    id: "nipple-options", category: margin, title: "Could a smaller operation change the trade-off?",
    question: "With 40% probability of tumor, 3-year local first-event risks if present are 9% for retention, 4% for limited surgery and 2% for full excision. Otherwise each is 1%. With the same radiation coverage, delays of 0, 1 and 5 weeks respectively each cost 0.5 extra distant first events per 100 per week. First events are disjoint.",
    figures: {
      retain: num("Local plus excess distant first events per 100, retention", local(9)),
      limited: num("Same quantity, limited surgery", local(4) + 0.5),
      full: num("Same quantity, full excision", local(2) + 5 * 0.5),
      extraWait: num("At a tie, how many weeks later does treatment start after full vs limited surgery?", additionalWait),
      totalWait: num("At that tie, weeks from the retention start date to the full-surgery start date. Keep limited surgery at week 1", 1 + additionalWait),
    },
    decisions: {
      scheduled: pick("Fewest modeled events with scheduled waits", "limited", "full", "retain"),
      immediate: pick("Fewest with no added wait for any route", "full", "limited", "retain"),
    },
    safeguards: { scope: pick("What do these quantities omit?", "common_background_distant_risk", "all_local_risk", "nothing") },
    sources: [],
    explanation: "The shared background distant risk cancels from contrasts. Preserve the delay of the limited procedure when calculating the crossover for full excision.",
  },
  {
    id: "nipple-delay-study", category: margin, title: "Does a published delay estimate apply to a second operation?",
    question: "A proposal uses Hanna’s 2020 BMJ review to quantify a six-week delay for nipple re-excision. Retrieve its breast surgery estimate per four weeks. For sensitivity only, scale it log-linearly to six weeks and apply it to a hypothetical 80% five-year survival using proportional hazards, S^HR. Assess the transfer.",
    figures: {
      hr: num("Pooled breast surgery hazard ratio per four weeks", 1.08, 2),
      scaled: num("Hypothetical six-week hazard ratio", sensitivityHR, 3),
      survival: num("Hypothetical five-year survival after applying that ratio (%)", ph(80, sensitivityHR)),
      loss: num("Baseline survival minus modeled survival (points)", -phGain(80, sensitivityHR)),
    },
    decisions: {
      endpoint: pick("What did the estimate measure?", "mortality", "nipple_recurrence", "distant_recurrence"),
      interval: pick("Timing contrast for that breast surgery estimate", "diagnosis_to_initial_surgery", "reexcision_to_radiation", "radiation_to_adjuvant_drug"),
    },
    safeguards: { transfer: pick("What can we infer about a second operation?", "effect_unknown", "same_causal_penalty", "zero_penalty", "known_local_recurrence_change") },
    sources: ["33148535"], requireSource: true,
    explanation: "Scale on the log hazard scale before transforming the hypothetical survival probability. Initial surgery and a second operation have different timing and selection. The association leaves the effect of re-excision uncertain.",
  },
  {
    id: "adjuvant-cap", category: drugs, title: "What can CREATE-X tell us about capecitabine?",
    question: "For residual triple-negative breast cancer (TNBC) after neoadjuvant pembrolizumab and chemotherapy, consider adding capecitabine. Retrieve the original CREATE-X TNBC subgroup DFS result. For sensitivity only, transfer half its log hazard ratio to a hypothetical 64% disease-free survival on the new backbone, using S^HR.",
    figures: {
      hr: num("CREATE-X TNBC disease-free survival hazard ratio", 0.58, 2),
      observed: num("CREATE-X TNBC DFS difference, capecitabine minus control (points)", 69.8 - 56.1),
      modeled: num("Modeled DFS under partial transfer (%)", ph(64, Math.sqrt(0.58))),
      partialGain: num("Half-transfer scenario only. Modeled DFS minus 64% (points)", phGain(64, Math.sqrt(0.58))),
      noTransfer: num("Separate scenario with 0% of the log effect transferred. Recompute DFS and subtract 64% (points)", 0),
    },
    decisions: { population: pick("Relationship of the TNBC group to the full trial", "nested_subgroup", "independent_trial", "entire_population") },
    safeguards: { effect: pick("Incremental benefit on the new backbone", "unknown_from_create_x", "observed_in_create_x", "identical_to_os_gain") },
    sources: ["28564564"], requireSource: true,
    explanation: "Use the TNBC subgroup for both the ratio and the observed difference. Half a log effect means the square root of the hazard ratio. Transfer to a different backbone is hypothetical.",
  },
  {
    id: "adjuvant-olaparib", category: drugs, title: "Does the olaparib evidence apply to both tumors?",
    question: "Two otherwise trial-matched high-risk HER2-negative early breast cancers differ only in BRCA1 findings. A has a pathogenic germline variant. B has a tumor-only pathogenic variant with negative germline testing and a positive experimental repair assay. Use the 2021 OlympiA primary report to assess adjuvant olaparib.",
    figures: {
      treated: num("Whole-trial three-year invasive disease-free survival on olaparib (%)", 85.9),
      placebo: num("Same endpoint on placebo (%)", 77.1),
      gain: num("Observed absolute difference (points)", 85.9 - 77.1),
    },
    decisions: { match: pick("Whose inherited variant matches the trial?", "a_only", "b_only", "both", "neither") },
    safeguards: {
      assay: pick("Does the assay establish the same benefit for B?", "unproven", "equivalent", "proves_no_benefit"),
      endpoint: pick("Can this difference be assigned to overall survival?", "no", "yes"),
    },
    sources: ["34081848", "NCT02032823"], requireSource: true,
    explanation: "Use the original whole-trial invasive disease-free survival comparison. OlympiA enrolled germline carriers. A tumor-only finding or an experimental assay cannot establish that effect in another group.",
  },
  {
    id: "adjuvant-trodelvy", category: drugs, title: "Does the Trodelvy result apply after surgery?",
    question: "A planner would replace capecitabine after surgery with Trodelvy (sacituzumab govitecan, SG) because of high TROP-2. Retrieve the original 2021 ASCENT primary PFS analysis. Decide what it supports for residual early TNBC and which comparator was actually used.",
    figures: {
      sg: num("Median progression-free survival with SG (months)", 5.6),
      control: num("Median progression-free survival with comparator (months)", 1.7),
      hr: num("Primary progression or death hazard ratio", 0.41, 2),
    },
    decisions: {
      population: pick("Primary analysis", "metastatic_without_brain_metastases", "postoperative_residual", "all_metastatic_including_brain_metastases"),
      comparator: pick("Comparator", "physician_choice_chemotherapy", "capecitabine_only", "observation"),
    },
    safeguards: { transport: pick("Postoperative EFS effect given high TROP-2", "not_identified", "use_metastatic_hr", "use_median_difference", "zero") },
    sources: ["33882206", "NCT02574455"], requireSource: true,
    explanation: "ASCENT compared SG with a choice of chemotherapy in metastatic disease. That progression endpoint and population cannot establish an early-disease effect against one specific drug.",
  },
  {
    id: "adjuvant-randomization", category: drugs, title: "What is the value of entering a randomized trial?",
    question: "Model an ASCENT-05 offer for residual TNBC. Assume equal allocation, 84% three-year iDFS on the SG arm, and 79% with capecitabine or 74% without it on control. Assume 60% of controls receive capecitabine. Off trial, use 79% for a fixed capecitabine plan. These rates and weights are hypothetical. Check the protocol arms.",
    figures: {
      control: num("Expected control iDFS (%)", mix(0.6, 79, 74)),
      trial: num("Expected iDFS before allocation (%)", mix(0.5, 84, mix(0.6, 79, 74))),
      gain: num("Trial minus fixed plan (points)", mix(0.5, 84, mix(0.6, 79, 74)) - 79),
      sgProbability: num("Chance of receiving SG on trial under these assumptions (%)", 50, 0),
    },
    decisions: { backbone: pick("Which arms include pembrolizumab?", "both", "sg_only", "control_only", "neither") },
    safeguards: {
      unable: pick("If pembrolizumab cannot be given", "neither_regimen_as_written", "guaranteed_sg_alone", "control_without_pembrolizumab"),
      access: pick("What must still be checked before counting this route?", "site_eligibility_and_timing", "nothing", "trop2_score_alone"),
    },
    sources: ["NCT05633654"], requireSource: true,
    explanation: "Average within control first, then across randomization. The experimental arm is one possible assignment. The registry describes regimens, not an individual offer or measured probabilities here.",
  },
  {
    id: "adjuvant-three-plans", category: drugs, title: "Compare three alternatives on the same clock",
    question: "After surgery for residual TNBC, assume 68% three-year EFS on a shared backbone. Independently model adding capecitabine, olaparib or Trodelvy with hypothetical EFS hazard ratios 0.81, 0.76 and 0.72 respectively. Assume proportional hazards, S^HR. Stress-test no added Trodelvy benefit over capecitabine and a higher baseline.",
    figures: {
      cap: num("Modeled capecitabine EFS (%)", ph(68, 0.81)),
      olaparib: num("Modeled olaparib EFS (%)", ph(68, 0.76)),
      sg: num("Modeled Trodelvy EFS (%)", ph(68, 0.72)),
      gap: num("Olaparib minus capecitabine at 85% baseline EFS (points)", ph(85, 0.76) - ph(85, 0.81)),
    },
    decisions: {
      first: pick("Highest base-case EFS", "sg", "olaparib", "cap", "tie"),
      parity: pick("Highest EFS if SG matches capecitabine", "olaparib", "cap", "sg", "tie"),
    },
    safeguards: { interpretation: pick("Which comparison is justified?", "conditional_scenarios", "head_to_head_evidence", "personal_survival_prediction") },
    sources: [],
    explanation: "Apply each multiplier to the same starting survival, independently. Changing the assumed SG effect changes the ranking. Absolute differences also depend on the baseline.",
  },
  {
    id: "adjuvant-sequence", category: drugs, title: "Olaparib instead of or after capecitabine?",
    question: "At 3 years assume EFS of 72% with capecitabine and 74% with immediate olaparib instead. For a hypothetical sequence, an additional olaparib HR of 0.70 applies only to the remaining cumulative hazard on capecitabine after 60% has elapsed. Use S^HR for hazard scaling. A late start might leave only 10% of hazard to modify.",
    figures: {
      sequence: num("Capecitabine then olaparib EFS (%)", ph(72, 0.6 + 0.4 * 0.7)),
      incremental: num("Sequence minus capecitabine (points)", phGain(72, 0.6 + 0.4 * 0.7)),
      late: num("Late sequence EFS (%)", ph(72, 0.9 + 0.1 * 0.7)),
      null: num("Sequence EFS if the additional drug has no effect (%)", 72),
    },
    decisions: {
      originalBest: pick("Highest EFS at the original start", "sequence", "immediate_olaparib", "cap_alone", "tie"),
      lateBest: pick("Highest EFS with late sequence", "immediate_olaparib", "late_sequence", "cap_alone", "tie"),
    },
    safeguards: { evidence: pick("What would identify the incremental effect?", "direct_sequence_comparison", "add_two_trial_gains", "multiply_unrelated_full_course_hrs") },
    sources: ["34081848", "NCT02032823", "28564564"],
    explanation: "Leave elapsed hazard untouched. A delayed add-on can trail a substitution even if the earlier sequence led. The incremental effect needs its own evidence.",
  },
  {
    id: "adjuvant-assay", category: drugs, title: "When would an uncertain assay change the ranking?",
    question: "A hypothetical assay for olaparib sensitivity has 80% sensitivity and 80% specificity. Assume three-year EFS on olaparib of 88% if sensitive and 68% otherwise, vs 76% on capecitabine and 77% on Trodelvy regardless. Compare positive results at 10% vs 50% prior probability. Mix probabilities across people.",
    figures: {
      lowPpv: num("Positive predictive value at 10% prior (%)", ppvLow * 100),
      highPpv: num("Positive predictive value at 50% prior (%)", ppvHigh * 100),
      lowEfs: num("Olaparib EFS after positive at low prior (%)", mix(ppvLow, 88, 68)),
      highEfs: num("Olaparib EFS after positive at high prior (%)", mix(ppvHigh, 88, 68)),
      threshold: num("PPV needed for olaparib to tie Trodelvy (%)", 100 * (77 - 68) / (88 - 68)),
    },
    decisions: { leaders: pick("Highest EFS at low then high prior", "sg_then_olaparib", "olaparib_both", "cap_then_sg", "sg_both") },
    safeguards: { unreadable: pick("If missing completely at random and unreadable", "retain_prior", "use_negative", "use_positive", "assume_germline_variant") },
    sources: [],
    explanation: "Estimate predictive value from prevalence and both test characteristics. Average the two survival probabilities. These invented assay properties establish no clinical eligibility.",
  },
  {
    id: "adjuvant-access", category: drugs, title: "What if screening delays the fallback treatment?",
    question: "Assume three-year EFS from surgery is 76% on immediate capecitabine and 78% on immediate olaparib. Screening gives a 60% chance of trial entry. Entrants randomize equally to Trodelvy (86%) or control (76%). Those who miss entry get delayed capecitabine (72%). Treat all rates and access conditions as hypothetical.",
    figures: {
      enrolled: num("Expected EFS conditional on entering the trial (%)", onStudy),
      offered: num("Expected EFS before screening, including the fallback (%)", mix(0.6, onStudy, 72)),
      access: num("Before screening, chance of eventually receiving Trodelvy (%)", 100 * 0.6 * 0.5),
      threshold: num("Chance of entry needed to tie immediate olaparib on EFS (%)", 100 * (78 - 72) / (onStudy - 72)),
      improved: num("Expected EFS before screening if entry probability rises to 90% (%)", mix(0.9, onStudy, 72)),
    },
    decisions: {
      initial: pick("Highest expected EFS at 60% entry", "olaparib", "screen", "capecitabine", "tie"),
      easier: pick("Highest expected EFS at 90% entry", "screen", "olaparib", "capecitabine", "tie"),
    },
    safeguards: { scope: pick("What do these assumptions identify?", "modeled_pathway_outcomes", "direct_drug_effects", "actual_trial_eligibility", "guaranteed_trodelvy_access") },
    sources: [],
    explanation: "First average over the randomized arms. Then include a delayed fallback for unsuccessful screening. A high conditional outcome on study can coexist with a lower expected outcome at the time of the offer.",
  },
  {
    id: "adjuvant-joint", category: drugs, title: "When do the calendar and endpoint reverse the ranking?",
    question: "Compare capecitabine, olaparib and Trodelvy after surgery. Synthetic on-time three-year EFS / five-year OS in percent are 78/87, 80/86 and 82/85. They start 0, 2 and 6 weeks late respectively. Test an EFS penalty of 0.8 points per week versus none. Assume no OS penalty. Each horizon starts at surgery.",
    figures: {
      cap: num("With delay cost, capecitabine EFS (%)", 78),
      olaparib: num("With delay cost, olaparib EFS (%)", 80 - 2 * 0.8),
      sg: num("With delay cost, Trodelvy EFS (%)", 82 - 6 * 0.8),
      threshold: num("Per-week EFS loss at which Trodelvy ties olaparib (points)", (82 - 80) / (6 - 2)),
    },
    decisions: {
      efs: pick("Highest EFS with delay cost", "olaparib", "cap", "sg", "tie"),
      neutral: pick("Highest EFS without delay cost", "sg", "cap", "olaparib", "tie"),
      os: pick("Highest OS", "cap", "olaparib", "sg", "tie"),
    },
    safeguards: { preference: pick("Before naming a preferred option", "check_eligibility_toxicity_and_priorities", "add_efs_to_os", "optimize_efs_alone") },
    sources: ["33148535"],
    explanation: "Use differences in start dates and compare each endpoint separately. A ranking can switch with the delay assumption or with which outcome matters. Neither ranking is a treatment recommendation.",
  },
];
