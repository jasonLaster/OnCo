import type { ClaimInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { id } from "./cohorts";
import * as s from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const imprecise = { imprecise: "The confidence interval includes no difference." };
const interim = { immature: "This was an interim analysis." };
const exploratory = { analysis: "The analysis explored differences by mutation." };
const subgroup = { ...exploratory, subgroup: "These patients are a subset with mutation data. Treat the finding as exploratory." };

function claim(key: string, statement: string, inference: Line["inference"] = "randomized-comparison",
  applicability?: Record<string, string>, companion?: string): ClaimInput {
  const result = id(key);
  const binding = bindings.find(b => b.result === result);
  if (!binding) throw new Error("Missing GIST binding for " + result);
  const { intervention, comparator, endpoint, population } = binding;
  const kind = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety"
    : inference === "single-arm" ? "rate" : "effect";
  const evidence: Line[] = [{ result, direction: "supports", inference, applicability }];
  if (companion) evidence.push({ result: id(companion), direction: "supports", inference,
    overlapNote: "The absolute estimates and hazard ratio describe the same patients and outcome." });
  return { id: result, kind, situation: population, intervention, comparator, outcome: { endpoint }, statement, evidence };
}

const safety = (key: string, statement: string) => claim(key, statement, "rate-description");
const geis = "https://pmc.ncbi.nlm.nih.gov/articles/PMC10467260/";
function practice(key: string, situation: ClaimInput["situation"], statement: string, text: string): ClaimInput {
  return {
    id: id(key), kind: "practice", situation, intervention: ["imatinib"], statement,
    evidence: [{ direction: "supports", inference: "guideline",
      quote: { label: "GEIS clinical practice guideline", url: geis, text, checkedOn: "2026-12-12" } }],
  };
}

export const claims: ClaimInput[] = [
  claim("z9001-rfs", "In resected KIT-positive disease, one year of imatinib improved recurrence-free survival compared with placebo.", "randomized-comparison", interim),
  claim("z9001-os", "Overall survival was similar at this early look.", "randomized-comparison", interim),
  safety("z9001-ae", "Severe events were more frequent on imatinib than on placebo."),
  claim("ssg-rfs", "After surgery for high-risk disease, three years of imatinib improved recurrence-free survival compared with one year."),
  claim("ssg-os", "At ten years, 79% were alive after three years of imatinib compared with 65.3% after one year.",
    "randomized-comparison", undefined, "ssg-os-rates"),
  safety("ssg-stop", "More people stopped imatinib for reasons other than recurrence in the longer treatment group."),
  practice("adjuvant-resistance", { ...s.resected, gistGenotype: ["pdgfra-d842v", "kit-pdgfra-wild-type"] },
    "GEIS excludes PDGFRA D842V and KIT/PDGFRA wild-type tumours from adjuvant imatinib.",
    "However, GIST with the primary PDGFRA D842V mutation and all GIST WT for KIT and PDGFRA are, by definition, insensitive to imatinib and thus adjuvant imatinib is not indicated."),
  claim("imadgist-dfs", "In people who had tolerated three years of adjuvant imatinib, continuing to six years improved disease-free survival over stopping."),
  claim("imadgist-os", "IMADGIST had shown no difference in overall survival at this report."),

  claim("b2222-response", "In B2222, 53.7% had a partial response across the two imatinib dose groups.", "single-arm"),
  claim("eortc-pfs", "The initial European and Australasian report favoured twice-daily imatinib for progression-free survival."),
  safety("eortc-reduce", "Dose reductions were more common with twice-daily imatinib."),
  claim("s0033-pfs", "The North American trial found no significant difference in progression-free survival between the imatinib doses."),
  claim("s0033-os", "Overall survival did not differ significantly by imatinib starting dose in the North American trial."),
  safety("s0033-ae", "Severe toxicity was more common at the higher imatinib dose."),
  claim("meta-pfs", "Pooling both trials showed a small progression-free survival advantage for higher-dose imatinib."),
  claim("meta-os", "The pooled dose trials showed no overall survival advantage for higher-dose imatinib."),
  claim("meta-interaction", "The effect of dose on progression-free survival differed according to whether the tumour carried a KIT exon 9 mutation.", "randomized-comparison", exploratory),
  claim("meta-exon9", "In the KIT exon 9 subgroup, progression-free survival favoured 800 mg of imatinib daily over 400 mg.", "randomized-subgroup", subgroup),
  practice("standard-dose", s.eleven(s.first), "The usual first-line dose of imatinib is 400 mg daily.",
    "Imatinib 400 mg daily is the recommended dose in the first line (I,A)."),
  practice("high-dose", s.nine, "For KIT exon 9 disease, GEIS recommends 400 mg of imatinib twice daily.",
    "Imatinib 400 mg every 12 h is the recommended dose for GIST with KIT exon 9 mutation (II,A)."),
  practice("wild-type", { ...s.first, gistGenotype: ["kit-pdgfra-wild-type"] },
    "The role of first-line imatinib remains uncertain in KIT/PDGFRA wild-type disease.",
    "It is unclear whether imatinib should be the first line in GIST KIT/PDGFRA WT (IV,C)."),

  {
    id: id("d842v-first"), kind: "practice", situation: s.d842v, intervention: ["avapritinib"],
    statement: "For advanced PDGFRA exon 18 D842V disease, GEIS supports avapritinib from the first line.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "GEIS guidance on PDGFRA D842V", url: geis, checkedOn: "2026-12-12",
      text: "Avapritinib 300 mg daily is the only effective treatment available for PDGFRA D842V-mutant GIST and it should be introduced, if possible, as the first line (III,A).",
    } }],
  },
  claim("navigator-response", "At longer follow-up in NAVIGATOR, 51 of 56 people with PDGFRA D842V had an objective response to avapritinib.", "single-arm"),
  claim("navigator-pfs", "Median progression-free survival on avapritinib was 34 months in the mutation-selected group.", "single-arm"),
  claim("navigator-os", "Median overall survival had yet to be reached.", "single-arm",
    { analysis: "Overall survival was exploratory.", immature: "The median had yet to be reached." }),
  claim("navigator-severe", "In the initial safety analysis across mutation groups, 47 of 82 people had severe treatment-related events.", "single-arm"),
  claim("navigator-stop", "In the D842V group, 23% stopped avapritinib because of treatment-related adverse events.", "single-arm"),
  claim("navigator-cognitive", "Cognitive effects of any cause were reported in 57% of the mutation-selected group.", "single-arm"),
  claim("navigator-bleeding", "Intracranial bleeding of any cause was reported in 5% of the mutation-selected group.", "single-arm"),
  claim("voyager-pfs", "In later-line disease without molecular selection, avapritinib did not show superior progression-free survival to regorafenib.", "randomized-comparison", imprecise),
  claim("voyager-os", "The early survival estimates were similar. Follow-up was still short.", "randomized-comparison", interim),
  safety("voyager-ae", "Severe treatment-related events were common with both avapritinib and regorafenib."),

  claim("sunitinib-ttp", "After imatinib failure, median time to tumour progression was 26.6 weeks on sunitinib and 6.4 weeks on placebo in the final analysis.",
    "randomized-comparison", undefined, "sunitinib-median"),
  claim("sunitinib-pfs", "Sunitinib also improved progression-free survival compared with placebo."),
  claim("sunitinib-fatigue", "Severe treatment-related fatigue affected 10% of people assigned to and treated with sunitinib.", "single-arm"),
  claim("sunitinib-os", "With crossover, overall survival by original assignment did not differ significantly.", "randomized-comparison", imprecise),
  claim("intrigue-pfs", "In the overall INTRIGUE population, median progression-free survival was 8.0 months with ripretinib and 8.3 months with sunitinib. Superiority was not shown.", "randomized-comparison", imprecise),
  claim("intrigue-eleven", "The primary KIT exon 11 comparison also failed to show longer progression-free survival with ripretinib.", "randomized-subgroup", imprecise),
  safety("intrigue-ae", "At longer follow-up, severe treatment-emergent events occurred in 43% on ripretinib and 67% on sunitinib."),
  claim("intrigue-os", "The final overall survival analysis left a difference between ripretinib and sunitinib uncertain.", "randomized-comparison", imprecise),
  claim("intrigue-interaction", "An exploratory blood analysis found that the effect on progression varied by mutation pattern.", "randomized-comparison", exploratory),
  claim("intrigue-loop", "With additional mutations confined to the KIT activation loop, the exploratory blood analysis favoured ripretinib for progression-free survival.", "randomized-subgroup", subgroup),
  claim("intrigue-pocket", "With additional mutations confined to the KIT binding pocket, the exploratory blood analysis favoured sunitinib for progression-free survival.", "randomized-subgroup", subgroup),
  ...absenceClaims,

  claim("grid-pfs", "After imatinib and sunitinib, regorafenib improved progression-free survival over placebo."),
  claim("grid-os", "The interim survival analysis did not establish an overall survival difference.", "randomized-comparison", { ...interim, ...imprecise }),
  safety("grid-ae", "Severe drug-related events occurred more often with regorafenib than with placebo."),
  claim("invictus-pfs", "After at least three kinase inhibitors, ripretinib prolonged progression-free survival compared with placebo."),
  claim("invictus-os", "Overall survival numerically favoured ripretinib at the primary analysis. The trial could not formally test that difference."),
  safety("invictus-ae", "Both groups reported serious treatment-related events."),
  safety("invictus-fatigue", "Severe treatment-related fatigue was reported in both groups."),
];
