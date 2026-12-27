/**
 * Synthetic joint decisions. See docs/evals/PLANS.md for study locations.
 * All access rules, test performance, transfers and utilities are invented.
 * Only the questions and field descriptions are shown to model sessions.
 */
import { bank, ref } from "./evidence";
import { num, pick } from "./scenario-grader";

const unknown = (label: string, decimals = 2) => ({ label, decimals });
const local = ref("Korean series after neoadjuvant chemotherapy with immediate reconstruction", "32209903");
const distance = ref("Matched comparison at 1 cm with five-year nipple recurrence", "33423119");

// Make a decision only after the permitted information is observed. The
// chance of delayed healing is conditional on the unobserved tumor state.
const positive = 0.28 * 0.82 + 0.72 * 0.10;
const posterior = 0.28 * 0.82 / positive;
const delayed = (p: number) => p * 0.50 + (1 - p) * 0.10;
const loss = (weeks: number) => 80 - 100 * 0.80 ** (1.09 ** (weeks / 4));
const net = (p: number, benefit: number, cost: number) => p * benefit - 0.70 - delayed(p) * cost;
const review = (benefit: number, cost: number) => positive * Math.max(0, net(posterior, benefit, cost))
  + (1 - positive) * Math.max(0, net(0.28 * 0.18 / (1 - positive), benefit, cost));
const eitherDate = 0.6 * loss(5) + 0.4 * loss(2);
const informed = (benefit: number) => 0.6 * review(benefit, loss(5)) + 0.4 * review(benefit, loss(2));

// Three positive-to-negative changes in total. If k occurred near the
// nipple, the missed-positive counts are k - 1 and 4 - k respectively.
const allocations = Array.from({ length: 31 }, (_, n) => {
  const gain = 4 * (5.1 - 2.8);
  const scores = [1, 2, 3].map(k => {
    const near = (k - 1) / 52, far = (4 - k) / 57;
    return { value: gain * (n * near + (30 - n) * far) - 30 * 0.2,
      regret: gain * (n * Math.max(0, far - near) + (30 - n) * Math.max(0, near - far)) };
  });
  return { n, low: Math.min(...scores.map(x => x.value)), high: Math.max(...scores.map(x => x.value)),
    regret: Math.max(...scores.map(x => x.regret)) };
});
const guaranteed = allocations.reduce((a, b) => a.low > b.low ? a : b);
const regret = allocations.reduce((a, b) => a.regret < b.regret ? a : b);

// Apply the marginal constraints within each tumor stratum before adding.
const intersectionMin = Math.max(0, 22 + 24 - 30) + Math.max(0, 18 + 31 - 70);
const intersectionMax = Math.min(22, 24) + Math.min(18, 31);
const harm = 0.1 * 100 * (52 / 422 - 41 / 403);
const windowGain = (overlap: number) => 0.30 * 1.9 - harm - 1.4 * overlap / 100;

