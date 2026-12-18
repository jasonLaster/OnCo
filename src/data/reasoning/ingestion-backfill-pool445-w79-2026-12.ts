import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool445-w79-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// Pool 445 (wave 2026-12-w79):
// - PMID 32379280 (PMC7206536; Chen et al., JAMA Oncol 2020; CCTG CO.26, NCT02870920): open-label randomised phase 2
//   trial of durvalumab plus tremelimumab with best supportive care versus best supportive care alone (2:1) in 180
//   patients with refractory metastatic colorectal cancer. Overall survival, progression-free survival, the
//   microsatellite-stable and exploratory plasma tumour mutation burden subgroups, and grade 3 or higher adverse
//   events are wired into metastatic-colorectal. Medians, disease control, the single partial response, the
//   interaction test, the prognostic tumour mutation burden hazard ratio in the control arm, fatigue and
//   hypothyroidism rows stay unbound at paper level: no endpoint token matches disease control, and the control-arm
//   and interaction rows are not treatment comparisons.
// - PMID 41862707 (PMC13099640; van Putten et al., Nat Med 2026): single-centre retrospective cohort of routine
//   tumour-normal whole-genome sequencing in solid cancers at the Netherlands Cancer Institute (888 suitable samples,
//   723 patients with consent for patient-level analysis). Feasibility, actionability, treatment uptake, cancer of
//   unknown primary diagnosis, germline variant and overall utility proportions, and the non-randomised overall
//   survival hazard ratios, stay unbound: no slice covers a pan-cancer sequencing strategy and the survival contrasts
//   are unadjusted comparisons of received treatment, not a treatment effect.

const laterLineCrc: Situation = {
  cancer: "colorectal",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
};

const mssLaterLineCrc: Situation = { ...laterLineCrc, mismatchRepair: ["proficient"] };

const additions = {
  "metastatic-colorectal": {
    claims: [],
    bindings: [],
    defeaters: [],
    cohorts: [
      {
        id: "p445-co26-itt",
        n: 180,
        description:
          "CCTG CO.26 intention-to-treat population: patients with refractory metastatic colorectal cancer randomised 2:1 to durvalumab plus tremelimumab with best supportive care (119) or best supportive care alone (61) between August 2016 and June 2017.",
      },
      {
        id: "p445-co26-safety",
        n: 179,
        containedIn: "p445-co26-itt",
        description:
          "CCTG CO.26 safety population: 118 patients who received at least one dose of durvalumab plus tremelimumab and 61 assigned to best supportive care alone. One patient assigned to the combination did not receive it.",
      },
      {
        id: "p445-co26-mss",
        containedIn: "p445-co26-itt",
        description:
          "CCTG CO.26 patients with microsatellite-stable, mismatch repair proficient tumours. The paper does not print the arm sizes for this subgroup in the text.",
      },
      {
        id: "p445-co26-mss-tmb",
        n: 163,
        containedIn: "p445-co26-mss",
        description:
          "CCTG CO.26 microsatellite-stable patients with plasma tumour mutation burden measured on baseline cell-free DNA.",
      },
      {
        id: "p445-co26-mss-tmb-high",
        n: 35,
        containedIn: "p445-co26-mss-tmb",
        description:
          "CCTG CO.26 microsatellite-stable patients with plasma tumour mutation burden of 28 variants per megabase or more, a threshold derived from the same data in an exploratory analysis.",
      },
    ],
  },
} as const;

const designs = {
  co26: {
    slice: "metastatic-colorectal",
    population: laterLineCrc,
    intervention: ["durvalumab", "tremelimumab"],
    comparator: [],
    comparatorKind: "observation",
    regimen: "Durvalumab plus tremelimumab with best supportive care versus best supportive care alone",
  },
  co26Mss: {
    slice: "metastatic-colorectal",
    population: mssLaterLineCrc,
    intervention: ["durvalumab", "tremelimumab"],
    comparator: [],
    comparatorKind: "observation",
    regimen: "Durvalumab plus tremelimumab with best supportive care versus best supportive care alone, microsatellite-stable tumours",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  os:
    "The trial was open label and used a looser significance threshold than is conventional. The treatment group had more women and more Asian patients, and the best supportive care group had fewer treatments after progression, which the authors say may favour the treatment group.",
  pfs:
    "Progression-free survival was a secondary endpoint measured on scans at fixed intervals in an open-label trial. The interval crosses no effect, so the data cannot rule out a small benefit or a small harm.",
  mss:
    "This subgroup is defined by tumour biology, and the paper does not say it was planned before the trial. It reports no test of whether the benefit differs between microsatellite-stable tumours and the rest, and almost all patients had microsatellite-stable tumours. The abstract and the Results text print slightly different lower bounds for the interval.",
  tmb:
    "The mutation burden threshold was chosen from these same patients by a minimum P value method, so the estimate is likely to look better than it would in new patients. The interaction test did not reach the conventional level of significance, and the subgroup is small.",
  ae:
    "The trial was open label. Adverse events are counted by treatment actually received, so this is not an intention-to-treat comparison. The Results text and Table 2 print different percentages for the treatment group, and the counts match Table 2.",
} as const;

export const pool445 = definePool({
  pool: 445,
  prefix: "p445-",
  results: batch,
  additions,
  designs,
  limits,
  readings: [
    [
      "co26-os-hr",
      "co26",
      "overall-survival",
      "os",
      "In CCTG CO.26, a randomised phase 2 trial in refractory metastatic colorectal cancer after all available standard therapies, adding durvalumab plus tremelimumab to best supportive care was associated with longer overall survival than best supportive care alone: median 6.6 versus 4.1 months, hazard ratio 0.72 (90% confidence interval 0.54 to 0.97; P = .07).",
    ],
    [
      "co26-pfs-hr",
      "co26",
      "progression-free-survival",
      "pfs",
      "In CCTG CO.26, progression-free survival in refractory metastatic colorectal cancer did not differ between durvalumab plus tremelimumab with best supportive care and best supportive care alone: hazard ratio 1.01 (90% confidence interval 0.76 to 1.34; P = .97).",
    ],
    [
      "co26-os-mss-hr",
      "co26Mss",
      "overall-survival",
      "mss",
      "In CCTG CO.26, among patients with microsatellite-stable, mismatch repair proficient refractory metastatic colorectal cancer, durvalumab plus tremelimumab with best supportive care was associated with longer overall survival than best supportive care alone: hazard ratio 0.66 (90% confidence interval 0.48 to 0.89; P = .02).",
    ],
    [
      "co26-os-tmb-high-hr",
      "co26Mss",
      "overall-survival",
      "tmb",
      "In an exploratory CCTG CO.26 analysis of 35 patients with microsatellite-stable refractory metastatic colorectal cancer and plasma tumour mutation burden of 28 or more, durvalumab plus tremelimumab was associated with longer overall survival than best supportive care alone: hazard ratio 0.34 (90% confidence interval 0.18 to 0.63; P = .004).",
    ],
    [
      "co26-ae-grade3",
      "co26",
      "adverse-event",
      "ae",
      "In CCTG CO.26, 75 of 118 patients given durvalumab plus tremelimumab and 12 of 61 given best supportive care alone had at least one adverse event of grade 3 or higher (P < .001).",
    ],
  ],
});
