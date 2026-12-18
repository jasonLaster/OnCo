import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { absenceClaims } from "./claims-absence";
import { regulatoryClaims } from "./claims-regulatory";
import {
  anyFirst, fitFirst, fitIntactFirst, olderFirst, olderIntactFirst, olderIntactMutatedFirst, olderIntactUnmutatedFirst, olderTp53First,
  olderUnmutatedFirst, postBtk, relapsedBtkNaive, relapsedBtkNaiveTp53, relapsedVenetoclaxNaive, relapsedVenetoclaxNaiveTp53,
} from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;
const line = (id: string, applicability: Notes = {}, overlapNote?: string, inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ result: "cll-" + id, direction: "supports", inference, applicability, overlapNote });
const subgroup = (id: string, notes: Notes = {}) => line(id, notes, undefined, "randomized-subgroup");
const earlier = (id: string, superseded: string, notes: Notes = {}, inference: Line["inference"] = "randomized-comparison") =>
  line(id, { ...notes, superseded }, "Earlier follow-up of the same participants.", inference);
const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const cardiac = "cardiac-event";
const mrd = "mrd-negativity";
const safetyEndpoints: readonly Endpoint[] = [ae, cardiac, "treatment-discontinuation"];
function claim(arm: keyof typeof arms, situation: Situation, endpoint: Endpoint, id: string, statement: string, ...evidence: Line[]): ClaimInput {
  const timed = endpoint === os || endpoint === pfs;
  return {
    id: "cll-" + id, situation, kind: safetyEndpoints.includes(endpoint) ? "safety" : "effect", statement, ...arms[arm],
    outcome: timed ? { endpoint, timeOrigin: "randomization" } : { endpoint },
    evidence: evidence.length ? evidence : [line(id, {}, undefined, "rate-description")],
  };
}

const imprecise = "The confidence interval includes no difference and allows benefit or harm.";
const sameAnalysis = "A different expression of the same participants' outcome at the same data cut.";
const notPrespecified = "The abstract does not state that the subgroup was planned before the data were seen.";
const exploratory = "The subgroup analysis is exploratory.";
const later = (what: string) => `The ${what} report updates this estimate.`;