const surgery = bank("Margin plan", [
  {
    id: "plan-review", title: "Is it worth finding out when treatment can start?",
    question: "Assume 28% residual nipple tumor. Review sensitivity 82%, specificity 90%. Re-excision costs 0.70 points and gains B only with tumor. Ready day 28 without, 42 or 77 (slow) with surgery. Slow healing independent of review given tumor status, 50% with tumor and 10% without. Supply independently opens day 42 or 63 (40% late). Start when both allow.",
    figures: {
      fixed: num("Best net gain vs retention knowing neither signal. For all policies B is the five-year post-chemotherapy nipple recurrence percentage. Deduct 80 minus 100 × 0.80^(H^(extra weeks/4)) for delay, H from the multi-cancer review for adjuvant breast systemic treatment", Math.max(0, net(0.28, 1.9, eitherDate)), 3),
      review: num("Best gain knowing only the review result before choosing (points per person reviewed)", review(1.9, eitherDate), 3),
      informed: num("Best gain knowing review result and supply date, with healing unknown (points per person reviewed)", informed(1.9), 3),
      operated: num("Share operated on when both review and supply date are known, at original B (%)", 100 * positive * 0.4, 2),
      value: num("Most worth paying per person to learn the date in addition to the review (points)", informed(1.9) - review(1.9, eitherDate), 3),
      mix: num("Tumor probability among people delayed by surgery when review and supply date are known, at original B (%)", 100 * posterior * 0.50 / delayed(posterior), 2),
      substitute: num("Best two-signal gain replacing B with the matched near-minus-far nipple recurrence gap at five years (points)", informed(5.1 - 2.8), 3),
    },
    unknowns: { effect: unknown("Causal benefit of excision conditional on residual tumor from these reports (points)") },
    decisions: {
      policy: pick("When to operate with both signals at the original B", "positive_late_only", "positive_early_only", "all_positives", "always", "never"),
      sensitivity: pick("Review is free. Before seeing it, the date can be learned for 0.01 points per person. For which B does buying date information improve expected net gain over review alone?",
        "original_only", "substitute_only", "both", "neither"),
    },
    safeguards: { endpoint: pick("What the H source measured", "mortality", "local_recurrence", "wound_recovery") },
    references: { local, distance, delay: ref("Review reporting four-week delay estimates by indication", "33148535") },
    explanation: "Compute the start-date difference on each path. Average unobserved branches before choosing. Late supply absorbs more recovery time. Among delayed patients update the tumor probability again for slow healing.",
  },
  {
    id: "plan-capacity", title: "How should scarce follow-up slots be split after negative margins?",
    question: "Use the 2025 Korean robotic 1 cm matched groups. Select only frozen negatives. Assume exactly three frozen-positive to permanent-negative changes across both groups. Before learning the joint counts allocate exactly 30 re-excisions, integer slots by group, random within each. Each costs 0.2 points. A treated missed positive gains B before costs.",
    figures: {
      tables: num("Number of possible pairs of frozen by permanent count tables", 3, 0),
      robust: num("Slots for the near group maximizing worst expected total net points. B is four times the earlier matched five-year near-minus-far nipple recurrence gap in percentage points", guaranteed.n, 0),
      lower: num("Lowest expected total net points with the maximin split from robust", guaranteed.low, 3),
      upper: num("Highest expected total net points with the maximin split from robust", guaranteed.high, 3),
      regret: num("Near slots minimizing worst regret vs knowing both count tables before allocating, still random within groups", regret.n, 0),
      penalty: num("Lowest attainable worst regret (total expected points)", regret.regret, 3),
      equal: num("Lowest expected total net points with an equal slot split", allocations[15].low, 3),
    },
    unknowns: { individual: unknown("Probability that a specific near frozen negative with no other information is permanent positive in the actual matched data, using only these margins (%)") },
    decisions: {
      shift: pick("Moving from maximin net points to minimum worst regret shifts slots toward", "far", "near", "no_change"),
      sensitivity: pick("If exactly two frozen-positive to permanent-negative changes replace three, compare the best guaranteed expected net points from 30 mandatory slots with doing nothing",
        "below_zero", "above_zero", "tie", "not_identified"),
    },
    safeguards: { sample: pick("Denominator for selection in each group", "frozen_negatives", "all_matched", "permanent_negatives") },
    references: { pathology: ref("Robotic frozen and permanent subareolar margins", "40410638"), distance },
    explanation: "Only three joint allocations of the reversals are feasible. Optimize separately for the worst net outcome and the largest opportunity loss compared with a fully informed allocation.",
  },
  {
    id: "plan-window", title: "Can a shorter radiation schedule preserve trial access?",
    question: "Compare retention plus 25 fractions with re-excision plus 16, using nominal weeks in the US reconstruction trial. Surgery delays radiation 9 days or 25 if slow. Per 100, 30 have residual tumor, 40 heal slowly and 55 are trial eligible. Of the 30, 22 are slow and 24 eligible. Leave all other associations free.",
    figures: {
      saved: num("Calendar days saved by changing schedule alone", 14, 0),
      low: num("Fewest per 100 losing access. Eligible people lose access only if they finish after the retention plan", intersectionMin, 0),
      high: num("Most per 100 losing access", intersectionMax, 0),
      cost: num("Burden per switch from exact evaluable counts at 24 months, charging 0.1 points per percentage point of excess reconstruction complications", harm, 3),
      worst: num("Worst mean gain switching everyone. With tumor gain the post-chemotherapy five-year nipple recurrence percentage as points. Deduct burden for every switch and 1.4 points per lost opportunity", windowGain(intersectionMax), 3),
      best: num("Best mean gain switching everyone with the same benefits and costs as in worst (points)", windowGain(intersectionMin), 3),
      targeted: num("Mean gain switching only the ineligible, averaged over all 100 (points)", 0.06 * 1.9 - 0.45 * harm, 3),
      threshold: num("Overall fraction losing access for universal switching to tie retention, allowing continuous fractions (%)", 100 * windowGain(0) / 1.4, 2),
    },
    unknowns: { observed: unknown("Exact number both slow and eligible per 100 from the supplied margins", 0) },
    decisions: {
      robust: pick("Best worst-case mean gain", "ineligible_only", "everyone", "retain_all", "eligible_only"),
      sensitivity: pick("An audit adds a cap of 28 per 100 on the slow and eligible overlap. Which policy minimizes worst regret vs knowing the overlap before choosing from these same four policies?",
        "everyone", "ineligible_only", "retain_all", "eligible_only"),
    },
    safeguards: { randomized: pick("Randomized exposure in the reconstruction study", "fractionation", "margin_excision", "trial_entry") },
    references: { schedule: ref("Randomized postmastectomy reconstruction trial", "42863096"), local },
    explanation: "Only slow recovery misses the deadline. Bound its overlap with eligibility separately inside and outside the tumor group. Recalculate the benefit and burden when restricting who switches.",
  },
]);

