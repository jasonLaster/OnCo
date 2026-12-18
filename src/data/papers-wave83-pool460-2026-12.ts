import type { PaperInput } from "@/lib/schema";

export const papersWave83Pool460: PaperInput[] = [
  {
    kind: "paper", asOf: "2026-12-18",
    id: "paper-morder-sucralose-immunotherapy-2025",
    name: "Sucralose consumption ablates cancer immunotherapy response through microbiome disruption",
    authors: "Morder KM, Nguyen M, Wilfahrt DN, Dahmani ZL, Burr ABP, Xie B, et al.",
    journal: "Cancer Discovery", year: 2025, doi: "10.1158/2159-8290.CD-25-0247", pmid: "40742298",
    paperType: "translational", studyRole: "primary-report",
    tldr: "In three small groups of patients given immunotherapy, those who reported more of the sweetener sucralose in their diet went a shorter time before their cancer grew or came back. The patients chose their own diets, so the study cannot show that sucralose caused the difference.",
    summary: "Morder and colleagues asked whether sucralose, a common sweetener with no calories, affects how well immunotherapy works. Most of the article describes experiments in mice. This record covers the part that studied patients.\n\nPatients at one cancer centre in Pittsburgh filled in a diet questionnaire before starting immunotherapy that blocks the PD-1 checkpoint. The researchers worked out each person's daily sucralose intake for their body weight and split each group into high and low intake. They then compared how often tumours shrank and how long patients went before the cancer grew or came back.\n\nThree groups were studied: 91 patients with advanced melanoma, 41 with advanced non-small cell lung cancer, and 25 who had immunotherapy before surgery for melanoma in an earlier trial.",
    cohorts: [
      { name: "Advanced melanoma", role: "study-cohort", from: "Research registry HCC 20-019, UPMC Hillman Cancer Center", n: 91, description: "Standard anti-PD-1-based immunotherapy, alone or in combination, with a diet questionnaire before treatment" },
      { name: "Advanced non-small cell lung cancer", role: "study-cohort", from: "Research registry HCC 20-019, UPMC Hillman Cancer Center", n: 41, description: "Standard anti-PD-1-based immunotherapy or chemoimmunotherapy, with a diet questionnaire before treatment" },
      { name: "Neoadjuvant melanoma", role: "study-cohort", from: "Phase 2 trial HCC 17-169", n: 25, setting: "neoadjuvant", description: "High-risk resectable melanoma given nivolumab with the TLR9 agonist vidutolimod before surgery, with a diet questionnaire before treatment" },
    ],
    findings: [
      "In advanced melanoma, the median time before the cancer grew was 13.0 months with low sucralose intake and 8.0 months with high intake (log-rank P = 0.037).",
      "In advanced non-small cell lung cancer, the medians were 18.0 months and 7.0 months (log-rank P = 0.034).",
      "Tumours responded in 52 of 73 melanoma patients with low intake and 9 of 18 with high intake (P = 0.0861). In lung cancer the counts were 20 of 28 and 5 of 13 (P = 0.044).",
      "Among 25 patients treated before melanoma surgery, median relapse-free survival was 25.0 months with low intake and 19.0 months with high intake (log-rank P = 0.012). None of the 4 patients with high intake had a major response in the removed tumour, against 15 of 21 with low intake.",
      "After adjustment for other factors, the hazard ratio for progression in melanoma was 2.91 (95% CI 1.22 to 6.96). In lung cancer the adjusted estimate was 28.19 with a 95% CI of 0.96 to 815.71, which crosses no effect.",
      "High intake of acesulfame, another sweetener, showed a similar pattern in melanoma. The article reports no significant difference for aspartame or saccharin, apart from one comparison in the group treated before surgery.",
      "In mice, sucralose in drinking water weakened the response to the same kind of immunotherapy by changing gut bacteria. Giving the amino acids arginine or citrulline restored it. These are animal findings.",
    ],
    whatItMeans: "This is an early signal from one centre. It does not show that avoiding sucralose improves the results of immunotherapy. The authors say prospective studies are needed to test whether sucralose causes the difference.",
    caveats: [
      "Patients were not assigned to diets. Sucralose intake came from one questionnaire about the previous month, and the line between high and low intake was chosen from the study's own data.",
      "The high intake groups were small: 18 of 91 melanoma patients, 13 of 41 lung cancer patients and 4 of 25 patients treated before surgery.",
      "Patients needed at least 3 months of treatment and 6 months of follow-up to be included. The article does not state the line of therapy, the median follow-up or the number of patients whose cancer progressed.",
      "The response counts and the regression models come from the supplementary files. The supplementary table that lists response does not define it. One model could not give an estimate because no patient with high intake had a major response.",
      "The article gives no registration number for the trial of treatment before surgery.",
      "The hazard ratios printed on the survival curves in Figure 1 do not match those in the supplementary tables exactly. This record uses the text and the tables.",
      "The mouse and laboratory experiments are not recorded here as results in patients.",
    ],
    links: [
      { label: "Morder et al., Cancer Discovery", url: "https://doi.org/10.1158/2159-8290.CD-25-0247" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/40742298/" },
      { label: "Full text and supplementary files", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12580791/" },
    ],
    cancers: ["melanoma", "nsclc"], pathways: ["microbiome-tumour"], terms: ["gut-microbiome-diversity"], technologies: ["checkpoint-inhibitor"], sections: ["immunotherapy", "nutrition-lifestyle"],
  },
];
