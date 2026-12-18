import batch from "../paper-results-fulltext-pool481-trials-2026-12-18.json";
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument-schema";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const astro: Situation = { cancer: "idh-mutant-astrocytoma", idhgGrade: ["3", "4"], idhgPriorTherapy: ["radiotherapy-or-chemotherapy"], idhgTumourRemaining: ["residual-or-recurrent"] };
const wild: Situation = { cancer: "glioblastoma" };
const combination = { intervention: ["eflornithine", "lomustine"], comparator: ["lomustine"] };
const stellar = { ...combination, slice: "idh-mutant-glioma", comparatorKind: "active" } as const;
const japan: Situation = { cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], adjuvantChemotherapy: ["given"], lungStage: ["IB", "II", "IIIA"] };
const later: Situation = { ...japan, lungStage: ["II", "IIIA"] };
const supportive = {
  slice: "nsclc-resected", intervention: ["atezolizumab"], comparatorKind: "observation",
  comparator: [{ kind: "observation", id: "best-supportive-care" }],
} as const;
const designs = {
  mut: { ...stellar, population: astro },
  wt: { ...stellar, population: wild },
  g3: { ...stellar, population: { ...astro, idhgGrade: ["3"] } },
  jp: { ...supportive, population: japan },
  ii: { ...supportive, population: later },
  pos: { ...supportive, population: { ...later, pdl1TumourCells: ["1-to-49", "50-or-more"] } },
  lo: { ...supportive, population: { ...later, pdl1TumourCells: ["1-to-49"] } },
  hi: { ...supportive, population: { ...later, pdl1TumourCells: ["50-or-more"] } },
  jpa: { slice: "nsclc-resected", population: japan, intervention: ["atezolizumab"], comparator: [], comparatorKind: "none" },
  asia: {
    slice: "metastatic-nsclc", population: { cancer: "nsclc", resectability: ["locally-advanced", "metastatic"] },
    intervention: ["atezolizumab"], comparatorKind: "active",
    comparator: [{ kind: "strategy", id: "single-agent-chemotherapy", qualifier: "investigator’s choice of vinorelbine or gemcitabine" }],
    regimen: "First line when platinum chemotherapy is unsuitable",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  overall: "The main comparison combined tumour types now classified separately. It did not show a clear survival benefit.",
  secondary: "The primary survival test did not show superiority, so the secondary comparison cannot confirm a benefit.",
  grade: "The team defined this subgroup before unblinding. The statistical comparison was unplanned and the trial was too small to establish benefit in this subgroup.",
  marker: "The trial had no recruitment target for this molecular subgroup. The comparison is exploratory and cannot establish that treatment works differently by mutation status.",
  mri: "Only people with a scan contributed. Missing assessments can change the comparison, and the primary survival test did not show superiority.",
  conduct: "People could stop treatment for many reasons. This count cannot tell us how many stopped because of side effects.",
  brainSafety: "The groups include only people who started treatment. More people assigned lomustine alone never started, and the combination dose changed during the trial.",
  attributed: "Only the combination arm received eflornithine. Attribution reflects the investigators’ judgement.",
  dfs: "This small Japanese subgroup overlaps the global trial. Investigators knew treatment assignments and did no formal tests or adjustment for multiple comparisons in Japan.",
  os: "This was an interim look in a small Japanese subgroup. Too few deaths had occurred for a firm conclusion and the investigators did no formal tests in Japan.",
  japanSafety: "These are safety reports from Japan. Reporting narrowed after the interim analysis to serious events and events of special interest related to atezolizumab.",
  interruption: "Only people given atezolizumab could stop or interrupt that drug. This count describes that group alone.",
  recur: "This comparison only includes people whose cancer returned. Treatment may affect who enters that group.",
  asia: "This small, unplanned analysis covers only China and Vietnam. The trial could not establish a survival difference in this subgroup.",
  response: "This was a small, unplanned regional comparison. More response assessments were missing with chemotherapy.",
  asiaSafety: "This unplanned comparison includes only people who started treatment in China or Vietnam. People received atezolizumab for longer, which affects the opportunity to observe harms.",
  consistency: "The regional group also contributed to the global estimate. The authors described consistency without reporting a test of whether the effect differed by region.",
};

// The historical STELLAR diagnosis spans two present-day cancer records. Keep the
// pooled result attached to their union, with its own broader claim situation.
const mixedPopulation = [astro, wild];
const mixedNote = "STELLAR enrolled people with recurrent anaplastic astrocytoma under earlier criteria. The pooled estimate covers both IDH-mutant astrocytoma and IDH-wild-type glioblastoma.";
function mixed(result: string, endpoint: Endpoint, statement: string, limit: keyof typeof limits, clock: "randomization" | "start-of-treatment" | undefined, imprecise = false) {
  const id = `p481-${result}`;
  const single = limit === "attributed";
  const safety = single || limit === "brainSafety";
  const descriptive = safety || limit === "conduct" || (limit === "mri" && !result.endsWith("-odds")) || result.endsWith("-deaths");
  const arms = single ? { intervention: combination.intervention, comparator: [] } : combination;
  const binding: ResultBindingInput = { result, population: mixedPopulation, endpoint, ...arms, comparatorKind: single ? "none" : "active" };
  const claim: ClaimInput = {
    id, statement, situation: { cancer: "brain-tumours" }, kind: safety ? "safety" : descriptive ? "rate" : "effect",
    outcome: { endpoint, timeOrigin: clock }, ...arms,
    evidence: [{ result, direction: "supports", inference: descriptive ? "rate-description" : "randomized-comparison",
      applicability: { cancer: mixedNote, ...(imprecise ? { imprecise: "The confidence interval crosses no effect." } : {}) } }],
  };
  const defeater = {
    id: `${id}-limit`, kind: "undercutting", status: single ? "open" : "residual",
    target: { claim: id }, basis: { result }, statement: limits[limit],
  } as const;
  return { binding, claim, defeater };
}
const pooled = [
  mixed("41325560-st-os-median", "overall-survival", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, median overall survival was 23.4 months with eflornithine plus lomustine (n = 172) and 20.3 months with lomustine alone (n = 171).", "overall", "randomization"),
  mixed("41325560-st-os-deaths", "overall-survival", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 129 of 172 people on eflornithine plus lomustine and 128 of 171 people on lomustine alone had died by the analysis.", "overall", "randomization"),
  mixed("41325560-st-os-hr-stratified", "overall-survival", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, the stratified hazard ratio for overall survival with eflornithine plus lomustine versus lomustine alone was 0.95 (95% CI 0.74 to 1.23).", "overall", "randomization", true),
  mixed("41325560-st-os-logrank-stratified", "overall-survival", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, the stratified log-rank test of overall survival for 172 people on eflornithine plus lomustine and 171 people on lomustine alone gave p = 0.7032.", "overall", "randomization"),
  mixed("41325560-st-os-hr-unstratified", "overall-survival", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, the unstratified hazard ratio for overall survival with eflornithine plus lomustine versus lomustine alone was 0.94 (95% CI 0.73 to 1.20).", "overall", "randomization", true),
  mixed("41325560-st-os-logrank-unstratified", "overall-survival", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, the unstratified log-rank test of overall survival for 172 people on eflornithine plus lomustine and 171 people on lomustine alone gave p = 0.6041.", "overall", "randomization"),
  mixed("41325560-st-pfs-median", "progression-free-survival", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, median progression-free survival was 8.9 months with eflornithine plus lomustine (n = 172) and 7.2 months with lomustine alone (n = 171).", "secondary", "randomization"),
  mixed("41325560-st-pfs-hr-stratified", "progression-free-survival", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, the stratified hazard ratio for progression-free survival with eflornithine plus lomustine versus lomustine alone was 0.88 (95% CI 0.65 to 1.20).", "secondary", "randomization", true),
  mixed("41325560-st-pfs-logrank-stratified", "progression-free-survival", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, the stratified log-rank test of progression-free survival for 172 people on eflornithine plus lomustine and 171 people on lomustine alone gave p = 0.4319.", "secondary", "randomization"),
  mixed("41325560-mri-response", "objective-response", "In STELLAR for recurrent anaplastic astrocytoma with follow-up MRI, 19 of 158 people on eflornithine plus lomustine and 13 of 147 people on lomustine alone had an objective response.", "mri", undefined),
  mixed("41325560-mri-response-odds", "objective-response", "In STELLAR for recurrent anaplastic astrocytoma with follow-up MRI, the adjusted odds ratio for objective response with eflornithine plus lomustine versus lomustine alone was 1.44 (95% CI 0.68 to 3.06).", "mri", undefined, true),
  mixed("41325560-st-any", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 168 of 169 people on eflornithine plus lomustine and 140 of 150 people on lomustine alone experienced a treatment-emergent adverse event.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-lomustine", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 135 of 169 people on eflornithine plus lomustine and 126 of 150 people on lomustine alone experienced a lomustine-related event.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-severe", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 123 of 169 people on eflornithine plus lomustine and 61 of 150 people on lomustine alone experienced grade three or four adverse events.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-lomustine-severe", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 77 of 169 people on eflornithine plus lomustine and 50 of 150 people on lomustine alone experienced grade three or four lomustine-related events.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-selected", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 111 of 169 people on eflornithine plus lomustine and 46 of 150 people on lomustine alone experienced selected grade 3 or 4 events.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-marrow", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 71 of 169 people on eflornithine plus lomustine and 44 of 150 people on lomustine alone experienced grade three or four myelosuppression.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-hearing", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 40 of 169 people on eflornithine plus lomustine and 0 of 150 people on lomustine alone experienced grade three or four hearing impairment.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-diarrhoea", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 16 of 169 people on eflornithine plus lomustine and 0 of 150 people on lomustine alone experienced grade three or four diarrhoea.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-nausea", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 6 of 169 people on eflornithine plus lomustine and 1 of 150 people on lomustine alone experienced grade three or four nausea.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-vomiting", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 6 of 169 people on eflornithine plus lomustine and 0 of 150 people on lomustine alone experienced grade three or four vomiting.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-seizure", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 6 of 169 people on eflornithine plus lomustine and 2 of 150 people on lomustine alone experienced grade three or four seizure.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-serious", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 32 of 169 people on eflornithine plus lomustine and 12 of 150 people on lomustine alone experienced serious adverse events.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-lomustine-serious", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 6 of 169 people on eflornithine plus lomustine and 4 of 150 people on lomustine alone experienced serious lomustine-related events.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-stopped", "treatment-discontinuation", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 154 of 169 people on eflornithine plus lomustine and 106 of 150 people on lomustine alone stopped study treatment for any reason.", "conduct", undefined),
  mixed("41325560-st-fatal", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 0 of 169 people on eflornithine plus lomustine and 0 of 150 people on lomustine alone experienced fatal treatment-emergent adverse events.", "brainSafety", "start-of-treatment"),
  mixed("41325560-st-related", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 158 of 169 people on eflornithine plus lomustine experienced eflornithine-related adverse events.", "attributed", "start-of-treatment"),
  mixed("41325560-st-related-severe", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 86 of 169 people on eflornithine plus lomustine experienced grade three or four eflornithine-related events.", "attributed", "start-of-treatment"),
  mixed("41325560-st-related-serious", "adverse-event", "In STELLAR for recurrent anaplastic astrocytoma under the original criteria, 13 of 169 people on eflornithine plus lomustine experienced serious eflornithine-related events.", "attributed", "start-of-treatment"),
];

// The final Japanese DFS estimate includes the narrower stage and PD-L1
// groups. Their hazard ratios point the same way as the whole cohort, so they
// are imprecise supporting lines and not disputing ones.
const japanDfs = "41416818-jp-dfs-hr";
const japanClaim = "p481-japan-dfs";
const japanArms = { intervention: [...supportive.intervention], comparator: [...supportive.comparator] };
const japanNotes = { subgroup: "This is the Japanese subgroup of the international study.", analysis: limits.dfs };
const additions = {
  "idh-mutant-glioma": {
    cohorts: [
      { id: "p481-st", description: "STELLAR, first recurrence of anaplastic astrocytoma after radiotherapy and temozolomide, all randomised patients", trial: "nct02796261", n: 343 },
      { id: "p481-mut", description: "STELLAR, first recurrence of anaplastic astrocytoma after radiotherapy and temozolomide, IDH-mutant tumours of either grade", trial: "nct02796261", n: 237, containedIn: "p481-st" },
      { id: "p481-wt", description: "STELLAR, first recurrence of anaplastic astrocytoma after radiotherapy and temozolomide, IDH-wild-type glioblastoma under the revised criteria", trial: "nct02796261", n: 106, containedIn: "p481-st" },
      { id: "p481-g3", description: "STELLAR, first recurrence of anaplastic astrocytoma after radiotherapy and temozolomide, grade 3 IDH-mutant astrocytoma without homozygous CDKN2A/B deletion", trial: "nct02796261", n: 196, containedIn: "p481-mut" },
      { id: "p481-sts", description: "STELLAR, first recurrence of anaplastic astrocytoma after radiotherapy and temozolomide, all treated patients", trial: "nct02796261", n: 319, containedIn: "p481-st" },
      { id: "p481-ste", description: "STELLAR, first recurrence of anaplastic astrocytoma after radiotherapy and temozolomide, patients treated with eflornithine plus lomustine", trial: "nct02796261", n: 169, containedIn: "p481-sts" },
      { id: "p481-mri", description: "STELLAR, first recurrence of anaplastic astrocytoma after radiotherapy and temozolomide, at least one MRI assessment", trial: "nct02796261", containedIn: "p481-st" },
      { id: "p481-g3mri", description: "STELLAR, first recurrence of anaplastic astrocytoma after radiotherapy and temozolomide, IDH-mutant grade 3 subset with at least one MRI assessment", trial: "nct02796261", containedIn: ["p481-g3", "p481-mri"] },
    ],
    bindings: pooled.map(x => x.binding), claims: pooled.map(x => x.claim), defeaters: pooled.map(x => x.defeater),
  },
  "nsclc-resected": {
    cohorts: [
      { id: "p481-jp", description: "IMpower010, patients in Japan after complete resection and platinum chemotherapy for non-small cell lung cancer, stage IB to IIIA, all randomised", trial: "nct02486718", n: 117, containedIn: "impower010-itt" },
      { id: "p481-ii", description: "IMpower010, patients in Japan after complete resection and platinum chemotherapy for non-small cell lung cancer, stage II to IIIA regardless of PD-L1", trial: "nct02486718", n: 113, containedIn: "p481-jp" },
      { id: "p481-pos", description: "IMpower010, patients in Japan after complete resection and platinum chemotherapy for non-small cell lung cancer, stage II to IIIA, PD-L1 on at least 1% of tumour cells", trial: "nct02486718", n: 74, containedIn: "p481-ii" },
      { id: "p481-lo", description: "IMpower010, patients in Japan after complete resection and platinum chemotherapy for non-small cell lung cancer, stage II to IIIA, PD-L1 on 1% to 49% of tumour cells", trial: "nct02486718", n: 34, containedIn: "p481-pos" },
      { id: "p481-hi", description: "IMpower010, patients in Japan after complete resection and platinum chemotherapy for non-small cell lung cancer, stage II to IIIA, PD-L1 on at least 50% of tumour cells", trial: "nct02486718", n: 40, containedIn: "p481-pos" },
      { id: "p481-jps", description: "IMpower010, patients in Japan after complete resection and platinum chemotherapy for non-small cell lung cancer, safety population", trial: "nct02486718", containedIn: "p481-jp" },
      { id: "p481-jpa", description: "IMpower010, patients in Japan after complete resection and platinum chemotherapy for non-small cell lung cancer, patients who received atezolizumab", trial: "nct02486718", n: 56, containedIn: "p481-jps" },
      { id: "p481-jpr", description: "IMpower010, patients in Japan after complete resection and platinum chemotherapy for non-small cell lung cancer, PD-L1-positive stage II to IIIA, recurrence during follow-up", trial: "nct02486718", containedIn: "p481-pos" },
    ],
    bindings: [{ result: japanDfs, population: japan, endpoint: "disease-free-survival", ...japanArms, comparatorKind: "observation" }],
    claims: [{
      id: japanClaim, situation: japan, kind: "effect", ...japanArms,
      statement: "In IMpower010 in Japan after surgery and chemotherapy for stage IB to IIIA non-small cell lung cancer, disease-free survival favoured atezolizumab over best supportive care (hazard ratio 0.57, 95% CI 0.34 to 0.98), but benefit remained uncertain in the groups defined by PD-L1.",
      outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
      evidence: [
        { result: japanDfs, direction: "supports", inference: "randomized-subgroup", applicability: japanNotes },
        ...["41416818-ii-dfs-hr", "41416818-pos-dfs-hr", "41416818-lo-dfs-hr", "41416818-hi-dfs-hr"].map(result => ({
          result, direction: "supports" as const, inference: "randomized-subgroup" as const,
          overlapNote: result === "41416818-ii-dfs-hr"
            ? "The stage II to IIIA group is part of the Japanese cohort. Its confidence interval reaches no effect."
            : "This PD-L1 group is part of the Japanese cohort. Its confidence interval crosses no effect.",
          // The stage II to IIIA interval ends at 1.00, which the engine does not read as crossing no effect.
          applicability: result === "41416818-ii-dfs-hr" ? japanNotes : { ...japanNotes, imprecise: "The confidence interval crosses no effect." },
        })),
      ],
    }],
    defeaters: [{ id: "p481-japan-dfs-limit", kind: "undercutting", status: "residual", target: { claim: japanClaim }, basis: { result: japanDfs }, statement: limits.dfs }],

  },
  "metastatic-nsclc": {
    cohorts: [
      { id: "p481-world", description: "IPSOS, first-line treatment for advanced non-small cell lung cancer in people unable to receive platinum chemotherapy, global trial", trial: "nct03191786", n: 453 },
      { id: "p481-asia", description: "IPSOS, first-line treatment for advanced non-small cell lung cancer in people unable to receive platinum chemotherapy, randomised in China or Vietnam", trial: "nct03191786", n: 70, containedIn: "p481-world" },
      { id: "p481-asias", description: "IPSOS, first-line treatment for advanced non-small cell lung cancer in people unable to receive platinum chemotherapy, treated in China or Vietnam", trial: "nct03191786", n: 65, containedIn: "p481-asia" },
      { id: "p481-respond", description: "IPSOS, first-line treatment for advanced non-small cell lung cancer in people unable to receive platinum chemotherapy, responders in China or Vietnam", trial: "nct03191786", containedIn: "p481-asia" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} satisfies SliceAdditions;

export const pool481 = definePool({
  pool: 481, results: batch, additions, designs, limits, prefix: "",
  rules: {
    kind: (r) => r.endpointType === "safety" ? "safety" : r.id === "41416818-pos-subsequent" || r.endpoint === "Deaths at analysis" || r.endpoint === "Deaths at data cutoff" ? "rate" : "effect",
    inference: (r) => r.endpointType === "safety" || r.id === "41416818-pos-subsequent" || r.endpoint.startsWith("Deaths") || r.kind === "effect-modification-claim" ? "rate-description" : "randomized-subgroup",
    uncontrolled: { when: (_r, c) => c.design.comparatorKind === "none", note: "There is no corresponding drug in the supportive care group." },
    applicability(r) {
      const notes: Record<string, string> = {};
      if (r.subgroup && r.subgroup.prespecified !== true) notes.subgroup = "This estimate describes only the named subgroup and does not establish a difference between subgroups.";
      if (r.analysis === "exploratory") notes.analysis = "This exploratory comparison cannot establish a treatment effect on its own.";
      if (r.analysis === "post-hoc") notes.analysis = "The regional analysis was not planned in advance.";
      if (r.maturity?.final === false) notes.immature = "Overall survival was still immature at this interim analysis.";
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) notes.imprecise = "The confidence interval crosses no effect.";
      return notes;
    },
  },
  readings: [
    ["41325560-g3-os-median", "g3", "overall-survival", "grade", "In STELLAR for recurrent grade three IDH-mutant astrocytoma, median overall survival was 34.9 months with eflornithine plus lomustine (n = 96) and 23.5 months with lomustine alone (n = 100)."],
    ["41325560-g3-os-deaths", "g3", "overall-survival", "grade", "In STELLAR for recurrent grade three IDH-mutant astrocytoma, 59 of 96 people on eflornithine plus lomustine and 72 of 100 people on lomustine alone had died by the analysis."],
    ["41325560-g3-os-hr-stratified", "g3", "overall-survival", "grade", "In STELLAR for recurrent grade three IDH-mutant astrocytoma, the stratified hazard ratio for overall survival with eflornithine plus lomustine versus lomustine alone was 0.64 (95% CI 0.44 to 0.91)."],
    ["41325560-g3-os-logrank-stratified", "g3", "overall-survival", "grade", "In STELLAR for recurrent grade three IDH-mutant astrocytoma, the stratified log-rank test of overall survival for 96 people on eflornithine plus lomustine and 100 people on lomustine alone gave p = 0.0136."],
    ["41325560-g3-os-hr-unstratified", "g3", "overall-survival", "grade", "In STELLAR for recurrent grade three IDH-mutant astrocytoma, the unstratified hazard ratio for overall survival with eflornithine plus lomustine versus lomustine alone was 0.65 (95% CI 0.46 to 0.92)."],
    ["41325560-g3-os-logrank-unstratified", "g3", "overall-survival", "grade", "In STELLAR for recurrent grade three IDH-mutant astrocytoma, the unstratified log-rank test of overall survival for 96 people on eflornithine plus lomustine and 100 people on lomustine alone gave p = 0.0140."],
    ["41325560-g3-pfs-median", "g3", "progression-free-survival", "grade", "In STELLAR for recurrent grade three IDH-mutant astrocytoma, median progression-free survival was 15.8 months with eflornithine plus lomustine (n = 96) and 7.2 months with lomustine alone (n = 100)."],
    ["41325560-g3-pfs-hr-stratified", "g3", "progression-free-survival", "grade", "In STELLAR for recurrent grade three IDH-mutant astrocytoma, the stratified hazard ratio for progression-free survival with eflornithine plus lomustine versus lomustine alone was 0.57 (95% CI 0.36 to 0.88)."],
    ["41325560-g3-pfs-logrank-stratified", "g3", "progression-free-survival", "grade", "In STELLAR for recurrent grade three IDH-mutant astrocytoma, the stratified log-rank test of progression-free survival for 96 people on eflornithine plus lomustine and 100 people on lomustine alone gave p = 0.0113."],
    ["41325560-mut-os-median", "mut", "overall-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, median overall survival was 28.5 months with eflornithine plus lomustine (n = 118) and 22.3 months with lomustine alone (n = 119)."],
    ["41325560-mut-os-deaths", "mut", "overall-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, 78 of 118 people on eflornithine plus lomustine and 85 of 119 people on lomustine alone had died by the analysis."],
    ["41325560-mut-os-hr-stratified", "mut", "overall-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, the stratified hazard ratio for overall survival with eflornithine plus lomustine versus lomustine alone was 0.76 (95% CI 0.55 to 1.05)."],
    ["41325560-mut-os-logrank-stratified", "mut", "overall-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, the stratified log-rank test of overall survival for 118 people on eflornithine plus lomustine and 119 people on lomustine alone gave p = 0.0937."],
    ["41325560-mut-os-hr-unstratified", "mut", "overall-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, the unstratified hazard ratio for overall survival with eflornithine plus lomustine versus lomustine alone was 0.77 (95% CI 0.57 to 1.05)."],
    ["41325560-mut-os-logrank-unstratified", "mut", "overall-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, the unstratified log-rank test of overall survival for 118 people on eflornithine plus lomustine and 119 people on lomustine alone gave p = 0.0982."],
    ["41325560-mut-pfs-median", "mut", "progression-free-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, median progression-free survival was 12.3 months with eflornithine plus lomustine (n = 118) and 7.3 months with lomustine alone (n = 119)."],
    ["41325560-mut-pfs-hr-stratified", "mut", "progression-free-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, the stratified hazard ratio for progression-free survival with eflornithine plus lomustine versus lomustine alone was 0.68 (95% CI 0.46 to 1.00)."],
    ["41325560-mut-pfs-logrank-stratified", "mut", "progression-free-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, the stratified log-rank test of progression-free survival for 118 people on eflornithine plus lomustine and 119 people on lomustine alone gave p = 0.0494."],
    ["41325560-mut-pfs-hr-unstratified", "mut", "progression-free-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, the unstratified hazard ratio for progression-free survival with eflornithine plus lomustine versus lomustine alone was 0.70 (95% CI 0.48 to 1.02)."],
    ["41325560-mut-pfs-logrank-unstratified", "mut", "progression-free-survival", "marker", "In STELLAR for recurrent IDH-mutant astrocytoma across grades, the unstratified log-rank test of progression-free survival for 118 people on eflornithine plus lomustine and 119 people on lomustine alone gave p = 0.0649."],
    ["41325560-wt-os-median", "wt", "overall-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, median overall survival was 13.4 months with eflornithine plus lomustine (n = 54) and 13.6 months with lomustine alone (n = 52)."],
    ["41325560-wt-os-deaths", "wt", "overall-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, 51 of 54 people on eflornithine plus lomustine and 43 of 52 people on lomustine alone had died by the analysis."],
    ["41325560-wt-os-hr-stratified", "wt", "overall-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, the stratified hazard ratio for overall survival with eflornithine plus lomustine versus lomustine alone was 1.40 (95% CI 0.92 to 2.14)."],
    ["41325560-wt-os-logrank-stratified", "wt", "overall-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, the stratified log-rank test of overall survival for 54 people on eflornithine plus lomustine and 52 people on lomustine alone gave p = 0.1148."],
    ["41325560-wt-os-hr-unstratified", "wt", "overall-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, the unstratified hazard ratio for overall survival with eflornithine plus lomustine versus lomustine alone was 1.49 (95% CI 0.98 to 2.28)."],
    ["41325560-wt-os-logrank-unstratified", "wt", "overall-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, the unstratified log-rank test of overall survival for 54 people on eflornithine plus lomustine and 52 people on lomustine alone gave p = 0.0625."],
    ["41325560-wt-pfs-median", "wt", "progression-free-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, median progression-free survival was 3.4 months with eflornithine plus lomustine (n = 54) and 6.8 months with lomustine alone (n = 52)."],
    ["41325560-wt-pfs-hr-stratified", "wt", "progression-free-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, the stratified hazard ratio for progression-free survival with eflornithine plus lomustine versus lomustine alone was 1.41 (95% CI 0.84 to 2.37)."],
    ["41325560-wt-pfs-logrank-stratified", "wt", "progression-free-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, the stratified log-rank test of progression-free survival for 54 people on eflornithine plus lomustine and 52 people on lomustine alone gave p = 0.1899."],
    ["41325560-wt-pfs-hr-unstratified", "wt", "progression-free-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, the unstratified hazard ratio for progression-free survival with eflornithine plus lomustine versus lomustine alone was 1.26 (95% CI 0.76 to 2.07)."],
    ["41325560-wt-pfs-logrank-unstratified", "wt", "progression-free-survival", "marker", "In STELLAR for recurrent tumours now classified as IDH-wild-type glioblastoma, the unstratified log-rank test of progression-free survival for 54 people on eflornithine plus lomustine and 52 people on lomustine alone gave p = 0.3623."],
    ["41325560-g3mri-response", "g3", "objective-response", "mri", "In STELLAR for recurrent grade three IDH-mutant astrocytoma with follow-up MRI, 16 of 92 people on eflornithine plus lomustine and 8 of 86 people on lomustine alone had an objective response."],
    ["41325560-g3mri-response-odds", "g3", "objective-response", "mri", "In STELLAR for recurrent grade three IDH-mutant astrocytoma with follow-up MRI, the adjusted odds ratio for objective response with eflornithine plus lomustine versus lomustine alone was 2.13 (95% CI 0.86 to 5.30)."],
    ["41416818-pos-dfs-hr", "pos", "disease-free-survival", "dfs", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (PD-L1-positive stage II to IIIA), the unstratified hazard ratio for disease-free survival with atezolizumab versus best supportive care was 0.54 (95% CI 0.28 to 1.07)."],
    ["41416818-pos-dfs-median", "pos", "disease-free-survival", "dfs", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (PD-L1-positive stage II to IIIA), median disease-free survival was not estimable with atezolizumab (n = 41) and 34.3 months with best supportive care (n = 33)."],
    ["41416818-pos-os-hr", "pos", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (PD-L1-positive stage II to IIIA), the unstratified hazard ratio for overall survival with atezolizumab versus best supportive care was 0.45 (95% CI 0.17 to 1.20)."],
    ["41416818-pos-os-median", "pos", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (PD-L1-positive stage II to IIIA), median overall survival was not reached with atezolizumab (n = 41) and not reached with best supportive care (n = 33)."],
    ["41416818-lo-dfs-hr", "lo", "disease-free-survival", "dfs", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA with PD-L1 on one to forty-nine per cent of tumour cells), the unstratified hazard ratio for disease-free survival with atezolizumab versus best supportive care was 0.64 (95% CI 0.27 to 1.52)."],
    ["41416818-lo-dfs-median", "lo", "disease-free-survival", "dfs", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA with PD-L1 on one to forty-nine per cent of tumour cells), median disease-free survival was 30.2 months with atezolizumab (n = 17) and 22.9 months with best supportive care (n = 17)."],
    ["41416818-lo-os-hr", "lo", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA with PD-L1 on one to forty-nine per cent of tumour cells), the unstratified hazard ratio for overall survival with atezolizumab versus best supportive care was 0.78 (95% CI 0.21 to 2.94)."],
    ["41416818-lo-os-median", "lo", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA with PD-L1 on one to forty-nine per cent of tumour cells), median overall survival was not reached with atezolizumab (n = 17) and not reached with best supportive care (n = 17)."],
    ["41416818-hi-dfs-hr", "hi", "disease-free-survival", "dfs", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA with PD-L1 on at least half of tumour cells), the unstratified hazard ratio for disease-free survival with atezolizumab versus best supportive care was 0.52 (95% CI 0.17 to 1.54)."],
    ["41416818-hi-dfs-median", "hi", "disease-free-survival", "dfs", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA with PD-L1 on at least half of tumour cells), median disease-free survival was not estimable with atezolizumab (n = 24) and not estimable with best supportive care (n = 16)."],
    ["41416818-hi-os-hr", "hi", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA with PD-L1 on at least half of tumour cells), the unstratified hazard ratio for overall survival with atezolizumab versus best supportive care was 0.26 (95% CI 0.06 to 1.11)."],
    ["41416818-hi-os-median", "hi", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA with PD-L1 on at least half of tumour cells), median overall survival was not reached with atezolizumab (n = 24) and not reached with best supportive care (n = 16)."],
    ["41416818-ii-dfs-hr", "ii", "disease-free-survival", "dfs", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA), the unstratified hazard ratio for disease-free survival with atezolizumab versus best supportive care was 0.58 (95% CI 0.34 to 1.00)."],
    ["41416818-ii-dfs-median", "ii", "disease-free-survival", "dfs", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA), median disease-free survival was not estimable with atezolizumab (n = 56) and 47 months with best supportive care (n = 57)."],
    ["41416818-ii-os-hr", "ii", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA), the unstratified hazard ratio for overall survival with atezolizumab versus best supportive care was 0.71 (95% CI 0.31 to 1.63)."],
    ["41416818-ii-os-median", "ii", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage II to IIIA), median overall survival was not reached with atezolizumab (n = 56) and not reached with best supportive care (n = 57)."],
    ["41416818-jp-dfs-median", "jp", "disease-free-survival", "dfs", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), median disease-free survival was not estimable with atezolizumab (n = 59) and 56.8 months with best supportive care (n = 58)."],
    ["41416818-jp-os-hr", "jp", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), the unstratified hazard ratio for overall survival with atezolizumab versus best supportive care was 0.69 (95% CI 0.30 to 1.58)."],
    ["41416818-jp-os-median", "jp", "overall-survival", "os", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), median overall survival was not reached with atezolizumab (n = 59) and not reached with best supportive care (n = 58)."],
    ["41416818-pos-subsequent", "pos", "treatment-received", "recur", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (PD-L1-positive stage II to IIIA after recurrence), 11 of 14 people with recurrence on atezolizumab and 14 of 18 people with recurrence on best supportive care received further anticancer treatment."],
    ["41416818-jp-any", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 53 of 56 people on atezolizumab and 45 of 58 people on best supportive care experienced an adverse event."],
    ["41416818-jp-severe", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 15 of 56 people on atezolizumab and 7 of 58 people on best supportive care experienced grade three or four adverse events."],
    ["41416818-jp-fatal", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 0 of 56 people on atezolizumab and 0 of 58 people on best supportive care experienced fatal adverse events."],
    ["41416818-jp-related", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 40 of 56 people on atezolizumab and 0 of 58 people on best supportive care experienced treatment-related adverse events."],
    ["41416818-jp-related-severe", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 9 of 56 people on atezolizumab and 0 of 58 people on best supportive care experienced grade three or four treatment-related events."],
    ["41416818-jp-serious", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 10 of 56 people on atezolizumab and 4 of 58 people on best supportive care experienced serious adverse events."],
    ["41416818-jp-related-serious", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 7 of 56 people on atezolizumab and 0 of 58 people on best supportive care experienced serious treatment-related events."],
    ["41416818-jp-interrupted", "jpa", "adverse-event", "interruption", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), adverse events led 19 of 56 people on atezolizumab to interrupt treatment."],
    ["41416818-jp-stopped", "jpa", "treatment-discontinuation", "interruption", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), adverse events led 13 of 56 people on atezolizumab to stop treatment."],
    ["41416818-jp-immune", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 31 of 56 people on atezolizumab and 4 of 58 people on best supportive care experienced immune-mediated adverse events."],
    ["41416818-jp-immune-severe", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 6 of 56 people on atezolizumab and 2 of 58 people on best supportive care experienced grade three or four immune-mediated events."],
    ["41416818-jp-rash", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 1 of 56 people on atezolizumab and 0 of 58 people on best supportive care experienced grade three or four immune-mediated rash."],
    ["41416818-jp-hepatitis", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 4 of 56 people on atezolizumab and 0 of 58 people on best supportive care experienced grade three or four immune-mediated hepatitis including laboratory abnormalities."],
    ["41416818-jp-pneumonitis", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 6 of 56 people on atezolizumab and 0 of 58 people on best supportive care experienced immune-mediated pneumonitis."],
    ["41416818-jp-adrenal", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 1 of 56 people on atezolizumab and 0 of 58 people on best supportive care experienced grade three or four immune-mediated adrenal insufficiency."],
    ["41416818-jp-ocular", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 0 of 56 people on atezolizumab and 1 of 58 people on best supportive care experienced grade three or four immune-mediated ocular inflammatory toxicity."],
    ["41416818-jp-pancreatitis", "jp", "adverse-event", "japanSafety", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), 0 of 56 people on atezolizumab and 1 of 58 people on best supportive care experienced grade three or four immune-mediated pancreatitis."],
    ["41416818-jp-dfs-consistency", "jp", "disease-free-survival", "consistency", "In IMpower010 in Japan after surgery and chemotherapy for non-small cell lung cancer (stage IB to IIIA), the authors described the disease-free survival findings with atezolizumab versus best supportive care as consistent with the global trial without reporting a test for a regional difference."],
    ["41424028-asia-os-hr", "asia", "overall-survival", "asia", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, the unstratified hazard ratio for overall survival with atezolizumab versus single-agent chemotherapy was 0.74 (95% CI 0.41 to 1.35)."],
    ["41424028-asia-os-median", "asia", "overall-survival", "asia", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, median overall survival was 15.8 months with atezolizumab (n = 43) and 12.5 months with vinorelbine or gemcitabine (n = 27)."],
    ["41424028-asia-pfs-hr", "asia", "progression-free-survival", "asia", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, the unstratified hazard ratio for progression-free survival with atezolizumab versus single-agent chemotherapy was 0.63 (95% CI 0.36 to 1.10)."],
    ["41424028-asia-pfs-median", "asia", "progression-free-survival", "asia", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, median progression-free survival was 8.1 months with atezolizumab (n = 43) and 5.4 months with vinorelbine or gemcitabine (n = 27)."],
    ["41424028-asia-deaths", "asia", "overall-survival", "asia", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 31 of 43 people on atezolizumab and 17 of 27 people on vinorelbine or gemcitabine had died by the analysis."],
    ["41424028-asia-os-6", "asia", "overall-survival", "asia", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, estimated survival at 6 months was 76% with atezolizumab (n = 43) and 70.5% with single-agent chemotherapy (n = 27)."],
    ["41424028-asia-os-12", "asia", "overall-survival", "asia", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, estimated survival at 12 months was 66.2% with atezolizumab (n = 43) and 54.5% with single-agent chemotherapy (n = 27)."],
    ["41424028-asia-os-18", "asia", "overall-survival", "asia", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, estimated survival at 18 months was 46.1% with atezolizumab (n = 43) and 38.2% with single-agent chemotherapy (n = 27)."],
    ["41424028-asia-os-24", "asia", "overall-survival", "asia", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, estimated survival at 24 months was 35% with atezolizumab (n = 43) and 21.8% with single-agent chemotherapy (n = 27)."],
    ["41424028-asia-response", "asia", "objective-response", "response", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 12 of 43 people on atezolizumab and 2 of 27 people on vinorelbine or gemcitabine had an objective response."],
    ["41424028-asia-complete", "asia", "complete-response", "response", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 1 of 43 people on atezolizumab and 0 of 27 people on vinorelbine or gemcitabine had a complete response."],
    ["41424028-asia-any", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 42 of 42 people on atezolizumab and 23 of 23 people on vinorelbine or gemcitabine experienced an adverse event."],
    ["41424028-asia-related", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 32 of 42 people on atezolizumab and 22 of 23 people on vinorelbine or gemcitabine experienced treatment-related adverse events."],
    ["41424028-asia-severe", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 24 of 42 people on atezolizumab and 12 of 23 people on vinorelbine or gemcitabine experienced grade three or four adverse events."],
    ["41424028-asia-related-severe", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 14 of 42 people on atezolizumab and 12 of 23 people on vinorelbine or gemcitabine experienced grade three or four treatment-related events."],
    ["41424028-asia-fatal", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 2 of 42 people on atezolizumab and 0 of 23 people on vinorelbine or gemcitabine experienced fatal adverse events."],
    ["41424028-asia-related-fatal", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 1 of 42 people on atezolizumab and 0 of 23 people on vinorelbine or gemcitabine experienced fatal treatment-related events."],
    ["41424028-asia-serious", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 24 of 42 people on atezolizumab and 8 of 23 people on vinorelbine or gemcitabine experienced serious adverse events."],
    ["41424028-asia-related-serious", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 15 of 42 people on atezolizumab and 7 of 23 people on vinorelbine or gemcitabine experienced serious treatment-related events."],
    ["41424028-asia-special", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 21 of 42 people on atezolizumab and 4 of 23 people on vinorelbine or gemcitabine experienced adverse events of special interest."],
    ["41424028-asia-special-mild", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 19 of 42 people on atezolizumab and 3 of 23 people on vinorelbine or gemcitabine experienced grade one or two events of special interest."],
    ["41424028-asia-special-severe", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 2 of 42 people on atezolizumab and 1 of 23 people on vinorelbine or gemcitabine experienced grade three or four events of special interest."],
    ["41424028-asia-special-fatal", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 0 of 42 people on atezolizumab and 0 of 23 people on vinorelbine or gemcitabine experienced fatal events of special interest."],
    ["41424028-asia-steroid", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, 3 of 42 people on atezolizumab and 1 of 23 people on vinorelbine or gemcitabine experienced events of special interest requiring corticosteroids."],
    ["41424028-asia-stopped", "asia", "treatment-discontinuation", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, adverse events led 6 of 42 people on atezolizumab and 4 of 23 people on vinorelbine or gemcitabine to stop treatment."],
    ["41424028-asia-modified", "asia", "adverse-event", "asiaSafety", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, adverse events led 14 of 42 people on atezolizumab and 14 of 23 people on vinorelbine or gemcitabine to interrupt or change treatment."],
    ["41424028-asia-os-consistency", "asia", "overall-survival", "consistency", "In IPSOS in China and Vietnam for first-line treatment of advanced non-small cell lung cancer when platinum was unsuitable, the authors described the overall survival findings with atezolizumab versus single-agent chemotherapy as consistent with the global trial without reporting a test for a regional difference."],
  ],
});
