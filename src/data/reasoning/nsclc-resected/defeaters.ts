import type { Defeater } from "@/lib/reasoning/argument";

/**
 * Reasons to doubt a claim, a result or a page that the program cannot find for itself: a card that says more than
 * its source, a quote that no longer matches its page, a later cut computed differently, a trial that points the
 * other way. Each names what it rests on and whether it is answered.
 */
const ON = "2026-12-11";
const NG122 = "https://www.nice.org.uk/guidance/ng122/chapter/Management";
const KEYTRUDA = "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287";

export const defeaters: Defeater[] = [
  {
    id: "nsclc-adaura-early-os", kind: "undercutting", status: "resolved",
    target: { claim: "nsclc-osimertinib-os-egfr" },
    statement: "Overall survival was immature in the initial ADAURA report.",
    basis: { quote: { label: "ADAURA initial report", url: "https://pubmed.ncbi.nlm.nih.gov/32955177/",
      text: "Overall survival data were immature; 29 patients died (9 in the osimertinib group and 20 in the placebo group).", checkedOn: "2026-12-12" } },
    resolution: { statement: "The planned final analysis showed a survival benefit.", basis: { result: "adaura-os-hr-itt-2023" } },
  },
  {
    id: "lung-card-tablet-instead-of-chemotherapy",
    target: { claim: "nsclc-no-rct-osimertinib-instead-of-chemotherapy" },
    kind: "undermining",
    statement: "The perioperative-treatment card of the decision tool for early-stage lung cancer says NICE recommends 'a tablet instead' of chemotherapy where the tumour carries an EGFR or ALK change. That holds for ALK (ALINA compared alectinib with chemotherapy) but not for EGFR: ADAURA gave osimertinib after chemotherapy in 410 of 682 patients and compared it with placebo, and NG122 recommends adjuvant osimertinib without saying it replaces chemotherapy. The card should say 'after or instead of chemotherapy, depending on the change'.",
    basis: { result: "adaura-adjuvant-chemo-use-by-stage" },
    status: "open",
  },
  {
    id: "lung-card-durvalumab-quote-not-on-ng122",
    target: { claim: "nsclc-ng122-neoadjuvant-immunotherapy" },
    kind: "undermining",
    statement: "The perioperative-treatment card quotes, as NICE NG122, 'Durvalumab in combination with platinum-based chemotherapy is recommended as an option for neoadjuvant (then continued alone as adjuvant) treatment ... without EGFR mutations or ALK rearrangements.' That sentence is not on the NG122 management page on the date this quotation was checked; the recommendation quoted here now refers to three appraisals (nivolumab TA1127, durvalumab TA1030, pembrolizumab TA1017) instead. The page still shows a last update in March 2024, as the card's source label does, while citing 2025 and 2026 appraisals. The quote probably comes from TA1030 and should be attributed to it, or replaced with the recommendation quoted here.",
    basis: { quote: { label: "NICE NG122, recommendation 1.6.9", url: NG122, text: "For medicines recommended as options for neoadjuvant treatment with platinum-based chemotherapy (then continued alone as adjuvant treatment) of resectable (tumours at least 4 cm or node positive) NSCLC without epidermal growth factor receptor (EGFR) mutations or anaplastic lymphoma kinase (ALK) rearrangements, see NICE's technology appraisal guidance on: nivolumab (TA1127, 2026) durvalumab (TA1030, 2025) pembrolizumab (TA1017, 2024) .", checkedOn: ON } },
    status: "open",
  },
  {
    id: "lung-card-chemoradiation-not-chemoradiotherapy",
    target: { claim: "nsclc-ng122-durvalumab-after-chemoradiotherapy" },
    kind: "undermining",
    statement: "Two cards (chemoradiotherapy-if-declining-surgery and chemoradiotherapy-then-durvalumab) quote NG122's durvalumab recommendation ending 'after concurrent platinum-based chemoradiation.' The page reads 'chemoradiotherapy'. The meaning is the same; the quotation is not verbatim.",
    basis: { quote: { label: "NICE NG122, recommendation 1.6.18", url: NG122, text: "Durvalumab is recommended as an option for treating locally advanced unresectable NSCLC with PD-L1 expression on 1% or more of tumour cells if disease has not progressed after concurrent platinum-based chemoradiotherapy.", checkedOn: ON } },
    status: "open",
  },
  {
    id: "adaura-eight-year-update-incompletely-followed",
    target: { result: "adaura-os-hr-itt-2026" },
    kind: "undermining",
    statement: "The 2026 ADAURA overall survival update is post hoc and followed 431 of the 558 patients alive at the planned final analysis; the other 127 stay censored at January 2023. If those not followed differ by arm in what happened to them, the eight-year rates are biased. The planned 2023 analysis (hazard ratio 0.49) remains the tested result.",
    basis: { result: "adaura-os-hr-itt-2023" },
    status: "residual",
  },
  {
    id: "impower010-pdl1-50-estimate-changed-model",
    target: { result: "impower010-os-hr-stage-ii-iiia-pdl1-50-2025" },
    kind: "undermining",
    statement: "The 2025 IMpower010 overall survival hazard ratio for PD-L1 50% or more (0.47) is unstratified; the 2023 estimate it supersedes (0.43) was stratified. The later cut changes the model as well as the follow-up, so the difference between the two is not only the effect of more time.",
    basis: { result: "impower010-os-hr-stage-ii-iiia-pdl1-50-2023" },
    status: "residual",
  },
  {
    id: "pearls-pdl1-50-points-the-other-way",
    target: { claim: "nsclc-atezolizumab-os-pdl1-50" },
    kind: "rebutting",
    statement: "If high PD-L1 picked out who benefits from an adjuvant checkpoint antibody, PEARLS should have shown its clearest effect in PD-L1 50% or more. It showed none that reached significance (disease-free survival hazard ratio 0.82, 95% CI 0.57 to 1.18), while the whole trial did (0.76). The PD-L1 assays and the drugs differ, and a cross-trial comparison settles nothing, but the two trials do not agree on PD-L1 as the selector.",
    basis: { result: "keynote-091-dfs-hr-tps-50-2022" },
    status: "open",
  },
  {
    id: "anvil-no-effect-in-pdl1-50",
    target: { claim: "nsclc-atezolizumab-os-pdl1-50" },
    kind: "rebutting",
    statement: "ANVIL found no disease-free survival effect of adjuvant nivolumab in PD-L1 50% or more (hazard ratio 0.86, 95% CI 0.59 to 1.25) in disease without sensitizing EGFR or ALK variants: a second checkpoint antibody in the same high-PD-L1 group without the signal IMpower010 shows.",
    basis: { result: "anvil-dfs-hr-pdl1-50-2026" },
    status: "open",
  },
  {
    id: "adaura-chemotherapy-subgroups-earliest-cut-only",
    target: { claim: "nsclc-osimertinib-dfs-after-chemotherapy" },
    kind: "undermining",
    statement: "The with- and without-chemotherapy estimates (0.16 and 0.23) are from the 2020 data cut. The 2023 disease-free survival update and the overall survival report give these subgroups only in forest plots, which were not readable here (the update's tables are images; the overall survival paper is not open access). No overall survival estimate by prior chemotherapy is carried.",
    basis: { result: "adaura-dfs-hr-itt-2022" },
    status: "residual",
  },
  {
    id: "keynote-671-2023-efs-was-interim",
    target: { result: "keynote-671-efs-hr-itt-2023" },
    kind: "undermining",
    statement: "OnCo's record of the 2023 KEYNOTE-671 event-free survival hazard ratio (0.58) was labelled co-primary with no sign that it was an interim analysis. The 2024 report calls it the first interim analysis.",
    basis: { result: "keynote-671-os-hr-itt-2024" },
    status: "resolved",
    resolution: { statement: "The record now carries maturity final: false, and the 2024 and 2026 estimates name it in supersedes.", basis: { result: "keynote-671-efs-hr-itt-2024" } },
  },
  {
    id: "perioperative-and-adjuvant-clocks-differ",
    target: { claim: "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io" },
    kind: "undercutting",
    statement: "Setting CheckMate 816 (neoadjuvant only) beside KEYNOTE-671 or AEGEAN (before and after) to estimate what the adjuvant year adds crosses trials with different stages, chemotherapy, cycles and drugs; and the adjuvant trials' clocks start after surgery and chemotherapy, months after the perioperative trials' clocks start. No estimate of the adjuvant phase can be read off these trials.",
    basis: { result: "checkmate-816-os-hr-final-2025" },
    status: "residual",
  },
  {
    id: "keytruda-label-adjuvant-cut-is-later-than-paper",
    target: { claim: "nsclc-pembrolizumab-adjuvant-after-chemotherapy" },
    kind: "undermining",
    statement: "The label reports median disease-free survival of 58.7 against 34.9 months in the chemotherapy subgroup. The PEARLS paper also reports results for the whole population. These populations differ and the label gives no cutoff date, so the subgroup estimate cannot replace the overall one.",
    basis: { quote: { label: "KEYTRUDA US prescribing information, section 14", url: KEYTRUDA, text: "Median in months (95% CI) 58.7 (39.2, NR) 34.9 (28.6, NR) Hazard ratio Based on the unstratified univariate Cox regression model (95% CI) 0.73 (0.60, 0.89)", checkedOn: ON } },
    status: "residual",
  },
];
