import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import { BOX_TWO, HIGH, INTERMEDIATE, PROSTATE } from "./situations";

const outcome = (endpoint: Endpoint) => ({ endpoint, timeOrigin: "randomization" as const });
const assigned = (result: string, applicability: Record<string, string> = {}, overlapNote?: string) =>
  ({ result, direction: "supports" as const, inference: "randomized-comparison" as const, applicability, overlapNote });
const protect = { prostateCpg: "Whole ProtecT population, including men subsequently classified in the higher Cambridge groups. These are not estimates within each group." };
const cuts = (event: string) => [
  assigned(`protect-${event}-15y`, protect),
  assigned(`protect-${event}-10y`, { ...protect, superseded: "The later analysis extends follow-up of the same assignments." },
    "Earlier counts in the same trial, retained to distinguish the cut underlying NICE box 2."),
];
const repeat = "A different follow-up visit among overlapping questionnaire respondents in ProtecT.";
const rtog = { prostateCpg: "RTOG 0815 used stage, Gleason score or PSA criteria and included a brachytherapy boost option. The whole trial does not isolate either Cambridge group." };

export const trialClaims: ClaimInput[] = [
  {
    id: "prostate-protect-deaths", kind: "effect", situation: BOX_TWO, outcome: outcome("prostate-cancer-mortality"),
    statement: "Among 1643 men randomised in ProtecT, 45 (2.7%) died from prostate cancer by the median 15-year analysis, with no significant difference across monitoring (17, 3.1%), surgery (12, 2.2%) and radiotherapy (16, 2.9%) (P = 0.53).",
    evidence: cuts("pc-deaths"),
  },
  {
    id: "prostate-protect-spread", kind: "effect", situation: BOX_TWO, outcome: outcome("distant-metastasis"),
    statement: "At median follow-up of 15 years, more men developed metastases with monitoring (51, 9.4%) than with surgery (26, 4.7%) or radiotherapy (27, 5.0%).",
    evidence: cuts("metastases"),
  },
  {
    id: "prostate-protect-progression", kind: "effect", situation: BOX_TWO, outcome: outcome("clinical-progression"),
    statement: "At the 15-year analysis clinical progression affected 25.9% assigned to monitoring, 10.5% to surgery and 11.0% to radiotherapy.",
    evidence: cuts("progression"),
  },
  {
    id: "prostate-pads", kind: "rate", situation: BOX_TWO, outcome: outcome("urinary-incontinence"),
    statement: "In monitoring, surgery and radiotherapy order, pad use was 4%, 46% and 5% at 6 months and 8%, 17% and 4% at 6 years.",
    evidence: [assigned("protect-pads-6m", protect), assigned("protect-pads-6y", protect, repeat)],
  },
  {
    id: "prostate-late-pads", kind: "rate", situation: BOX_TWO, outcome: outcome("urinary-incontinence"),
    statement: "Across years 7 to 12, leakage requiring pads ranged from 9 to 11% with monitoring, 18 to 24% with surgery and 3 to 8% with radiotherapy.",
    evidence: [assigned("protect-pads-7-12y", protect)],
  },
  {
    id: "prostate-erections", kind: "rate", situation: BOX_TWO, outcome: outcome("erectile-function"),
    statement: "Erections sufficient for intercourse fell from 67% overall at baseline to 52%, 12% and 22% at 6 months with monitoring, surgery and radiotherapy respectively, then converged at low levels by year 12.",
    evidence: [assigned("protect-erections-6m", protect), assigned("protect-erections-7y", protect, repeat)],
  },
  {
    id: "prostate-leakage", kind: "rate", situation: BOX_TWO, outcome: outcome("faecal-leakage"),
    statement: "By year 12, faecal leakage affected 12% assigned to radiotherapy and 6% in the other groups.",
    evidence: [assigned("protect-faecal-leakage-12y", protect)],
  },
  {
    id: "prostate-pivot-specific", kind: "effect", situation: PROSTATE, outcome: outcome("prostate-cancer-mortality"),
    statement: "PIVOT found no clear difference in deaths attributed to prostate cancer or treatment with surgery versus observation (hazard ratio 0.63, 95% CI 0.39 to 1.02).",
    evidence: [assigned("pivot-pc-deaths-2017", { imprecise: "The interval includes both appreciable benefit and no effect." })],
  },
  {
    id: "prostate-pivot-os", kind: "effect", situation: PROSTATE, outcome: outcome("overall-survival"),
    statement: "Extended PIVOT follow-up suggested a small overall survival advantage for surgery over observation (hazard ratio 0.84, 95% CI 0.70 to 1.00).",
    evidence: [
      assigned("pivot-os-2020"),
      assigned("pivot-os-2017", { imprecise: "The earlier confidence interval included no effect.", superseded: "Further follow-up updated all-cause mortality only." }, "The same PIVOT assignments at the earlier analysis."),
    ],
  },
  {
    id: "prostate-spcg4", kind: "effect", situation: PROSTATE, outcome: outcome("prostate-cancer-mortality"),
    statement: "In clinically detected localised cancer, SPCG-4 found fewer prostate cancer deaths with surgery than watchful waiting (relative risk 0.55, 95% CI 0.41 to 0.74).",
    evidence: [assigned("spcg4-pc-deaths-2018")],
  },
  {
    id: "prostate-chhip", kind: "effect", situation: PROSTATE, outcome: outcome("biochemical-or-clinical-failure"),
    statement: "CHHiP found 60 Gy in 20 fractions over 4 weeks non-inferior to 74 Gy in 37 fractions for biochemical or clinical failure (90.6% versus 88.3% free of failure at 5 years).",
    evidence: [
      assigned("chhip-failure-60-vs-74", { imprecise: "The 90% interval includes unity but its upper bound of 1.03 is below the prespecified 1.208 non-inferiority margin. This does not establish superiority." }),
      assigned("chhip-failure-free-5y", {}, "The same comparison as landmark rates, plus the third schedule."),
    ],
  },
  {
    id: "prostate-short-adt-spread", kind: "effect", situation: INTERMEDIATE, outcome: outcome("distant-metastasis"),
    statement: "In RTOG 0815 for intermediate-risk localised prostate cancer, adding 6 months of androgen deprivation to dose-escalated radiation reduced distant metastases (hazard ratio 0.25, P < 0.001).",
    evidence: [assigned("rtog0815-dm", rtog)],
  },
  {
    id: "prostate-short-adt-os", kind: "effect", situation: INTERMEDIATE, outcome: outcome("overall-survival"),
    statement: "The intermediate-risk trial found no clear overall survival benefit from adding short-term androgen deprivation (hazard ratio 0.85, 95% CI 0.65 to 1.11).",
    evidence: [assigned("rtog0815-os", { ...rtog, imprecise: "The confidence interval includes benefit and harm." })],
  },
  {
    id: "prostate-short-adt-harms", kind: "safety", situation: INTERMEDIATE, outcome: outcome("adverse-event"),
    statement: "Acute grade 3 or worse adverse events rose from 2% with dose-escalated radiation alone to 12% with added short-term hormone therapy.",
    evidence: [assigned("rtog0815-acute-ae", rtog)],
  },
  {
    id: "prostate-long-adt", kind: "effect", situation: HIGH, outcome: outcome("overall-survival"),
    statement: "In EORTC 22961 for locally advanced prostate cancer, stopping androgen suppression at six months led to worse survival than continuing to three years (5-year overall mortality 19.0% versus 15.2%; hazard ratio 1.42, P = 0.65 for non-inferiority).",
    evidence: [assigned("eortc22961-os", { prostateCpg: "EORTC enrolled locally advanced disease without a Cambridge split and randomised only after radiation and the initial six months of suppression." })],
  },
  {
    id: "prostate-docetaxel-os", kind: "effect", regimen: "docetaxel-for-nonmetastatic-disease", situation: HIGH, outcome: outcome("overall-survival"), intervention: ["docetaxel"],
    statement: "Longer STAMPEDE follow-up in nonmetastatic disease did not establish a survival benefit from adding docetaxel (hazard ratio 0.88, 95% CI 0.64 to 1.21).",
    evidence: [assigned("stampede-m0-docetaxel-os", { prostateCpg: "The nonmetastatic comparison included men with or without prostate radiation and did not select by Cambridge group.", imprecise: "The interval allows benefit or harm." })],
  },
];