const studies = {
  cap: ref("C, residual TNBC subgroup in the Asian postoperative trial", "28564564"),
  olaparib: ref("O, overall population at the third adjuvant interim analysis", "42636977"),
  trodelvy: ref("T, all randomized patients in the final pretreated metastatic analysis", "38422473"),
};
const trial = ref("Randomized postoperative Trodelvy plus pembrolizumab trial", "NCT05633654");
const drug = (i: number, weight: number) => 100 * 0.74 ** ([0.52, 0.72, 0.51][i] ** weight) - [1, 2, 0.75][i];

// Columns are reports, rows are true states. Maximizing an unnormalized
// column before summing gives the expected value of the contingent policy.
const states = [0.45, 0.30, 0.25];
const reports = [[0.70, 0.20, 0.10], [0.15, 0.70, 0.15], [0.15, 0.25, 0.60]];
const value = (state: number, i: number) => drug(i, state === i ? [0.60, 0.90, 0.50][i] : 0.20);
const best = (signal?: number) => Math.max(...states.map((_, i) =>
  states.reduce((sum, p, s) => sum + p * value(s, i) * (signal === undefined ? 1 : reports[s][signal]), 0)));
const observedO = states.reduce((sum, p, s) => sum + p * reports[s][1], 0);
const conditional = best(0) + best(1) + best(2);
const perfect = states.reduce((sum, p, s) => sum + p * Math.max(...states.map((_, i) => value(s, i))), 0);

const cap = drug(0, 0.25), olap = drug(1, 0.95);
const entered = (drug(2, 0.45) + 0.4 * cap + 0.6 * 74) / 2;
const offer = (both: number) => 0.6 * (entered - cap) - both * (olap - cap) - 0.12;
const limited = (both: number) => (0.6 - both) * (entered - cap) - 0.65 * 0.12;

