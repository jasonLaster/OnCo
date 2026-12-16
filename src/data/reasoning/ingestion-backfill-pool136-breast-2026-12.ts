import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool136-breast-2026-12.json";
import { BREAST_RT } from "./breast-radiotherapy/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { NEOADJUVANT_TNBC, STAGE_II_III_TNBC } from "./tnbc-residual/situations";

// SHA-256 of Europe PMC fullTextXML before parsing.
// PMC6895966 3be2cf35d64f505f4d7c5eb188e979a6fb0a82647437886b7d852b518f213617
// PMC11825670 a5cb098554bd78a6ab8dcafa3c7f8321cca545861b9ddfae0be55b386f5feaa7
// PMC12923974 14fb08c7b85f244ebaa75929cd38ee6d8c462fe24d4e153cbdb5e9b0338d8e4e
// PMC13373112 018cc905694ddd8799a356a97546ec880489e2fcfe64ce3e4d66423782bbe783

type Row = {
  id?: string; cohort?: string; kind: string; endpoint?: string; population?: string;
  estimate?: number; group?: string; referenceGroup?: string; perUnit?: string;
  confidenceInterval?: { lower: number; upper: number };
  source: { text: string };
};

// Use the parent study for existing rows, retaining their individual population,
// subgroup and sample size. Matched samples and pathology slides have narrower sets.
function originalCohort(pmid: string, row: Row) {
  const population = row.population ?? "";
  if (pmid === "39948122" && row.endpoint?.startsWith("Pathological complete response")) return "curie-chemoimmunotherapy-cohort";
  if (pmid === "31717320" && row.endpoint) {
    if (population.includes("matched pre- and post-treatment")) return "p136-milan-paired";
    if (population.includes("with pre-treatment sequencing")) return "p136-milan-pre";
    return "sequencing-neo-pcr-cohort";
  }
  if (pmid !== "41707645" || !row.endpoint) return;
  if (population.includes("whole H&E slides")) return "p136-tcga-slides";
  if (/^\d+ TCGA /.test(population)) return "tcga-tms-cohort";
  if (/^\d+ METABRIC /.test(population)) return "p136-metabric";
  if (/^\d+ SCAN-B /.test(population)) return "p136-scan";
  if (/^\d+ FUSCC /.test(population)) return "p136-fuscc";
  if (population.startsWith("575 ") || population.includes("by cohort")) return "p136-tms";
}

// Table 1 identifies the seven relapses as distant metastases. The seven
// anonymous Cox estimates already carry the conflicting Figure 2 legend.
// Upgrade those rows in place rather than count either reading twice.
export function supplementPool136(byPmid: Record<string, unknown[]>) {
  for (const [pmid, additions] of Object.entries(batch)) {
    const rows = byPmid[pmid] as Row[];
    for (const [index, row] of rows.entries()) {
      const cohort = row.cohort ?? originalCohort(pmid, row);
      if (cohort && !row.cohort) rows[index] = { ...row, cohort };
    }
    for (const record of additions) {
      const next: Row = record;
      const distant = record.id === "p136-milan-distant";
      if (!distant && !(pmid === "41707645" && record.kind === "relative-effect")) {
        rows.push(record);
        continue;
      }
      const matches = rows.filter(r => distant
        ? r.endpoint === "Relapse" && r.kind === "reported-percentage" && r.source.text.includes("seven (37%) patients had relapsed")
        : r.kind === next.kind && r.population === next.population && r.endpoint === next.endpoint &&
          r.group === next.group && r.perUnit === next.perUnit && r.referenceGroup === next.referenceGroup &&
          r.estimate === next.estimate && r.confidenceInterval?.lower === next.confidenceInterval?.lower &&
          r.confidenceInterval?.upper === next.confidenceInterval?.upper);
      if (matches.length !== 1 || matches[0].id) throw new Error("Original breast result changed for " + record.id);
      rows[rows.indexOf(matches[0])] = { ...matches[0], ...record };
    }
  }
}

