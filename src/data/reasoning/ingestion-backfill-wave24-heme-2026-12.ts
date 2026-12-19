import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms as all } from "./all-treatment/bindings";
import { arms as cml } from "./cml-treatment/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as mpn } from "./mpn-treatment/bindings";
import { verify } from "./mpn-treatment/situations";
import { arms as wm } from "./waldenstrom-treatment/bindings";
import { relapsed } from "./waldenstrom-treatment/situations";

const lymphoblastic: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "all-ukall14-abd", trial: "ukall14", containedIn: "all-ukall14", n: 105,
      description: "UKALL14 participants with interpretable T-cell receptor deletion status" },
    { id: "all-ukall14-classifier", trial: "ukall14", containedIn: "all-ukall14", n: 133,
      overlapsWith: ["all-ukall14-abd"], description: "UKALL14 participants with diagnostic DNA analysed for the five-gene panel" },
  ],
};
const polycythaemia: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "mpn-verify-safety", trial: "verify", containedIn: "mpn-verify-itt", n: 291,
      description: "VERIFY double-blind safety analysis, 145 receiving rusfertide and 146 receiving placebo" },
  ],
};
const myeloid: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };
const waldenstrom: SliceAddition = { cohorts: [], bindings: [], claims: [], defeaters: [] };

export const wave24HemeBackfill: Record<string, SliceAddition> = {
  "all-treatment": lymphoblastic,
  "mpn-treatment": polycythaemia,
  "cml-treatment": myeloid,
  "waldenstrom-treatment": waldenstrom,
};

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & { population: Situation };
type Evidence = NonNullable<ClaimInput["evidence"]>[number];

