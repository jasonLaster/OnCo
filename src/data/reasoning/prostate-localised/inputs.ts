import type { ModelInputInput } from "@/lib/reasoning/argument";

const input = (card: string, id: string, label: string, values: number[], claim: string, derivation?: string): ModelInputInput =>
  ({ id: "prostate-card-" + id, use: "prostate-localised#" + card, label, values, basis: "claim", claim: "prostate-" + claim, derivation });
const question = (card: string, id: string, label: string, values: number[]): ModelInputInput =>
  ({ id: "prostate-card-" + id, use: "prostate-localised#" + card, label, values, basis: "judgment",
    note: "Example time in a question for the team. It is neither an observed rate nor a recommended interval." });

// Three-arm rows use monitoring, prostatectomy, radiotherapy order, including when the card changes order.
// Reference locators are excluded. Stage, group and enzyme numbers are labels, not effect sizes.
export const inputs: ModelInputInput[] = [
  input("risk-unknown", "criteria", "CPG, grade groups, Gleason patterns and scores, PSA cutoffs and T categories in table 1", [1,2,3,4,5,6,7,8,9,10,20], "risk",
    "Table 1 numbers the clinical stages T1 to T4. The older three risk bands do not determine a unique CPG."),
  input("cpg1-active-surveillance", "first", "CPG for surveillance first", [1], "cpg1"),
  question("cpg1-active-surveillance", "change", "Changing preference after a year", [1]),
  input("cpg2-three-way-choice", "choice", "CPG and number of options", [2,3], "cpg2", "Count the three named options in recommendation 1.3.9."),
  input("cpg2-three-way-choice", "box-groups", "CPG groups covered by box 2", [1,2,3], "box"),
  input("cpg3-radical-first", "comparison", "Group used as the comparison in the question about CPG 3", [2], "cpg2"),
  input("cpg3-radical-first", "defer", "CPG allowing surveillance if immediate treatment is declined", [3], "cpg3"),
  question("cpg3-radical-first", "delay", "Asking about six weeks or three months of delay", [6,3]),
  input("cpg4-5-no-surveillance", "high", "CPG groups excluding surveillance", [4,5], "high"),
  input("cpg4-5-no-surveillance", "box-limit", "Lower CPG groups covered by box 2", [1,2,3], "box"),
  input("not-suitable-watchful-waiting", "waiting", "Minimum PSA tests per year", [1], "waiting", "NICE specifies at least once a year."),
  input("protect-survival", "survival", "Years and people per hundred avoiding prostate cancer death", [10,98,99,99,100], "box-survival"),
  input("protect-survival", "progression", "Years and people per hundred showing progression", [10,21,8,8,100], "box-progression"),
  input("protect-survival", "deaths", "Randomised, median years, total and arm-specific prostate cancer deaths (counts and percentages), overall P", [1643,15,45,2.7,17,3.1,12,2.2,16,2.9,0.53], "protect-deaths"),
  input("protect-survival", "spread", "Metastasis counts and percentages", [51,9.4,26,4.7,27,5], "protect-spread"),
  input("protect-survival", "spread-ratio", "Approximate relative frequency of spread", [2], "protect-spread", "9.4 divided by 4.7 or 5.0 is about two."),
  input("protect-survival", "late-progression", "Clinical progression, about a quarter versus a tenth", [25.9,10.5,11], "protect-progression"),
  input("protect-survival", "rounded-deaths", "About three deaths per hundred in each group", [3,100], "protect-deaths", "Broad approximation to 2.7% overall. The surgery figure of 2.2% rounds to two per hundred."),
  input("protect-urinary", "urinary", "Moderate to severe problems per hundred at six months and six years", [6,4,19,6,8,13,5,100], "box-urinary"),
  input("protect-urinary", "pads", "Pad use (%) at baseline for surgery, at six months and at six years", [1,6,4,46,5,8,17,4], "pads"),
  input("protect-urinary", "later-pads", "Years and ranges of pad use (%)", [7,12,9,11,18,24,3,8], "late-pads"),
  input("protect-urinary", "pad-fractions", "Approximate denominators for half, one in twenty and one in six", [2,20,6], "pads", "46% is nearly half, 4 to 5% about one in twenty and 17% about one in six."),
  input("protect-urinary", "fifth", "Approximate denominator for later surgical pad use", [5], "late-pads", "One in five is a shorthand for the range of 18 to 24%."),
  question("protect-urinary", "clinic", "Ask for local pad-free outcomes at twelve months", [12]),
  input("protect-sexual", "sexual", "Moderate or severe erectile problems per hundred at six months and six years", [6,29,66,48,40,50,36,100], "box-sexual"),
  input("protect-sexual", "erections", "Erections sufficient for intercourse (%) at baseline, six months and seven years, year of convergence", [67,6,52,12,22,7,30,18,27,12], "erections"),
  input("protect-sexual", "erection-fractions", "Two thirds at baseline, then half, one eighth and one fifth", [2,3,8,5], "erections", "Rounded descriptions of 67%, 52%, 12% and 22% respectively."),
  input("protect-bowel", "bowel", "Months and moderate to severe bowel impact per hundred", [6,3,3,10,100], "box-bowel"),
  input("protect-bowel", "leakage", "Report years and faecal leakage percentages at year twelve", [7,12,6,6,12], "leakage"),
  input("protect-bowel", "leakage-fractions", "Approximate denominators for one in eight and one in sixteen", [8,16], "leakage", "12% and 6% are approximately one eighth and one sixteenth."),
  input("radiotherapy-schedule", "radiation", "Dose in Gy and fractions for each schedule", [60,20,74,37], "schedule"),
  input("radiotherapy-schedule", "weeks", "Weeks of treatment with the shorter schedule", [4], "chhip"),
  input("radiotherapy-schedule", "boost", "CPG groups for a brachytherapy boost discussion", [2,3,4,5], "boost"),
  input("adt-with-radiotherapy", "adt", "CPG groups and duration of androgen deprivation in months", [2,3,4,5,6], "adt"),
  input("adt-with-radiotherapy", "extension", "CPG groups and optional maximum total duration in years", [4,5,3], "extension"),
  input("surveillance-protocol", "surveillance", "First year, PSA interval, rectal exam and MRI months, subsequent year and PSA and exam intervals", [1,3,4,12,12,18,2,6,12], "surveillance"),
  input("docetaxel-high-risk", "docetaxel", "T categories, Gleason range, PSA threshold and cycles", [3,4,8,10,40,6], "docetaxel", "T3 and T4 are the two named stage categories. Box 3 lists six appointments."),
  input("docetaxel-high-risk", "docetaxel-time", "Approximate course in months", [4], "docetaxel", "Six three-week cycles span eighteen weeks including recovery, about four months. Delays may change this."),
  input("docetaxel-high-risk", "docetaxel-survival", "Five-year survivors per hundred without and with chemotherapy", [5,80,84,100], "docetaxel-box"),
  input("docetaxel-high-risk", "docetaxel-deltas", "Approximate progression delay in years and uncertain survival difference in points", [1,4], "docetaxel-box", "Box 3 gives about six versus five years and 84 minus 80 per hundred."),
  input("docetaxel-high-risk", "docetaxel-safety", "Febrile neutropenia and possible infection deaths per hundred", [15,1,100], "docetaxel-harms"),
  input("warned-before-treatment", "topics", "Four discussion topics grouped by the card", [4], "counselling", "Count quality of life, specialist discussions, urinary effects and fertility counselling."),
  input("sexual-services", "pde", "Phosphodiesterase type named by NICE", [5], "sexual"),
  input("progression-and-follow-up", "follow-up", "Earliest weeks, maximum months between tests, initial years and later minimum tests per year", [6,6,2,1], "follow-up", "Once a year means at least one annual test."),
  input("progression-and-follow-up", "doubling", "Minimum readings and minimum months for PSA doubling time", [3,6], "relapse"),
];
