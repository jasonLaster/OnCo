import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool158-thoracic-gynae-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as ovarian } from "./ovarian-recurrent/bindings";
import { sensitive } from "./ovarian-recurrent/situations";
import { arms as thoracic } from "./nsclc-stage3/bindings";
import { concurrent, low } from "./nsclc-stage3/situations";
import { arms as gynae } from "./gynae-endometrial-cervical/evidence";
import { later, proficient } from "./gynae-endometrial-cervical/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. Keep the existing abstract
// results and their data-cut links. The medians complement the hazard ratios.
// PMC5715461  bd232878cf8f7482e6ac891432293787722b0bf28f8ca622cc0d7e66787a15c8
// PMC8412232  f048f51403fe0dcea1fb285c485edd02cd803ba8492fcb1e2ed05804a24bf7b2
// PMC11651366 ce2d1fd57e66bad2c7e27f0a29153c9cdfa1286b352de43bbbc983a27858bdd5
// PMC11512588 bc37f7dbe3df096a3797024778b80a1e9db75766a876fb30a73e4e578b208a57

const additions: Record<string, SliceAddition> = {
  "ovarian-recurrent": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p158-gog-imaging", containedIn: "ovrec-gog213-bev", n: 509, description: "GOG-0213 participants with measurable disease and serial imaging available for response assessment." },
    ],
  },
  "nsclc-stage3": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p158-pacific-high", containedIn: "wave9h-pacific-itt", trial: "pacific", n: 159, description: "PACIFIC patients with at least 25% tumour cell PD-L1 staining before chemoradiotherapy." },
      { id: "p158-pacific-imputed", containedIn: "wave9h-pacific-itt", trial: "pacific", description: "PACIFIC subgroup below 1% tumour cell PD-L1 after multiple imputation of missing measurements. Membership varies across imputations." },
      { id: "p158-pacific-low-safe", containedIn: "siii-low", trial: "pacific", description: "Treated PACIFIC patients with tumour cell PD-L1 below 1%." },
    ],
  },
  "gynae-endometrial-cervical": { claims: [], bindings: [], defeaters: [], cohorts: [] },
  "nsclc-resected": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p158-k671-ii", containedIn: "keynote-671-itt", trial: "keynote-671", description: "KEYNOTE-671 participants with clinical stage II disease." },
      { id: "p158-k671-n2", containedIn: "keynote-671-itt", trial: "keynote-671", description: "KEYNOTE-671 participants with clinical stage III disease and N2 nodal involvement." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen" | "assay" | "comparatorKind" | "sourceInterval"> & {
  slice: string;
  population: Situation;
};

const pacific: Design = {
  slice: "nsclc-stage3", population: concurrent, ...thoracic.pacific, comparatorKind: "placebo",
};
const assay = "VENTANA PD-L1 SP263 (tumour cells)";
const k775: Design = {
  slice: "gynae-endometrial-cervical", population: later, ...gynae.k775, comparatorKind: "active",
};
const k671: Design = {
  slice: "nsclc-resected", population: { cancer: "nsclc", phase: ["neoadjuvant"], lungStage: ["II", "IIIA", "IIIB"] },
  intervention: ["pembrolizumab"], comparator: [], comparatorKind: "placebo",
  regimen: "Perioperative pembrolizumab or placebo with neoadjuvant cisplatin-based chemotherapy and planned surgery",
};
const designs = {
  gog: { slice: "ovarian-recurrent", population: sensitive, ...ovarian.gog213Bev, comparatorKind: "active" },
  pacific,
  high: {
    ...pacific, assay, population: { ...concurrent, pdl1TumourCells: ["1-to-49", "50-or-more"] },
    sourceInterval: { dimension: "pdl1TumourCells", min: 25, unit: "%" },
  },
  low: { ...pacific, assay, population: low },
  k775, proficient: { ...k775, population: proficient(later) },
  k671,
  ii: { ...k671, population: { ...k671.population, lungStage: ["II"] } },
  n2: { ...k671, population: { ...k671.population, lungStage: ["IIIA", "IIIB"] }, regimen: k671.regimen + " in stage III N2 disease" },
} satisfies Record<string, Design>;

