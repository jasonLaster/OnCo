import type { Defeater } from "@/lib/reasoning/argument";

/**
 * Reasons to doubt a claim, a result, or a figure on the colorectal decision tool that the program cannot compute for
 * itself: population mismatches on decision cards, superseded cuts still shown on cards and trial pages, derived
 * percentages presented as published figures, and corpus caveats that contradict the primary paper.
 */
const ON = "2026-12-11";

export const defeaters: Defeater[] = [
  { id: "achieve-psn-3y-context", kind: "undercutting", status: "residual",
    target: { claim: "colon-achieve-neuropathy", result: "achieve-psn-3y" }, basis: { result: "achieve-psn-3y" },
    statement: "A secondary outcome in an open-label trial. Duration was randomized, while physicians chose the regimen." },
  {
    id: "colon-achieve-assessment", target: { claim: "colon-achieve-neuropathy" }, kind: "undermining", status: "residual",
    statement: "Patients and clinicians knew the assigned duration. The abstract does not give the numbers assessed for persistent sensory symptoms, so it is unclear how missing assessments affected the rates.",
    basis: { result: "achieve-psn-3y" },
  },
  {
    id: "colon-scot-card-uses-whole-trial-not-stage2",
    target: { result: "scot-dfs-3y-itt-2018" },
    kind: "undercutting",
    statement: "The high-risk stage II card (stage2-no-recommendation) and standard-of-care row quote SCOT's 3-year disease-free survival of 76.7% against 77.1% as evidence for high-risk stage II colon cancer. Those figures come from SCOT's whole-trial intention-to-treat population (mostly stage III and including rectal cancer) from the 2018 report, not from high-risk stage II alone; SCOT's 2026 final report updates whole-trial 5-year disease-free survival to 72.9% in both arms (hazard ratio 0.99), and IDEA's dedicated high-risk stage II pooled analysis (which includes SCOT's stage II patients) did not show non-inferiority of 3 months (hazard ratio 1.17, 80% CI 1.05 to 1.31; 5-year disease-free survival 80.7% against 83.9%).",
    basis: { result: "idea-hrs2-dfs-hr-mitt" },
    status: "open",
  },
  {
    id: "colon-mosaic-card-uses-2004-stage2-3-on-stage3-card",
    target: { claim: "colon-oxaliplatin-dfs-stage2-3" },
    kind: "undermining",
    statement: "The stage III colon card (colon-stage3-capox) quotes MOSAIC's 2004 3-year disease-free survival (78.2% against 72.9%, hazard ratio 0.77), which is the whole-trial estimate combining stage II and stage III rather than stage III alone, and is superseded by MOSAIC's 2009 5-year disease-free survival (73.3% against 67.4%, hazard ratio 0.80) and 2015 10-year stage III overall survival (67.1% against 59.0%, hazard ratio 0.80).",
    basis: { result: "mosaic-dfs-hr-itt-2009" },
    status: "open",
  },
  {
    id: "colon-idea-card-quotes-2018-combined-regimens-for-capox",
    target: { claim: "colon-duration-low-risk" },
    kind: "undercutting",
    statement: "The stage III colon card (colon-stage3-capox) quotes IDEA's 2018 exploratory 3-year disease-free survival for T1-3 N1 across FOLFOX and CAPOX combined (83.1% against 83.3%) immediately beside the recommendation for 3 months of CAPOX. IDEA's 2020 final report gives the T1-3 N1 CAPOX 3-year disease-free survival as 85.2% against 83.2% (hazard ratio 0.87, 95% CI 0.74 to 1.02) and updates the combined T1-3 N1 hazard ratio from 1.01 to 1.04 (95% CI 0.94 to 1.15).",
    basis: { result: "idea-dfs-3y-low-risk-capox-2020" },
    status: "open",
  },
  {
    id: "colon-dynamic-card-prints-derived-decimals",
    target: { claim: "colon-stage2-dynamic-chemo-reduction" },
    kind: "undermining",
    statement: "The stage1-colon card and standard-of-care row give DYNAMIC's fall in adjuvant chemotherapy use to one decimal place. Neither the 2022 NEJM primary report (PMID 35657320) nor the 2025 Nature Medicine 5-year update (PMID 40055522) prints those decimals; both print rounded integers 28% (41 of 147) and 15% (45 of 294). The card's decimals are computed from the counts.",
    basis: { result: "dynamic-chemotherapy-received-itt" },
    status: "open",
  },
  {
    id: "colon-quasar-figures-shown-on-stage1-card-and-modelled",
    target: { claim: "colon-stage2-quasar-fluorouracil" },
    kind: "undercutting",
    statement: "QUASAR's relative risks (0.82 for death, 0.78 for recurrence) come from all 3,239 randomized patients (91% stage II and 71% colon). The model estimated a 3.6% absolute survival improvement assuming 20% mortality at 5 years without chemotherapy. In the decision tool these stage II figures appear on the stage1-colon card because it quotes the combined stage I and low-risk stage II row.",
    basis: { result: "quasar-death-rr-itt" },
    status: "open",
  },
  {
    id: "colon-stage3-card-omits-dmmr-atomic",
    target: { claim: "colon-practice-ng151-stage3-offer" },
    kind: "undercutting",
    statement: "The decision tool asks no question about mismatch repair status and shows the mismatch-repair-proficient standard-of-care row on colon-stage3-capox for all stage 3 colon cancer. For stage III dMMR colon cancer, ATOMIC showed that adding atezolizumab to 6 months of mFOLFOX6 halved recurrence or death (3-year disease-free survival 86.3% against 76.2%, hazard ratio 0.50), which the cited version of NICE NG151 does not cover.",
    basis: { result: "atomic-dfs-hr-itt" },
    status: "open",
  },
  {
    id: "colon-off-label-card-reuses-colon-quote-for-rectal",
    target: { claim: "colon-practice-ng151-off-label" },
    kind: "undercutting",
    statement: "The decision tool displays off-label-note for both colon and rectal stage 3 cancer, but quotes only NICE NG151's colon off-label wording ('capecitabine for 3 months' duration of adjuvant treatment') rather than the rectal off-label wording of the recommendation quoted here ('capecitabine and FOLFOX as adjuvant treatment in rectal cancer').",
    basis: { quote: { label: "NICE NG151, recommendation 1.3.15 off-label note (rectal cancer)", url: "https://www.nice.org.uk/guidance/ng151/chapter/Recommendations", checkedOn: ON,
      text: "In August 2025, the use of some treatments was off label: capecitabine in combination with oxaliplatin (though CAPOX is common in UK clinical practice) capecitabine and FOLFOX as adjuvant treatment in rectal cancer." } },
    status: "open",
  },
  {
    id: "colon-idea-2018-paper-caveat-denies-pooled-neurotoxicity",
    target: { result: "idea-neurotoxicity-grade2-2020" },
    kind: "undermining",
    statement: "OnCo's paper record paper-idea-duration-adjuvant-stage-iii-colon-nejm-2018 states in its caveats that 'Quality of life and neuropathy data are reported in the individual trials rather than in the pooled analysis' and that the risk-group analysis was prespecified. Both statements disagree with the 2018 NEJM paper (PMID 29590544), which explicitly reports pooled grade 2 or higher neurotoxicity (16.6% vs 47.7% with FOLFOX; 14.2% vs 44.9% with CAPOX) and labels the T1-3 N1 versus T4/N2 split exploratory.",
    basis: { result: "idea-neurotoxicity-grade2-capox-2018" },
    status: "open",
  },
  {
    id: "colon-idea-regimen-not-randomized",
    target: { claim: "colon-duration-depends-on-regimen" },
    kind: "undercutting",
    statement: "Across IDEA and SCOT, patients and clinicians chose CAPOX or FOLFOX before duration was randomized. The contrast between 3-month CAPOX (HR 0.98) and 3-month FOLFOX (HR 1.16) is therefore not a randomized comparison of the two regimens, though the same pattern appeared in both stage III and high-risk stage II.",
    basis: { result: "idea-dfs-hr-capox-2020" },
    status: "residual",
  },
  {
    id: "colon-dynamic-iii-deescalation-not-noninferior-limits-ctdna-stage3",
    target: { claim: "colon-ctdna-prognosis-after-surgery" },
    kind: "undercutting",
    statement: "Strong prognostic separation by postoperative ctDNA does not mean acting on ctDNA improves outcomes in stage III colon cancer: in DYNAMIC-III, de-escalation in ctDNA-negative patients did not meet non-inferiority (3-year RFS 85.3% against 88.1%) and escalation in ctDNA-positive patients did not improve 2-year RFS (51% against 61%).",
    basis: { result: "dynamic-iii-rfs-3y-ctdna-negative-deescalation" },
    status: "residual",
  },
];
