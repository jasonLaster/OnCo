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
    "In ECOG-ACRIN E1910, grade 3 or higher treatment-related neurologic or psychiatric adverse events occurred in 23% of 111 patients given blinatumomab plus consolidation chemotherapy versus 5% of 112 given chemotherapy alone (P < 0.001)."),

  effect("phallcon-mrdcr", "phallcon", mrdcr,
    "At the end of induction, more adults reached complete remission with no measurable residual disease with ponatinib than with imatinib, 34.4% versus 16.7%, each with reduced-intensity chemotherapy."),
  effect("phallcon-efs", "phallcon", efs,
    "The interval for event-free survival still included no difference between ponatinib and imatinib.",
    [randomized("phallcon-efs", unsettled)]),
  effect("phallcon-os", "phallcon", os,
    "In PhALLCON, overall survival did not differ significantly between ponatinib and imatinib plus reduced-intensity chemotherapy (median not reached in either group; hazard ratio 0.76, 95% CI 0.38 to 1.52).",
    [randomized("phallcon-os", unsettled)]),
  safety("phallcon-aoe", "phallcon",
    "In PhALLCON, arterial occlusive events were infrequent and comparable between arms (2.5% with ponatinib versus 1.2% with imatinib)."),

  effect("a2820-efs", "a2820", efs,
    "Ponatinib with blinatumomab gave longer event-free survival than imatinib with chemotherapy. At two years, 86% and 67% were free of an event.",
    [randomized("a2820-efs")]),
  effect("a2820-mrdfree", "a2820", mrd,
    "Survival with no measurable residual disease was 68% with ponatinib and blinatumomab and 42% with imatinib and chemotherapy."),

  rate("dalba-molresp", "dalba", mrd,
    "After two cycles of blinatumomab following dasatinib, 60% of patients had a molecular response."),
  rate("dalba-os", "dalba", os,
    "In D-ALBA (GIMEMA LAL2116) at a median follow-up of 53 months, overall survival was 80.7% with dasatinib and glucocorticoids followed by blinatumomab."),
  rate("dalba-dfs", "dalba", dfs,
    "In D-ALBA (GIMEMA LAL2116) at a median follow-up of 53 months, disease-free survival was 75.8% with dasatinib and glucocorticoids followed by blinatumomab."),

  effect("tower-os", "tower", os,
    "In heavily pretreated adults, blinatumomab extended overall survival over chemotherapy, with medians of 7.7 and 4.0 months.",
    [randomized("tower-os"), randomized("tower-os-median", {}, "Medians from the same survival curves.")]),
  effect("tower-cr", "tower", cr,
    "Complete remission with full blood count recovery within twelve weeks was 34% with blinatumomab and 16% with chemotherapy."),
  safety("tower-crs", "tower",
    "In TOWER, grade 3 or higher cytokine release syndrome occurred in 5% of patients given blinatumomab (serious adverse events in 4%)."),
  safety("tower-neuro", "tower",
    "Serious neurologic events occurred at a similar rate with blinatumomab and with chemotherapy."),

  effect("inovate-cr", "inovate", cr,
    "Inotuzumab ozogamicin produced more complete remissions than intensive chemotherapy, 80.7% versus 29.4%, counting remissions with incomplete count recovery."),
  effect("inovate-mrd", "inovate", mrd,
    "Among people who reached remission, 78.4% given inotuzumab ozogamicin and 28.1% given chemotherapy were below the residual disease threshold."),
  effect("inovate-hsct", "inovate", sct,
    "In INO-VATE ALL, more patients proceeded directly to stem-cell transplant after remission with inotuzumab ozogamicin than with standard intensive chemotherapy (39.6%, 95% CI 32.1% to 47.6%, versus 10.5%, 95% CI 6.2% to 16.3%; one-sided P < 0.0001)."),
  effect("inovate-os", "inovate", os,
    "At the final analysis, two-year overall survival was 22.8% with inotuzumab ozogamicin and 10.0% with chemotherapy.",
    [randomized("inovate-os"), randomized("inovate-os-rates", {}, absolute)]),
  safety("inovate-vod", "inovate",
    "Liver veno-occlusive disease, also called sinusoidal obstruction syndrome, occurred in 23 of 164 people given inotuzumab ozogamicin and in 3 of 143 given chemotherapy."),
  safety("inovate-vod-hsct", "inovate",
    "Among people who went on to a stem-cell transplant, sinusoidal obstruction syndrome affected 22% of those who had received inotuzumab ozogamicin and 3% of those who had received chemotherapy. Some cases were fatal.",
    [line("inovate-vod-hsct", "observational-comparison")]),

  rate("zuma3-cr", "zuma3", cr,
    "In ZUMA-3 at a median follow-up of 16.4 months, 71% (39 of 55 treated adults, 95% CI 57% to 82%, P < 0.0001) achieved complete remission or complete remission with incomplete haematological recovery after brexucabtagene autoleucel."),
  rate("zuma3-os", "zuma3", os,
    "In ZUMA-3, median overall survival among treated adults given brexucabtagene autoleucel was 18.2 months."),
  rate("zuma3-os-5y", "zuma3", os,
    "In the pooled early and pivotal phases, five-year overall survival was 40%."),
  safety("zuma3-crs", "zuma3",
    "In ZUMA-3, grade 3 or higher cytokine release syndrome occurred in 24% (13 patients) and grade 3 or higher neurological events in 25% (14 patients) of treated adults.",
    [line("zuma3-crs", "single-arm"), line("zuma3-neuro", "single-arm", {}, "Same ZUMA-3 single-arm cohort reported for two distinct adverse events.")]),

  rate("eliana-orr", "eliana", orr,
    "In ELIANA (75 infused evaluable children and young adults), the overall remission rate within 3 months of tisagenlecleucel was 81%."),
  rate("eliana-os-12m", "eliana", os,
    "In ELIANA, estimated overall survival after tisagenlecleucel was 76% (95% CI 63% to 86%) at 12 months (90% at 6 months)."),
  rate("eliana-os-5y", "eliana", os,
    "In ELIANA at 5 years after tisagenlecleucel, estimated overall survival was 55.0% when censoring for subsequent stem-cell transplant and 62.4% without censoring.",
    [line("eliana-os-5y", "single-arm"), line("eliana-os-5y-uncensored", "single-arm", {}, "The same patients analysed with a different censoring rule.")]),
  safety("eliana-crs", "eliana",
    "In ELIANA, cytokine release syndrome occurred in 77% of infused patients (48% received tocilizumab)."),
  safety("eliana-neuro", "eliana",
    "In ELIANA, neurologic events occurred in 40% of infused patients, with no cerebral oedema reported."),

  effect("aall0434-dfs", "aall0434", dfs,
    "In children and young adults with intermediate or high risk T-cell disease, adding nelarabine raised five-year disease-free survival from 82.1% to 88.2%."),
  effect("aall0434-cns", "aall0434", cns,
    "Relapse involving the central nervous system was less frequent with nelarabine, 1.3% versus 6.9%."),
  safety("aall0434-toxicity", "aall0434",
    "In COG AALL0434, toxicities including neurotoxicity were acceptable and similar across all 4 trial arms."),

  effect("ukall14-efs", "ukall14", efs,
    "In UKALL14 for adults with T-cell ALL, adding nelarabine to standard care did not significantly change event-free survival (62.7% versus 58.2%; hazard ratio 0.86, 95% CI 0.52 to 1.43, P = 0.57).",
    [randomized("ukall14-efs", { imprecise: "The interval allows both a meaningful benefit and a meaningful harm." })]),
  safety("ukall14-toxicity", "ukall14",
    "Severe adverse events and deaths without relapse did not differ, including severe nerve toxicity."),

  ...absenceClaims,
];
