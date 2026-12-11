import type { PaperInput } from "@/lib/schema";
import { TNBC, doi, pubmed } from "./tnbc-evidence-shared";

// Europe PMC records and abstracts checked 11 December 2026. ADC-Low also uses the full text (Figure 1).
export const metastaticTnbcPapers: PaperInput[] = [
  {
    kind: "paper", id: "paper-olympiad-extended-os-2023", asOf: "2026-12-11",
    name: "OlympiAD extended follow-up for overall survival and safety: Olaparib versus chemotherapy treatment of physician's choice in patients with a germline BRCA mutation and HER2-negative metastatic breast cancer.",
    journal: "Eur J Cancer", year: 2023, authors: "Robson ME, Im SA, Senkus E, et al.",
    doi: "10.1016/j.ejca.2023.01.031", pmid: "36893711", paperType: "rct", participants: 302, studyRole: "updated-analysis",
    tldr: "Longer follow-up still left uncertainty about whether olaparib extended life compared with chemotherapy.",
    summary: "OlympiAD compared olaparib with single-agent chemotherapy for people with an inherited BRCA mutation and HER2-negative metastatic breast cancer. The researchers followed survival beyond the planned final analysis. Median survival remained 19.3 months with olaparib and 17.1 months with chemotherapy.",
    findings: ["The hazard ratio for death was 0.89, with a 95% confidence interval of 0.67 to 1.18."],
    whatItMeans: "The earlier finding that olaparib delayed progression is clearer than its effect on length of life.",
    caveats: ["The extended analysis was post hoc.", "The overall result includes people with hormone receptor-positive disease."],
    cancers: [TNBC, "breast-hr-positive"], drugs: ["olaparib"], trials: ["olympiad"],
    links: [doi("10.1016/j.ejca.2023.01.031", "Eur J Cancer 2023"), pubmed("36893711")],
  },
  {
    kind: "paper", id: "paper-embraca-final-os-2020", asOf: "2026-12-11",
    name: "Talazoparib versus chemotherapy in patients with germline BRCA1/2-mutated HER2-negative advanced breast cancer: final overall survival results from the EMBRACA trial.",
    journal: "Ann Oncol", year: 2020, authors: "Litton JK, Hurvitz SA, Mina LA, et al.",
    doi: "10.1016/j.annonc.2020.08.2098", pmid: "32828825", paperType: "rct", participants: 431, studyRole: "updated-analysis",
    tldr: "Talazoparib delayed progression in EMBRACA. The final analysis found no clear difference in how long people lived.",
    summary: "EMBRACA compared talazoparib with chemotherapy in advanced HER2-negative breast cancer with an inherited BRCA mutation. Median survival was 19.3 months with talazoparib and 19.5 months with chemotherapy. Some people in the chemotherapy group later received a PARP inhibitor.",
    findings: ["The hazard ratio for death was 0.848, with a 95% confidence interval of 0.670 to 1.073."],
    whatItMeans: "The interval leaves room for a survival benefit as well as no difference.",
    caveats: ["Later treatments could affect survival.", "This estimate covers both hormone receptor groups."],
    cancers: [TNBC, "breast-hr-positive"], drugs: ["talazoparib"], trials: ["embraca"],
    links: [doi("10.1016/j.annonc.2020.08.2098", "Ann Oncol 2020"), pubmed("32828825")],
  },
  {
    kind: "paper", id: "paper-adc-low-2024", asOf: "2026-12-11",
    name: "Efficacy of administration sequence: Sacituzumab Govitecan and Trastuzumab Deruxtecan in HER2-low metastatic breast cancer.",
    journal: "Br J Cancer", year: 2024, authors: "Poumeaud F, Morisseau M, Cabel L, et al.",
    doi: "10.1038/s41416-024-02766-9", pmid: "38918555", paperType: "real-world", participants: 179, studyRole: "primary-report",
    tldr: "Some people responded to a second antibody-drug conjugate, although the time before progression was often short.",
    summary: "ADC-Low reviewed records of people with HER2-low metastatic breast cancer who received both drugs, sometimes with chemotherapy in between. Most people with triple-negative disease received sacituzumab govitecan first. Most with hormone receptor-positive disease received trastuzumab deruxtecan first.",
    findings: ["In triple-negative disease after sacituzumab govitecan, median progression-free survival from starting trastuzumab deruxtecan was 3.2 months."],
    whatItMeans: "These observations cannot tell us whether changing the order would help, or whether resistance to one drug carried over to the other.",
    caveats: ["Treatment order was chosen in routine care.", "The analysis excluded patients alive without progression at the cutoff."],
    cancers: [TNBC, "her2-low-metastatic-breast-cancer"], drugs: ["sacituzumab-govitecan", "trastuzumab-deruxtecan"], terms: ["adc-sequencing"],
    links: [doi("10.1038/s41416-024-02766-9", "Br J Cancer 2024"), pubmed("38918555")],
  },
];
