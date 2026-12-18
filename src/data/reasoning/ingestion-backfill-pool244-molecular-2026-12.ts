import batch from "../paper-results-fulltext-pool244-molecular-2026-12.json";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";
import { MCRPC } from "./metastatic-prostate/situations";
import { UNRESECTABLE } from "./pancreatic-first/situations";

// SHA-256 of the PMC manuscripts before parsing.
// PMC6139066 9735843488fda4c5538594fa4917a1cbf8e69d862e2f957ca3a88285f523aad5
// PMC7453743 8154e8e0b65b8ca77568af4849a72bab45d3e4300d4f72e9c922c2505f8bfe90

const prostate = "metastatic-prostate";
const pancreas = "pancreatic-first";
const later = { ...MCRPC, phase: ["metastatic-later-line" as const] };
const observed = (id: string) => [{ kind: "observation" as const, id }];
const taxane = observed("taxane-received");
const inhibitor = observed("androgen-receptor-signalling-inhibitor-received");

// These exposures describe the recorded history. Matching could occur after the
// survival clock started. A tumour without a marker is a separate reference group.
const matched = "actionable-matched";
const unmatched = "actionable-unmatched-only";
const none = "no-actionable-alteration";
function registry(group: string, reference: string, regimen: string): PoolDesign {
  return { slice: pancreas, population: UNRESECTABLE, intervention: observed(group), comparator: observed(reference), comparatorKind: "active", regimen };
}

const designs = {
  ar: { slice: prostate, population: later, intervention: taxane, comparator: inhibitor, comparatorKind: "active" },
  validation: { slice: prostate, population: later, intervention: observed("scher-validation-cohort"), comparatorKind: "none" },
  recorded: { slice: pancreas, population: UNRESECTABLE, intervention: observed("kyt-outcomes-available"), comparatorKind: "none" },
  subsequent: { slice: pancreas, population: UNRESECTABLE, intervention: observed("kyt-multiple-treatment-lines"), comparatorKind: "none" },
  actionable: { slice: pancreas, population: UNRESECTABLE, intervention: observed("kyt-actionable-alteration"), comparatorKind: "none" },
  mu: registry(matched, unmatched, "kyt-treatment-history"),
  mn: registry(matched, none, "kyt-treatment-history"),
  un: registry(unmatched, none, "kyt-treatment-history"),
  secondMu: registry(matched, unmatched, "kyt-survival-from-second-line"),
  secondMn: registry(matched, none, "kyt-survival-from-second-line"),
  secondUn: registry(unmatched, none, "kyt-survival-from-second-line"),
  pfsMu: registry("later-line-match", "longest-unmatched-interval", "kyt-selected-later-line"),
  pfsMn: registry("later-line-match", none, "kyt-selected-later-line"),
} satisfies Record<string, PoolDesign>;

const limits = {
  choice: "Doctors chose treatment without knowing the test result. Men given taxanes tended to receive them later and had higher levels of several blood markers of disease severity.",
  follow: "Follow-up varied. This count describes the people observed by the investigators and cannot give a survival probability at a fixed time.",
  access: "Only people who had treatment and enough follow-up entered this analysis. A molecular finding did not guarantee access to a matching drug.",
  history: "Treatment histories differed across these groups. Those who lived long enough to receive more treatments had more opportunities to receive a matching drug.",
  diagnosis: "The authors designated this the primary comparison after collecting the data. The registry counted survival from advanced diagnosis, often before matching. People who lived longer had more chances to receive matched therapy. The analysis was retrospective and cannot establish a treatment benefit.",
  marker: "These groups differed in tumour biology as well as treatment. The comparison was exploratory and cannot isolate the effect of matching.",
  second: "Only people who reached another line of treatment entered this analysis. Starting the clock then reduces one source of bias, but later matching and treatment selection can still affect the comparison.",
  progression: "This exploratory analysis selected treatment intervals after the fact. It used the longest interval for unmatched therapy and censored people who stopped for reasons other than progression or death.",
};

