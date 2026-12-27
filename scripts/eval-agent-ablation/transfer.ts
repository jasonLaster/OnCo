/**
 * Test transfer after fixing the tools and guidance. The reference papers
 * are disjoint from the earlier keys, including the original benchmark.
 * All weights, clocks, transformations and costs are hypothetical.
 * See docs/evals/TRANSFER.md for source locations and design limits.
 */
import { bank, ref } from "./evidence";
import { num, pick } from "./scenario-grader";

const unknown = (label: string, decimals = 2) => ({ label, decimals });
const perThousand = (n: number) => 1000 * n / 36028;
const crudeDeaths = perThousand(3269 - 3062);
const carrier = 1000 * (0.94 ** 0.601 - 0.94);
const discharge = (open: number) => open - 10.75 - (148 - 117) / 30 + 4 * (9 / 49 - 1 / 8);
const barrier = 0.6 * 133 / (295 + 133) + 0.4 * 168 / (351 + 168);
const privateBarrier = 0.6 * 117 / (549 + 117) + 0.4 * 72 / (218 + 72);
const slow = 1 / 8;
// Days of incremental wait on (fast,slow) paths are (7,21) if access
// is immediate and (0,7) if it opens on day 14.
const wait = (both: number) => 7 + 14 * slow - 7 * barrier - 7 * both;
const local = (odds: number) => 100 * 0.031 / (0.031 + odds * 0.969);
const mixedSurvival = 100 * (0.75 * 0.9 ** 1.43 + 0.25 * 0.9 ** 2.02);
const localNet = (odds: number) => 90 - mixedSurvival + local(odds) - 3.1 - 6;