const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const response = "objective-response";
const earlier = "The introduction repeats the original trial-wide analysis. It gives no independent confirmation and cannot establish benefit at a particular level of PD-L1.";
const lowLimit = "This cutoff was chosen after the trial was designed. Tissue was optional and randomisation did not balance PD-L1. The interval includes no difference.";
const pfsLimit = "The test compares the full survival curves. The median alone does not describe the duration of benefit, and follow-up was short at this analysis.";
const osLimit = "These are interim survival estimates after platinum chemotherapy. Later follow-up can change the medians, and the test compares the full survival curves.";
const responseLimit = "Response was a secondary endpoint. Tumour shrinkage does not establish how long the response lasts or whether a patient lives longer.";
const readings: [string, keyof typeof designs, Endpoint, string, string][] = [
  ["gog-deaths", "gog", os, "By database lock, 201 of 337 assigned bevacizumab with chemotherapy and 214 of 337 assigned chemotherapy alone had died.",
    "Crude counts ignore censoring. The original survival comparison did not reach statistical significance. Correcting the stratification data changed the result in a post hoc analysis."],
  ["gog-pfs", "gog", pfs, "Adding bevacizumab to chemotherapy lowered the hazard of progression or death (adjusted hazard ratio 0.628).",
    "Investigators knew the assigned treatment when assessing progression. This secondary outcome cannot establish a survival benefit."],
  ["gog-pfs-median", "gog", pfs, "Median progression-free survival was 13.8 months with bevacizumab plus chemotherapy and 10.4 months with chemotherapy alone.",
    "The trial combined bevacizumab during chemotherapy with maintenance treatment. It cannot separate their contributions."],
  ["gog-subgroups", "gog", os, "The investigators described the overall survival results as consistent across subgroups including participation in surgical randomisation.",
    "The report gives no numerical interaction test here. The subgroup description cannot establish equal effects or answer the separate surgery question."],
  ["gog-response", "gog", response, "Among patients with measurable disease and serial imaging, 196 of 249 responded with bevacizumab plus chemotherapy and 152 of 260 with chemotherapy alone.",
    "This post hoc comparison required serial imaging. Patients without follow-up scans could have had different outcomes."],
  ["gog-severe", "gog", ae, "Among treated patients grouped by assignment, 317 of 330 on the bevacizumab arm and 282 of 327 on chemotherapy alone had a severe adverse event.",
    "The abstract gives different denominators. The body counts patients by assignment, including some who never received bevacizumab. These events cannot all be attributed to bevacizumab."],

  ["pacific-pfs", "pacific", pfs, "The original trial-wide comparison cited in the subgroup report favoured durvalumab over placebo for progression-free survival (hazard ratio 0.52).", earlier],
  ["pacific-os", "pacific", os, "The subgroup report cites an earlier trial-wide hazard ratio for death of 0.68 with durvalumab versus placebo.", earlier],
  ["pacific-high-pfs", "high", pfs, "With tumour staining of at least 25%, the hazard ratio for progression or death with durvalumab versus placebo was 0.41.",
    "Only patients with assessable archival tissue entered this subgroup. The estimate cannot establish a difference in treatment effect across staining levels."],
  ["pacific-low-pfs", "low", pfs, "With tumour staining below 1%, the hazard ratio for progression or death with durvalumab versus placebo was 0.73.", lowLimit],
  ["pacific-low-os", "low", os, "After imputing missing staining results, the hazard ratio for death with durvalumab versus placebo in the subgroup below 1% was 1.18.",
    "This post hoc analysis depends on assumptions about missing tumour samples. The wide interval includes no difference and cannot establish harm."],
  ["pacific-low-ttdm", "low", "distant-disease-free-survival", "With tumour staining below 1%, the hazard ratio for death or distant metastasis with durvalumab versus placebo was 0.93.", lowLimit],
  ["pacific-low-lung", "low", ae, "With tumour staining below 1%, grade 3 pneumonitis or radiation pneumonitis occurred in 2.2% with durvalumab and 3.5% with placebo.",
    "This small post hoc subgroup combined pneumonitis with radiation pneumonitis. The comparison cannot separate drug effects from radiation injury."],

  ["k775-pfs-p", "proficient", pfs, "With proficient mismatch repair, median progression-free survival was 6.6 months on lenvatinib plus pembrolizumab and 3.8 months on chemotherapy.", pfsLimit],
  ["k775-pfs", "k775", pfs, "Overall, median progression-free survival was 7.2 months on lenvatinib plus pembrolizumab and 3.8 months on chemotherapy.", pfsLimit],
  ["k775-os-p", "proficient", os, "With proficient mismatch repair, interim median overall survival was 17.4 months on lenvatinib plus pembrolizumab and 12.0 months on chemotherapy.", osLimit],
  ["k775-os", "k775", os, "Across repair groups, interim median overall survival was 18.3 months on lenvatinib plus pembrolizumab and 11.4 months on chemotherapy.", osLimit],
  ["k775-response", "k775", response, "Overall, 31.9% responded to lenvatinib plus pembrolizumab and 14.7% to chemotherapy.", responseLimit],
  ["k775-response-p", "proficient", response, "With proficient mismatch repair, 30.3% responded to lenvatinib plus pembrolizumab and 15.1% to chemotherapy.", responseLimit],
  ["k775-fatal", "k775", ae, "Fatal adverse events occurred in 5.7% on lenvatinib plus pembrolizumab and 4.9% on chemotherapy.",
    "The groups had different lengths of exposure. The investigators counted fatal events regardless of whether they attributed them to treatment."],
  ["k775-hypertension", "k775", ae, "Grade 3 or higher hypertension occurred in 37.9% on lenvatinib plus pembrolizumab and 2.3% on chemotherapy.",
    "Patients received the combination for longer than chemotherapy. The comparison cannot separate the effects of the two drugs."],

  ["k671-os", "k671", os, "At the second interim analysis median survival had not been reached with perioperative pembrolizumab and was 52.4 months with placebo.",
    "The upper confidence limit was still unavailable in the placebo group. The test compares the survival curves and cannot quantify a difference in medians."],
  ["k671-rmst", "k671", os, "Over 60 months the estimated difference in average time alive favoured perioperative pembrolizumab by 4.2 months.",
    "This prespecified sensitivity analysis restricts the comparison to a fixed period. It cannot estimate lifetime survival and follow-up was incomplete."],
  ["k671-efs", "k671", "event-free-survival", "Estimated event-free survival at 36 months was 54% with perioperative pembrolizumab and 35% with placebo.",
    "The investigators did not repeat formal testing of this endpoint at the second interim analysis. Events included disease that prevented surgery."],
  ["k671-ii", "ii", os, "For resectable stage II disease the hazard ratio for death with perioperative pembrolizumab versus placebo was 0.67.",
    "The subgroup comparison was descriptive and survival was immature. The interval includes no difference."],
  ["k671-n2", "n2", os, "In the post hoc stage III N2 subgroup the hazard ratio for death with perioperative pembrolizumab versus placebo was 0.74.",
    "This combined stage and nodal subgroup was post hoc. Follow-up was incomplete and the interval includes no difference."],
  ["k671-stages", "k671", os, "The investigators described similar relative survival effects in stage II and stage III N2 disease.",
    "One subgroup was defined post hoc. These interim estimates cannot establish equal effects without a direct test of interaction."],
  ["k671-immune", "k671", ae, "Across treatment phases, 26 of 396 on pembrolizumab and 6 of 399 on placebo had a severe immune-mediated event or infusion reaction.",
    "The category includes infusion reactions regardless of attribution. The trial cannot isolate the risk during the preoperative phase from that after surgery."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [key, route, endpoint, statement, limit] of readings) {
  const result = "p158-" + key;
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 158 result " + result);
  const { slice, population, comparatorKind, sourceInterval, ...arms }: Design = designs[route];
  const extra = additions[slice];
  extra.bindings.push({ result, population, endpoint, comparatorKind, sourceInterval, ...arms });

  const applicability: Record<string, string> = {};
  if (sourceInterval) applicability.pdl1TumourCells = "The prespecified cutoff was 25%. The broader positive staining band includes patients below that cutoff.";
  if (r.analysis === "interim" || r.maturity?.final === false) applicability.immature = limit;
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }

  const id = result + "-claim";
  const safety = r.endpointType === "safety";
  const rate = r.kind === "observed-proportion" || r.kind === "reported-percentage";
  extra.claims.push({
    id, statement, situation: population, ...arms, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : rate ? "rate" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "observational-comparison" : rate ? "rate-description"
        : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: result + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool158(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
