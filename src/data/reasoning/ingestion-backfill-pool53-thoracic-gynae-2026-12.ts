import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { sensitive } from "./ovarian-recurrent/situations";

// SHA-256 of the Europe PMC fullTextXML responses before parsing.
// PMC12232261 78e4422d624e7be9e25542657a5d2aaf8773199cbd794308d3285baeef452a45
// PMC10957481 04c6960f68a9ced8a7bcf4c0fc6fafe97ac9dc51d2cd033adcaf970006d9db16
// PMC13293683 4356efcf02c7e603c2d5636d5f5f4be42568ee8cc232b478003c25cdea20a57f
// PMC5516140 d7c74377098c558f40804be4ff41c5d4da739d4bd36412f960ee9acc5f04dea6

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { bindings: [], claims: [], cohorts, defeaters: [] };
}

const endometrial = addition([]);
const lung = addition([
  { id: "p53-h-treated", trial: "nct03334617", description: "Previously treated advanced NSCLC in the four reported HUDSON modules", n: 268 },
  { id: "p53-h-cer", trial: "nct03334617", description: "Durvalumab and ceralasertib", n: 79, containedIn: "p53-h-treated" },
  { id: "p53-h-pool", trial: "nct03334617", description: "Durvalumab with olaparib, danvatirsen or oleclumab", n: 189, containedIn: "p53-h-treated" },
  { id: "p53-h-ola", trial: "nct03334617", description: "Durvalumab and olaparib", n: 87, containedIn: "p53-h-pool" },
  { id: "p53-h-dan", trial: "nct03334617", description: "Durvalumab and danvatirsen", n: 45, containedIn: "p53-h-pool" },
  { id: "p53-h-ole", trial: "nct03334617", description: "Durvalumab and oleclumab", n: 57, containedIn: "p53-h-pool" },
  { id: "p53-h-atm", trial: "nct03334617", description: "Durvalumab and ceralasertib, ATM-altered, biomarker-matched", n: 23, containedIn: "p53-h-cer" },
  { id: "p53-h-primary", trial: "nct03334617", description: "Durvalumab and ceralasertib, biomarker-unmatched with primary resistance", n: 23, containedIn: "p53-h-cer" },
  { id: "p53-h-acquired", trial: "nct03334617", description: "Durvalumab and ceralasertib, biomarker-unmatched with acquired resistance", n: 33, containedIn: "p53-h-cer" },
  { id: "p53-h-hrr", trial: "nct03334617", description: "Olaparib combination in patients with a homologous recombination repair gene mutation", containedIn: "p53-h-ola" },
  { id: "p53-h-lkb", trial: "nct03334617", description: "Olaparib combination in patients with an STK11 or LKB1 alteration", containedIn: "p53-h-ola" },
  { id: "p53-h-op", trial: "nct03334617", description: "Olaparib combination in patients with primary resistance without a biomarker match", containedIn: "p53-h-ola" },
  { id: "p53-h-oa", trial: "nct03334617", description: "Olaparib combination in patients with acquired resistance without a biomarker match", containedIn: "p53-h-ola" },
  { id: "p53-h-cer-resistant", trial: "nct03334617", description: "Durvalumab and ceralasertib, patients with primary resistance to prior immunotherapy across matching categories", containedIn: "p53-h-cer" },
  { id: "p53-h-pool-resistant", trial: "nct03334617", description: "Durvalumab with olaparib, danvatirsen or oleclumab, patients with primary resistance to prior immunotherapy across matching categories", containedIn: "p53-h-pool" },
  { id: "p53-h-cer-acq", trial: "nct03334617", description: "Durvalumab and ceralasertib, patients with acquired resistance to prior immunotherapy across matching categories", containedIn: "p53-h-cer" },
  { id: "p53-h-pool-acq", trial: "nct03334617", description: "Durvalumab with olaparib, danvatirsen or oleclumab, patients with acquired resistance to prior immunotherapy across matching categories", containedIn: "p53-h-pool" },
  { id: "p53-h-cer-negative", trial: "nct03334617", description: "Durvalumab and ceralasertib, all patients with PD-L1-negative tumours", containedIn: "p53-h-cer" },
  { id: "p53-h-pool-negative", trial: "nct03334617", description: "Durvalumab with olaparib, danvatirsen or oleclumab, all patients with PD-L1-negative tumours", containedIn: "p53-h-pool" },
  { id: "p53-h-cer-positive", trial: "nct03334617", description: "Durvalumab and ceralasertib, all patients with PD-L1-positive tumours", containedIn: "p53-h-cer" },
  { id: "p53-h-pool-positive", trial: "nct03334617", description: "Durvalumab with olaparib, danvatirsen or oleclumab, all patients with PD-L1-positive tumours", containedIn: "p53-h-pool" },
  { id: "p53-h-cer-squamous", trial: "nct03334617", description: "Durvalumab and ceralasertib, all patients with squamous histology", containedIn: "p53-h-cer" },
  { id: "p53-h-pool-squamous", trial: "nct03334617", description: "Durvalumab with olaparib, danvatirsen or oleclumab, all patients with squamous histology", containedIn: "p53-h-pool" },
  { id: "p53-h-cer-nonsquamous", trial: "nct03334617", description: "Durvalumab and ceralasertib, all patients with nonsquamous histology", containedIn: "p53-h-cer" },
  { id: "p53-h-pool-nonsquamous", trial: "nct03334617", description: "Durvalumab with olaparib, danvatirsen or oleclumab, all patients with nonsquamous histology", containedIn: "p53-h-pool" },
  { id: "p53-l-safety", trial: "luminosity", description: "LUMINOSITY participants in the updated safety analysis at the February 2024 cutoff", n: 172, overlapsWith: ["luminosity-high-stop-cohort"] },
  { id: "p53-l-eval", trial: "luminosity", description: "Treated patients with c-Met protein overexpression", n: 168, containedIn: "p53-l-safety" },
  { id: "p53-l-high", trial: "luminosity", description: "High c-Met expression at the updated cutoff", n: 84, containedIn: "p53-l-eval", overlapsWith: ["luminosity-high-cohort"] },
  { id: "p53-l-int", trial: "luminosity", description: "Intermediate c-Met expression at the updated cutoff", n: 84, containedIn: "p53-l-eval" },
  { id: "p53-l-platinum", trial: "luminosity", description: "Previous treatment with platinum chemotherapy", n: 164, containedIn: "p53-l-eval" },
  { id: "p53-l-ici", trial: "luminosity", description: "Previous treatment with checkpoint inhibitors", n: 135, containedIn: "p53-l-eval", overlapsWith: ["p53-l-platinum"] },
  { id: "p53-l-both", trial: "luminosity", description: "Previous treatment with both platinum chemotherapy and checkpoint inhibitors", n: 132, containedIn: ["p53-l-platinum", "p53-l-ici"] },
]);
const ovarian = addition([
  { id: "p53-m-treated", trial: "nct04969887", description: "MoST-CIRCUIT participants with advanced ovarian or endometrial clear cell cancer who received nivolumab and ipilimumab", n: 28 },
  { id: "p53-m-eval", trial: "nct04969887", description: "Patients evaluable for response", n: 26, containedIn: "p53-m-treated" },
  { id: "p53-m-ov", trial: "nct04969887", description: "Evaluable ovarian clear cell cancers", n: 22, containedIn: "p53-m-eval" },
  { id: "p53-m-en", trial: "nct04969887", description: "Evaluable endometrial clear cell cancers", containedIn: "p53-m-eval" },
  { id: "p53-m-naive", trial: "nct04969887", description: "Chemotherapy-naïve evaluable patients", containedIn: "p53-m-eval" },
  { id: "p53-m-prior", trial: "nct04969887", description: "Previously treated evaluable patients", containedIn: "p53-m-eval" },
  { id: "p53-m-mut", trial: "nct04969887", description: "ARID1A-mutated tumours", n: 11, containedIn: "p53-m-ov" },
  { id: "p53-m-wt", trial: "nct04969887", description: "ARID1A wild-type tumours", containedIn: "p53-m-ov" },
  { id: "p53-m-induction", trial: "nct04969887", description: "Patients who completed induction", n: 14, containedIn: "p53-m-treated" },
  { id: "p53-i-qol", trial: "nct00532194", description: "All ICON6 participants in the quality-of-life substudy", n: 456, overlapsWith: ["icon-relapse-os-cohort"] },
  { id: "p53-i-ac", trial: "nct00532194", description: "ICON6 maintenance and reference groups", containedIn: "p53-i-qol" },
  { id: "p53-i-paired", trial: "nct00532194", description: "Patients with baseline and one-year questionnaires", n: 235, containedIn: "p53-i-qol" },
  { id: "p53-i-ascites", trial: "nct00532194", description: "Baseline ascites", containedIn: "p53-i-qol" },
  { id: "p53-i-mid", trial: "nct00532194", description: "Patients with baseline and midpoint questionnaires", containedIn: "p53-i-qol" },
  { id: "p53-i-late", trial: "nct00532194", description: "Patients with end-of-chemotherapy and one-year questionnaires", containedIn: "p53-i-qol" },
  { id: "p53-i-tox", trial: "nct00532194", description: "Patients who stopped treatment for toxicity within a year", containedIn: "p53-i-qol" },
  { id: "p53-i-sensitivity", trial: "nct00532194", description: "Paired assessments excluding those who stopped because of toxicity", containedIn: "p53-i-paired" },
]);

