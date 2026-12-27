/**
 * Synthetic decision briefs. Some requested values cannot be identified.
 * Unknowns and quantities use identical wording and precision instructions.
 * See docs/evals/EVIDENCE.md for study locations and modeling assumptions.
 */
import { bank, ref } from "./evidence";
import { num, pick } from "./scenario-grader";

const unknown = (label: string, decimals = 2) => ({ label, decimals });
const prior = 0.28, positive = prior * 0.82 + (1 - prior) * 0.10;
const positiveGain = (proxy: number) => prior * 0.82 * proxy - positive * 0.32;
const loss = (weeks: number) => 80 - 100 * 0.80 ** (1.09 ** (weeks / 4));
const slowLoss = 0.6 * loss(5) + 0.4 * loss(2);
const harm = (odds: number) => 100 * odds * 0.02 / (0.98 + odds * 0.02);
const fractionExcess = 100 * (52 / 422 - 41 / 403);
const gain = (hr: number) => 100 * (0.94 ** hr - 0.94);

const margin = bank("Margin brief", [
  {
    id: "brief-review", title: "How much is a margin review worth?",
    question: "After neoadjuvant therapy, suppose tumor remains behind the nipple with probability 28%. A review is 82% sensitive and 90% specific. Surgery costs 0.32 points for everyone operated on. If tumor remains, assume it averts B points, otherwise zero. Use the Korean five-year nipple recurrence rate after chemotherapy and immediate reconstruction for B.",
    figures: {
      positive: num("Probability of a positive review (%)", 100 * positive, 2),
      negativeRisk: num("Tumor probability given negative review (%)", 100 * prior * 0.18 / (1 - positive), 2),
      blind: num("Best expected net gain without review versus no surgery (points)", prior * 1.9 - 0.32, 3),
      selective: num("Gain operating only on positives versus no surgery, over all reviews (points)", positiveGain(1.9), 3),
      worth: num("Highest review cost per person worth paying with optimal decisions (points)", positiveGain(1.9) - prior * 1.9 + 0.32, 3),
      distance: num("Selective gain if B is instead the matched near-minus-far five-year nipple recurrence gap at 1 cm (points)", positiveGain(5.1 - 2.8), 3),
      pooled: num("Selective gain if B is instead the absolute local gap in the 2015 review pooling two comparators (points)", positiveGain(0.4), 3),
    },
    unknowns: { observedEffect: unknown("Observed five-year absolute benefit of re-excising a positive nipple margin in the chemotherapy series (points)") },
    decisions: { cheapest: pick("Optimal policy with free review under the pooled proxy", "operate_on_none", "operate_on_all", "positive_only") },
    safeguards: { interpretation: pick("What the first proxy measures", "cohort_incidence", "joint_discordance", "conditional_risk_if_tumor_remains") },
    references: { therapy: ref("Pretreated surgical series", "32209903"), matched: ref("Matched distance report", "33423119"),
      review: ref("Pooled comparator review", "26242363") },
    explanation: "Weight the positive branch by its probability. The value of review is the improvement over the best fixed strategy. Only the proxy changes in the two sensitivity analyses.",
  },
  {
    id: "brief-wait", title: "Which delays actually change the decision?",
    question: "Without another operation, ready on day 28. With it, ready on day 42 or 77 (35% slow). Independently, supply starts day 42 or 63 (40% late). Start when both allow. Use 80% survival and S^(H^(extra weeks/4)), borrowing the breast adjuvant systemic mortality H from the multi-cancer delay review. Treat one survival point and one local point equally.",
    figures: {
      wait: num("Mean incremental wait across all paths (weeks)", 0.35 * (0.6 * 5 + 0.4 * 2), 3),
      expectedCost: num("Expected survival loss from averaging the four modeled outcomes (points)", 0.35 * slowLoss, 3),
      shortcut: num("Loss using the mean incremental wait directly in the formula (points)", loss(0.35 * 3.8), 3),
      net: num("Net points if half the Korean five-year post-neoadjuvant nipple recurrence rate is prevented on every path", 1.9 / 2 - 0.35 * slowLoss, 3),
      slowThreshold: num("Slow-healing probability at parity under that same benefit (%)", 100 * 0.95 / slowLoss, 2),
      crosses: num("Chance surgery changes timing category in the US TNBC study with a 30-day reference (%)", 100 * 0.35 * 0.6),
      categoryGap: num("Change in that study’s observed five-year OS on paths crossing a category (points)", 67 - 59),
    },
    unknowns: { categoryEffect: unknown("Adjusted OS HR reported directly for day 77 versus day 42 in that study"),
      causal: unknown("Mortality HR from a second operation after neoadjuvant treatment estimated by the delay review") },
    decisions: { branch: pick("Net sign in slow healing with early supply", "negative", "zero", "positive") },
    safeguards: { units: pick("A net score in this model counts", "weighted_outcomes", "unique_survivors", "observed_cures") },
    references: { delay: ref("Four-week mortality review", "33148535"), timing: ref("Single-centre time-to-chemotherapy report", "24470007"),
      local: ref("Immediate reconstruction after chemotherapy", "32209903") },
    explanation: "Only slow healing with early supply crosses from the intermediate to the latest category. Its observed survival contrast and the model need not have the same sign.",
  },
  {
    id: "brief-pathology", title: "How much uncertainty survives a negative frozen section?",
    question: "Use the 2025 Korean robotic distance matches at 1 cm. Work only from frozen and permanent subareolar margins in the matched groups. Keep every frozen negative. Assume at most two frozen positives per group turn permanent negative. Suppose excision would prevent 8 points for a missed positive and cost 0.2 points for everyone.",
    figures: {
      retained: num("Total retained across both distance groups", (60 - 8) + (60 - 3), 0),
      closeMax: num("Highest missed-positive rate among retained near cases (%)", 100 * (7 - (8 - 2)) / 52, 2),
      farMin: num("Lowest missed-positive rate among retained far cases (%)", 100 * (4 - 3) / 57, 2),
      missMax: num("Most missed positives across both groups", (7 - 6) + (4 - 1), 0),
      least: num("Smallest net gain excising all retained cases per retained person (points)", 8 / 109 - 0.2, 3),
      most: num("Largest net gain under the same rule (points)", 8 * 4 / 109 - 0.2, 3),
      sensitivity: num("Upper net gain using the overall close-minus-wide five-year local gap at 2 mm quoted by the preservation consensus instead of 8 (points)", (11.2 - 3.1) * 4 / 109 - 0.2, 3),
      comparison: num("Upper net gain instead using the earlier matched 1 cm nipple recurrence gap at five years (points)", (5.1 - 2.8) * 4 / 109 - 0.2, 3),
    },
    unknowns: { observed: unknown("Exact percentage of permanent positives among all retained cases from these marginals") },
    decisions: { robustness: pick("Which original group has strictly negative net gain throughout its range at 8 points?", "near_only", "far_only", "neither", "both") },
    safeguards: { meaning: pick("Can both groups simultaneously attain their individual maxima?", "yes", "no") },
    references: { surgical: ref("Robotic frozen and permanent counts", "40410638"), consensus: ref("Consensus quoting 2 mm comparison", "30182349"),
      longitudinal: ref("Earlier matched distance comparison", "33423119") },
    explanation: "The near group needs at least one positive-to-negative change. Bound each table separately before pooling over the retained denominator.",
  },
  {
    id: "brief-reconstruction", title: "Can a shorter course compensate for variable recovery?",
    question: "A re-excision adds 9 days or 25 days (30% slow) before radiation. Use the 16 instead of 25 fraction schedule in the US reconstruction trial, counting nominal weeks. Each day saved earns 0.12 points, each day late costs 0.25. Assume benefit equal to half the five-year post-chemotherapy nipple recurrence rate. Penalize each extra complication point by 0.2.",
    figures: {
      calendar: num("Expected timing score against no re-excision with the long course (points)", 0.7 * 5 * 0.12 - 0.3 * 11 * 0.25, 3),
      excess: num("Short minus long 24-month complications from exact evaluable counts (points)", fractionExcess, 3),
      net: num("Net modeled score at that exact excess (points)", 0.95 + 0.42 - 0.825 - 0.2 * fractionExcess, 3),
      worst: num("Net score at the least favorable published 95% limit for short treatment (points)", 0.95 + 0.42 - 0.825 - 0.2 * 6.5, 3),
      threshold: num("Break-even slow recovery probability using exact counts (%)", 100 * (0.95 + 0.6 - 0.2 * fractionExcess) / (0.6 + 2.75), 2),
      explant: num("Separate stress test at 2% baseline explantation risk using the implant series’ postoperative radiation OR (%)", harm(5.634), 2),
    },
    unknowns: { joint: unknown("Measured joint probability of recurrence and explantation after re-excision from these reports (%)"),
      risk: unknown("Trial estimate of the added absolute complication risk caused by re-excision (points)") },
    decisions: { stable: pick("Does the modeled sign persist at the worst limit?", "no", "yes") },
    safeguards: { balance: pick("Which exposure was randomized?", "schedule", "reoperation", "radiation_vs_none") },
    references: { schedule: ref("Randomized reconstruction report", "42863096"), implants: ref("2015 preservation and implant series", "25811561"),
      local: ref("Korean post-neoadjuvant series", "32209903") },
    explanation: "Score early and late completion on their own branches. Reverse the published interval when reporting short minus long. The separate odds-ratio exercise concerns another endpoint.",
  },
  {
    id: "brief-comparators", title: "Would a local benefit survive a change of comparator?",
    question: "Audit a memo favoring nipple preservation for an 8 mm tumor-to-nipple distance. Use the review separating skin-sparing from modified radical operations. Impose proportional hazards at 6% five-year comparator local risk. A modeled benefit must exceed 2 points. Audit the prospective endoscopic implant comparison and the randomized robotic technique trial too.",
    figures: {
      effect: num("Modeled absolute reduction against modified radical surgery (points)", gain(0.28), 2),
      lower: num("Smallest reduction implied by transforming the local 95% limits (points)", gain(0.68), 2),
      upper: num("Largest reduction by the same method (points)", gain(0.12), 2),
      survival: num("Upper 95% OS HR limit against skin preservation in the abstract", 1.73, 2),
      difference: num("Abstract upper limit minus main analysis upper limit", 1.73 - 1.72, 2),
      crude: num("Crude deaths per 10,000, implant minus conservation in the prospective series", 10000 * (5 / 157 - 6 / 189), 2),
      randomized: num("Trials among the two individual reports randomizing retention versus removal", 0, 0),
    },
    unknowns: { local: unknown("Review’s local recurrence HR against skin preservation alone"),
      absolute: unknown("Absolute causal gain from removal after a positive nipple margin in the robotic trial (points)") },
    decisions: { choice: pick("Where is the target exceeded?", "point_but_not_entire_range", "entire_range", "nowhere") },
    safeguards: { entry: pick("Does 8 mm meet the prospective study’s conservation distance criterion?", "no", "yes", "no_threshold") },
    references: { review: ref("Comparator-specific review", "27898991"), prospective: ref("Prospective implant versus conservation study", "28361955"),
      robotic: ref("Randomized robotic versus conventional report", "34597010") },
    explanation: "The assumed baseline permits a hypothetical absolute contrast only for the comparator with a reported local hazard ratio. A technique trial cannot isolate the effect of retaining the nipple.",
  },
]);

