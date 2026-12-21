import type { PaperInput } from "@/lib/schema";

export const papersPool700: PaperInput[] = [
  {
    kind: "paper", id: "paper-backlund-lung-ablation",
    name: "Microwave Ablation and Immune Activation in the Treatment of Recurrent Colorectal Lung Metastases: A Case Report",
    journal: "Case Reports in Oncology", authors: "Bäcklund M, Freedman J", year: 2017,
    pmid: "28559824", doi: "10.1159/000468982", asOf: "2026-12-20",
    paperType: "case-report", studyRole: "primary-report", participants: 1,
    cancers: ["colorectal"], drugs: ["pembrolizumab"],
    links: [{ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5436004/" }],
    tldr: "A woman with rectal cancer that had spread to both lungs received pembrolizumab and microwave treatment. Doctors saw no new or returning lung tumours during eight months of follow-up.",
    summary: "All six lung metastases had grown after three doses of pembrolizumab. After two more doses, the team treated the tumours with microwaves in two sessions and later resumed pembrolizumab. A collapsed lung during the first session required a chest drain.",
    findings: ["At eight months, the patient still had neurological symptoms. She also developed shortness of breath and lung changes that doctors suspected were due to inflammation or infection."],
    whatItMeans: "This case describes what happened after both treatments. It cannot show how much each contributed.",
    caveats: ["The report follows one patient and cannot establish whether treatment triggered an immune response elsewhere in the body."],
  },
  {
    kind: "paper", id: "paper-kim-renal-single-cell",
    name: "Application of single-cell RNA sequencing in optimizing a combinatorial therapeutic strategy in metastatic renal cell carcinoma",
    journal: "Genome Biology", authors: "Kim KT, Lee HW, Lee HO, et al.", year: 2016,
    pmid: "27139883", doi: "10.1186/s13059-016-0945-9", asOf: "2026-12-20",
    paperType: "translational", studyRole: "primary-report", participants: 1,
    cancers: ["rcc"],
    links: [{ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4852434/" }],
    tldr: "Researchers found different patterns of growth signals among cancer cells from a single lung tumour in a man with kidney cancer.",
    summary: "A lung metastasis appeared one year after removal of the kidney. The cancer spread despite pazopanib, everolimus and high-dose interleukin-2. The patient died 16 months after surgery to remove the metastasis.",
    findings: ["Among 34 cells from the lung metastasis, both EGFR and Src signalling pathways were active in 23.5%, one in 61.8% and neither in 14.7%."],
    whatItMeans: "The differences between cells led the researchers to test a drug combination in laboratory models.",
    caveats: ["The cells came from one patient. The researchers tested afatinib with dasatinib in cells and mice, so the study cannot tell us whether the combination helps patients."],
  },
];
