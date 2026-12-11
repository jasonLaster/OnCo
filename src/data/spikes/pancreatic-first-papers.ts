import type { PaperInput } from "@/lib/schema";
import { PANC, doi, pubmed } from "./pancreatic-evidence-shared";

// Follow-up reports of existing trials. Metadata and abstracts checked in Europe PMC.
export const pancreaticFirstPapers: PaperInput[] = [
  {
    id: "paper-espac4-long-term-jco-2025", kind: "paper", asOf: "2026-12-11",
    name: "Pancreatic Adenocarcinoma: Long-Term Outcomes of Adjuvant Therapy in the ESPAC4 Phase III Trial",
    authors: "Palmer DH, Jackson R, Springfeld C, et al.", journal: "Journal of Clinical Oncology", year: 2025,
    pmid: "39637340", doi: "10.1200/JCO.24.01118", paperType: "rct", participants: 732,
    tldr: "After surgery for pancreatic cancer, the survival advantage of adding capecitabine to gemcitabine persisted with longer follow-up.",
    summary: "ESPAC-4 compared two chemotherapy plans after surgery to remove pancreatic ductal adenocarcinoma. After a median follow-up of 104 months and 566 deaths, median survival from random assignment was 31.6 months with the combination and 28.4 months with gemcitabine alone. The investigators also looked back at which patients would have qualified for the more restrictive trial of modified FOLFIRINOX.",
    findings: ["The hazard ratio for death was 0.83 (95% confidence interval 0.71 to 0.98).", "The updated analysis included 732 patients. The first publication reported results for 730."],
    whatItMeans: "The combination remains an option for people who have recovered enough for two drugs after surgery, including some who would not have met the entry criteria for modified FOLFIRINOX.",
    caveats: ["The two groups both received gemcitabine. The study cannot compare this combination directly with modified FOLFIRINOX."],
    cancers: [PANC, "resectable-pdac"], trials: ["espac-4"], drugs: ["gemcitabine", "capecitabine"], journals: ["jco"],
    related: ["paper-espac-4-gemcitabine-capecitabine-adjuvant-pancreatic-lancet-2017", "paper-prodige-24-five-year-outcomes-jama-oncol-2022"],
    links: [doi("10.1200/JCO.24.01118", "J Clin Oncol 2025"), pubmed("39637340")],
  },
  {
    id: "paper-mpact-long-term-jnci-2015", kind: "paper", asOf: "2026-12-11",
    name: "nab-Paclitaxel plus gemcitabine for metastatic pancreatic cancer: long-term survival from a phase III trial",
    authors: "Goldstein D, El-Maraghi RH, Hammel P, et al.", journal: "Journal of the National Cancer Institute", year: 2015,
    pmid: "25638248", doi: "10.1093/jnci/dju413", paperType: "rct", participants: 861,
    tldr: "Longer follow-up of MPACT found that people with metastatic pancreatic cancer who received nab-paclitaxel with gemcitabine had longer median survival than those given gemcitabine alone.",
    summary: "This analysis followed the same 861 people as the original MPACT trial. Everyone had a Karnofsky performance score of at least 70. Researchers included deaths recorded through May 9, 2013 and analysed survival for everyone assigned to a treatment group.",
    findings: ["Median survival was 8.7 months with the combination and 6.6 months with gemcitabine alone.", "The hazard ratio for death was 0.72 (95% confidence interval 0.62 to 0.83)."],
    whatItMeans: "The longer follow-up supports the original comparison with gemcitabine alone. The trial cannot tell someone how this regimen compares with FOLFIRINOX.",
    caveats: ["The authors describe this update as a post hoc analysis. Its patients also contributed to the original report."],
    cancers: [PANC, "metastatic-pdac"], trials: ["mpact"], drugs: ["gemcitabine-nab-paclitaxel", "gemcitabine"], journals: ["jnci"],
    related: ["paper-mpact-nab-paclitaxel-gemcitabine-nejm-2013"],
    links: [doi("10.1093/jnci/dju413", "JNCI 2015"), pubmed("25638248")],
  },
];
