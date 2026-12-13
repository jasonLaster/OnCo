import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool150-floor-2026-12.json";
import { bev } from "./glioblastoma-mgmt/bindings";
import { INITIAL } from "./glioblastoma-mgmt/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as ovarian } from "./ovarian-recurrent/bindings";
import { parpNaive, parpNaiveHrd } from "./ovarian-recurrent/situations";
import { FIRST_LINE, FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR } from "./rcc-treatment/situations";
import { arms as urothelial } from "./urothelial-treatment/bindings";
import { cis } from "./urothelial-treatment/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing.
// PMC4201043 f327343073a756fb53a79ac8f8ad7e75802cdcaca9ad1345760462066d5ab154
// PMC5972549 ccc82a9af15b1f3fc27c3a7dcfeadd8fc427498d3460d9d33024c72a3151491b
// PMC5901715 09c99c2d84596ba5b5a5776e4da173b90f665e5f44e085d2998031a5698432b1
// PMC12314471 da2c4afd1e15fcfee4d9aa1849e80d7f49977b612342b74bad46e3ac493ee848

const additions: Record<string, SliceAddition> = {
  "glioblastoma-mgmt": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p150-rtog-safe", containedIn: "gbm-rtog", description: "RTOG 0825 safety data were available for 303 patients on bevacizumab and 300 on placebo." },
      { id: "p150-rtog-maint", containedIn: "p150-rtog-safe", description: "RTOG 0825 participants assessed for toxicity during maintenance. The full safety denominators do not apply to this phase." },
    ],
  },
  "rcc-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p150-cm214-safe", trial: "checkmate-214", containedIn: "cm214-itt", n: 1082, description: "CheckMate 214 treated patients across all risk groups at the first analysis." },
      { id: "p150-cm214-pdl1", trial: "checkmate-214", containedIn: "cm214-intermediate-poor", n: 776, description: "CheckMate 214 intermediate or poor risk with quantifiable tumour PD-L1." },
    ],
  },
  "ovarian-recurrent": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "urothelial-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p150-cm901-positive", trial: "nct03036098", containedIn: "uro-cm901", description: "CheckMate 901 cisplatin-eligible patients with PD-L1 expression on at least 1% of tumour cells." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen" | "comparatorKind" | "assay"> & {
  slice: string;
  population: Situation;
};
const rtog: Design = { slice: "glioblastoma-mgmt", population: INITIAL, ...bev };
const cm214: Design = {
  slice: "rcc-treatment", population: FIRST_LINE, intervention: ["nivolumab", "ipilimumab"],
  comparator: ["sunitinib"], comparatorKind: "active",
};
const ariel: Design = { slice: "ovarian-recurrent", population: parpNaive, ...ovarian.rucaparibMaintenance, comparatorKind: "placebo" };
const cm901: Design = { slice: "urothelial-treatment", population: cis, ...urothelial.cm901, comparatorKind: "active" };
const pdL1 = "PD-L1 IHC 28-8 pharmDx on tumour cells";
const designs = {
  rtog,
  mgmt: { ...rtog, assay: "Central MGMT quantitative methylation-specific PCR" },
  cm214,
  ip: { ...cm214, population: FIRST_LINE_INTERMEDIATE_POOR },
  expression: { ...cm214, population: FIRST_LINE_INTERMEDIATE_POOR, assay: pdL1 },
  favourable: { ...cm214, population: FIRST_LINE_FAVORABLE },
  ariel,
  hrd: { ...ariel, population: parpNaiveHrd },
  loh: { ...ariel, population: { ...parpNaive, tumourBrca: ["wild-type"] }, assay: "Foundation Medicine T5 genomic loss of heterozygosity" },
  cm901,
  marker: { ...cm901, assay: pdL1 },
  positive: { ...cm901, population: { ...cis, pdl1TumourCells: ["1-to-49", "50-or-more"] }, assay: pdL1 },
} satisfies Record<string, Design>;

