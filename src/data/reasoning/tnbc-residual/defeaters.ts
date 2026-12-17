import type { Defeater } from "@/lib/reasoning/argument";

/**
 * Reasons to doubt a claim or a result that the program cannot find for itself: a result that points the other way,
 * a page that says more than its source, a record that has drifted from the paper. Each names what it rests on and
 * whether it is answered.
 */
export const defeaters: Defeater[] = [
  {
    id: "foxc1-points-both-ways",
    target: { claim: "capecitabine-benefit-non-basal" },
    kind: "rebutting",
    statement: "Two trials read FOXC1, a basal-like marker, in opposite directions. In GEICAM/CIBOMA capecitabine helped FOXC1-defined non-basal-like tumours (distant relapse-free survival hazard ratio 0.44, 95% CI 0.25 to 0.76) and not basal-like ones (0.82, 0.55 to 1.22). In SYSUCC-001 it helped FOXC1-high tumours (disease-free survival hazard ratio 0.33, 95% CI 0.16 to 0.68) and not FOXC1-low ones. If basal biology predicted no benefit, SYSUCC-001's FOXC1-high result should not exist.",
    basis: { result: "sysucc-001-dfs-hr-foxc1-high" },
    status: "open",
  },
  {
    id: "foxc1-ciboma-agrees-with-non-basal",
    target: { claim: "capecitabine-benefit-non-basal" },
    kind: "undermining",
    statement: "GEICAM/CIBOMA's own FOXC1 reading agrees with its immunohistochemical and PAM50 readings, so the non-basal claim rests on one trial read three ways, not on three trials.",
    basis: { result: "geicam-ciboma-foxc1-drfs-hr-nonblbc" },
    status: "residual",
  },
  {
    id: "create-x-subgroup-rates-have-no-time-point",
    target: { result: "create-x-os-rate-tnbc" },
    kind: "undermining",
    statement: "The quoted CREATE-X sentence reports overall survival of 78.8% versus 70.3% in the triple-negative subgroup without specifying when survival was assessed. Assigning a time point to these rates would require a separate source.",
    basis: { quote: { label: "CREATE-X, N Engl J Med 2017 (PMID 28564564), abstract", url: "https://pubmed.ncbi.nlm.nih.gov/28564564/", text: "Among patients with triple-negative disease, the rate of disease-free survival was 69.8% in the capecitabine group versus 56.1% in the control group (hazard ratio for recurrence, second cancer, or death, 0.58; 95% CI, 0.39 to 0.87), and the overall survival rate was 78.8% versus 70.3% (hazard ratio for death, 0.52; 95% CI, 0.30 to 0.90).", checkedOn: "2026-12-11" } },
    status: "open",
  },
  {
    id: "olympia-os-note-is-the-2022-cut",
    target: { result: "olympia-os-hr-itt-2022" },
    kind: "undermining",
    statement: "OnCo's OlympiA trial note gives overall survival as hazard ratio 0.68 (98.5% CI 0.47 to 0.97) from the 2022 interim analysis. The 2026 report gives 0.72 (95% CI 0.56 to 0.93). The note is correct for its date but is the figure a reader finds first.",
    basis: { result: "olympia-os-hr-itt-2026" },
    status: "resolved",
    resolution: { statement: "The olaparib survival claim cites the 2026 cut, and the gates fail any claim that rests only on a superseded cut. The trial note still needs its update.", basis: { claim: "olaparib-os-gbrca-residual-without-io" } },
  },
  {
    id: "keynote-522-2020-efs-was-interim",
    target: { result: "keynote-522-efs-hr-itt-2020" },
    kind: "undermining",
    statement: "The 2020 KEYNOTE-522 event-free survival hazard ratio (0.63, 95% CI 0.43 to 0.93) was labelled a primary analysis in the corpus. The abstract gives it at the first interim analysis; it is now labelled interim, and the 2022 estimate supersedes it.",
    basis: { result: "keynote-522-efs-hr-itt-2022" },
    status: "resolved",
    resolution: { statement: "Relabelled interim in the corpus; the 2022 result names it in supersedes.", basis: { result: "keynote-522-efs-hr-itt-2022" } },
  },
  {
    id: "a-brave-til-hazard-ratio-printed-two-ways",
    target: { result: "a-brave-ddfs-3y-stratum-b-high-baseline-til" },
    kind: "undermining",
    statement: "OnCo's A-BRAVE record gives the residual-disease, high-TIL distant disease-free survival result as hazard ratio 0.20, which matches the abstract of the TIL paper (PMID 42467210). The same paper's discussion gives 0.31 for the same comparison, and its results give 0.31 for high TILs across both strata. The extraction records the landmark rates only, with the conflict noted, until the authors' figure is checked.",
    basis: { result: "a-brave-ddfs-hr-high-baseline-til-both-strata" },
    status: "open",
  },
  {
    id: "lee-lvi-rcb3-observational-confounding",
    target: { claim: "capecitabine-association-by-lvi-rcb3-risk" },
    kind: "undercutting",
    statement: "Treatment with capecitabine in the Lee et al. cohort was non-randomized and unadjusted, the risk groups were derived on the same dataset, and the 2-factor difference did not reach statistical significance (P = 0.066).",
    basis: { result: "lee-dfs-5y-capecitabine-2-factor-residual-tnbc" },
    status: "open",
  },
  {
    id: "capecitabine-os-early-tnbc-pooled-subtypes",
    target: { claim: "capecitabine-os-early-tnbc" },
    kind: "undercutting",
    statement: "The individual-patient meta-analysis hazard ratio (0.837) pools capecitabine-addition trials across all breast cancer subtypes and both neoadjuvant and adjuvant settings; SYSUCC-001's 10-year overall survival interval crosses no difference (0.45 to 1.01) in a post-hoc update.",
    basis: { result: "gbg-ipd-capecitabine-os-hr-addition" },
    status: "residual",
  },
  {
    id: "capecitabine-after-io-extrapolation-untested",
    // Aimed at the assumption that carries the effect across, not at the claim's own retrospective lines.
    target: { claim: "capecitabine-effect-carries-over-after-io", assumption: "ratio-holds-after-io" },
    kind: "undercutting",
    statement: "No randomized trial has tested adjuvant capecitabine after neoadjuvant pembrolizumab; retrospective cohorts where prior pembrolizumab was absent, unrecorded, or unspecified show mixed overall survival estimates across settings.",
    basis: { claim: "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab" },
    status: "open",
  },
  {
    id: "olaparib-after-io-extrapolation-untested",
    target: { claim: "olaparib-effect-carries-over-after-io", assumption: "ratio-holds-after-io" },
    kind: "undercutting",
    statement: "OlympiA enrolled before neoadjuvant pembrolizumab was licensed so no participant received it; whether adjuvant olaparib's relative effect holds after neoadjuvant pembrolizumab or alongside adjuvant pembrolizumab has not been tested in a randomized trial.",
    basis: { claim: "no-rct-olaparib-after-neoadjuvant-io" },
    status: "open",
  },
];
