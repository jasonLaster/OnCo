import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool152-unread-rcts-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// NCBI PMC efetch JATS, SHA-256 before parsing. Registry outcome definitions
// confirm randomisation as the origin for CheckMate 227 (NCT02477826) and
// NRG-BR002 (NCT02364557). The timeOrigin enum has no first-response clock.
// PMC7193684 b7156e94a4252efe23c0db791074e69411cc7aa4ee548f87a04452b024939ec5
// PMC6860022 aa639a0172e4203c2ea3973a5753a5680df2a91b3466dea9a25739e4a3db0c1c
// PMC11740396 52a22956e42201ac383b1b29cf1a357b967880d4d63d341171a835d64d8bfd1e
// PMC13647293 dc927c7db01b09045cf08e42ec4f38b2129983ed0d68f8d0f37bf2135e8472d6

const additions: Record<string, SliceAddition> = {
  "metastatic-nsclc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p152-cm", trial: "checkmate-227", n: 1739, description: "CheckMate 227 part 1 — All randomised patients with stage IV or recurrent non-small-cell lung cancer." },
      { id: "p152-cm-high", trial: "checkmate-227", description: "CheckMate 227 — Patients with at least 10 mutations per megabase assigned to nivolumab plus ipilimumab or chemotherapy. The arms included 139 and 160 patients respectively.", containedIn: "p152-cm", overlapsWith: ["checkmate-227-positive", "checkmate-227-negative"] },
      { id: "p152-cm-low", trial: "checkmate-227", description: "CheckMate 227 — Patients with fewer than 10 mutations per megabase assigned to nivolumab plus ipilimumab or chemotherapy.", containedIn: "p152-cm", overlapsWith: ["checkmate-227-positive", "checkmate-227-negative"] },
      { id: "p152-cm-safe", trial: "checkmate-227", description: "CheckMate 227 — Patients treated with nivolumab plus ipilimumab or chemotherapy regardless of tumour mutational burden.", containedIn: "p152-cm", overlapsWith: ["checkmate-227-positive", "checkmate-227-negative", "p152-cm-high", "p152-cm-low"] },
    ],
  },
  "soft-tissue-sarcoma": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p152-en", trial: "enliven", n: 120, description: "ENLIVEN — Adults with symptomatic advanced tenosynovial giant cell tumour for whom surgery risked worse function or severe morbidity." },
      { id: "p152-en-cross", trial: "enliven", description: "ENLIVEN — Participants who switched from placebo to open-label pexidartinib in part 2.", containedIn: "p152-en", n: 30 },
      { id: "p152-en-responders", trial: "enliven", description: "ENLIVEN — Responders to pexidartinib by RECIST in the original pexidartinib group.", containedIn: "p152-en" },
      { id: "p152-mo", trial: "motion", n: 123, description: "MOTION — Adults with tenosynovial giant cell tumour for whom surgery risked worse function or severe morbidity." },
      { id: "p152-mo-safe", trial: "motion", description: "MOTION — Patients who received study drug in the double-blind period. The arms included 83 on vimseltinib and 39 on placebo.", containedIn: "p152-mo" },
      { id: "p152-mo-responders", trial: "motion", description: "MOTION — Vimseltinib recipients with a RECIST response at week 25.", containedIn: "p152-mo", n: 33 },
    ],
  },
  "metastatic-hrpos": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p152-br", trial: "nrg-br002", n: 129, description: "NRG-BR002 — Randomised patients with controlled primary breast cancer and up to four metastases amenable to ablation." },
      { id: "p152-br-eligible", trial: "nrg-br002", description: "NRG-BR002 — Eligible patients with oligometastatic breast cancer without progression on imaging at entry.", containedIn: "p152-br", n: 125 },
      { id: "p152-br-safe", trial: "nrg-br002", description: "NRG-BR002 — Eligible patients who started protocol treatment, grouped by assigned arm.", containedIn: "p152-br-eligible" },
      { id: "p152-br-hd", trial: "nrg-br002", description: "NRG-BR002 — Patients with pretreatment circulating tumour cell counts by HDSCA.", containedIn: "p152-br-eligible", n: 60 },
      { id: "p152-br-cs", trial: "nrg-br002", description: "NRG-BR002 — Patients with pretreatment circulating tumour cell counts by CellSearch.", containedIn: "p152-br-eligible", overlapsWith: ["p152-br-hd"], n: 62 },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};
