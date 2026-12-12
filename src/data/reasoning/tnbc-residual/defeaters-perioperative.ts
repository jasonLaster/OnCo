import type { Defeater } from "@/lib/reasoning/argument";

/**
 * Reasons to doubt the early and perioperative claims that the program cannot find for itself: who a comparison
 * leaves out, what a trial did not randomize, and where a count from one cancer or one design is carried to another.
 */
export const perioperativeDefeaters: Defeater[] = [
  {
    id: "kn522-pcr-placebo-no-pembro",
    target: { claim: "pembrolizumab-efs-after-pcr" },
    kind: "undercutting",
    statement: "The placebo arm had no pembrolizumab at all, so this is not stopping against continuing.",
    basis: { result: "keynote-522-efs-hr-rcb0" },
    status: "residual",
  },
  {
    id: "kn522-pcr-no-os",
    target: { claim: "pembrolizumab-efs-after-pcr" },
    kind: "undermining",
    statement: "The overall survival report gives no figure for the complete-response group.",
    basis: { result: "keynote-522-os-60m-itt" },
    status: "open",
  },
  {
    id: "geparnuevo-small-phase-ii",
    target: { claim: "geparnuevo-neoadjuvant-only-survival" },
    kind: "undercutting",
    statement: "Small phase II of durvalumab with no adjuvant arm; survival differed more than response.",
    basis: { result: "geparnuevo-idfs-hr-itt-2026" },
    status: "residual",
  },
  {
    id: "cape-trials-not-after-io",
    target: { claim: "capecitabine-dfs-early-tnbc" },
    kind: "undercutting",
    statement: "None tested residual disease after neoadjuvant pembrolizumab; the meta-analysis pools all subtypes.",
    basis: { claim: "capecitabine-effect-carries-over-after-io" },
    status: "residual",
  },
  {
    id: "carbo-trials-no-io",
    target: { claim: "carboplatin-raises-pcr" },
    kind: "undercutting",
    statement: "Neither trial gave immunotherapy; a complete response is a surrogate.",
    basis: { result: "calgb-40603-pcr-breast-carboplatin" },
    status: "residual",
  },
  {
    id: "neopact-single-arm",
    target: { claim: "neopact-anthracycline-free" },
    kind: "undermining",
    statement: "Single arm, against an assumed 50% historical rate; the planned gain was not reached.",
    basis: { result: "neopact-pcr-rate" },
    status: "residual",
  },
  {
    id: "bre12-prognostic-not-predictive",
    target: { claim: "ctdna-prognosis-bre12-158" },
    kind: "undercutting",
    statement: "Prognostic, not predictive: no benefit from directed therapy in the same trial.",
    basis: { quote: { label: "BRE12-158, J Clin Oncol 2022 (PMID 34910554), abstract", url: "https://pubmed.ncbi.nlm.nih.gov/34910554/", text: "Circulating tumor DNA status remained a significant predictor of outcome with some patients demonstrating clearance with postneoadjuvant therapy.", checkedOn: "2026-12-11" } },
    status: "residual",
  },
  {
    id: "lead-time-not-survival",
    target: { claim: "ctdna-lead-time-garcia-murillas" },
    kind: "undercutting",
    statement: "A lead time shows no survival gain; subtypes were mixed.",
    basis: { result: "garcia-murillas-ctdna-lead-time-combined" },
    status: "residual",
  },
  {
    id: "c-trak-small-arm-closed",
    target: { claim: "ctdna-triggered-pembrolizumab-c-trak-tn" },
    kind: "undermining",
    statement: "Observation arm closed; only 5 started pembrolizumab.",
    basis: { result: "c-trak-tn-sustained-clearance-on-pembrolizumab" },
    status: "residual",
  },
  {
    id: "kn522-qol-no-alpha",
    target: { claim: "kn522-quality-of-life" },
    kind: "undermining",
    statement: "No alpha assigned; later scores come from patients still responding.",
    basis: { result: "keynote-522-qol-ghs-diff-neoadjuvant-wk21" },
    status: "residual",
  },
  {
    id: "irae-no-comparator",
    target: { claim: "irae-rates-real-world" },
    kind: "undermining",
    statement: "Retrospective, no comparator; any-grade rates range from 31% to 57.5%.",
    basis: { result: "us-19-site-irae-any-grade" },
    status: "residual",
  },
  {
    id: "melanoma-irae-transport",
    target: { claim: "chronic-irae-melanoma" },
    kind: "undercutting",
    statement: "Melanoma on anti-PD-1 alone; chronic events need survival and 12 weeks off treatment.",
    basis: { result: "melanoma-adjuvant-anti-pd1-chronic-irae" },
    status: "residual",
  },
];
