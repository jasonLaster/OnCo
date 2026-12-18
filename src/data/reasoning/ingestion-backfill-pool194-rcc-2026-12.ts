import batch from "../paper-results-fulltext-pool194-rcc-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { DEFAULT_RULES, definePool, type PoolDesign, type PoolReading, type PoolRow } from "./ingestion-pool";
import { FIRST_LINE, FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR } from "./rcc-treatment/situations";

// SHA-256 of the cached PMC manuscripts before parsing.
// PMC11907766 bcd1736c2bfa38155254ef23a64e4ea4120c920d08e52c07cb35dd8cad267caa
// PMC8687736  700aabc8a1c707f12dc2c8266f296cd357965ef275a1024e13b058e3e8a900bf

const checkmate: PoolDesign = {
  slice: "rcc-treatment", population: FIRST_LINE, intervention: ["nivolumab", "ipilimumab"],
  comparator: ["sunitinib"], comparatorKind: "active",
};
const papmet: PoolDesign = {
  slice: "rcc-treatment", population: { cancer: "papillary-rcc", phase: ["metastatic-first-line", "metastatic-later-line"] },
  intervention: ["cabozantinib"], comparator: ["sunitinib"], comparatorKind: "active",
};
const designs = {
  all: checkmate,
  ip: { ...checkmate, population: FIRST_LINE_INTERMEDIATE_POOR },
  fav: { ...checkmate, population: FIRST_LINE_FAVORABLE },
  cabo: papmet,
  criz: { ...papmet, intervention: ["crizotinib"] },
  savo: { ...papmet, intervention: ["savolitinib"] },
} satisfies Record<string, PoolDesign>;

// Each PAPMET comparison shares the sunitinib group. Results, Patients gives the eligible numbers
// (46 controls, 44, 28 and 29 on the experimental arms) and excludes one per arm from safety.
const additions: Record<string, SliceAddition> = {
  "rcc-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p194-cm-treated", trial: "checkmate-214", containedIn: "cm214-itt", n: 1082,
      description: "CheckMate 214 participants who received at least one dose of study treatment." },
    { id: "p194-criz-eligible", trial: "papmet", n: 74, overlapsWith: ["p120-papmet-eligible"],
      description: "Eligible PAPMET participants randomised to crizotinib or sunitinib." },
    { id: "p194-criz-treated", trial: "papmet", n: 72, containedIn: "p194-criz-eligible",
      description: "PAPMET participants who received crizotinib or sunitinib." },
    { id: "p194-savo-eligible", trial: "papmet", n: 75, overlapsWith: ["p120-papmet-eligible", "p194-criz-eligible"],
      description: "Eligible PAPMET participants randomised to savolitinib or sunitinib." },
    { id: "p194-savo-treated", trial: "papmet", n: 73, containedIn: "p194-savo-eligible",
      description: "PAPMET participants who received savolitinib or sunitinib." },
  ] },
};

