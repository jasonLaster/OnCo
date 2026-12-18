import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { regulatoryClaims } from "./claims-regulatory";
import {
  cps0, cps1, cps119, cps20, first, hpv, lowRiskHpv, perioperative, perioperativeCps1, perioperativeCps10, refractory,
  refractoryNegative, refractoryPositive,
} from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;
const line = (id: string, applicability: Notes = {}, overlapNote?: string, inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ result: "hn-" + id, direction: "supports", inference, applicability, overlapNote });
const subgroup = (id: string, notes: Notes = {}) => line(id, notes, undefined, "randomized-subgroup");
// A null stratum of the same trial, cited against the claim so the page shows where benefit was not seen.
const nullStratum = (id: string, notes: Notes, overlapNote: string): Line =>
  ({ ...line(id, notes, overlapNote, "randomized-subgroup"), direction: "disputes" });
const earlier = (id: string, superseded: string, notes: Notes = {}, inference: Line["inference"] = "randomized-comparison") =>
  line(id, { ...notes, superseded }, "Earlier follow-up of the same participants.", inference);
const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
function claim(arm: keyof typeof arms, situation: Situation, endpoint: Endpoint, id: string, statement: string, ...evidence: Line[]): ClaimInput {
  const timed = endpoint === os || endpoint === pfs || endpoint === "event-free-survival" || endpoint === "locoregional-recurrence";
  return {
    id: "hn-" + id, situation, kind: endpoint === ae || endpoint === "late-normal-tissue-effect" ? "safety" : "effect", statement, ...arms[arm],
    outcome: timed ? { endpoint, timeOrigin: "randomization" } : { endpoint },
    evidence: evidence.length ? evidence : [line(id, {}, undefined, "rate-description")],
  };
}

const imprecise = "The confidence interval includes no difference and allows benefit or harm.";
const interim = { immature: "The definitive finding for this hypothesis came from the second interim analysis." };
const postHoc = { analysis: "The four-year report states that its analysis was post hoc, with no multiplicity or alpha adjustment." };
const subgroupPostHoc = { analysis: "The score below 20 subgroups were analysed after the trial and not planned.", subgroup: "These subgroups were not prespecified." };
const later5 = "The five-year follow-up report updates this estimate.";
const later4 = "The four-year follow-up report updates this estimate.";
const shared5 = "A different expression of the same participants' survival at the same data cut.";

