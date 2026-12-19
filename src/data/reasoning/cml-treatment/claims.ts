import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { id } from "./cohorts";
import * as s from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
function claim(key: string, statement: string, inference: Line["inference"] = "randomized-comparison",
  applicability?: Line["applicability"], result = id(key)): ClaimInput {
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing CML result binding " + result);
  const { population, intervention, comparator, endpoint } = binding;
  const kind = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety"
    : inference === "single-arm" || inference === "rate-description" ? "rate" : "effect";
  return { id: id(key), statement, kind, situation: population, intervention, comparator, outcome: { endpoint },
    evidence: [{ result, direction: "supports", inference, applicability }] };
}

export const claims: ClaimInput[] = [
  claim("iris-os", "In the imatinib arm of IRIS, estimated overall survival at 10 years was 83.3%.", "single-arm"),
  claim("dasision-mmr", "By five years, 76% assigned dasatinib and 64% assigned imatinib had reached major molecular response."),
  claim("dasision-os", "In DASISION, estimated five-year survival was 91% with dasatinib and 90% with imatinib."),
  claim("dasision-effusion", "In DASISION, drug-related pleural effusion occurred in 28% on dasatinib versus 0.8% on imatinib.", "rate-description"),
  claim("enestnd-deep-5y", "In ENESTnd by 5 years, deep molecular response (MR4.5) was more common with nilotinib (54% at 300 mg twice daily and 52% at 400 mg twice daily) than with imatinib (31%)."),
  claim("enestnd-deep-10y", "In ENESTnd by 10 years, cumulative deep molecular response (MR4.5) remained higher with nilotinib (61.0% at 300 mg twice daily and 61.2% at 400 mg twice daily) than with imatinib (39.2%)."),
  claim("enestnd-os", "ENESTnd did not establish a 10-year overall survival advantage for either nilotinib dose over imatinib (87.6% and 90.3% with nilotinib versus 88.3% with imatinib)."),
  claim("enestnd-cv", "In ENESTnd by 10 years, cumulative cardiovascular events were more frequent with nilotinib (16.5% at 300 mg twice daily and 23.5% at 400 mg twice daily) than with imatinib (3.6%).", "rate-description"),
  claim("bfore-mmr", "By five years, 73.9% assigned bosutinib and 64.6% assigned imatinib had reached major molecular response.",
    "randomized-comparison", { analysis: "Cumulative response by five years was a post hoc analysis." }),
  claim("bfore-os", "BFORE reported similar 60-month overall survival with bosutinib and imatinib (94.5% versus 94.6%; hazard ratio 0.95, 95% CI 0.45 to 1.99), without formal statistical testing."),
  claim("bfore-liver", "In BFORE, treatment-emergent liver adverse events occurred in 44.0% (118 patients) on bosutinib versus 15.5% (41 patients) on imatinib.", "rate-description"),
  claim("asc4first-mmr", "Major molecular response at week 48 was 67.7% with asciminib 80 mg once daily and 49.0% with investigator-selected inhibitors."),
  claim("asc4first-imatinib", "When imatinib was preselected, major molecular response at week 48 was 69.3% with asciminib and 40.2% with imatinib.", "randomized-subgroup"),
  claim("asc4first-second-generation", "In ASC4FIRST (Hochhaus et al.) within the preselected second-generation TKI stratum, week-48 major molecular response was 66.0% with asciminib versus 57.8% with second-generation TKIs (difference 8.2 percentage points, 95% CI -5.1 to 21.5).", "randomized-subgroup"),
  claim("ascembl-24w", "In ASCEMBL, major molecular response at week 24 was 25.5% with asciminib and 13.2% with bosutinib."),
  claim("ascembl-96w", "In ASCEMBL, major molecular response at week 96 was 37.6% with asciminib and 15.8% with bosutinib."),
  claim("ascembl-os", "ASCEMBL estimated two-year survival at 97.3% with asciminib and 98.6% with bosutinib."),
  // Keep the decision's claim IDs stable. The end-of-treatment results link back to week 96.
  claim("ascembl-stop", "By the end of ASCEMBL study treatment, adverse events led to stopping treatment in 13 of 156 people taking asciminib and 21 of 76 taking bosutinib.",
    "rate-description", undefined, "40334072-ae-stop"),
  claim("ascembl-severe", "By the end of ASCEMBL study treatment, grade 3 or higher adverse events occurred in 93 of 156 people taking asciminib and 52 of 76 taking bosutinib.",
    "rate-description", undefined, "40334072-severe"),
  claim("pace-mmr", "In PACE, 40% of evaluable participants with chronic-phase CML reached major molecular response on ponatinib.", "single-arm"),
  claim("pace-os", "Estimated five-year survival in the chronic-phase PACE cohort was 73%.", "single-arm"),
  claim("pace-aoe", "The cumulative incidence of arterial blockages in the chronic-phase PACE cohort reached 31%.", "single-arm"),
  claim("optic-response", "At 12 months, BCR::ABL1 was at or below 1% on the International Scale in 44.1%, 29.0% and 23.1% starting ponatinib at 45, 30 and 15 mg respectively."),
  claim("optic-t315i", "In the T315I subgroup, the cumulative response rate by twelve months was highest with the highest starting dose.",
    "randomized-subgroup", { analysis: "This was an exploratory analysis by baseline mutation.", subgroup: "Small baseline T315I subgroup." }),
  claim("asciminib-t315i", "Among 45 evaluable participants with T315I, 48.9% reached major molecular response on asciminib 200 mg twice daily.", "single-arm"),
  claim("asciminib-t315i-prior-ponatinib", "On asciminib for T315I, major molecular response occurred in 34.6% of people previously treated with ponatinib and 68.4% of those who had never taken it.", "single-arm"),
  // Both schedules are quoted in the result contexts. Cross-checked against the Scemblix label
  // (dosage and ASC4FIRST, 2026-12-12): https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e33001e7-3650-42b1-ae56-cddb5c43aa2b
  {
    id: id("asciminib-t315i-dose"), kind: "translation", situation: s.t315i,
    premises: ["asciminib-t315i", "asc4first-mmr"].map(id),
    statement: "The T315I study used asciminib 200 mg twice daily. ASC4FIRST used 80 mg once daily in newly diagnosed disease.",
    assumptions: [
      {
        id: "asciminib-schedules-across-settings",
        kind: "exposure-equivalence",
        statement: "The first-line asciminib schedule serves only as a point of reference for the schedule studied after prior treatment in people with T315I. The studies enrolled different populations. Their response rates cannot tell us which dose works better.",
        from: [id("asc4first-mmr")],
        bridges: ["cmlSetting", "cmlMutation"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
    ],
  },
  claim("stim1-remission", "After stopping imatinib in STIM1, molecular recurrence-free survival at 60 months was 38%.", "single-arm"),
  claim("euro-ski-24m", "The EURO-SKI interim analysis estimated molecular relapse-free survival at 50% at 24 months after stopping.",
    "single-arm", { immature: "The prespecified interim report measured a different time point from the final analysis." }),
  claim("euro-ski-36m", "In the final EURO-SKI report, 309 of 678 people remained in major molecular response at 36 months.", "single-arm"),
  ...absenceClaims,
  {
    id: id("first-line-tradeoffs"), kind: "translation", situation: s.first,
    premises: ["dasision-mmr", "dasision-effusion", "enestnd-deep-10y", "enestnd-cv", "bfore-mmr", "bfore-liver", "no-second-generation-os", "no-first-line-t315i"].map(id),
    statement: "If T315I is present at diagnosis, review the mutation with a CML specialist before applying these comparisons. Discuss the chance of a deeper molecular response alongside lung, cardiovascular and liver risks. A survival advantage over imatinib remains unproven.",
    regimen: "choice-among-dasatinib-nilotinib-and-bosutinib",
    assumptions: [{
      id: "separate-imatinib-controlled-trials-read-side-by-side", kind: "baseline-exchangeability",
      statement: "The dasatinib, nilotinib and bosutinib results, each measured against imatinib, are read side by side for one first-line choice. These are separate trials with different follow-up periods and response thresholds. They cannot rank the drugs against each other.",
      from: ["dasision-mmr", "dasision-effusion", "enestnd-deep-10y", "enestnd-cv", "bfore-mmr", "bfore-liver"].map(id),
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
    }],
  },
  {
    id: id("second-line-evidence-limit"), kind: "translation", situation: s.secondNonT315i,
    premises: ["no-second-line-after-one-tki", "ascembl-96w"].map(id),
    statement: "After one inhibitor without T315I, discuss which drug was used, why it was stopped and what the mutation test showed. ASCEMBL cannot settle the choice of the next inhibitor here.",
    assumptions: [
      {
        id: "ascembl-after-one-inhibitor",
        kind: "effect-homogeneity",
        statement: "ASCEMBL required at least two prior inhibitors. Its comparison may not apply after only one.",
        from: [id("ascembl-96w")],
        bridges: ["cmlSetting"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: id("no-second-line-after-one-tki"),
      },
    ],
  },
  {
    id: id("t315i-tradeoffs"), kind: "translation", situation: s.t315i,
    premises: ["optic-t315i", "pace-aoe", "asciminib-t315i", "asciminib-t315i-prior-ponatinib", "no-t315i-head-to-head"].map(id),
    statement: "For T315I, discuss previous treatment, molecular response and arterial risk without ranking asciminib against ponatinib.",
    assumptions: [
      {
        id: "pace-arterial-risk-with-t315i",
        kind: "mechanism",
        statement: "The arterial risk observed with ponatinib in PACE may also matter for people with T315I. The asciminib cohort and ponatinib dose study used different response thresholds. The PACE safety estimate includes patients without this mutation.",
        from: [id("pace-aoe")],
        bridges: ["cmlMutation"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
        untestedPer: id("no-t315i-head-to-head"),
      },
    ],
  },
];
