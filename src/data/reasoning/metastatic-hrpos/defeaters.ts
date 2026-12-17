import type { Defeater } from "@/lib/reasoning/argument";

const checkedOn = "2026-12-11";
export const defeaters: Defeater[] = [
  {
    id: "mhrpos-cross-trial-ranking", kind: "undercutting", status: "open",
    target: { claim: "mhrpos-class-os" }, basis: { claim: "mhrpos-palbociclib-os" },
    statement: "Separate placebo comparisons cannot establish a survival difference between inhibitors. Missing survival outcomes in PALOMA-2 further limit comparison across trials.",
  },
  {
    id: "mhrpos-paloma-missing", kind: "undermining", status: "residual",
    target: { claim: "mhrpos-palbociclib-os" }, basis: { result: "mhrpos-pal2-os" },
    statement: "Survival status was unknown for 13.3% on palbociclib and 21.2% on placebo. Recovering some outcomes does not establish equivalence.",
  },
  {
    id: "mhrpos-solar-transport", kind: "undercutting", status: "open",
    target: { claim: "mhrpos-alpelisib-pfs" },
    statement: "The size of the SOLAR-1 benefit specifically after a CDK4/6 inhibitor remains uncertain. BYLieve cohort A studied that sequence without a randomised fulvestrant control.",
    basis: { quote: { label: "BYLieve cohort A, republished analysis, Methods", url: "https://pubmed.ncbi.nlm.nih.gov/39637900/", checkedOn,
      text: "This ongoing, phase 2, multicentre, open-label, non-comparative study enrolled patients with hormone receptor-positive, HER2-negative, advanced breast cancer with tumour PIK3CA mutation, following progression on or after previous therapy, including CDK4/6 inhibitors, from 114 study locations (cancer centres, medical centres, university hospitals, and hospitals) in 18 countries worldwide." } },
  },
  {
    id: "mhrpos-repeat-abemaciclib", kind: "undercutting", status: "residual",
    target: { claim: "mhrpos-switch-pfs" },
    statement: "The postMONARCH estimate mainly describes patients switching from a different CDK4/6 inhibitor. It gives limited evidence for repeating abemaciclib itself.",
    basis: { quote: { label: "postMONARCH, previous therapy", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11936477/", checkedOn,
      text: "Palbociclib (n = 217; 59%) and ribociclib (n = 122; 33%) were the most commonly used previous CDK4/6i; fewer patients received previous abemaciclib (n = 28; 8%)." } },
  },
  {
    id: "mhrpos-co-mutation-ranking", kind: "undercutting", status: "open",
    target: { claim: "mhrpos-dual-translation", assumption: "effect-independent-of-other-mutation" }, basis: { claim: "mhrpos-no-dual-comparison" },
    statement: "The ESR1 and pathway-defined groups can overlap. The hazard ratios against different endocrine controls do not rank options for the overlap.",
  },
  {
    id: "mhrpos-shared-payload-class", kind: "undercutting", status: "open",
    target: { claim: "mhrpos-adc-translation", assumption: "sensitivity-unchanged-after-first-conjugate" },
    statement: "Different payloads inhibit the same enzyme. Cross-resistance is plausible, but observational outcomes on a later line cannot identify its cause or establish that the second drug will fail.",
    basis: { quote: { label: "Mai et al., sequential conjugates, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/40440568/", checkedOn,
      text: "Both carry topoisomerase-1-inhibiting payloads, and it is unknown whether these drugs retain activity when used sequentially." } },
  },
  {
    id: "mhrpos-db06-entry", kind: "undercutting", status: "residual",
    target: { claim: "mhrpos-tdxd-low-before-chemo" },
    statement: "A later-line label alone misses the DESTINY-Breast06 endocrine progression criteria and exclusion of previous chemotherapy for advanced disease.",
    basis: { quote: { label: "DESTINY-Breast06, inclusion criteria", url: "https://clinicaltrials.gov/study/NCT04494425", checkedOn,
      text: "Must have either:\n\n  1. disease progression within 6 months of starting first line metastatic treatment with an endocrine therapy combined with a CDK4/6 inhibitor or\n  2. disease progression on at least 2 previous lines of endocrine therapy with or without a targeted therapy in the metastatic setting. Of note with regards to the ≥2 lines of previous ET requirement: disease recurrence while on the first 24 months of starting adjuvant ET, will be considered a line of therapy; these patients will only require 1 line of ET in the metastatic setting." } },
  },
];
