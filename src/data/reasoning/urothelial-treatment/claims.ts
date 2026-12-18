import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms, cm274Assay, javelinAssay } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { carbo, cis, first, maintenance, maintenancePositive, perioperative, positive, resected, tumourPositive } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;
const line = (id: string, applicability: Notes = {}, overlapNote?: string, inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ result: "uro-" + id, direction: "supports", inference, applicability, overlapNote });
const subgroup = (id: string, notes: Notes = {}) => line(id, notes, undefined, "randomized-subgroup");
const earlier = (id: string, superseded: string, notes: Notes = {}, inference: Line["inference"] = "randomized-comparison") =>
  line(id, { ...notes, superseded }, "Earlier follow-up of the same participants.", inference);
const os = "overall-survival";
const dfs = "disease-free-survival";
const pfs = "progression-free-survival";
const orr = "objective-response";
const ae = "adverse-event";
function claim(trial: keyof typeof arms, situation: Situation, endpoint: Endpoint, id: string, statement: string, ...evidence: Line[]): ClaimInput {
  const timed = endpoint === os || endpoint === dfs || endpoint === pfs || endpoint === "event-free-survival";
  return {
    id: "uro-" + id, situation, kind: endpoint === ae ? "safety" : "effect", statement, ...arms[trial],
    outcome: timed ? { endpoint, timeOrigin: "randomization" } : { endpoint },
    evidence: evidence.length ? evidence : [line(id, {}, undefined, endpoint === ae ? "rate-description" : "randomized-comparison")],
  };
}

const imprecise = "The confidence interval includes no difference and allows benefit or harm.";
const interim = { immature: "NIAGARA reported a planned interim analysis before final survival follow-up." };
const positiveAtBaseline: Situation = { ...resected, ctdna: ["detected"] };
const biomarker = {
  analysis: "This exploratory comparison used banked baseline samples from a subset of the trial.",
  subgroup: "The reports do not establish a prespecified test of benefit within the ctDNA-positive subgroup.",
};
const evExploratory = { analysis: "Cisplatin eligibility was a stratification factor. The trial was not powered to compare treatment effects between subgroups." };
const laterDfs = "The report with five years of minimum follow-up updates this disease-free survival estimate.";