const tumour: Situation = { cancer: "tenosynovial-giant-cell-tumour" };
const systemic = { kind: "strategy", id: "first-line-systemic-therapy" } as const;
const designs = {
  cm: {
    slice: "metastatic-nsclc", population: { cancer: "nsclc", phase: ["metastatic-first-line"], performanceStatus: ["0-1"], driverAlteration: ["no-egfr-alk"] },
    intervention: ["nivolumab", "ipilimumab"], comparator: [{ kind: "strategy", id: "platinum-doublet-chemotherapy" }],
    comparatorKind: "active", regimen: "Nivolumab plus ipilimumab versus histology-based platinum doublet chemotherapy",
  },
  en: {
    slice: "soft-tissue-sarcoma", population: tumour, intervention: ["pexidartinib"], comparatorKind: "placebo",
    regimen: "Pexidartinib versus placebo in the double-blind period",
  },
  mo: {
    slice: "soft-tissue-sarcoma", population: tumour, intervention: ["vimseltinib"], comparatorKind: "placebo",
    regimen: "Vimseltinib versus placebo in the double-blind period",
  },
  // The host slice does not restrict this mixed-receptor trial to HR-positive disease.
  br: {
    slice: "metastatic-hrpos", population: { cancer: "breast-cancer", clinicalStage: ["IV"], phase: ["metastatic-first-line"] },
    intervention: [systemic, { kind: "strategy", id: "metastasis-directed-sbrt-or-resection" }], comparator: [systemic],
    comparatorKind: "active", regimen: "First-line systemic therapy with or without ablation of all visible metastases",
  },
} satisfies Record<string, Design>;

const limits = {
  high: "The protocol added this endpoint by amendment. Only patients with a valid tumour mutation count could contribute. This report withheld overall survival pending further follow-up.",
  marker: "The authors described the direction of benefit within each group. This does not establish equal effects or a treatment interaction with the marker.",
  low: "This comparison lay outside the formal testing hierarchy. The interval includes benefit and harm. Comparing it with the high-burden result cannot establish a predictive threshold.",
  response: "The response assessment was exploratory. Tumour shrinkage alone cannot establish longer survival.",
  lungSafety: "Safety includes treated patients at all levels of tumour mutational burden. Treatment lasted longer with the combination, which allowed more time to observe adverse events.",
  enliven: "The monitoring committee stopped enrolment early over liver toxicity. The indexed abstract and manuscript disagree on the upper confidence limit for the response difference.",
  volume: "Tumour volume and RECIST describe the same patients using different criteria. These responses do not independently confirm symptom relief.",
  pain: "The one-sided comparison missed the prespecified threshold. An exploratory analysis of average pain scores answers a different question.",
  duration: "Only patients who responded contribute. Ongoing responses at the cutoff leave their eventual duration uncertain.",
  crossover: "Only a subset of placebo recipients switched before the monitoring committee halted crossover. Selection after randomisation limits comparison with the original treatment arm.",
  liver: "The monitoring committee halted enrolment because of mixed and cholestatic liver toxicity. The short blinded period can miss later harms.",
  motion: "Irregular tumour shapes complicate size measurements. The trial excluded prior selective CSF1 receptor treatment, which limits application after pexidartinib.",
  symptom: "Pain response required improvement without a large increase in pain medicine. This assessment does not establish how long relief lasted.",
  treated: "One patient assigned to placebo never took it. Events during treatment can have causes other than the study drug.",
  related: "Investigators judged treatment attribution. The short blinded period and small placebo group limit estimates of uncommon harms.",
  phase: "The trial excluded ineligible participants from efficacy analyses and stopped before phase III. The interval includes benefit and harm, so the results cannot establish equivalence.",
  extended: "This unplanned follow-up uses the same participants as the primary analysis. The interval still includes benefit and harm.",
  survival: "The trial closed before the planned survival phase. The interval includes benefit and harm. The abstract gives a different hazard ratio from the extended results.",
  cells: "Blood collection was optional. The exploratory tests used different assays and thresholds in small samples. They cannot establish who should receive ablation.",
  toxicity: "Only eligible participants who started protocol treatment contributed. These small counts cannot rule out late harms from ablation.",
};

