import type { Defeater } from "@/lib/reasoning/argument";

export const defeaters: Defeater[] = [
  {
    id: "mher2-db12-no-control", target: { claim: "mher2-db12-brain" }, kind: "undermining", status: "open",
    statement: "Everyone in the DESTINY-Breast12 brain metastasis cohort received T-DXd. With no randomised control group, differences in who entered the study could distort comparisons with another treatment.",
    basis: { result: "mher2-db12-brain-pfs" },
  },
  {
    id: "mher2-local-treatment", target: { claim: "mher2-active-cns" }, kind: "undercutting", status: "residual",
    statement: "HER2CLIMB cannot tell us whether to delay urgent local treatment. People needing it received it before enrollment.",
    basis: { quote: { label: "HER2CLIMB follow-up, Methods", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9716438/", checkedOn: "2026-12-11",
      text: "Individuals requiring immediate local therapy could still enroll after receiving surgery, radiation therapy, or both." } },
  },
  {
    id: "mher2-no-indirect-ranking", target: { claim: "mher2-db12-active" }, kind: "undercutting", status: "residual",
    statement: "The single T-DXd arm describes outcomes from first dose. Comparing its landmark with HER2CLIMB would mix populations, treatment histories and clocks.",
    basis: { claim: "mher2-no-active-head-to-head" },
  },
  {
    id: "mher2-prior-adc", target: { claim: "mher2-db03-os" }, kind: "undercutting", status: "residual",
    statement: "The survival comparison does not establish benefit from giving T-DXd again after first-line T-DXd plus pertuzumab.",
    basis: { quote: { label: "DESTINY-Breast03 long-term analysis, Methods", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11333275/", checkedOn: "2026-12-11",
      text: "Patients previously treated with any HER2-directed antibody–drug conjugate or patients with a history of (noninfectious) ILD and/or pneumonitis requiring steroids or current or unconfirmed ILD and/or pneumonitis were ineligible for the study." } },
  },
  {
    id: "mher2-reason-for-switch", target: { claim: "mher2-post-tdxd" }, kind: "undercutting", status: "residual",
    statement: "Some people stopped T-DXd because of side effects. The cohort median cannot be assigned to people switching specifically for progression.",
    basis: { quote: { label: "Frenel et al., Results", url: "https://europepmc.org/article/MED/38568692", checkedOn: "2026-12-11",
      text: "The median duration of trastuzumab-deruxtecan treatment was 8.9 (range, 1.4-25.8) months, and 82 patients (81.2%) had disease progression during trastuzumab-deruxtecan treatment, whereas 18 (17.8%) had stopped trastuzumab-deruxtecan for toxic effects and 1 (1.0%) for other reasons." } },
  },
];
