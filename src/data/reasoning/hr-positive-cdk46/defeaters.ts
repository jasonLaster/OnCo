import type { Defeater } from "@/lib/reasoning/argument";

/**
 * Reasons to doubt a claim or a result in the adjuvant CDK4/6 slice that the program cannot compute from result
 * metadata alone: why the four trials split (drug pharmacology, continuous vs intermittent schedule, duration,
 * population risk, early discontinuation), open-label censoring, descriptive overall survival, exploratory
 * residual-disease subgroups, and existing corpus trial records that have fallen behind the 2026 reports.
 */
const ON = "2026-12-11";

export const defeaters: Defeater[] = [
  {
    id: "hrpos-cdk46-split-drug-schedule-duration",
    target: { claim: "hrpos-cdk46-class-idfs" },
    kind: "undercutting",
    statement: "monarchE's neoadjuvant analysis attributes the divergence between abemaciclib and palbociclib (PENELOPE-B) to three differences at once: stronger CDK4 selectivity and senescence induction, continuous daily dosing rather than 21 days on and 7 off, and two years of treatment rather than one. Ribociclib later succeeded in NATALEE on a 21-of-28-day schedule for three years, so intermittent dosing alone does not explain palbociclib's failure, leaving drug pharmacology and duration unresolved.",
    basis: {
      quote: {
        label: "Martin et al., monarchE neoadjuvant chemotherapy analysis, JAMA Oncol 2022 (PMID 35653145), Discussion",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9164117/",
        text: "Differences in the schedules of administration and the pharmacological properties of both drugs may have influenced the different outcomes. Abemaciclib was administered continuously,7 while palbociclib was administered for 21 days, followed by 7 days of no use.8 The treatment duration also differed between monarchE and Penelope-B, with abemaciclib being administered for 2 years and palbociclib for 1 year.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "hrpos-cdk46-split-population-selection",
    target: { claim: "hrpos-cdk46-class-idfs" },
    kind: "undercutting",
    statement: "The four trials enrolled different risk groups: monarchE required high-risk node-positive disease, NATALEE and PALLAS took broader stage II to III disease (NATALEE admitting high-risk node-negative patients), and PENELOPE-B required residual disease after neoadjuvant chemotherapy with a high CPS-EG score. In PALLAS's 5-year analysis, however, no subgroup benefited by stage, nodal burden, grade, prior chemotherapy or clinical risk, so lower baseline risk alone does not account for palbociclib's null result.",
    basis: {
      quote: {
        label: "Mayer et al., PALLAS 5-year follow-up, Ann Oncol 2026 (PMID 41110701), abstract",
        url: "https://pubmed.ncbi.nlm.nih.gov/41110701/",
        text: "No significant iDFS benefit of palbociclib was observed in any subgroup, including analyses by anatomic stage, T-stage, N-stage, tumor grade, prior (neo)adjuvant chemotherapy, age, or clinical risk.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "hrpos-pallas-discontinuation-hypothesis-refuted",
    target: { claim: "hrpos-palbociclib-no-idfs-benefit-pallas" },
    kind: "undercutting",
    statement: "42.2% of patients who started palbociclib in PALLAS (1,199 of 2,840) stopped before two years, 27.2% (772) for adverse effects, more than twice the adverse-event discontinuation rate in monarchE (18.5%) or NATALEE (20.2%), raising the objection that under-exposure caused the null result.",
    basis: { result: "pallas-palbociclib-early-discontinuation" },
    status: "resolved",
    resolution: {
      statement: "Mayer et al. (J Clin Oncol 2022, PMID 34995105) found no association between longer palbociclib duration or exposure intensity of 70% or more and invasive disease-free survival, and an inverse-probability-weighted per-protocol analysis still showed no benefit (hazard ratio 0.89, 95% CI 0.72 to 1.11).",
      basis: { result: "pallas-idfs-hr-weighted-per-protocol" },
    },
  },
  {
    id: "hrpos-natalee-open-label-censoring-imbalance",
    target: { claim: "hrpos-ribociclib-idfs-stage-ii-iii" },
    kind: "undermining",
    statement: "NATALEE was open-label and more patients assigned to the aromatase inhibitor alone withdrew consent at randomization (201, 7.9%, against 84, 3.3%, on ribociclib; overall 5-year censoring 17.3% against 13.3%). Baseline characteristics of withdrawn patients were similar to those who remained, and sensitivity analyses by the authors and the FDA did not materially change the invasive disease-free survival estimate, but differential early withdrawal remains a residual feature of the open-label design.",
    basis: {
      quote: {
        label: "Crown et al., NATALEE 5-year follow-up, ESMO Open 2025 (PMID 41320342), Discussion",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12684762/",
        text: "An imbalance of censoring at randomization was observed, with balanced numbers thereafter throughout the study. Baseline disease characteristics of the patients who withdrew consent at randomization were similar to those of patients who remained in the study, suggesting no prognostic differences. Sensitivity analyses at this 5-year time point assessing the durability of the iDFS result under various event and censoring patterns found no meaningful difference in efficacy outcomes versus the intention-to-treat analysis.",
        checkedOn: ON,
      },
    },
    status: "residual",
  },
  {
    id: "hrpos-natalee-os-descriptive-only",
    target: { claim: "hrpos-ribociclib-os-stage-ii-iii" },
    kind: "undermining",
    statement: "NATALEE's 6-year overall survival hazard ratio of 0.809 (95% CI 0.661 to 0.989, nominal one-sided P = 0.019) is described by its authors as a prespecified descriptive analysis rather than a formal alpha-controlled boundary crossing, and the published abstract reports only the 2.1-point 6-year difference without the arm-level survival percentages.",
    basis: { result: "natalee-os-hr-itt-6y" },
    status: "open",
  },
  {
    id: "hrpos-monarche-nac-exploratory-early-cut",
    target: { claim: "hrpos-abemaciclib-idfs-residual-after-nac" },
    kind: "undercutting",
    statement: "The neoadjuvant-chemotherapy report of monarchE (Martin et al., JAMA Oncol 2022, PMID 35653145) is an exploratory, non-alpha-controlled analysis from the July 2020 primary-outcome cut at a median follow-up of 19 months, without complete pre- and post-chemotherapy tumour records for residual cancer burden scoring; in PENELOPE-B, an early curve separation in residual disease vanished by 42.8 months.",
    basis: {
      quote: {
        label: "Martin et al., monarchE neoadjuvant chemotherapy analysis, JAMA Oncol 2022 (PMID 35653145), Limitations",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9164117/",
        text: "The subgroup analyses are exploratory, as they were not sufficiently powered nor α controlled for statistical testing. Additionally, complete information on the tumor characteristics before and after NAC were not required; thus, further analyses by residual disease should be interpreted with caution.",
        checkedOn: ON,
      },
    },
    status: "open",
  },
  {
    id: "hrpos-penelope-b-exploratory-subgroups",
    target: { claim: "hrpos-palbociclib-no-benefit-residual-penelope-b" },
    kind: "undermining",
    statement: "Two exploratory subgroups in PENELOPE-B pointed toward palbociclib: post hoc lobular histology (invasive disease-free survival hazard ratio 0.52, 95% CI 0.28 to 0.97) and premenopausal women whose chosen endocrine partner was tamoxifen with ovarian suppression (0.52, 0.27 to 1.02), while premenopausal women overall showed no benefit (0.95). Both are unconfirmed hypothesis-generating subsets and do not overturn the negative trial.",
    basis: { result: "penelope-b-idfs-hr-lobular-2025" },
    status: "residual",
  },
  {
    id: "hrpos-pallas-subsequent-cdk46-confounds-os",
    target: { claim: "hrpos-palbociclib-no-idfs-benefit-pallas", result: "pallas-os-5y-itt-2026" },
    kind: "undercutting",
    statement: "After recurrence in PALLAS, twice as many patients in the endocrine-therapy-alone arm received a CDK4/6 inhibitor as in the palbociclib arm (65.7% against 33.0%), which bears on the 5-year overall survival comparison even though invasive disease-free survival itself did not improve.",
    basis: { result: "pallas-subsequent-cdk46-after-recurrence-2026" },
    status: "residual",
  },
  {
    id: "hrpos-monarche-2024-errata-unread",
    target: { claim: "hrpos-abemaciclib-idfs-earlier-landmarks" },
    kind: "undermining",
    statement: "Rastogi et al. (J Clin Oncol 2024, PMID 38194616) has two published errata (PMIDs 38687953 and 39561312) whose texts were not read for this extraction, and Table 1 in the PMC full text labels the 5-year invasive disease-free survival row 'Five-year event rate'. The 2026 7-year report supersedes its hazard ratio, but the 5-year rates remain open to verification against the errata.",
    basis: { result: "monarche-idfs-5y-itt-2024" },
    status: "open",
  },
  {
    id: "hrpos-monarche-trial-record-stale-os",
    target: { result: "monarche-os-hr-itt-2024" },
    kind: "undermining",
    statement: "OnCo's monarchE trial record (src/data/trials.ts) still states that overall survival is 'trending favourably but not yet significant' and asks whether the benefit becomes a survival benefit, while stopping at the 5-year 2024 iDFS hazard ratio of 0.68. The 2026 primary overall survival analysis (PMID 41110697, already in the corpus as paper-monarche-ann-oncol-2026-update) met its prespecified significance boundary (hazard ratio 0.842, 95% CI 0.722 to 0.981, P = 0.027; 7-year overall survival 86.8% against 85.0%).",
    basis: { result: "monarche-os-hr-itt-2026" },
    status: "resolved",
    resolution: {
      statement: "The abemaciclib survival claim cites the 2026 primary overall survival report; the monarchE summary and outcomes in src/data/trials.ts still need updating.",
      basis: { claim: "hrpos-abemaciclib-os-node-positive" },
    },
  },
  {
    id: "hrpos-natalee-trial-record-stale-cut",
    target: { result: "natalee-idfs-hr-itt-2023-interim" },
    kind: "undermining",
    statement: "OnCo's NATALEE trial record (src/data/trials.ts) still leads with the 2023 interim hazard ratio of 0.75 and lists a 4-year hazard ratio of 0.715 (CI 0.609 to 0.84) citing ClinicalTrials.gov rather than the peer-reviewed 4-year JAMA Oncology paper (hazard ratio 0.72, 95% CI 0.61 to 0.84, PMID 40996773) or the 5-year (0.716, PMID 41320342) and 6-year (iDFS 0.741, OS 0.809, PMID 42918423) reports.",
    basis: { result: "natalee-idfs-hr-itt-6y" },
    status: "resolved",
    resolution: {
      statement: "The ribociclib claims cite the 6-year report and the peer-reviewed 4-year rates; the NATALEE summary and outcomes in src/data/trials.ts still need updating.",
      basis: { claim: "hrpos-ribociclib-idfs-stage-ii-iii" },
    },
  },
];