const readings: [keyof typeof designs, string, Endpoint, keyof typeof limits, string][] = [
  ["cm", "pfs", "progression-free-survival", "high", "With at least 10 mutations per megabase, the hazard ratio for progression or death was 0.58 with nivolumab plus ipilimumab versus chemotherapy."],
  ["cm", "median", "progression-free-survival", "high", "With at least 10 mutations per megabase, median progression-free survival was 7.2 months with nivolumab plus ipilimumab and 5.5 months with chemotherapy."],
  ["cm", "orr", "objective-response", "response", "In the high mutation burden group, response rates were 45.3% with nivolumab plus ipilimumab and 26.9% with chemotherapy."],
  ["cm", "pdl1", "progression-free-survival", "marker", "With high mutation burden, the authors reported longer progression-free survival with nivolumab plus ipilimumab than chemotherapy in both PD-L1 groups."],
  ["cm", "low-pfs", "progression-free-survival", "low", "Below 10 mutations per megabase, the hazard ratio for progression or death was 1.07 with nivolumab plus ipilimumab versus chemotherapy."],
  ["cm", "severe", "adverse-event", "lungSafety", "Grade 3 or 4 treatment-related adverse events occurred in 31.2% with nivolumab plus ipilimumab and 36.1% with chemotherapy."],
  ["cm", "stop", "treatment-discontinuation", "lungSafety", "Treatment-related adverse events led to discontinuation in 17.4% with nivolumab plus ipilimumab and 8.9% with chemotherapy."],
  ["en", "orr", "objective-response", "enliven", "At week 25, RECIST response rates were 39% with pexidartinib and 0% with placebo."],
  ["en", "tvs", "objective-response", "volume", "At week 25, tumour volume response rates were 56% with pexidartinib and 0% with placebo."],
  ["en", "pain", "quality-of-life", "pain", "Pain response rates were 31% with pexidartinib and 15% with placebo. The difference missed the trial threshold."],
  ["en", "dor", "objective-response", "duration", "After median follow-up of 22 months, median response duration had not been reached among pexidartinib responders."],
  ["en", "cross", "objective-response", "crossover", "Among patients who switched from placebo to pexidartinib, 9 of 30 had a RECIST response at week 25 of pexidartinib."],
  ["en", "severe", "adverse-event", "liver", "Grade 3 or 4 adverse events occurred in 44% with pexidartinib and 12% with placebo."],
  ["en", "serious", "adverse-event", "liver", "Serious adverse events occurred in 13% with pexidartinib and 2% with placebo."],
  ["en", "interrupt", "adverse-event", "liver", "Adverse events led to treatment interruption or dose reduction in 38% with pexidartinib and 10% with placebo."],
  ["mo", "orr", "objective-response", "motion", "At week 25, RECIST response rates were 40% with vimseltinib and 0% with placebo."],
  ["mo", "tvs", "objective-response", "volume", "At week 25, tumour volume response rates were 67% with vimseltinib and 0% with placebo."],
  ["mo", "pain", "quality-of-life", "symptom", "Worst pain response rates were 48% with vimseltinib and 23% with placebo."],
  ["mo", "sex", "objective-response", "marker", "The authors reported that response rates favoured vimseltinib over placebo across subgroups defined by sex."],
  ["mo", "dor", "objective-response", "duration", "Among vimseltinib responders at week 25, median response duration had not been reached at the cutoff."],
  ["mo", "severe", "adverse-event", "treated", "Grade 3 or 4 adverse events during treatment occurred in 37% with vimseltinib and 10% with placebo."],
  ["mo", "related", "adverse-event", "related", "Investigators attributed grade 3 or 4 adverse events to treatment in 30% with vimseltinib and 3% with placebo."],
  ["br", "pfs", "progression-free-survival", "phase", "At the phase II decision analysis, adding ablation to systemic therapy gave a hazard ratio of 0.92 for progression or death."],
  ["br", "median", "progression-free-survival", "phase", "At the primary analysis, median progression-free survival was 19.5 months with ablation and 23 months with systemic therapy alone."],
  ["br", "extended", "progression-free-survival", "extended", "With extended follow-up, the hazard ratio for progression or death was 0.93 with ablation versus systemic therapy alone."],
  ["br", "os", "overall-survival", "survival", "The extended results report a hazard ratio for death of 0.94 with ablation versus systemic therapy alone."],
  ["br", "hd", "progression-free-survival", "cells", "The exploratory interaction test for ablation and pretreatment circulating tumour cell count by HDSCA gave P = 0.029 for progression-free survival."],
  ["br", "cs", "progression-free-survival", "cells", "The exploratory interaction test for ablation and pretreatment circulating tumour cell detection by CellSearch gave P = 0.03 for progression-free survival."],
  ["br", "tox", "adverse-event", "toxicity", "Grade 3 toxicity occurred in 3 patients assigned to ablation and 7 assigned to systemic therapy alone."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [trial, key, endpoint, limitation, statement] of readings) {
  const result = `p152-${trial}-${key}`;
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 152 result " + result);
  const { slice, population, comparatorKind, ...treatment } = designs[trial];
  const extra = additions[slice];
  const single = r.groupBasis === "single-group";
  const contrast = single ? {
    intervention: treatment.intervention, comparator: [],
    regimen: key === "cross" ? "Open-label pexidartinib after placebo" : "Duration of response among responders to " + treatment.intervention[0],
  } : treatment;
  const safety = r.endpointType === "safety";
  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "exploratory") applicability.analysis = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  extra.bindings.push({ result, population, endpoint, comparatorKind: single ? "none" : comparatorKind, ...contrast });
  const id = result + "-claim";
  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: single ? "rate" : safety ? "safety" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: single ? "single-arm" : safety ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This analysis has no control group. " + limit : limit,
  });
}

export function appendPool152(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