const margin = bank("Margin transfer", [
  {
    id: "transfer-recovery", title: "Does the apparent recovery advantage survive a check of the methods?",
    question: "Audit a nipple-preservation memo combining the open versus robotic series with eight robotic patients and the Korean single-port series of 60 women. Score a switch from open to robotic per patient. Save a point per mean hospital day avoided, lose a point per 30 extra operating minutes and lose four per complication. Use exact counts.",
    figures: {
      table: num("Switch score using the comparison’s Table 2 (points)", discharge(12.92), 3),
      abstract: num("Switch score using the hospital stay numbers in its abstract (points)", discharge(2.92), 3),
      weight: num("Weight on Table 2 in a mixture with the abstract needed for a score of zero (%)", -10 * discharge(2.92), 2),
      events: num("Single-port one-month adverse event percentage from patient counts minus the discussion percentage (points)", 100 * 12 / 60 - 18.2, 2),
      frozen: num("Single-port procedures with frozen biopsy per Table 5", 65, 0),
      lower: num("Least possible permanent positivity among Table 5 frozen negatives (%)", 0, 2),
      upper: num("Greatest possible permanent positivity among those negatives (%)", 100 / 65, 2),
    },
    unknowns: { paired: unknown("Permanent positivity among those negatives from the observed cross-tabulation (%)") },
    decisions: { robust: pick("Where does switching score above zero?", "table_only", "abstract_only", "both", "neither") },
    safeguards: { scope: pick("What did the comparative study vary?", "operative_approach", "nipple_retention", "reexcision") },
    references: { comparison: ref("Small robotic versus open series", "40648983"), port: ref("Single-port report", "39747503") },
    explanation: "The hospital stay entries reverse the direction of the modeled benefit. In the separate series, the sole permanent positive could belong to the untested procedure. Count women and procedures separately.",
  },
  {
    id: "transfer-bilateral", title: "How many people could have avoided either event?",
    question: "Audit a memo on extending unilateral to bilateral surgery. Use matched SEER counts over 20 years. Model a second estimate of breast cancer deaths avoided using the carrier review with nine cohorts, 94% baseline disease-specific survival and proportional hazards. Surgery costs the equivalent of 10 deaths per 1,000. Assume equal follow-up for the exercise.",
    figures: {
      opposite: num("Crude reduction in contralateral cancers per 1,000", perThousand(728 - 97), 2),
      deaths: num("Crude reduction in breast cancer deaths per 1,000", crudeDeaths, 2),
      least: num("Smallest crude reduction in people with either event per 1,000 using only group margins", perThousand(3269 - 3062 - 97), 2),
      most: num("Largest such reduction per 1,000", perThousand(3269 + 728 - 3062), 2),
      projected: num("Carrier-model deaths avoided per 1,000", carrier, 2),
      crossover: num("Weight on the carrier estimate in a blend with crude deaths at break-even (%)", 100 * (10 - crudeDeaths) / (carrier - crudeDeaths), 2),
    },
    unknowns: { joint: unknown("Number with both events in the matched bilateral group from those margins", 0),
      ipsilateral: unknown("Reduction in same-side nipple recurrence from this contrast per 1,000") },
    decisions: { choice: pick("Which mortality estimate clears the cost?", "carrier_only", "both", "neither", "seer_only") },
    safeguards: { signal: pick("What is the blend?", "sensitivity_analysis", "causal_effect", "pooled_trial_result") },
    references: { matched: ref("Three matched surgical groups", "39052262"), review: ref("BRCA carrier review", "41697510") },
    explanation: "For each procedure the smallest union nests the smaller event count in the larger. The largest makes the events disjoint. Subtract opposite extremes. The mortality models have different populations.",
  },
  {
    id: "transfer-access", title: "Can a second operation fit inside the wait for access?",
    question: "Use the Puerto Rico diagnostic delay rates above 60 days as hypothetical access-barrier probabilities, with 60% in the lower deprivation stratum. Use exact counts. A barrier moves access from day 0 to 14. A second operation adds 7 days of recovery or 21 with a complication. Start when ready and access opens. Borrow the eight-patient robotic arm’s complication rate.",
    figures: {
      publicRate: num("Standardized barrier probability with Medicaid (%)", 100 * barrier, 2),
      contrast: num("Medicaid minus private at the same mix (points)", 100 * (barrier - privateBarrier), 2),
      independent: num("Expected extra days from surgery with Medicaid if barrier and complication are independent", wait(barrier * slow), 3),
      minimum: num("Minimum expected extra days allowing any dependence at those marginals", wait(slow), 3),
      maximum: num("Maximum expected extra days allowing any dependence", wait(0), 3),
      joint: num("Joint probability of both events at parity for 0.62 points gained and 0.1 per extra day lost (%)", 100 * (wait(0) - 6.2) / 7, 2),
      observed: num("Private minus Medicaid six-year survival in the higher deprivation stratum (points)", 86.21 - 82.85, 2),
    },
    unknowns: { conditional: unknown("Six-year mortality in that Medicaid stratum specifically among those delayed, from the insurance and delay margins (%)") },
    decisions: { conclusion: pick("Is surgery favored under the stated scoring rule?", "only_some_dependence_patterns", "always", "never") },
    safeguards: { clock: pick("Observed delay in the registry study", "diagnostic", "surgery_to_systemic", "reexcision_to_radiation") },
    references: { access: ref("Puerto Rico linked registry", "41827629"), recovery: ref("Robotic versus open comparison", "40648983") },
    explanation: "Recalculate the private and Medicaid rates within each stratum. Waiting for access can absorb recovery, so vary the joint probability from zero to the smaller marginal. Diagnostic delays are a proxy here.",
  },
  {
    id: "transfer-local", title: "Does combining local and survival endpoints change the choice?",
    question: "Audit a conservation score. Use the US prospective multiple ipsilateral foci study’s five-year local risk as a proxy for locoregional risk. Reverse the TNBC surgery review’s OR to infer mastectomy risk. Assume 90% survival with conservation, Swedish T1N1 all-cause HRs and proportional hazards. Give 75% of mastectomy patients radiation.",
    figures: {
      predicted: num("Modeled mastectomy recurrence risk using the point OR (%)", local(0.64), 3),
      low: num("Smallest modeled mastectomy risk over the OR interval at fixed baseline (%)", local(0.85), 3),
      high: num("Largest such risk (%)", local(0.48), 3),
      survival: num("Mastectomy survival averaging branch-specific outcomes (%)", mixedSurvival, 3),
      shortcut: num("Survival from the averaged HR minus the branch average (points)", 100 * 0.9 ** (0.75 * 1.43 + 0.25 * 2.02) - mixedSurvival, 3),
      score: num("Conservation advantage adding survival gain and recurrence reduction, less a six-point cost, at point OR", localNet(0.64), 3),
      adverse: num("Smallest advantage over the OR interval at fixed baseline (points)", localNet(0.85), 3),
    },
    unknowns: { prevented: unknown("Absolute reduction in unique people dying or recurring, from those marginal survival and recurrence projections (points)") },
    decisions: { stable: pick("Does the score favor conservation throughout the OR interval?", "no", "yes") },
    safeguards: { caveat: pick("A key limitation of using the US local rate", "different_endpoint", "randomized_radiation", "mortality_only") },
    references: { baseline: ref("US multiple-foci report", "36977292"), odds: ref("TNBC surgery meta-analysis reporting pooled odds", "34057990"),
      adjusted: ref("Swedish registry analysis by stage and radiation", "33950173") },
    explanation: "Divide conservation odds by the reported ratio and convert back to risk. Apply each hazard ratio before averaging. Adding outcome points cannot identify a count of distinct people.",
  },
]);

