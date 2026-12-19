import batch from "../paper-results-fulltext-pool457-w82-2026-12.json";
import type { Situation } from "@/lib/reasoning/situation";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Pool 457 (wave 2026-12-w82), two open-access PubMed Central full texts read from JATS XML:
// - PMID 40045118 (PMC12116382; Chang et al., Nature Metabolism 2025): mostly mouse and cell experiments, with a
//   compassionate-use series of eight people with recurrent or metastatic nasopharyngeal carcinoma. Six chose
//   L-asparaginase before pembrolizumab and two chose anti-PD-1 therapy without it. The Methods call the patients
//   randomised; the flow diagram legend says they chose, and the registry record is non-randomised, so the series is
//   read as uncontrolled. Only the patient results are extracted. Table 1 lists outcomes patient by patient, with no
//   printed counts, so those rows are stated comparisons and carry no tallied numbers. The iRECIST listing is bound to
//   the nasopharyngeal slice as the article's primary outcome. Imaging, Epstein–Barr virus DNA, progression-free
//   survival and the single recorded death stay at paper level: the article prints no figures for them in the text.
// - PMID 33294862 (PMC7691446; Poran et al., Cell Reports Medicine 2020): blood T-cell receptor repertoire and
//   immune-cell phenotypes in 21 people with melanoma from the single-arm NT-001 trial of nivolumab with the
//   personalised neoantigen vaccine NEO-PV-01. The split of progression-free survival by a baseline blood score is
//   bound to the melanoma slice as a prognostic association. The α-chain repeat of that analysis, printed only in the
//   supplement, and the 9-month status of this sample-selected group stay at paper level.

const npcAfterPd1 = {
  cancer: "nasopharyngeal", npcSetting: ["recurrent-or-metastatic"], npcPriorSystemic: ["platinum"], npcPriorPd1: ["given"],
} as const satisfies Situation;
const advancedMelanoma = {
  cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["metastatic-first-line", "metastatic-later-line"],
} as const satisfies Situation;

const designs = {
  asparaginase: {
    slice: "nasopharyngeal-carcinoma",
    population: npcAfterPd1,
    intervention: ["asparaginase", "pembrolizumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "One course of L-asparaginase by injection once a day for 3 or 5 days, followed by pembrolizumab",
  },
  bloodScore: {
    slice: "melanoma-io",
    population: advancedMelanoma,
    intervention: [{ kind: "observation", id: "baseline-blood-immune-score" }],
    comparator: [{ kind: "observation", id: "baseline-blood-immune-score-reference" }],
    comparatorKind: "active",
    regimen: "Nivolumab with the personalised neoantigen peptide vaccine NEO-PV-01 in both groups",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "nasopharyngeal-carcinoma": {
    cohorts: [
      {
        id: "p457-chang-npc",
        n: 8,
        description:
          "Chang compassionate-use series: people with recurrent or metastatic nasopharyngeal carcinoma that had progressed on chemotherapy and anti-PD-1 therapy at Lin-Kou Chang Gung Memorial Hospital, Taiwan, screened between August 2023 and March 2024. Six chose asparaginase then pembrolizumab and two chose anti-PD-1 therapy without asparaginase.",
      },
      {
        id: "p457-chang-npc-combination",
        n: 6,
        containedIn: "p457-chang-npc",
        description: "Chang compassionate-use series, the six people who chose one course of L-asparaginase followed by pembrolizumab.",
      },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "melanoma-io": {
    cohorts: [
      {
        id: "p457-poran-nt001-melanoma",
        n: 21,
        description:
          "Poran blood study: people with unresectable or metastatic melanoma in the single-arm NT-001 trial (NCT02897765) of nivolumab with the personalised neoantigen vaccine NEO-PV-01, who had at least one stored blood sample.",
      },
      {
        id: "p457-poran-pca-tcrb",
        n: 18,
        containedIn: "p457-poran-nt001-melanoma",
        description:
          "Poran blood study, patients in the principal-component analysis of baseline T-cell receptor β-chain features and immune-cell frequencies. The risk table of Figure 4C shows 8 patients with a score below zero and 10 with a score above zero; the text gives no total.",
      },
      {
        id: "p457-poran-pca-tcra",
        n: 17,
        containedIn: "p457-poran-nt001-melanoma",
        description:
          "Poran blood study, patients in the repeat principal-component analysis with T-cell receptor α-chain features. The risk table of Figure S5E shows 8 patients with a score below zero and 9 with a score above zero; the text gives no total.",
      },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool457 = definePool({
  pool: 457,
  results: batch,
  prefix: "p457-",
  additions,
  designs,
  limits: {
    npc: "The patients chose their own treatment, so the groups may differ in ways that affect the result. Only six people had the combination. The two who did not have asparaginase were treated earlier, and the patient table lists chemotherapy with their pembrolizumab. The article does not say when the scans were done, reports no side effects, and gives the response rate only in a figure. The Methods call the patients randomised, which the flow diagram legend and the registry record contradict.",
    score: "Everyone had the same treatment, so this cannot show whether the score marks people who benefit from this treatment or people who do better whatever the treatment. The score was built and tested in the same patients, from measurements the article describes as informative of progression status, and no separate group has checked it. The hazard ratio has no confidence interval. The figure's risk table shows 8 patients with a score below zero and 10 with a score above zero.",
  },
  rules: {
    applicability: () => ({}),
    // The blood score splits people who all had the same treatment, so its claim is about outlook, not an effect of treatment.
    kind: (_, c) => c.design.comparatorKind === "none" ? "effect" : "prognosis",
    inference: (_, c) => c.design.comparatorKind === "none" ? "single-arm" : "prognostic-association",
    uncontrolled: {
      when: () => true,
      note: "There was no randomised comparison group. ",
    },
  },
  readings: [
    ["npc-irecist", "asparaginase", "objective-response", "npc", "In Chang and colleagues' compassionate-use series of recurrent or metastatic nasopharyngeal carcinoma that had progressed on chemotherapy and anti-PD-1 therapy, all but one of the 6 patients who chose a course of asparaginase before pembrolizumab had an immune complete or partial response by iRECIST, and the other had immune-stable disease. Both of the 2 patients who chose anti-PD-1 therapy without asparaginase had unconfirmed progression."],
    ["nt001-pc1-pfs-hr", "bloodScore", "progression-free-survival", "score", "In Poran and colleagues' blood study of people with unresectable or metastatic melanoma given nivolumab with the personalised neoantigen vaccine NEO-PV-01 in the NT-001 trial, median progression-free survival was 6.93 months for those whose baseline blood immune score was below zero and had not been reached at 21.6 months for those whose score was above zero (hazard ratio 0.079, P = 0.0031)."],
  ],
});
