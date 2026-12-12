import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./gastric-gej-treatment/bindings";
import { negative } from "./gastric-gej-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { comparisons } from "./metastatic-colorectal/bindings";
import { later } from "./metastatic-colorectal/situations";
import { sequence } from "./rectal-neoadjuvant/bindings";
import { LOCAL } from "./rectal-neoadjuvant/situations";

const gastric: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
const rectal: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
const colorectal: SliceAddition = {
  cohorts: [
    { id: "mcrc-fresco-clot-severity-cases", trial: "fresco-2", n: 7, containedIn: "mcrc-fresco-treated",
      description: "Fruquintinib recipients with a treatment-related embolic or thrombotic event." },
    { id: "mcrc-fresco-ppe-stop-cases", trial: "fresco-2", n: 85, containedIn: "mcrc-fresco-treated",
      description: "Fruquintinib recipients with treatment-related hand-foot syndrome." },
    { id: "chronos-molecular", trial: "chronos", n: 36, description: "CHRONOS, molecularly eligible for panitumumab rechallenge after blood testing." },
    { id: "chronos-safety", trial: "chronos", n: 32, description: "CHRONOS, all who received panitumumab, including five treated under the earlier protocol." },
    { id: "chronos-efficacy", trial: "chronos", n: 27, containedIn: ["chronos-molecular", "chronos-safety"],
      description: "CHRONOS, treated under the amended protocol after screening found no detectable RAS, BRAF or EGFR extracellular domain resistance mutations in circulating tumour DNA." },
  ],
  bindings: [], claims: [], defeaters: [],
};

type Comparison = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen" | "comparatorKind">;
type Line = NonNullable<ClaimInput["evidence"]>[number];

function report(slice: SliceAddition, situation: Situation, comparison: Comparison) {
  const { intervention, comparator, regimen } = comparison;
  return (results: string[], endpoint: Endpoint, kind: ClaimInput["kind"], statement: string,
    limit: string, inference: Line["inference"] = "rate-description", applicability: Line["applicability"] = {}, assay?: string) => {
    const id = results[0] + "-claim";
    for (const result of results) slice.bindings.push({ result, population: situation, endpoint, ...comparison, ...(assay ? { assay } : {}) });
    slice.claims.push({
      id, kind, statement, situation, intervention, comparator, regimen, outcome: { endpoint },
      evidence: results.map((result, i) => ({
        result, direction: "supports", inference, applicability,
        ...(i > 0 && { overlapNote: "Another analysis of the same participants in the same report." }),
      })),
    });
    slice.defeaters.push({
      id: results[0] + "-limit", status: "residual", kind: "undercutting",
      target: { claim: id }, basis: { result: results[0] }, statement: limit,
    });
  };
}

// CheckMate 649 compared concurrent chemotherapy arms. The separate dual immunotherapy arm is outside this comparison.
const cm = report(gastric, negative, { ...arms.cm, comparatorKind: "active" });
const interim = "The trial tested these cutoffs at the interim survival analysis. The tests cannot establish that an individual below either cutoff would have no benefit.";
cm(["gge-cm-os-interaction-5", "gge-cm-os-interaction-1"], "overall-survival", "effect",
  "The survival effect of adding nivolumab to chemotherapy differed across a PD-L1 combined positive score cutoff of 5 (interaction P = 0.0107). The test at a cutoff of 1 did not show a clear difference (P = 0.2041).",
  interim, "randomized-subgroup", { immature: interim, analysis: "These prespecified exploratory tests used a separate interaction threshold." },
  "Dako PD-L1 IHC 28-8 pharmDx");
cm(["gge-cm-initial-stop"], "treatment-discontinuation", "safety",
  "At the first report, treatment-related side effects led 36% on nivolumab plus chemotherapy and 24% on chemotherapy to stop at least one component.",
  "Patients could continue other components of the regimen after stopping one.");
cm(["gge-cm-initial-delay"], "adverse-event", "safety",
  "Treatment-related side effects delayed a dose for 67% on nivolumab plus chemotherapy and 58% on chemotherapy in the initial report.",
  "A dose delay could involve any component of treatment and could be temporary.");
cm(["gge-cm-initial-fatal"], "adverse-event", "safety",
  "Investigators attributed 16 deaths to treatment among 782 people given nivolumab plus chemotherapy and 4 among 767 given chemotherapy.",
  "The treatment-related deaths in the combination group include deaths attributed to chemotherapy alone.");