const extra: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p136-milan-pre", n: 16, containedIn: "sequencing-neo-pcr-cohort", description: "Milan patients with a pretreatment tumour sequence." },
    { id: "p136-milan-paired", n: 12, containedIn: "p136-milan-pre", description: "Milan patients with tumour sequences before and after chemotherapy." },
    { id: "p136-tms", n: 575, description: "Four chemotherapy-treated triple-negative breast cancer cohorts with tumour-specific total mRNA expression estimates." },
    { id: "p136-metabric", n: 118, containedIn: "p136-tms", description: "METABRIC patients in the tumour-specific mRNA analysis." },
    { id: "p136-scan", n: 144, containedIn: "p136-tms", description: "SCAN-B patients in the tumour-specific mRNA analysis. The authors report excluding a sample without survival information." },
    { id: "p136-fuscc", n: 230, containedIn: "p136-tms", description: "Fudan University Shanghai Cancer Center patients in the tumour-specific mRNA analysis." },
    { id: "p136-tcga-slides", containedIn: "tcga-tms-cohort", description: "TCGA specimens with whole slides for digital image analysis in the expression study." },
  ],
};

const limits = {
  mix: "The regimens varied in this small sequencing series. The counts describe exposure and cannot compare the chances of response.",
  distant: "This is a crude count over variable follow-up. One patient had suspected bone metastases at presentation without tissue confirmation.",
  baseline: "This analysis examined each characteristic separately. Differences in tumour burden or biology could explain the association. Pathological response alone cannot establish survival benefit.",
  rare: "Few patients were in one category. The wide interval includes both higher and lower odds of response.",
  low: "The study included low receptor expression in its definition of triple-negative disease. The small subgroup and wide interval leave clinically important differences possible.",
  missing: "Only patients with androgen receptor measurements contributed. The interval includes both lower and higher response odds.",
  til: "Local and central readings came from overlapping groups with different amounts of missing data. The overall test across categories does not test this individual contrast.",
  cps: "Only a subset had a PD-L1 result. The overall test spans all categories and the authors omitted this marker from the multivariable model because of missing data.",
  model: "The methods and figure legend differ on which variables the model included. The authors selected cutoffs using these outcomes. An association among treated patients cannot identify who benefits from chemotherapy.",
  cut: "The authors selected the cutoffs using survival in the same cohorts. This test reuses patients from the adjusted analysis and gives no independent validation.",
  rtmix: "Surgery and radiation schedules reflected clinical choices. The cohort excluded concurrent pembrolizumab and cannot establish the safety of one approach relative to another.",
  tox: "The centres assessed acute toxicity locally. The records cannot establish late toxicity or separate the contributions of radiation and capecitabine.",
  sparse: "Only eight severe reactions informed this penalised model. The wide interval includes no association and substantial increases in odds.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & { population: Situation };
const tn: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"] };
const residual: Situation = {
  ...tn, phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-i", "rcb-ii", "rcb-iii", "residual-class-not-stated"],
};
const observation = (id: string, qualifier?: string) => ({ kind: "observation" as const, id, qualifier });
const designs = {
  milan: { population: NEOADJUVANT_TNBC, intervention: [{ kind: "strategy", id: "neoadjuvant-chemotherapy" }], comparatorKind: "none" },
  curie: { population: STAGE_II_III_TNBC, intervention: [], comparatorKind: "active" },
  unit: { population: tn, intervention: [observation("continuous-tumour-specific-mrna")], comparatorKind: "none" },
  high: { population: tn, intervention: [observation("high-tumour-specific-mrna")], comparator: [observation("low-tumour-specific-mrna")], comparatorKind: "active" },
  trod: { population: residual, intervention: ["capecitabine", BREAST_RT], comparatorKind: "none" },
  stage: { population: residual, intervention: [observation("ypt3-4")], comparator: [observation("other-ypt-stages")], comparatorKind: "active" },
} satisfies Record<string, Design>;

// Table 1 in the Curie report gives a single test per characteristic.
// Multi-category rows keep their intervals without borrowing the global p-value.
// Omit the BRCA1 row (the text assigns its estimate to all mutation
// carriers) and both DCIS rows (labels or counts disagree with the prose).
// SCAN-B reports relapse-free interval. The other cohorts report survival.
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p136-milan-cmf", "milan", "treatment-received", "mix", "In the Milan sequencing study, 11 of 19 patients received doxorubicin and paclitaxel followed by CMF before surgery."],
  ["p136-milan-eribulin", "milan", "treatment-received", "mix", "In the Milan sequencing study, 5 of 19 patients received doxorubicin and paclitaxel followed by eribulin before surgery."],
  ["p136-milan-other", "milan", "treatment-received", "mix", "In the Milan sequencing study, 3 of 19 patients received other chemotherapy regimens before surgery."],
  ["p136-milan-distant", "milan", "distant-metastasis", "distant", "The Milan series recorded distant metastases in 7 of 19 patients over a median follow-up of 70 months."],
  ["p136-curie-ecog", "curie", "pathologic-complete-response", "rare", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 0.63 for poorer versus better ECOG performance status."],
  ["p136-curie-meno", "curie", "pathologic-complete-response", "baseline", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 1.02 for premenopausal versus postmenopausal patients."],
  ["p136-curie-size", "curie", "pathologic-complete-response", "baseline", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 2.94 for T1–T2 versus T3–T4 tumours."],
  ["p136-curie-nodes", "curie", "pathologic-complete-response", "baseline", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 0.72 for node-positive versus node-negative disease."],
  ["p136-curie-grade", "curie", "pathologic-complete-response", "baseline", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 2.43 for grade III versus grade II tumours."],
  ["p136-curie-er", "curie", "pathologic-complete-response", "low", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 1.23 for low versus negative oestrogen receptor expression."],
  ["p136-curie-pr", "curie", "pathologic-complete-response", "rare", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 0.87 for low versus negative progesterone receptor expression."],
  ["p136-curie-her2", "curie", "pathologic-complete-response", "baseline", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 0.91 for HER2-low versus HER2-zero tumours."],
  ["p136-curie-ar", "curie", "pathologic-complete-response", "missing", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 1.09 for androgen receptor positivity versus negativity."],
  ["p136-curie-ki67", "curie", "pathologic-complete-response", "baseline", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 6.16 for Ki67 of at least 30% versus below 30%."],
  ["p136-curie-local-mid", "curie", "pathologic-complete-response", "til", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 2.33 for local lymphocyte scores of 30–50% versus below 30%."],
  ["p136-curie-local-high", "curie", "pathologic-complete-response", "til", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 1.19 for local lymphocyte scores above 50% versus below 30%."],
  ["p136-curie-central-mid", "curie", "pathologic-complete-response", "til", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 2.18 for centrally reviewed lymphocyte scores of 30–50% versus below 30%."],
  ["p136-curie-central-high", "curie", "pathologic-complete-response", "til", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 5.17 for centrally reviewed lymphocyte scores above 50% versus below 30%."],
  ["p136-curie-cps-mid", "curie", "pathologic-complete-response", "cps", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 1.28 for a combined positive score of 10–19 versus below 10."],
  ["p136-curie-cps-high", "curie", "pathologic-complete-response", "cps", "At Institut Curie, the unadjusted odds ratio for pathological complete response was 3.53 for a combined positive score of at least 20 versus below 10."],
  ["p136-tms-tcga-unit", "unit", "disease-free-survival", "model", "In TCGA, the adjusted hazard ratio for disease-free survival was 0.77 per unit increase in tumour-specific total mRNA expression."],
  ["p136-tms-tcga-logrank", "high", "disease-free-survival", "cut", "In TCGA, the log-rank test for disease-free survival favoured the group with higher tumour-specific total mRNA expression (p < 0.05)."],
  ["p136-tms-metabric-high", "high", "recurrence-free-survival", "model", "In METABRIC, the adjusted hazard ratio for relapse-free survival was 0.53 for high versus low tumour-specific total mRNA expression."],
  ["p136-tms-metabric-unit", "unit", "recurrence-free-survival", "model", "In METABRIC, the adjusted hazard ratio for relapse-free survival was 0.87 per unit increase in tumour-specific total mRNA expression."],
  ["p136-tms-metabric-logrank", "high", "recurrence-free-survival", "cut", "In METABRIC, the log-rank test for relapse-free survival favoured the group with higher tumour-specific total mRNA expression (p < 0.05)."],
  ["p136-tms-scan-high", "high", "recurrence-free-survival", "model", "In SCAN-B, the adjusted hazard ratio for relapse-free interval was 0.43 for high versus low tumour-specific total mRNA expression."],
  ["p136-tms-scan-unit", "unit", "recurrence-free-survival", "model", "In SCAN-B, the adjusted hazard ratio for relapse-free interval was 0.72 per unit increase in tumour-specific total mRNA expression."],
  ["p136-tms-scan-logrank", "high", "recurrence-free-survival", "cut", "In SCAN-B, the log-rank test for relapse-free interval favoured the group with higher tumour-specific total mRNA expression (p < 0.05)."],
  ["p136-tms-fuscc-high", "high", "recurrence-free-survival", "model", "In FUSCC, the adjusted hazard ratio for relapse-free survival was 0.34 for high versus low tumour-specific total mRNA expression."],
  ["p136-tms-fuscc-unit", "unit", "recurrence-free-survival", "model", "In FUSCC, the adjusted hazard ratio for relapse-free survival was 0.85 per unit increase in tumour-specific total mRNA expression."],
  ["p136-tms-fuscc-logrank", "high", "recurrence-free-survival", "cut", "In FUSCC, the log-rank test for relapse-free survival favoured the group with higher tumour-specific total mRNA expression (p < 0.05)."],
  ["p136-trod-mastectomy", "trod", "treatment-received", "rtmix", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 47 of 95 patients (49.5%) underwent mastectomy."],
  ["p136-trod-conservation", "trod", "treatment-received", "rtmix", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 48 of 95 patients (50.5%) underwent breast-conserving surgery."],
  ["p136-trod-sentinel", "trod", "treatment-received", "rtmix", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 40 of 95 patients (42.1%) underwent sentinel lymph node biopsy."],
  ["p136-trod-dissection", "trod", "treatment-received", "rtmix", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 55 of 95 patients (57.9%) underwent axillary lymph node dissection."],
  ["p136-trod-conventional", "trod", "treatment-received", "rtmix", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 63.2% of the 95 patients received conventionally fractionated radiotherapy."],
  ["p136-trod-hypo", "trod", "treatment-received", "rtmix", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 36.8% of the 95 patients received hypofractionated radiotherapy."],
  ["p136-trod-imrt", "trod", "treatment-received", "rtmix", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 23.2% of the 95 patients received intensity-modulated or volumetric arc radiotherapy."],
  ["p136-trod-helical", "trod", "treatment-received", "rtmix", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 15.8% of the 95 patients received helical tomotherapy."],
  ["p136-trod-field", "trod", "treatment-received", "rtmix", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 61.1% of the 95 patients received three-dimensional conformal or field-in-field radiotherapy."],
  ["p136-trod-reduction", "trod", "treatment-received", "tox", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 5 of 95 patients required a capecitabine dose reduction, primarily because of grade 3 skin toxicity."],
  ["p136-trod-gut", "trod", "adverse-event", "tox", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 8 of 95 patients (8.4%) had gastrointestinal toxicity."],
  ["p136-trod-hand-foot", "trod", "adverse-event", "tox", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 1 of 95 patients developed hand-foot syndrome."],
  ["p136-trod-grade-two", "trod", "adverse-event", "tox", "In the Turkish TROD cohort (residual triple-negative breast cancer treated with concurrent adjuvant capecitabine and radiotherapy), 32 of 95 patients (33.7%) had grade 2 skin toxicity."],
  ["p136-trod-stage", "stage", "adverse-event", "sparse", "In the Turkish TROD cohort (concurrent adjuvant capecitabine and radiotherapy for residual triple-negative breast cancer), the adjusted odds ratio for grade 3 dermatitis was 5.71 for ypT3–4 disease versus other pathological tumour stages."],
];

const rows = new Map<string, Row>();
for (const records of Object.values(batch)) for (const r of records) rows.set(r.id, r);

for (const [result, route, endpoint, limitation, statement] of readings) {
  const row = rows.get(result);
  if (!row) throw new Error("Missing Pool 136 result " + result);
  const { population, comparatorKind, ...contrast }: Design = designs[route];
  if (route === "curie") {
    if (!row.group || !row.referenceGroup) throw new Error("Missing Curie groups for " + result);
    contrast.intervention = [observation(result, row.group)];
    contrast.comparator = [observation(result, row.referenceGroup)];
  }
  const id = result + "-claim";
  const association = route !== "milan" && route !== "trod";
  const safety = endpoint === "adverse-event" || result === "p136-trod-reduction";
  const timed = route === "unit" || route === "high";
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, statement, situation: population, ...contrast,
    outcome: { endpoint, timeOrigin: timed ? "not-stated" : undefined },
    kind: safety ? "safety" : association ? "prognosis" : "rate",
    evidence: [{ result, direction: "supports", inference: association ? "prognostic-association" : "observational-rate", applicability: {} }],
  });
  extra.defeaters.push({
    id: id + "-no-control", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "open",
    statement: "There was no randomised treatment control group. " + limits[limitation],
  });
}

export function appendPool136(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  if (name !== "tnbc-residual") return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
