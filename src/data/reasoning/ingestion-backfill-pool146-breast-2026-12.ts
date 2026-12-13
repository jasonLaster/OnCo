import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool146-breast-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { first } from "./metastatic-tnbc/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. TAILORx clocks for the
// randomised comparison checked against the NCT00310180 outcome definitions.
// PMC4341825 NCT00066690 4c236d447d4ad10eb8e40f302ccec3bd069a0660198a2a2cc50c0fe240dccf6a
// PMC5538020 NCT01358877 d9553c75b9b04b6a09f25a878ea7b5656d53d0510b6ed65815d62ee9aee7146b
// PMC5626630 NCT02162719 59854496ae5d775dc8fa07f2b5a7c4e64bb60f37915ccb7ddacf9ab77338c4bf
// PMC6172658 NCT00310180 bf77ba84eb8014ddcb499db3aff8dd0f529ffc9779b0729bc8a44f8f8958ebec

const lotus = "metastatic-tnbc";
const additions: Record<string, SliceAddition> = {
  [lotus]: {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p146-lotus", trial: "lotus", n: 124, description: "LOTUS, women with untreated inoperable locally advanced or metastatic triple-negative breast cancer." },
      { id: "p146-lotus-low", containedIn: "p146-lotus", n: 48, description: "LOTUS co-primary population with low PTEN expression by central immunohistochemistry." },
      { id: "p146-lotus-safe", containedIn: "p146-lotus", description: "LOTUS safety analysis by treatment received, excluding one woman who did not start treatment." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay"> & {
  slice: string;
  population: Situation;
};
const ipatasertib: Design = {
  slice: lotus, population: { ...first, clinicalStage: undefined },
  intervention: ["ipatasertib"], comparator: [], comparatorKind: "placebo",
  regimen: "Ipatasertib or placebo with paclitaxel for untreated inoperable locally advanced or metastatic disease",
};
const designs = {
  lotus: ipatasertib,
  low: { ...ipatasertib, assay: "PTEN immunohistochemistry (SP218)", regimen: "Ipatasertib or placebo with paclitaxel in PTEN-low tumours" },
} satisfies Record<string, Design>;

const limits = {
  softDfs: "The primary comparison excluded the exemestane arm. The interval includes no difference at this early analysis. Longer follow-up is available.",
  softOs: "Few women had died at this analysis and the interval includes no difference. Later SOFT reports follow the same women for longer.",
  softMarker: "The authors describe a possible difference across several planned subgroup analyses. The passage gives no interaction probability for HER2.",
  softSafety: "The trial recorded selected symptoms and conditions. This percentage does not cover every harm or identify which method of ovarian suppression caused it.",
  aphDfs: "The primary endpoint excluded second primary cancers outside the breast. The absolute difference was small at this early follow-up.",
  nodes: "The trial tested nodal status at primary surgery. The interaction test did not establish a different treatment effect by nodal status. Longer follow-up is available.",
  negative: "There were few events in the high-risk node-negative subgroup. The interval allows both benefit and harm.",
  aphOs: "This was the first interim analysis, well before the planned death count. The interval includes no difference in survival.",
  diarrhoea: "Safety groups followed treatment received. Most severe diarrhoea occurred during chemotherapy, so these rates do not describe pertuzumab alone.",
  stop: "Stopping for safety reasons does not identify which component of the combination caused the problem.",
  lotusPfs: "This small phase II study counted deaths only through 30 days after the last dose in its primary analysis. Including all deaths widened the uncertainty about benefit.",
  pten: "Fewer PTEN-low tumours were available than planned. The wide interval includes no difference and cannot establish whether PTEN predicts benefit.",
  sensitivity: "This sensitivity analysis reuses the same participants. Counting deaths regardless of timing gave an interval that includes no effect.",
  marker: "Some tumours lacked an assessable PTEN result. The authors’ comparison without a reported interaction probability cannot exclude a difference in benefit.",
  deaths: "Overall survival was immature. These counts ignore the length of observation and cannot establish a survival advantage.",
  lotusSafety: "The safety analysis excluded a participant who did not start treatment and used treatment received. Events during combination therapy do not establish drug causation.",
  txDfs: "The interval includes no difference and stays within the trial’s prespecified limit. The test used a null hypothesis of equality. Only women with midrange scores underwent randomisation.",
  txOs: "Overall survival was secondary. Similar estimates at this follow-up do not rule out later differences in hormone receptor-positive disease.",
  age: "The investigators explored multiple subgroups. An interaction for this composite outcome cannot establish an individual chemotherapy benefit or a reduction in distant recurrence.",
};

const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p146-lotus-pfs", "lotus", pfs, "lotusPfs", "In the full LOTUS population, the hazard ratio for progression or death on study with ipatasertib versus placebo added to paclitaxel was 0.60."],
  ["p146-lotus-pten", "low", pfs, "pten", "In the co-primary PTEN-low population, the hazard ratio for progression or death on study with added ipatasertib versus placebo was 0.59."],
  ["p146-lotus-medians", "lotus", pfs, "lotusPfs", "Median progression-free survival was 6.2 months with ipatasertib plus paclitaxel and 4.9 months with placebo plus paclitaxel."],
  ["p146-lotus-sensitivity", "lotus", pfs, "sensitivity", "When the analysis included all deaths, the hazard ratio for progression or death with added ipatasertib versus placebo was 0.66."],
  ["p146-lotus-marker", "lotus", pfs, "marker", "The LOTUS investigators described no greater effect of ipatasertib in PTEN-low tumours than in tumours without low PTEN expression."],
  ["p146-lotus-deaths", "lotus", os, "deaths", "By the LOTUS cutoff, 9 of 62 women assigned ipatasertib and 17 of 62 assigned placebo had died."],
  ["p146-lotus-severe", "lotus", ae, "lotusSafety", "Grade 3 or worse adverse events occurred in 33 of 61 women receiving ipatasertib and 26 of 62 receiving placebo alongside paclitaxel."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 146 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });

  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.analysis === "interim" || r.maturity?.final === false) applicability.immature = limit;
  if (r.analysis === "exploratory") applicability.analysis = limit;
  if (result === "p146-soft-os" || result === "p146-aph-node-pos") applicability.superseded = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }

  const id = result + "-claim";
  const modifier = r.kind === "effect-modification-claim";
  const descriptive = r.kind === "observed-proportion" || r.kind === "reported-percentage";
  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: r.endpointType === "safety" ? "safety" : descriptive ? "rate" : modifier ? "translation" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: r.groupBasis === "received-treatment" ? "observational-comparison" : descriptive ? "rate-description"
        : r.subgroup || modifier || r.kind === "interaction-test" ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool146(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
