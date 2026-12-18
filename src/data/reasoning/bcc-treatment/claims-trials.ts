import type { ClaimInput } from "@/lib/reasoning/argument";
import { BCC, FACE, HEAD_NODULAR, PRIMARY, RECURRENT, SINS, SUPERFICIAL } from "./situations";

const line = (id: string, overlapNote?: string, applicability?: Record<string, string>) =>
  ({ result: "bcc-" + id, direction: "supports" as const, inference: "randomized-comparison" as const, overlapNote, applicability });
// The methods, interpretation and timing in the SINS abstracts are context for the
// same results, not additional estimates or independent cohorts.
const sins = (pmid: string, text: string) => ({
  quote: { label: "SINS trial, abstract", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn: "2026-12-12", text },
  direction: "supports" as const, inference: "randomized-comparison" as const,
});
const early = (id: string, superseded: string) =>
  line(id, "Earlier follow-up in the same trial.", { superseded });
const review = "The review reanalyses primary tumours from the same trial. Its denominators differ from the trial report.";
const ratings = "The same comparison judged by different people. The sets of ratings may overlap.";
const ratio = "Relative and absolute estimates from the same comparison.";
const facial = { endpoint: "local-recurrence", timeOrigin: "surgery" } as const;
const failure = { endpoint: "local-treatment-failure", timeOrigin: "post-treatment" } as const;
const appearance = { endpoint: "cosmetic-outcome" } as const;