function report(slice: SliceAddition, arms: Arms, prefix: string) {
  return (key: string, endpoint: Endpoint, statement: string, limitation?: string,
    inference: Evidence["inference"] = arms.comparatorKind === "none" ? "single-arm" : "rate-description",
    applicability?: Evidence["applicability"], result = prefix + key) => {
    const id = prefix + key;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    slice.bindings.push({ result, endpoint, ...arms });
    slice.claims.push({
      id, statement, outcome: { endpoint }, situation: arms.population,
      intervention: arms.intervention, comparator: arms.comparator,
      kind: safety ? "safety" : inference === "single-arm" || inference === "rate-description" ? "rate" : "effect",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    if (limitation) slice.defeaters.push({
      id: id + "-limit", kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result }, statement: limitation,
    });
  };
}

const ukall = report(lymphoblastic, all.ukall14, "all-ukall14-");
ukall("os", "overall-survival",
  "After median follow-up of 80.3 months, UKALL14 found no clear difference in overall survival with the addition of nelarabine.",
  "Patients were assigned at diagnosis. Some assigned to nelarabine never received it after induction.",
  "randomized-comparison", { imprecise: "The confidence interval allows both a survival benefit and harm." });
ukall("abd-interaction", "event-free-survival",
  "The trial found no clear evidence that T-cell receptor deletion status changed the effect of nelarabine on event-free survival (interaction P = 0.77).",
  "Only patients with interpretable deletion results contributed. The study had limited power to detect different effects.",
  "randomized-subgroup");
ukall("classifier-interaction", "event-free-survival",
  "The five-gene risk groups showed no clear difference in the effect of nelarabine on event-free survival (interaction P = 0.31).",
  "This analysis needed diagnostic DNA. A negative interaction test cannot establish equal effects across risk groups.",
  "randomized-subgroup");
ukall("neurotoxicity", "adverse-event",
  "During the second induction phase, there were 7 cases of severe nerve toxicity in the group assigned nelarabine and 6 with standard care alone.",
  "Nelarabine was scheduled after this phase. These events cannot be attributed to receiving the drug.");

const rusfertide = report(polycythaemia, { ...mpn.verify, population: verify, comparatorKind: "placebo" }, "mpn-verify-");
rusfertide("grade3", "adverse-event",
  "During blinded treatment, 9% on rusfertide and 7% on placebo had at least one grade 3 adverse event.",
  "The authors reported a separate grade 4 event on rusfertide that they judged unrelated to treatment. They reported no deaths and did not test for a safety difference.");
rusfertide("serious", "adverse-event",
  "Serious adverse events occurred in 5 of 145 people on rusfertide and 7 of 146 on placebo during blinded treatment.",
  "These counts include events regardless of whether the study drug caused them.");
rusfertide("subgroups", "objective-response",
  "The authors reported a consistent improvement in response with rusfertide whether or not people also received treatment to reduce blood cell counts.",
  "The subgroup rates do not establish equal benefit. The report gives no interaction test for this comparison.",
  "randomized-subgroup");

const ascembl = report(myeloid, cml.ascembl, "cml-ascembl-");
ascembl("pfs", "progression-free-survival",
  "Two years after randomisation, an estimated 94.4% on asciminib and 91.1% on bosutinib were alive without progression.",
  "Progression meant entering accelerated or blast phase. The rates alone cannot establish superiority.");
ascembl("subgroups", "objective-response",
  "The authors described higher major molecular response rates with asciminib across groups defined by why patients stopped their previous inhibitor.",
  "The report gives no interaction test to establish whether the size of the benefit differed between resistance and intolerance.",
  "randomized-subgroup");
ascembl("severe", "adverse-event",
  "In ASCEMBL for chronic-phase CML after multiple kinase inhibitors, grade 3 or worse adverse events occurred in 93 of 156 on asciminib and 52 of 76 on bosutinib by the end of study treatment.",
  "Exposure was longer with asciminib, so the time at risk differed.",
  "rate-description", undefined, "40334072-severe");
ascembl("adjustment", "adverse-event",
  "Adverse events led to a dose change or interruption in 42.3% on asciminib and 64.5% on bosutinib.");
ascembl("deaths", "adverse-event",
  "During the study, 3.2% of patients who received asciminib and 2.6% who received bosutinib died.",
  "These crude proportions include deaths after treatment stopped. They do not measure deaths caused by treatment.");

const mutation = report(myeloid, cml.asciminib, "cml-asciminib-t315i-");
mutation("severe", "adverse-event",
  "In the single-arm study of asciminib for T315I, 60.4% had a grade 3 or higher adverse event.",
  "This group received a higher dose than the first-line study. The rate applies to this previously treated group.");
mutation("stop", "treatment-discontinuation",
  "Adverse events led 10.4% of participants to leave the asciminib study.",
  "Deaths during infection were included. The report does not attribute every event to asciminib.");
mutation("aoe", "adverse-event",
  "In the study of asciminib for T315I, 8.3% experienced an arterial blockage.",
  "All affected participants had cardiovascular risk factors at entry. The study had no comparison group.");
mutation("efs", "event-free-survival",
  "The estimated event-free survival rate at week 96 was 87% in the asciminib study for T315I.",
  "Events included stopping because of side effects, progression on treatment and death on treatment. The report does not specify the time origin.");

const venetoclax = report(waldenstrom, { ...wm.venetoclax, population: { ...relapsed, wmMyd88: ["l265p"] } }, "wm-venetoclax-");
venetoclax("os", "overall-survival",
  "In the single-arm venetoclax study by Castillo and colleagues (32 evaluable patients with previously treated MYD88 L265P Waldenström macroglobulinaemia, median follow-up 33 months), all 32 patients were alive at cutoff for an estimated 30-month overall survival of 100% (95% CI 89 to 100).",
  "This uncontrolled study combined people with and without prior BTK inhibition. It cannot establish a survival benefit. The report does not specify the time origin.");
venetoclax("pfs", "progression-free-survival",
  "Median progression-free survival with venetoclax was 30 months after a median follow-up of 33 months.",
  "The study combined people with and without prior BTK inhibition. It did not define the starting point for this estimate.");
venetoclax("neutropenia-g4", "adverse-event",
  "The venetoclax study reported 6 cases of grade 4 neutropenia.",
  "The paper does not clearly identify the safety denominator, so this is a count.");
venetoclax("febrile-g4", "adverse-event",
  "The venetoclax study reported one case of grade 4 neutropenia with fever.",
  "The safety report gives counts without a clear denominator for this event.");
