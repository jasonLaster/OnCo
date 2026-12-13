import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { paperResults } from "../paper-results";
import { arms as cup } from "./cup-treatment/bindings";
import { first } from "./cup-treatment/situations";
import { arms as all } from "./all-treatment/bindings";
import { arms as lung } from "./nsclc-stage3/bindings";
import { concurrent, low } from "./nsclc-stage3/situations";
import batch from "../paper-results-fulltext-pool81-floor-2026-12.json";

// SHA-256 of live JATS responses. The first two are Europe PMC fullTextXML.
// PACIFIC returned HTTP 500 there. The span verifier's NCBI efetch fallback
// serves the open-access author manuscript. Figure-only estimates are excluded.
// PMC2634671  98f98b9675913c94f50ec638a5c7ee23362c42d975973ed54a200114601b707e
// PMC10927329  4cecb96ed2a03a8acee32870887f2a50efdd84693df13e6dbe983f5677fe137c
// PMC7244187  a9b2e2a8343850a7999e9b11ed3e4ae747acd2c0722112439087f7c6b44d5e0f

const limits = {
  feasible: "The investigators assessed each arm separately against a threshold. The composite required treatment delivery and survival. Five people were excluded after randomisation.",
  delivery: "Progression as well as tolerability could limit treatment delivery. The trial did not formally compare arms.",
  response: "These figures include people without assessable response. The overall response count includes unconfirmed partial responses.",
  assess: "Response was assessable in only part of each arm. Complete response does not measure survival.",
  survival: "The trial assessed each arm separately. Follow-up differed by arm. The report does not identify the bounds around the survival estimates.",
  harm: "The trial was small and treatment exposure differed between arms. It did not test for a difference in toxicity.",
  fatal: "The attribution of the death at home is uncertain. Progression and infection may both have contributed to the death at home.",
  risk: "The Cox analysis reports neither effect sizes nor intervals. A non-significant result in this small study cannot rule out a prognostic association.",
  early: "The update recalls the original primary analysis. Response can include detectable disease below the quantification limit. The evaluable and intention-to-treat populations differ.",
  molecular: "The investigators often lacked samples after transplantation or loss to follow-up. Denominators at these visits are not given.",
  update: "This final analysis includes subsequent treatments chosen by investigators. Median follow-up is not a fixed survival landmark.",
  eoi: "Molecular response was assessed after induction. The text reports P = .018 while the plot in Figure 2A shows P = .016. Neither analysis compares treatment strategies.",
  marker: "Response was measured after treatment began. The comparison is prognostic and does not establish the benefit of changing therapy based on the test.",
  genes: "The genetic subgroups were small. The reported association cannot show that an alternative treatment would change the risk.",
  tki: "Investigators chose further treatment. Patients continuing a kinase inhibitor alone were selected and most had a molecular response.",
  transplant: "Transplantation depended on response and clinical selection. These outcomes cannot establish whether transplant improved survival.",
  trm: "The update gives no denominator beside the overall percentage or definition of transplant-related death. The figures are reported as printed.",
  relapse: "The analysis concerns only patients who relapsed. It cannot estimate relapse risk in carriers of a particular mutation.",
  failures: "There were few relapses. These counts cannot establish the effect of a different central nervous system prophylaxis regimen.",
  fusion: "There were few relapses and the report does not specify the summary statistic for time to recurrence by transcript.",
  mortality: "These deaths occurred in first remission. The authors did not attribute every death to study treatment.",
  switches: "The report names pleural effusion as the most common adverse event but gives no count for that event or severity grades in the main text.",
  cut: "This exploratory update predates the five-year analysis of the same patients. It does not constitute independent evidence.",
  prior: "These estimates come from the original PACIFIC analyses cited in the introduction. They are not new observations from the three-year update.",
  priorSafety: "The introduction recalls the earlier safety analysis in treated patients. Investigators collected no new safety data at this cutoff.",
  subsequent: "Patients could receive more than one type of subsequent treatment. Progression, access and clinical decisions influenced treatment after the trial.",
  timeToNext: "This composite counts death as well as starting another therapy. Access to further treatment and clinical decisions can affect it.",
  tissue: "Testing used archived tissue taken before chemoradiotherapy. Missing samples may affect the subgroup results.",
  expression: "The analysis below one percent was post hoc. The interval includes no effect, and only some patients had evaluable tissue before chemoradiotherapy.",
  unknown: "The authors give only a lower bound on the difference. Missing tissue may select a different population.",
  strata: "The update reports no test of whether benefit differed across these strata. Small or imbalanced subgroups limit comparisons.",
};

