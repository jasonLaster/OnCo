import type { Defeater, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./gynae-endometrial-cervical/evidence";
import { firstYear } from "./gynae-endometrial-cervical/situations";
import { db03 } from "./metastatic-her2/bindings";
import { metastatic } from "./metastatic-her2/situations";
import { advanced } from "./metastatic-hrpos/situations";
import { response } from "./ovarian-maintenance/situations";

const pfs = "progression-free-survival";
const os = "overall-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";
const rate = { direction: "supports", inference: "rate-description" } as const;
const randomized = { direction: "supports", inference: "randomized-comparison" } as const;
const immature = "This interim analysis could change with longer follow-up.";

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen">;
function bind(population: Situation, pair: Arms, comparatorKind: ResultBindingInput["comparatorKind"]) {
  return (endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
    ids.map(result => ({ result, population, endpoint, ...pair, comparatorKind }));
}

function limit(claim: string, result: string, statement: string): Defeater {
  return { id: claim + "-limit", target: { claim }, basis: { result }, statement, kind: "undercutting", status: "residual" };
}

// The whole EMERALD trial includes patients without an ESR1 mutation. Its existing
// co-primary mutation-positive comparison stays attached to the smaller cohort.
const endocrine: Situation = { ...advanced, phase: ["metastatic-later-line"] };
const elacestrant = { intervention: ["elacestrant"] };
const emerald = bind(endocrine, elacestrant, "active");
const interactions = [
  "esr1", "fulvestrant", "visceral", "age", "race", "region", "ecog", "measurable", "endocrine", "chemotherapy",
].map(name => "mhrpos-emerald-interaction-" + name);
const hrpos: SliceAddition = {
  cohorts: [{
    id: "mhrpos-emerald-safety", trial: "emerald", containedIn: "mhrpos-emerald", n: 466,
    description: "EMERALD participants who started elacestrant (237) or standard endocrine therapy (229).",
  }],
  bindings: [
    ...emerald(pfs, "mhrpos-emerald-pfs-itt", ...interactions),
    ...emerald(os, "mhrpos-emerald-os-interim"),
    ...emerald(ae, "mhrpos-emerald-grade34"),
    ...emerald(stop, "mhrpos-emerald-stop"),
  ],
  claims: [
    {
      id: "mhrpos-emerald-all", kind: "effect", situation: endocrine, ...elacestrant, outcome: { endpoint: pfs, timeOrigin: "randomization" },
      statement: "Across EMERALD, elacestrant delayed progression or death compared with standard endocrine therapy after a CDK4/6 inhibitor (hazard ratio 0.70, 95% CI 0.55 to 0.88).",
      evidence: [{ ...randomized, result: "mhrpos-emerald-pfs-itt" }],
    },
    {
      id: "mhrpos-emerald-modifiers", kind: "effect", situation: endocrine, ...elacestrant, outcome: { endpoint: pfs, timeOrigin: "randomization" },
      statement: "EMERALD found no statistically significant difference in the effect of elacestrant on progression-free survival across the subgroups tested, including by ESR1 mutation status (interaction P = 0.053).",
      evidence: interactions.map(result => ({
        result, direction: "supports", inference: "randomized-subgroup",
        overlapNote: "Each test examines a different characteristic in the same randomized population.",
      })),
    },
    {
      id: "mhrpos-emerald-survival", kind: "effect", situation: endocrine, ...elacestrant, outcome: { endpoint: os, timeOrigin: "randomization" },
      statement: "After 149 deaths in EMERALD, the interim comparison could not establish a survival benefit for elacestrant (hazard ratio 0.75, 95% CI 0.54 to 1.04).",
      evidence: [{ ...randomized, result: "mhrpos-emerald-os-interim", applicability: { immature, imprecise: "The interval includes no difference." } }],
    },
    {
      id: "mhrpos-emerald-harms", kind: "safety", situation: endocrine, ...elacestrant, outcome: { endpoint: ae },
      statement: "In EMERALD, grade 3 or 4 adverse events occurred in 27.0% with elacestrant and 20.5% with standard endocrine therapy.",
      evidence: [{ ...rate, result: "mhrpos-emerald-grade34" }],
    },
    {
      id: "mhrpos-emerald-discontinuation", kind: "safety", situation: endocrine, ...elacestrant, outcome: { endpoint: stop },
      statement: "Adverse events led 6.3% to stop elacestrant and 4.4% to stop standard endocrine therapy in EMERALD.",
      evidence: [{ ...rate, result: "mhrpos-emerald-stop" }],
    },
  ],
  defeaters: [
    limit("mhrpos-emerald-all", "mhrpos-emerald-os-interim", "The delay in progression did not establish longer survival at this interim analysis."),
    limit("mhrpos-emerald-modifiers", "mhrpos-emerald-interaction-esr1", "A nonsignificant interaction leaves room for different effects in people with and without a detectable mutation."),
    limit("mhrpos-emerald-harms", "mhrpos-emerald-grade34", "These counts include events regardless of whether investigators attributed them to treatment."),
  ],
};

// DUO-E shares a control arm. Keep the two randomized comparisons separate
// and the pooled death count outside either treatment effect.
const gynae: SliceAddition = {
  cohorts: [{
    id: "gyn-duo-safety", trial: "duo-e", containedIn: "gyn-duo", n: 709,
    description: "DUO-E participants who received study treatment, with 236 in control, 235 on the durvalumab strategy and 238 on the durvalumab plus olaparib strategy.",
  }],
  bindings: [{ result: "gyn-duo-os-maturity", population: firstYear, endpoint: os, comparatorKind: "none" }],
  claims: [{
    id: "gyn-duo-first-interim", kind: "rate", situation: firstYear, outcome: { endpoint: os },
    statement: "At the first DUO-E survival analysis, 199 participants (28%) had died across all arms and neither survival comparison met its significance threshold.",
    evidence: [{ ...rate, result: "gyn-duo-os-maturity", applicability: { immature } }],
  }],
  defeaters: [],
};
for (const [prefix, pair, regimen, median, severe, discontinued] of [
  ["gyn-duo", arms.duo, "durvalumab with chemotherapy followed by durvalumab", "10.2", "54.9", "20.9"],
  ["gyn-duo-ola", arms.ola, "durvalumab with chemotherapy followed by durvalumab and olaparib", "15.1", "67.2", "24.4"],
] as const) {
  const comparison = bind(firstYear, pair, "active");
  gynae.bindings.push(...comparison(pfs, prefix + "-median-pfs"), ...comparison(ae, prefix + "-grade3plus"), ...comparison(stop, prefix + "-stop"));
  const shared = { situation: firstYear, ...pair };
  gynae.claims.push(
    {
      ...shared, id: prefix + "-median", kind: "effect", outcome: { endpoint: pfs, timeOrigin: "randomization" },
      statement: `In DUO-E, median progression-free survival was ${median} months with ${regimen} and 9.6 months with chemotherapy and placebo.`,
      evidence: [{ ...randomized, result: prefix + "-median-pfs" }],
    },
    {
      ...shared, id: prefix + "-harms", kind: "safety", outcome: { endpoint: ae },
      statement: `Across treatment phases in DUO-E, grade 3 or higher adverse events occurred in ${severe}% with ${regimen} and 56.4% with chemotherapy and placebo.`,
      evidence: [{ ...rate, result: prefix + "-grade3plus" }],
    },
    {
      ...shared, id: prefix + "-discontinuation", kind: "safety", outcome: { endpoint: stop },
      statement: `In DUO-E, adverse events led ${discontinued}% to stop at least one study treatment with ${regimen}, compared with 18.6% with chemotherapy and placebo.`,
      evidence: [{ ...rate, result: prefix + "-stop" }],
    },
  );
  gynae.defeaters.push(
    limit(prefix + "-median", "gyn-duo-os-maturity", "The progression result does not establish longer survival. The first survival analysis was interim."),
    limit(prefix + "-discontinuation", prefix + "-stop", "Stopping one component of treatment need not mean stopping the entire regimen."),
  );
}

const pretreated: Situation = { cancer: metastatic.cancer, receptorStatus: metastatic.receptorStatus, phase: metastatic.phase };
const breast03 = bind(pretreated, db03, "active");
const her2: SliceAddition = {
  cohorts: [],
  bindings: [
    ...breast03(os, "mher2-db03-os-median"),
    ...breast03(ae, "mher2-db03-grade3plus", "mher2-db03-serious"),
    ...breast03(stop, "mher2-db03-stop"),
  ],
  claims: [
    {
      id: "mher2-db03-median", kind: "effect", situation: pretreated, ...db03, outcome: { endpoint: os, timeOrigin: "start-of-treatment" },
      statement: "At longer follow-up in DESTINY-Breast03, median overall survival was 52.6 months with trastuzumab deruxtecan and 42.7 months with trastuzumab emtansine.",
      evidence: [{ ...rate, result: "mher2-db03-os-median", applicability: { analysis: "The survival test had met its threshold at an earlier analysis. This update was exploratory." } }],
    },
    {
      id: "mher2-db03-harms", kind: "safety", situation: pretreated, ...db03, outcome: { endpoint: ae },
      statement: "In DESTINY-Breast03, grade 3 or higher adverse events occurred in 58.0% with trastuzumab deruxtecan and 52.1% with trastuzumab emtansine. Serious events occurred in 27.6% and 22.6%, respectively.",
      evidence: [{ ...rate, result: "mher2-db03-grade3plus" }, { ...rate, result: "mher2-db03-serious", overlapNote: "Seriousness and severity describe overlapping events in the same treated patients." }],
    },
    {
      id: "mher2-db03-discontinuation", kind: "safety", situation: pretreated, ...db03, outcome: { endpoint: stop },
      statement: "In DESTINY-Breast03, adverse events led 24.5% to stop trastuzumab deruxtecan and 10.3% to stop trastuzumab emtansine.",
      evidence: [{ ...rate, result: "mher2-db03-stop" }],
    },
  ],
  defeaters: [
    limit("mher2-db03-median", "mher2-db03-os-median", "This exploratory update follows the same patients as the earlier survival analysis."),
    limit("mher2-db03-harms", "mher2-db03-grade3plus", "These percentages count people with events and do not adjust for how long each group received treatment."),
  ],
};

const rucaparib = { intervention: ["rucaparib"] };
const athena = bind(response, rucaparib, "placebo");
const ovarian: SliceAddition = {
  cohorts: [],
  bindings: [...athena(ae, "athena-mono-any-teae", "athena-mono-hypertension"), ...athena(pfs, "athena-mono-hrd-consistency")],
  claims: [
    {
      id: "ovarian-athena-mono-events", kind: "safety", situation: response, ...rucaparib, outcome: { endpoint: ae },
      statement: "In ATHENA-MONO, adverse events occurred in 96.7% with rucaparib and 92.7% with placebo. Grade 3 or higher hypertension occurred in 1.6% and 3.6%, respectively.",
      evidence: [{ ...rate, result: "athena-mono-any-teae" }, { ...rate, result: "athena-mono-hypertension", overlapNote: "Hypertension is one event in the same safety population." }],
    },
    {
      id: "ovarian-athena-mono-hrd-consistency", kind: "effect", situation: response, ...rucaparib, outcome: { endpoint: pfs },
      statement: "In ATHENA-MONO the estimates for progression-free survival favoured rucaparib across tumour repair groups.",
      evidence: [{ result: "athena-mono-hrd-consistency", direction: "supports", inference: "randomized-subgroup", applicability: { analysis: "The comparisons by tumour repair group were exploratory." } }],
    },
  ],
  defeaters: [
    limit("ovarian-athena-mono-hrd-consistency", "athena-mono-hrd-consistency", "The report gives separate estimates without an interaction test. It cannot establish that the benefit was the same across groups."),
  ],
};

export const breastGynaeBackfill: Record<string, SliceAddition> = {
  "metastatic-hrpos": hrpos,
  "gynae-endometrial-cervical": gynae,
  "metastatic-her2": her2,
  "ovarian-maintenance": ovarian,
};
