import type { Defeater } from "@/lib/reasoning/argument";

function limit(id: string, claim: string, result: string, statement: string): Defeater {
  return { id: "gge-" + id, kind: "undercutting", status: "residual", target: { claim: "gge-" + claim }, basis: { result: "gge-" + result }, statement };
}

export const defeaters: Defeater[] = [
  limit("flot-msi", "flot-os", "msi-os", "The older pooled evidence leaves chemotherapy benefit uncertain in MSI-high tumours. It did not directly test FLOT against surgery alone."),
  limit("mh-msi", "mh-os", "msi-os", "The overall durvalumab result cannot settle the separate question of whether chemotherapy is needed for mismatch repair deficient cancers."),
  limit("response-survival", "k585-pcr", "k585-os", "More complete responses at surgery did not establish a survival advantage."),
  limit("efs-boundary", "k585-efs", "k585-efs-test", "The updated confidence interval excludes no difference, but the trial missed its prespecified significance boundary."),
  limit("neo-denominator", "neo-pcr", "neo-pcr", "Only patients who underwent surgery could have a pathological response assessed. There was no randomised comparison with chemotherapy."),
  limit("inf-denominator", "inf-pcr", "inf-pcr", "The evaluable surgical cohort cannot establish the safety of avoiding surgery after a clinical response."),
  {
    id: "gge-neo-single-arm", kind: "undermining", status: "residual", target: { claim: "gge-neo-pcr" }, basis: { result: "gge-neo-pcr" },
    statement: "NEONIPIGA had no control arm and the rate comes from the 29 patients who had surgery. A response rate from one small uncontrolled group does not show benefit over chemotherapy or survival.",
  },
  {
    id: "gge-inf-single-arm", kind: "undermining", status: "residual", target: { claim: "gge-inf-pcr" }, basis: { result: "gge-inf-pcr" },
    statement: "The neoadjuvant INFINITY cohort had no control arm and the rate comes from 15 evaluable patients. A response rate from one small uncontrolled group does not show benefit over chemotherapy or survival.",
  },
  {
    id: "gge-cm-cps0", kind: "undercutting", status: "residual", target: { claim: "gge-cm-all-os" }, basis: { claim: "gge-cm-cps0-label" },
    statement: "The all-randomised estimate includes people with a combined positive score below 1. For that group the label reports an exploratory estimate whose interval includes no difference.",
  },
  {
    id: "gge-k859-cps0", kind: "undercutting", status: "residual", target: { claim: "gge-k859-os" }, basis: { claim: "gge-k859-cps0-label" },
    statement: "The all-randomised estimate includes people with a combined positive score below 1. For that group the label reports an exploratory estimate whose interval includes no difference.",
  },
  limit("cm-nested", "cm-one-os", "cm-os", "The broader score group includes the primary population. It does not establish how much benefit people with lower positive scores receive."),
  limit("k859-nested", "k859-one-os", "k859-high-os", "The higher score group is part of the positive group. The estimates do not independently confirm a benefit at each score."),
  {
    id: "gge-mh-timing", kind: "undercutting", status: "residual", target: { claim: "gge-mh-os" },
    statement: "The earlier survival analysis missed its statistical boundary. The favourable conclusion rests on the final analysis.",
    basis: { quote: { label: "MATTERHORN initial analysis", url: "https://pubmed.ncbi.nlm.nih.gov/40454643/", checkedOn: "2026-12-11",
      text: "Two-year overall survival was 75.7% in the durvalumab group and 70.4% in the placebo group (piecewise hazard ratio for death during months 0 to 12, 0.99 [95% CI, 0.70 to 1.39], and during the period from month 12 onward, 0.67 [95% CI, 0.50 to 0.90]; P = 0.03 by a stratified log-rank test [exceeding the significance threshold of P<0.0001])." } },
  },
  {
    id: "gge-cm-scores", kind: "undercutting", status: "residual", target: { claim: "gge-cm-all-os" },
    statement: "The later report describes sustained benefit across overlapping analyses. It does not give a separate result for each individual score.",
    basis: { quote: { label: "CheckMate 649 five-year report", url: "https://pubmed.ncbi.nlm.nih.gov/41687718/", checkedOn: "2026-12-11",
      text: "Survival and response benefits were also maintained in patients with PD-L1 CPS ≥1, patients with PD-L1 CPS ≥10, and all randomized patients." } },
  },
  {
    id: "gge-claudin-test", kind: "undercutting", status: "residual", target: { claim: "gge-zol-os" },
    statement: "The trial definition required moderate or strong membrane staining in at least 75% of tumour cells. Any detectable staining alone is insufficient.",
    basis: { quote: { label: "SPOTLIGHT eligibility", url: "https://pubmed.ncbi.nlm.nih.gov/37068504/", checkedOn: "2026-12-11",
      text: "CLDN18.2-positive (defined as ≥75% of tumour cells showing moderate-to-strong membranous CLDN18 staining)" } },
  },
  {
    id: "gge-k811-selection", kind: "undercutting", status: "residual", target: { claim: "gge-k811-os" },
    statement: "The first-line pembrolizumab combination is restricted to tumours with PD-L1 CPS ≥1. The all-patient result does not remove that restriction.",
    basis: { quote: { label: "KEYNOTE-811 final report", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11620791/", checkedOn: "2026-12-11",
      text: "These data supported approval of a new first-line treatment option of pembrolizumab /trastuzumab and chemotherapy for HER2-positive metastatic gastric or gastroesophageal junction with PD-L1 CPS ≥1." } },
  },
  limit("pooled", "zol-os", "spot-os", "The combined analysis includes SPOTLIGHT and GLOW participants. It adds follow-up without providing independent replication."),
  limit("toga-selection", "toga-high-os", "toga-os", "The higher expression comparison was selected after the trial and shares patients with the broader analysis."),
  limit("negative-score", "k811-os", "k811-low-os", "The global survival gain cannot be assumed for tumours with a negative score. That small subgroup estimate is compatible with benefit or harm."),
  {
    id: "gge-ranking", kind: "undercutting", status: "open", target: { claim: "gge-overlap" },
    basis: { claim: "gge-no-zol-vs-k859" },
    statement: "Testing zolbetuximab on top of pembrolizumab cannot determine which antibody to choose when using only one.",
  },
];
