import batch from "../../paper-results-gynae-endometrial-cervical.json";
import type { ClaimInput, Endpoint, ModelInputInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { a18, deficient, firstYear, interlace, later, positive, proficient, recurrent, ruby } from "./situations";
import { noComparison, osPending } from "./claims-absence";
import { regulatoryClaims } from "./claims-regulatory";

const cp = ["carboplatin", "paclitaxel"];
const crt = ["cisplatin", { kind: "radiotherapy" as const, id: "external-beam-and-brachytherapy" }];
const platinum = ["paclitaxel", { kind: "strategy" as const, id: "cisplatin-or-carboplatin" }];
const optionalBev = [...platinum, { kind: "strategy" as const, id: "optional-bevacizumab" }];
const withBev = [...platinum, "bevacizumab"];
export const arms = {
  ruby: { intervention: ["dostarlimab", ...cp], comparator: cp, regimen: "then-dostarlimab" },
  gy018: { intervention: ["pembrolizumab", ...cp], comparator: cp, regimen: "then-pembrolizumab" },
  duo: { intervention: ["durvalumab", ...cp], comparator: cp, regimen: "then-durvalumab" },
  ola: { intervention: ["durvalumab", ...cp, "olaparib"], comparator: cp, regimen: "olaparib-only-during-durvalumab-maintenance" },
  k775: { intervention: ["lenvatinib", "pembrolizumab"], comparator: ["doxorubicin", "paclitaxel"], regimen: "versus-either-doxorubicin-or-paclitaxel" },
  k826: { intervention: ["pembrolizumab", ...optionalBev], comparator: optionalBev },
  bev: { intervention: ["pembrolizumab", ...withBev], comparator: withBev },
  noBev: { intervention: ["pembrolizumab", ...platinum], comparator: platinum },
  a18: { intervention: ["pembrolizumab", ...crt], comparator: crt, regimen: "concurrent-then-maintenance-pembrolizumab" },
  interlace: { intervention: [...cp, ...crt], comparator: crt, regimen: "weekly-induction-before-chemoradiotherapy" },
};

const os = "overall-survival";
const pfs = "progression-free-survival";
const safety = "adverse-event";
type Notes = Record<string, string>;
type Row = {
  arm: keyof typeof arms; situation: Situation; endpoint: Endpoint; id: string; statement: string;
  subgroup?: boolean; notes?: Notes; earlier?: Notes;
};
const interim = { immature: "The authors reported an interim analysis. Further follow-up can change the estimate." };
const duoInterim = { immature: "The report calls overall survival interim, with maturity of about 28%. Further follow-up can change the estimate." };
const imprecise = { imprecise: "The interval includes no difference in survival." };
const nominal = { ...interim, subgroup: "The abstract reports nominal tests within repair groups without establishing a separate confirmatory survival test for each." };
const exploratory = { analysis: "The planned repair subgroup comparisons were exploratory. They do not test whether adding olaparib works differently by repair status." };
const bevNotes = {
  analysis: "This was an exploratory comparison of pembrolizumab with placebo within a treatment subgroup.",
  subgroup: "The report does not establish a separate confirmatory test within this group. Clinicians chose bevacizumab use.",
};

const rows: Row[] = [
  { arm: "ruby", situation: ruby, endpoint: pfs, id: "ruby-pfs",
    statement: "Across RUBY Part One, adding dostarlimab improved progression-free survival versus chemotherapy and placebo (hazard ratio 0.64)." },
  { arm: "ruby", situation: deficient(ruby), endpoint: pfs, id: "ruby-d-pfs", subgroup: true,
    statement: "With deficient repair or high microsatellite instability, progression-free survival at 24 months was 61.4% with dostarlimab and 15.7% with placebo (hazard ratio 0.28)." },
  { arm: "ruby", situation: ruby, endpoint: os, id: "ruby-os", notes: interim, earlier: interim,
    statement: "At the second interim analysis, dostarlimab improved overall survival across RUBY Part One (hazard ratio 0.69)." },
  { arm: "ruby", situation: deficient(ruby), endpoint: os, id: "ruby-d-os", subgroup: true, notes: nominal,
    statement: "The interim survival estimate favoured dostarlimab in the deficient repair or microsatellite instability-high subgroup (hazard ratio 0.32)." },
  { arm: "ruby", situation: proficient(ruby), endpoint: os, id: "ruby-p-os", subgroup: true, notes: { ...nominal, ...imprecise },
    statement: "In the proficient repair or microsatellite stable subgroup, a survival benefit from dostarlimab remained uncertain (hazard ratio 0.79, 95% CI 0.60 to 1.04)." },
  { arm: "gy018", situation: deficient(firstYear), endpoint: pfs, id: "gy018-d-pfs", subgroup: true, notes: interim,
    statement: "In the deficient repair cohort, progression-free survival at 12 months was 74% with pembrolizumab and 38% with placebo (hazard ratio 0.30)." },
  { arm: "gy018", situation: proficient(firstYear), endpoint: pfs, id: "gy018-p-pfs", subgroup: true, notes: interim,
    statement: "In the proficient repair cohort, median progression-free survival was 13.1 months with pembrolizumab and 8.7 with placebo (hazard ratio 0.54)." },

  { arm: "duo", situation: firstYear, endpoint: pfs, id: "duo-pfs",
    statement: "In DUO-E, durvalumab with chemotherapy followed by durvalumab improved progression-free survival versus control (hazard ratio 0.71)." },
  { arm: "ola", situation: firstYear, endpoint: pfs, id: "duo-ola-pfs",
    statement: "In DUO-E, durvalumab with chemotherapy followed by durvalumab and olaparib improved progression-free survival versus control (hazard ratio 0.55)." },
  { arm: "duo", situation: firstYear, endpoint: os, id: "duo-os", notes: { ...duoInterim, ...imprecise },
    statement: "At an interim analysis with about 28% maturity, overall survival favoured durvalumab with chemotherapy over control (hazard ratio 0.77), but the interval includes no difference." },
  { arm: "ola", situation: firstYear, endpoint: os, id: "duo-ola-os", notes: duoInterim,
    statement: "At the same interim analysis, overall survival favoured durvalumab with chemotherapy followed by durvalumab and olaparib over control (hazard ratio 0.59)." },
  { arm: "duo", situation: deficient(firstYear), endpoint: pfs, id: "duo-d-pfs", subgroup: true, notes: exploratory,
    statement: "In the exploratory deficient repair analysis, the hazard ratio for progression or death with durvalumab versus control was 0.42." },
  { arm: "duo", situation: proficient(firstYear), endpoint: pfs, id: "duo-p-pfs", subgroup: true, notes: exploratory,
    statement: "In the exploratory proficient repair analysis, the hazard ratio for progression or death with durvalumab versus control was 0.77." },
  { arm: "ola", situation: deficient(firstYear), endpoint: pfs, id: "duo-ola-d-pfs", subgroup: true, notes: exploratory,
    statement: "In the deficient repair subgroup, the exploratory progression-free survival comparison favoured the strategy including maintenance olaparib versus control (hazard ratio 0.41)." },
  { arm: "ola", situation: proficient(firstYear), endpoint: pfs, id: "duo-ola-p-pfs", subgroup: true, notes: exploratory,
    statement: "In the proficient repair subgroup, the exploratory progression-free survival comparison favoured the strategy including maintenance olaparib versus control (hazard ratio 0.57)." },

  { arm: "k775", situation: later, endpoint: os, id: "k775-os", earlier: interim,
    statement: "After platinum, lenvatinib plus pembrolizumab improved overall survival versus doxorubicin or paclitaxel in the full trial (final hazard ratio 0.65)." },
  { arm: "k775", situation: proficient(later), endpoint: os, id: "k775-p-os", subgroup: true, earlier: interim,
    statement: "With proficient repair, the final survival analysis favoured lenvatinib plus pembrolizumab over chemotherapy (hazard ratio 0.70)." },
  { arm: "k775", situation: later, endpoint: pfs, id: "k775-pfs", earlier: {},
    statement: "The updated progression-free survival comparison favoured lenvatinib plus pembrolizumab overall (hazard ratio 0.56)." },
  { arm: "k775", situation: proficient(later), endpoint: pfs, id: "k775-p-pfs", subgroup: true, earlier: {},
    statement: "With proficient repair, the updated hazard ratio for progression or death was 0.60 with lenvatinib plus pembrolizumab versus chemotherapy." },
  { arm: "k775", situation: later, endpoint: safety, id: "k775-safety",
    statement: "Grade 3 or worse adverse events occurred in 88.9% with lenvatinib plus pembrolizumab and 72.7% with chemotherapy." },

  { arm: "k826", situation: recurrent, endpoint: pfs, id: "k826-pfs", notes: interim,
    statement: "Adding pembrolizumab to chemotherapy with or without bevacizumab improved progression-free survival across the trial (hazard ratio 0.65)." },
  { arm: "k826", situation: positive, endpoint: pfs, id: "k826-positive-pfs", subgroup: true, notes: interim,
    statement: "With a combined positive score of at least 1, median progression-free survival was 10.4 months with pembrolizumab and 8.2 with placebo (hazard ratio 0.62)." },
  { arm: "k826", situation: recurrent, endpoint: os, id: "k826-os", earlier: interim,
    statement: "The final analysis found longer survival with pembrolizumab in the overall trial population (hazard ratio 0.63)." },
  { arm: "k826", situation: positive, endpoint: os, id: "k826-positive-os", subgroup: true, earlier: interim,
    statement: "With a combined positive score of at least 1, median survival was 28.6 months with pembrolizumab and 16.5 with placebo (final hazard ratio 0.60)." },
  { arm: "bev", situation: positive, endpoint: os, id: "k826-with-bev-os", subgroup: true, notes: bevNotes,
    statement: "Among participants with a positive test receiving bevacizumab, the exploratory survival comparison favoured pembrolizumab over placebo (hazard ratio 0.62)." },
  { arm: "noBev", situation: positive, endpoint: os, id: "k826-without-bev-os", subgroup: true, notes: bevNotes,
    statement: "Among participants with a positive test receiving no bevacizumab, the exploratory survival comparison favoured pembrolizumab over placebo (hazard ratio 0.67)." },
  { arm: "k826", situation: recurrent, endpoint: safety, id: "k826-safety",
    statement: "Grade 3 or worse adverse events occurred in 82.4% with pembrolizumab and 75.4% with placebo alongside chemotherapy." },

  { arm: "a18", situation: a18, endpoint: pfs, id: "a18-pfs", notes: interim,
    statement: "For high-risk locally advanced disease, pembrolizumab during and after chemoradiotherapy improved progression-free survival versus placebo (hazard ratio 0.70)." },
  { arm: "a18", situation: a18, endpoint: os, id: "a18-os", notes: interim, earlier: { ...interim, ...imprecise },
    statement: "At the second interim analysis, survival at 36 months was 82.6% with pembrolizumab and 74.8% with placebo (hazard ratio 0.67)." },
  { arm: "a18", situation: a18, endpoint: safety, id: "a18-safety",
    statement: "Grade 3 or worse adverse events occurred in 78% with pembrolizumab and chemoradiotherapy and 70% with placebo and chemoradiotherapy." },
  { arm: "interlace", situation: interlace, endpoint: pfs, id: "interlace-pfs",
    statement: "With induction chemotherapy before chemoradiotherapy, progression-free survival at 5 years was 72% versus 64% with chemoradiotherapy alone (hazard ratio 0.65)." },
  { arm: "interlace", situation: interlace, endpoint: os, id: "interlace-os",
    statement: "In INTERLACE, survival at 5 years was 80% with induction chemotherapy versus 72% without it (hazard ratio 0.60)." },
  { arm: "interlace", situation: interlace, endpoint: safety, id: "interlace-safety",
    statement: "Grade 3 or worse adverse events occurred in 59% with induction before chemoradiotherapy and 48% with chemoradiotherapy alone." },
];

export const claims: ClaimInput[] = [noComparison, ...osPending, ...regulatoryClaims];
export const bindings: ResultBindingInput[] = [];
export const inputs: ModelInputInput[] = [];

// Each claim has exactly one current estimate. Keep previous cuts visible as
// overlapping evidence, but never feed them to the planning model a second time.
const results = new Map(Object.values(batch).flat().map(r => [r.id, r]));
for (const { arm, situation, endpoint, id, statement, subgroup, notes, earlier } of rows) {
  const claim = "gyn-" + id;
  const current = results.get(claim)!;
  const inference = endpoint === safety ? "rate-description" : subgroup ? "randomized-subgroup" : "randomized-comparison";
  const evidence: NonNullable<ClaimInput["evidence"]> = [{ result: claim, direction: "supports", inference, applicability: notes }];
  if (earlier) evidence.push({
    result: claim + "-initial", direction: "supports", inference,
    applicability: { ...earlier, superseded: "The later analysis updates the estimate for this same population and endpoint." },
    overlapNote: "Earlier follow-up of the same randomised participants.",
  });
  claims.push({
    id: claim, situation, statement, ...arms[arm], kind: endpoint === safety ? "safety" : "effect",
    outcome: endpoint === safety ? { endpoint } : { endpoint, timeOrigin: "randomization" }, evidence,
  });
  for (const line of evidence) bindings.push({
    result: line.result!, population: situation, endpoint, ...arms[arm], comparatorKind: "active",
    // KEYNOTE-826 including the bevacizumab subgroups: https://pmc.ncbi.nlm.nih.gov/articles/PMC10722390/
    assay: id.startsWith("k826-") && situation.cervicalCps ? "PD-L1 IHC 22C3 pharmDx (CPS)" : undefined,
  });
  const effect = current.estimate !== undefined;
  inputs.push({
    id: "gyn-input-" + id, use: "gynae-endometrial-cervical-plan", basis: "claim", claim,
    label: current.population + ", " + current.endpoint + (effect ? " HR for " + current.group : " (intervention then control, %)"),
    values: effect ? [current.estimate] : current.groups.map(g => g.percent),
  });
}

// RUBY's overall survival hazard ratio for the whole trial averages two repair groups that did not behave alike. The
// proficient repair stratum is cited against it, so the claim shows where survival benefit was not established.
claims.find(c => c.id === "gyn-ruby-os")!.evidence!.push({
  result: "gyn-ruby-p-os", direction: "disputes", inference: "randomized-subgroup",
  applicability: { ...nominal, ...imprecise },
  overlapNote: "A subgroup of the same randomised participants. Its interval includes no difference.",
});
