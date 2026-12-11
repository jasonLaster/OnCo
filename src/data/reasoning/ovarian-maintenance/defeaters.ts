import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "ovarian-solo-somatic-precision", kind: "undercutting", status: "residual", target: { claim: "ovarian-solo-pfs" },
    statement: "SOLO1 enrolled both germline and somatic carriers. The estimate is dominated by germline carriers and gives little precision for a somatic-only mutation.",
    basis: { quote: { label: "SOLO1 primary report, Results", url: "https://pubmed.ncbi.nlm.nih.gov/30345884/", checkedOn: "2026-12-11",
      text: "A total of 388 patients had a centrally confirmed germline BRCA1/2 mutation, and 2 patients had a centrally confirmed somatic BRCA1/2 mutation." } },
  },
  {
    id: "ovarian-solo-os-boundary", kind: "undercutting", status: "residual", target: { claim: "ovarian-solo-os" },
    statement: "The nominal confidence interval excludes no effect, but the descriptive survival analysis did not cross the protocol boundary. Later PARP treatment was also more common on placebo.",
    basis: { result: "solo1-os-2023" },
  },
  {
    id: "ovarian-paola-subgroup-test", kind: "undercutting", status: "residual", target: { claim: "ovarian-paola-os-hrd" },
    statement: "Overall survival did not differ significantly in the full trial. Separate exploratory subgroup intervals do not test whether the treatment effect differs by HRD status.",
    basis: { result: "paola-os-itt" },
  },
  {
    id: "ovarian-paola-wild-type-uncertainty", kind: "undercutting", status: "residual", target: { claim: "ovarian-paola-os-hrd" },
    statement: "The pooled HRD-positive survival estimate includes BRCA-mutated disease. In the subgroup without a tumour BRCA mutation the interval includes no survival effect.",
    basis: { result: "paola-os-wt" },
  },
  {
    id: "ovarian-prima-subsequent-treatment", kind: "undercutting", status: "residual", target: { claim: "ovarian-prima-os" },
    statement: "More people received a PARP inhibitor later in the placebo group. The survival comparison includes subsequent treatment and cannot establish what would have happened without it.",
    basis: { quote: { label: "PRIMA final analysis, Results", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11934258/", checkedOn: "2026-12-11",
      text: "Subsequent PARP inhibitor therapy was received by 57 patients (11.7%) in the niraparib arm and 93 patients (37.8%) in the placebo arm in the overall population and by 39 patients (15.8%) in the niraparib arm and 61 patients (48.4%) in the placebo arm in the HRd population (Table 1)." } },
  },
  {
    id: "ovarian-prima-surrogacy", kind: "undercutting", status: "residual", target: { claim: "ovarian-prima-pfs" },
    statement: "PRIMA's progression-free survival gain cannot be translated into extra months of life. The final overall survival interval includes no difference.",
    basis: { result: "prima-os-final" },
  },
  {
    id: "ovarian-icon7-subgroup", kind: "undercutting", status: "residual", target: { claim: "ovarian-bev-high-risk" },
    statement: "The high-risk group was predefined but the analysis was exploratory. The whole trial showed no clear survival advantage and hazards varied over time.",
    basis: { result: "icon7-rmst-itt" },
  },
  {
    id: "ovarian-bev-increment", kind: "undercutting", status: "open", target: { claim: "ovarian-indirect-combination" },
    statement: "The studies do not isolate the contribution of bevacizumab when olaparib is given.",
    basis: { claim: "ovarian-no-add-bev-to-ola" },
  },
];