const additions: Record<string, SliceAddition> = {
  "cup-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p81-cup-assessable", description: "Huebner trial participants evaluable for tumour response", containedIn: "cup-huebner", n: 79 },
    ],
  },
  "all-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      // Totals below sum the disjoint strata printed in Molecular Responses and Survival.
      { id: "p81-dalba-eoi", description: "D-ALBA patients with molecular response assessed at the end of induction", containedIn: "all-dalba", n: 59, trial: "d-alba" },
      { id: "p81-dalba-two", description: "D-ALBA patients with molecular response assessed after two blinatumomab cycles", containedIn: "all-dalba", n: 55, overlapsWith: ["p81-dalba-eoi"], trial: "d-alba" },
      { id: "p81-dalba-genes", description: "D-ALBA patients classified by IKZF1 deletion status", containedIn: "all-dalba", n: 49, overlapsWith: ["p81-dalba-eoi", "p81-dalba-two"], trial: "d-alba" },
      { id: "p81-dalba-tki", description: "D-ALBA patients continuing a kinase inhibitor without chemotherapy or transplantation", containedIn: "all-dalba", n: 29, overlapsWith: ["p81-dalba-two", "p81-dalba-eoi", "p81-dalba-genes"], trial: "d-alba" },
      { id: "p81-dalba-tki-response", description: "Molecular responders among those continuing a kinase inhibitor alone", containedIn: "p81-dalba-tki", n: 27, trial: "d-alba" },
      { id: "p81-dalba-sct", description: "D-ALBA patients who received an allogeneic transplant", containedIn: "all-dalba", overlapsWith: ["p81-dalba-eoi", "p81-dalba-two", "p81-dalba-genes"], trial: "d-alba" },
      { id: "p81-dalba-first", description: "D-ALBA patients transplanted in first complete haematologic remission", containedIn: "p81-dalba-sct", n: 24, trial: "d-alba" },
      { id: "p81-dalba-persistent", description: "Patients transplanted in first remission without molecular response at the primary endpoint", containedIn: "p81-dalba-first", n: 13, overlapsWith: ["p81-dalba-two"], trial: "d-alba" },
      { id: "p81-dalba-relapse", description: "D-ALBA patients who relapsed", containedIn: "all-dalba", n: 9, overlapsWith: ["p81-dalba-first", "p81-dalba-genes", "p81-dalba-eoi", "p81-dalba-two"], trial: "d-alba" },
      { id: "p81-dalba-second", description: "D-ALBA patients transplanted in second complete haematologic remission", containedIn: ["p81-dalba-relapse", "p81-dalba-sct"], n: 6, trial: "d-alba" },
      { id: "p81-dalba-tested", description: "D-ALBA relapses evaluable for the IKZF1plus signature at diagnosis", containedIn: "p81-dalba-relapse", n: 8, overlapsWith: ["p81-dalba-genes"], trial: "d-alba" },
      { id: "p81-dalba-fusion", description: "D-ALBA patients classified by fusion transcript for the analysis of recurrence", containedIn: "all-dalba", overlapsWith: ["p81-dalba-genes", "p81-dalba-relapse"], trial: "d-alba" },
      { id: "p81-dalba-first-remission", description: "D-ALBA patients who achieved a first complete haematologic remission", containedIn: "all-dalba", overlapsWith: ["p81-dalba-first", "p81-dalba-second", "p81-dalba-tki"], trial: "d-alba" },
      { id: "p81-dalba-tested-2", description: "D-ALBA patients with molecular findings 2 months after the last blinatumomab cycle", containedIn: "all-dalba", overlapsWith: ["p81-dalba-two"], trial: "d-alba" },
      { id: "p81-dalba-tested-4", description: "D-ALBA patients with molecular findings 4 months after the last blinatumomab cycle", containedIn: "all-dalba", overlapsWith: ["p81-dalba-two", "p81-dalba-tested-2"], trial: "d-alba" },
      { id: "p81-dalba-tested-6", description: "D-ALBA patients with molecular findings 6 months after the last blinatumomab cycle", containedIn: "all-dalba", overlapsWith: ["p81-dalba-two", "p81-dalba-tested-2", "p81-dalba-tested-4"], trial: "d-alba" },
      { id: "p81-dalba-tested-8", description: "D-ALBA patients with molecular findings 8 months after the last blinatumomab cycle", containedIn: "all-dalba", overlapsWith: ["p81-dalba-two", "p81-dalba-tested-2", "p81-dalba-tested-4", "p81-dalba-tested-6"], trial: "d-alba" },
      { id: "p81-dalba-tested-10", description: "D-ALBA patients with molecular findings 10 months after the last blinatumomab cycle", containedIn: "all-dalba", overlapsWith: ["p81-dalba-two", "p81-dalba-tested-2", "p81-dalba-tested-4", "p81-dalba-tested-6", "p81-dalba-tested-8"], trial: "d-alba" },
      { id: "p81-dalba-tested-12", description: "D-ALBA patients with molecular findings 12 months after the last blinatumomab cycle", containedIn: "all-dalba", overlapsWith: ["p81-dalba-two", "p81-dalba-tested-2", "p81-dalba-tested-4", "p81-dalba-tested-6", "p81-dalba-tested-8", "p81-dalba-tested-10"], trial: "d-alba" },
    ],
  },
  "nsclc-stage3": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p81-pacific-unknown", description: "PACIFIC participants with unknown tumour PD-L1 status", trial: "pacific", containedIn: "wave9h-pacific-itt" },
    ],
  },
};

