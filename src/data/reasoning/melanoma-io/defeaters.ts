import type { Defeater } from "@/lib/reasoning/argument";
import { DREAMSEQ_BOUNDARY, DREAMSEQ_PRIOR_ADJUVANT, NADINA_ARM_A } from "./quotes";

/**
 * Reasons to doubt a claim or a result that the program cannot find for itself. Each names what it rests on and
 * whether it is answered.
 */
export const defeaters: Defeater[] = [
  {
    id: "nadina-efs-short-follow-up",
    target: { claim: "mel-nadina-efs" },
    kind: "undermining",
    statement: "NADINA was read at a median follow-up of 9.9 months and its abstract gives no overall survival. Event-free survival this early shows recurrence was delayed; it does not yet show that fewer people die of melanoma, which is the question OpACIN's small randomized comparison also leaves open.",
    basis: { result: "nadina-efs-hr-2024" },
    status: "residual",
  },
  {
    id: "nadina-arm-a-gave-targeted-therapy",
    target: { claim: "mel-nadina-efs" },
    kind: "undercutting",
    statement: "In NADINA's neoadjuvant arm, people without a major pathological response whose melanoma carried a BRAF V600E or V600K mutation had adjuvant dabrafenib plus trametinib instead of nivolumab. The arm measures a strategy that includes targeted therapy for some, not ipilimumab plus nivolumab alone; the claim describes it as a strategy for that reason.",
    basis: { quote: NADINA_ARM_A },
    status: "residual",
  },
  {
    id: "dreamseq-stopped-on-secondary-analysis",
    target: { claim: "mel-dreamseq-io-first", result: "dreamseq-os-2y" },
    kind: "undermining",
    statement: "DREAMseq's protocol-specified test of 2-year overall survival did not cross its efficacy boundary; the monitoring committee closed the trial on a Kaplan-Meier analysis that did, at 59% of the planned information. A trial stopped early for benefit tends to overstate the size of the difference, though its direction held at three years in the same report.",
    basis: { quote: DREAMSEQ_BOUNDARY },
    status: "residual",
  },
  {
    id: "dreamseq-few-completed-the-sequence",
    target: { claim: "mel-dreamseq-io-first" },
    kind: "undercutting",
    statement: "Only 73 of 265 patients started the second regimen, so DREAMseq mostly compares which treatment was given first. What it shows about the second step rests on a small, selected group.",
    basis: { result: "dreamseq-crossover" },
    status: "residual",
  },
  {
    id: "dreamseq-excluded-adjuvant-pd1",
    target: { claim: "mel-dreamseq-io-first" },
    kind: "undercutting",
    statement: "DREAMseq excluded anyone whose adjuvant treatment had included a PD-1 or CTLA-4 antibody or a BRAF or MEK inhibitor. For someone whose melanoma returns after the adjuvant nivolumab, pembrolizumab or dabrafenib plus trametinib described in this slice, the trial does not say which order is better, and no randomized trial found here does.",
    basis: { quote: DREAMSEQ_PRIOR_ADJUVANT },
    status: "open",
  },
  {
    id: "relativity-os-test-already-spent",
    target: { claim: "mel-relatlimab-os" },
    kind: "undermining",
    statement: "RELATIVITY-047's one formal test of overall survival missed its threshold in 2023. The later intervals that exclude no difference are descriptive and were not tested, so they should not be read as a confirmed survival gain.",
    basis: { result: "relativity-047-os-hr-2023" },
    status: "residual",
  },
  {
    id: "checkmate-238-comparator-was-active",
    target: { claim: "mel-adjuvant-nivolumab-vs-ipilimumab-os" },
    kind: "undercutting",
    statement: "CheckMate-238 compared nivolumab with ipilimumab, itself an active adjuvant drug, not with observation. Its survival result does not say whether adjuvant nivolumab lengthens life against no adjuvant treatment, and KEYNOTE-054's seven-year report gives no overall survival for pembrolizumab against placebo.",
    basis: { result: "checkmate-238-os-hr-9y" },
    status: "residual",
  },
];
