import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { regulatoryClaims } from "./claims-regulatory";
import { adeno, escc, first, high, highSq, lowSq, peri, positiveSq, residual, squamous, stained, tap } from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;
const line = (id: string, inference: Line["inference"] = "randomized-comparison", applicability: Notes = {}, overlapNote?: string): Line =>
  ({ result: "oes-" + id, direction: "supports", inference, applicability, overlapNote });
const sub = (id: string, notes?: Notes) => line(id, "randomized-subgroup", notes);
const prior = (id: string, subgroup = false, notes: Notes = {}) => line(id, subgroup ? "randomized-subgroup" : "randomized-comparison",
  { ...notes, superseded: "The later analysis updates this estimate in the same population." }, "Earlier follow-up of the same participants.");
const landmark = (id: string) => line(id, "randomized-comparison", {}, "Survival at a fixed time in the same trial, alongside the hazard ratio.");
const exploratory = { analysis: "This extended analysis was exploratory. Its nominal test adds no independent confirmation." };
const interim = { immature: "This was an interim analysis that crossed the trial's planned superiority boundary." };
const subgroup = { subgroup: "The report does not establish that this subgroup analysis was planned in advance." };
// A stratum of the same randomised participants whose interval includes no difference, cited against the pooled claim.
const dispute = (id: string, notes: Notes): Line =>
  ({ ...line(id, "randomized-subgroup", notes), direction: "disputes", overlapNote: "A subgroup of the same randomised participants. Its interval includes no difference." });
const postHoc = { analysis: "The tumour area analysis was exploratory.", subgroup: "The subgroup was defined post hoc." };
const imprecise = { imprecise: "The interval includes no difference and allows both benefit and harm." };
const os = "overall-survival";
const pfs = "progression-free-survival";
const dfs = "disease-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

function claim(arm: keyof typeof arms, situation: Situation, endpoint: Endpoint, id: string, statement: string, ...lines: Line[]): ClaimInput {
  const safety = endpoint === ae || endpoint === stop;
  const response = endpoint === "pathologic-complete-response";
  return {
    id: "oes-" + id, kind: safety ? "safety" : response ? "rate" : "effect", situation, statement, ...arms[arm],
    outcome: safety || response ? { endpoint } : { endpoint, timeOrigin: "randomization" },
    evidence: lines.length ? lines : [line(id, safety || response ? "rate-description" : "randomized-comparison")],
  };
}
const cm = (id: string, positive = true) => [
  positive ? sub(id) : line(id), prior(id + "-mid", positive), prior(id + "-initial", positive),
];

const safetyCuts = (id: string) => [
  line(id, "rate-description"),
  ...["-mid", "-initial"].map(suffix => line(id + suffix, "rate-description",
    { superseded: "Later follow-up updates the toxicity rate." }, "Same treatment groups at earlier follow-up.")),
];

