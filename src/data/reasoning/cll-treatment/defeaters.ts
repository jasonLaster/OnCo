import type { Defeater } from "@/lib/reasoning/argument";

const glowCardiac = {
  label: "Cardiac events in the context of fixed-duration ibrutinib-venetoclax, review", checkedOn: "2026-12-11",
  url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12532165/",
  text: "The GLOW trial of ibrutinib plus the Bcl-2 inhibitor venetoclax as the first-line, fixed-duration treatment of CLL in elderly patients reported a number of cardiac and sudden deaths; these have been cited by many to downplay the otherwise unprecedented efficacy of this treatment.",
};

export const defeaters: Defeater[] = [
  {
    id: "cll-glow-cardiac-deaths", kind: "undercutting", status: "open", target: { claim: "cll-glow-safety" },
    statement: "A 2025 review of cardiac events with ibrutinib plus venetoclax states that GLOW reported a number of cardiac and sudden deaths, and that these have been cited to downplay the regimen's efficacy. The trial report counts one treatment-related death on the regimen, and the review's own framing shows the weight of the cardiac deaths is contested. The safety claim here does not settle the cardiac risk for older people or those with heart disease.",
    basis: { quote: glowCardiac },
  },
  {
    id: "cll-flair-cardiac-vs-survival", kind: "undercutting", status: "residual", target: { claim: "cll-flair-os" },
    statement: "Overall survival was a secondary endpoint at 43.7 months and rests on 9 deaths with ibrutinib plus venetoclax and 25 with fludarabine, cyclophosphamide and rituximab. The same report finds cardiac serious adverse events far more often with ibrutinib plus venetoclax, so a survival advantage at this length of follow-up does not rule out a later cardiac cost.",
    basis: { result: "cll-flair-cardiac-sae-2024" },
  },
  {
    id: "cll-flair-tp53-gap", kind: "undermining", status: "open", target: { claim: "cll-flair-pfs" },
    statement: "The abstract does not state how people with deletion 17p or a TP53 mutation were handled in the comparison with fludarabine, cyclophosphamide and rituximab. The estimate is read here as covering fit patients with TP53 status left open, and it may not describe TP53-altered disease.",
    basis: { result: "cll-flair-pfs-hr-2024" },
  },
  {
    id: "cll-elevate-rr-scope", kind: "undermining", status: "residual", target: { claim: "cll-elevate-rr-pfs" },
    statement: "ELEVATE-RR enrolled only people with del(17p) or del(11q) confirmed by a central laboratory. The estimate describes that group and does not cover relapsed disease without either deletion, which this model leaves open.",
    basis: { result: "cll-elevate-rr-pfs-hr-2021" },
  },
  {
    id: "cll-cll17-interim", kind: "undercutting", status: "residual", target: { claim: "cll-cll17-vo" },
    statement: "CLL17 reports a prespecified interim analysis at 34.2 months of follow-up, and its continuous arm is ibrutinib. The non-inferiority finding does not show that fixed-duration venetoclax with obinutuzumab matches continuous acalabrutinib or zanubrutinib.",
    basis: { result: "cll-cll17-pfs-hr-vo-2026" },
  },
  {
    id: "cll-cll17-vi-interim", kind: "undercutting", status: "residual", target: { claim: "cll-cll17-vi" },
    statement: "CLL17 reports a prespecified interim analysis at 34.2 months of follow-up, and its continuous arm is ibrutinib. The non-inferiority finding does not show that fixed-duration venetoclax with ibrutinib matches continuous acalabrutinib or zanubrutinib.",
    basis: { result: "cll-cll17-pfs-hr-vi-2026" },
  },
  {
    id: "cll-cll17-survival-immature", kind: "undercutting", status: "residual", target: { claim: "cll-cll17-vo-os" },
    statement: "Overall survival in CLL17 is a secondary endpoint at an interim analysis. The percentages are printed without a comparison, so they do not show that fixed-duration treatment gives the same or different survival.",
    basis: { result: "cll-cll17-os-3y-vo-2026" },
  },
  {
    id: "cll-murano-btk-history", kind: "undermining", status: "residual", target: { claim: "cll-murano-pfs" },
    statement: "The abstract does not say how many MURANO patients had received a BTK inhibitor. The estimate may not describe people whose disease progressed on one. BRUIN CLL-322 gives randomised data for venetoclax with rituximab after a covalent BTK inhibitor, in its control arm.",
    basis: { result: "cll-murano-pfs-hr-2018" },
  },
  {
    id: "cll-cll14-survival-interval", kind: "undercutting", status: "residual", target: { claim: "cll-cll14-os" },
    statement: "The interval for the six-year survival hazard ratio includes no difference, so the trial does not show that one year of venetoclax with obinutuzumab prolongs survival. Its benefit is in the time to progression.",
    basis: { result: "cll-cll14-os-hr-2024" },
  },
  {
    id: "cll-sequoia-tp53-no-comparator", kind: "undermining", status: "residual", target: { claim: "cll-sequoia-tp53" },
    statement: "The 60-month figures for deletion 17p or TP53 mutation come from a group with no comparison. They show what happened to people given zanubrutinib, not what they would have gained over another treatment.",
    basis: { result: "cll-sequoia-tp53-pfs-60m-2026" },
  },
  {
    id: "cll-cll13-tp53-excluded", kind: "undermining", status: "residual", target: { claim: "cll-cll13-gv-pfs" },
    statement: "CLL13 enrolled fit patients without a TP53 aberration. The estimate does not describe people with deletion 17p or a TP53 mutation, who were not randomised in this trial.",
    basis: { result: "cll-cll13-pfs-hr-gv-2023" },
  },
  {
    id: "cll-glow-os-no-interval", kind: "undercutting", status: "residual", target: { claim: "cll-glow-os" },
    statement: "The abstract prints the 66-month survival hazard ratio without an interval, and the trial was not powered for overall survival. The difference is reported but its precision is unknown from the source read.",
    basis: { result: "cll-glow-os-66m-2026" },
  },
  {
    id: "cll-bruin-322-venetoclax-control", kind: "undercutting", status: "residual", target: { claim: "cll-bruin-322-pfs" },
    statement: "BRUIN CLL-322 compares pirtobrutinib added to venetoclax with rituximab against venetoclax with rituximab, not against a continuous BTK inhibitor. It does not show that the three-drug regimen is better than continuing a BTK inhibitor.",
    basis: { result: "cll-bruin-322-pfs-hr-2026" },
  },
];
