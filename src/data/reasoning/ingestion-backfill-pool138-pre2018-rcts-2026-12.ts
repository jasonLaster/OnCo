import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool138-pre2018-rcts-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { advanced } from "./metastatic-hrpos/situations";
import { MCRPC } from "./metastatic-prostate/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. Registrations checked on ClinicalTrials.gov.
// PMC3471149 NCT00638690 d259ab9054d5dd3ed3d0dd755d5d3b0f8e3fa4b26789eb8bb5b3697a269ea5ed
// PMC3683570 NCT00887198 1ec0348cbdaf7e81be3288ccfb3d7c5f4062e27a2f232de2e8bd40694bafa9f1
// PMC5705195 NCT00863655 25972189577cb6faeac2da38ef56f90a971b1ff2c938f28789417b50e7e55642
// PMC5465633 NCT00045032 69e4161dedc7a6d7ff171094438127c105c9d14e18bb3bd0a33b8b10aaca4301

const prostate = "metastatic-prostate";
const breast = "metastatic-hrpos";
const her2 = "her2-residual";
const additions: Record<string, SliceAddition> = {
  [prostate]: {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p138-aa301", trial: "cou-aa-301", n: 1195, description: "COU-AA-301, metastatic castration-resistant prostate cancer after docetaxel." },
      { id: "p138-aa301-safe", containedIn: "p138-aa301", description: "COU-AA-301 safety analysis, 791 on abiraterone and 394 on placebo, both with prednisone." },
      { id: "p138-aa302", trial: "cou-aa-302", n: 1088, description: "COU-AA-302, metastatic castration-resistant prostate cancer before chemotherapy with mild or no symptoms." },
      { id: "p138-aa302-safe", containedIn: "p138-aa302", description: "COU-AA-302 safety analysis, 542 on abiraterone and 540 on placebo, both with prednisone." },
    ],
  },
  [breast]: {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p138-bolero", trial: "bolero-2", n: 724, description: "BOLERO-2, postmenopausal women with advanced ER-positive breast cancer resistant to letrozole or anastrozole." },
      { id: "p138-bolero-safe", containedIn: "p138-bolero", description: "BOLERO-2 safety analysis, 482 on everolimus and 238 on placebo, both with exemestane." },
    ],
  },
  [her2]: {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p138-hera-itt", trial: "hera-b31-n9831", n: 5099, description: "HERA only, all three groups after exclusions for missing consent records." },
      { id: "p138-hera", trial: "hera-b31-n9831", containedIn: "p138-hera-itt", description: "HERA, 1702 assigned one year of trastuzumab and 1697 assigned observation after chemotherapy." },
      { id: "p138-hera-positive", containedIn: "p138-hera", description: "HERA, hormone-receptor-positive disease by local assessment." },
      { id: "p138-hera-negative", containedIn: "p138-hera", description: "HERA, hormone-receptor-negative disease by local assessment." },
      { id: "p138-hera-landmark", containedIn: "p138-hera-itt", overlapsWith: ["p138-hera"], n: 3105, description: "HERA, women assigned one or two years of trastuzumab who remained alive and disease-free at day 366." },
      { id: "p138-hera-safe", containedIn: "p138-hera-itt", overlapsWith: ["p138-hera"], description: "HERA safety comparison of one year with observation. The observation group includes patients who never started assigned trastuzumab." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};
const abi: Design = {
  slice: prostate, population: MCRPC, intervention: ["abiraterone"], comparator: [], comparatorKind: "placebo",
};
// Some HERA participants had preoperative chemotherapy. The study did not require residual disease.
const hera: Design = {
  slice: her2, population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"] },
  intervention: ["trastuzumab"], comparator: [], comparatorKind: "observation",
  regimen: "One year of trastuzumab after chemotherapy versus observation",
};
const designs = {
  after: { ...abi, population: { ...MCRPC, priorTaxane: ["given"] }, regimen: "Abiraterone or placebo with prednisone after docetaxel" },
  before: { ...abi, population: { ...MCRPC, priorTaxane: ["not-given"] }, regimen: "Abiraterone or placebo with prednisone before chemotherapy in men with mild or no symptoms" },
  bolero: {
    slice: breast, population: { ...advanced, menopausalStatus: ["postmenopausal"] },
    intervention: ["everolimus"], comparator: [], comparatorKind: "placebo",
    regimen: "Everolimus or placebo with exemestane after resistance to letrozole or anastrozole",
  },
  hera,
  positive: { ...hera, population: { ...hera.population, hormoneReceptor: ["positive"] } },
  negative: { ...hera, population: { ...hera.population, hormoneReceptor: ["negative"] } },
  duration: { ...hera, comparator: ["trastuzumab"], comparatorKind: "active", regimen: "Two years versus one year of trastuzumab among women disease-free at the one-year landmark" },
} satisfies Record<string, Design>;

const limits = {
  postOs: "This planned interim analysis led to unblinding and an offer of crossover. Longer follow-up can change the size of the survival advantage.",
  postScan: "This secondary endpoint used imaging criteria. The report defines the clock for survival but does not explicitly give the starting point for this scan comparison.",
  psa: "A confirmed PSA decline measures a change in a blood marker. It cannot establish how long an individual will live or whether symptoms improve.",
  postSafe: "In the safety population, time on treatment was longer with abiraterone. The percentages do not adjust for that difference in exposure.",
  fatal: "A fatal event during safety follow-up does not establish treatment causation. Disease progression also contributed to deaths in this trial.",
  preScan: "Independent review used an earlier cutoff than the investigator analysis. The scan result cannot establish longer overall survival.",
  preLocal: "Investigators assessed these scans later than the independent reviewers. Both analyses cover the same trial, so the results are dependent.",
  preOs: "The interim survival comparison missed the prespecified significance boundary. The committee recommended unblinding on the combined evidence across outcomes.",
  preQol: "This additional patient-reported outcome measured time to a fall in the total questionnaire score. It cannot establish improvement in every symptom.",
  preSafe: "The safety analysis included patients on treatment. Eligibility required good performance status and mild or no symptoms, limiting generalisation to patients who were more unwell.",
  consistency: "The authors describe consistency across subgroups. The cited passage gives no interaction test, so it cannot establish equal benefit across groups.",
  preSub: "The interim survival analysis missed its significance boundary. A similar direction across subgroups cannot establish benefit in each or rule out an interaction.",
  local: "The primary analysis was interim. Few patients remained under observation late in follow-up, making the tail of the survival curve uncertain.",
  central: "Central review was a supporting analysis of the same scans at the interim cutoff. It provides no independent replication.",
  response: "Response was a secondary endpoint. Tumour shrinkage at this analysis cannot establish how long responses last or whether survival improves.",
  deaths: "Survival data were immature. These crude percentages ignore censoring and cannot establish a survival benefit.",
  everSafe: "Exposure was longer with everolimus. These safety percentages include events regardless of whether treatment caused them.",
  everStop: "This measures stopping everolimus or its placebo because of adverse events. Patients could stop exemestane separately.",
  crossover: "Many patients assigned observation later received trastuzumab. The comparison estimates the effect of assignment and may understate the benefit compared with never receiving trastuzumab.",
  receptors: "These secondary analyses used local hormone receptor testing. Crossover differed by receptor status, and separate subgroup estimates cannot establish that receptor status changes benefit.",
  duration: "The comparison starts at a landmark and excludes earlier relapses and deaths. The interval includes no effect and does not establish equivalence.",
  heraSafe: "The safety analysis reassigned patients who never started trastuzumab to observation and excluded events after crossover. It differs from the randomised comparison.",
  cardiac: "The trial required preserved heart function after chemotherapy. The safety analysis excluded events after crossover and cannot quantify risk for patients with impaired heart function at entry.",
};

const os = "overall-survival";
const rpfs = "radiographic-progression-free-survival";
const pfs = "progression-free-survival";
const dfs = "disease-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string?][] = [
  ["p138-aa301-os", "after", os, "postOs", "After docetaxel, adding abiraterone to prednisone improved overall survival at the interim analysis (hazard ratio 0.65)."],
  ["p138-aa301-os-median", "after", os, "postOs", "After docetaxel, median survival was 14.8 months with abiraterone plus prednisone and 10.9 months with placebo plus prednisone."],
  ["p138-aa301-os-ecog", "after", os, "consistency", "After docetaxel, the authors described a consistent survival effect of abiraterone across baseline performance groups."],
  ["p138-aa301-rpfs", "after", rpfs, "postScan", "After docetaxel, radiographic progression-free survival favoured abiraterone over placebo with prednisone in both groups (hazard ratio 0.67)."],
  ["p138-aa301-rpfs-median", "after", rpfs, "postScan", "After docetaxel, median radiographic progression-free survival was 5.6 months with abiraterone plus prednisone and 3.6 months with placebo plus prednisone."],
  ["p138-aa301-psa", "after", "psa-response", "psa"],
  ["p138-aa301-stop", "after", stop, "postSafe"],
  ["p138-aa301-hypokalaemia", "after", ae, "postSafe"],
  ["p138-aa301-cardiac", "after", "cardiac-event", "postSafe"],
  ["p138-aa301-fatal", "after", ae, "fatal"],

  ["p138-aa302-rpfs", "before", rpfs, "preScan", "Before chemotherapy, independent review found longer radiographic progression-free survival with abiraterone plus prednisone than with placebo plus prednisone (hazard ratio 0.43)."],
  ["p138-aa302-rpfs-local", "before", rpfs, "preLocal", "At the later investigator review, radiographic progression-free survival favoured adding abiraterone to prednisone (hazard ratio 0.53)."],
  ["p138-aa302-rpfs-median", "before", rpfs, "preLocal", "Investigators estimated median radiographic progression-free survival of 16.5 months with abiraterone plus prednisone and 8.3 months with placebo plus prednisone."],
  ["p138-aa302-os", "before", os, "preOs", "Before chemotherapy, the hazard ratio for death with abiraterone versus placebo on prednisone was 0.75 and missed the interim significance boundary."],
  ["p138-aa302-os-median", "before", os, "preOs", "Median survival at the interim analysis was 27.2 months on placebo plus prednisone and had yet to be reached on abiraterone plus prednisone."],
  ["p138-aa302-os-ecog", "before", os, "preSub", "The authors reported that interim survival estimates favoured abiraterone across baseline performance groups before chemotherapy."],
  ["p138-aa302-qol", "before", "quality-of-life", "preQol", "Adding abiraterone to prednisone delayed deterioration in the prostate cancer quality-of-life score (hazard ratio 0.78)."],
  ["p138-aa302-qol-median", "before", "quality-of-life", "preQol", "Median time to deterioration in quality of life was 12.7 months with abiraterone plus prednisone and 8.3 months with placebo plus prednisone."],
  ["p138-aa302-grade34", "before", ae, "preSafe"],
  ["p138-aa302-serious", "before", ae, "preSafe"],
  ["p138-aa302-fatal", "before", ae, "fatal"],
  ["p138-aa302-liver", "before", ae, "preSafe"],

  ["p138-bolero-pfs", "bolero", pfs, "local", "At interim analysis, local investigators found longer progression-free survival with everolimus plus exemestane than with placebo plus exemestane (hazard ratio 0.43)."],
  ["p138-bolero-pfs-median", "bolero", pfs, "local", "Local investigators estimated median progression-free survival of 6.9 months with everolimus plus exemestane and 2.8 months with placebo plus exemestane."],
  ["p138-bolero-pfs-central", "bolero", pfs, "central", "Central review also found longer progression-free survival with the addition of everolimus to exemestane (hazard ratio 0.36)."],
  ["p138-bolero-pfs-central-median", "bolero", pfs, "central", "Central review estimated median progression-free survival of 10.6 months with everolimus plus exemestane and 4.1 months with placebo plus exemestane."],
  ["p138-bolero-pfs-visceral", "bolero", pfs, "consistency", "The authors described a consistent progression-free survival effect of adding everolimus with and without visceral metastases."],
  ["p138-bolero-response", "bolero", "objective-response", "response"],
  ["p138-bolero-deaths", "bolero", os, "deaths"],
  ["p138-bolero-serious", "bolero", ae, "everSafe"],
  ["p138-bolero-stop", "bolero", stop, "everStop"],
  ["p138-bolero-stomatitis", "bolero", ae, "everSafe"],
  ["p138-bolero-dyspnoea", "bolero", ae, "everSafe"],
  ["p138-bolero-fatigue", "bolero", ae, "everSafe"],
  ["p138-bolero-pneumonitis", "bolero", ae, "everSafe"],

  // The Results XML prints “0–76”. The Discussion and abstract confirm 0.76.
  ["p138-hera-dfs", "hera", dfs, "crossover", "One year of trastuzumab after chemotherapy improved disease-free survival compared with observation (hazard ratio 0.76)."],
  ["p138-hera-os", "hera", os, "crossover", "One year of trastuzumab after chemotherapy improved overall survival compared with observation (hazard ratio 0.74)."],
  ["p138-hera-dfs-10y", "hera", dfs, "crossover", "At 10 years, disease-free survival was 69% with one year of trastuzumab and 63% with observation."],
  ["p138-hera-os-12y", "hera", os, "crossover", "At 12 years, overall survival was 79% with one year of trastuzumab and 73% with observation."],
  ["p138-hera-dfs-positive", "positive", dfs, "receptors", "In hormone-receptor-positive disease, the hazard ratio for a disease-free survival event was 0.80 with one year of trastuzumab versus observation."],
  ["p138-hera-dfs-negative", "negative", dfs, "receptors", "In hormone-receptor-negative disease, the hazard ratio for a disease-free survival event was 0.73 with one year of trastuzumab versus observation."],
  ["p138-hera-dfs-receptors", "hera", dfs, "receptors", "The authors found no clear evidence that the effect of trastuzumab on disease-free survival differed by hormone receptor status."],
  ["p138-hera-duration", "duration", dfs, "duration", "Among women disease-free at the landmark, two years of trastuzumab showed no clear advantage over one year for disease-free survival (hazard ratio 1.02)."],
  ["p138-hera-grade34", "hera", ae, "heraSafe"],
  ["p138-hera-primary-cardiac", "hera", "cardiac-event", "cardiac", "Severe heart failure with a qualifying drop in heart function or cardiac death occurred in 1% with one year of trastuzumab and 0.1% with observation."],
  ["p138-hera-secondary-cardiac", "hera", "cardiac-event", "cardiac", "A confirmed decline in heart function with mild or no symptoms occurred in 4.4% with one year of trastuzumab and 0.9% with observation."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, reading] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 138 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });

  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.maturity?.final === false) applicability.immature = limit;
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }

  const safety = r.endpointType === "safety";
  const rate = r.kind === "reported-percentage";
  const statement = reading ?? (rate ? r.endpoint + " — " + r.groups.map(g => g.group + " (" + g.percent + "%)").join(" and ") + "." : undefined);
  if (!statement) throw new Error("Missing Pool 138 reading " + result);
  const id = result + "-claim";
  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : rate ? "rate" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "observational-comparison" : rate ? "rate-description"
        : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool138(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
