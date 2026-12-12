import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "mnsclc-9la-control", target: { claim: "mnsclc-checkmate-9la-os" }, kind: "undercutting", status: "residual",
    statement: "CheckMate 9LA used chemotherapy alone as the control. It cannot establish a survival advantage over pembrolizumab plus chemotherapy.",
    basis: { quote: { label: "CheckMate 9LA, final analysis, Patients and methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/40446626/",
      text: "randomized to nivolumab plus ipilimumab with chemotherapy (n = 361) or chemotherapy (n = 358)." } },
  },
  {
    id: "mnsclc-227-control", target: { claim: "mnsclc-checkmate-227-negative" }, kind: "undercutting", status: "residual",
    statement: "The reported survival comparison was against chemotherapy alone. The separate nivolumab plus chemotherapy arm does not tell us how dual immunotherapy compares with pembrolizumab plus chemotherapy.",
    basis: { quote: { label: "CheckMate 227, final analysis, Methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/43057628/",
      text: "randomized to nivolumab plus ipilimumab, nivolumab alone (PD-L1 ≥1% only), nivolumab plus chemotherapy (PD-L1 <1% only), or chemotherapy alone." } },
  },
  {
    id: "mnsclc-egfr-common-control", target: { claim: "mnsclc-egfr-comparison" }, kind: "undercutting",
    statement: "Separate osimertinib control groups do not randomize the two combinations against each other. Comparing their hazard ratios cannot identify a superior regimen.",
    basis: { claim: "mnsclc-no-egfr-head-to-head" }, status: "open",
  },
  {
    id: "mnsclc-alk-common-control", target: { claim: "mnsclc-alk-comparison" }, kind: "undercutting",
    statement: "ALEX and CROWN used separate crizotinib groups and different follow-up periods. A direct comparison remains missing.",
    basis: { claim: "mnsclc-no-alk-head-to-head" }, status: "open",
  },
  {
    id: "mnsclc-crown-assessment", target: { claim: "mnsclc-crown-pfs" }, kind: "undercutting",
    statement: "The later investigator analyses extend the follow-up of the same patients. They cannot independently confirm the blinded primary test.",
    basis: { result: "crown-pfs-hr-primary" }, status: "residual",
  },
  {
    id: "mnsclc-keynote-024-crossover", target: { claim: "mnsclc-keynote-024-os" }, kind: "undercutting",
    statement: "Most patients assigned to chemotherapy subsequently received a checkpoint inhibitor. The estimate compares starting strategies.",
    basis: { result: "keynote-024-os-hr-5y" }, status: "residual",
  },
  {
    id: "mnsclc-checkmate-227-secondary", target: { claim: "mnsclc-checkmate-227-negative" }, kind: "undercutting",
    statement: "The primary survival comparison was in the PD-L1 positive stratum. The separate lower-expression estimate should not be read as the primary test or as an approval.",
    basis: { result: "checkmate-227-os-hr-positive" }, status: "residual",
  },
  {
    id: "mnsclc-persee-survival", target: { claim: "mnsclc-persee-pfs" }, kind: "undercutting",
    statement: "Longer time without progression cannot establish a survival benefit when the survival interval includes no difference.",
    basis: { claim: "mnsclc-persee-os" }, status: "residual",
  },
];
