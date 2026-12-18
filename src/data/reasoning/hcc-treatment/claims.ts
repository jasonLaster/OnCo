import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { firstLineGaps, survivalGaps } from "./claims-absence";
import { regulatoryClaims } from "./claims-regulatory";
import { adjuvant, first, himalaya, im150, leap, reflect, taceEligible } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;
const line = (id: string, applicability: Notes = {}, overlapNote?: string): Line =>
  ({ result: "hcc-" + id, direction: "supports", inference: "randomized-comparison", applicability, overlapNote });
const earlier = (id: string, superseded: string, notes: Notes = {}) =>
  line(id, { ...notes, superseded }, "Earlier follow-up of the same randomised participants.");
const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
function claim(trial: keyof typeof arms, situation: Situation, endpoint: Endpoint, id: string, statement: string, ...evidence: Line[]): ClaimInput {
  return {
    id: "hcc-" + id, kind: endpoint === ae ? "safety" : "effect", statement, situation, ...arms[trial],
    outcome: endpoint === ae ? { endpoint } : { endpoint, timeOrigin: "randomization" },
    evidence: evidence.length ? evidence : [{ ...line(id), inference: endpoint === ae ? "rate-description" : "randomized-comparison" }],
  };
}
const updated = { analysis: "The longer follow-up was a post hoc analysis with descriptive significance tests." };
const stride = { analysis: "The long-term survival analysis was exploratory." };
const interim = { immature: "The publication reports the preplanned interim survival analysis." };
const imprecise = "The confidence interval includes no difference and allows benefit or harm.";
const ni = { imprecise: "The upper confidence limit is below the non-inferiority margin. The interval includes no difference." };

