import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool132-pre2018-rcts-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { recurrent } from "./gynae-endometrial-cervical/situations";
import { POSITIVE } from "./metastatic-nsclc/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. Trial outcome clocks checked
// against ClinicalTrials.gov. KEYNOTE-045 and GOG 240 have no corpus trial id.
// PMC6487310 NCT02041533 00b118647622f33270fc5056188dc852e17ba4f2bd0c3bf06362bdee2b3e6f8c
// PMC5635424 NCT02256436 07d79fb8c6436a20e449d8da4f540e8554a7a8696d4ee8f27f984da7a07953f0
// PMC6762027 NCT02151981 104afb57a1752a3244447bf5d5d5a6f2d2f428650bb4cee2b0bc72a1044c3c0b
// PMC4010094 NCT00803062 63dc8f6d05e24c024d856fb624bd8067f324ce3a8ead54e4f0b5149a910544f3

const lung = "metastatic-nsclc";
const uro = "urothelial-treatment";
const cervix = "gynae-endometrial-cervical";
const additions: Record<string, SliceAddition> = {
  [lung]: {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p132-cm", trial: "checkmate-026", n: 541, description: "CheckMate 026, randomised patients with tumour PD-L1 expression of at least 1%." },
      { id: "p132-cm-primary", trial: "checkmate-026", containedIn: "p132-cm", n: 423, description: "Primary efficacy population with tumour PD-L1 expression of at least 5%." },
      { id: "p132-cm-high", containedIn: "p132-cm-primary", description: "Exploratory PD-L1 subgroup at 50% or above, with 88 assigned nivolumab and 126 chemotherapy." },
      { id: "p132-cm-safe", containedIn: "p132-cm", n: 530, description: "CheckMate 026 patients who started treatment." },
      { id: "p132-aura", trial: "aura3", n: 419, description: "AURA3, randomised after progression on a first-line EGFR inhibitor with tumour T790M confirmed centrally." },
      { id: "p132-aura-cns", containedIn: "p132-aura", n: 144, description: "AURA3 participants with stable, asymptomatic CNS metastases at entry." },
      { id: "p132-aura-plasma", containedIn: "p132-aura", n: 172, description: "AURA3 participants with T790M detected in both tumour and plasma." },
      { id: "p132-aura-safe", containedIn: "p132-aura", description: "AURA3 safety analysis with data after dosing, 279 on osimertinib and 136 on platinum and pemetrexed." },
    ],
  },
  [uro]: {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p132-kn", n: 542, description: "KEYNOTE-045 (NCT02256436), advanced urothelial cancer after platinum, including early recurrence after perioperative platinum." },
      { id: "p132-kn-cps", containedIn: "p132-kn", n: 164, description: "KEYNOTE-045 co-primary population with a PD-L1 combined positive score of at least 10%." },
      { id: "p132-kn-safe", containedIn: "p132-kn", description: "KEYNOTE-045 as-treated population, 266 given pembrolizumab and 255 chemotherapy." },
    ],
  },
  [cervix]: {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p132-gog", n: 452, description: "GOG 240 (NCT00803062), factorial allocation to a paclitaxel doublet and to adding or omitting bevacizumab." },
      { id: "p132-gog-safe", containedIn: "p132-gog", description: "GOG 240 treated patients with safety data, 220 with bevacizumab and 219 without." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen" | "assay"> & {
  slice: string;
  population: Situation;
};
// Recurrent disease was eligible. The PD-L1 bands cannot express the primary
// 5% threshold, so retain that cut in the cohort, regimen and interpretation.
const cm: Design = {
  slice: lung, population: { ...POSITIVE, clinicalStage: undefined },
  intervention: ["nivolumab"], comparator: [{ kind: "strategy", id: "platinum-doublet-chemotherapy" }],
  assay: "PD-L1 tumour cell staining (28–8)",
};
const kn: Design = {
  slice: uro, population: { cancer: "urothelial", phase: ["metastatic-later-line"] },
  intervention: ["pembrolizumab"], comparator: ["paclitaxel", "docetaxel", "vinflunine"],
  regimen: "Pembrolizumab versus a choice of one chemotherapy drug after platinum",
};
const designs = {
  primary: { ...cm, regimen: "Nivolumab versus a platinum doublet at tumour PD-L1 of at least 5%" },
  high: { ...cm, population: { ...cm.population, pdl1TumourCells: ["50-or-more"] } },
  cm, kn,
  cps: { ...kn, regimen: "Pembrolizumab versus single-agent chemotherapy after platinum at PD-L1 CPS of at least 10%" },
  aura: {
    slice: lung, population: { cancer: "nsclc", phase: ["metastatic-later-line"] },
    intervention: ["osimertinib"], comparator: ["pemetrexed", "cisplatin", "carboplatin"],
    regimen: "Osimertinib versus pemetrexed with either platinum after progression on an EGFR inhibitor with confirmed T790M",
  },
  gog: {
    slice: cervix, population: recurrent,
    intervention: ["bevacizumab", "paclitaxel", "cisplatin", "topotecan"], comparator: ["paclitaxel", "cisplatin", "topotecan"],
    regimen: "Adding bevacizumab to paclitaxel with either cisplatin or topotecan",
  },
  chemo: {
    slice: cervix, population: recurrent,
    intervention: ["topotecan", "paclitaxel"], comparator: ["cisplatin", "paclitaxel"],
    regimen: "Topotecan versus cisplatin with paclitaxel, pooling both bevacizumab assignments",
  },
} satisfies Record<string, Design>;

const limits = {
  cmPfs: "The primary analysis required tumour PD-L1 expression of at least 5%. The interval includes no difference and does not establish equivalence.",
  cmOs: "This secondary comparison used the same 5% threshold. The interval includes no difference. Many patients assigned chemotherapy later received nivolumab.",
  cmHigh: "This exploratory subgroup was not prespecified. The arms differed in size and sex distribution. The wide interval includes no difference and cannot establish an interaction.",
  cmSafe: "This analysis included treated patients across the full PD-L1 range enrolled. Investigators knew the treatment when judging whether it caused an event.",
  knOs: "The monitoring committee recommended early termination at the second interim analysis. Later treatment differed between arms and longer follow-up could change the estimated benefit.",
  knPfs: "The interim comparison did not show a clear difference over the full period. The curves separated later, so the median alone misses part of the pattern.",
  knCps: "This co-primary population overlaps the full trial. The interim estimate cannot show that the score predicts a different treatment effect.",
  knCpsPfs: "The subgroup interval at this interim analysis includes no effect. The comparison cannot establish that the score predicts benefit.",
  knSafe: "The as-treated groups had different treatment durations. Attribution was open-label and the chemotherapy arm pooled three different drugs.",
  response: "Response was a secondary endpoint. Tumour shrinkage alone cannot establish how long patients live or how long a response lasts.",
  auraPfs: "Investigators knew the assigned treatment. This comparison required confirmed tumour T790M after an EGFR inhibitor. Overall survival data were incomplete.",
  central: "Blinded central review was a sensitivity analysis of the same patients. It provides no independent replication.",
  cns: "This planned subgroup included stable, asymptomatic CNS disease. The endpoint counted progression anywhere and cannot establish an effect specific to the brain.",
  plasma: "This planned analysis selected patients testing positive in both specimens. It cannot establish that plasma testing alone selects everyone who benefits.",
  deaths: "Overall survival was immature. These crude counts ignore censoring, and many patients on chemotherapy crossed over to osimertinib.",
  auraSafe: "The analysis included patients with data after dosing. Exposure was longer with osimertinib. Events during treatment do not establish drug causation.",
  gogOs: "The second data freeze preceded the planned death count. This estimate pools two chemotherapy backbones and uses a one-sided test.",
  gogPfs: "This secondary comparison pools both chemotherapy backbones. It cannot establish the size of benefit for either regimen separately.",
  backbone: "The authors report a non-significant interaction without a numeric interaction probability here. The study cannot establish identical effects.",
  chemo: "This first interim comparison pools patients with and without bevacizumab. It did not establish survival equivalence between the chemotherapy regimens.",
  gogSafe: "The table includes only treated patients with safety reports through the reporting window. It excludes people with active bleeding at enrolment and cannot quantify their risk.",
  fistula: "The narrative rounds the control rate to zero. The safety table records one control case. Few cases make the size of the excess uncertain.",
};

const pfs = "progression-free-survival";
const os = "overall-survival";
const orr = "objective-response";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string?][] = [
  ["p132-cm-pfs", "primary", pfs, "cmPfs", "In the primary PD-L1 population, nivolumab did not clearly prolong progression-free survival compared with chemotherapy (hazard ratio 1.15)."],
  ["p132-cm-pfs-median", "primary", pfs, "cmPfs", "Median progression-free survival in the primary population was 4.2 months with nivolumab and 5.9 months with chemotherapy."],
  ["p132-cm-os", "primary", os, "cmOs", "In the primary population, the hazard ratio for death with nivolumab versus chemotherapy was 1.02."],
  ["p132-cm-os-median", "primary", os, "cmOs", "Median overall survival in the primary population was 14.4 months with nivolumab and 13.2 months with chemotherapy."],
  ["p132-cm-orr", "primary", orr, "response", "In the primary population, 26% responded to nivolumab and 33% to chemotherapy."],
  ["p132-cm-pfs-high", "high", pfs, "cmHigh", "In the exploratory high PD-L1 subgroup, the hazard ratio for progression or death with nivolumab versus chemotherapy was 1.07."],
  ["p132-cm-os-high", "high", os, "cmHigh", "In the exploratory high PD-L1 subgroup, the hazard ratio for death with nivolumab versus chemotherapy was 0.90."],
  ["p132-cm-any", "cm", ae, "cmSafe"],
  ["p132-cm-severe", "cm", ae, "cmSafe"],
  ["p132-cm-stop", "cm", stop, "cmSafe"],

  ["p132-kn-os", "kn", os, "knOs", "At the interim analysis, overall survival favoured pembrolizumab over chemotherapy after platinum (hazard ratio 0.73)."],
  ["p132-kn-os-median", "kn", os, "knOs", "Median overall survival was 10.3 months with pembrolizumab and 7.4 months with chemotherapy."],
  ["p132-kn-os-year", "kn", os, "knOs", "At 12 months, estimated survival was 43.9% with pembrolizumab and 30.7% with chemotherapy."],
  ["p132-kn-pfs", "kn", pfs, "knPfs", "The trial found no clear progression-free survival difference between pembrolizumab and chemotherapy (hazard ratio 0.98)."],
  ["p132-kn-pfs-median", "kn", pfs, "knPfs", "Median progression-free survival was 2.1 months with pembrolizumab and 3.3 months with chemotherapy."],
  ["p132-kn-pfs-year", "kn", pfs, "knPfs", "At 12 months, an estimated 16.8% on pembrolizumab and 6.2% on chemotherapy were alive without progression."],
  ["p132-kn-os-cps", "cps", os, "knCps", "In the high PD-L1 combined score population, overall survival favoured pembrolizumab over chemotherapy (hazard ratio 0.57)."],
  ["p132-kn-pfs-cps", "cps", pfs, "knCpsPfs", "In the high PD-L1 combined score population, the hazard ratio for progression or death with pembrolizumab versus chemotherapy was 0.89."],
  ["p132-kn-orr", "kn", orr, "response", "An objective response occurred in 21.1% assigned pembrolizumab and 11.4% assigned chemotherapy."],
  ["p132-kn-any", "kn", ae, "knSafe"],
  ["p132-kn-severe", "kn", ae, "knSafe"],
  ["p132-kn-stop", "kn", stop, "knSafe"],

  ["p132-aura-pfs", "aura", pfs, "auraPfs", "Investigator-assessed progression-free survival favoured osimertinib over platinum plus pemetrexed (hazard ratio 0.30)."],
  ["p132-aura-pfs-median", "aura", pfs, "auraPfs", "Median progression-free survival was 10.1 months with osimertinib and 4.4 months with platinum plus pemetrexed."],
  ["p132-aura-pfs-year", "aura", pfs, "auraPfs", "At 12 months, an estimated 44% with osimertinib and 10% with platinum plus pemetrexed were alive without progression."],
  ["p132-aura-central", "aura", pfs, "central", "Blinded central review also favoured osimertinib over chemotherapy for progression-free survival (hazard ratio 0.28)."],
  ["p132-aura-cns", "aura", pfs, "cns", "Among patients with CNS metastases, progression-free survival favoured osimertinib over chemotherapy (hazard ratio 0.32)."],
  ["p132-aura-plasma", "aura", pfs, "plasma", "When both tumour and plasma tested positive, progression-free survival favoured osimertinib over chemotherapy (hazard ratio 0.42)."],
  ["p132-aura-orr-odds", "aura", orr, "response", "The odds ratio for objective response with osimertinib versus chemotherapy was 5.39."],
  ["p132-aura-orr", "aura", orr, "response", "An objective response occurred in 71% assigned osimertinib and 31% assigned platinum plus pemetrexed."],
  ["p132-aura-deaths", "aura", os, "deaths", "By the cutoff, 35 of 279 assigned osimertinib and 26 of 140 assigned chemotherapy had died."],
  ["p132-aura-severe", "aura", ae, "auraSafe"],
  ["p132-aura-ild", "aura", ae, "auraSafe"],
  ["p132-aura-stop", "aura", stop, "auraSafe"],

  ["p132-gog-os", "gog", os, "gogOs", "Overall survival favoured adding bevacizumab to chemotherapy (hazard ratio 0.71)."],
  ["p132-gog-os-median", "gog", os, "gogOs", "Median overall survival was 17.0 months with bevacizumab plus chemotherapy and 13.3 months with chemotherapy alone."],
  ["p132-gog-pfs", "gog", pfs, "gogPfs", "Progression-free survival favoured adding bevacizumab to chemotherapy (hazard ratio 0.67)."],
  ["p132-gog-pfs-median", "gog", pfs, "gogPfs", "Median progression-free survival was 8.2 months with bevacizumab plus chemotherapy and 5.9 months with chemotherapy alone."],
  ["p132-gog-orr", "gog", orr, "response", "The response rate was 48% with bevacizumab plus chemotherapy and 36% with chemotherapy alone."],
  ["p132-gog-orr-risk", "gog", orr, "response", "The relative probability of response with bevacizumab plus chemotherapy versus chemotherapy alone was 1.35."],
  ["p132-gog-backbone", "gog", os, "backbone", "The authors reported no clear evidence that the survival effect of bevacizumab differed between chemotherapy backbones."],
  ["p132-gog-fistula", "gog", ae, "fistula"],
  ["p132-gog-hypertension", "gog", ae, "gogSafe"],
  ["p132-gog-neutropenia", "gog", ae, "gogSafe"],
  ["p132-gog-febrile", "gog", ae, "gogSafe"],
  ["p132-gog-thromboembolism", "gog", ae, "gogSafe"],
  ["p132-gog-chemo-os", "chemo", os, "chemo", "In the interim backbone comparison, the hazard ratio for death with topotecan versus cisplatin alongside paclitaxel was 1.20."],
  ["p132-gog-chemo-pfs", "chemo", pfs, "chemo", "In the interim backbone comparison, progression-free survival favoured cisplatin over topotecan alongside paclitaxel (hazard ratio for topotecan 1.39)."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, reading] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 132 result " + result);
  const { slice, population, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  extra.bindings.push({
    result, population, endpoint, comparatorKind: "active", ...contrast,
    sourceInterval: route === "primary" ? { dimension: "pdl1TumourCells", min: 5, unit: "%" } : undefined,
  });

  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (route === "primary") applicability.pdl1TumourCells = "The trial’s primary analysis excluded patients below 5% within the broader positive PD-L1 band.";
  if (r.analysis === "interim" || r.maturity?.final === false) applicability.immature = limit;
  if (r.analysis === "exploratory") applicability.analysis = limit;
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }

  // GOG prints the control column first. Use the typed arm labels for safety
  // statements so the numbers remain paired with the correct treatment.
  let statement = reading;
  if (!statement) {
    const rates = r.kind === "observed-proportion" ? r.groups.map(g => g.group + " (" + g.numerator + " of " + g.denominator + ")")
      : r.kind === "reported-percentage" ? r.groups.map(g => g.group + " (" + g.percent + "%)") : [];
    if (!rates.length) throw new Error("Missing Pool 132 reading " + result);
    statement = r.endpoint + " — " + rates.join(" and ") + ".";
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
}

export function appendPool132(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