export const pool244 = definePool({
  pool: 244, prefix: "p244-", results: batch, designs, limits,
  additions: {
    [prostate]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p244-ar", n: 142, description: "Scher validation cohort before a change to second-line or later therapy, 72 taxane and 70 receptor inhibitor recipients." },
        { id: "p244-ar-pos", n: 34, containedIn: "p244-ar", description: "Nuclear AR-V7 detected across risk groups, using the validation total in Table 1." },
        { id: "p244-ar-neg", containedIn: "p244-ar", description: "No nuclear AR-V7 detected, including samples without detectable circulating tumour cells." },
        { id: "p244-ar-high", n: 70, containedIn: "p244-ar", description: "High risk by the training cohort score. The count comes from the abstract and the estimates from the separate high-risk analysis in the Results." },
        { id: "p244-ar-high-pos", containedIn: ["p244-ar-high", "p244-ar-pos"], description: "High risk with nuclear AR-V7 detected." },
        { id: "p244-ar-high-neg", containedIn: ["p244-ar-high", "p244-ar-neg"], description: "High risk without nuclear AR-V7 detected." },
      ],
    },
    [pancreas]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p244-kyt-referred", n: 1856, description: "Pancreatic cancer referrals to Know Your Tumor." },
        { id: "p244-kyt-reports", n: 1082, containedIn: "p244-kyt-referred", description: "People who received a molecular report." },
        { id: "p244-kyt-histology", n: 1028, containedIn: "p244-kyt-reports", description: "Ductal adenocarcinoma, adenosquamous carcinoma or acinar cell carcinoma, as counted in the Results." },
        { id: "p244-kyt", n: 677, containedIn: "p244-kyt-reports", description: "At least one line of treatment for advanced disease and adequate follow-up." },
        { id: "p244-kyt-mu", n: 189, containedIn: "p244-kyt", description: "Actionable finding, 46 matched and 143 unmatched." },
        { id: "p244-kyt-mn", n: 46 + 488, containedIn: "p244-kyt", overlapsWith: ["p244-kyt-mu"], description: "46 matched and 488 without an actionable finding." },
        { id: "p244-kyt-un", n: 143 + 488, containedIn: "p244-kyt", overlapsWith: ["p244-kyt-mu", "p244-kyt-mn"], description: "143 unmatched and 488 without an actionable finding." },
        { id: "p244-kyt-second", n: 410, containedIn: "p244-kyt", description: "At least two lines for advanced disease, with overall survival counted from the start of the second line." },
        { id: "p244-kyt-second-mu", n: 39 + 83, containedIn: ["p244-kyt-second", "p244-kyt-mu"], description: "Overall survival, 39 matched and 83 unmatched." },
        { id: "p244-kyt-second-mn", n: 39 + 288, containedIn: ["p244-kyt-second", "p244-kyt-mn"], overlapsWith: ["p244-kyt-second-mu"], description: "Overall survival, 39 matched and 288 without a marker." },
        { id: "p244-kyt-second-un", n: 83 + 288, containedIn: ["p244-kyt-second", "p244-kyt-un"], overlapsWith: ["p244-kyt-second-mu", "p244-kyt-second-mn"], description: "Overall survival, 83 unmatched and 288 without a marker." },
        { id: "p244-kyt-pfs-mu", n: 38 + 84, containedIn: ["p244-kyt-second", "p244-kyt-mu"], overlapsWith: ["p244-kyt-second-mu"], description: "Selected later-line intervals, 38 matched and 84 unmatched. Group membership differs from the overall survival analysis." },
        { id: "p244-kyt-pfs-mn", n: 38 + 288, containedIn: "p244-kyt-second", overlapsWith: ["p244-kyt-pfs-mu", "p244-kyt-second-mn"], description: "Selected later-line intervals, 38 matched and 288 without a marker." },
        { id: "p244-kyt-ddr-mu", n: 94, containedIn: "p244-kyt-mu", description: "Actionable DNA damage response alterations, 27 matched and 67 unmatched." },
        { id: "p244-kyt-other-mu", n: 95, containedIn: "p244-kyt-mu", description: "Other actionable alterations, 19 matched and 76 unmatched." },
        { id: "p244-kyt-ddr-mn", n: 27 + 488, containedIn: "p244-kyt-mn", overlapsWith: ["p244-kyt-ddr-mu"], description: "27 matched for DNA damage response alterations and the no-marker group." },
        { id: "p244-kyt-other-mn", n: 19 + 488, containedIn: "p244-kyt-mn", overlapsWith: ["p244-kyt-other-mu", "p244-kyt-ddr-mn"], description: "19 matched for other alterations and the same no-marker group." },
      ],
    },
  },
  // The situation vocabulary has neither nuclear AR-V7 and the Scher risk
  // score nor the registry's DNA repair classification. Keep those strata
  // on the papers. Referral attrition and test yield have no matching endpoint.
  readings: [
    ["ar-deaths", "validation", "overall-survival", "follow", "The researchers recorded 85 deaths among 142 men during follow-up."],
    ["ar-second", "ar", "treatment-received", "choice", "The next treatment was second line for 15 of 72 men receiving a taxane and 37 of 70 receiving a receptor inhibitor."],
    ["ar-third", "ar", "treatment-received", "choice", "The next treatment was third line for 26 of 72 men receiving a taxane and 19 of 70 receiving a receptor inhibitor."],
    ["ar-later", "ar", "treatment-received", "choice", "The next treatment was fourth line or later for 31 of 72 men receiving a taxane and 14 of 70 receiving a receptor inhibitor."],
    ["ar-os-median", "ar", "overall-survival", "choice", "Across test results, median survival was 12.9 months with a taxane and 16 months with a receptor inhibitor. The difference was not statistically significant."],
    ["kyt-matched", "actionable", "treatment-received", "access", "Of 189 people with an actionable finding and follow-up, 46 received a matched treatment."],
    ["kyt-alive", "recorded", "overall-survival", "follow", "At last contact, 273 of 677 people in the registry analysis were known to be alive."],
    ["kyt-second-deaths", "subsequent", "overall-survival", "follow", "The registry recorded 283 deaths among 410 people followed from the start of second-line treatment."],
    ["kyt-pfs-events", "subsequent", "progression-free-survival", "progression", "The later-line analysis recorded progression or death in 225 of 410 people."],
    ["kyt-platinum-mu", "mu", "treatment-received", "history", "Among people with actionable findings, 94% of the matched group and 73% of the unmatched group had received platinum."],
    ["kyt-platinum-mn", "mn", "treatment-received", "history", "Platinum exposure was recorded in 94% of the matched group and 70% of those without an actionable finding."],
    ["kyt-platinum-un", "un", "treatment-received", "history", "Platinum exposure was recorded in 73% of the unmatched group and 70% of those without an actionable finding."],
    ["kyt-lines-mu", "mu", "treatment-received", "history", "More than one line of treatment for advanced disease was recorded for 85% of the matched group and 58% of the unmatched group."],
    ["kyt-lines-mn", "mn", "treatment-received", "history", "More than one treatment line was recorded for 85% of the matched group and 59% of those without an actionable finding."],
    ["kyt-lines-un", "un", "treatment-received", "history", "More than one treatment line was recorded for 58% of the unmatched group and 59% of those without an actionable finding."],
    ["kyt-os-mu-median", "mu", "overall-survival", "diagnosis", "From diagnosis of advanced disease, median survival was 2.58 years with matched therapy and 1.51 years with unmatched therapy."],
    ["kyt-os-mu-hr", "mu", "overall-survival", "diagnosis", "Among people with actionable findings, the hazard ratio for death from advanced diagnosis was 0.42 for matched versus unmatched treatment."],
    ["kyt-os-mn-median", "mn", "overall-survival", "marker", "From advanced diagnosis, median survival was 2.58 years in the matched group and 1.32 years in those without an actionable finding."],
    ["kyt-os-mn-hr", "mn", "overall-survival", "marker", "From advanced diagnosis, the hazard ratio for death was 0.34 for matched treatment compared with no actionable finding."],
    ["kyt-os-un-median", "un", "overall-survival", "marker", "From advanced diagnosis, median survival was 1.51 years with unmatched treatment and 1.32 years without an actionable finding."],
    ["kyt-os-un-hr", "un", "overall-survival", "marker", "From advanced diagnosis, the hazard ratio for death with unmatched treatment versus no actionable finding was 0.82. The interval included no difference."],
    ["kyt-second-mu-median", "secondMu", "overall-survival", "second", "From the start of second-line therapy, median survival was 1.81 years in the matched group and 0.85 years in the unmatched group."],
    ["kyt-second-mu-hr", "secondMu", "overall-survival", "second", "From the start of second-line therapy, the hazard ratio for death was 0.37 for matched versus unmatched treatment."],
    ["kyt-second-mn-median", "secondMn", "overall-survival", "second", "From the start of second-line therapy, median survival was 1.81 years in the matched group and 0.73 years without an actionable finding."],
    ["kyt-second-mn-hr", "secondMn", "overall-survival", "second", "From the start of second-line therapy, the hazard ratio for death was 0.31 for the matched group versus people without an actionable finding."],
    ["kyt-second-un-median", "secondUn", "overall-survival", "second", "From the start of second-line therapy, median survival was 0.85 years with unmatched treatment and 0.73 years without an actionable finding."],
    ["kyt-second-un-hr", "secondUn", "overall-survival", "second", "From the start of second-line therapy, the reported hazard ratio for death was 0.82 for unmatched treatment versus no actionable finding. The interval included no difference."],
    ["kyt-pfs-mu-median", "pfsMu", "progression-free-survival", "progression", "Median time without progression on a selected later treatment was 10.93 months with matched therapy and 4.53 months with unmatched therapy."],
    ["kyt-pfs-mu-hr", "pfsMu", "progression-free-survival", "progression", "On selected later treatments, the hazard ratio for progression or death was 0.50 for matched versus unmatched therapy."],
    ["kyt-pfs-mn-median", "pfsMn", "progression-free-survival", "progression", "Median time without progression on a selected later treatment was 10.93 months with matched therapy and 5.37 months without an actionable finding."],
    ["kyt-pfs-mn-hr", "pfsMn", "progression-free-survival", "progression", "On selected later treatments, the hazard ratio for progression or death was 0.53 for matched therapy versus no actionable finding."],
  ],
  rules: {
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      // These are prognostic associations. The limitation already describes the interval.
      delete notes.imprecise;
      return notes;
    },
    kind: r => r.kind === "median-time-to-event" || r.kind === "relative-effect" ? "prognosis" : "rate",
    inference: r => r.kind === "median-time-to-event" || r.kind === "relative-effect" ? "observational-comparison" : "observational-rate",
  },
});
