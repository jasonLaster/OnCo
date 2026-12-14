import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool149-heme-2026-12.json";
import { first } from "./cll-treatment/situations";
import { arms as lymphoma } from "./indolent-mantle-lymphoma/bindings";
import { flFirst } from "./indolent-mantle-lymphoma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as mpn } from "./mpn-treatment/bindings";
import { comfort1 } from "./mpn-treatment/situations";
import { relapse } from "./myeloma-treatment/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. The COMFORT-I registry
// (NCT00952289) confirms the survival clock starts at randomisation.
// PMC4822164 16fe7da80b651a1bbbe2701d563852dce2a8dfc1b3d8f1881f22f4e4baa6a27e
// PMC11003525 add1e63ffde288a35bdff9e0ab0b8283338a5ec961091a5c3efd339525df04b6
// PMC12904224 e7d504cc0c71ccecf7d4ef5ec6380ed94182207b85683d0acf527d588e9ceed5
// PMC12794717 f90aee4af198b50b145fd39200c7ffbc3f1efd01d9d78eaf00c0503e8709cf20

const limits = {
  spleen: "Very few placebo recipients met the threshold, leaving a wide interval around the odds ratio. Spleen shrinkage alone cannot establish longer survival.",
  symptoms: "Patients who stopped or switched treatment before the assessment counted as nonresponders. The score excludes inactivity.",
  early: "Few deaths had occurred and the interval includes no effect. The later survival estimate in the abstract follows the same participants for longer. Placebo recipients could switch to ruxolitinib.",
  jak: "This post hoc test concerns mean change. It cannot establish equal effects by mutation status or predict who will reach a response threshold.",
  labs: "The table counts the worst laboratory grade during the study even when already present at baseline. Placebo exposure was shorter because of crossover and discontinuation.",
  interim: "This was the first interim analysis. The interval includes no effect and the superiority threshold was missed. The study could not establish equivalence.",
  local: "Investigators reassessed the same participants as the independent committee. The interim interval includes both benefit and harm.",
  relOs: "Overall survival was immature. The interval for the hazard ratio includes both benefit and harm. Similar early survival estimates cannot establish equivalence.",
  regimen: "Investigators selected the chemotherapy regimen. This post hoc analysis gives no interaction test and cannot establish equal effects across regimens.",
  relSafe: "These rates include only people who started therapy. Similar totals can conceal different risks of severe skin reactions and neutropenia.",
  relFatal: "These were deaths during the treatment period. The investigators attributed only one death in each group to trial treatment.",
  brPfs: "The trial excluded people with a known deletion of the chromosome arm that carries TP53. It compared continuous pirtobrutinib with fixed-duration chemoimmunotherapy and cannot establish superiority over other targeted drugs.",
  brLocal: "Investigators knew the treatment assignment. This secondary analysis overlaps the primary independent review.",
  ighv: "The subgroup estimates came from separate unstratified models. Their direction alone cannot show that IGHV status changes the benefit.",
  brOs: "Only 3 deaths with pirtobrutinib and 10 with chemoimmunotherapy had occurred. The nominal P value exceeded the prespecified interim boundary. Crossover after progression also complicates the survival comparison.",
  brResponse: "This secondary comparison used nominal significance testing. Response alone cannot establish longer survival.",
  brSafe: "Safety follow-up excluded crossover. Median treatment duration was much longer with pirtobrutinib, so crude percentages reflect different times at risk.",
  canPfs: "The primary comparison missed its significance threshold. More patients on pomalidomide started another therapy before confirmed progression, which may have biased the estimate.",
  canOs: "The final interval includes benefit and harm. The trial enrolled only people whose myeloma carried the translocation joining chromosomes eleven and fourteen, after at least two previous lines of therapy.",
  efs: "This post hoc definition includes a decision to start another treatment in an open-label trial. It cannot replace the prespecified progression endpoint.",
  canResponse: "The higher response rate did not establish improved progression-free survival. The trial required central confirmation of the translocation joining chromosomes eleven and fourteen.",
  canSafe: "The safety population excluded people who never started treatment. The grade distribution alone obscures the fatal infections reported with venetoclax.",
  fatal: "These deaths occurred within the trial safety window. Timing alone cannot establish that the study drug caused a death.",
  canStop: "Stopping the assigned drug captures only some harms. The authors separately report reasons for stopping and events that led to stopping, with different percentages for venetoclax.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};

const designs = {
  comfort: { slice: "mpn-treatment", population: comfort1, ...mpn.comfort1, comparatorKind: "placebo" },
  relevance: { slice: "indolent-mantle-lymphoma", population: flFirst, ...lymphoma.relevance },
  bruin: {
    slice: "cll-treatment", population: { ...first, performanceStatus: ["0-1", "2"] },
    intervention: ["pirtobrutinib"], comparator: ["bendamustine", "rituximab"], comparatorKind: "active",
    regimen: "Continuous pirtobrutinib versus six cycles of bendamustine plus rituximab in untreated CLL or SLL without known del(17p)",
  },
  canova: {
    slice: "myeloma-treatment",
    population: { ...relapse, priorMyelomaLines: ["two", "three", "four", "five-or-more"], performanceStatus: ["0-1", "2"] },
    intervention: ["venetoclax", "dexamethasone"], comparator: ["pomalidomide", "dexamethasone"], comparatorKind: "active",
    regimen: "Venetoclax versus pomalidomide with dexamethasone for t(11;14)-positive myeloma",
  },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {
  "mpn-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p149-comfort-treated", trial: "comfort-i", containedIn: "mpn-comfort-1-itt", n: 306, description: "COMFORT-I safety population in Table 2, 155 on ruxolitinib and 151 on placebo." },
    ],
  },
  "indolent-mantle-lymphoma": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "cll-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p149-bruin", trial: "nct05023980", n: 282, description: "BRUIN CLL-313, all randomised participants with untreated CLL or SLL without known del(17p). TP53 mutations were allowed." },
      { id: "p149-bruin-treated", trial: "nct05023980", containedIn: "p149-bruin", n: 272, description: "BRUIN CLL-313, 140 and 132 treated participants by arm, excluding crossover exposure." },
    ],
  },
  "myeloma-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p149-canova", trial: "nct03539744", n: 263, description: "CANOVA, all randomised participants with centrally confirmed t(11;14) and relapsed or refractory myeloma after at least two lines." },
      { id: "p149-canova-treated", trial: "nct03539744", containedIn: "p149-canova", n: 257, description: "CANOVA safety population, 130 and 127 participants who started treatment." },
    ],
  },
};

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p149-comfort-spleen", "comfort", "objective-response", "spleen", "At week 24 the odds ratio for spleen response with ruxolitinib versus placebo was 134.4 (95% CI 18 to 1005)."],
  ["p149-comfort-symptoms", "comfort", "quality-of-life", "symptoms", "The odds ratio for halving the symptom score with ruxolitinib versus placebo was 15.3."],
  ["p149-comfort-os-early", "comfort", "overall-survival", "early", "At the first cutoff the hazard ratio for death with ruxolitinib versus placebo was 0.67 (95% CI 0.30 to 1.50)."],
  ["p149-comfort-spleen-interaction", "comfort", "objective-response", "jak", "The post hoc interaction test for mean change in spleen volume by JAK2V617F status gave P=0.07."],
  ["p149-comfort-symptoms-interaction", "comfort", "quality-of-life", "jak", "The post hoc interaction test for mean change in total symptom score by JAK2V617F status gave P=0.11."],
  ["p149-comfort-anaemia", "comfort", "adverse-event", "labs", "Grade 3 or 4 anaemia occurred in 45.2% with ruxolitinib and 19.2% with placebo."],
  ["p149-comfort-thrombocytopenia", "comfort", "adverse-event", "labs", "Grade 3 or 4 thrombocytopenia occurred in 12.9% with ruxolitinib and 1.3% with placebo."],
  ["p149-comfort-neutropenia", "comfort", "adverse-event", "labs", "Grade 3 or 4 neutropenia occurred in 7.1% with ruxolitinib and 2% with placebo."],
  ["p149-relevance-pfs", "relevance", "progression-free-survival", "interim", "At interim independent review the hazard ratio for progression or death with lenalidomide and rituximab versus rituximab and chemotherapy was 1.10 (95% CI 0.85 to 1.43)."],
  ["p149-relevance-pfs-local", "relevance", "progression-free-survival", "local", "Investigators estimated a hazard ratio for progression or death of 0.94 with lenalidomide and rituximab versus rituximab and chemotherapy."],
  ["p149-relevance-os", "relevance", "overall-survival", "relOs", "The early hazard ratio for death was 1.16 (95% CI 0.72 to 1.86) with lenalidomide and rituximab versus rituximab and chemotherapy."],
  ["p149-relevance-os-3y", "relevance", "overall-survival", "relOs", "Estimated overall survival at 3 years was 94% in each treatment group."],
  ["p149-relevance-regimen", "relevance", "progression-free-survival", "regimen", "The authors described progression-free survival comparisons by chemotherapy regimen as consistent with the overall analysis."],
  ["p149-relevance-severe", "relevance", "adverse-event", "relSafe", "Grade 3 or 4 adverse events occurred in 65% with lenalidomide and rituximab and 68% with rituximab and chemotherapy."],
  ["p149-relevance-fatal", "relevance", "adverse-event", "relFatal", "During treatment, adverse events led to death in 4 patients with lenalidomide and rituximab and 5 with rituximab and chemotherapy."],
  ["p149-bruin-pfs", "bruin", "progression-free-survival", "brPfs", "Independent review found a lower hazard of progression or death with pirtobrutinib than with bendamustine and rituximab (HR 0.199, 95% CI 0.107 to 0.367)."],
  ["p149-bruin-pfs-24m", "bruin", "progression-free-survival", "brPfs", "At 24 months estimated progression-free survival was 93.4% with pirtobrutinib and 70.7% with bendamustine and rituximab."],
  ["p149-bruin-pfs-local", "bruin", "progression-free-survival", "brLocal", "Investigators estimated a hazard ratio of 0.186 for progression or death with pirtobrutinib versus bendamustine and rituximab."],
  ["p149-bruin-ighv", "bruin", "progression-free-survival", "ighv", "The authors reported a progression-free survival benefit with pirtobrutinib in both IGHV groups."],
  ["p149-bruin-os", "bruin", "overall-survival", "brOs", "The interim hazard ratio for death was 0.257 with pirtobrutinib versus bendamustine and rituximab, but the comparison missed its interim significance threshold."],
  ["p149-bruin-response", "bruin", "objective-response", "brResponse", "Independent review found responses in 94.3% with pirtobrutinib and 80.9% with bendamustine and rituximab."],
  ["p149-bruin-severe", "bruin", "adverse-event", "brSafe", "Grade 3 or higher treatment-emergent adverse events occurred in 40% with pirtobrutinib and 67.4% with bendamustine and rituximab."],
  ["p149-bruin-neutropenia", "bruin", "adverse-event", "brSafe", "Grade 3 or higher neutropenia occurred in 7.1% with pirtobrutinib and 34.8% with bendamustine and rituximab."],
  ["p149-canova-pfs", "canova", "progression-free-survival", "canPfs", "With dexamethasone in both groups, the hazard ratio for progression or death was 0.823 (95% CI 0.596 to 1.136) for venetoclax versus pomalidomide."],
  ["p149-canova-median", "canova", "progression-free-survival", "canPfs", "Median progression-free survival was 9.9 months with venetoclax and dexamethasone and 5.8 months with pomalidomide and dexamethasone."],
  ["p149-canova-os", "canova", "overall-survival", "canOs", "With dexamethasone in both groups, the final hazard ratio for death with venetoclax versus pomalidomide was 0.856 (95% CI 0.612 to 1.197)."],
  ["p149-canova-efs", "canova", "event-free-survival", "efs", "When starting another myeloma treatment also counted as an event, the post hoc hazard ratio was 0.651 for venetoclax versus pomalidomide with dexamethasone."],
  ["p149-canova-response", "canova", "objective-response", "canResponse", "Independent review found responses in 62% with venetoclax and dexamethasone and 35% with pomalidomide and dexamethasone."],
  ["p149-canova-severe", "canova", "adverse-event", "canSafe", "Grade 3 or higher treatment-emergent adverse events occurred in 67% with venetoclax and dexamethasone and 83% with pomalidomide and dexamethasone."],
  ["p149-canova-fatal", "canova", "adverse-event", "fatal", "Treatment-emergent deaths occurred in 12% with venetoclax and dexamethasone and 6% with pomalidomide and dexamethasone."],
  ["p149-canova-stop", "canova", "treatment-discontinuation", "canStop", "Treatment-emergent events led to stopping venetoclax in 15% and pomalidomide in 16%."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 149 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  const id = result + "-claim";
  const limit = limits[limitation];
  const safety = r.endpointType === "safety";
  const subgroup = r.kind === "interaction-test" || r.kind === "effect-modification-claim";
  const applicability: Record<string, string> = {};
  if (r.maturity?.final === false) applicability.immature = limit;
  if (r.analysis === "post-hoc") applicability.analysis = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, situation: population, statement, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "rate-description" : subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool149(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