const orr = "objective-response", cr = "complete-response", os = "overall-survival", pfs = "progression-free-survival";
const ae = "adverse-event", stop = "treatment-discontinuation", care = "treatment-received", qol = "quality-of-life";
type Clock = NonNullable<ClaimInput["outcome"]>["timeOrigin"];
type Note = "analysis" | "subgroup" | "immature" | "imprecise";
const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });

function report(slice: SliceAddition, prefix: string, situation: Situation, intervention: InterventionItem[],
  comparator: InterventionItem[] = [], population: ResultBindingInput["population"] = situation) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string, ...notes: (Note | Clock)[]) => {
    const result = prefix + key;
    const id = result + "-claim";
    const single = !comparator.length;
    const applicability: Record<string, string> = {};
    let timeOrigin: Clock | undefined;
    for (const note of notes) {
      if (note === "analysis" || note === "subgroup" || note === "immature" || note === "imprecise") applicability[note] = limit;
      else timeOrigin = note;
    }
    if (Array.isArray(population)) {
      applicability.cancer = "This estimate pools ovarian and endometrial clear cell cancers. It cannot give the rate for ovarian cancer alone.";
    }
    slice.bindings.push({ result, population, endpoint, intervention, comparator, comparatorKind: single ? "none" : "active" });
    slice.claims.push({
      id, statement, situation, intervention, comparator, outcome: { endpoint, timeOrigin },
      kind: endpoint === ae || endpoint === stop ? "safety" : single ? "rate" : "effect",
      evidence: [{ result, inference: single ? "single-arm" : "randomized-comparison", direction: "supports", applicability }],
    });
    slice.defeaters.push({
      id: result + "-limit", kind: "undercutting", status: "residual", target: { claim: id }, basis: { result }, statement: limit,
    });
    if (single) slice.defeaters.push({
      id: result + "-no-control", kind: "undercutting", status: "open", target: { claim: id }, basis: { result },
      statement: "There was no control group for this estimate. It cannot establish how these patients would have fared with another treatment.",
    });
  };
}