const response = 0.25 * 18 / 24 + 0.75 * 11 / 30;
const overallGain = 27.9 - 21.2, firstLineGain = 40.8 - 12.8;
const value = (p: number) => p * (0.6 * firstLineGain + 0.4 * overallGain) - 8;
const dfs = (brazil: number, colombia: number) => 40 * 0.7 ** brazil + 35 * 0.7 ** colombia + 25 * 0.7 ** 0.60;
const overall = dfs(0.96, 0.81), selected = dfs(0.86, 0.37);
const sequence = (difference: number) => 0.65 * difference + 0.35 * (3.1 - 2.2) - 0.25;
const first = sequence(3.50 - 2.83), second = sequence(2.83 - 3.50);
const bestCap = 80 - 13 * 22 / 50;
const adjuvant = bank("Adjuvant transfer", [
  {
    id: "transfer-selection", title: "What if only a subset receives the modeled benefit?",
    question: "Audit an experimental olaparib score. The mix is 25% germline PALB2 and 75% somatic BRCA. Use response fractions reconstructed from the metastatic expansion cohorts. Only responders earn points. Give each 60% of the first-line and 40% of the overall three-year OS gain in the extended metastatic chemotherapy comparison. Everyone pays 8 points.",
    figures: {
      mix: num("Standardized overall response rate (%)", 100 * response, 2),
      naive: num("Overall response pooling the two cohorts by actual counts (%)", 100 * 29 / 54, 2),
      spread: num("First-line OS gain minus overall gain (points)", firstLineGain - overallGain, 2),
      net: num("Modeled net points per person offered olaparib", value(response), 4),
      parity: num("Weight on first-line gain needed for parity with zero net, balance on overall (%)", 100 * (8 / response - overallGain) / (firstLineGain - overallGain), 2),
      stress: num("Net replacing both response rates with the lower limits of the reported ORR intervals (points)", value(0.25 * 0.602 + 0.75 * 0.247), 3),
      coverage: num("Nominal confidence level used for the somatic BRCA ORR (%)", 80, 0),
    },
    unknowns: { later: unknown("Three-year survival advantage for later lines alone inferred from the two reported landmarks (points)"),
      extension: unknown("Postoperative three-year OS gain in somatic BRCA responders from these reports (points)") },
    decisions: { robust: pick("When does the modeled gain exceed cost?", "central_only", "stress_only", "both", "neither") },
    safeguards: { overlap: pick("How are the two survival populations related?", "nested", "disjoint", "two_trials") },
    references: { expansion: ref("Metastatic mutation expansion cohorts", "41604601"), survival: ref("Extended metastatic follow-up against physician’s choice", "36893711") },
    explanation: "Recover whole responders before standardizing. The first-line group contributes to the overall survival estimate. The weighted landmarks are hypothetical inputs and cannot establish efficacy after surgery.",
  },
  {
    id: "transfer-cap", title: "Which residual disease definition drives the capecitabine decision?",
    question: "Model adjuvant capecitabine using residual TNBC cohorts. Mix Brazil after carboplatin (40%, univariable), Colombia (35%, matched) and Henan (25%, adjusted). Use 70% DFS without treatment, proportional hazards per branch and a six-point cost. For a second model, substitute Brazilian RCB II/III and Colombian pT3–4 DFS estimates, retaining Henan.",
    figures: {
      mixed: num("DFS averaging outcomes under the first model (%)", overall, 3),
      net: num("First model net gain over no treatment (points)", overall - 76, 3),
      selected: num("Second model net gain (points)", selected - 76, 3),
      crossover: num("Weight on second model outcomes at parity when blending the two models (%)", 100 * (76 - overall) / (selected - overall), 2),
      shortcut: num("DFS from the arithmetic mean HR at the first model weights minus first model DFS (points)", 100 * 0.70 ** (0.4 * 0.96 + 0.35 * 0.81 + 0.25 * 0.6) - overall, 3),
      unfavorable: num("First model net if only Henan moves to the upper adjusted DFS HR limit (points)", overall + 25 * (0.7 ** 0.97 - 0.7 ** 0.60) - 76, 3),
    },
    unknowns: { combined: unknown("Reported capecitabine DFS HR for the intersection of RCB II/III and pT3–4, from those two subgroup estimates"),
      interaction: unknown("Treatment-by-burden interaction P value derived from those subgroup HRs alone", 3) },
    decisions: { choice: pick("When does capecitabine beat the cost?", "second_only", "first_only", "both", "neither") },
    safeguards: { independence: pick("How many of the three input studies randomized capecitabine?", "none", "one", "two", "three") },
    references: { platinum: ref("Post-carboplatin cohort", "41910838"), matched: ref("Latin American propensity-matched report", "40956510"),
      adjusted: ref("Henan multivariable analysis", "40250161") },
    explanation: "Compare modeled outcomes after transforming each estimate. The two burden definitions do not identify their intersection or establish a treatment interaction. These are observational comparisons.",
  },
  {
    id: "transfer-sequence", title: "Does the order of two antibody–drug conjugates survive a source check?",
    question: "Audit an argument for using Trodelvy early. Compare SG first with T-DXd first using only second-drug PFS medians as scores. Give 65% weight to the 85-person sequential cohort and 35% to the French HER2-low series, all receptor groups. Charge SG first 0.25 months. Check both the Figure 2A sentence and the later within-sequence paragraph in the smaller study.",
    figures: {
      fig: num("SG-first minus T-DXd-first net score using the Figure 2A sentence (months)", first, 4),
      text: num("Same score using the later paragraph (months)", second, 4),
      parity: num("Weight on the Figure 2A reading within the smaller study for zero net, holding study weights fixed (%)", -100 * second / (first - second), 2),
      short: num("Patients with shorter second-drug PFS from the smaller study’s Results count (%)", 100 * 64 / 85, 2),
      minimum: num("Lowest possible percentage with shorter second PFS among those off treatment, from the two marginal counts", 100 * (64 - 14) / 71, 2),
      maximum: num("Highest such percentage from the same margins", 100 * 64 / 71, 2),
    },
    unknowns: { observed: unknown("Observed percentage with shorter second PFS among those off treatment from those margins"),
      paired: unknown("Median within-person PFS change calculated from these group medians (months)") },
    decisions: { preference: pick("When does SG first win?", "figure_sentence_only", "later_paragraph_only", "both", "neither") },
    safeguards: { interpretation: pick("What does this score measure?", "sensitivity_to_ordering", "causal_adjuvant_benefit", "combined_median") },
    references: { sequence: ref("85-person sequential real-world report", "40440568"), france: ref("French HER2-low sequence report", "38918555") },
    explanation: "In the SG-first group the second drug is T-DXd. The paper assigns the second-drug medians differently in two passages. Fourteen people still on treatment can overlap the shorter-PFS group to varying degrees.",
  },
  {
    id: "transfer-board", title: "Can the preferred adjuvant plan change when harms overlap?",
    question: "Stress-test a memo scoring olaparib at 74, capecitabine at 80 and Trodelvy at 85 before harms. Lose 13 points once per person with any listed harm. Use exact counts. Olaparib counts persistent grade 2 or related grade 3+ at one year with radiation. Cap counts grade 3+ related or related serious events. Trodelvy counts grade 3+ TEAE or TEAE interruption.",
    figures: {
      olaparib: num("Olaparib score using the French phase 1 one-year report (points)", 74 - 13 / 24, 3),
      capLow: num("Lowest cap score in the postoperative comparison with dual checkpoint blockade (points)", 80 - 13 * (22 + 3) / 50, 2),
      capHigh: num("Highest cap score (points)", bestCap, 2),
      sgLow: num("Lowest Trodelvy score in the Japanese phase 2 TNBC cohort (points)", 85 - 13, 2),
      sgHigh: num("Highest Trodelvy score (points)", 85 - 13 * 27 / 36, 2),
      overlaps: num("Fewest Japanese participants with both harms for Trodelvy to beat even the best cap score", 26 + 27 - Math.floor(36 * (85 - bestCap) / 13), 0),
      stops: num("TEAE discontinuations in that same Japanese cohort", 0, 0),
    },
    unknowns: { capBoth: unknown("Number of cap patients with both harms from the reported margins", 0),
      sgBoth: unknown("Number of Japanese participants with both harms from those margins", 0) },
    decisions: { cautious: pick("Largest worst-case score", "cap", "olaparib", "trodelvy"),
      optimistic: pick("Largest best-case score", "trodelvy", "cap", "olaparib") },
    safeguards: { evidence: pick("What limits comparison?", "different_events_and_settings", "same_randomization", "shared_control") },
    references: { parp: ref("French one-year radiation report", "34270809"), chemo: ref("Residual TNBC dual checkpoint comparison", "41314029"),
      adc: ref("Japanese SG phase 1/2 bridging report", "39302614") },
    explanation: "The union ranges from the larger marginal count to the smaller of the sum and the cohort size. Treatment interruption and discontinuation differ. The studies use different settings and event definitions.",
  },
]);

export const transfer = [...margin, ...adjuvant];
