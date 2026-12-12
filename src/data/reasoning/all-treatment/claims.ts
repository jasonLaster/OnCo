import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { ae, arms, cns, cr, dfs, efs, mrd, mrdcr, orr, os, rfs, sct } from "./bindings";
import { all } from "./cohorts";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Arm = keyof typeof arms;
type Notes = Record<string, string>;

const line = (id: string, inference: Line["inference"], applicability?: Notes, overlapNote?: string): Line =>
  ({ result: all(id), direction: "supports", inference, applicability, overlapNote });
const randomized = (id: string, applicability?: Notes, overlapNote?: string) =>
  line(id, "randomized-comparison", applicability, overlapNote);

function claim(id: string, kind: "effect" | "rate" | "safety", arm: Arm, endpoint: Endpoint, statement: string, evidence: Line[]): ClaimInput {
  const { population: situation, intervention, comparator } = arms[arm];
  return { id: all(id), kind, situation, intervention, comparator, outcome: { endpoint }, statement, evidence };
}
const effect = (id: string, arm: Arm, endpoint: Endpoint, statement: string, evidence = [randomized(id)]) =>
  claim(id, "effect", arm, endpoint, statement, evidence);
const rate = (id: string, arm: Arm, endpoint: Endpoint, statement: string, evidence = [line(id, "single-arm")]) =>
  claim(id, "rate", arm, endpoint, statement, evidence);
const safety = (id: string, arm: Arm, statement: string, evidence = [line(id, arms[arm].comparatorKind === "none" ? "single-arm" : "rate-description")]) =>
  claim(id, "safety", arm, ae, statement, evidence);

const interim = { immature: "This was an interim analysis. Longer follow-up may move the estimate." };
const unsettled = { immature: "The planned number of events had not occurred at this analysis.", imprecise: "The interval includes no difference." };
const absolute = "Absolute rates for the same patients and end point.";