const limits = {
  survival: "These medians come from the eight-year update. Later follow-up of the same patients is available.",
  favSurvival: "This exploratory group was small. The difference between medians does not establish a survival benefit.",
  review: "The interval includes no difference. The investigators reported a different estimate from the independent reviewers.",
  primary: "This is an updated estimate in the trial’s main risk group. The update gives no new significance test for this comparison.",
  investigator: "The investigators knew which treatment each person received. The trial used independent review for its main analysis.",
  favReview: "This exploratory comparison depended on who assessed progression. The investigators found no clear difference.",
  favInvestigator: "The interval includes no difference in this exploratory group. Independent review favoured sunitinib.",
  response: "A response on scans can be temporary. These proportions do not tell us how long the response lasted.",
  complete: "A complete response means that scans no longer showed cancer. Cancer can still return.",
  favResponse: "This was an exploratory comparison in a small risk group. Response alone cannot establish a survival difference.",
  safety: "Only people who started treatment contributed to this analysis. Time on treatment differed between groups.",
  fatal: "The investigators attributed few deaths to study treatment. The counts are too small to establish a difference in risk.",
  os: "The trial was designed to assess progression. It did not establish a difference in overall survival.",
  histology: "The authors fitted an interaction term. The main text gives no numerical interaction result and the supplement was unavailable, so the size of benefit may differ by subtype.",
  early: "The trial stopped enrolling this group early for lack of benefit. The comparison includes everyone assigned to sunitinib, even after enrolment to the other group stopped.",
  earlyOs: "Enrolment to this arm stopped early. The small groups and later treatments limit what these medians tell us about survival.",
  severe: "This arm closed early. The results text and the safety table give slightly different percentages for sunitinib. These figures follow the text.",
  stop: "These counts include only side effects attributed to study medication. Stopping for disease progression was a separate outcome.",
  earlyStop: "This arm closed early. The paper’s percentages do not all agree with the treated group sizes, so the comparison uses reported counts.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["p194-214-itt-os90", "all", "overall-survival", "survival",
    "In CheckMate 214 for untreated advanced kidney cancer, estimated survival at 90 months among 1096 participants was 35.1% with nivolumab plus ipilimumab and 24.9% with sunitinib."],
  ["p194-214-ip-os90", "ip", "overall-survival", "survival",
    "In CheckMate 214 for untreated advanced kidney cancer of intermediate or poor risk, estimated survival at 90 months was 32.9% with nivolumab plus ipilimumab and 22% with sunitinib."],
  ["p194-214-fav-os90", "fav", "overall-survival", "favSurvival",
    "In CheckMate 214 for untreated advanced kidney cancer of favourable risk, estimated survival at 90 months was 42.8% with nivolumab plus ipilimumab and 34.4% with sunitinib."],
  ["p194-214-itt-pfs90", "all", "progression-free-survival", "review",
    "In CheckMate 214 for untreated advanced kidney cancer, independent review estimated progression-free survival at 90 months among 1096 participants at 22.8% with nivolumab plus ipilimumab and 10.8% with sunitinib."],
  ["p194-cm-os-itt", "all", "overall-survival", "survival",
    "At the eight-year update, median overall survival was 52.7 months with nivolumab plus ipilimumab and 37.8 months with sunitinib."],
  ["p194-cm-os-ip", "ip", "overall-survival", "survival",
    "For patients at intermediate or poor risk, median overall survival was 46.7 months with nivolumab plus ipilimumab and 26.0 months with sunitinib."],
  ["p194-cm-os-fav", "fav", "overall-survival", "favSurvival",
    "For patients at favourable risk, median overall survival was 77.9 months with nivolumab plus ipilimumab and 66.7 months with sunitinib."],
  ["p194-cm-pfs-itt", "all", "progression-free-survival", "review",
    "Independent review found no clear difference in progression-free survival overall with nivolumab plus ipilimumab versus sunitinib (hazard ratio 0.88, 95% CI 0.75 to 1.03)."],
  ["p194-cm-pfs-ip", "ip", "progression-free-survival", "primary",
    "At intermediate or poor risk, independent review favoured nivolumab plus ipilimumab over sunitinib for progression-free survival (hazard ratio 0.73, 95% CI 0.61 to 0.87)."],
  ["p194-cm-pfs-fav", "fav", "progression-free-survival", "favReview",
    "At favourable risk, independent review favoured sunitinib for progression-free survival (hazard ratio 1.76 for nivolumab plus ipilimumab versus sunitinib, 95% CI 1.25 to 2.48)."],
  ["p194-cm-inv-itt", "all", "progression-free-survival", "investigator",
    "Investigators reported longer progression-free survival overall with nivolumab plus ipilimumab than with sunitinib (hazard ratio 0.79, 95% CI 0.69 to 0.91)."],
  ["p194-cm-inv-ip", "ip", "progression-free-survival", "investigator",
    "At intermediate or poor risk, investigators reported longer progression-free survival with nivolumab plus ipilimumab than with sunitinib (hazard ratio 0.73, 95% CI 0.62 to 0.85)."],
  ["p194-cm-inv-fav", "fav", "progression-free-survival", "favInvestigator",
    "At favourable risk, investigators found no clear difference in progression-free survival with nivolumab plus ipilimumab versus sunitinib (hazard ratio 1.03, 95% CI 0.77 to 1.37)."],
  ["p194-cm-orr-itt", "all", "objective-response", "response",
    "Independent review found a response in 39.5% of patients on nivolumab plus ipilimumab and 33.0% on sunitinib."],
  ["p194-cm-orr-ip", "ip", "objective-response", "response",
    "At intermediate or poor risk, 42.4% responded to nivolumab plus ipilimumab and 27.5% to sunitinib."],
  ["cm214-orr-fav-2024", "fav", "objective-response", "favResponse",
    "At favourable risk, 29.6% responded to nivolumab plus ipilimumab and 51.6% to sunitinib."],
  ["p194-cm-cr-itt", "all", "complete-response", "complete",
    "Independent review found a complete response in 66 of 550 patients on nivolumab plus ipilimumab and 19 of 546 on sunitinib."],
  ["p194-cm-cr-ip", "ip", "complete-response", "complete",
    "At intermediate or poor risk, 50 of 425 patients had a complete response with nivolumab plus ipilimumab and 11 of 422 with sunitinib."],
  ["p194-cm-cr-fav", "fav", "complete-response", "favResponse",
    "At favourable risk, 16 of 125 patients had a complete response with nivolumab plus ipilimumab and 8 of 124 with sunitinib."],
  ["p194-cm-severe", "all", "adverse-event", "safety",
    "Grade 3 or 4 adverse events from any cause occurred in 68.7% on nivolumab plus ipilimumab and 77.8% on sunitinib."],
  ["p194-cm-diarrhoea", "all", "adverse-event", "safety",
    "Grade 3 or 4 treatment-related diarrhoea occurred in 21 of 547 patients on nivolumab plus ipilimumab and 31 of 535 on sunitinib."],
  ["p194-cm-stop", "all", "treatment-discontinuation", "safety",
    "Treatment-related side effects led 129 of 547 patients on nivolumab plus ipilimumab and 71 of 535 on sunitinib to stop treatment."],
  ["p194-cm-death", "all", "adverse-event", "fatal",
    "Study drug toxicity caused death in 1.5% of patients on nivolumab plus ipilimumab and 0.9% on sunitinib."],

  ["p194-cabo-os", "cabo", "overall-survival", "os",
    "In PAPMET, median overall survival was 20.0 months with cabozantinib and 16.4 months with sunitinib."],
  ["p194-cabo-modifier", "cabo", "progression-free-survival", "histology",
    "The estimated effect on progression-free survival favoured cabozantinib over sunitinib in each papillary kidney cancer subtype examined."],
  ["p194-cabo-stop", "cabo", "treatment-discontinuation", "stop",
    "Drug-related side effects led 10 patients to stop cabozantinib and 11 to stop sunitinib."],
  ["p194-criz-pfs", "criz", "progression-free-survival", "early",
    "In PAPMET, median progression-free survival was 2.8 months with crizotinib and 5.6 months with sunitinib."],
  ["p194-criz-os", "criz", "overall-survival", "earlyOs",
    "In PAPMET, median overall survival was 19.9 months with crizotinib and 16.4 months with sunitinib."],
  ["p194-criz-orr", "criz", "objective-response", "early",
    "In PAPMET, 0% had a confirmed response with crizotinib and 4% with sunitinib."],
  ["p194-criz-severe", "criz", "adverse-event", "severe",
    "Grade 3 or 4 adverse events occurred in 37% of patients on crizotinib and 69% on sunitinib."],
  ["p194-criz-stop", "criz", "treatment-discontinuation", "earlyStop",
    "Drug-related side effects led 4 patients to stop crizotinib and 11 to stop sunitinib."],
  ["p194-savo-pfs", "savo", "progression-free-survival", "early",
    "In PAPMET, median progression-free survival was 3.0 months with savolitinib and 5.6 months with sunitinib."],
  ["p194-savo-os", "savo", "overall-survival", "earlyOs",
    "In PAPMET, median overall survival was 11.7 months with savolitinib and 16.4 months with sunitinib."],
  ["p194-savo-orr", "savo", "objective-response", "early",
    "In PAPMET, 3% had a confirmed response with savolitinib and 4% with sunitinib."],
  ["p194-savo-severe", "savo", "adverse-event", "severe",
    "Grade 3 or 4 adverse events occurred in 39% of patients on savolitinib and 69% on sunitinib."],
  ["p194-savo-stop", "savo", "treatment-discontinuation", "earlyStop",
    "Drug-related side effects led 3 patients to stop savolitinib and 11 to stop sunitinib."],
];

const descriptive = (r: PoolRow) => r.kind === "reported-percentage" || r.kind === "median-time-to-event";

export const pool194 = definePool({
  pool: 194, results: batch, additions, designs, limits, readings, complete: true,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : descriptive(r) ? "rate" : "effect",
    inference: (r, context) => descriptive(r) ? "rate-description" : DEFAULT_RULES.inference(r, context),
  },
});
