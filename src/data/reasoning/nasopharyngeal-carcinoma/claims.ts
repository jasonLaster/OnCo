import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { antibodyGap, curativeGap } from "./claims-absence";
import { npcId } from "./cohorts";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const interim = { immature: "This was an interim analysis." };
const imprecise = { imprecise: "The confidence interval includes no difference." };

function claim(id: string, statement: string, inference: Line["inference"] = "randomized-comparison",
  applicability?: Record<string, string>, ...companions: string[]): ClaimInput {
  const result = npcId(id);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing nasopharyngeal carcinoma binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  const kind = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety"
    : inference === "single-arm" ? "rate" : "effect";
  const evidence: Line[] = [{ result, direction: "supports", inference, applicability }];
  for (const companion of companions) evidence.push({ result: npcId(companion), direction: "supports", inference,
    applicability: Object.fromEntries(Object.entries(applicability ?? {}).filter(([key]) => key !== "imprecise")),
    overlapNote: "Both results describe the same patients, so together they count once." });
  return { id: result, kind, situation: population, intervention, comparator, outcome: { endpoint }, statement, evidence };
}

const effect = (id: string, statement: string, ...companions: string[]) => claim(id, statement, "randomized-comparison", undefined, ...companions);
const single = (id: string, statement: string) => claim(id, statement, "single-arm");
const safety = (id: string, statement: string) => claim(id, statement, "rate-description");

export const claims: ClaimInput[] = [
  effect("int0099-pfs-3y", "Adding cisplatin during radiotherapy, then cisplatin with fluorouracil, raised the three-year progression-free survival rate from 24% to 69%."),
  effect("int0099-os-3y", "With the same added chemotherapy, the three-year survival rate was 78% against 47% with radiotherapy alone."),

  effect("gem2012-rfs-hr", "Gemcitabine with cisplatin before chemoradiotherapy improved recurrence-free survival; at three years the rates were 85.3% and 76.5%.", "gem2012-rfs-3y"),
  effect("gem2012-os-hr", "At the final analysis, people given induction chemotherapy lived longer, with five-year survival of 87.9% against 78.8%.", "gem2012-os-5y"),
  safety("gem2012-ae", "Acute side effects of grade 3 or 4 occurred in 75.7% with induction chemotherapy and 55.7% without it."),
  safety("gem2012-late", "At the final analysis, serious late side effects were about as frequent with induction chemotherapy, 11.3%, as without it, 11.4%."),

  effect("cont-efs-hr", "Adding sintilimab to induction chemotherapy and chemoradiotherapy improved event-free survival; at 36 months the rates were 86% and 76%.", "cont-efs-36m"),
  safety("cont-ae", "In CONTINUUM for high-risk locoregionally advanced nasopharyngeal carcinoma, grade 3 or 4 adverse events occurred in 74% (155 of 210) with sintilimab versus 65% (140 of 215) with standard therapy."),
  safety("cont-irae", "In CONTINUUM, grade 3 or 4 immune-related adverse events occurred in 10% (20 of 210) of patients given sintilimab."),

  effect("dipper-efs-hr", "Camrelizumab given after chemoradiotherapy improved event-free survival compared with observation; at three years the rates were 86.9% and 77.3%.", "dipper-efs-3y"),
  safety("dipper-ae", "In DIPPER for high-risk nasopharyngeal carcinoma after chemoradiotherapy, grade 3 or 4 adverse events occurred in 11.2% (23 of 226) with adjuvant camrelizumab versus 3.2% (7 of 224) with observation."),

  effect("gem2011-pfs-hr", "As first treatment for recurrent or metastatic disease, gemcitabine with cisplatin delayed progression compared with fluorouracil with cisplatin; the medians were 7.0 and 5.6 months.", "gem2011-pfs-median"),
  effect("gem2011-os-hr", "People given gemcitabine with cisplatin also lived longer, with median survival of 22.1 months against 18.6 months.", "gem2011-os-median", "gem2011-os-5y"),
  safety("gem2011-stop", "Fewer people stopped treatment because of drug side effects on gemcitabine with cisplatin, 3% against 8%."),

  effect("jup-pfs-hr", "Adding toripalimab to gemcitabine and cisplatin delayed progression; median progression-free survival was 21.4 months against 8.2 months.", "jup-pfs-median"),
  effect("jup-os-hr", "Adding toripalimab also lengthened survival; the median was not reached with toripalimab and was 33.7 months with placebo.", "jup-os-median"),
  safety("jup-irae", "Immune-related adverse events of grade 3 or higher occurred in 9.6% with toripalimab and 1.4% with placebo."),

  claim("cap-pfs-hr", "Adding camrelizumab to gemcitabine and cisplatin delayed progression; the medians were 9.7 months and 6.9 months.",
    "randomized-comparison", interim, "cap-pfs-median"),
  effect("cap-os-hr", "With five years of follow-up, median survival was 34.5 months with camrelizumab and 26.6 months with placebo.", "cap-os-median", "cap-os-5y"),
  safety("cap-sae", "Serious adverse events were reported in 44% with camrelizumab and 37% with placebo."),

  effect("r309-pfs-hr", "Adding tislelizumab to gemcitabine and cisplatin delayed progression; the medians were 9.6 months and 7.4 months.", "r309-pfs-median"),
  claim("r309-os-hr", "Median survival was 45.3 months with tislelizumab and 31.8 months with placebo, but the confidence interval for the difference included no effect.",
    "randomized-comparison", imprecise, "r309-os-median"),
  safety("r309-imae", "Immune-mediated adverse events occurred in 53.4% with tislelizumab and 37.7% with placebo."),

  claim("kn122-os-hr", "After platinum chemotherapy, pembrolizumab did not lengthen survival significantly compared with the investigator’s choice of capecitabine, gemcitabine or docetaxel. The medians were 17.2 and 15.3 months.",
    "randomized-comparison", imprecise, "kn122-os-median"),
  safety("kn122-trae", "Treatment-related adverse events of grade 3 to 5 occurred in 10.3% with pembrolizumab and 43.8% with chemotherapy."),

  single("polaris-orr", "After earlier chemotherapy, 20.5% of people given toripalimab alone had a response."),
  single("polaris-pfs", "In POLARIS-02 (190 patients with chemotherapy-refractory recurrent or metastatic nasopharyngeal carcinoma), median progression-free survival with toripalimab was 1.9 months."),
  single("polaris-os", "In POLARIS-02 (190 patients with chemotherapy-refractory recurrent or metastatic nasopharyngeal carcinoma), median overall survival with toripalimab was 17.4 months."),

  antibodyGap,
  curativeGap,
];