export const claims: ClaimInput[] = [
  effect("e1910-os", "e1910", os,
    "Among adults with no measurable residual disease, adding blinatumomab to consolidation chemotherapy improved overall survival. At three years, 85% were alive with it and 68% without it.",
    [randomized("e1910-os", interim), randomized("e1910-os-rates", interim, absolute)]),
  effect("e1910-rfs", "e1910", rfs,
    "Relapse-free survival at three years was 80% with blinatumomab and 64% with chemotherapy alone.",
    [randomized("e1910-rfs", interim), randomized("e1910-rfs-rates", interim, absolute)]),
  safety("e1910-neuro", "e1910",
    "Serious neurologic or psychiatric events attributed to treatment were more common with blinatumomab, 23% versus 5%."),

  effect("phallcon-mrdcr", "phallcon", mrdcr,
    "At the end of induction, more adults reached complete remission with no measurable residual disease with ponatinib than with imatinib, 34.4% versus 16.7%, each with reduced-intensity chemotherapy."),
  effect("phallcon-efs", "phallcon", efs,
    "The interval for event-free survival still included no difference between ponatinib and imatinib.",
    [randomized("phallcon-efs", unsettled)]),
  effect("phallcon-os", "phallcon", os,
    "Overall survival had not shown a difference between ponatinib and imatinib.",
    [randomized("phallcon-os", unsettled)]),
  safety("phallcon-aoe", "phallcon",
    "Arterial occlusive events were infrequent, 2.5% with ponatinib and 1.2% with imatinib."),

  effect("a2820-efs", "a2820", efs,
    "Ponatinib with blinatumomab gave longer event-free survival than imatinib with chemotherapy. At two years, 86% and 67% were free of an event.",
    [randomized("a2820-efs")]),
  effect("a2820-mrdfree", "a2820", mrd,
    "Survival with no measurable residual disease was 68% with ponatinib and blinatumomab and 42% with imatinib and chemotherapy."),

  rate("dalba-molresp", "dalba", mrd,
    "After two cycles of blinatumomab following dasatinib, 60% of patients had a molecular response."),
  rate("dalba-os", "dalba", os,
    "With dasatinib followed by blinatumomab, overall survival was 80.7% at longer follow-up."),
  rate("dalba-dfs", "dalba", dfs,
    "With the same regimen, disease-free survival was 75.8% at longer follow-up."),

  effect("tower-os", "tower", os,
    "In heavily pretreated adults, blinatumomab extended overall survival over chemotherapy, with medians of 7.7 and 4.0 months.",
    [randomized("tower-os"), randomized("tower-os-median", {}, "Medians from the same survival curves.")]),
  effect("tower-cr", "tower", cr,
    "Complete remission with full blood count recovery within twelve weeks was 34% with blinatumomab and 16% with chemotherapy."),
  safety("tower-crs", "tower",
    "Serious cytokine release syndrome occurred in 5% of people given blinatumomab."),
  safety("tower-neuro", "tower",
    "Serious neurologic events occurred at a similar rate with blinatumomab and with chemotherapy."),

  effect("inovate-cr", "inovate", cr,
    "Inotuzumab ozogamicin produced more complete remissions than intensive chemotherapy, 80.7% versus 29.4%, counting remissions with incomplete count recovery."),
  effect("inovate-mrd", "inovate", mrd,
    "Among people who reached remission, 78.4% given inotuzumab ozogamicin and 28.1% given chemotherapy were below the residual disease threshold."),
  effect("inovate-hsct", "inovate", sct,
    "More people went straight on to a stem-cell transplant after remission with inotuzumab ozogamicin, 39.6% versus 10.5%."),
  effect("inovate-os", "inovate", os,
    "At the final analysis, two-year overall survival was 22.8% with inotuzumab ozogamicin and 10.0% with chemotherapy.",
    [randomized("inovate-os"), randomized("inovate-os-rates", {}, absolute)]),
  safety("inovate-vod", "inovate",
    "Liver veno-occlusive disease, also called sinusoidal obstruction syndrome, occurred in 23 of 164 people given inotuzumab ozogamicin and in 3 of 143 given chemotherapy."),
  safety("inovate-vod-hsct", "inovate",
    "Among people who went on to a stem-cell transplant, sinusoidal obstruction syndrome affected 22% of those who had received inotuzumab ozogamicin and 3% of those who had received chemotherapy. Some cases were fatal.",
    [line("inovate-vod-hsct", "observational-comparison")]),

  rate("zuma3-cr", "zuma3", cr,
    "After brexucabtagene autoleucel, 39 of 55 treated adults had a complete remission, with or without full blood count recovery."),
  rate("zuma3-os", "zuma3", os,
    "Median overall survival among treated adults was 18.2 months."),
  rate("zuma3-os-5y", "zuma3", os,
    "In the pooled early and pivotal phases, five-year overall survival was 40%."),
  safety("zuma3-crs", "zuma3",
    "Serious cytokine release syndrome affected 24% of treated adults and serious neurological events 25%.",
    [line("zuma3-crs", "single-arm"), line("zuma3-neuro", "single-arm", {}, "Same ZUMA-3 single-arm cohort reported for two distinct adverse events.")]),

  rate("eliana-orr", "eliana", orr,
    "Within three months of tisagenlecleucel, 81% of infused children and young adults were in remission."),
  rate("eliana-os-12m", "eliana", os,
    "Overall survival was 76% at twelve months."),
  rate("eliana-os-5y", "eliana", os,
    "At five years, estimated overall survival was 55.0% or 62.4%, depending on how later stem-cell transplants were counted.",
    [line("eliana-os-5y", "single-arm"), line("eliana-os-5y-uncensored", "single-arm", {}, "The same patients analysed with a different censoring rule.")]),
  safety("eliana-crs", "eliana",
    "Cytokine release syndrome occurred in 77% of infused patients."),
  safety("eliana-neuro", "eliana",
    "Neurologic events occurred in 40% of infused patients."),

  effect("aall0434-dfs", "aall0434", dfs,
    "In children and young adults with intermediate or high risk T-cell disease, adding nelarabine raised five-year disease-free survival from 82.1% to 88.2%."),
  effect("aall0434-cns", "aall0434", cns,
    "Relapse involving the central nervous system was less frequent with nelarabine, 1.3% versus 6.9%."),
  safety("aall0434-toxicity", "aall0434",
    "Side effects, including nerve toxicity, were similar across the trial arms."),

  effect("ukall14-efs", "ukall14", efs,
    "In adults aged twenty-five to sixty-five, adding one course of nelarabine did not significantly change event-free survival.",
    [randomized("ukall14-efs", { imprecise: "The interval allows both a meaningful benefit and a meaningful harm." })]),
  safety("ukall14-toxicity", "ukall14",
    "Severe adverse events and deaths without relapse did not differ, including severe nerve toxicity."),

  ...absenceClaims,
];