const limits = {
  timing: "Patients could receive bevacizumab after progression in either group. The comparison addresses starting early. The log-rank test compares survival curves over follow-up.",
  progression: "The log-rank P value of 0.007 missed the prespecified threshold of 0.004. The treatment effect changed over time and one participant with progression before assignment was excluded.",
  molecular: "The authors reported no significant interaction without a numerical interaction P value here. A prognostic difference between groups cannot show who benefits from bevacizumab.",
  classes: "Clinical risk classes differed in prognosis. Similar treatment effects in the report cannot establish equal benefit across classes.",
  radiation: "These serious events occurred during chemoradiotherapy among patients with safety data. Both groups received temozolomide and radiation, which can also affect blood counts.",
  maintenance: "Only patients who reached maintenance could contribute. Duration of treatment differed, and the percentages cannot describe risk from initial assignment.",
  threshold: "The progression comparison missed its prespecified threshold of 0.009. The adjusted confidence interval for the hazard ratio includes no effect.",
  response: "Independent review assessed tumour response in the intermediate and poor risk groups. Response alone cannot establish how long a person will live.",
  interim: "This was the first interim survival analysis in intermediate and poor risk disease. Follow-up continued and these early results exclude favourable risk disease.",
  allRisk: "This interim analysis across all risk groups was secondary. It includes the primary population, so it cannot independently confirm the primary result.",
  favourable: "Only 37 deaths had occurred in this exploratory group. The wide interval includes no effect and does not establish a survival advantage for either regimen.",
  expression: "This exploratory comparison included only patients with a measurable marker. The direction of separate estimates cannot establish that PD-L1 predicts benefit.",
  renalSafety: "Safety included treated patients across all risk groups. The regimens had different rules for dose reduction and stopping. This comparison cannot isolate either immunotherapy drug.",
  nested: "The group with homologous recombination deficiency includes people with a BRCA mutation. The overlapping groups cannot count as independent evidence.",
  central: "Central review was a separate secondary analysis of the same patients. Reviewers could assign different progression dates. These results cannot establish longer overall survival.",
  deaths: "Overall survival was immature. These crude counts at the visit cutoff ignore censoring and differences in time under observation.",
  brca: "This exploratory consistency statement gives no test of interaction. It cannot establish equal effects across tumour BRCA groups.",
  loh: "The exploratory comparison within this subgroup does not test whether the effect differs between high and low loss of heterozygosity. Patients had already responded to platinum.",
  ovarianSafety: "The safety analysis included only patients who started treatment. Exposure was longer with rucaparib and an event during treatment need not have been caused by it.",
  survival: "Participants were eligible for cisplatin. Subsequent therapy differed between groups. The trial compared the whole strategy including continuation of nivolumab.",
  review: "Central review censored patients who started another anticancer therapy before progression. This happened more often with chemotherapy alone.",
  sensitivity: "This analysis changed the censoring rule for later therapy in the same patients. Subsequent drugs could influence progression.",
  marker: "The subgroup confidence intervals were not adjusted for multiple comparisons. Estimates pointing the same way cannot show that PD-L1 predicts benefit.",
  positive: "This secondary subgroup estimate has no multiplicity adjustment. The survival interval includes no effect. The subgroup alone cannot establish an interaction.",
  tumour: "Central review confirmed responses. These exploratory percentages cannot tell how long responses lasted or separate induction from maintenance treatment.",
  bladderSafety: "This exploratory analysis included only treated patients. Exposure was longer with nivolumab. The groups differed in the number who started treatment.",
};

