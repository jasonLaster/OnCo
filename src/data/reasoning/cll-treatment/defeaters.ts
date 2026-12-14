import type { Defeater } from "@/lib/reasoning/argument";

const glowCardiac = {
  label: "Cardiac events in the context of fixed-duration ibrutinib-venetoclax, review", checkedOn: "2026-12-11",
  url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12532165/",
  text: "The GLOW trial of ibrutinib plus the Bcl-2 inhibitor venetoclax as the first-line, fixed-duration treatment of CLL in elderly patients reported a number of cardiac and sudden deaths; these have been cited by many to downplay the otherwise unprecedented efficacy of this treatment.",
};

const glowEligibility = {
  label: "ClinicalTrials.gov NCT03462719 (GLOW), exclusion criteria", checkedOn: "2026-12-11",
  url: "https://clinicaltrials.gov/study/NCT03462719",
  text: "Presence of deletion of the short arm of chromosome 17 (del17p) or known TP53 mutation",
};
const alpineEligibility = {
  label: "ClinicalTrials.gov NCT03734016 (ALPINE), exclusion criteria", checkedOn: "2026-12-11",
  url: "https://clinicaltrials.gov/study/NCT03734016",
  text: "Prior treatment with a (Burton's Kinase) BTK inhibitor",
};
const cll13Comparator = {
  label: "ClinicalTrials.gov NCT02950051 (CLL13), standard chemoimmunotherapy arm", checkedOn: "2026-12-11",
  url: "https://clinicaltrials.gov/study/NCT02950051",
  text: "Patients older than 65 years: 6 cycles (q28d) of Bendamustine + Rituximab (BR)",
};
const cll13Statement = (what: string) =>
  `CLL13's control arm was fludarabine, cyclophosphamide and rituximab for patients up to a set age and bendamustine with rituximab for older patients, and the reports pool them as chemoimmunotherapy. The ${what} therefore compares against a mixed control, and it does not isolate the comparison with fludarabine, cyclophosphamide and rituximab alone.`;

export const defeaters: Defeater[] = [
  {
    id: "cll-glow-cardiac-deaths", kind: "undercutting", status: "open", target: { claim: "cll-glow-safety" },
    statement: "A review of cardiac events with ibrutinib plus venetoclax states that GLOW reported a number of cardiac and sudden deaths, and that these have been cited to downplay the regimen's efficacy. The trial report counts one treatment-related death on the regimen, and the review's own framing shows the weight of the cardiac deaths is contested. The safety claim here does not settle the cardiac risk for older people or those with heart disease.",
    basis: { quote: glowCardiac },
  },
  {
    id: "cll-flair-cardiac-vs-survival", kind: "undercutting", status: "residual", target: { claim: "cll-flair-os" },
    statement: "Overall survival was a secondary endpoint resting on few deaths in either group. The same report finds cardiac serious adverse events far more often with ibrutinib plus venetoclax, so an early survival advantage does not rule out a later cardiac cost.",
    basis: { result: "cll-flair-cardiac-sae-2024" },
  },
  {
    id: "cll-flair-tp53-gap", kind: "undermining", status: "open", target: { claim: "cll-flair-pfs" },
    statement: "The abstract does not state how people with a deletion of the chromosome arm that carries TP53, or a TP53 mutation, were handled in the comparison with fludarabine, cyclophosphamide and rituximab. The estimate is read here as covering fit patients with TP53 status left open, and it may not describe TP53-altered disease.",
    basis: { result: "cll-flair-pfs-hr-2024" },
  },
  {
    id: "cll-elevate-rr-scope", kind: "undermining", status: "residual", target: { claim: "cll-elevate-rr-pfs" },
    statement: "ELEVATE-RR enrolled only people with del(17p) or del(11q) confirmed by a central laboratory. The estimate describes that group and does not cover relapsed disease without either deletion, which this model leaves open.",
    basis: { result: "cll-elevate-rr-pfs-hr-2021" },
  },
  {
    id: "cll-cll17-interim", kind: "undercutting", status: "residual", target: { claim: "cll-cll17-vo" },
    statement: "CLL17 reports a prespecified interim analysis, and its continuous arm is ibrutinib. The non-inferiority finding does not show that fixed-duration venetoclax with obinutuzumab matches continuous acalabrutinib or zanubrutinib.",
    basis: { result: "cll-cll17-pfs-hr-vo-2026" },
  },
  {
    id: "cll-cll17-vi-interim", kind: "undercutting", status: "residual", target: { claim: "cll-cll17-vi" },
    statement: "CLL17 reports a prespecified interim analysis, and its continuous arm is ibrutinib. The non-inferiority finding does not show that fixed-duration venetoclax with ibrutinib matches continuous acalabrutinib or zanubrutinib.",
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
    statement: "CLL13 enrolled fit patients without a TP53 aberration. The estimate does not describe people with a deletion of the chromosome arm that carries TP53, or a TP53 mutation, who were not randomised in this trial.",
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
  {
    id: "cll-glow-tp53-excluded", kind: "undermining", status: "residual", target: { claim: "cll-glow-pfs" },
    statement: "GLOW excluded people with deletion 17p or a known TP53 mutation, so the progression-free survival advantage over chlorambucil with obinutuzumab does not describe them. It is read here as covering older or comorbid patients with intact TP53 only.",
    basis: { quote: glowEligibility },
  },
  {
    id: "cll-glow-os-tp53-excluded", kind: "undermining", status: "residual", target: { claim: "cll-glow-os" },
    statement: "GLOW excluded people with deletion 17p or a known TP53 mutation, so the overall survival estimate does not describe them either.",
    basis: { quote: glowEligibility },
  },
  {
    id: "cll-alpine-venetoclax-exposed", kind: "undermining", status: "open", target: { claim: "cll-alpine-pfs" },
    statement: "ALPINE excluded patients previously given a BTK inhibitor, and the registry criteria read here neither exclude nor require earlier venetoclax, so the share of venetoclax-exposed patients is not known from the sources read. The estimate against ibrutinib is therefore indirect for people whose disease returned after venetoclax, and it says nothing about people who had received both a BTK inhibitor and venetoclax.",
    basis: { quote: alpineEligibility },
  },
  {
    id: "cll-alpine-cardiac-venetoclax-exposed", kind: "undermining", status: "open", target: { claim: "cll-alpine-cardiac" },
    statement: "The cardiac comparison comes from ALPINE, which excluded a previous BTK inhibitor and whose registry criteria neither exclude nor require earlier venetoclax. It is indirect for venetoclax-exposed patients and does not measure first-line risk.",
    basis: { quote: alpineEligibility },
  },
  {
    id: "cll-elevate-rr-af-relapsed-only", kind: "undermining", status: "residual", target: { claim: "cll-elevate-rr-af" },
    statement: "The atrial fibrillation comparison comes from relapsed or refractory disease with del(17p) or del(11q), not from people starting treatment. It is cited against first-line ibrutinib as indirect evidence only, and no first-line comparison of cardiac events was read here.",
    basis: { result: "cll-elevate-rr-af-2021" },
  },
  {
    id: "cll-cll13-comparator-mixed-gv", kind: "undercutting", status: "residual", target: { claim: "cll-cll13-gv-pfs" },
    statement: cll13Statement("venetoclax with obinutuzumab estimate"),
    basis: { quote: cll13Comparator },
  },
  {
    id: "cll-cll13-comparator-mixed-giv", kind: "undercutting", status: "residual", target: { claim: "cll-cll13-giv-pfs" },
    statement: cll13Statement("triplet estimate"),
    basis: { quote: cll13Comparator },
  },
];
