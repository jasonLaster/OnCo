import batch from "../paper-results-fulltext-pool189-rare-2026-12.json";
import { FACE, SINS, SUPERFICIAL } from "./bcc-treatment/situations";
import { lower, upper } from "./gtn-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading, type PoolRow } from "./ingestion-pool";
import { ar } from "./salivary-gland/situations";
import { relapse } from "./t-cell-lymphoma/situations";

// All four papers are author manuscripts in PMC that the publisher does not release as XML: NCBI efetch returns no
// <body> and Europe PMC returns HTTP 500 for PMC8164471, PMC9916043, PMC5087312 and PMC3068058. Every row therefore
// quotes the PubMed abstract. The arm order in p189-gtn-score56 ("9% and 42%, respectively") was read against the PMC
// article page: one of 11 on methotrexate and five of 12 on dactinomycin responded.

const designs = {
  bccImi: { slice: "bcc-treatment", population: SINS, intervention: ["imiquimod"], comparator: [], comparatorKind: "active" },
  bccRt: { slice: "bcc-treatment", population: FACE, intervention: [], comparator: [], comparatorKind: "active" },
  bccImiPdt: {
    slice: "bcc-treatment", population: SUPERFICIAL, intervention: ["imiquimod"], comparator: ["methyl-aminolevulinate"],
    comparatorKind: "active",
  },
  gtnLower: {
    slice: "gtn-treatment", population: lower, intervention: ["dactinomycin"], comparator: ["methotrexate"],
    comparatorKind: "active", regimen: "pulse versus weekly",
  },
  gtnUpper: {
    slice: "gtn-treatment", population: upper, intervention: ["dactinomycin"], comparator: ["methotrexate"],
    comparatorKind: "active", regimen: "pulse versus weekly",
  },
  enza: { slice: "salivary-gland", population: ar, intervention: ["enzalutamide"], comparator: [], comparatorKind: "none" },
  belief: { slice: "t-cell-lymphoma", population: relapse, intervention: ["belinostat"], comparator: [], comparatorKind: "none" },
} satisfies Record<string, PoolDesign>;