const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string?][] = [
  ["rtog-os-median", "rtog", os, "timing", "Median overall survival was 15.7 months with bevacizumab and 16.1 months with placebo alongside chemoradiotherapy."],
  ["rtog-pfs-median", "rtog", pfs, "progression", "Median progression-free survival was 10.7 months with bevacizumab and 7.3 months with placebo. The comparison missed its prespecified threshold."],
  ["rtog-mgmt", "mgmt", os, "molecular", "The trial found no significant interaction between bevacizumab and MGMT status for survival."],
  ["rtog-rpa", "rtog", os, "classes", "The authors reported similar effects of adding bevacizumab on survival across the clinical risk classes."],
  ["rtog-neutropenia", "rtog", ae, "radiation"],
  ["rtog-platelets", "rtog", ae, "radiation"],
  ["rtog-hypertension", "rtog", ae, "maintenance"],
  ["rtog-thrombosis", "rtog", ae, "maintenance"],
  ["rtog-wound", "rtog", ae, "maintenance"],
  ["rtog-fatigue", "rtog", ae, "maintenance"],
  ["rtog-perforation", "rtog", ae, "maintenance"],
  ["rtog-bleeding", "rtog", ae, "maintenance"],

  ["cm214-pfs-hr", "ip", pfs, "threshold", "For intermediate or poor risk, the hazard ratio for progression or death with nivolumab plus ipilimumab versus sunitinib was 0.82. The comparison missed its prespecified threshold."],
  ["cm214-pfs-median", "ip", pfs, "threshold", "In intermediate or poor risk disease, median progression-free survival was 11.6 months with nivolumab plus ipilimumab and 8.4 months with sunitinib."],
  ["cm214-response", "ip", "objective-response", "response"],
  ["cm214-complete", "ip", "complete-response", "response"],
  ["cm214-os-12m", "ip", os, "interim", "At 12 months, survival in the intermediate and poor risk groups was 80% with nivolumab plus ipilimumab and 72% with sunitinib."],
  ["cm214-os-median", "ip", os, "interim", "In intermediate or poor risk disease, median survival had yet to be reached with nivolumab plus ipilimumab and was 26 months with sunitinib."],
  ["cm214-os-pdl1", "expression", os, "expression", "Among intermediate and poor risk patients with measurable PD-L1, survival estimates favoured nivolumab plus ipilimumab over sunitinib across expression levels."],
  ["cm214-os-itt", "cm214", os, "allRisk", "Across all risk groups, the interim hazard ratio for death was 0.68 with nivolumab plus ipilimumab versus sunitinib."],
  ["cm214-os-favourable", "favourable", os, "favourable", "In the exploratory favourable risk group, the hazard ratio for death with nivolumab plus ipilimumab versus sunitinib was 1.45 with considerable uncertainty."],
  ["cm214-any", "cm214", ae, "renalSafety"],
  ["cm214-severe", "cm214", ae, "renalSafety"],
  ["cm214-stop", "cm214", stop, "renalSafety"],

  ["ariel-hrd-median", "hrd", pfs, "nested", "With homologous recombination deficiency, median progression-free survival by investigator assessment was 13.6 months with rucaparib and 5.4 months with placebo."],
  ["ariel-central-hr", "ariel", pfs, "central", "In all randomised patients, central review found a hazard ratio for progression or death of 0.35 with rucaparib versus placebo."],
  ["ariel-central-median", "ariel", pfs, "central", "By central review, median progression-free survival was 13.7 months with rucaparib and 5.4 months with placebo."],
  ["ariel-mortality", "ariel", os, "deaths", "At the early cutoff, 81 of 375 patients assigned rucaparib and 42 of 189 assigned placebo had died. Overall survival was immature."],
  ["ariel-brca", "ariel", pfs, "brca", "The investigators reported longer progression-free survival with rucaparib than placebo across tumour BRCA mutation groups."],
  ["ariel-loh-high", "loh", pfs, "loh", "In BRCA wild-type tumours with high genomic loss of heterozygosity, the hazard ratio for progression or death was 0.44 with rucaparib versus placebo."],
  ["ariel-loh-low", "loh", pfs, "loh", "In BRCA wild-type tumours with low genomic loss of heterozygosity, the hazard ratio for progression or death was 0.58 with rucaparib versus placebo."],
  ["ariel-serious", "ariel", ae, "ovarianSafety"],
  ["ariel-interrupt", "ariel", ae, "ovarianSafety"],
  ["ariel-reduce", "ariel", ae, "ovarianSafety"],
  ["ariel-stop", "ariel", stop, "ovarianSafety"],

  ["cm901-os-median", "cm901", os, "survival", "Median overall survival was 21.7 months with the nivolumab combination and 18.9 months with gemcitabine and cisplatin alone."],
  ["cm901-pfs-median", "cm901", pfs, "review", "By central review, median progression-free survival was 7.9 months with the nivolumab combination and 7.6 months with chemotherapy alone."],
  ["cm901-os-12m", "cm901", os, "survival", "At 12 months, survival was 70.2% with the nivolumab combination and 62.7% with chemotherapy alone."],
  ["cm901-pfs-12m", "cm901", pfs, "review", "At 12 months, progression-free survival was 34.2% with the nivolumab combination and 21.8% with chemotherapy alone."],
  ["cm901-os-24m", "cm901", os, "survival", "At 24 months, survival was 46.9% with the nivolumab combination and 40.7% with chemotherapy alone."],
  ["cm901-pfs-24m", "cm901", pfs, "review", "At 24 months, progression-free survival was 23.5% with the nivolumab combination and 9.6% with chemotherapy alone."],
  ["cm901-sensitivity", "cm901", pfs, "sensitivity", "When starting subsequent therapy no longer triggered censoring, the hazard ratio for progression or death was 0.74 with the nivolumab combination versus chemotherapy alone."],
  ["cm901-pdl1", "marker", os, "marker", "Overall survival estimates favoured the nivolumab combination over chemotherapy alone across tumour PD-L1 levels."],
  ["cm901-os-positive", "positive", os, "positive", "With tumour PD-L1 expression of at least 1%, the hazard ratio for death was 0.75 with the nivolumab combination versus chemotherapy alone."],
  ["cm901-pfs-positive", "positive", pfs, "marker", "With tumour PD-L1 expression of at least 1%, the hazard ratio for progression or death was 0.60 with the nivolumab combination versus chemotherapy alone."],
  ["cm901-response", "cm901", "objective-response", "tumour"],
  ["cm901-complete", "cm901", "complete-response", "tumour"],
  ["cm901-severe", "cm901", ae, "bladderSafety"],
  ["cm901-stop", "cm901", stop, "bladderSafety"],
  ["cm901-stop-severe", "cm901", stop, "bladderSafety"],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id?.startsWith("p150-") && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [key, design, endpoint, limitation, reading] of readings) {
  const result = "p150-" + key;
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 150 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[design];
  const extra = additions[slice];
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });

  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.analysis === "exploratory") applicability.analysis = limit;
  if (r.maturity?.final === false) applicability.immature = limit;
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }

  let statement = reading;
  if (!statement) {
    if (r.kind !== "reported-percentage" && r.kind !== "observed-proportion") throw new Error("Missing Pool 150 statement " + result);
    const values = r.kind === "observed-proportion"
      ? r.groups.map(g => g.numerator + " of " + g.denominator + " with " + g.group)
      : r.groups.map(g => g.percent + "% with " + g.group);
    statement = r.endpoint + " (" + r.assessment.toLowerCase() + ") — " + values.join(" and ") + ".";
  }

  const id = result + "-claim";
  const safety = r.endpointType === "safety";
  const descriptive = r.kind === "reported-percentage" || r.kind === "observed-proportion";
  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : descriptive ? "rate" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "observational-comparison" : descriptive ? "rate-description"
        : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
  results.delete(result);
}
if (results.size) throw new Error("Missing Pool 150 readings for " + [...results.keys()].join(", "));

export function appendPool150(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
