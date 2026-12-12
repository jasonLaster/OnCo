import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "gyn-ruby-repair", kind: "undercutting", status: "residual", target: { claim: "gyn-ruby-os" },
    statement: "The overall survival benefit does not settle the question in proficient repair disease. That subgroup interval includes no difference.",
    basis: { result: "gyn-ruby-p-os" },
  },
  {
    id: "gyn-ruby-harms", kind: "undercutting", status: "residual", target: { claim: "gyn-ruby-pfs" },
    statement: "The delay in progression came with more severe and serious adverse events.",
    basis: { quote: { label: "RUBY, Results", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/36972026/",
      text: "Severe and serious adverse events were more frequent in the dostarlimab group than in the placebo group." } },
  },
  {
    id: "gyn-duo-control", kind: "undercutting", status: "residual", target: { claim: "gyn-duo-ola-pfs" },
    statement: "The primary comparisons share a control arm. Neither isolates the benefit of adding olaparib to maintenance durvalumab.",
    basis: { quote: { label: "DUO-E, Methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/37864337/",
      text: "The primary end points were progression-free survival (PFS) in the durvalumab arm versus control and the durvalumab + olaparib arm versus control." } },
  },
  {
    id: "gyn-k775-prior", kind: "undercutting", status: "residual", target: { claim: "gyn-k775-os" },
    statement: "The trial excluded prior treatment targeting the programmed death pathway or VEGF. It cannot establish the benefit of reusing pembrolizumab after first-line immunotherapy.",
    basis: { quote: { label: "KEYNOTE-775, exclusion criteria", checkedOn: "2026-12-11", url: "https://clinicaltrials.gov/study/NCT03517449",
      text: "Has received prior treatment with any treatment targeting VEGF-directed angiogenesis, any anti-PD-1, anti-PD-L1, or anti-PD-L2 agent." } },
  },
  {
    id: "gyn-k826-low-cps", kind: "undercutting", status: "residual", target: { claim: "gyn-k826-os" },
    statement: "The overall estimate does not establish a survival benefit for people whose combined positive score was below one. The subgroup intervals were wide.",
    basis: { quote: { label: "KEYNOTE-826 subgroup analysis, Discussion", checkedOn: "2026-12-11", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10722390/",
      text: "Although the primary study results showed that the HRs for OS and PFS were approximately 1 for the CPS less than 1 subgroup (11% of the study population), the 95% CIs for these point estimates were wide and overlapped those of the total population." } },
  },
  {
    id: "gyn-k826-bev-choice", kind: "undercutting", status: "residual", target: { claim: "gyn-k826-with-bev-os" },
    statement: "Clinicians chose whether to give bevacizumab. The subgroup estimates cannot measure the effect of adding bevacizumab.",
    basis: { quote: { label: "KEYNOTE-826, Methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/34534429/",
      text: "plus platinum-based chemotherapy and, per investigator discretion, bevacizumab." } },
  },
  {
    id: "gyn-a18-sequence", kind: "undercutting", status: "residual", target: { claim: "gyn-a18-os" },
    statement: "Pembrolizumab was given during and after chemoradiotherapy. The survival result cannot separate those contributions or establish the effect of adding induction chemotherapy.",
    basis: { quote: { label: "KEYNOTE-A18, Methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/39288779/",
      text: "with concurrent chemoradiotherapy, followed by 15 cycles of pembrolizumab (400 mg) or placebo every 6 weeks." } },
  },
  ...["d", "p"].map((band): Defeater => ({
    id: "gyn-duo-control-" + band, kind: "undercutting", status: "residual", target: { claim: "gyn-duo-ola-" + band + "-pfs" },
    statement: "The primary comparisons share a control arm. Neither isolates the benefit of adding olaparib to maintenance durvalumab.",
    basis: { quote: { label: "DUO-E, Methods", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/37864337/",
      text: "The primary end points were progression-free survival (PFS) in the durvalumab arm versus control and the durvalumab + olaparib arm versus control." } },
  })),
  ...[["d", "deficient"], ["p", "proficient"]].map(([band, repair]): Defeater => ({
    id: "gyn-gy018-os-" + band, kind: "undercutting", status: "residual", target: { claim: "gyn-gy018-" + band + "-pfs" },
    statement: `The trial's report of survival calls it immature, and its interval for ${repair} repair disease includes no difference. A delay in progression alone cannot establish longer life.`,
    basis: { quote: { label: "NRG-GY018, key secondary endpoints", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/40044930/",
      text: "Overall survival data were immature; hazard ratios favored pembrolizumab (mismatch repair-proficient: 0.79 (0.53-1.17); 1-sided nominal P = 0.1157; mismatch repair-deficient: 0.55 (0.25-1.19); 1-sided nominal P = 0.0617)." } },
  })),
  ...[["duo-os", "durvalumab"], ["duo-ola-os", "durvalumab and olaparib"]].map(([id, regimen]): Defeater => ({
    id: "gyn-" + id + "-interim", kind: "undermining", status: "residual", target: { claim: "gyn-" + id },
    statement: `Overall survival with ${regimen} is an interim estimate, and the report describes its maturity as about 28%. The final survival result may differ.`,
    basis: { quote: { label: "DUO-E, Results", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/37864337/",
      text: "Interim overall survival results (maturity approximately 28%) were supportive of the primary outcomes (durvalumab v control: HR, 0.77 [95% CI, 0.56 to 1.07]; P = .120; durvalumab + olaparib v control: HR, 0.59 [95% CI, 0.42 to 0.83]; P = .003)." } },
  })),
  {
    id: "gyn-a18-calla", kind: "rebutting", status: "residual", target: { claim: "gyn-a18-pfs" },
    statement: "Another PD-L1 antibody, durvalumab, added to chemoradiotherapy in locally advanced cervical cancer did not significantly improve progression-free survival in an unselected population. The KEYNOTE-A18 result cannot be read as an effect of every checkpoint inhibitor.",
    basis: { quote: { label: "CALLA, abstract", checkedOn: "2026-12-11", url: "https://pubmed.ncbi.nlm.nih.gov/38039991/",
      text: "Durvalumab concurrent with chemoradiotherapy was well tolerated in participants with locally advanced cervical cancer, however it did not significantly improve progression-free survival in a biomarker unselected, all-comers population." } },
  },
  {
    id: "gyn-a18-label-stage", kind: "undercutting", status: "residual", target: { claim: "gyn-a18-os" }, basis: { claim: "gyn-label-a18-stage" },
    statement: "The trial also enrolled node-positive disease at earlier stages. The US and EU authorisations cover stage III to IVA only, so the survival estimate is not a basis for treating the earlier stages on the label.",
  },
];