export const claims: ClaimInput[] = [
  claim("mono", cps20, os, "k048-mono-cps20",
    "With a PD-L1 combined positive score of 20 or more, pembrolizumab alone prolonged survival compared with cetuximab, platinum and fluorouracil after five years of follow-up (hazard ratio 0.61, 95% CI 0.46 to 0.81).",
    subgroup("k048-mono-os-cps20-2025"), earlier("k048-mono-os-cps20-2023", later5, postHoc, "randomized-subgroup"),
    earlier("k048-mono-os-cps20-2019", later4, interim, "randomized-subgroup")),
  claim("mono", cps1, os, "k048-mono-cps1",
    "With a PD-L1 combined positive score of 1 or more, pembrolizumab alone prolonged survival compared with cetuximab, platinum and fluorouracil after five years of follow-up (hazard ratio 0.74, 95% CI 0.61 to 0.89).",
    subgroup("k048-mono-os-cps1-2025"), earlier("k048-mono-os-cps1-2023", later5, postHoc, "randomized-subgroup"),
    earlier("k048-mono-os-cps1-2019", later4, interim, "randomized-subgroup"),
    nullStratum("k048-mono-os-cps119", { ...subgroupPostHoc },
      "A post hoc subgroup of the same participants. It lies inside the score 1 or more group and its interval includes no difference.")),
  claim("mono", first, os, "k048-mono-total",
    "Across all participants, the five-year hazard ratio for survival with pembrolizumab alone against cetuximab with chemotherapy was 0.82 (95% CI 0.69 to 0.97), a smaller difference than with a score of 1 or more, and five-year survival was 14.4% versus 6.5%.",
    line("k048-mono-os-total-2025"), line("k048-mono-os-5y", {}, shared5),
    earlier("k048-mono-os-total-2023", later5, postHoc), earlier("k048-mono-os-total-2019", later4, { ...interim, imprecise }),
    nullStratum("k048-mono-os-cps0", { ...subgroupPostHoc },
      "A post hoc subgroup of the same participants, with a combined positive score below 1. Its interval includes no difference and its point estimate favoured cetuximab with chemotherapy."),
    nullStratum("k048-mono-os-cps119", { ...subgroupPostHoc },
      "A post hoc subgroup of the same participants. Its interval includes no difference.")),
  claim("combo", first, os, "k048-combo-total",
    "Across all participants, pembrolizumab with chemotherapy prolonged survival compared with cetuximab and chemotherapy after five years (hazard ratio 0.72, 95% CI 0.60 to 0.86), and five-year survival was 16.0% versus 5.2%.",
    line("k048-combo-os-total-2025"), line("k048-combo-os-5y", {}, shared5),
    earlier("k048-combo-os-total-2023", later5, postHoc), earlier("k048-combo-os-total-2019", later4, interim),
    nullStratum("k048-combo-os-cps0", { ...subgroupPostHoc },
      "A post hoc subgroup of the same participants, with a combined positive score below 1. Its interval includes no difference.")),
  claim("combo", cps20, os, "k048-combo-cps20",
    "With a combined positive score of 20 or more, pembrolizumab with chemotherapy prolonged survival compared with cetuximab and chemotherapy after five years (hazard ratio 0.63, 95% CI 0.47 to 0.84).",
    subgroup("k048-combo-os-cps20-2025"), earlier("k048-combo-os-cps20-2023", later5, postHoc, "randomized-subgroup"),
    earlier("k048-combo-os-cps20-2019", later4, {}, "randomized-subgroup")),
  claim("combo", cps1, os, "k048-combo-cps1",
    "With a combined positive score of 1 or more, pembrolizumab with chemotherapy prolonged survival compared with cetuximab and chemotherapy after five years (hazard ratio 0.65, 95% CI 0.53 to 0.79).",
    subgroup("k048-combo-os-cps1-2025"), earlier("k048-combo-os-cps1-2023", later5, postHoc, "randomized-subgroup"),
    earlier("k048-combo-os-cps1-2019", later4, {}, "randomized-subgroup")),
  claim("mono", cps119, os, "k048-mono-cps119",
    "In the post hoc subgroup with a combined positive score of 1 to 19, survival with pembrolizumab alone did not clearly differ from cetuximab with chemotherapy (hazard ratio 0.86, 95% CI 0.66 to 1.12).",
    subgroup("k048-mono-os-cps119", { ...subgroupPostHoc, imprecise })),
  claim("combo", cps119, os, "k048-combo-cps119",
    "In the post hoc subgroup with a combined positive score of 1 to 19, pembrolizumab with chemotherapy prolonged survival compared with cetuximab and chemotherapy (hazard ratio 0.71, 95% CI 0.54 to 0.94).",
    subgroup("k048-combo-os-cps119", subgroupPostHoc)),
  claim("mono", cps0, os, "k048-mono-cps0",
    "With a combined positive score below 1, survival with pembrolizumab alone was not better than with cetuximab and chemotherapy (hazard ratio 1.51, 95% CI 0.96 to 2.37).",
    subgroup("k048-mono-os-cps0", { ...subgroupPostHoc, imprecise })),
  claim("combo", cps0, os, "k048-combo-cps0",
    "With a combined positive score below 1, the survival comparison of pembrolizumab with chemotherapy against cetuximab and chemotherapy was uncertain (hazard ratio 1.21, 95% CI 0.76 to 1.94).",
    subgroup("k048-combo-os-cps0", { ...subgroupPostHoc, imprecise })),
  claim("mono", first, pfs, "k048-mono-pfs",
    "In KEYNOTE-048 for untreated recurrent or metastatic head and neck squamous cell carcinoma, pembrolizumab alone did not improve progression-free survival compared with cetuximab plus platinum and fluorouracil at the second interim analysis or five-year follow-up (no numeric progression-free survival estimate was printed in these reports).",
    line("k048-mono-pfs-2019", interim, undefined, "rate-description"), line("k048-pfs-2025", {}, "The five-year report describes all three groups together.", "rate-description")),
  claim("combo", first, pfs, "k048-combo-pfs",
    "In KEYNOTE-048 for untreated recurrent or metastatic head and neck squamous cell carcinoma, pembrolizumab with platinum and fluorouracil did not improve progression-free survival compared with cetuximab plus platinum and fluorouracil at the second interim analysis (no numeric progression-free survival estimate was printed in the abstract).",
    line("k048-combo-pfs-2019", interim, undefined, "rate-description")),
  claim("mono", first, ae, "k048-safety",
    "Grade 3 or worse adverse events of any cause occurred in 55% with pembrolizumab alone, 85% with pembrolizumab and chemotherapy and 83% with cetuximab and chemotherapy."),
  claim("cross", cps119, os, "k048-cross-cps119",
    "In a post hoc comparison rebuilt from published curves, survival with a combined positive score of 1 to 19 was numerically longer with pembrolizumab plus chemotherapy than with pembrolizumab alone, without a clear difference (hazard ratio 0.87, 95% CI 0.67 to 1.15).",
    line("k048-cross-os-cps119", { ...subgroupPostHoc, imprecise, analysis: "The comparison was made after the trial from curves in the publication, not from patient-level data." }, undefined, "observational-comparison")),
  claim("cross", cps20, os, "k048-cross-cps20",
    "With a combined positive score of 20 or more, the same rebuilt comparison found median survival of 14.7 months with pembrolizumab plus chemotherapy and 14.9 months with pembrolizumab alone.",
    line("k048-cross-os-cps20-median", { analysis: "The comparison was made after the trial from curves in the publication, not from patient-level data." }, undefined, "observational-comparison")),

  claim("extreme", first, os, "extreme-os",
    "Adding cetuximab to platinum and fluorouracil prolonged median survival to 10.1 months from 7.4 months with chemotherapy alone (hazard ratio 0.80, 95% CI 0.64 to 0.99).",
    line("extreme-os"), line("extreme-os-median", {}, "The medians come from the same analysis as the hazard ratio.")),
  claim("extreme", first, ae, "extreme-sepsis",
    "Sepsis occurred in 9 patients given cetuximab with chemotherapy and in 1 given chemotherapy alone.",
    line("extreme-sepsis", {}, undefined, "rate-description")),

  claim("nivolumab", refractory, os, "cm141-os",
    "After platinum, nivolumab prolonged survival compared with methotrexate, docetaxel or cetuximab (hazard ratio 0.68, 95% CI 0.54 to 0.86 at two years), and estimated 24-month survival was 16.9% versus 6.0%.",
    line("cm141-os-2018"), line("cm141-os-24m", {}, shared5),
    earlier("cm141-os-2016", "The two-year report updates the primary analysis."),
    nullStratum("cm141-os-pdl1-neg", { subgroup: "The PD-L1 subgroup analyses of the two-year report were exploratory." },
      "A subgroup of the same participants, with tumour PD-L1 expression below 1%. Its interval includes no difference.")),
  claim("nivolumab", refractoryPositive, os, "cm141-pdl1-pos",
    "With tumour PD-L1 expression of 1% or more, nivolumab prolonged survival compared with standard single-agent treatment (hazard ratio 0.55, 95% CI 0.39 to 0.78).",
    subgroup("cm141-os-pdl1-pos", { subgroup: "The PD-L1 subgroup analyses of the two-year report were exploratory." })),
  claim("nivolumab", refractoryNegative, os, "cm141-pdl1-neg",
    "With tumour PD-L1 expression below 1%, the survival benefit of nivolumab was uncertain (hazard ratio 0.73, 95% CI 0.49 to 1.09).",
    subgroup("cm141-os-pdl1-neg", { subgroup: "The PD-L1 subgroup analyses of the two-year report were exploratory.", imprecise })),
  claim("nivolumab", refractory, pfs, "cm141-pfs",
    "At longer follow-up in CheckMate 141 for recurrent or metastatic head and neck cancer after platinum, nivolumab did not clearly improve progression-free survival compared with standard single-agent treatment (hazard ratio 0.87, 95% CI 0.68 to 1.11).",
    { result: "p185-cm141-pfs", direction: "supports", inference: "randomized-comparison", applicability: { imprecise } }),
  claim("nivolumab", refractory, ae, "cm141-safety",
    "In CheckMate 141 for recurrent head and neck squamous cell carcinoma after platinum, grade 3 or 4 treatment-related events occurred in 15.3% with nivolumab and 36.9% with investigator's choice at two years (13.1% versus 35.1% in the primary report).",
    line("cm141-safety-2018", {}, undefined, "rate-description"),
    line("cm141-safety-2016", {}, "The primary report of the same participants before two-year follow-up.", "rate-description")),
  claim("k040", refractory, os, "k040-os",
    "In KEYNOTE-040, pembrolizumab prolonged median survival to 8.4 months from 6.9 months with standard single-agent treatment (hazard ratio 0.80, 95% CI 0.65 to 0.98).",
    line("k040-os"), line("k040-os-median", {}, "The medians come from the same analysis as the hazard ratio.")),
  claim("k040", refractory, ae, "k040-safety",
    "Grade 3 or worse treatment-related events occurred in 13% with pembrolizumab and 36% with standard single-agent treatment.",
    line("k040-safety", {}, undefined, "rate-description")),

  claim("cetuximabRt", hpv, os, "rtog-os",
    "In HPV-positive oropharyngeal cancer, replacing cisplatin with cetuximab during radiotherapy did not meet the non-inferiority criterion for survival (hazard ratio 1.45, one-sided 95% upper confidence limit 1.94), and five-year survival was 77.9% versus 84.6%.",
    line("rtog-os"), line("rtog-os-5y", {}, shared5)),
  claim("cetuximabRt", hpv, pfs, "rtog-pfs",
    "Progression-free survival was lower with cetuximab than with cisplatin during radiotherapy (hazard ratio 1.72, 95% CI 1.29 to 2.29).",
    line("rtog-pfs")),
  claim("cetuximabRt", hpv, "locoregional-recurrence", "rtog-lrf",
    "Locoregional failure was higher with cetuximab than with cisplatin during radiotherapy (hazard ratio 2.05, 95% CI 1.35 to 3.10).",
    line("rtog-lrf")),
  claim("cetuximabRt", hpv, ae, "rtog-toxicity",
    "Moderate to severe acute toxicity occurred in 77.4% with cetuximab and 81.7% with cisplatin, and late toxicity in 16.5% and 20.4%.",
    line("rtog-acute", {}, undefined, "rate-description"),
    line("rtog-late", { endpoint: "Late effects were assessed after treatment ended." }, "A later assessment in the same participants.", "rate-description")),
  claim("cetuximabRt", lowRiskHpv, os, "escalate-os",
    "In low-risk HPV-positive oropharyngeal cancer, two-year survival was 97.5% with cisplatin and 89.4% with cetuximab during radiotherapy (hazard ratio 5.0, 95% CI 1.7 to 14.7).",
    line("escalate-os"), line("escalate-os-2y", {}, shared5)),
  claim("cetuximabRt", lowRiskHpv, ae, "escalate-toxicity",
    "Overall severe toxicity did not differ between cisplatin and cetuximab, with a mean of 4.8 events per patient in each group at 24 months.",
    line("escalate-toxicity", {}, undefined, "rate-description")),

  claim("perioperative", perioperativeCps10, "event-free-survival", "k689-cps10",
    "With a combined positive score of 10 or more, neoadjuvant and adjuvant pembrolizumab improved event-free survival at 36 months, 59.8% versus 45.9% with standard care alone (hazard ratio 0.66, 95% CI 0.49 to 0.88).",
    subgroup("k689-efs-cps10", { immature: "The first interim analysis reported event-free survival at a median follow-up of 38.3 months." }),
    line("k689-efs-cps10-36m", { immature: "The first interim analysis reported event-free survival at a median follow-up of 38.3 months." }, shared5)),
  claim("perioperative", perioperativeCps1, "event-free-survival", "k689-cps1",
    "With a combined positive score of 1 or more, neoadjuvant and adjuvant pembrolizumab improved event-free survival at 36 months, 58.2% versus 44.9% with standard care alone (hazard ratio 0.70, 95% CI 0.55 to 0.89).",
    subgroup("k689-efs-cps1", { immature: "The first interim analysis reported event-free survival at a median follow-up of 38.3 months." }),
    line("k689-efs-cps1-36m", { immature: "The first interim analysis reported event-free survival at a median follow-up of 38.3 months." }, shared5)),
  claim("perioperative", perioperative, "event-free-survival", "k689-total",
    "Across all participants, neoadjuvant and adjuvant pembrolizumab improved event-free survival at 36 months, 57.6% versus 46.4% with standard care alone (hazard ratio 0.73, 95% CI 0.58 to 0.92).",
    line("k689-efs-total", { immature: "The first interim analysis reported event-free survival at a median follow-up of 38.3 months." }),
    line("k689-efs-total-36m", { immature: "The first interim analysis reported event-free survival at a median follow-up of 38.3 months." }, shared5)),
  claim("perioperative", perioperative, ae, "k689-safety",
    "Grade 3 or higher treatment-related events occurred in 44.6% with pembrolizumab and 42.9% with standard care alone, including deaths in 1.1% and 0.3%."),
  claim("perioperative", perioperative, ae, "k689-immune",
    "Potentially immune-mediated events of grade 3 or higher occurred in 10.0% of participants given pembrolizumab."),
  ...absenceClaims,
  ...regulatoryClaims,
];