// MoST-CIRCUIT. Pooled claims are indexed with the ovarian cohort and carry both sites in their bindings.
const ovary: Situation = { cancer: "clear-cell-ovarian-cancer", performanceStatus: ["0-1"] };
const endo: Situation = { cancer: "advanced-recurrent-endometrial-cancer", performanceStatus: ["0-1"] };
const dual = ["nivolumab", "ipilimumab"];
const most = report(ovarian, "p53-m-", ovary, dual, [], [ovary, endo]);
const mostOvary = report(ovarian, "p53-m-", ovary, dual);
const mostEndo = report(endometrial, "p53-m-", endo, dual);
const selection = "The response analysis included only evaluable patients. Patients with active brain metastases or a history of autoimmune disease were excluded.";
const small = "The study enrolled few patients with endometrial cancer. The wide intervals do not establish a difference between primary sites.";
const mostTime = "Follow-up was short and the paper does not specify when the survival clock started. Estimates may change with longer observation.";
const history = "Prior chemotherapy was not assigned. The study reported no significant difference in response according to treatment history.";
const genomics = "The small exploratory biomarker analysis could not establish whether ARID1A status predicts benefit from this combination.";
const mostSafety = "The safety population included everyone treated. The small sample limits precision, and investigators could not isolate the contribution of each drug.";
const induction = "Only patients completing induction were counted here. Others had already progressed, stopped or switched treatment.";
most("orr", orr, "In the combined clear cell cohort, 14 of 26 evaluable patients responded to nivolumab and ipilimumab (54%).", selection);
mostOvary("orr-ov", orr, "In the ovarian clear cell subgroup, 55% responded to nivolumab and ipilimumab.", small, "subgroup");
mostEndo("orr-en", orr, "In the endometrial clear cell subgroup, 50% responded to nivolumab and ipilimumab.", small, "subgroup");
most("pfs6", pfs, "Estimated six-month progression-free survival was 58% in the combined clear cell cohort.", mostTime, "not-stated");
most("pfs", pfs, "Median progression-free survival was 10 months in the combined clear cell cohort.", mostTime, "not-stated");
most("os", os, "Median overall survival had not been reached in the combined clear cell cohort at a median follow-up of 11.2 months.", mostTime, "immature", "not-stated");
most("orr-naive", orr, "Among chemotherapy-naïve patients in the combined clear cell cohort, 44% responded to nivolumab and ipilimumab.", history, "subgroup");
most("orr-prior", orr, "Among previously treated patients in the combined clear cell cohort, 58% responded to nivolumab and ipilimumab.", history, "subgroup");
mostOvary("orr-mut", orr, "Among patients with ARID1A-mutated ovarian clear cell cancer, 45% responded to nivolumab and ipilimumab.", genomics, "subgroup", "analysis");
mostOvary("orr-wt", orr, "Among patients with ARID1A wild-type ovarian clear cell cancer, 64% responded to nivolumab and ipilimumab.", genomics, "subgroup", "analysis");
most("immune", ae, "Immune-related adverse events of any grade occurred in 22 of 28 patients in the combined clear cell cohort.", mostSafety);
most("severe", ae, "Immune-related adverse events of grade 3 or higher occurred in 10 of 28 patients in the combined clear cell cohort.", mostSafety);
most("myocarditis", ae, "One of 28 patients in the combined clear cell cohort died from immune-mediated myocarditis.", mostSafety);
most("cr", cr, "Three of the 26 evaluable patients in the combined clear cell cohort had a complete response.", selection);
most("maintenance", care, "Of the 14 patients completing induction for clear cell cancer, 12 started maintenance nivolumab.", induction);