export const claims: ClaimInput[] = [
  claim("im150", im150, os, "im150-os",
    "In IMbrave150 at 15.6 months median follow-up for untreated unresectable hepatocellular carcinoma, atezolizumab plus bevacizumab improved overall survival over sorafenib (median 19.2 versus 13.4 months; updated hazard ratio 0.66, 95% CI 0.52 to 0.85, descriptive P < 0.001; primary hazard ratio 0.58).",
    line("im150-os", updated), earlier("im150-os-primary", "The update extends follow-up of the original survival comparison.")),
  claim("im150", im150, pfs, "im150-pfs",
    "In IMbrave150 for untreated unresectable hepatocellular carcinoma, atezolizumab plus bevacizumab prolonged progression-free survival over sorafenib (updated median 6.9 versus 4.3 months; hazard ratio 0.65, 95% CI 0.53 to 0.81, descriptive P < 0.001; primary hazard ratio 0.59).",
    line("im150-pfs", updated), earlier("im150-pfs-primary", "The update replaces the initial progression estimate.")),
  claim("im150", im150, ae, "im150-safety",
    "In IMbrave150 for untreated unresectable hepatocellular carcinoma, grade 3 or 4 treatment-related adverse events occurred in 43% (143 of 329) with atezolizumab plus bevacizumab versus 46% (72 of 156) with sorafenib."),
  claim("stride", himalaya, ae, "stride-safety",
    "Grade 3 or 4 events emerging during treatment occurred in 50.5% with STRIDE and 52.4% with sorafenib."),
  claim("stride", himalaya, os, "stride-os",
    "A single priming dose of tremelimumab plus regular durvalumab improved survival versus sorafenib, with 19.6% versus 9.4% alive at 60 months (updated hazard ratio 0.76).",
    line("stride-os", stride), line("stride-os-landmark", stride, "Survival at a fixed time in the same groups."),
    earlier("stride-os-four-year", "The five-year report extends the four-year follow-up.", stride),
    earlier("stride-os-primary", "The planned primary test established benefit before the longer follow-up.")),
  claim("durva", himalaya, ae, "durva-safety",
    "Grade 3 or 4 events emerging during treatment occurred in 37.1% with durvalumab alone and 52.4% with sorafenib."),
  claim("durva", himalaya, os, "durva-os",
    "Durvalumab alone met the secondary non-inferiority test against sorafenib for overall survival (hazard ratio 0.86, upper confidence limit 1.03, margin 1.08).",
    line("durva-os", ni)),
  claim("cm9dw", first, os, "cm9dw-os",
    "In CheckMate 9DW at 35.2 months median follow-up for untreated unresectable hepatocellular carcinoma, nivolumab plus ipilimumab improved overall survival over lenvatinib or sorafenib (median 23.7 versus 20.6 months; hazard ratio 0.79, 95% CI 0.65 to 0.96, P = 0.018; 36-month survival 38% versus 24%).",
    line("cm9dw-os", interim), line("cm9dw-os-landmark", interim, "Later survival in the same patients after the survival curves crossed.")),
  claim("cm9dw", first, os, "cm9dw-early",
    "In CheckMate 9DW during the first 6 months after randomisation, deaths were more frequent with nivolumab plus ipilimumab than with investigator choice of lenvatinib or sorafenib (hazard ratio 1.65, 95% CI 1.12 to 2.43).",
    line("cm9dw-early", { analysis: "This time-specific estimate describes the crossing curves. The primary test covered the full follow-up." })),
  claim("cm9dw", first, ae, "cm9dw-safety",
    "Grade 3 or 4 treatment-related events occurred in 41% with nivolumab plus ipilimumab and 42% with kinase inhibitors. More deaths were attributed to immunotherapy."),
  claim("reflect", reflect, ae, "reflect-safety",
    "In REFLECT for first-line unresectable hepatocellular carcinoma, any-grade hypertension occurred in 42% (201 patients) with lenvatinib versus 30% (144 patients) with sorafenib."),
  claim("reflect", reflect, os, "reflect-os",
    "Lenvatinib met the overall survival non-inferiority criterion versus sorafenib (hazard ratio 0.92, 95% CI 0.79 to 1.06, margin 1.08).", line("reflect-os", ni)),
  claim("leap", leap, ae, "leap-safety",
    "Grade 3 or 4 treatment-related rises in the liver enzyme aspartate aminotransferase occurred in 7% with lenvatinib plus pembrolizumab versus 4% with lenvatinib plus placebo."),
  claim("leap", leap, os, "leap-os",
    "Adding pembrolizumab to lenvatinib missed the prespecified overall survival superiority threshold (hazard ratio 0.84)."),
  claim("leap", leap, pfs, "leap-pfs",
    "Adding pembrolizumab to lenvatinib also missed the prespecified progression-free survival superiority threshold (hazard ratio 0.87).",
    line("leap-pfs", { imprecise })),
  claim("im050", adjuvant, "recurrence-free-survival", "im050-rfs",
    "After resection or ablation, the early recurrence-free survival advantage of atezolizumab plus bevacizumab over surveillance was lost with longer follow-up (hazard ratio 0.72 at interim analysis, then 0.90, 95% CI 0.72 to 1.12).",
    line("im050-rfs", { imprecise, analysis: "The updated recurrence analysis was post hoc." }),
    earlier("im050-rfs-interim", "The apparent benefit at the planned interim analysis did not persist.", { immature: "Follow-up was incomplete at the initial positive analysis." })),
  claim("im050", adjuvant, os, "im050-os",
    "Overall survival after resection or ablation remained uncertain at the second interim analysis of atezolizumab plus bevacizumab versus surveillance (hazard ratio 1.26, 95% CI 0.85 to 1.87).",
    line("im050-os", { imprecise, immature: "Overall survival follow-up was still incomplete." })),
  claim("im050", adjuvant, ae, "im050-safety",
    "In IMbrave050 after resection or ablation of high-risk hepatocellular carcinoma, grade 3 or 4 adverse events occurred in 41% (136 of 332) with adjuvant atezolizumab plus bevacizumab versus 13% (44 of 330) with active surveillance."),
  claim("emerald", taceEligible, pfs, "emerald-pfs",
    "With chemoembolisation, adding durvalumab and bevacizumab prolonged median progression-free survival to 15.0 months versus 8.2 with placebo (hazard ratio 0.77)."),
  claim("emeraldDurva", taceEligible, pfs, "emerald-durva-pfs",
    "Adding durvalumab alone to chemoembolisation showed no clear improvement in progression-free survival versus placebo (hazard ratio 0.94).",
    line("emerald-durva-pfs", { imprecise })),
  ...survivalGaps,
  ...firstLineGaps,
  ...regulatoryClaims,
  {
    id: "hcc-indirect-choice", kind: "translation", situation: first,
    statement: "The first-line trials cannot rank the immunotherapy combinations by overall survival.",
    premises: ["hcc-im150-os", "hcc-stride-os", "hcc-cm9dw-os", ...firstLineGaps.map(c => c.id)],
    regimen: "choice-among-atezolizumab-bevacizumab-stride-and-nivolumab-ipilimumab",
    assumptions: [{
      id: "separate-trials-read-side-by-side", kind: "baseline-exchangeability",
      statement: "Each combination's survival result against its own control is read side by side for one first-line choice. Ranking the combinations would require comparable bleeding exclusions, control treatments and follow-up across trials.",
      from: ["hcc-im150-os", "hcc-stride-os", "hcc-cm9dw-os"],
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
    }],
  },
];