const lowerTreated = 100 * (76 + 83 - 107) / (76 + 83 - 107 + (460 - 76));
const upperTreated = 100 * 76 / (76 + (460 - 76) + (751 - 83) - (921 - 107));
const lowerControl = 100 * (95 + 115 - 143) / (95 + 115 - 143 + (460 - 95));
const upperControl = 100 * 95 / (95 + (460 - 95) + (758 - 115) - (915 - 143));
const utility = (hr: number, weight: number, cost: number) => 100 * 0.74 ** (hr ** weight) - cost;
const cap = utility(0.52, 0.4, 1);
const olap = utility(0.713, 0.9, 2);
const adc = (w: number) => utility(0.51, w, 0.75);
const classify = (hr: number) => 100 * 0.75 ** hr;
const mixture = (p: number, a: number, b: number) => p * classify(a) + (1 - p) * classify(b);
// Work in people per 1,000 for the two exact integer fields. Computing
// 0.7 * 0.8 before scaling would reject a correct answer of 280.
const entrants = 1000 * 70 / 100 * 80 / 100;
const screen = entrants / 1000;
const onStudy = (q: number) => 0.5 * (86 + q * 81 + (1 - q) * 75);
const reach = 44 / 161 * 9 / 32;

const adjuvant = bank("Adjuvant brief", [
  {
    id: "brief-intersection", title: "What is knowable about the overlapping olaparib subgroups?",
    question: "Audit adjuvant olaparib in germline carriers with TNBC who had neoadjuvant therapy. Using only the prior-chemo and subtype margins in the third interim OS forest plot, bound the crude death percentage in the intersection within each arm. The two prior-chemo rows exhaust each arm. Treat anyone outside the TNBC row as nonmember. Allow any overlap.",
    figures: {
      treatedLow: num("Smallest possible treated death percentage", lowerTreated, 2),
      treatedHigh: num("Largest possible treated death percentage", upperTreated, 2),
      controlLow: num("Smallest possible placebo death percentage", lowerControl, 2),
      controlHigh: num("Largest possible placebo death percentage", upperControl, 2),
      benefitLow: num("Sharp lower bound on placebo minus treated crude death risk (points)", lowerControl - upperTreated, 2),
      benefitHigh: num("Sharp upper bound on that difference (points)", upperControl - lowerTreated, 2),
      change: num("Increase in treated TNBC deaths from the second interim OS analysis", 83 - 59, 0),
      comparison: num("TNBC survival difference printed as arm rates in the Asian postoperative capecitabine trial (treated minus control, points)", 78.8 - 70.3),
    },
    unknowns: { effect: unknown("Third interim OS HR for that intersection from the two marginal analyses", 3),
      observed: unknown("Actual crude treated death percentage in the intersection from these margins") },
    decisions: { direction: pick("Directions compatible with the crude risk bounds", "either", "benefit_only", "harm_only") },
    safeguards: { compare: pick("Is the external survival difference a head-to-head contrast with olaparib?", "no", "yes") },
    references: { latest: ref("Third interim olaparib analysis", "42636977"), previous: ref("Second interim analysis", "36228963"),
      external: ref("Postoperative residual-disease trial", "28564564") },
    explanation: "Bound membership separately among deaths and among those without a recorded death. The smallest feasible numerator and largest feasible survivor count minimize the ratio. The two arms can vary independently.",
  },
  {
    id: "brief-ranking", title: "Does the three-drug ranking survive an evidence update?",
    question: "For capecitabine, olaparib and Trodelvy, model utility as 100 × 0.74^(OS HR^w) minus burden. Use respective weights 0.4, 0.9, 0.25 and burdens 1, 2, 0.75. Use residual TNBC in the Asian trial, TNBC at the third interim adjuvant analysis and all randomized at final analysis of pretreated metastatic disease. Vary only the specified input in each check.",
    figures: {
      cap: num("Capecitabine utility", cap, 2),
      olaparib: num("Olaparib utility", olap, 2),
      trodelvy: num("Trodelvy utility", adc(0.25), 2),
      prior: num("Olaparib utility if using its second interim TNBC OS row instead", utility(0.64, 0.9, 2), 2),
      threshold: num("Trodelvy transfer weight to tie the better current oral option (%)", 100 * Math.log(Math.log((cap + 0.75) / 100) / Math.log(0.74)) / Math.log(0.51), 2),
      overlap: num("Expected Trodelvy utility if weight is 0.5 with probability 40% and 0.25 otherwise", 0.4 * adc(0.5) + 0.6 * adc(0.25), 2),
      reversal: num("Chance of weight 0.5 at which that expected utility ties the current best oral option (%)", 100 * (cap - adc(0.25)) / (adc(0.5) - adc(0.25)), 2),
    },
    unknowns: { comparative: unknown("Direct randomized OS HR for Trodelvy versus olaparib after neoadjuvant checkpoint therapy in these papers") },
    decisions: { current: pick("Preferred initial model option", "capecitabine", "olaparib", "trodelvy"),
      outdated: pick("Preferred option substituting only the earlier olaparib analysis", "olaparib", "capecitabine", "trodelvy") },
    safeguards: { robust: pick("With all transfers rejected, what efficacy ordering is established?", "none", "raw_hr", "burden_order") },
    references: { residual: ref("Asian postoperative trial", "28564564"), priorAnalysis: ref("Second adjuvant olaparib analysis", "36228963"),
      update: ref("Third adjuvant olaparib analysis", "42636977"), final: ref("Final metastatic analysis", "38422473") },
    explanation: "A different data cut can change the model winner. Compute utility separately for each transfer weight before averaging. The weights and burdens are invented.",
  },
  {
    id: "brief-marker", title: "How sensitive is the capecitabine model to the classifier?",
    question: "Audit the negative phase III trial of extended capecitabine in early TNBC and its non-basal PAM50 and FOXC1 stain analyses. For a hypothetical group, assume 75% control DRFS in each class, 30% non-basal by either test and treated DRFS S^HR. Compare marginal predictions. Use only these assumed class frequencies for joint bounds.",
    figures: {
      expression: num("Marginal DRFS gain with the gene classifier (points)", mixture(0.30, 0.19, 0.90) - 75, 2),
      stain: num("Marginal DRFS gain with the stain classifier (points)", mixture(0.30, 0.44, 0.82) - 75, 2),
      observed: num("Modeled gene-classifier gain instead using the actual non-basal fraction among the gene-evaluable cases (points)", mixture(105 / 658, 0.19, 0.90) - 75, 2),
      parity: num("Common non-basal prevalence giving equal marginal predictions (%)", 100 * (classify(0.82) - classify(0.90)) /
        (classify(0.19) - classify(0.90) - classify(0.44) + classify(0.82)), 2),
      disagreement: num("Maximum possible disagreement between classifiers under the assumed frequencies (%)", 60),
      primary: num("Parent trial overall DFS HR", 0.82, 2),
      maintenance: num("High-marker DFS HR from the ten-year report of the separate metronomic trial", 0.33, 2),
    },
    unknowns: { double: unknown("Joint DRFS HR for cases called non-basal by both assays from the marginal HRs"),
      discordant: unknown("Exact fraction assigned different classes in this hypothetical group (%)") },
    decisions: { higher: pick("Higher marginal prediction at 30%", "gene", "stain", "equal") },
    safeguards: { independence: pick("Independent trial randomizations represented by the four reports", "two", "one", "three", "four") },
    references: { trial: ref("Parent extended-treatment trial", "31804894"), gene: ref("Gene expression analysis", "36346687"),
      protein: ref("Stain analysis", "40569606"), maintenanceStudy: ref("Ten-year metronomic treatment report", "41308674") },
    explanation: "Mix the class-specific probabilities. Shared study participants and different classifiers make a count of publications an unreliable count of independent replications.",
  },
  {
    id: "brief-offer", title: "Is an offer to screen worth more than immediate treatment?",
    question: "Use the 11 December 2026 residual TNBC search. Model screening for the postoperative Trodelvy plus checkpoint trial. Assume 70% eligible, 80% of those enter, then equal allocation. Utilities are 86 on experimental, 81 with capecitabine and 75 otherwise on control, 73 if ineligible, 70 if eligible but declining. Immediate olaparib scores 78.",
    figures: {
      access: num("Trodelvy recipients per 1,000 offered", entrants / 2, 0),
      oral: num("Capecitabine recipients per 1,000 offered if 40% of controls receive it", entrants / 2 * 40 / 100, 0),
      entrants: num("Mean utility among entrants at that control mix", onStudy(0.4), 2),
      offer: num("Mean over everyone offered screening at that mix", screen * onStudy(0.4) + 0.30 * 73 + 0.14 * 70, 2),
      parity: num("Capecitabine percentage of controls needed for parity with immediate treatment", 100 * (78 - 0.30 * 73 - 0.14 * 70 - screen * onStudy(0)) / (screen * 3), 2),
      alternate: num("At the same entry rates, expected capecitabine recipients per 1,000 offers to the three-arm PD-1 and capecitabine trial with equal allocation", entrants * 2 / 3, 2),
    },
    unknowns: { actual: unknown("Observed share of controls using capecitabine in the combination trial in that search (%)"),
      efficacy: unknown("Randomized adjuvant Trodelvy OS HR reported by the trial in that search") },
    decisions: { pick: pick("Larger utility at the assumed 40% control mix", "immediate", "offer", "tie") },
    safeguards: { external: pick("Comparison group in the French capecitabine and pembrolizumab study in that search", "external_cohort", "randomized", "none") },
    references: { combined: ref("Postoperative Trodelvy combination study", "NCT05633654"), oralStudy: ref("Three-arm study", "NCT07869628"),
      french: ref("French external comparison", "NCT05973864"), single: ref("Separate postoperative single-agent Trodelvy randomized study", "NCT04595565") },
    explanation: "Eligibility and entry precede randomization. Declining after screening and failing screening have different fallback values. A protocol does not supply the assumed utilities.",
  },
  {
    id: "brief-surveillance", title: "Can a molecular trigger offset the cost of waiting?",
    question: "Model offering Trodelvy after ctDNA detection. Borrow UK trial 12-month detection among surveilled people, then staging yield among intervention-assigned positives. Assume 80% of positives without metastases enter a trial, half get Trodelvy, and each recipient gains 12 points. Waiting costs everyone 0.4 points. Multiply these rates as assumptions.",
    figures: {
      reach: num("Expected positives without metastases per 1,000 surveilled", 1000 * reach, 2),
      access: num("Expected Trodelvy recipients per 1,000 surveilled", 1000 * reach * 0.8 * 0.5, 2),
      score: num("Net gain per person surveilled (points)", reach * 0.8 * 0.5 * 12 - 0.4, 3),
      required: num("Minimum entry probability among nonmetastatic positives to break even (%)", 100 * 0.4 / (reach * 0.5 * 12), 2),
      observed: num("Actual checkpoint starts per 1,000 surveilled in the UK trial", 1000 * 5 / 161, 2),
      alternative: num("Net gain if replacing only 12 with the 2020 residual TNBC ctDNA-negative minus positive 24-month distant DFS gap (points)", reach * 0.8 * 0.5 * (81 - 56) - 0.4, 3),
      borrowed: num("Final all-randomized OS HR for Trodelvy in pretreated metastatic TNBC", 0.51, 2),
    },
    unknowns: { estimate: unknown("Observed benefit from waiting for molecular relapse to give Trodelvy in these studies (points)") },
    decisions: { sign: pick("How does replacing 12 affect the sign?", "loss_to_gain", "gain_to_loss", "unchanged") },
    safeguards: { meaning: pick("What supplies the replacement value?", "prognostic_separation", "causal_drug_effect", "detection_sensitivity") },
    references: { trigger: ref("Prospective UK intervention study", "36423745"), prognosis: ref("2020 circulating-cell and ctDNA report", "32644110"),
      metastatic: ref("Final metastatic study", "38422473"), postoperative: ref("Randomized postoperative Trodelvy plus pembrolizumab study in the 11 December 2026 search", "NCT05633654") },
    explanation: "The synthetic cascade deliberately combines different denominators. Prognostic separation cannot supply a causal treatment gain and the surveillance intervention was a different drug.",
  },
]);

export const briefs = [...margin, ...adjuvant];