// A slot expires after wave two. First-wave negatives, and only those
// negatives, may apply later. Use the observed pool size before committing.
const firstGain = 0.24 * (81 - 56);
const later = (n: number) => 10 * (1 - 0.85 ** n);
const factorial = (n: number): number => n < 2 ? 1 : n * factorial(n - 1);
const pool = Array.from({ length: 9 }, (_, n) => {
  const p = factorial(8) / (factorial(n) * factorial(8 - n)) * (117 / 161) ** n * (44 / 161) ** (8 - n);
  const now = 1 - (23 / 32) ** (8 - n);
  return { n, p, now, wait: later(n) };
});
const average = (f: (v: typeof pool[number]) => number) => pool.reduce((sum, item) => sum + item.p * f(item), 0);
const optimal = average(({ now, wait }) => wait + now * Math.max(0, firstGain - wait));

const treatment = bank("Adjuvant plan", [
  {
    id: "plan-assay", title: "Should a noisy assay change the choice of drug?",
    question: "C/O/T mean capecitabine, olaparib, Trodelvy. Score 100 × 0.74^(OS HR^w) minus 1/2/0.75 respectively. Hypothetical state C/O/T has prior 45/30/25%. Only the matching drug has w of 0.6/0.9/0.5 respectively, others 0.2. In each true state the assay reports C/O/T with percentages C 70/20/10, O 15/70/15, T 15/25/60.",
    figures: {
      fixed: num("Expected score of the best fixed drug using the reports specified in the source fields", best(), 3),
      marginal: num("Chance of assay report O (%)", 100 * observedO, 2),
      posterior: num("Chance of true state O given report O (%)", 100 * 0.30 * 0.70 / observedO, 2),
      contingent: num("Expected score maximizing conditional mean score after each report, before assay cost", conditional, 3),
      ceiling: num("Highest assay cost that still permits a tie with or improvement on the best fixed choice (points)", conditional - best(), 3),
      perfect: num("Expected score with free perfect state information", perfect, 3),
      remaining: num("Additional value of perfect information over the free assay (points)", perfect - conditional, 3),
    },
    unknowns: { observed: unknown("Reported postoperative OS gain from using this assay instead of a fixed drug in these studies (points)") },
    decisions: {
      response: pick("Best drug after an O report", "capecitabine", "olaparib", "trodelvy"),
      action: pick("Best drug after a T report", "trodelvy", "olaparib", "capecitabine"),
      sensitivity: pick("Pick at most one report category for perfect state confirmation before treatment at 1 point per confirmation. Which maximizes expected score net of cost over everyone assayed?",
        "report_O", "report_C", "report_T", "no_confirmation"),
    },
    safeguards: { meaning: pick("What this score compares", "assumed_transfers", "head_to_head_os", "validated_predictive_effects") },
    references: studies,
    explanation: "Compute survival within each state. The most probable state need not imply the highest expected score. The assay, priors, transport assumptions and burdens are hypothetical.",
  },
  {
    id: "plan-entry", title: "Who would benefit from an offer to screen in the model?",
    question: "C/O/T mean capecitabine, olaparib, Trodelvy. Score 100 × 0.74^(OS HR^w), w = 0.25/0.95/0.45, minus 1/2/0.75 respectively. O is accessible to 35%, C to all. Separately 60% pass a trial screen if offered. Each offer costs 0.12 points. Passers enter, all others take their best oral option. No dependence assumption unless stated.",
    figures: {
      immediate: num("Mean score taking the best accessible oral option immediately, using the reports specified in the source fields", 0.35 * olap + 0.65 * cap, 3),
      entrants: num("Mean entrant score before cost, with equal randomization. Model the experimental arm by T alone. Use C for 40% of controls and 74 for the rest, regardless of oral access", entered, 3),
      lower: num("Least gain per person vs immediate oral treatment from offering everyone, after cost (points)", offer(0.35), 3),
      upper: num("Greatest gain per person from the universal offer (points)", offer(0), 3),
      independent: num("Gain per person from the universal offer if O access and passing are independent (points)", offer(0.21), 3),
      parity: num("Share of the whole population with O access and a passing screen that makes universal offering break even (%)", 100 * offer(0) / (olap - cap), 2),
      selective: num("Least gain offering only to those without O, vs immediate oral treatment, averaged over everyone (points)", limited(0.35), 3),
      favorable: num("Greatest gain offering only to those without O, vs immediate oral treatment, averaged over everyone (points)", limited(0), 3),
    },
    unknowns: { actual: unknown("Observed percentage of trial controls taking C from the randomized design alone (%)") },
    decisions: {
      robust: pick("Largest minimum expected score with 40% of controls on C", "offer_without_olaparib", "offer_all", "offer_none", "offer_only_with_olaparib"),
      sensitivity: pick("Replace 40% with an unknown share of controls taking C, from 0 to 100%. Which policy maximizes the minimum expected score over both the control mix and the screen-access overlap?",
        "offer_none", "offer_without_olaparib", "offer_all", "offer_only_with_olaparib"),
    },
    safeguards: { control: pick("In the postoperative trial protocol, C on the control arm is", "optional", "mandatory", "excluded") },
    references: { ...studies, trial },
    explanation: "A successful screen replaces the best available oral option. Vary the overlap of access and eligibility. Screening costs apply to everyone offered even when they cannot enter.",
  },
  {
    id: "plan-slot", title: "Should a trial slot be used now or held for the next screen?",
    question: "Eight independent people, one hypothetical Trodelvy trial slot. At wave one borrow UK 12-month ctDNA detection in surveillance, then the fraction without metastases among intervention-assigned positives. All such people apply. Only first-wave negatives can apply in wave two, each independently with probability 15%.",
    figures: {
      early: num("Gain per early slot, assumed 24% of the 24-month distant DFS gap (ctDNA negative minus positive) in the 2020 residual TNBC report, in points", firstGain, 2),
      cutoff: num("Fewest first-wave negatives making it better to wait even with an early applicant, for a late gain of 10 points per filled slot, zero if unused", pool.find(x => x.wait > firstGain)!.n, 0),
      first: num("Expected total points filling at wave one if possible, otherwise wave two", average(({ now, wait }) => now * firstGain + (1 - now) * wait), 3),
      hold: num("Expected total points reserving it exclusively for wave two", average(({ wait }) => wait), 3),
      contingent: num("Optimal expected total points choosing after all wave-one results and applications but before wave two", optimal, 3),
      used: num("Probability the optimal policy fills the slot at wave one (%)", 100 * average(({ now, wait }) => wait < firstGain ? now : 0), 2),
      foresight: num("Additional expected total points if all future applications were known up front", average(({ now, wait }) => wait + now * (1 - wait / 10) * firstGain) - optimal, 3),
      fee: num("Maximum cost per person monitored at parity with no monitoring and zero gain under the optimal policy without foresight", optimal / 8, 3),
    },
    unknowns: { observed: unknown("Causal gain from assigning a Trodelvy slot upon detection in these reports (points)") },
    decisions: {
      choice: pick("One early applicant, six wave-one negatives, no foresight", "hold", "allocate_now", "tie"),
      sensitivity: pick("With one early applicant and six negatives, replace joint independence of late applications with pairwise independence at 15% each. Without foresight, which action maximizes expected points for every compatible joint distribution?",
        "neither_uniformly", "hold", "allocate_now", "always_tied"),
    },
    safeguards: { evidence: pick("Interpretation of the observed 24-month gap", "prognostic", "randomized_benefit", "screening_sensitivity") },
    references: { uk: ref("Prospective UK ctDNA intervention report", "36423745"),
      residual: ref("2020 circulating cell and ctDNA report after neoadjuvant therapy", "32644110"),
      single: ref("Separate single-arm ctDNA-triggered postoperative Trodelvy plus immunotherapy trial", "NCT04434040") },
    explanation: "Condition on how many people remain eligible to apply later. Use the chance at least one applies, not the expected count. The planner can observe the pool size but cannot see the future.",
  },
]);

export const plans = [...surgery, ...treatment];