export const claims: ClaimInput[] = [
  claim("niagara", perioperative, "event-free-survival", "niagara-efs",
    "In operable muscle-invasive bladder cancer, adding perioperative durvalumab to chemotherapy improved event-free survival (hazard ratio 0.68), counting failure to undergo cystectomy among the events.",
    line("niagara-efs", interim)),
  claim("niagara", perioperative, os, "niagara-os",
    "With durvalumab before and after cystectomy, survival at 24 months was 82.2% versus 75.2% with neoadjuvant chemotherapy and surgery alone (hazard ratio 0.75).",
    line("niagara-os", interim)),
  claim("niagara", perioperative, "pathologic-complete-response", "niagara-pcr",
    "Complete response at surgery was 33.8% versus 25.8% in the planned analysis, which missed statistical significance, and 37.3% versus 27.5% in an exploratory reanalysis.",
    line("niagara-pcr"),
    line("niagara-pcr-reanalysis", { analysis: "The repeat analysis incorporated pathology results omitted because of an incorrect cutoff date." },
      "The same surgical specimens were reassessed without a new randomisation.")),
  claim("niagara", perioperative, ae, "niagara-safety",
    "Grade 3 or 4 treatment-related events occurred in 40.6% with perioperative durvalumab and 40.9% with chemotherapy alone."),

  claim("cm274", resected, dfs, "cm274-dfs",
    "After radical surgery for high-risk urothelial cancer, median disease-free survival was 21.9 months with nivolumab and 11.0 with placebo across all randomised patients (hazard ratio 0.74).",
    line("cm274-dfs"), earlier("cm274-dfs-update", laterDfs), earlier("cm274-dfs-primary", laterDfs)),
  { ...claim("cm274", tumourPositive, dfs, "cm274-dfs-positive",
    "With tumour PD-L1 expression of at least 1%, median disease-free survival was 55.5 months with nivolumab and 8.4 with placebo (hazard ratio 0.58).",
    subgroup("cm274-dfs-positive"), earlier("cm274-dfs-positive-update", laterDfs, {}, "randomized-subgroup"),
    earlier("cm274-dfs-positive-primary", laterDfs, {}, "randomized-subgroup")), assay: cm274Assay },
  claim("cm274", resected, os, "cm274-os",
    "With longer follow-up, median survival was 75.0 months with nivolumab versus 50.1 with placebo, but the survival benefit remained uncertain (hazard ratio 0.83, 95% CI 0.67 to 1.02).",
    line("cm274-os", { imprecise }), earlier("cm274-os-interim", "The later interval includes no effect.", { immature: "This was the first interim survival analysis." })),
  claim("cm274", resected, ae, "cm274-safety",
    "Grade 3 or higher treatment-related events occurred in 17.9% with nivolumab and 7.2% with placebo, including fatal pneumonitis with nivolumab."),
  claim("ambassador", resected, dfs, "ambassador-dfs",
    "In high-risk urothelial cancer after surgery, pembrolizumab prolonged median disease-free survival to 29.6 months versus 14.2 with observation (hazard ratio 0.73)."),
  claim("ambassador", resected, os, "ambassador-os",
    "The interim survival analysis did not show a clear difference between pembrolizumab and observation (hazard ratio 0.98, 95% CI 0.76 to 1.26).",
    line("ambassador-os", { imprecise, immature: "Overall survival was a separate primary endpoint at its second interim analysis." })),

  claim("im010", resected, dfs, "im010-dfs",
    "Without selection by tumour DNA in blood, adjuvant atezolizumab did not clearly prolong disease-free survival versus observation (hazard ratio 0.89).",
    line("im010-dfs", { imprecise })),
  claim("im010", resected, os, "im010-os",
    "Updated survival in the full trial showed no clear gain from atezolizumab over observation (hazard ratio 0.91).", line("im010-os", { imprecise })),
  claim("im010", positiveAtBaseline, dfs, "im010-dfs-positive",
    "In the exploratory subgroup with detectable tumour DNA at baseline, disease-free survival favoured atezolizumab over observation (hazard ratio 0.58).",
    subgroup("im010-dfs-positive", biomarker)),
  claim("im010", positiveAtBaseline, os, "im010-os-positive",
    "In the exploratory baseline ctDNA-positive subgroup, updated survival favoured atezolizumab over observation (hazard ratio 0.59).",
    subgroup("im010-os-positive", biomarker), earlier("im010-os-positive-initial", "Longer follow-up changed the interval around the estimate.", biomarker, "randomized-subgroup")),
  claim("im011", positive, dfs, "im011-dfs",
    "Among patients randomised after tumour DNA appeared in blood following cystectomy, median disease-free survival was 9.9 months with atezolizumab versus 4.8 with placebo (hazard ratio 0.64)."),
  claim("im011", positive, os, "im011-os",
    "After a positive surveillance blood test, median survival from randomisation was 32.8 months with atezolizumab and 21.1 with placebo (hazard ratio 0.59)."),
  claim("im011", positive, ae, "im011-safety",
    "Grade 3 or 4 adverse events occurred in 28% with atezolizumab and 22% with placebo among patients with detectable tumour DNA."),

  claim("ev", first, pfs, "ev-pfs",
    "Median progression-free survival was 12.5 months with enfortumab vedotin plus pembrolizumab versus 6.3 with platinum chemotherapy (updated hazard ratio 0.48).",
    line("ev-pfs"), earlier("ev-pfs-initial", "Additional central review follow-up updated the progression estimate.")),
  claim("ev", first, os, "ev-os",
    "Median survival was 33.8 months with enfortumab vedotin plus pembrolizumab and 15.9 with platinum chemotherapy (updated hazard ratio 0.51).",
    line("ev-os"), earlier("ev-os-initial", "The longer follow-up updates the primary report.", { immature: "The initial survival comparison was a planned interim test." })),
  claim("ev", first, orr, "ev-orr",
    "Among people with measurable disease, confirmed response was 67.7% with enfortumab vedotin plus pembrolizumab versus 44.4% with chemotherapy."),
  claim("ev", cis, orr, "ev-orr-eligible",
    "In the exploratory cisplatin-eligible subgroup, confirmed response was 70.8% with enfortumab vedotin plus pembrolizumab and 53.0% with chemotherapy.",
    subgroup("ev-orr-eligible", evExploratory)),
  claim("ev", carbo, orr, "ev-orr-ineligible",
    "In the exploratory cisplatin-ineligible subgroup, confirmed response was 63.9% with enfortumab vedotin plus pembrolizumab and 34.9% with chemotherapy.",
    subgroup("ev-orr-ineligible", evExploratory)),
  claim("ev", first, ae, "ev-safety",
    "Grade 3 or higher treatment-related events occurred in 55.9% with enfortumab vedotin plus pembrolizumab and 69.5% with chemotherapy."),
  claim("ev", first, ae, "ev-toxicity",
    "Enfortumab vedotin plus pembrolizumab caused more rash (68% versus 15%) and peripheral neuropathy (67% versus 14%) of any grade than chemotherapy.",
    line("ev-rash", {}, undefined, "rate-description"), line("ev-neuropathy", {}, "A different group of reactions in the same treated participants.", "rate-description")),
  claim("cm901", cis, os, "cm901-os",
    "In cisplatin-eligible patients, adding nivolumab to gemcitabine and cisplatin improved median survival to 21.7 months versus 18.9 months (hazard ratio 0.78)."),
  claim("cm901", cis, pfs, "cm901-pfs",
    "Adding nivolumab to gemcitabine and cisplatin prolonged progression-free survival (hazard ratio 0.72, 95% CI 0.59 to 0.88)."),
  claim("cm901", cis, ae, "cm901-safety",
    "Grade 3 or higher treatment-related events occurred in 61.8% with nivolumab and chemotherapy versus 51.7% with chemotherapy alone."),
  claim("javelin", maintenance, os, "javelin-os",
    "After disease control with platinum chemotherapy, median survival from maintenance randomisation was 23.8 months with avelumab plus supportive care versus 15.0 with supportive care alone (updated hazard ratio 0.76, initially 0.69).",
    line("javelin-os", { analysis: "The trial met its primary objective at the initial analysis. Longer follow-up was exploratory." }),
    earlier("javelin-os-primary", "The update reports survival with at least two years of follow-up.")),
  { ...claim("javelin", maintenancePositive, os, "javelin-os-positive",
    "In the trial-defined PD-L1-positive population, maintenance avelumab improved survival over supportive care alone (primary hazard ratio 0.56).", subgroup("javelin-os-positive")), assay: javelinAssay },
  claim("javelin", maintenance, ae, "javelin-safety",
    "In JAVELIN Bladder (Powles et al.), grade 3 or higher adverse events of any cause occurred in 47.4% with avelumab plus best supportive care versus 25.2% with best supportive care alone."),
  ...absenceClaims,
  {
    id: "uro-indirect-choice", kind: "translation", situation: cis,
    statement: "Separate chemotherapy-controlled trials support discussing both first-line combinations in cisplatin-eligible disease without establishing which extends life more.",
    premises: ["uro-ev-os", "uro-cm901-os", "uro-no-head-to-head"],
    assumptions: [{
      id: "overall-estimate-carries-to-cisplatin-eligible", kind: "effect-homogeneity",
      statement: "Applying the overall enfortumab estimate assumes it carries to the cisplatin-eligible subgroup. The control regimens and subsequent treatments can differ.",
      from: ["uro-ev-os"],
      bridges: ["platinumFitness"], carries: "relative-effect", failsTo: "unknown-direction",
      untestedPer: "uro-no-head-to-head",
    }],
  },
];