export const claims: ClaimInput[] = [
  // ---- CLL14: fixed-duration venetoclax with obinutuzumab in older or comorbid patients
  claim("cll14", olderFirst, pfs, "cll14-pfs",
    "In previously untreated disease with coexisting conditions, one year of venetoclax with obinutuzumab prolonged progression-free survival compared with chlorambucil with obinutuzumab after six years of follow-up (hazard ratio 0.40, 95% CI 0.31 to 0.52; median 76.2 versus 36.4 months).",
    line("cll14-pfs-hr-2024"), line("cll14-pfs-median-2024", {}, sameAnalysis),
    earlier("cll14-pfs-hr-2020", later("six-year")), earlier("cll14-pfs-hr-2019", later("six-year"), { immature: "The primary report described 28.1 months of follow-up." })),
  claim("cll14", olderFirst, os, "cll14-os",
    "Six-year overall survival was 78.7% with venetoclax plus obinutuzumab and 69.2% with chlorambucil plus obinutuzumab (hazard ratio 0.69, 95% CI 0.48 to 1.01), and the interval includes no difference.",
    line("cll14-os-hr-2024", { imprecise }), line("cll14-os-6y-2024", {}, sameAnalysis)),
  claim("cll14", olderTp53First, pfs, "cll14-tp53",
    "In patients with a TP53 deletion or mutation, the progression-free survival benefit of venetoclax with obinutuzumab over chlorambucil with obinutuzumab was also seen at the primary report.",
    subgroup("cll14-pfs-tp53-2019", { immature: "The primary report described 28.1 months of follow-up; the later reports do not repeat this subgroup in their abstracts.", subgroup: notPrespecified, analysis: exploratory })),
  claim("cll14", olderUnmutatedFirst, pfs, "cll14-uighv",
    "In patients with unmutated immunoglobulin heavy-chain genes, the progression-free survival benefit of venetoclax with obinutuzumab over chlorambucil with obinutuzumab was also seen at the primary report.",
    subgroup("cll14-pfs-uighv-2019", { immature: "The primary report described 28.1 months of follow-up; the later reports do not repeat this subgroup in their abstracts.", subgroup: notPrespecified, analysis: exploratory })),
  {
    id: "cll-cll14-prognosis", kind: "prognosis", situation: olderFirst, intervention: arms.cll14.intervention,
    statement: "Within the venetoclax plus obinutuzumab arm of CLL14, del(17p), unmutated immunoglobulin heavy-chain genes and lymph nodes of 5 cm or more were independent prognostic factors for shorter progression-free survival.",
    outcome: { endpoint: pfs, timeOrigin: "randomization" },
    evidence: [line("cll14-prognostic-venobi-2024", {}, undefined, "prognostic-association")],
  },
  claim("cll14", olderFirst, ae, "cll14-safety",
    "In CLL14, grade 3 or 4 neutropenia occurred in 52.8% with venetoclax plus obinutuzumab versus 48.1% with chlorambucil plus obinutuzumab, and grade 3 or 4 infections in 17.5% versus 15.0%.",
    line("cll14-neutropenia-2019", {}, undefined, "rate-description"), line("cll14-infection-2019", {}, sameAnalysis, "rate-description")),

  // ---- ELEVATE-TN: continuous acalabrutinib, with or without obinutuzumab
  claim("etAo", olderFirst, pfs, "elevate-tn-ao-pfs",
    "Acalabrutinib with obinutuzumab prolonged progression-free survival compared with obinutuzumab and chlorambucil: 72-month progression-free survival was 78.0% versus 17.2%, and the hazard ratio at 28.3 months was 0.1 (95% CI 0.06 to 0.17).",
    line("elevate-tn-pfs-72m-ao-2025"), line("elevate-tn-pfs-hr-ao-2020", {}, "The earlier follow-up of the same participants, as a hazard ratio."),
    earlier("elevate-tn-pfs-24m-ao-2020", later("six-year"))),
  claim("etA", olderFirst, pfs, "elevate-tn-a-pfs",
    "Acalabrutinib alone prolonged progression-free survival compared with obinutuzumab and chlorambucil: 72-month progression-free survival was 61.5% versus 17.2%, and the hazard ratio at 28.3 months was 0.20 (95% CI 0.13 to 0.3).",
    line("elevate-tn-pfs-72m-a-2025"), line("elevate-tn-pfs-hr-a-2020", {}, "The earlier follow-up of the same participants, as a hazard ratio."),
    earlier("elevate-tn-pfs-24m-a-2020", later("six-year"))),
  claim("etAoVsA", olderFirst, pfs, "elevate-tn-ao-vs-a",
    "In ELEVATE-TN at 74.5 months of follow-up, adding obinutuzumab to acalabrutinib improved progression-free survival compared with acalabrutinib alone (hazard ratio 0.58, P = 0.0229).",
    line("elevate-tn-pfs-hr-ao-vs-a-2025", { analysis: "The comparison of the two acalabrutinib groups was a secondary analysis of a trial designed around the comparison with chlorambucil.", imprecise: "The abstract prints a p value and no confidence interval." })),
  claim("etAo", olderFirst, os, "elevate-tn-ao-os",
    "In ELEVATE-TN at 74.5 months of follow-up, overall survival was longer with acalabrutinib plus obinutuzumab than with obinutuzumab plus chlorambucil (hazard ratio 0.62, P = 0.0349; 72-month overall survival 83.9% versus 74.7%).",
    line("elevate-tn-os-hr-ao-2025", { imprecise: "The abstract prints a p value and no confidence interval." }), line("elevate-tn-os-72m-ao-2025", {}, sameAnalysis)),
  claim("etA", olderUnmutatedFirst, pfs, "elevate-tn-uighv",
    "In ELEVATE-TN patients with unmutated immunoglobulin heavy-chain genes, acalabrutinib with or without obinutuzumab significantly improved progression-free survival compared with obinutuzumab plus chlorambucil (P < 0.0001 for both acalabrutinib arms).",
    subgroup("elevate-tn-pfs-uighv-2025", { subgroup: "The subgroup combines two acalabrutinib groups.", analysis: exploratory })),
  claim("etA", olderTp53First, pfs, "elevate-tn-tp53",
    "In ELEVATE-TN patients with del(17p) or a mutated TP53, acalabrutinib with or without obinutuzumab significantly improved progression-free survival compared with obinutuzumab plus chlorambucil (P <= 0.0009 for both acalabrutinib arms).",
    subgroup("elevate-tn-pfs-tp53-2025", { subgroup: "The subgroup combines two acalabrutinib groups.", analysis: exploratory })),
  claim("etAo", olderFirst, ae, "elevate-tn-safety",
    "In ELEVATE-TN, grade 3 or higher neutropenia occurred in 30% (53 of 178) with acalabrutinib plus obinutuzumab, 9% (17 of 179) with acalabrutinib alone and 41% (70 of 169) with obinutuzumab plus chlorambucil.",
    line("elevate-tn-neutropenia-2020", {}, undefined, "rate-description")),

  // ---- SEQUOIA: continuous zanubrutinib, and the separate non-randomised group with del(17p)
  claim("sequoia", olderIntactFirst, pfs, "sequoia-pfs",
    "In SEQUOIA at 61.2 months of follow-up, zanubrutinib prolonged progression-free survival compared with bendamustine plus rituximab (median not reached versus 44.1 months; hazard ratio 0.29, one-sided P = 0.0001; primary 26.2-month hazard ratio 0.42, 95% CI 0.28 to 0.63).",
    line("sequoia-pfs-hr-2025", { imprecise: "The abstract prints a one-sided p value and no confidence interval." }), line("sequoia-pfs-median-2025", {}, sameAnalysis),
    earlier("sequoia-pfs-hr-2022", later("five-year"), { immature: "The primary report described 26.2 months of follow-up." })),
  claim("sequoia", olderIntactFirst, os, "sequoia-os",
    "Estimated 60-month overall survival was 85.8% with zanubrutinib and 85.0% with bendamustine plus rituximab, so survival did not differ between the groups.",
    line("sequoia-os-60m-2025")),
  claim("sequoia", olderIntactMutatedFirst, pfs, "sequoia-mutated",
    "With mutated immunoglobulin heavy-chain genes, zanubrutinib prolonged progression-free survival compared with bendamustine plus rituximab (hazard ratio 0.40).",
    subgroup("sequoia-pfs-hr-mutated-2025", { imprecise: "The abstract prints a one-sided p value and no confidence interval.", subgroup: "The IGHV subgroups were reported in the five-year update and were not the primary analysis.", analysis: exploratory })),
  claim("sequoia", olderIntactUnmutatedFirst, pfs, "sequoia-unmutated",
    "With unmutated immunoglobulin heavy-chain genes, zanubrutinib prolonged progression-free survival compared with bendamustine plus rituximab (hazard ratio 0.21, 95% CI 0.14 to 0.33).",
    subgroup("sequoia-pfs-hr-unmutated-2025", { subgroup: "The IGHV subgroups were reported in the five-year update and were not the primary analysis.", analysis: exploratory })),
  {
    id: "cll-sequoia-tp53", kind: "rate", situation: olderTp53First, intervention: arms.sequoiaSingle.intervention, comparator: [],
    statement: "In previously untreated disease with del(17p) and/or a TP53 mutation, estimated 60-month progression-free survival with zanubrutinib was 70.7% and overall survival 82.3%, with a response rate of 96.9%, in a group with no comparator.",
    outcome: { endpoint: pfs, timeOrigin: "randomization" },
    evidence: [line("sequoia-tp53-pfs-60m-2026", {}, undefined, "single-arm"), line("sequoia-tp53-os-60m-2026", { endpoint: "Overall survival, reported with the same group." }, sameAnalysis, "single-arm"), line("sequoia-tp53-response-2026", { endpoint: "Response rate, reported with the same group.", timeOrigin: "The response rate is not timed from randomisation." }, sameAnalysis, "single-arm")],
  },
  claim("sequoia", olderIntactFirst, ae, "sequoia-safety",
    "Grade 3 or worse neutropenia occurred in 11% with zanubrutinib and 51% with bendamustine plus rituximab, and adverse events led to death in 5% of each group.",
    line("sequoia-neutropenia-2022", {}, undefined, "rate-description"), line("sequoia-ae-death-2022", {}, sameAnalysis, "rate-description")),
  {
    id: "cll-sequoia-tp53-safety", kind: "safety", situation: olderTp53First, intervention: arms.sequoiaSingle.intervention, comparator: [],
    statement: "In the separate group with del(17p), 17 of 111 patients had grade 3 or worse neutropenia (15%) and adverse events led to death in 3 (3%).",
    outcome: { endpoint: ae },
    evidence: [line("sequoia-c-neutropenia-2022", {}, undefined, "rate-description"), line("sequoia-c-ae-death-2022", {}, sameAnalysis, "rate-description")],
  },
  {
    id: "cll-sequoia-af", kind: "safety", situation: olderFirst, intervention: arms.sequoiaSingle.intervention, comparator: [],
    statement: "In SEQUOIA at 61.2 months of follow-up, the rate of atrial fibrillation in zanubrutinib-treated patients was 7.1%.",
    outcome: { endpoint: ae },
    evidence: [line("sequoia-af-2025", {}, undefined, "rate-description")],
  },

  // ---- GLOW: fixed-duration ibrutinib then venetoclax in older or comorbid patients with intact TP53
  claim("glow", olderIntactFirst, pfs, "glow-pfs",
    "Fixed-duration ibrutinib with venetoclax prolonged progression-free survival compared with chlorambucil plus obinutuzumab (hazard ratio 0.214, 95% CI 0.138 to 0.334 at 46 months), and 66-month progression-free survival was 51.7% versus 18.1%.",
    line("glow-pfs-66m-2026"), line("glow-pfs-hr-2023", {}, "The earlier follow-up of the same participants, as a hazard ratio."),
    earlier("glow-pfs-42m-2023", later("67-month")), earlier("glow-pfs-hr-2022", later("four-year"), { immature: "The primary report described 27.7 months of follow-up." })),
  claim("glow", olderIntactFirst, os, "glow-os",
    "In GLOW at 66 months, overall survival was 79.0% with ibrutinib plus venetoclax versus 60.8% with chlorambucil plus obinutuzumab, with a printed hazard ratio of 0.46 and no interval.",
    line("glow-os-66m-2026", { imprecise: "The abstract prints a hazard ratio without an interval." })),
  claim("glow", olderIntactFirst, mrd, "glow-umrd",
    "Undetectable minimal residual disease in bone marrow was reached in 55.7% with ibrutinib plus venetoclax and 21.0% with chlorambucil plus obinutuzumab.",
    line("glow-umrd-marrow-2022", {}, undefined, "surrogate")),
  claim("glow", olderIntactFirst, ae, "glow-safety",
    "Grade 3 or greater adverse events occurred in 75.5% with ibrutinib plus venetoclax and 69.5% with chlorambucil plus obinutuzumab, with neutropenia in 34.9% and 49.5%, and one treatment-related death with each regimen, the one with ibrutinib plus venetoclax recorded as cardiac failure, pneumonia and sinus node dysfunction.",
    line("glow-ae-grade3-2022", {}, undefined, "rate-description"), line("glow-neutropenia-2022", {}, sameAnalysis, "rate-description"),
    line("glow-treatment-related-deaths-2023", {}, "A later report of the same participants.", "rate-description")),

  // ---- FLAIR: ibrutinib with venetoclax, with duration guided by residual disease, in fit patients
  claim("flair", fitFirst, pfs, "flair-pfs",
    "In fit patients, ibrutinib with venetoclax, with treatment length guided by residual disease, prolonged progression-free survival compared with fludarabine, cyclophosphamide and rituximab at 43.7 months (hazard ratio 0.13, 95% CI 0.07 to 0.24).",
    line("flair-pfs-hr-2024", { immature: "The abstract reports 12 events in the ibrutinib-venetoclax group at 43.7 months.", analysis: "The treatment duration differed by arm, and the ibrutinib-venetoclax arm stopped when residual disease was undetectable." })),
  claim("flair", fitFirst, os, "flair-os",
    "Death occurred in 9 patients given ibrutinib with venetoclax and 25 given fludarabine, cyclophosphamide and rituximab (hazard ratio 0.31, 95% CI 0.15 to 0.67).",
    line("flair-os-hr-2024", { immature: "Overall survival was a secondary endpoint at 43.7 months." })),
  claim("flair", fitFirst, cardiac, "flair-cardiac",
    "Cardiac serious adverse events occurred in 10.7% with ibrutinib plus venetoclax and 0.4% with fludarabine, cyclophosphamide and rituximab.",
    line("flair-cardiac-sae-2024", {}, undefined, "rate-description")),

  // ---- CLL13/GAIA: fixed-duration venetoclax combinations in fit patients without TP53 aberration
  claim("giv", fitIntactFirst, pfs, "cll13-giv-pfs",
    "Venetoclax with obinutuzumab and ibrutinib prolonged progression-free survival compared with chemoimmunotherapy (3-year 90.5% versus 75.5%, hazard ratio 0.32, 97.5% CI 0.19 to 0.54), and 5-year progression-free survival was 81.3% versus 50.7%.",
    line("cll13-pfs-5y-giv-2026"), line("cll13-pfs-hr-giv-2023", {}, "The earlier follow-up of the same participants, as a hazard ratio."),
    earlier("cll13-pfs-3y-giv-2023", later("five-year"))),
  claim("gv", fitIntactFirst, pfs, "cll13-gv-pfs",
    "Venetoclax with obinutuzumab prolonged progression-free survival compared with chemoimmunotherapy (3-year 87.7% versus 75.5%, hazard ratio 0.42, 97.5% CI 0.26 to 0.68), and 5-year progression-free survival was 69.8% versus 50.7%.",
    line("cll13-pfs-5y-gv-2026"), line("cll13-pfs-hr-gv-2023", {}, "The earlier follow-up of the same participants, as a hazard ratio."),
    earlier("cll13-pfs-3y-gv-2023", later("five-year"))),
  claim("rv", fitIntactFirst, pfs, "cll13-rv-pfs",
    "Venetoclax with rituximab did not clearly improve progression-free survival compared with chemoimmunotherapy (3-year 80.8% versus 75.5%, hazard ratio 0.79, 97.5% CI 0.53 to 1.18), and 5-year progression-free survival was 57.4% versus 50.7%.",
    line("cll13-pfs-5y-rv-2026"), line("cll13-pfs-hr-rv-2023", { imprecise }, "The earlier follow-up of the same participants, as a hazard ratio."),
    earlier("cll13-pfs-3y-rv-2023", later("five-year"))),
  claim("givVsGv", fitIntactFirst, pfs, "cll13-giv-vs-gv",
    "In GAIA/CLL13 at a median observation of 63.8 months, adding ibrutinib to venetoclax with obinutuzumab gave longer 5-year progression-free survival than venetoclax with obinutuzumab (81.3% versus 69.8%).",
    line("cll13-pfs-5y-giv-vs-gv-2026"), line("cll13-pfs-giv-vs-gv-2026", {}, sameAnalysis, "randomized-comparison")),
  claim("gv", fitIntactFirst, os, "cll13-gv-os",
    "Overall survival at 5 years did not differ between venetoclax with obinutuzumab (93.6%) and chemoimmunotherapy (90.7%).",
    line("cll13-os-5y-gv-vs-cit-2026", { immature: "Overall survival was a secondary endpoint and the groups had few deaths." })),
  claim("givVsGv", fitIntactFirst, os, "cll13-giv-vs-gv-os",
    "Overall survival at 5 years did not differ between the triplet with ibrutinib (94.3%) and venetoclax with obinutuzumab (93.6%).",
    line("cll13-os-5y-giv-vs-gv-2026", { immature: "Overall survival was a secondary endpoint and the groups had few deaths." })),
  claim("gv", fitIntactFirst, mrd, "cll13-gv-umrd",
    "At month 15, undetectable minimal residual disease was present in 86.5% with venetoclax plus obinutuzumab and 52.0% with chemoimmunotherapy.",
    line("cll13-umrd-m15-gv-2023", {}, undefined, "surrogate")),
  claim("givVsGv", fitIntactFirst, ae, "cll13-infection",
    "Grade 3 and 4 infections were more common with the triplet including ibrutinib (21.2%) than with venetoclax plus obinutuzumab (13.2%), and occurred in 18.5% with chemoimmunotherapy and 10.5% with venetoclax plus rituximab.",
    line("cll13-infection-2023", {}, undefined, "rate-description")),

  // ---- CLL17: fixed-duration venetoclax regimens against continuous ibrutinib
  claim("vo17", anyFirst, pfs, "cll17-vo",
    "In an interim analysis, fixed-duration venetoclax with obinutuzumab was non-inferior to continuous ibrutinib for progression-free survival: 3-year progression-free survival was 81.1% versus 81.0% (hazard ratio 0.87, 98.3% CI 0.54 to 1.41; margin 1.608).",
    line("cll17-pfs-hr-vo-2026", { immature: "The report is a prespecified interim analysis at 34.2 months of follow-up." }), line("cll17-pfs-3y-vo-2026", {}, sameAnalysis)),
  claim("vi17", anyFirst, pfs, "cll17-vi",
    "In an interim analysis, fixed-duration venetoclax with ibrutinib was non-inferior to continuous ibrutinib for progression-free survival: 3-year progression-free survival was 79.4% versus 81.0% (hazard ratio 0.84, 98.0% CI 0.53 to 1.32; margin 1.608).",
    line("cll17-pfs-hr-vi-2026", { immature: "The report is a prespecified interim analysis at 34.2 months of follow-up." }), line("cll17-pfs-3y-vi-2026", {}, sameAnalysis)),
  claim("vo17", anyFirst, os, "cll17-vo-os",
    "In CLL17, 3-year overall survival was 91.5% with venetoclax plus obinutuzumab versus 95.7% with continuous ibrutinib, an interim secondary endpoint not tested for a difference.",
    line("cll17-os-3y-vo-2026", { immature: "Overall survival was a secondary endpoint at an interim analysis." })),
  claim("vi17", anyFirst, os, "cll17-vi-os",
    "In CLL17, 3-year overall survival was 96.0% with venetoclax plus ibrutinib versus 95.7% with continuous ibrutinib, an interim secondary endpoint not tested for a difference.",
    line("cll17-os-3y-vi-2026", { immature: "Overall survival was a secondary endpoint at an interim analysis." })),

  // ---- ALPINE and ELEVATE-RR: second-generation BTK inhibitors against ibrutinib in relapsed disease
  claim("alpine", relapsedBtkNaive, pfs, "alpine-pfs",
    "Zanubrutinib prolonged progression-free survival compared with ibrutinib in relapsed or refractory disease (hazard ratio 0.68, 95% CI 0.54 to 0.84 at 42.5 months), and 24-month progression-free survival was 78.4% versus 65.9% at the first report.",
    line("alpine-pfs-hr-2024"), earlier("alpine-pfs-hr-2023", later("final"), { immature: "The first report described 29.6 months of follow-up." }),
    line("alpine-pfs-24m-2023", {}, "The first report of the same participants, as a landmark rate.")),
  claim("alpine", relapsedBtkNaiveTp53, pfs, "alpine-tp53",
    "With 17p deletion or a TP53 mutation, zanubrutinib prolonged progression-free survival compared with ibrutinib (hazard ratio 0.51, 95% CI 0.33 to 0.78), and 36-month progression-free survival was 59.2% versus 38.5%.",
    line("alpine-pfs-hr-tp53-2024", { subgroup: notPrespecified }, "The 36-month landmark rate comes from a later analysis of the same participants.", "randomized-subgroup"), subgroup("alpine-tp53-pfs-36m-2026", { subgroup: notPrespecified, analysis: exploratory }), earlier("alpine-pfs-hr-tp53-2023", later("final"), { subgroup: notPrespecified }, "randomized-subgroup")),
  claim("alpine", relapsedBtkNaive, "objective-response", "alpine-orr",
    "The overall response rate was 85.6% with zanubrutinib and 75.4% with ibrutinib.",
    line("alpine-orr-2024")),
  claim("alpine", relapsedBtkNaive, os, "alpine-os",
    "Overall survival did not clearly differ between zanubrutinib and ibrutinib (hazard ratio 0.77, 95% CI 0.55 to 1.06), and the interval includes no difference.",
    line("alpine-os-hr-2024", { imprecise })),
  claim("alpine", relapsedBtkNaive, cardiac, "alpine-cardiac",
    "Cardiac events occurred in 25.9% with zanubrutinib and 35.5% with ibrutinib, atrial fibrillation or flutter in 7.1% and 17.0%, and no cardiac deaths occurred with zanubrutinib against 6 with ibrutinib.",
    line("alpine-cardiac-2024", {}, undefined, "rate-description"), line("alpine-af-2024", {}, sameAnalysis, "rate-description"), line("alpine-cardiac-deaths-2024", {}, sameAnalysis, "rate-description")),
  claim("rr", relapsedBtkNaive, pfs, "elevate-rr-pfs",
    "In previously treated disease with del(17p) or del(11q), acalabrutinib was non-inferior to ibrutinib for progression-free survival (hazard ratio 1.00, 95% CI 0.79 to 1.27; median 38.4 months in each group).",
    line("elevate-rr-pfs-hr-2021", { imprecise: "The interval includes no difference, as a non-inferiority result does, and the abstract does not state the margin." }), line("elevate-rr-pfs-median-2021", {}, sameAnalysis)),
  claim("rr", relapsedBtkNaive, os, "elevate-rr-os",
    "Overall survival did not clearly differ between acalabrutinib and ibrutinib (hazard ratio 0.82, 95% CI 0.59 to 1.15), and the interval includes no difference.",
    line("elevate-rr-os-hr-2021", { imprecise })),
  claim("rr", relapsedBtkNaive, cardiac, "elevate-rr-af",
    "In ELEVATE-RR (Byrd et al.), all-grade atrial fibrillation or flutter was lower with acalabrutinib than with ibrutinib (9.4% versus 16.0%, P = 0.02).",
    line("elevate-rr-af-2021", {}, undefined, "rate-description")),
  claim("rr", relapsedBtkNaive, "treatment-discontinuation", "elevate-rr-discontinuation",
    "In ELEVATE-RR (Byrd et al.), treatment discontinuations due to adverse events occurred in 14.7% given acalabrutinib versus 21.3% given ibrutinib.",
    line("elevate-rr-discontinuation-2021", {}, undefined, "rate-description")),

  // ---- MURANO and BRUIN CLL-322: fixed-duration venetoclax with rituximab in relapsed disease
  claim("murano", relapsedVenetoclaxNaive, pfs, "murano-pfs",
    "Two years of venetoclax with rituximab prolonged progression-free survival compared with bendamustine plus rituximab (2-year 84.9% versus 36.3%, hazard ratio 0.17, 95% CI 0.11 to 0.25), with median progression-free survival of 54.7 versus 17.0 months at the final analysis.",
    line("murano-pfs-median-2025", {}, "The final analysis of the same participants as the primary report."), line("murano-pfs-hr-2018"), line("murano-pfs-24m-2018", {}, "The first report of the same participants, as a landmark rate."),
    earlier("murano-pfs-median-2022", later("final"))),
  claim("murano", relapsedVenetoclaxNaive, os, "murano-os",
    "In MURANO, 7-year overall survival was 69.6% with venetoclax plus rituximab versus 51.0% with bendamustine plus rituximab (5-year overall survival 82.1% versus 62.2%, P < 0.0001).",
    line("murano-os-7y-2025", { analysis: "The final analysis includes patients who crossed over or were retreated with venetoclax and rituximab." }), earlier("murano-os-5y-2022", later("final"))),
  claim("murano", relapsedVenetoclaxNaiveTp53, pfs, "murano-17p",
    "With a 17p deletion, venetoclax with rituximab prolonged progression-free survival compared with bendamustine plus rituximab (2-year 81.5% versus 27.8%, hazard ratio 0.13, 95% CI 0.05 to 0.29).",
    line("murano-pfs-hr-17p-2018", { subgroup: notPrespecified, analysis: exploratory }, "The landmark rate comes from the same analysis of the same participants.", "randomized-subgroup"), subgroup("murano-pfs-24m-17p-2018", { subgroup: notPrespecified, analysis: exploratory })),
  claim("murano", relapsedVenetoclaxNaive, ae, "murano-tls",
    "In MURANO, grade 3 or 4 tumour lysis syndrome occurred in 3.1% (6 of 194 patients) given venetoclax plus rituximab.",
    line("murano-tls-2018", {}, undefined, "rate-description")),
  claim("bruin", relapsedVenetoclaxNaive, pfs, "bruin-322-pfs",
    "Adding pirtobrutinib to venetoclax with rituximab prolonged progression-free survival (hazard ratio 0.547, 95% CI 0.400 to 0.748; 24-month 87% versus 72%; median not reached versus 39.7 months).",
    line("bruin-322-pfs-hr-2026", { immature: "The report describes 27.3 months of follow-up, and the median was not reached with the experimental regimen." }), line("bruin-322-pfs-24m-2026", {}, sameAnalysis), line("bruin-322-pfs-median-2026", {}, sameAnalysis)),
  claim("bruin", postBtk, pfs, "bruin-322-prior-btk",
    "In BRUIN CLL-322 (Davids et al.), the progression-free survival benefit of adding pirtobrutinib to venetoclax plus rituximab was consistent in patients previously treated with a covalent BTK inhibitor.",
    subgroup("bruin-322-pfs-prior-btk-2026", { subgroup: "The subgroup result is stated in words in the abstract and not as an estimate." })),
  claim("bruin", relapsedVenetoclaxNaive, ae, "bruin-322-safety",
    "In BRUIN CLL-322 (Davids et al.), grade 3 or higher tumour lysis syndrome occurred in 1% (3 of 316) with pirtobrutinib plus venetoclax and rituximab versus 4% (12 of 311) with venetoclax plus rituximab, grade 3 or higher adverse events in 79% (249 of 316) versus 73% (227 of 311), and any-grade atrial fibrillation or flutter in 3% (11 of 316 versus 8 of 311) in each group.",
    line("bruin-322-tls-2026", {}, undefined, "rate-description"), line("bruin-322-ae-grade3-2026", {}, sameAnalysis, "rate-description"), line("bruin-322-af-2026", { endpoint: "Atrial fibrillation or flutter is one of the cardiac events within the adverse events." }, sameAnalysis, "rate-description")),

  ...regulatoryClaims,
  ...absenceClaims,
];
