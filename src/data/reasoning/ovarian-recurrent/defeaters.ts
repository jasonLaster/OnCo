import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "ovrec-aurelia-crossover", kind: "undercutting", status: "residual", target: { claim: "ovrec-aurelia-os" },
    statement: "Chemotherapy-alone participants could cross over to bevacizumab after progression, which can narrow a survival difference.",
    basis: { quote: { label: "AURELIA abstract", url: "https://pubmed.ncbi.nlm.nih.gov/24637997/", checkedOn: "2026-12-11",
      text: "Crossover to single-agent bevacizumab was permitted after progression with chemotherapy alone." } },
  },
  {
    id: "ovrec-mirasol-pfs-assessment", kind: "undermining", status: "residual", target: { claim: "ovrec-mirasol-pfs" },
    statement: "Progression was assessed by the investigators, and the journal abstract states no overall hazard ratio for it. The hazard ratio comes from a later systematic review and the trial registry, which give slightly different figures.",
    basis: { result: "ovrec-mirasol-pfs-test" },
  },
  {
    id: "ovrec-mirasol-population", kind: "undercutting", status: "residual", target: { claim: "ovrec-mirasol-os" },
    statement: "The trial enrolled only tumours with high folate receptor alpha expression on one assay. The result does not show benefit at lower expression.",
    basis: { result: "ovrec-mirasol-os-hr" },
  },
  {
    id: "ovrec-mirasol-bev-subgroup", kind: "undercutting", status: "residual", target: { claim: "ovrec-mirasol-prior-bev-os" },
    statement: "The subgroup with earlier bevacizumab exposure was exploratory and was not randomised separately, so its estimate may differ from the whole trial's.",
    basis: { result: "ovrec-mirasol-prior-bev-os" },
  },
  {
    id: "ovrec-soraya-no-control", kind: "undercutting", status: "residual", target: { claim: "ovrec-soraya-orr" },
    statement: "A response rate in a single-arm cohort cannot show a survival benefit over another treatment.",
    basis: { result: "ovrec-soraya-orr" },
  },
  {
    id: "ovrec-rosella-population", kind: "undercutting", status: "residual", target: { claim: "ovrec-rosella-os" },
    statement: "ROSELLA enrolled people who had received bevacizumab, and many had earlier PARP inhibitor treatment. The result does not show the effect in people who received neither.",
    basis: { result: "ovrec-rosella-prior-parp" },
  },
  {
    id: "ovrec-oceans-surrogate", kind: "undercutting", status: "residual", target: { claim: "ovrec-oceans-pfs" },
    statement: "The progression-free survival gain did not carry through to a survival difference in the same trial.",
    basis: { claim: "ovrec-oceans-os" },
  },
  {
    id: "ovrec-gog213-audited", kind: "undermining", status: "residual", target: { claim: "ovrec-gog213-bev-os" },
    statement: "The primary analysis did not exclude no effect, while a later audited re-analysis of the same participants did, so the conclusion depends on which analysis is read.",
    basis: { result: "ovrec-gog213-bev-os-audited" },
  },
  {
    id: "ovrec-desktop3-selection", kind: "undercutting", status: "residual", target: { claim: "ovrec-desktop3-os" },
    statement: "DESKTOP III selected people by a positive AGO score. A second randomised trial that relied on the surgeon's judgement of resectability found no survival benefit from surgery.",
    basis: { claim: "ovrec-gog213-surgery-os" },
  },
  {
    id: "ovrec-gog213-surgery-selection", kind: "undercutting", status: "residual", target: { claim: "ovrec-gog213-surgery-os" },
    statement: "The trial relied on the surgeon's judgement of resectability rather than a validated score. A trial that selected people by a positive AGO score found a survival benefit from surgery.",
    basis: { claim: "ovrec-desktop3-os" },
  },
  {
    id: "ovrec-soc1-interim-survival", kind: "undercutting", status: "residual", target: { claim: "ovrec-soc1-pfs" },
    statement: "Longer time without progression did not establish longer survival: the interim survival analysis of the same trial did not show a difference.",
    basis: { claim: "ovrec-soc1-os" },
  },
  {
    id: "ovrec-solo2-later-parp-use", kind: "undercutting", status: "residual", target: { claim: "ovrec-solo2-os" },
    statement: "Some placebo recipients later received a PARP inhibitor, which can narrow a survival difference between the arms.",
    basis: { result: "ovrec-solo2-subsequent-parp" },
  },
  {
    id: "ovrec-ariel3-surrogate", kind: "undercutting", status: "residual", target: { claim: "ovrec-ariel3-pfs" },
    statement: "Progression-free survival is not survival. Maintenance PARP inhibitors lengthened it by large margins, while survival gains were smaller or were not shown.",
    basis: { claim: "ovrec-parp-progression-vs-survival" },
  },
  {
    id: "ovrec-nova-surrogate", kind: "undercutting", status: "residual", target: { claim: "ovrec-nova-pfs-nongbrca" },
    statement: "The progression-free survival gain did not carry through to a survival difference in the cohort without a germline BRCA mutation.",
    basis: { claim: "ovrec-nova-os-nongbrca" },
  },
  {
    id: "ovrec-ariel4-crossover-strategy", kind: "undercutting", status: "residual", target: { claim: "ovrec-ariel4-os" },
    statement: "Many participants in the chemotherapy group crossed over to rucaparib, so the survival comparison is of treatment strategies rather than of the drugs alone.",
    basis: { result: "ovrec-ariel4-crossover" },
  },
  {
    id: "ovrec-oreo-no-survival-brca", kind: "undercutting", status: "residual", target: { claim: "ovrec-oreo-pfs-brca" },
    statement: "The retreatment trial reported progression-free survival, and the searches found no randomised overall survival result for retreatment.",
    basis: { claim: "ovrec-no-parp-rechallenge-os" },
  },
  {
    id: "ovrec-oreo-no-survival-nonbrca", kind: "undercutting", status: "residual", target: { claim: "ovrec-oreo-pfs-nonbrca" },
    statement: "The retreatment trial reported progression-free survival, and the searches found no randomised overall survival result for retreatment.",
    basis: { claim: "ovrec-no-parp-rechallenge-os" },
  },
  {
    id: "ovrec-dpt02-no-control", kind: "undercutting", status: "residual", target: { claim: "ovrec-dpt02-ovarian-orr" },
    statement: "Responses in a small single-arm cohort cannot show a survival benefit over another treatment.",
    basis: { result: "ovrec-dpt02-ovarian-orr" },
  },
  {
    id: "ovrec-dpt02-small-subgroup", kind: "undermining", status: "residual", target: { claim: "ovrec-dpt02-ovarian-ihc3-orr" },
    statement: "The centrally tested subgroup is very small, so the response estimate is imprecise.",
    basis: { result: "ovrec-dpt02-ovarian-ihc3-orr" },
  },
  {
    id: "ovrec-adc-sequencing-open", kind: "undercutting", status: "open", target: { claim: "ovrec-dpt02-ovarian-orr" },
    statement: "No trial shows whether either antibody-drug conjugate works after the other.",
    basis: { claim: "ovrec-no-adc-sequencing" },
  },
];