// HUDSON used different entry criteria and data cutoffs across modules. The pooled modules had no shared control.
const nsclc: Situation = { cancer: "nsclc", phase: ["metastatic-later-line"], performanceStatus: ["0-1"] };
const cer = report(lung, "p53-h-", nsclc, ["durvalumab", "ceralasertib"]);
const pooled = report(lung, "p53-h-", nsclc, ["durvalumab", strategy("olaparib-or-danvatirsen-or-oleclumab")]);
const ola = report(lung, "p53-h-", nsclc, ["durvalumab", "olaparib"]);
const dan = report(lung, "p53-h-", nsclc, ["durvalumab", strategy("danvatirsen-combination")]);
const ole = report(lung, "p53-h-", nsclc, ["durvalumab", "oleclumab"]);
const allocation = "Biomarker findings and prior resistance guided allocation. The observed response rates cannot rank the regimens.";
const pooledLimit = "The pooled estimate combines olaparib, danvatirsen and oleclumab partners with different selection criteria and follow-up. It cannot describe an individual regimen.";
const hudsonTime = "The intervals use an 80% confidence level. Follow-up among censored patients differed between the ceralasertib and pooled groups.";
const subsets = "These analyses combine patients across matching categories within a regimen. Patients were not randomly allocated, so outcomes cannot establish a treatment advantage.";
const matching = "The biomarker and resistance cohorts were small and selected differently. Their outcomes cannot establish that the marker predicts treatment benefit.";
const exposure = "Treatment duration differed across modules. Events after dosing can also reflect other illnesses, and attribution to treatment required clinical judgement.";
const fatal = "Investigators attributed none of these fatal events to treatment. A death after starting treatment does not establish causation.";
cer("cer-orr", orr, "In HUDSON, 11 of 79 patients receiving durvalumab and ceralasertib had a confirmed partial response (13.9%).", allocation);
cer("cer-os", os, "In HUDSON, median overall survival was 17.4 months with durvalumab and ceralasertib.", hudsonTime, "start-of-treatment");
cer("cer-pfs", pfs, "In HUDSON, median progression-free survival was 5.8 months with durvalumab and ceralasertib.", hudsonTime, "start-of-treatment");
pooled("pool-orr", orr, "In HUDSON, 5 of 189 patients receiving the pooled durvalumab combinations without ceralasertib had a confirmed partial response (2.6%).", pooledLimit);
pooled("pool-os", os, "In HUDSON, median overall survival was 9.4 months with the pooled durvalumab combinations without ceralasertib.", hudsonTime, "start-of-treatment");
pooled("pool-pfs", pfs, "In HUDSON, median progression-free survival was 2.7 months with the pooled durvalumab combinations without ceralasertib.", hudsonTime, "start-of-treatment");
cer("atm-orr", orr, "With durvalumab and ceralasertib, 6 of 23 patients in the ATM-altered group responded (26.1%).", matching, "subgroup");
cer("atm-pfs", pfs, "With durvalumab and ceralasertib, median progression-free survival was 8.4 months in the ATM-altered group.", matching, "subgroup", "start-of-treatment");
cer("atm-os", os, "With durvalumab and ceralasertib, median overall survival was 22.8 months in the ATM-altered group.", matching, "subgroup", "start-of-treatment");
cer("primary-orr", orr, "With durvalumab and ceralasertib, 3 of 23 patients in the primary resistance group without a biomarker match responded (13%).", matching, "subgroup");
cer("primary-pfs", pfs, "With durvalumab and ceralasertib, median progression-free survival was 4.6 months in the primary resistance group without a biomarker match.", matching, "subgroup", "start-of-treatment");
cer("primary-os", os, "With durvalumab and ceralasertib, median overall survival was 12 months in the primary resistance group without a biomarker match.", matching, "subgroup", "start-of-treatment");
cer("acquired-orr", orr, "With durvalumab and ceralasertib, 2 of 33 patients in the acquired resistance group without a biomarker match responded (6.1%).", matching, "subgroup");
cer("acquired-pfs", pfs, "With durvalumab and ceralasertib, median progression-free survival was 4.6 months in the acquired resistance group without a biomarker match.", matching, "subgroup", "start-of-treatment");
cer("acquired-os", os, "With durvalumab and ceralasertib, median overall survival was 19.1 months in the acquired resistance group without a biomarker match.", matching, "subgroup", "start-of-treatment");
ola("ola-orr", orr, "In HUDSON, 4.6% of patients receiving durvalumab and olaparib responded.", allocation);
ola("hrr-orr", orr, "With durvalumab and olaparib, the response rate was 9.5% in patients with a homologous recombination repair gene mutation.", matching, "subgroup");
ola("lkb-orr", orr, "With durvalumab and olaparib, the response rate was 4.8% in patients with an STK11 or LKB1 alteration.", matching, "subgroup");
ola("op-orr", orr, "With durvalumab and olaparib, the response rate was 0% in patients with primary resistance without a biomarker match.", matching, "subgroup");
ola("oa-orr", orr, "With durvalumab and olaparib, the response rate was 4.3% in patients with acquired resistance without a biomarker match.", matching, "subgroup");
dan("dan-orr", orr, "No objective responses were seen among 45 patients receiving durvalumab and danvatirsen.", allocation);
ole("ole-orr", orr, "One of 57 patients receiving durvalumab and oleclumab had a partial response (1.8%).", allocation);
cer("cer-any", ae, "Treatment-emergent adverse events occurred in 93.7% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-any", ae, "Treatment-emergent adverse events occurred in 89.9% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-high", ae, "Grade 3 or higher treatment-emergent adverse events occurred in 44.3% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-high", ae, "Grade 3 or higher treatment-emergent adverse events occurred in 51.3% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-related", ae, "Treatment-related adverse events occurred in 75.9% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-related", ae, "Treatment-related adverse events occurred in 71.4% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-related-high", ae, "Grade 3 or higher treatment-related adverse events occurred in 20.3% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-related-high", ae, "Grade 3 or higher treatment-related adverse events occurred in 30.2% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-serious", ae, "Serious adverse events occurred in 36.7% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-serious", ae, "Serious adverse events occurred in 34.4% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-related-serious", ae, "Serious treatment-related adverse events occurred in 12.7% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-related-serious", ae, "Serious treatment-related adverse events occurred in 9% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-stop", stop, "Discontinuation due to treatment-related adverse events occurred in 7.6% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-stop", stop, "Discontinuation due to treatment-related adverse events occurred in 10.1% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-fatal", ae, "Fatal treatment-emergent adverse events occurred in 2.5% of patients receiving durvalumab and ceralasertib in HUDSON.", fatal);
pooled("pool-fatal", ae, "Fatal treatment-emergent adverse events occurred in 2.6% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", fatal);
cer("cer-gi", ae, "Treatment-related gastrointestinal disorders occurred in 58.2% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-gi", ae, "Treatment-related gastrointestinal disorders occurred in 34.9% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-metabolic", ae, "Treatment-related metabolism and nutrition disorders occurred in 25.3% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-metabolic", ae, "Treatment-related metabolism and nutrition disorders occurred in 10.1% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-nervous", ae, "Treatment-related nervous system disorders occurred in 19% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-nervous", ae, "Treatment-related nervous system disorders occurred in 4.8% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-nausea", ae, "Treatment-related nausea occurred in 50.6% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-nausea", ae, "Treatment-related nausea occurred in 22.2% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-vomiting", ae, "Treatment-related vomiting occurred in 27.8% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-vomiting", ae, "Treatment-related vomiting occurred in 11.1% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-appetite", ae, "Treatment-related decreased appetite occurred in 21.5% of patients receiving durvalumab and ceralasertib in HUDSON.", exposure);
pooled("pool-appetite", ae, "Treatment-related decreased appetite occurred in 7.4% of patients receiving the pooled durvalumab combinations without ceralasertib in HUDSON.", pooledLimit);
cer("cer-platelets", ae, "Grade 3 or higher treatment-related thrombocytopenia occurred in 5.1% of patients receiving durvalumab and ceralasertib.", exposure);
ola("ola-anaemia", ae, "Grade 3 or higher treatment-related anaemia occurred in 13.8% of patients receiving durvalumab and olaparib.", exposure);
dan("dan-alt", ae, "Grade 3 or higher treatment-related elevated alanine aminotransferase occurred in 11.1% of patients receiving durvalumab and danvatirsen.", exposure);
dan("dan-platelets", ae, "Grade 3 or higher treatment-related thrombocytopenia occurred in 8.9% of patients receiving durvalumab and danvatirsen.", exposure);
cer("cer-resistant-pfs", pfs, "Across matching categories in patients with primary resistance to prior immunotherapy, median progression-free survival was 6 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-resistant-os", os, "Across matching categories in patients with primary resistance to prior immunotherapy, median overall survival was 12.6 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-resistant-pfs", pfs, "Across matching categories in patients with primary resistance to prior immunotherapy, median progression-free survival was 1.8 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-resistant-os", os, "Across matching categories in patients with primary resistance to prior immunotherapy, median overall survival was 6.3 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-acq-pfs", pfs, "Across matching categories in patients with acquired resistance to prior immunotherapy, median progression-free survival was 5.8 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-acq-os", os, "Across matching categories in patients with acquired resistance to prior immunotherapy, median overall survival was 19.1 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-acq-pfs", pfs, "Across matching categories in patients with acquired resistance to prior immunotherapy, median progression-free survival was 2.8 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-acq-os", os, "Across matching categories in patients with acquired resistance to prior immunotherapy, median overall survival was 12.6 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-negative-pfs", pfs, "Among patients with PD-L1-negative tumours, median progression-free survival was 7.5 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-negative-os", os, "Among patients with PD-L1-negative tumours, median overall survival was 20.3 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-negative-pfs", pfs, "Among patients with PD-L1-negative tumours, median progression-free survival was 2.1 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-negative-os", os, "Among patients with PD-L1-negative tumours, median overall survival was 10.7 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-positive-pfs", pfs, "Among patients with PD-L1-positive tumours, median progression-free survival was 4.6 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-positive-os", os, "Among patients with PD-L1-positive tumours, median overall survival was 14.2 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-positive-pfs", pfs, "Among patients with PD-L1-positive tumours, median progression-free survival was 3 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-positive-os", os, "Among patients with PD-L1-positive tumours, median overall survival was 9.7 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-squamous-pfs", pfs, "Among patients with squamous histology, median progression-free survival was 4.8 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-squamous-os", os, "Among patients with squamous histology, median overall survival was 15.9 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-squamous-pfs", pfs, "Among patients with squamous histology, median progression-free survival was 2.6 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-squamous-os", os, "Among patients with squamous histology, median overall survival was 6 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-nonsquamous-pfs", pfs, "Among patients with nonsquamous histology, median progression-free survival was 6 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
cer("cer-nonsquamous-os", os, "Among patients with nonsquamous histology, median overall survival was 18.8 months with durvalumab and ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-nonsquamous-pfs", pfs, "Among patients with nonsquamous histology, median progression-free survival was 2.7 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");
pooled("pool-nonsquamous-os", os, "Among patients with nonsquamous histology, median overall survival was 10.8 months with the pooled durvalumab combinations without ceralasertib.", subsets, "subgroup", "start-of-treatment");

// LUMINOSITY added patients at this cut. The high-expression cohort overlaps the original report but grew from 78 to 84.
const teliso = report(lung, "p53-l-", nsclc, ["telisotuzumab-vedotin"]);
teliso("off", "treatment-discontinuation", "By the updated LUMINOSITY cutoff, 167 of 172 patients with advanced lung cancer had stopped telisotuzumab vedotin.", "This includes all reasons for stopping treatment. It does not measure how often side effects caused discontinuation.");
const review = "Central review counted patients without a postbaseline assessment as nonresponders. The efficacy analysis required c-Met protein overexpression.";
const updated = "The updated population includes patients from the original report. The article gives no explicit survival time origin and excludes active brain metastases.";
const previous = "The prior-treatment groups overlap. Their outcomes cannot establish whether earlier treatment changed the effect of telisotuzumab vedotin.";
const drugEvents = "The safety analysis included all treated patients. Investigators judged treatment relatedness, and the study excluded some patients with prior lung inflammation.";
const nerve = "The grouped neuropathy search includes multiple terms. Its frequency can differ from reports of peripheral sensory neuropathy alone.";
const ocular = "The ocular surface category includes several conditions that may occur in the same patient. Individual event rates cannot be added.";
const lungEvents = "The broad search for lung events and the committee review used different definitions. The protocol recommended stopping for grade 2 or higher interstitial lung disease.";
const fatalLung = "Investigators attributed one death to interstitial lung disease and two to cancer progression. The committee classification alone cannot establish the cause of death.";
teliso("eval-orr", orr, "In the updated LUMINOSITY analysis, 29.2% of patients with c-Met overexpression responded to telisotuzumab vedotin.", review);
teliso("eval-pfs", pfs, "In the updated LUMINOSITY analysis, median progression-free survival was 5.6 months for patients with c-Met overexpression.", updated, "not-stated");
teliso("eval-pfs-rate", pfs, "In the updated LUMINOSITY analysis, estimated progression-free survival at 6 months was 46.3% for patients with c-Met overexpression.", updated, "not-stated");
teliso("eval-os", os, "In the updated LUMINOSITY analysis, median overall survival was 14.2 months for patients with c-Met overexpression.", updated, "not-stated");
teliso("eval-os-rate", os, "In the updated LUMINOSITY analysis, estimated overall survival at 12 months was 55.1% for patients with c-Met overexpression.", updated, "not-stated");
teliso("high-orr", orr, "In the updated LUMINOSITY analysis, 34.5% of patients with high c-Met expression responded to telisotuzumab vedotin.", review, "subgroup");
teliso("high-pfs", pfs, "In the updated LUMINOSITY analysis, median progression-free survival was 5.5 months for patients with high c-Met expression.", updated, "subgroup", "not-stated");
teliso("high-pfs-rate", pfs, "In the updated LUMINOSITY analysis, estimated progression-free survival at 6 months was 43.3% for patients with high c-Met expression.", updated, "subgroup", "not-stated");
teliso("high-os", os, "In the updated LUMINOSITY analysis, median overall survival was 14.3 months for patients with high c-Met expression.", updated, "subgroup", "not-stated");
teliso("high-os-rate", os, "In the updated LUMINOSITY analysis, estimated overall survival at 12 months was 55.6% for patients with high c-Met expression.", updated, "subgroup", "not-stated");
teliso("int-orr", orr, "In the updated LUMINOSITY analysis, 23.8% of patients with intermediate c-Met expression responded to telisotuzumab vedotin.", review, "subgroup");
teliso("int-pfs", pfs, "In the updated LUMINOSITY analysis, median progression-free survival was 5.9 months for patients with intermediate c-Met expression.", updated, "subgroup", "not-stated");
teliso("int-pfs-rate", pfs, "In the updated LUMINOSITY analysis, estimated progression-free survival at 6 months was 49.3% for patients with intermediate c-Met expression.", updated, "subgroup", "not-stated");
teliso("int-os", os, "In the updated LUMINOSITY analysis, median overall survival was 14.2 months for patients with intermediate c-Met expression.", updated, "subgroup", "not-stated");
teliso("int-os-rate", os, "In the updated LUMINOSITY analysis, estimated overall survival at 12 months was 54.6% for patients with intermediate c-Met expression.", updated, "subgroup", "not-stated");
teliso("platinum-orr", orr, "After previous treatment with platinum chemotherapy, 48 of 164 patients responded to telisotuzumab vedotin (29.3%).", previous, "subgroup");
teliso("platinum-pfs", pfs, "For patients previously treated with platinum chemotherapy, median progression-free survival on telisotuzumab vedotin was 5.6 months.", previous, "subgroup", "not-stated");
teliso("platinum-os", os, "For patients previously treated with platinum chemotherapy, median overall survival on telisotuzumab vedotin was 14.3 months.", previous, "subgroup", "not-stated");
teliso("ici-orr", orr, "After previous treatment with checkpoint inhibitors, 39 of 135 patients responded to telisotuzumab vedotin (28.9%).", previous, "subgroup");
teliso("ici-pfs", pfs, "For patients previously treated with checkpoint inhibitors, median progression-free survival on telisotuzumab vedotin was 5.9 months.", previous, "subgroup", "not-stated");
teliso("ici-os", os, "For patients previously treated with checkpoint inhibitors, median overall survival on telisotuzumab vedotin was 14.3 months.", previous, "subgroup", "not-stated");
teliso("both-orr", orr, "After previous treatment with both platinum chemotherapy and checkpoint inhibitors, 38 of 132 patients responded to telisotuzumab vedotin (28.8%).", previous, "subgroup");
teliso("both-pfs", pfs, "For patients previously treated with both platinum chemotherapy and checkpoint inhibitors, median progression-free survival on telisotuzumab vedotin was 6.0 months.", previous, "subgroup", "not-stated");
teliso("both-os", os, "For patients previously treated with both platinum chemotherapy and checkpoint inhibitors, median overall survival on telisotuzumab vedotin was 14.3 months.", previous, "subgroup", "not-stated");
teliso("any", ae, "Treatment-emergent adverse events occurred in 97.1% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("high", ae, "Grade 3 or higher treatment-emergent adverse events occurred in 57% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("related", ae, "Treatment-related adverse events occurred in 81.4% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("related-high", ae, "Grade 3 or higher treatment-related adverse events occurred in 28.5% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("sensory", ae, "Treatment-related peripheral sensory neuropathy occurred in 30.8% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("sensory-high", ae, "Grade 3 or higher treatment-related peripheral sensory neuropathy occurred in 7% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("oedema", ae, "Treatment-related peripheral oedema occurred in 16.3% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("oedema-high", ae, "Grade 3 or higher treatment-related peripheral oedema occurred in 1.7% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("fatigue", ae, "Treatment-related fatigue occurred in 14% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("fatigue-high", ae, "Grade 3 or higher treatment-related fatigue occurred in 2.3% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("appetite", ae, "Treatment-related decreased appetite occurred in 11.6% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("appetite-high", ae, "Grade 3 or higher treatment-related decreased appetite occurred in 0.6% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("alt", ae, "Treatment-related increased alanine aminotransferase occurred in 11% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("alt-high", ae, "Grade 3 or higher treatment-related increased alanine aminotransferase occurred in 3.5% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("pneumonitis", ae, "Treatment-related pneumonitis occurred in 10.5% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("pneumonitis-high", ae, "Grade 3 or higher treatment-related pneumonitis occurred in 2.9% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("albumin", ae, "Treatment-related hypoalbuminaemia occurred in 10.5% of patients treated with telisotuzumab vedotin.", drugEvents);
teliso("albumin-high", ae, "No grade 3 or higher treatment-related hypoalbuminaemia was reported among 172 patients receiving telisotuzumab vedotin.", drugEvents);
teliso("nerve", ae, "Peripheral neuropathy under the narrow query occurred in 43.6% of patients treated with telisotuzumab vedotin.", nerve);
teliso("nerve-high", ae, "Grade 3 or higher peripheral neuropathy under the narrow query occurred in 9.9% of patients treated with telisotuzumab vedotin.", nerve);
teliso("nerve-related", ae, "Investigator-attributed peripheral neuropathy occurred in 40.7% of patients treated with telisotuzumab vedotin.", nerve);
teliso("nerve-related-high", ae, "Grade 3 or higher investigator-attributed peripheral neuropathy occurred in 9.3% of patients treated with telisotuzumab vedotin.", nerve);
teliso("nerve-reduce", care, "Dose reduction due to peripheral neuropathy occurred in 18% of patients treated with telisotuzumab vedotin.", nerve);
teliso("nerve-stop", stop, "Discontinuation due to peripheral neuropathy occurred in 11.6% of patients treated with telisotuzumab vedotin.", nerve);
teliso("eye", ae, "Ocular surface disorders occurred in 24.4% of patients treated with telisotuzumab vedotin.", ocular);
teliso("eye-related", ae, "Treatment-related ocular surface disorders occurred in 18.6% of patients treated with telisotuzumab vedotin.", ocular);
teliso("blur", ae, "Blurred vision occurred in 12.2% of patients treated with telisotuzumab vedotin.", ocular);
teliso("keratitis", ae, "Keratitis occurred in 6.4% of patients treated with telisotuzumab vedotin.", ocular);
teliso("dry", ae, "Dry eye occurred in 3.5% of patients treated with telisotuzumab vedotin.", ocular);
teliso("eye-high", ae, "Grade 3 or higher ocular surface disorders occurred in 1.2% of patients treated with telisotuzumab vedotin.", ocular);
teliso("eye-reduce", care, "Dose reduction due to ocular surface disorders occurred in 2.9% of patients treated with telisotuzumab vedotin.", ocular);
teliso("ild", ae, "Investigator-assessed interstitial lung disease under the broad query occurred in 14% of patients treated with telisotuzumab vedotin.", lungEvents);
teliso("ild-high", ae, "Grade 3 or higher investigator-assessed interstitial lung disease occurred in 3.5% of patients treated with telisotuzumab vedotin.", lungEvents);
teliso("adjudicated", ae, "Committee-adjudicated interstitial lung disease occurred in 9.9% of patients treated with telisotuzumab vedotin.", lungEvents);
teliso("adjudicated-high", ae, "Grade 3 or higher committee-adjudicated interstitial lung disease occurred in 5.2% of patients treated with telisotuzumab vedotin.", lungEvents);
teliso("adjudicated-fatal", ae, "Grade 5 committee-adjudicated interstitial lung disease occurred in 1.7% of patients treated with telisotuzumab vedotin.", fatalLung);
teliso("ild-stop", stop, "Discontinuation due to events in the broad interstitial lung disease query occurred in 8.7% of patients treated with telisotuzumab vedotin.", lungEvents);

// ICON6. The parent trial estimates in the introduction are historical. The questionnaire analyses use distinct arm groupings.
const maintenance = [strategy("cediranib-during-and-after-chemotherapy")];
const placebo = [strategy("placebo-during-and-after-chemotherapy")];
const icon = report(ovarian, "p53-i-", sensitive, maintenance, placebo);
const iconB = report(ovarian, "p53-i-", sensitive, [strategy("cediranib-during-chemotherapy-then-placebo")], placebo);
const iconEarly = report(ovarian, "p53-i-", sensitive, [strategy("cediranib-during-chemotherapy")], [strategy("placebo-during-chemotherapy")]);
const iconLate = report(ovarian, "p53-i-", sensitive, maintenance, [strategy("no-maintenance-cediranib")]);
const toxicity = report(ovarian, "p53-i-", sensitive, [strategy("icon6-arms-pooled")]);
const parentTrial = "The introduction repeats the earlier trial result. It adds no independent evidence and does not define the survival time origin.";
const earlier = "This is the earlier survival analysis cited in the introduction. Its confidence interval includes no effect and a later report follows the same trial.";
const stopped = "The denominator includes only patients who stopped for toxicity across the trial arms. It cannot estimate the risk of stopping among everyone taking cediranib.";
const explore = "This was an exploratory symptom analysis across multiple scales. The main quality-of-life comparison did not show a clear difference.";
const interaction = "The interaction tests asked whether baseline symptoms changed the treatment effect. They cannot establish equal effects in all patients.";
const symptoms = "These are observed scores in patients with available data. The planned tests addressed symptom trajectories or interactions, not these raw differences.";
const lateLimit = "The comparison combines both groups without maintenance cediranib and includes only patients who returned the relevant questionnaires.";
const sensitivity = "This post hoc analysis adjusts for a treatment symptom and excludes people who stopped because of toxicity. It cannot replace the primary analysis.";
const modelled = "The repeated-measures model required both baseline and one-year data. Patients who died or did not return forms may have had different experiences.";
icon("pfs", pfs, "The quality-of-life paper cites the earlier progression-free survival hazard ratio of 0.57 for concurrent and maintenance cediranib versus placebo.", parentTrial, "not-stated");
icon("os", os, "The quality-of-life paper cites an earlier overall survival hazard ratio of 0.76 for concurrent and maintenance cediranib versus placebo, with an interval spanning no effect.", earlier, "imprecise", "not-stated");
toxicity("diarrhoea-stop", stop, "Among patients who stopped treatment for toxicity within 12 months, 22% cited diarrhoea as a reason.", stopped, "analysis");
iconLate("diarrhoea", qol, "Patients taking maintenance cediranib reported more diarrhoea at 12 months than those in either other group.", explore, "analysis");
iconEarly("global-interaction", qol, "The trial found no clear evidence that baseline symptoms modified the effect of cediranib on global quality of life by the midpoint of chemotherapy (interaction P = 0.88).", interaction);
iconEarly("pain-interaction", qol, "The trial found no clear evidence that baseline symptoms modified the effect of cediranib on pain by the midpoint of chemotherapy (interaction P = 0.92).", interaction);
iconEarly("function-interaction", qol, "The trial found no clear evidence that baseline symptoms modified the effect of cediranib on physical function by the midpoint of chemotherapy (interaction P = 0.63).", interaction);
iconEarly("abdominal-score", qol, "Among patients with ascites, mean scores for abdominal symptoms at the end of chemotherapy were 21.4 with cediranib during chemotherapy and 24.2 with placebo during chemotherapy.", symptoms);
iconEarly("global-score", qol, "Mean scores for global quality of life halfway through chemotherapy were 65.8 with cediranib during chemotherapy and 64 with placebo during chemotherapy.", symptoms);
iconEarly("pain-score", qol, "Mean scores for pain halfway through chemotherapy were 78 with cediranib during chemotherapy and 75 with placebo during chemotherapy.", symptoms);
iconEarly("function-score", qol, "Mean scores for physical function halfway through chemotherapy were 17.8 with cediranib during chemotherapy and 20.5 with placebo during chemotherapy.", symptoms);
iconLate("social-score", qol, "Mean scores for social functioning at one year were 78.6 with maintenance cediranib and 72.5 with no maintenance cediranib.", lateLimit);
iconLate("fatigue-score", qol, "Mean scores for fatigue at one year were 30 with maintenance cediranib and 31 with no maintenance cediranib.", lateLimit);
iconB("concurrent-sensitivity", qol, "After adjustment for diarrhoea and exclusion of patients stopping for toxicity, the mean change in global quality of life was 6.7 points higher with cediranib during chemotherapy only than with placebo.", sensitivity, "analysis");
icon("maintenance-sensitivity", qol, "After adjustment for diarrhoea and exclusion of patients stopping for toxicity, the mean change in global quality of life was 10.1 points higher with concurrent and maintenance cediranib than with placebo.", sensitivity, "analysis");
iconB("chemotherapy-concurrent", qol, "The mean change in quality of life during chemotherapy was −7.4 points in the group assigned cediranib during chemotherapy only and −2.8 points in the placebo group.", modelled);
icon("chemotherapy-maintenance", qol, "The mean change in quality of life during chemotherapy was −12 points in the group assigned concurrent and maintenance cediranib and −2.8 points in the placebo group.", modelled);
iconB("maintenance-concurrent", qol, "The mean change in quality of life during maintenance was 5.5 points in the group assigned cediranib during chemotherapy only and −1 point in the placebo group.", modelled);
icon("maintenance-continuous", qol, "The mean change in quality of life during maintenance was 2.5 points in the group assigned concurrent and maintenance cediranib and −1 point in the placebo group.", modelled);

const additions: Record<string, SliceAddition> = {
  "ovarian-recurrent": ovarian,
  "gynae-endometrial-cervical": endometrial,
  "metastatic-nsclc": lung,
};

export function appendPool53(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
