import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool141-unread-rcts-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { HR_POS } from "./hr-positive-cdk46/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. Registry outcome definitions:
// TNT (NCT00532727) counts progression from treatment start and death from
// randomisation. TAILORx (NCT00310180), SIOPEL 6 (NCT00652132) and RxPONDER
// (NCT01272037) use randomisation for the survival comparisons below.
// PMC6372067 35ee3dbf364f514b4118cc5e57a42372e7c474f839c7c3e8362a5613f30c5d96
// PMC6172658 bf77ba84eb8014ddcb499db3aff8dd0f529ffc9779b0729bc8a44f8f8958ebec
// PMC6117111 831c0363eb551e45b75c563c2024286865d8be61e3f5f729908791b60c40352a
// PMC9096864 f8175b2c20cf6d574d5b3bc711d2e6401f6737c6acd601f74ba1de372e312cc8

const limits = {
  local: "The trial was open label and used local response assessments. A nonsignificant difference does not establish equivalent activity.",
  central: "The committee reviewed locally reported responses in the same patients. This check is not an independent trial.",
  pfs: "The hazards were not proportional. The investigators compared restricted mean times, so the difference between the medians is descriptive.",
  os: "Patients could switch to the other drug after progression or toxicity. Subsequent treatment complicates attribution of survival to the assigned drug.",
  mut: "Only 25 participants assigned carboplatin and 18 assigned docetaxel carried a germline mutation. The trial could not reliably distinguish effects by gene or by hormone receptor status in this subset.",
  wt: "This subgroup excludes participants without germline results. The response comparison does not establish equivalence.",
  hrd: "The assay used primary tumour tissue collected before treatment. The score may not reflect DNA repair in a later metastasis.",
  events: "These are event counts across the trial. Patients could switch drugs and have repeated events, so the counts do not measure each patient’s risk.",
  margin: "The trial tested equality using an unusual error threshold and specified an unacceptable increase in risk. Nonadherence was more frequent with chemotherapy and could obscure a difference.",
  tail: "Median follow-up for this endpoint was shorter than nine years. The estimate applies to the randomised midrange score group.",
  txOs: "Overall survival was secondary. The trial was designed around invasive disease-free survival and cannot exclude a small difference in mortality.",
  explore: "Investigators explored multiple overlapping subgroups. This interaction alone does not identify a treatment threshold or establish a survival benefit.",
  adherence: "Declining or changing assigned treatment can dilute a comparison by assignment. An analysis by treatment received loses the protection of randomisation.",
  ear: "Eight eligible children lacked definitive hearing tests, including five who died. The comparison applies to children with evaluable audiometry.",
  siSurvival: "Few children died. The trial was designed to detect hearing loss and could not exclude a clinically important survival difference.",
  siSafety: "The table reports each child’s highest grade over all cycles. Small numbers make the rates uncertain and the table does not establish which drug caused the event.",
  score: "The trial studied scores up to 25. The interim analysis cannot establish that treatment effects are identical across scores.",
  menopause: "This prespecified interaction concerns invasive disease-free survival. The trial could not separate a direct chemotherapy effect from ovarian suppression.",
  rxAll: "The overall estimate combines groups with different chemotherapy effects. At this interim analysis, overall survival data were immature.",
  pre: "The trial did not compare chemotherapy directly with ovarian suppression. The interim results cannot distinguish their contributions.",
  post: "The trial was not designed to show noninferiority. The hazard ratio interval allows benefit or harm and overall survival was immature.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};

// TNT allowed germline mutation carriers regardless of receptor status.
const tn: Design = {
  slice: "metastatic-tnbc", population: { cancer: "breast-cancer", phase: ["metastatic-first-line", "metastatic-later-line"] },
  intervention: ["carboplatin"], comparator: ["docetaxel"], comparatorKind: "active",
  regimen: "Carboplatin versus docetaxel for advanced triple-negative or germline BRCA-associated breast cancer",
};
const endocrine = { kind: "strategy", id: "adjuvant-endocrine-therapy" } as const;
const combined = { kind: "strategy", id: "adjuvant-chemoendocrine-therapy" } as const;
const adjuvant: Situation = { ...HR_POS, phase: ["adjuvant-after-primary-surgery"] };
const rx: Design = {
  slice: "hr-positive-cdk46", population: { ...adjuvant, axillaryNodes: ["1-3"] },
  intervention: [combined], comparator: [endocrine], comparatorKind: "active",
  regimen: "Chemoendocrine therapy versus endocrine therapy alone with a recurrence score of 0 to 25",
};
const designs = {
  tn,
  mut: { ...tn, population: { ...tn.population, germlineBrca: ["pathogenic-variant"] } },
  wt: { ...tn, population: { ...tn.population, germlineBrca: ["no-variant"] } },
  tx: {
    slice: "hr-positive-cdk46", population: { ...adjuvant, axillaryNodes: ["none"] },
    intervention: [endocrine], comparator: [combined], comparatorKind: "active",
    regimen: "Endocrine therapy alone versus chemoendocrine therapy with a recurrence score of 11 to 25",
  },
  si: {
    slice: "hcc-treatment", population: { cancer: "hepatoblastoma" },
    intervention: ["cisplatin", "sodium-thiosulfate"], comparator: ["cisplatin"], comparatorKind: "active",
    regimen: "Cisplatin with or without sodium thiosulfate six hours after the infusion for standard-risk hepatoblastoma",
  },
  rx,
  pre: { ...rx, population: { ...rx.population, menopausalStatus: ["premenopausal"] } },
  post: { ...rx, population: { ...rx.population, menopausalStatus: ["postmenopausal"] } },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {
  "metastatic-tnbc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p141-tn", trial: "tnt", n: 376, description: "TNT — Advanced triple-negative breast cancer or advanced breast cancer of any receptor status with a known germline BRCA1 or BRCA2 mutation." },
      { id: "p141-tn-tested", trial: "tnt", containedIn: "p141-tn", description: "TNT — Participants with germline BRCA1 and BRCA2 status available for the treatment interaction analysis." },
      { id: "p141-tn-mut", trial: "tnt", n: 43, containedIn: "p141-tn-tested", description: "TNT — Participants with a deleterious germline BRCA1 or BRCA2 mutation, including some with hormone receptor-positive disease." },
      { id: "p141-tn-wt", trial: "tnt", containedIn: "p141-tn-tested", description: "TNT — Participants without a germline BRCA1 or BRCA2 mutation." },
      { id: "p141-tn-hrd", trial: "tnt", containedIn: "p141-tn", description: "TNT — Participants with a Myriad HRD score available from untreated primary tumour tissue." },
      { id: "p141-tn-safe", trial: "tnt", containedIn: "p141-tn", description: "TNT — Serious adverse events reported during the trial by drug, including the period when patients could cross over." },
    ],
  },
  "hr-positive-cdk46": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p141-tx", trial: "tailorx", n: 6711, description: "TAILORx — Women with hormone receptor-positive, HER2-negative, node-negative breast cancer and a 21-gene recurrence score of 11 to 25." },
      // RxPONDER excluded 34 consent withdrawals from survival analyses.
      // The refusal counts in Results give the denominators by arm and menopause.
      { id: "p141-rx-baseline", trial: "rxponder", n: 5018, description: "RxPONDER baseline characteristics, including the 34 participants who withdrew consent after assignment (Table 1 and Results)." },
      { id: "p141-rx", containedIn: "p141-rx-baseline", trial: "rxponder", n: 5018 - 34, description: "RxPONDER — Women with hormone receptor-positive, HER2-negative breast cancer, one to three positive axillary nodes and a recurrence score of 0 to 25 in the survival analysis." },
      { id: "p141-rx-pre", trial: "rxponder", n: 829 + 826, containedIn: "p141-rx", description: "RxPONDER — Premenopausal women in the survival analysis with one to three positive nodes and a recurrence score of 0 to 25." },
      { id: "p141-rx-post", trial: "rxponder", n: 1658 + 1671, containedIn: "p141-rx", description: "RxPONDER — Postmenopausal women in the survival analysis with one to three positive nodes and a recurrence score of 0 to 25." },
    ],
  },
  "hcc-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p141-si", trial: "nct00652132", n: 109, description: "SIOPEL 6 — Eligible children with standard-risk hepatoblastoma assigned to cisplatin with or without delayed sodium thiosulfate." },
      { id: "p141-si-ear", trial: "nct00652132", n: 101, containedIn: "p141-si", description: "SIOPEL 6 — Children with standard-risk hepatoblastoma who had evaluable hearing tests." },
    ],
  },
};

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p141-tn-response", "tn", "objective-response", "local", "Local review found responses in 59 of 188 patients assigned carboplatin and 64 of 188 assigned docetaxel. The interval for the difference included zero."],
  ["p141-tn-central", "tn", "objective-response", "central", "Central review found responses in 48 of 188 patients assigned carboplatin and 55 of 188 assigned docetaxel."],
  ["p141-tn-pfs", "tn", "progression-free-survival", "pfs", "Median progression-free survival was 3.1 months with carboplatin and 4.4 months with docetaxel."],
  ["p141-tn-os", "tn", "overall-survival", "os", "Median overall survival was 12.8 months with carboplatin and 12.0 months with docetaxel."],
  ["p141-tn-brca", "mut", "objective-response", "mut", "Among germline BRCA mutation carriers, 17 of 25 responded to carboplatin and 6 of 18 to docetaxel."],
  ["p141-tn-noncarrier", "wt", "objective-response", "wt", "Among patients without a germline BRCA mutation, 36 of 128 responded to carboplatin and 50 of 145 to docetaxel."],
  ["p141-tn-brca-interaction", "tn", "objective-response", "mut", "The response difference between drugs varied by germline BRCA mutation status (interaction P = 0.01)."],
  ["p141-tn-brca-pfs-interaction", "tn", "progression-free-survival", "mut", "The difference in progression-free survival varied by germline BRCA mutation status (interaction P = 0.002)."],
  ["p141-tn-hrd-interaction", "tn", "objective-response", "hrd", "The trial found no clear evidence that the response difference varied by Myriad HRD score (interaction P = 0.75)."],
  ["p141-tn-serious", "tn", "adverse-event", "events", "Investigators reported 102 serious adverse events with carboplatin and 174 with docetaxel. A patient could have more than one event."],
  ["p141-tx-idfs", "tx", "invasive-disease-free-survival", "margin", "For invasive disease-free survival, the hazard ratio for endocrine therapy alone versus chemoendocrine therapy was 1.08. The upper confidence limit of 1.24 was below the prespecified unacceptable value of 1.322."],
  ["p141-tx-idfs-nine", "tx", "invasive-disease-free-survival", "tail", "At 9 years, invasive disease-free survival was 83.3% with endocrine therapy alone and 84.3% with chemoendocrine therapy."],
  ["p141-tx-os", "tx", "overall-survival", "txOs", "The hazard ratio for death was 0.99 for endocrine therapy alone versus chemoendocrine therapy."],
  ["p141-tx-os-nine", "tx", "overall-survival", "txOs", "At 9 years, overall survival was 93.9% with endocrine therapy alone and 93.8% with chemoendocrine therapy."],
  ["p141-tx-age", "tx", "invasive-disease-free-survival", "explore", "An exploratory analysis found that the treatment effect on invasive disease-free survival varied by age (interaction P = 0.03)."],
  ["p141-tx-age-score", "tx", "invasive-disease-free-survival", "explore", "The treatment effect on invasive disease-free survival varied across combinations of age and recurrence score (interaction P = 0.004)."],
  ["p141-tx-menopause-score", "tx", "invasive-disease-free-survival", "explore", "The treatment effect on invasive disease-free survival varied across combinations of menopausal status and recurrence score (interaction P = 0.02)."],
  ["p141-tx-adherence", "tx", "treatment-received", "adherence", "Nonadherence was 5.4% with assignment to endocrine therapy alone and 18.4% with assignment to chemoendocrine therapy."],
  ["p141-si-risk", "si", "late-normal-tissue-effect", "ear", "Among children with hearing tests, the risk ratio for hearing loss was 0.52 with delayed sodium thiosulfate versus cisplatin alone."],
  ["p141-si-hearing", "si", "late-normal-tissue-effect", "ear", "Hearing loss occurred in 18 of 55 children who received sodium thiosulfate after cisplatin and 29 of 46 who received cisplatin alone."],
  ["p141-si-os", "si", "overall-survival", "siSurvival", "At 3 years, overall survival was 98% with delayed sodium thiosulfate and 92% with cisplatin alone."],
  ["p141-si-efs", "si", "event-free-survival", "siSurvival", "At 3 years, event-free survival was 82% with delayed sodium thiosulfate and 79% with cisplatin alone."],
  ["p141-si-infection", "si", "adverse-event", "siSafety", "Grade 3 infection occurred in 23% with delayed sodium thiosulfate and 31% with cisplatin alone."],
  ["p141-si-fever", "si", "adverse-event", "siSafety", "Grade 3 febrile neutropenia occurred in 14% with delayed sodium thiosulfate and 19% with cisplatin alone."],
  ["p141-si-vomiting", "si", "adverse-event", "siSafety", "Grade 3 vomiting occurred in 7% with delayed sodium thiosulfate and 4% with cisplatin alone."],
  ["p141-si-nausea", "si", "adverse-event", "siSafety", "Grade 3 nausea occurred in 4% with delayed sodium thiosulfate and 6% with cisplatin alone."],
  ["p141-rx-score", "rx", "invasive-disease-free-survival", "score", "The trial found no clear interaction between chemotherapy and the continuous recurrence score for invasive disease-free survival (P = 0.35)."],
  ["p141-rx-menopause", "rx", "invasive-disease-free-survival", "menopause", "The effect of chemotherapy on invasive disease-free survival differed by menopausal status (interaction P = 0.008)."],
  ["p141-rx-idfs-five", "rx", "invasive-disease-free-survival", "rxAll", "At 5 years, invasive disease-free survival was 92.2% with chemoendocrine therapy and 91.0% with endocrine therapy alone."],
  ["p141-rx-pre-idfs", "pre", "invasive-disease-free-survival", "pre", "Among premenopausal women, the hazard ratio for an invasive disease-free survival event was 0.60 with chemoendocrine therapy versus endocrine therapy alone."],
  ["p141-rx-pre-five", "pre", "invasive-disease-free-survival", "pre", "Among premenopausal women, 5-year invasive disease-free survival was 93.9% with chemoendocrine therapy and 89% with endocrine therapy alone."],
  ["p141-rx-pre-distant", "pre", "distant-disease-free-survival", "pre", "Among premenopausal women, the hazard ratio for distant recurrence or death was 0.58 with chemoendocrine therapy versus endocrine therapy alone."],
  ["p141-rx-post-idfs", "post", "invasive-disease-free-survival", "post", "Among postmenopausal women, the hazard ratio for an invasive disease-free survival event was 1.02 with chemoendocrine therapy versus endocrine therapy alone."],
  ["p141-rx-post-five", "post", "invasive-disease-free-survival", "post", "Among postmenopausal women, 5-year invasive disease-free survival was 91.3% with chemoendocrine therapy and 91.9% with endocrine therapy alone."],
  ["p141-rx-post-distant", "post", "distant-disease-free-survival", "post", "Among postmenopausal women, the hazard ratio for distant recurrence or death was 1.05 with chemoendocrine therapy versus endocrine therapy alone."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 141 result " + result);
  const { slice, population, comparatorKind, ...contrast } = designs[route];
  const extra = additions[slice];
  const id = result + "-claim";
  const limit = limits[limitation];
  const safety = r.endpointType === "safety";
  const applicability: Record<string, string> = {};
  if (r.analysis === "exploratory") applicability.analysis = limit;
  if (r.maturity?.final === false) applicability.immature = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, situation: population, statement, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: safety ? "rate-description" : r.subgroup || r.kind === "interaction-test" ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

export function appendPool141(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