type Design = {
  slice: string;
  population: Situation;
} & Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;

const pooled = { intervention: [], comparator: [], comparatorKind: "none" as const };
const pacific = { slice: "nsclc-stage3", population: concurrent, ...lung.pacific, comparatorKind: "placebo" as const };
const designs = {
  cup: { slice: "cup-treatment", population: first, intervention: cup.pc, comparator: cup.gv, comparatorKind: "active" },
  risk: { slice: "cup-treatment", population: first, ...pooled },
  pooled: { slice: "cup-treatment", population: first, ...pooled },
  dalba: { slice: "all-treatment", ...all.dalba },
  pacific,
  low: { ...pacific, population: low },
  pacificPooled: { slice: "nsclc-stage3", population: concurrent, ...pooled },
} satisfies Record<string, Design>;

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p81-cup-practical", "cup", "treatment-received", "feasible", "The proportion meeting the trial’s treatment delivery and survival criteria was 52.4% with carboplatin and paclitaxel and 42.2% with gemcitabine and vinorelbine."],
  ["p81-cup-two", "cup", "treatment-received", "delivery", "The proportion receiving at least two cycles was 92.9% with carboplatin and paclitaxel and 75.6% with gemcitabine and vinorelbine."],
  ["p81-cup-delay", "cup", "treatment-received", "delivery", "The proportion meeting the one-week delay criterion was 88.1% with carboplatin and paclitaxel and 75.6% with gemcitabine and vinorelbine."],
  ["p81-cup-eight", "cup", "overall-survival", "feasible", "The proportion surviving at least eight months was 59.5% with carboplatin and paclitaxel and 44.4% with gemcitabine and vinorelbine."],
  ["p81-cup-response", "cup", "objective-response", "response", "Overall response was 23.8% with carboplatin and paclitaxel and 20% with gemcitabine and vinorelbine."],
  ["p81-cup-partial", "cup", "objective-response", "response", "The partial response rate excluding unconfirmed cases was 14.3% with carboplatin and paclitaxel and 8.9% with gemcitabine and vinorelbine."],
  ["p81-cup-unconfirmed", "cup", "objective-response", "response", "Unconfirmed partial response was 9.5% with carboplatin and paclitaxel and 11.1% with gemcitabine and vinorelbine."],
  ["p81-cup-stable", "cup", "clinical-progression", "response", "The proportion with stable disease was 40.5% with carboplatin and paclitaxel and 33.3% with gemcitabine and vinorelbine."],
  ["p81-cup-progress", "cup", "clinical-progression", "response", "The proportion with progression was 26.2% with carboplatin and paclitaxel and 37.8% with gemcitabine and vinorelbine."],
  ["p81-cup-missing", "cup", "objective-response", "response", "The proportion without an assessable response was 9.5% with carboplatin and paclitaxel and 8.9% with gemcitabine and vinorelbine."],
  ["p81-cup-complete", "cup", "complete-response", "assess", "Neither regimen produced a complete response among the patients evaluable for response."],
  ["p81-cup-benefit", "cup", "objective-response", "response", "The proportion with response or stable disease was 64.3% with carboplatin and paclitaxel and 53.3% with gemcitabine and vinorelbine."],
  ["p81-cup-pfs", "cup", "progression-free-survival", "survival", "Median progression-free survival was 6.1 months with carboplatin and paclitaxel and 3.2 months with gemcitabine and vinorelbine."],
  ["p81-cup-os", "cup", "overall-survival", "survival", "Median overall survival was 11 months with carboplatin and paclitaxel and 7 months with gemcitabine and vinorelbine."],
  ["p81-cup-os-year", "cup", "overall-survival", "survival", "One-year overall survival was 38% with carboplatin and paclitaxel and 29% with gemcitabine and vinorelbine."],
  ["p81-cup-cycles-median", "cup", "treatment-received", "delivery", "The median number of cycles was 5.5 with carboplatin and paclitaxel and 3 with gemcitabine and vinorelbine."],
  ["p81-cup-cycles-mean", "cup", "treatment-received", "delivery", "The mean number of cycles was 4.3 with carboplatin and paclitaxel and 3.6 with gemcitabine and vinorelbine."],
  ["p81-cup-completion", "cup", "treatment-received", "delivery", "All six cycles were delivered to 21 people with carboplatin and paclitaxel and 15 with gemcitabine and vinorelbine."],
  ["p81-cup-neutropenia-any", "cup", "adverse-event", "harm", "The rate of neutropenia was 33.3% with carboplatin and paclitaxel and 55.6% with gemcitabine and vinorelbine."],
  ["p81-cup-neutropenia-3", "cup", "adverse-event", "harm", "The rate of grade 3 neutropenia was 14.3% with carboplatin and paclitaxel and 20.0% with gemcitabine and vinorelbine."],
  ["p81-cup-neutropenia-4", "cup", "adverse-event", "harm", "The rate of grade 4 neutropenia was 7.1% with carboplatin and paclitaxel and 4.4% with gemcitabine and vinorelbine."],
  ["p81-cup-thrombocytopenia-any", "cup", "adverse-event", "harm", "The rate of thrombocytopenia was 23.8% with carboplatin and paclitaxel and 31.1% with gemcitabine and vinorelbine."],
  ["p81-cup-thrombocytopenia-3", "cup", "adverse-event", "harm", "The rate of grade 3 thrombocytopenia was 7.1% with carboplatin and paclitaxel and 6.7% with gemcitabine and vinorelbine."],
  ["p81-cup-thrombocytopenia-4", "cup", "adverse-event", "harm", "The rate of grade 4 thrombocytopenia was 4.8% with carboplatin and paclitaxel and 6.7% with gemcitabine and vinorelbine."],
  ["p81-cup-infection-any", "cup", "adverse-event", "harm", "The rate of fever or infection of any grade was 26.2% with carboplatin and paclitaxel and 46.7% with gemcitabine and vinorelbine."],
  ["p81-cup-infection-3", "cup", "adverse-event", "harm", "The rate of grade 3 fever or infection was 2.4% with carboplatin and paclitaxel and 8.9% with gemcitabine and vinorelbine."],
  ["p81-cup-infection-4", "cup", "adverse-event", "harm", "The rate of grade 4 fever or infection was 2.4% with carboplatin and paclitaxel and 2.2% with gemcitabine and vinorelbine."],
  ["p81-cup-alopecia-any", "cup", "adverse-event", "harm", "The rate of alopecia was 73.8% with carboplatin and paclitaxel and 22.2% with gemcitabine and vinorelbine."],
  ["p81-cup-alopecia-3", "cup", "adverse-event", "harm", "The rate of grade 3 alopecia was 16.7% with carboplatin and paclitaxel and 2.2% with gemcitabine and vinorelbine."],
  ["p81-cup-alopecia-4", "cup", "adverse-event", "harm", "The rate of grade 4 alopecia was 2.4% with carboplatin and paclitaxel and 0% with gemcitabine and vinorelbine."],
  ["p81-cup-neurotoxicity-any", "cup", "adverse-event", "harm", "The rate of neurotoxicity was 38.1% with carboplatin and paclitaxel and 44.4% with gemcitabine and vinorelbine."],
  ["p81-cup-neurotoxicity-3", "cup", "adverse-event", "harm", "The rate of grade 3 neurotoxicity was 2.4% with carboplatin and paclitaxel and 4.4% with gemcitabine and vinorelbine."],
  ["p81-cup-neurotoxicity-4", "cup", "adverse-event", "harm", "The rate of grade 4 neurotoxicity was 0% with carboplatin and paclitaxel and 2.2% with gemcitabine and vinorelbine."],
  ["p81-cup-nausea-any", "cup", "adverse-event", "harm", "The rate of nausea was 52.4% with carboplatin and paclitaxel and 62.2% with gemcitabine and vinorelbine."],
  ["p81-cup-nausea-3", "cup", "adverse-event", "harm", "The rate of grade 3 nausea was 0% with carboplatin and paclitaxel and 11.1% with gemcitabine and vinorelbine."],
  ["p81-cup-nausea-4", "cup", "adverse-event", "harm", "The rate of grade 4 nausea was 0% with carboplatin and paclitaxel and 0% with gemcitabine and vinorelbine."],
  ["p81-cup-vomiting-any", "cup", "adverse-event", "harm", "The rate of vomiting was 23.8% with carboplatin and paclitaxel and 31.1% with gemcitabine and vinorelbine."],
  ["p81-cup-vomiting-3", "cup", "adverse-event", "harm", "The rate of grade 3 vomiting was 0% with carboplatin and paclitaxel and 0% with gemcitabine and vinorelbine."],
  ["p81-cup-vomiting-4", "cup", "adverse-event", "harm", "The rate of grade 4 vomiting was 0% with carboplatin and paclitaxel and 2.2% with gemcitabine and vinorelbine."],
  ["p81-cup-anorexia-any", "cup", "adverse-event", "harm", "The rate of anorexia was 23.8% with carboplatin and paclitaxel and 37.8% with gemcitabine and vinorelbine."],
  ["p81-cup-anorexia-3", "cup", "adverse-event", "harm", "The rate of grade 3 anorexia was 9.5% with carboplatin and paclitaxel and 15.6% with gemcitabine and vinorelbine."],
  ["p81-cup-anorexia-4", "cup", "adverse-event", "harm", "The rate of grade 4 anorexia was 0% with carboplatin and paclitaxel and 0% with gemcitabine and vinorelbine."],
  ["p81-cup-hypersensitivity-any", "cup", "adverse-event", "harm", "The rate of hypersensitivity was 11.9% with carboplatin and paclitaxel and 0% with gemcitabine and vinorelbine."],
  ["p81-cup-hypersensitivity-3", "cup", "adverse-event", "harm", "The rate of grade 3 hypersensitivity was 9.5% with carboplatin and paclitaxel and 0% with gemcitabine and vinorelbine."],
  ["p81-cup-hypersensitivity-4", "cup", "adverse-event", "harm", "The rate of grade 4 hypersensitivity was 2.4% with carboplatin and paclitaxel and 0% with gemcitabine and vinorelbine."],
  ["p81-cup-deaths", "pooled", "adverse-event", "fatal", "The authors attributed three deaths to toxicity. They describe liver failure and neutropenic sepsis with gemcitabine and vinorelbine and a death at home with carboplatin and paclitaxel."],
  ["p81-cup-withdrawal", "pooled", "treatment-discontinuation", "harm", "Three patients withdrew because of hypersensitivity. The report does not break down withdrawals by arm."],
  ["p81-cup-risk-ecog", "risk", "overall-survival", "risk", "The study found no significant association between ECOG performance status and survival."],
  ["p81-cup-risk-ldh", "risk", "overall-survival", "risk", "The study found no significant association between elevated LDH and survival."],
  ["p81-cup-risk-sites", "risk", "overall-survival", "risk", "The study found no significant association between the number of involved sites and survival."],
  ["p81-cup-risk-liver", "risk", "overall-survival", "risk", "The study found no significant association between liver involvement and survival."],
  ["p81-dalba-initial", "dalba", "mrd-negativity", "early", "The original D-ALBA report recorded molecular response after two blinatumomab cycles in 60% of evaluable patients."],
  ["p81-dalba-initial-itt", "dalba", "mrd-negativity", "early", "The original D-ALBA report recorded molecular response after two blinatumomab cycles in 52% of the intention-to-treat population."],
  ["p81-dalba-molecular-2", "dalba", "mrd-negativity", "molecular", "Among those assessed 2 months after the last blinatumomab cycle, 75% had a molecular response."],
  ["p81-dalba-molecular-4", "dalba", "mrd-negativity", "molecular", "Among those assessed 4 months after the last blinatumomab cycle, 77% had a molecular response."],
  ["p81-dalba-molecular-6", "dalba", "mrd-negativity", "molecular", "Among those assessed 6 months after the last blinatumomab cycle, 70.1% had a molecular response."],
  ["p81-dalba-molecular-8", "dalba", "mrd-negativity", "molecular", "Among those assessed 8 months after the last blinatumomab cycle, 85% had a molecular response."],
  ["p81-dalba-molecular-10", "dalba", "mrd-negativity", "molecular", "Among those assessed 10 months after the last blinatumomab cycle, 90% had a molecular response."],
  ["p81-dalba-molecular-12", "dalba", "mrd-negativity", "molecular", "Among those assessed 12 months after the last blinatumomab cycle, 93% had a molecular response."],
  ["p81-dalba-dfs", "dalba", "disease-free-survival", "update", "At a median follow-up of 53 months, D-ALBA investigators estimated disease-free survival at 75.8%."],
  ["p81-dalba-os", "dalba", "overall-survival", "update", "At a median follow-up of 53 months, D-ALBA investigators estimated overall survival at 80.7%."],
  ["p81-dalba-efs", "dalba", "event-free-survival", "update", "At a median follow-up of 53 months, D-ALBA investigators estimated event-free survival at 74.6%."],
  ["p81-dalba-eoi-dfs", "dalba", "disease-free-survival", "eoi", "Disease-free survival was 100% in molecular responders and 68.6% in nonresponders classified at the end of induction."],
  ["p81-dalba-two-dfs", "dalba", "disease-free-survival", "marker", "Disease-free survival was 82.9% in molecular responders and 75.7% in nonresponders classified after two blinatumomab cycles."],
  ["p81-dalba-two-os", "dalba", "overall-survival", "marker", "Overall survival was 89.4% in molecular responders and 84.2% in nonresponders classified after two blinatumomab cycles."],
  ["p81-dalba-genes-dfs", "dalba", "disease-free-survival", "genes", "Disease-free survival was 45.5% with IKZF1plus, 82.3% without an IKZF1 deletion and 74% with an isolated IKZF1 deletion."],
  ["p81-dalba-tki-only", "dalba", "treatment-received", "tki", "Twenty-nine patients continued a kinase inhibitor without chemotherapy or transplant."],
  ["p81-dalba-tki-molecular", "dalba", "mrd-negativity", "tki", "Among those continuing a kinase inhibitor alone, 27 of 29 had a molecular response after dasatinib and blinatumomab."],
  ["p81-dalba-tki-early", "dalba", "mrd-negativity", "tki", "Among the molecular responders continuing a kinase inhibitor alone, 20 responded after two blinatumomab cycles."],
  ["p81-dalba-tki-later", "dalba", "mrd-negativity", "tki", "Among the molecular responders continuing a kinase inhibitor alone, 7 responded after further blinatumomab cycles."],
  ["p81-dalba-tki-chr", "dalba", "complete-response", "tki", "Among those continuing a kinase inhibitor alone, 28 of 29 remained in complete haematologic remission at a median follow-up of 48 months."],
  ["p81-dalba-transplant-first", "dalba", "treatment-received", "transplant", "Twenty-four patients underwent transplantation in first remission."],
  ["p81-dalba-first-mrd", "dalba", "mrd-negativity", "transplant", "Of 24 people transplanted in first remission, 13 lacked molecular response at the primary endpoint."],
  ["p81-dalba-conversion", "dalba", "mrd-negativity", "transplant", "Of the nonresponders transplanted in first remission, two became molecularly negative after further blinatumomab."],
  ["p81-dalba-first-relapse", "dalba", "clinical-progression", "transplant", "One patient relapsed a month after transplant in first remission."],
  ["p81-dalba-first-death", "dalba", "adverse-event", "transplant", "Three patients transplanted in first remission died of complications."],
  ["p81-dalba-first-alive", "dalba", "complete-response", "transplant", "Of 24 patients transplanted in first remission, 20 were alive in complete haematologic remission at a median follow-up of 49 months."],
  ["p81-dalba-transplant-second", "dalba", "treatment-received", "transplant", "Six patients underwent transplantation in second remission."],
  ["p81-dalba-second-death", "dalba", "overall-survival", "transplant", "Three of six patients transplanted in second remission died."],
  ["p81-dalba-second-alive", "dalba", "complete-response", "transplant", "Three transplant recipients were alive in second remission at 30, 40 and 52 months, respectively, from that remission."],
  ["p81-dalba-trm-first", "dalba", "adverse-event", "trm", "The investigators reported transplant-related mortality of 12.5% in patients transplanted in first remission."],
  ["p81-dalba-trm-overall", "dalba", "adverse-event", "trm", "The investigators reported transplant-related mortality of 13.7% overall among transplant recipients."],
  ["p81-dalba-relapse-all", "dalba", "clinical-progression", "failures", "D-ALBA investigators recorded 9 relapses."],
  ["p81-dalba-relapse-blood", "dalba", "clinical-progression", "failures", "D-ALBA investigators recorded 4 haematologic relapses."],
  ["p81-dalba-relapse-cns", "dalba", "cns-recurrence", "failures", "D-ALBA investigators recorded 4 relapses involving the central nervous system."],
  ["p81-dalba-relapse-nodal", "dalba", "clinical-progression", "failures", "D-ALBA investigators recorded one nodal relapse."],
  ["p81-dalba-recurrence", "dalba", "time-to-recurrence", "relapse", "Among patients who relapsed, median time from complete haematologic remission to relapse was 4.4 months."],
  ["p81-dalba-salvage", "dalba", "overall-survival", "relapse", "Three patients were alive after salvage therapy and transplantation."],
  ["p81-dalba-ikzf", "dalba", "clinical-progression", "relapse", "Four of eight evaluable patients who relapsed had IKZF1plus at diagnosis."],
  ["p81-dalba-mutation-abl", "dalba", "clinical-progression", "relapse", "Among patients who relapsed, 7 had an ABL1 mutation."],
  ["p81-dalba-mutation-t315i", "dalba", "clinical-progression", "relapse", "Among patients who relapsed, six had the mutation listed as T315I in the table."],
  ["p81-dalba-mutation-e255k", "dalba", "clinical-progression", "relapse", "Among patients who relapsed, one had E255K."],
  ["p81-dalba-mutation-both", "dalba", "clinical-progression", "relapse", "Among patients who relapsed, 4 had both IKZF1plus and T315I."],
  ["p81-dalba-fusion-rate", "dalba", "clinical-progression", "fusion", "Relapse was reported in 14.6% of p190 cases and 13.6% of p210 cases."],
  ["p81-dalba-fusion-time", "dalba", "time-to-recurrence", "fusion", "Among patients who relapsed, the reported times to recurrence were 3.9 months for p190 and 24.3 months for p210."],
  ["p81-dalba-deaths-all", "dalba", "overall-survival", "mortality", "The report lists five deaths among patients in first remission."],
  ["p81-dalba-deaths-pneumonia", "dalba", "adverse-event", "mortality", "The report lists one death with pneumonia during induction among patients in first remission."],
  ["p81-dalba-deaths-endocarditis", "dalba", "adverse-event", "mortality", "The report lists one death with endocarditis among patients in first remission."],
  ["p81-dalba-deaths-sct", "dalba", "adverse-event", "mortality", "The report lists three deaths after transplant among patients in first remission."],
  ["p81-dalba-switch", "dalba", "treatment-discontinuation", "switches", "Six patients required a switch to another kinase inhibitor. Pleural effusion was the most common adverse event."],
  ["p81-pacific-earlier-pfs", "pacific", "progression-free-survival", "prior", "The initial PACIFIC analysis cited in the update gave a hazard ratio of 0.52 for progression-free survival with durvalumab versus placebo."],
  ["p81-pacific-earlier-os", "pacific", "overall-survival", "prior", "The initial PACIFIC analysis cited in the update gave a hazard ratio of 0.68 for overall survival with durvalumab versus placebo."],
  ["p81-pacific-immune", "pacific", "adverse-event", "priorSafety", "Immune-mediated adverse events occurred in 24.2% with durvalumab and 8.1% with placebo in the earlier safety analysis."],
  ["p81-pacific-severe", "pacific", "adverse-event", "priorSafety", "Grade 3 or 4 immune-mediated adverse events occurred in 3.4% with durvalumab and 2.6% with placebo in the earlier safety analysis."],
  ["p81-pacific-deaths", "pacific", "overall-survival", "cut", "At the three-year update, 44.1% assigned durvalumab and 56.5% assigned placebo had died."],
  ["p81-pacific-os", "pacific", "overall-survival", "cut", "At the three-year update, the hazard ratio for death with durvalumab versus placebo was 0.69 (95% CI 0.55 to 0.86)."],
  ["p81-pacific-median", "pacific", "overall-survival", "cut", "Median overall survival had not been reached with durvalumab and was 29.1 months with placebo."],
  ["p81-pacific-os-12", "pacific", "overall-survival", "cut", "Estimated overall survival at 12 months was 83.1% with durvalumab and 74.6% with placebo."],
  ["p81-pacific-os-24", "pacific", "overall-survival", "cut", "Estimated overall survival at 24 months was 66.3% with durvalumab and 55.3% with placebo."],
  ["p81-pacific-os-36", "pacific", "overall-survival", "cut", "Estimated overall survival at 36 months was 57% with durvalumab and 43.5% with placebo."],
  ["p81-pacific-next-1", "pacific", "treatment-received", "timeToNext", "Time to first subsequent therapy or death had a hazard ratio of 0.58 with durvalumab versus placebo (95% CI 0.47 to 0.71)."],
  ["p81-pacific-next-2", "pacific", "treatment-received", "timeToNext", "Time to second subsequent therapy or death had a hazard ratio of 0.61 with durvalumab versus placebo (95% CI 0.49 to 0.75)."],
  ["p81-pacific-after-any", "pacific", "treatment-received", "subsequent", "After study treatment, 206 assigned durvalumab and 137 assigned placebo received any anticancer therapy."],
  ["p81-pacific-after-rt", "pacific", "treatment-received", "subsequent", "After study treatment, 89 assigned durvalumab and 60 assigned placebo received radiotherapy."],
  ["p81-pacific-after-immunotherapy", "pacific", "treatment-received", "subsequent", "After study treatment, 46 assigned durvalumab and 63 assigned placebo received immunotherapy."],
  ["p81-pacific-after-cytotoxic", "pacific", "treatment-received", "subsequent", "After study treatment, 138 assigned durvalumab and 81 assigned placebo received cytotoxic chemotherapy."],
  ["p81-pacific-after-systemic", "pacific", "treatment-received", "subsequent", "After study treatment, 50 assigned durvalumab and 34 assigned placebo received other systemic therapy."],
  ["p81-pacific-after-other", "pacific", "treatment-received", "subsequent", "After study treatment, the investigators recorded another type of therapy for one patient assigned durvalumab and none assigned placebo."],
  ["p81-pacific-after-nivolumab", "pacific", "treatment-received", "subsequent", "After study treatment, 33 assigned durvalumab and 52 assigned placebo received nivolumab."],
  ["p81-pacific-after-pembrolizumab", "pacific", "treatment-received", "subsequent", "After study treatment, 10 assigned durvalumab and 8 assigned placebo received pembrolizumab."],
  ["p81-pacific-low", "low", "overall-survival", "expression", "In the subgroup with tumour PD-L1 below 1%, the hazard ratio for death with durvalumab versus placebo at this update was 1.14 (95% CI 0.71 to 1.84)."],
  ["p81-pacific-low-initial", "low", "overall-survival", "expression", "In the subgroup with tumour PD-L1 below 1%, the hazard ratio for death with durvalumab versus placebo at the initial analysis was 1.36 (95% CI 0.79 to 2.34)."],
  ["p81-pacific-unknown", "pacific", "overall-survival", "unknown", "For unknown PD-L1 status, the authors describe median overall survival as more than 20 months longer with durvalumab than placebo."],
  ["p81-pacific-by-stage", "pacific", "overall-survival", "strata", "PACIFIC investigators described overall survival as favouring durvalumab across most subgroups, including those defined by stage."],
  ["p81-pacific-by-histology", "pacific", "overall-survival", "strata", "PACIFIC investigators described overall survival as favouring durvalumab across most subgroups, including those defined by histology."],
  ["p81-pacific-by-smoking", "pacific", "overall-survival", "strata", "PACIFIC investigators described overall survival as favouring durvalumab across most subgroups, including those defined by smoking history."],
  ["p81-pacific-deaths-pooled", "pacificPooled", "overall-survival", "cut", "By the updated analysis, 48.2% of patients in the two groups combined had died."],
  ["p81-pacific-new-deaths", "pacificPooled", "overall-survival", "cut", "The update recorded 45 additional deaths across both groups since the primary analysis."],
  ["p81-pacific-tissue", "pacificPooled", "overall-survival", "tissue", "Only 63% of participants could be evaluated for tumour PD-L1."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 81 result " + result);
  const { slice, population, comparatorKind, ...arms }: Design = designs[route];
  const extra = additions[slice];
  const single = comparatorKind === "none";
  const safety = r.endpointType === "safety";
  const association = r.groupBasis === "measured-characteristic";
  // The CUP trial evaluated each arm against its own feasibility threshold.
  // Its descriptive arm rates are not tests of comparative efficacy.
  const randomized = (route === "pacific" || route === "low") &&
    (r.kind === "relative-effect" || r.kind === "landmark-rate" || r.kind === "median-time-to-event");
  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "post-hoc") applicability.analysis = limit;
  if (randomized && r.kind === "relative-effect" && r.confidenceInterval &&
      r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) applicability.imprecise = limit;

  const claim = result + "-claim";
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...arms });
  extra.claims.push({
    id: claim, statement, situation: population, ...arms, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : randomized ? "effect" : association ? "prognosis" : "rate",
    evidence: [{
      result, direction: "supports", applicability,
      inference: randomized ? (r.subgroup ? "randomized-subgroup" : "randomized-comparison")
        : association ? "prognostic-association" : route === "dalba" ? "single-arm" : "rate-description",
    }],
  });
  extra.defeaters.push({
    id: result + (single ? "-no-control" : "-limit"), target: { claim }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This analysis has no concurrent treatment control. " + limit : limit,
  });
}

export function appendPool81(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
