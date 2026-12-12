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
];