export const trialClaims: ClaimInput[] = [
  {
    id: "bcc-sins-control", kind: "effect", situation: SINS, intervention: ["imiquimod"],
    statement: "Clinical success with imiquimod versus excision was 84% versus 98% at three years and 82.5% versus 97.7% at five years in SINS.",
    outcome: { endpoint: "local-treatment-success", timeOrigin: "start-of-treatment" },
    evidence: [
      line("sins-success-5y"), line("sins-rr-5y", ratio),
      early("sins-success-3y", "The clinical review at three years preceded the five-year records check."),
      early("sins-rr-3y", "The original analysis used a 98% interval and the five-year report used 95%."),
      sins("27932240", "Participants were randomized to imiquimod 5% cream once daily (superficial basal cell carcinoma, 6 weeks; nodular basal cell carcinoma, 12 weeks) or excisional surgery (4-mm margin)."),
      sins("27932240", "Most imiquimod treatment failures occurred in year 1."),
      sins("24332516", "Participants were randomly assigned (1:1) via computer-generated blocked randomisation, stratified by centre and tumour type, to receive either imiquimod 5% cream once daily for 6 weeks (superficial) or 12 weeks (nodular), or surgical excision with a 4 mm margin."),
      sins("24332516", "Although excisional surgery remains the best treatment for low-risk basal-cell carcinoma, imiquimod cream might still be a useful treatment option for small low-risk superficial or nodular basal-cell carcinoma dependent on factors such as patient preference, size and site of the lesion, and whether the patient has more than one lesion."),
    ],
  },
  {
    id: "bcc-sins-harms", kind: "safety", situation: SINS, intervention: ["imiquimod"],
    statement: "In SINS for low-risk superficial or nodular BCC, itching occurred in 211 versus 129 participants, weeping in 160 versus 81, and withdrawal for adverse events in 12 (5%) versus 4 (2%) with imiquimod versus excision.",
    evidence: [line("sins-itching"), line("sins-weeping", "A person could report both symptoms."),
      line("sins-withdrawal", "Withdrawals in the same trial may include people reporting those symptoms.")],
  },
  {
    id: "bcc-dutch-control", kind: "rate", situation: SUPERFICIAL,
    statement: "Five-year tumour-free survival was 62.7% with MAL-PDT, 80.5% with imiquimod and 70.0% with fluorouracil for superficial BCC.",
    outcome: { endpoint: "local-treatment-success", timeOrigin: "post-treatment" },
    evidence: [line("dutch-5y"),
      early("dutch-3y", "The later intention-to-treat report updates follow-up. Its estimates exceed the earlier ones, so these are separate analyses, not points on a single curve."),
      early("dutch-1y", "The original endpoint required clearance at both three and twelve months. Later reports estimate tumour-free survival.")],
  },
  {
    id: "bcc-imi-pdt", kind: "effect", situation: SUPERFICIAL, outcome: failure, intervention: ["imiquimod"], comparator: ["methyl-aminolevulinate"],
    statement: "In the Dutch three-arm trial reported by Jansen and colleagues for superficial BCC, imiquimod reduced 5-year treatment failure compared with MAL-PDT (hazard ratio 0.48, 95% CI 0.32 to 0.71, P < 0.001).", evidence: [line("dutch-imi-pdt")],
  },
  {
    id: "bcc-imi-fu", kind: "effect", situation: SUPERFICIAL, outcome: failure, intervention: ["imiquimod"], comparator: ["fluorouracil"],
    statement: "In the Dutch three-arm trial reported by Jansen and colleagues for superficial BCC, imiquimod reduced 5-year treatment failure compared with fluorouracil (hazard ratio 0.65, 95% CI 0.43 to 0.98, P = 0.04).", evidence: [line("dutch-imi-fu")],
  },
  {
    id: "bcc-fu-pdt", kind: "effect", situation: SUPERFICIAL, outcome: failure, intervention: ["fluorouracil"], comparator: ["methyl-aminolevulinate"],
    statement: "In the Dutch three-arm trial reported by Jansen and colleagues for superficial BCC, 5-year treatment failure did not differ significantly between fluorouracil and MAL-PDT (hazard ratio 0.74, 95% CI 0.53 to 1.05, P = 0.09).",
    evidence: [line("dutch-fu-pdt", undefined, { imprecise: "The hazard ratio interval of 0.53 to 1.05 includes no difference." })],
  },
  {
    id: "bcc-mohs-primary", kind: "effect", situation: PRIMARY, outcome: facial,
    statement: "For high-risk primary facial BCC, ten-year recurrence was 4.4% with Mohs and 12.2% with excision, a statistically uncertain difference.",
    evidence: [line("mohs-primary-10y"), early("mohs-primary-5y", "The ten-year extension captured additional late recurrences."),
      line("review-mohs-3y-rates", review), line("review-mohs-5y-rates", review),
      line("review-mohs-3y-rr", review, { imprecise: "The three-year interval includes both benefit and harm." }),
      line("review-mohs-5y-rr", review, { imprecise: "The five-year interval includes both benefit and harm." })],
  },
  {
    id: "bcc-mohs-recurrent", kind: "effect", situation: RECURRENT, outcome: facial,
    statement: "In the Maastricht trial reported by van Loo and colleagues (204 recurrent facial BCCs), Mohs surgery reduced 10-year recurrence compared with surgical excision (3.9% versus 13.5%, P = 0.023; 5-year rates 2.4% versus 12.1%, P = 0.015).",
    evidence: [line("mohs-recurrent-10y"), early("mohs-recurrent-5y", "The extension estimates cumulative recurrence over ten years.")],
  },
  {
    id: "bcc-pdt-nodular", kind: "effect", situation: HEAD_NODULAR, intervention: ["methyl-aminolevulinate"],
    statement: "One small study found more recurrences after MAL-PDT than excision at three years in low-risk nodular head and neck BCC.",
    outcome: { endpoint: "local-recurrence" }, evidence: [line("review-nodular-rates"), line("review-nodular-rr", ratio)],
  },
  {
    id: "bcc-rt-recurrence", kind: "effect", situation: FACE, outcome: { endpoint: "local-recurrence" },
    statement: "In one trial of primary facial BCC, recurrence at three years was more frequent with radiotherapy than with excision under frozen section control.",
    evidence: [line("review-rt-rates"), line("review-rt-rr", ratio)],
  },
  {
    id: "bcc-imi-appearance", kind: "effect", situation: SINS, intervention: ["imiquimod"], outcome: appearance,
    statement: "Observers more often rated appearance good or excellent with imiquimod than excision at three years, while patient ratings showed no clear difference.",
    evidence: [line("cosmetic-imi-observer"), line("cosmetic-imi-participant", ratings, { imprecise: "Patient ratings span a risk ratio of 0.94 to 1.06." })],
  },
  {
    id: "bcc-pdt-appearance", kind: "effect", situation: SINS, intervention: ["methyl-aminolevulinate"], outcome: appearance,
    statement: "In the Cochrane review by Thomson and colleagues (2 studies, 309 participants with low-risk nodular or superficial BCC), 1-year good or excellent cosmetic outcomes were more common after MAL-PDT than excision by participant rating (97.3% versus 82.5%; risk ratio 1.18, 95% CI 1.09 to 1.27) and observer rating (87.1% versus 46.6%; risk ratio 1.87, 95% CI 1.54 to 2.26).",
    evidence: [line("cosmetic-pdt-participant"), line("cosmetic-pdt-observer", ratings)],
  },
  {
    id: "bcc-rt-appearance", kind: "effect", situation: FACE, outcome: appearance,
    statement: "Patients and observers less often rated appearance good or excellent after radiotherapy than excision at four years.",
    evidence: [line("cosmetic-rt-participant"), line("cosmetic-rt-observer", ratings)],
  },
  {
    id: "bcc-new-primary", kind: "prognosis", situation: BCC, outcome: { endpoint: "second-primary" },
    statement: "In a historical synthesis the cumulative risk of a subsequent BCC was 44% over three years.",
    evidence: [{ result: "bcc-second-primary-3y", direction: "supports", inference: "rate-description" }],
  },
];
