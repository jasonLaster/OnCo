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
// The review describes boxed warnings across indications. Its rates are not GIST trial estimates.
function liverWarning(drug: string, situation: ClaimInput["situation"], section: string, text: string): ClaimInput {
  return {
    id: id(drug + "-hepatotoxicity"), kind: "safety", situation, intervention: [drug], outcome: { endpoint: "adverse-event" },
    statement: `The boxed warning for ${drug} concerns serious liver injury. Liver tests are recommended before and during treatment.`,
    evidence: [{ direction: "supports", inference: "regulatory", quote: {
      label: "Viganò et al., safety review across cancers, " + section + " (PMID 36980652)",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10046041/", checkedOn: "2026-12-12", text,
    } }],
  };
}

const geis = "https://pmc.ncbi.nlm.nih.gov/articles/PMC10467260/";
function practice(key: string, situation: ClaimInput["situation"], statement: string, text: string): ClaimInput {
  return {
    id: id(key), kind: "practice", situation, intervention: ["imatinib"], statement,
    evidence: [{ direction: "supports", inference: "guideline",
      quote: { label: "GEIS clinical practice guideline", url: geis, text, checkedOn: "2026-12-12" } }],
  };
}

export const claims: ClaimInput[] = [
  claim("z9001-rfs", "In ACOSOG Z9001 for resected KIT-positive primary GIST, 1 year of adjuvant imatinib improved recurrence-free survival over placebo (1-year rate 98% versus 83%; hazard ratio 0.35, 95% CI 0.22 to 0.53; one-sided P < 0.0001).", "randomized-comparison", interim),
  claim("z9001-os", "In the interim analysis of ACOSOG Z9001 for resected KIT-positive primary GIST, 1-year overall survival was similar with adjuvant imatinib versus placebo (99.2% versus 99.7%; hazard ratio 0.66, P = 0.47).", "randomized-comparison", interim),
  safety("z9001-ae", "In ACOSOG Z9001, grade 3 or 4 adverse events occurred in 30.9% (104 patients) on adjuvant imatinib versus 18.3% (63 patients) on placebo."),
  claim("ssg-rfs", "In SSGXVIII/AIO for high-risk resected GIST, 36 months of adjuvant imatinib improved recurrence-free survival over 12 months (5-year rate 71.4% versus 53.0%, 10-year rate 52.5% versus 41.8%; hazard ratio 0.66, 95% CI 0.49 to 0.87, P = 0.003)."),
  claim("ssg-os", "In SSGXVIII/AIO at a median follow-up of 119 months (96 deaths) for high-risk resected GIST, 36 months of adjuvant imatinib improved overall survival over 12 months (10-year overall survival 79.0% versus 65.3%; hazard ratio 0.55, 95% CI 0.37 to 0.83, P = 0.004).",
    "randomized-comparison", undefined, "ssg-os-rates"),
  safety("ssg-stop", "In SSGXVIII/AIO, discontinuation of adjuvant imatinib for reasons other than recurrence occurred in 25.8% in the 36-month group versus 12.6% in the 12-month group."),
  practice("adjuvant-resistance", { ...s.resected, gistGenotype: ["pdgfra-d842v", "kit-pdgfra-wild-type"] },
    "GEIS excludes PDGFRA D842V and KIT/PDGFRA wild-type tumours from adjuvant imatinib.",
    "However, GIST with the primary PDGFRA D842V mutation and all GIST WT for KIT and PDGFRA are, by definition, insensitive to imatinib and thus adjuvant imatinib is not indicated."),
  claim("imadgist-dfs", "In IMADGIST at a median follow-up of 55 months in high-risk GIST after three years of adjuvant imatinib, continuing imatinib to 6 years improved disease-free survival over stopping at three years (hazard ratio 0.40, CI 0.20 to 0.69, P = 0.0008)."),
  claim("imadgist-os", "In IMADGIST for high-risk GIST after three years of adjuvant imatinib, overall survival did not differ between continuing imatinib to six years and stopping at three years; no numeric survival estimate was printed."),

  claim("b2222-response", "In B2222, 53.7% had a partial response across the two imatinib dose groups.", "single-arm"),
  claim("eortc-pfs", "The initial European and Australasian report favoured twice-daily imatinib for progression-free survival."),
  safety("eortc-reduce", "In EORTC 62005 for metastatic GIST, dose reductions occurred in 60% (282 patients) with twice-daily imatinib versus 16% (77 patients) with once-daily imatinib."),
  claim("s0033-pfs", "The North American trial found no significant difference in progression-free survival between the imatinib doses."),
  claim("s0033-os", "In SWOG S0033 at a median follow-up of 4.5 years in unresectable or metastatic GIST, overall survival did not differ significantly between twice-daily and once-daily imatinib (median 51 versus 55 months)."),
  safety("s0033-ae", "In SWOG S0033 for unresectable or metastatic GIST, grade 3, 4, and 5 toxicities were more frequent on the high-dose twice-daily imatinib arm than on the standard once-daily arm; exact percentages were not printed in the source statement."),
  claim("meta-pfs", "Pooling both trials showed a small progression-free survival advantage for higher-dose imatinib."),
  claim("meta-os", "In the MetaGIST pooled analysis of EORTC 62005 and SWOG S0033 in unresectable or metastatic GIST, twice-daily imatinib did not improve overall survival over once-daily imatinib (hazard ratio 1.00, P = 0.97)."),
  claim("meta-interaction", "The effect of dose on progression-free survival differed according to whether the tumour carried a KIT exon 9 mutation.", "randomized-comparison", exploratory),
  claim("meta-exon9", "In the MetaGIST KIT exon 9 subgroup (EORTC 62005 and SWOG S0033), 800 mg of imatinib daily prolonged progression-free survival over 400 mg daily (hazard ratio 0.58, 95% CI 0.38 to 0.91, P = 0.0171).", "randomized-subgroup", subgroup),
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
  {
    id: id("d842v-any-line"), kind: "practice", situation: s.advancedD842v, intervention: ["avapritinib"],
    statement: "SEOM-GEIS recommends avapritinib for advanced PDGFRA D842V disease regardless of prior treatment.",
    evidence: [{ direction: "supports", inference: "guideline", quote: {
      label: "SEOM-GEIS guideline, metastatic disease", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10425520/", checkedOn: "2026-12-12",
      text: "Avapritinib 300 mg daily is recommended for the treatment of GIST patients with the PDGFRA D842V, regardless the line of treatment (III, A).",
    } }],
  },
  claim("navigator-response", "At longer follow-up in NAVIGATOR, 51 of 56 people with PDGFRA D842V had an objective response to avapritinib.", "single-arm"),
  claim("navigator-pfs", "Median progression-free survival on avapritinib was 34 months in the mutation-selected group.", "single-arm"),
  claim("navigator-os", "In NAVIGATOR for unresectable PDGFRA D842V-mutant GIST, median overall survival with avapritinib had not been reached.", "single-arm",
    { analysis: "Overall survival was exploratory.", immature: "The median had yet to be reached." }),
  claim("navigator-severe", "In the initial safety analysis across mutation groups, 47 of 82 people had severe treatment-related events.", "single-arm"),
  claim("navigator-stop", "In NAVIGATOR for unresectable PDGFRA D842V-mutant GIST, 23% (13 patients) stopped avapritinib because of treatment-related adverse events.", "single-arm"),
  claim("navigator-cognitive", "Cognitive effects of any cause were reported in 57% of the mutation-selected group.", "single-arm"),
  claim("navigator-bleeding", "Intracranial bleeding of any cause was reported in 5% of the mutation-selected group.", "single-arm"),
  claim("voyager-pfs", "In VOYAGER for molecularly unselected third- or fourth-line advanced GIST, avapritinib did not show superior progression-free survival to regorafenib (median 4.2 versus 5.6 months; hazard ratio 1.25, 95% CI 0.99 to 1.57, P = 0.055).", "randomized-comparison", imprecise),
  claim("voyager-os", "In the interim analysis of VOYAGER (median follow-up 8.5 months with avapritinib and 9.6 months with regorafenib), 12-month overall survival estimates were similar (68.2% versus 67.4%).", "randomized-comparison", interim),
  safety("voyager-ae", "Severe treatment-related events were common with both avapritinib and regorafenib."),

  claim("sunitinib-ttp", "After imatinib failure, median time to tumour progression was 26.6 weeks on sunitinib and 6.4 weeks on placebo in the final analysis.",
    "randomized-comparison", undefined, "sunitinib-median"),
  claim("sunitinib-pfs", "Sunitinib also improved progression-free survival compared with placebo."),
  claim("sunitinib-fatigue", "In the phase 3 sunitinib trial reported by Demetri and colleagues after imatinib failure, grade 3 or 4 treatment-related fatigue occurred in 10% of sunitinib-treated patients.", "single-arm"),
  liverWarning("sunitinib", s.second, "2.53. Sunitinib",
    "In large clinical trials, ALT elevation was common, occurring in 39–61% of patients (G3/4: 2–5%), and in clinical trials and post-marketing experiences, the treatment has been associated with liver failure or death (0.3%). Therefore, this drug has a warning box for hepatotoxicity; monitoring LITs is recommended before initiation, during each cycle of treatment, and as clinically indicated."),
  claim("sunitinib-os", "In the final analysis by Demetri and colleagues at 41.7 months median follow-up (with 87%, 103 of 118 placebo patients crossing over to sunitinib), overall survival by original assignment did not differ significantly (hazard ratio 0.876, 95% CI 0.679 to 1.129, P = 0.306).", "randomized-comparison", imprecise),
  claim("intrigue-pfs", "In the overall INTRIGUE population, median progression-free survival was 8.0 months with ripretinib and 8.3 months with sunitinib. Superiority was not shown.", "randomized-comparison", imprecise),
  claim("intrigue-eleven", "The primary KIT exon 11 comparison also failed to show longer progression-free survival with ripretinib.", "randomized-subgroup", imprecise),
  claim("intrigue-exon9", "In the primary KIT exon 9 subgroup, median progression-free survival was 13.8 months with sunitinib and 5.5 months with ripretinib.", "randomized-subgroup", subgroup),
  safety("intrigue-ae", "In the final INTRIGUE safety analysis for advanced GIST after imatinib, grade 3 or 4 treatment-emergent adverse events occurred in 43% with ripretinib versus 67% with sunitinib."),
  claim("intrigue-os", "In the final overall survival analysis of INTRIGUE (211 events) for advanced GIST after imatinib, ripretinib did not establish a survival advantage over sunitinib (median 35.5 versus 31.5 months; hazard ratio 0.86, 95% CI 0.65 to 1.13).", "randomized-comparison", imprecise),
  claim("intrigue-interaction", "An exploratory blood analysis found that the effect on progression varied by mutation pattern.", "randomized-comparison", exploratory),
  claim("intrigue-loop", "In the INTRIGUE exploratory circulating tumour DNA analysis (Heinrich and colleagues) of KIT exon 11 plus exon 17 or 18 mutations, ripretinib prolonged progression-free survival over sunitinib (median 14.2 versus 1.5 months; hazard ratio 0.22, 95% CI 0.11 to 0.44; nominal P < 0.0001).", "randomized-subgroup", subgroup),
  claim("intrigue-pocket", "In the INTRIGUE exploratory circulating tumour DNA analysis (Heinrich and colleagues) of KIT exon 11 plus exon 13 or 14 mutations, sunitinib prolonged progression-free survival over ripretinib (median 15.0 versus 4.0 months; ripretinib versus sunitinib hazard ratio 3.94, 95% CI 1.71 to 9.11; nominal P = 0.0005).", "randomized-subgroup", subgroup),
  ...absenceClaims,

  claim("grid-pfs", "In GRID for advanced GIST after imatinib and sunitinib, regorafenib prolonged progression-free survival over placebo (median 4.8 versus 0.9 months; hazard ratio 0.27, 95% CI 0.19 to 0.39, P < 0.0001)."),
  claim("grid-os", "In the interim survival analysis of GRID for advanced GIST after imatinib and sunitinib, regorafenib did not establish an overall survival advantage over placebo (hazard ratio 0.77, 95% CI 0.42 to 1.41, P = 0.199).", "randomized-comparison", { ...interim, ...imprecise }),
  safety("grid-ae", "In GRID for advanced GIST after imatinib and sunitinib, grade 3 or higher drug-related adverse events occurred in 61.4% (81 patients) with regorafenib versus 13.6% (9 patients) with placebo."),
  liverWarning("regorafenib", s.third, "2.47. Regorafenib",
    "Severe and sometimes fatal hepatotoxicity events have been observed in clinical trials; therefore, this drug has a warning box for hepatotoxicity and recommends monitoring LITs before initiation of treatment and at least every two weeks during the first two months of treatment, or more frequently as clinically indicated."),
  claim("invictus-pfs", "In INVICTUS for advanced GIST after at least three kinase inhibitors, ripretinib prolonged progression-free survival over placebo (median 6.3 versus 1.0 months; hazard ratio 0.15, 95% CI 0.09 to 0.25, P < 0.0001)."),
  claim("invictus-os", "In INVICTUS for advanced GIST after at least three kinase inhibitors, median overall survival was 15.1 months with ripretinib versus 6.6 months with placebo (hazard ratio 0.36, 95% CI 0.21 to 0.62), without formal testing due to the testing hierarchy."),
  safety("invictus-ae", "In INVICTUS for advanced GIST after at least three kinase inhibitors, serious treatment-related adverse events occurred in 9% (8 of 85) with ripretinib versus 7% (3 of 43) with placebo."),
  safety("invictus-fatigue", "Severe treatment-related fatigue was reported in both groups."),
];