const limits = {
  imi: "The review drew this estimate from a single trial and graded its certainty as moderate.",
  rt: "The review drew this estimate from a single trial, graded its certainty as low, and its interval is wide.",
  imiPdt: "The review graded this evidence as moderate certainty, in low-risk superficial tumours only.",
  imiPdtLooks: "Only observers rated appearance for this comparison. The review found no participant ratings.",
  gtnOlder: "This subgroup uses the risk classification in force before the current scoring. Some participants did not complete follow-up.",
  gtnHigher: "Few participants had a higher score or choriocarcinoma, so these response rates are imprecise.",
  enzaSurvival: "The abstract does not say when the survival clock started. Many participants had already received hormone-blocking or other systemic treatment.",
  beliefResponse: "Response was judged by central review, but a single-arm study cannot show how often the disease would have responded to another treatment.",
  beliefSurvival: "The abstract does not say when the survival clock started or which participants each median includes.",
  beliefHarm: "The abstract lists only the commonest severe events, and with no comparison group it cannot show which were caused by belinostat.",
} as const;

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["bcc-imi-3y-rates", "bccImi", "local-recurrence", "imi",
    "In the Cochrane review, recurrence at three years was 16.4% after imiquimod and 1.6% after excision for low-risk superficial or nodular BCC."],
  ["bcc-imi-3y-rr", "bccImi", "local-recurrence", "imi",
    "Imiquimod probably led to more recurrences than excision at three years (risk ratio 10.30)."],
  ["bcc-imi-5y-rates", "bccImi", "local-recurrence", "imi",
    "At five years, recurrence was 17.5% after imiquimod and 2.3% after excision for low-risk superficial or nodular BCC."],
  ["bcc-imi-5y-rr", "bccImi", "local-recurrence", "imi",
    "Imiquimod probably led to more recurrences than excision at five years (risk ratio 7.73)."],
  ["bcc-rt-4y-rates", "bccRt", "local-recurrence", "rt",
    "In one trial of primary facial BCC, recurrence at four years was 6.4% after radiotherapy and 0.6% after excision under frozen section control."],
  ["bcc-rt-4y-rr", "bccRt", "local-recurrence", "rt",
    "Radiotherapy may lead to more recurrences than excision at four years (risk ratio 11.06)."],
  ["bcc-imi-pdt-3y-rates", "bccImiPdt", "local-recurrence", "imiPdt",
    "For low-risk superficial BCC, recurrence at three years was 22.8% after imiquimod and 51.6% after MAL-PDT."],
  ["bcc-imi-pdt-3y-rr", "bccImiPdt", "local-recurrence", "imiPdt",
    "Imiquimod probably led to fewer recurrences than MAL-PDT at three years (risk ratio 0.44)."],
  ["bcc-imi-pdt-5y-rates", "bccImiPdt", "local-recurrence", "imiPdt",
    "For low-risk superficial BCC, recurrence at five years was 28.6% after imiquimod and 68.6% after MAL-PDT."],
  ["bcc-imi-pdt-5y-rr", "bccImiPdt", "local-recurrence", "imiPdt",
    "Imiquimod probably led to fewer recurrences than MAL-PDT at five years (risk ratio 0.42)."],
  ["bcc-imi-pdt-cosmetic", "bccImiPdt", "cosmetic-outcome", "imiPdtLooks",
    "Observers rated appearance at one year about the same after imiquimod as after MAL-PDT (risk ratio 0.98)."],
  ["gtn-pre2002", "gtnLower", "complete-response", "gtnOlder",
    "Under the older, narrower definition of low risk, which excluded choriocarcinoma, complete response was 73% with pulsed dactinomycin and 58% with weekly methotrexate."],
  ["gtn-score56", "gtnUpper", "complete-response", "gtnHigher",
    "With a risk score of five or six, or choriocarcinoma, complete response was 42% with pulsed dactinomycin and 9% with weekly methotrexate."],
  ["sgc-pfs", "enza", "progression-free-survival", "enzaSurvival",
    "With enzalutamide alone, median progression-free survival was 5.6 months."],
  ["sgc-os", "enza", "overall-survival", "enzaSurvival",
    "With enzalutamide alone, median overall survival was 17.0 months."],
  ["tcl-belief-cr", "belief", "complete-response", "beliefResponse",
    "With belinostat alone, 13 of 120 evaluable people had a complete response."],
  ["tcl-belief-pfs", "belief", "progression-free-survival", "beliefSurvival",
    "With belinostat alone, median progression-free survival was 1.6 months."],
  ["tcl-belief-os", "belief", "overall-survival", "beliefSurvival",
    "With belinostat alone, median overall survival was 7.9 months."],
  ["tcl-belief-anemia", "belief", "adverse-event", "beliefHarm",
    "Anaemia of grade three or four occurred in 10.8% of people treated with belinostat."],
  ["tcl-belief-thrombocytopenia", "belief", "adverse-event", "beliefHarm",
    "A low platelet count of grade three or four occurred in 7% of people treated with belinostat."],
  ["tcl-belief-dyspnea", "belief", "adverse-event", "beliefHarm",
    "Breathlessness of grade three or four occurred in 6.2% of people treated with belinostat."],
  ["tcl-belief-neutropenia", "belief", "adverse-event", "beliefHarm",
    "A low neutrophil count of grade three or four occurred in 6.2% of people treated with belinostat."],
];

// Stable disease, tumour regression, durable benefit and duration of response have no endpoint in the vocabulary, so
// those rows stay unbound.

const empty = (): SliceAddition => ({ bindings: [], claims: [], defeaters: [], cohorts: [] });
const additions: Record<string, SliceAddition> = {
  "bcc-treatment": { ...empty(), cohorts: [
    { id: "p189-bcc-imi-pdt", description: "Low-risk superficial BCC in the Cochrane comparison of imiquimod with MAL-PDT." },
  ] },
  "gtn-treatment": empty(),
  "salivary-gland": empty(),
  "t-cell-lymphoma": empty(),
};

const single = (r: PoolRow) => r.groupBasis === "single-group";

export const pool189 = definePool({
  pool: 189, prefix: "p189-", results: batch, additions, designs, limits, readings,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : single(r) ? "rate" : "effect",
    inference: r => single(r) ? "single-arm"
      : r.endpointType === "safety" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: { when: single, note: "No group in this study went without the treatment. " },
    timeOrigin: r => "timeOrigin" in r && r.timeOrigin !== "not-stated" ? r.timeOrigin : undefined,
  },
});
