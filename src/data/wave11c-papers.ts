import type { PaperInput } from "@/lib/schema";

// ACHIEVE (UMIN000008543) contributed to IDEA. The corpus registers the
// collaboration, with no separate trial record for this Japanese study.
export const wave11cPapers: PaperInput[] = [{
  id: "paper-achieve-neuropathy-jama-oncol-2019", kind: "paper", asOf: "2026-12-11",
  name: "Efficacy and Long-term Peripheral Sensory Neuropathy of 3 vs 6 Months of Oxaliplatin-Based Adjuvant Chemotherapy for Colon Cancer: The ACHIEVE Phase 3 Randomized Clinical Trial",
  aka: ["ACHIEVE"], journal: "JAMA Oncology", year: 2019, authors: "Yoshino T, Yamanaka T, Oki E, et al.",
  pmid: "31513248", doi: "10.1001/jamaoncol.2019.2572", paperType: "rct", participants: 1313,
  tldr: "After surgery for stage III colon cancer, fewer people had nerve symptoms lasting three years with three months of chemotherapy than with six.",
  summary: "ACHIEVE randomly assigned 1,313 people with stage III colon cancer to three or six months of chemotherapy containing oxaliplatin. Of those assigned, 1,291 received treatment. The study measured how long people lived without cancer returning and tracked sensory nerve symptoms for up to three years.",
  findings: [
    "Peripheral sensory neuropathy of any grade lasting three years was reported in 9.7% with three months of treatment and 24.3% with six.",
    "The hazard ratio for disease-free survival with three months compared with six was 0.95 (95% confidence interval 0.76 to 1.20).",
  ],
  whatItMeans: "The shorter course reduced the chance of lasting nerve symptoms. The survival estimate leaves uncertainty about how the two durations compare for cancer control.",
  caveats: [
    "The treating physician chose the drug combination. Random assignment applied only to duration.",
    "Neuropathy was a secondary outcome in an open-label study. At three years, the researchers assessed 380 people in the three-month group and 363 in the six-month group.",
  ],
  cancers: ["colorectal"], drugs: ["oxaliplatin", "capecitabine", "fluorouracil"], trials: ["idea-collaboration"],
  links: [
    { label: "JAMA Oncology", url: "https://doi.org/10.1001/jamaoncol.2019.2572" },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/31513248/" },
  ],
}];