// OPRA compared sequences. Sex was measured across both groups and was never assigned.
const opra = report(rectal, LOCAL, { ...sequence, comparatorKind: "active" });
opra(["opra-start-chemotherapy", "opra-start-radiation"], "treatment-received", "rate",
  "In OPRA, 99% started chemotherapy and 93% started radiotherapy in the chemotherapy-first group. In the chemoradiation-first group, 94% started chemotherapy and 98% started radiotherapy.",
  "These figures count starting each part of treatment. Some patients withdrew before the next part began.");
opra(["opra-treatment-deaths"], "adverse-event", "safety",
  "OPRA reported 2 treatment-related deaths with chemotherapy first and 3 with chemoradiation first.",
  "These rare events in a secondary analysis cannot establish which sequence is safer.");
const pooled = report(rectal, LOCAL, { intervention: sequence.intervention, comparator: [], comparatorKind: "none", regimen: "opra-both-sequences" });
pooled(["opra-grade3-by-sex"], "adverse-event", "safety",
  "Across both OPRA sequences, grade 3 or worse side effects occurred in 57 of 119 women and 64 of 205 men.",
  "This unadjusted association cannot tell whether the effect of treatment order differed by sex.", "observational-comparison");

// The safety report also gives landmarks from the original randomised FRESCO-2 comparison.
const { population, ...fruquintinib } = comparisons.fresco;
const fresco = report(colorectal, population, { ...fruquintinib, comparatorKind: "placebo" });
fresco(["mcrc-fresco-os-6m", "mcrc-fresco-os-9m"], "overall-survival", "effect",
  "With supportive care in both groups, estimated survival with fruquintinib versus placebo was 60.4% versus 41.5% at 6 months and 41.1% versus 28.2% at 9 months.",
  "Both estimates follow the same randomised patients as the original survival report.", "randomized-comparison");
fresco(["mcrc-fresco-pfs-6m", "mcrc-fresco-pfs-9m"], "progression-free-survival", "effect",
  "An estimated 23.8% on fruquintinib and 1.1% on placebo were alive without progression at 6 months. At 9 months the estimates were 11.3% and 0.5%.",
  "The estimates use investigator assessments of progression in patients who had already received several treatments.", "randomized-comparison");

// These proportions describe only people with the event. No placebo comparison uses those denominators.
const affected = report(colorectal, population, {
  intervention: fruquintinib.intervention, comparator: [], comparatorKind: "none", regimen: "fruquintinib-with-supportive-care",
});
affected(["mcrc-fresco-clot-severity"], "adverse-event", "safety",
  "Among the 7 people who had a blood clot attributed to fruquintinib, 6 had a grade 3 or 4 event.",
  "This describes severity among people who developed a clot. It cannot estimate the risk of a clot for everyone starting treatment.");
affected(["mcrc-fresco-ppe-stop"], "treatment-discontinuation", "safety",
  "Of 85 people who developed hand-foot syndrome on fruquintinib, 3 stopped the drug because of it.",
  "The denominator includes only people who developed this side effect. Other side effects also led people to stop treatment.");

const rechallenge: Situation = { ...later, rasStatus: ["wild-type"], brafStatus: ["wild-type"], priorRafMekEgfr: ["given"] };
const chronos = report(colorectal, rechallenge, {
  intervention: ["panitumumab"], comparator: [], comparatorKind: "none", regimen: "ctdna-selected-panitumumab-rechallenge",
});
chronos(["chronos-received"], "treatment-received", "rate",
  "Of 36 people who met the CHRONOS blood test criterion, 27 received panitumumab under the protocol.",
  "Some people who met the molecular criterion failed clinical screening or received another treatment.", "single-arm");
chronos(["chronos-response"], "objective-response", "rate",
  "In CHRONOS, 8 of 27 patients selected by circulating tumour DNA testing had a partial response to panitumumab rechallenge, including 2 unconfirmed responses.",
  "Patients had previously responded to an EGFR antibody. The study had no comparison arm.", "single-arm");
chronos(["chronos-os"], "overall-survival", "rate",
  "Median survival in CHRONOS was 55 weeks from the start of panitumumab rechallenge.",
  "This small group passed molecular and clinical screening. Without a control group the study cannot show how much time treatment added.", "single-arm");
chronos(["chronos-grade34"], "adverse-event", "safety",
  "In the CHRONOS safety analysis, 7 of 32 patients had grade 3 or 4 side effects.",
  "The safety group included patients treated under an earlier version of the protocol who were outside the response analysis.", "single-arm");

export const giBackfill: Record<string, SliceAddition> = {
  "gastric-gej-treatment": gastric,
  "rectal-neoadjuvant": rectal,
  "metastatic-colorectal": colorectal,
};