export const claims: ClaimInput[] = [
  claim("treated", peri, ae, "cross-ae", "In CROSS, 12 of 171 people (7%) who started preoperative chemoradiotherapy had grade 3 haematological toxicity."),
  claim("treated", peri, "pathologic-complete-response", "cross-pcr", "After chemoradiation, 29% of those who underwent resection had no cancer detectable in the specimen."),
  claim("treated", peri, "pathologic-complete-response", "cross-pcr-type", "Among resected tumours after chemoradiation, complete response occurred in 23% of adenocarcinomas and 49% of squamous cancers."),
  claim("eso", adeno, "pathologic-complete-response", "eso-pcr", "Among those with tumour resection in ESOPEC, complete response occurred in 16.7% with FLOT and 10.1% with chemoradiation."),
  claim("cross", peri, os, "cross-os", "In CROSS at 147 months median follow-up, 10-year overall survival was 38% after preoperative chemoradiotherapy plus surgery versus 25% after surgery alone (hazard ratio 0.70, 95% CI 0.55 to 0.89).",
    line("cross-os"), landmark("cross-ten"),
    line("cross-consistency", "randomized-comparison", {}, "The original trial also examined whether survival benefit differed by subgroup."), prior("cross-long"), prior("cross-initial")),
  claim("cross", squamous, os, "cross-sq", "In the squamous cell carcinoma subgroup of CROSS, median overall survival was 81.6 months (95% CI 47.2 to 116.0) with preoperative chemoradiotherapy plus surgery versus 21.1 months (95% CI 15.4 to 26.7) with surgery alone (hazard ratio 0.48, 95% CI 0.28 to 0.83, log-rank P = 0.008).", sub("cross-sq")),
  claim("cross", adeno, os, "cross-ad", "In the adenocarcinoma subgroup of CROSS, median overall survival was 43.2 months (95% CI 24.9 to 61.4) with preoperative chemoradiotherapy plus surgery versus 27.1 months (95% CI 13.0 to 41.2) with surgery alone (hazard ratio 0.73, 95% CI 0.55 to 0.98, log-rank P = 0.038).", sub("cross-ad")),
  claim("eso", adeno, os, "eso-os", "In ESOPEC, three-year survival was 57.4% with perioperative FLOT and 50.7% with preoperative chemoradiation (hazard ratio for death 0.70).",
    line("eso-os"), landmark("eso-three")),
  claim("eso", adeno, pfs, "eso-pfs", "The secondary progression-free survival estimate favoured FLOT over chemoradiation (hazard ratio 0.66)."),
  claim("eso", adeno, ae, "eso-ae", "Among those starting treatment, grade 3 or higher events occurred in 58% with FLOT and 50% with chemoradiation."),
  claim("neo", adeno, os, "neo-os", "Neo-AEGIS did not establish non-inferiority of perioperative chemotherapy to chemoradiation (hazard ratio for death 1.03).", line("neo-os", "randomized-comparison", imprecise)),
  claim("neo", adeno, dfs, "neo-dfs", "Neo-AEGIS found no clear disease-free survival difference (hazard ratio 0.89).", line("neo-dfs", "randomized-comparison", imprecise)),
  claim("neo", adeno, ae, "neo-ae", "Severe neutropenia occurred in 27% with perioperative chemotherapy and 6% with chemoradiation in Neo-AEGIS."),
  claim("adj", residual, dfs, "adj-dfs", "With residual cancer after chemoradiation and surgery with clear margins, median time to recurrence or death was 22.4 months with nivolumab and 11.0 months with placebo."),
  claim("adj", residual, ae, "adj-ae", "Grade 3 or 4 events attributed to study treatment occurred in 13% with nivolumab and 6% with placebo."),
  claim("adj", residual, stop, "adj-stop", "Treatment-related events led to stopping nivolumab in 9% and placebo in 3%."),

  claim("key", first, os, "key-os", "Across tumour types, five-year survival was 10.6% with pembrolizumab plus chemotherapy and 3.0% with placebo plus chemotherapy.",
    line("key-os"), landmark("key-five"), prior("key-initial", false, interim), dispute("key-low-os", { ...subgroup, ...imprecise })),
  claim("key", first, pfs, "key-pfs", "Pembrolizumab prolonged progression-free survival across the trial (hazard ratio 0.64).", line("key-pfs"), prior("key-pfs-initial")),
  claim("key", escc, os, "key-sq-os", "In squamous cancer, pembrolizumab added to chemotherapy improved survival at the initial analysis (hazard ratio 0.72).",
    sub("key-sq-os", interim), dispute("key-low-os", { ...subgroup, ...imprecise })),
  claim("key", escc, pfs, "key-sq-pfs", "Pembrolizumab delayed progression or death in squamous cancer (hazard ratio 0.65).", sub("key-sq-pfs")),
  claim("key", high, os, "key-high-os", "Across tumour types with a combined positive score of at least ten, survival favoured adding pembrolizumab (hazard ratio 0.62).", sub("key-high-os", interim)),
  claim("key", high, pfs, "key-high-pfs", "With a combined positive score of at least ten, pembrolizumab delayed progression or death across tumour types (hazard ratio 0.51).", sub("key-high-pfs")),
  claim("key", highSq, os, "key-sq-high-os", "Among squamous cancers with a combined positive score of at least ten, survival continued to favour adding pembrolizumab (hazard ratio 0.60).",
    sub("key-sq-high-os"), prior("key-sq-high-initial", true, interim)),
  claim("key", positiveSq, os, "key-positive-os", "In squamous cancer with a combined positive score of at least one, survival favoured adding pembrolizumab (hazard ratio 0.69).", sub("key-positive-os", subgroup)),
  claim("key", lowSq, os, "key-low-os", "In squamous cancer with a combined positive score below one, the effect of adding pembrolizumab on survival was uncertain (hazard ratio 1.05).",
    sub("key-low-os", { ...subgroup, ...imprecise })),
  claim("key", first, ae, "key-ae", "Severe treatment-related events occurred in 71.9% with pembrolizumab plus chemotherapy and 67.6% with placebo plus chemotherapy.",
    line("key-ae", "rate-description"), line("key-ae-initial", "rate-description", { superseded: "The follow-up gives updated rates." }, "The same trial safety population.")),
  claim("key", first, stop, "key-stop", "Treatment-related events led to stopping treatment in 21.1% with pembrolizumab and 12.4% with placebo alongside chemotherapy."),

  claim("nc", stained, os, "nc-pos", "With tumour-cell staining of at least one percent, nivolumab plus chemotherapy prolonged survival versus chemotherapy (hazard ratio 0.62).", ...cm("nc-pos")),
  claim("ni", stained, os, "ni-pos", "With tumour-cell staining of at least one percent, nivolumab plus ipilimumab prolonged survival versus chemotherapy (hazard ratio 0.62).", ...cm("ni-pos")),
  claim("nc", escc, os, "nc-all", "Across all randomised patients, survival favoured nivolumab plus chemotherapy over chemotherapy alone (hazard ratio 0.77).", ...cm("nc-all", false)),
  claim("ni", escc, os, "ni-all", "Across all randomised patients, survival favoured nivolumab plus ipilimumab over chemotherapy (hazard ratio 0.77).", ...cm("ni-all", false)),
  claim("nc", stained, pfs, "nc-pfs", "For tumours with positive staining, adding nivolumab to chemotherapy delayed progression or death (hazard ratio 0.67).", ...cm("nc-pfs")),
  claim("ni", stained, pfs, "ni-pfs", "For tumours with positive staining, nivolumab plus ipilimumab showed no clear progression-free survival benefit over chemotherapy (hazard ratio 1.03).",
    sub("ni-pfs", imprecise), prior("ni-pfs-mid", true, imprecise)),
  claim("nc", escc, ae, "nc-ae", "Grade 3 or 4 treatment-related events occurred in 49% with nivolumab plus chemotherapy and 37% with chemotherapy alone.", ...safetyCuts("nc-ae")),
  claim("ni", escc, ae, "ni-ae", "Grade 3 or 4 treatment-related events occurred in 33% with nivolumab plus ipilimumab and 37% with chemotherapy.", ...safetyCuts("ni-ae")),
  claim("nc", escc, stop, "nc-stop", "Treatment-related events led to stopping at least one drug in 35% with nivolumab plus chemotherapy and 21% with chemotherapy alone."),
  claim("ni", escc, stop, "ni-stop", "Treatment-related events led to stopping at least one drug in 19% with nivolumab plus ipilimumab and 21% with chemotherapy."),
  claim("rat", escc, os, "rat-os", "Adding tislelizumab to platinum-based chemotherapy prolonged survival, with a hazard ratio of 0.70 at extended follow-up.",
    line("rat-os", "randomized-comparison", exploratory), prior("rat-initial", false, interim)),
  claim("rat", escc, pfs, "rat-pfs", "The extended analysis also favoured tislelizumab for investigator-assessed progression-free survival (hazard ratio 0.60).", line("rat-pfs", "randomized-comparison", exploratory)),
  claim("rat", escc, ae, "rat-neut", "Severe treatment-related decreases in neutrophils occurred in 31% with tislelizumab and 33% with placebo alongside chemotherapy."),
  claim("rat", escc, ae, "rat-ae", "Severe treatment-related events occurred in 67% with tislelizumab plus chemotherapy and 64.5% with placebo plus chemotherapy."),
  claim("rat", escc, stop, "rat-stop", "Adverse events during treatment led to stopping tislelizumab in 13.3% and placebo in 6.5%."),
  claim("rat", tap, os, "rat-tap-os", "In the subgroup with tumour area positivity of at least five percent, survival favoured adding tislelizumab (hazard ratio 0.61).", sub("rat-tap-os", postHoc)),
  claim("rat", tap, pfs, "rat-tap-pfs", "The same subgroup had longer progression-free survival with tislelizumab (hazard ratio 0.50).", sub("rat-tap-pfs", postHoc)),
  claim("rat", tap, ae, "rat-tap-ae", "In this subgroup, severe treatment-related events occurred in 70.2% with tislelizumab and 66.5% with placebo alongside chemotherapy."),
  ...regulatoryClaims,
  ...absenceClaims,
];
