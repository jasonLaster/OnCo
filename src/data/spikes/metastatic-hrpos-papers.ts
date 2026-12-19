import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// Publication identities, analyses and quotations checked against Europe PMC on 11 December 2026.
function paper(p: Omit<PaperInput, "kind" | "asOf" | "paperType" | "links"> & { doi: string; pmid: string }): PaperInput {
  return {
    ...p, kind: "paper", asOf: "2026-12-11", paperType: "rct", cancers: ["breast-hr-positive"],
    links: [{ label: p.journal, url: `https://doi.org/${p.doi}` }, { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` }],
  };
}

const spike: Spike = {
  cancerId: "breast-hr-positive",
  patch: {},
  entities: [
    paper({
      id: "paper-monarch-3-pfs-2019", name: "MONARCH 3 final PFS: a randomized study of abemaciclib as initial therapy for advanced breast cancer",
      authors: "Johnston S, Martin M, Di Leo A, et al.", journal: "NPJ Breast Cancer", year: 2019,
      pmid: "30675515", doi: "10.1038/s41523-018-0097-z", participants: 493,
      tldr: "Adding abemaciclib to an aromatase inhibitor delayed progression in postmenopausal women starting treatment for advanced breast cancer.",
      summary: "Women with hormone receptor-positive, HER2-negative disease received anastrozole or letrozole with abemaciclib or placebo. The investigators measured the time before the cancer grew or the patient died.",
      findings: ["Median progression-free survival was 28.18 months with abemaciclib and 14.76 months with placebo.", "Severe diarrhoea was more frequent with abemaciclib."],
      whatItMeans: "Patients generally had more time before their disease worsened.",
      caveats: ["The trial reported overall survival separately."],
      trials: ["monarch-3"], drugs: ["abemaciclib", "anastrozole", "letrozole"],
    }),
    paper({
      id: "paper-monarch-3-os-2024", name: "Abemaciclib plus a nonsteroidal aromatase inhibitor as initial therapy for HR+, HER2- advanced breast cancer: final overall survival results of MONARCH 3",
      authors: "Goetz MP, Toi M, Huober J, et al.", journal: "Ann Oncol", year: 2024,
      pmid: "38729566", doi: "10.1016/j.annonc.2024.04.013", participants: 493, studyRole: "updated-analysis",
      tldr: "Median survival was longer with abemaciclib, but the difference was statistically uncertain.",
      summary: "After a median follow-up of 8.1 years, investigators compared survival in the same postmenopausal women who had started an aromatase inhibitor with either abemaciclib or placebo.",
      findings: ["Median overall survival was 66.8 months with abemaciclib and 53.7 months with placebo.", "The hazard ratio for death was 0.804 with a 95% confidence interval from 0.637 to 1.015."],
      whatItMeans: "The trial established a delay in progression. The final analysis could not establish a gain in overall survival.",
      caveats: ["The confidence interval includes no difference in the hazard of death."],
      trials: ["monarch-3"], drugs: ["abemaciclib", "anastrozole", "letrozole"],
    }),
    paper({
      id: "paper-paloma-2-os-2024", name: "Overall Survival With Palbociclib Plus Letrozole in Advanced Breast Cancer",
      authors: "Slamon DJ, Diéras V, Rugo HS, et al.", journal: "J Clin Oncol", year: 2024,
      pmid: "38252901", doi: "10.1200/JCO.23.00137", participants: 666, studyRole: "updated-analysis",
      tldr: "PALOMA-2 did not establish that adding palbociclib to letrozole helped women live longer.",
      summary: "The trial followed postmenopausal women with oestrogen receptor-positive, HER2-negative disease who had received no previous systemic treatment for advanced cancer. Survival status was missing more often in the placebo group.",
      findings: ["Median survival was 53.9 months with palbociclib and 51.2 months with placebo.", "After investigators recovered some missing survival data the hazard ratio for death was 0.92, with a 95% confidence interval from 0.76 to 1.12."],
      whatItMeans: "The earlier delay in progression did not establish a survival gain.",
      caveats: ["Missing outcomes limit interpretation of both estimates. Both analyses followed the same people."],
      trials: ["paloma-2"], drugs: ["palbociclib", "letrozole"],
    }),
    paper({
      id: "paper-postmonarch-pfs-2025", name: "Abemaciclib Plus Fulvestrant in Advanced Breast Cancer After Progression on CDK4/6 Inhibition: Results From the Phase III postMONARCH Trial",
      authors: "Kalinsky K, Bianchini G, Hamilton E, et al.", journal: "J Clin Oncol", year: 2025,
      pmid: "39693591", doi: "10.1200/JCO-24-02086", participants: 368,
      tldr: "Adding abemaciclib to fulvestrant delayed progression after previous CDK4/6 treatment.",
      summary: "Most participants had progression on a CDK4/6 inhibitor and an aromatase inhibitor for advanced disease. The trial also allowed recurrence during or after adjuvant CDK4/6 inhibition and endocrine therapy. Both groups switched to fulvestrant.",
      findings: ["Investigators reported median progression-free survival of 6.0 months with abemaciclib and 5.3 months with placebo.", "Independent review also favoured abemaciclib."],
      whatItMeans: "The comparison isolates the addition of abemaciclib when changing endocrine therapy.",
      caveats: ["Few participants had already received abemaciclib. The trial excluded intervening systemic therapy."],
      trials: ["postmonarch"], drugs: ["abemaciclib", "fulvestrant"],
    }),
    paper({
      id: "paper-postmonarch-os-2026", name: "Overall survival from the phase III postMONARCH trial of abemaciclib plus fulvestrant versus placebo plus fulvestrant for HR-positive, HER2-negative advanced breast cancer following progression on a prior CDK4/6 inhibitor plus endocrine therapy",
      authors: "Kalinsky K, Wander SA, Hamilton E, et al.", journal: "Ann Oncol", year: 2026,
      pmid: "42926108", doi: "10.1016/j.annonc.2026.10.1283", participants: 368, studyRole: "updated-analysis",
      tldr: "The final postMONARCH analysis did not establish a survival benefit from adding abemaciclib to fulvestrant after earlier CDK4/6 treatment.",
      summary: "The researchers followed the same trial participants until they had recorded 200 deaths. The updated analysis of time to progression or death continued to favour abemaciclib.",
      findings: ["Median overall survival was 32.1 months with abemaciclib and 24.6 months with placebo.", "The hazard ratio for death was 0.80 with a 95% confidence interval from 0.60 to 1.06."],
      whatItMeans: "The difference in median survival remained uncertain.",
      caveats: ["The result missed the trial’s planned significance boundary. The updated progression analysis reported a nominal P value."],
      trials: ["postmonarch"], drugs: ["abemaciclib", "fulvestrant"],
    }),
    paper({
      id: "paper-tropics-02-pfs-2022", name: "Sacituzumab Govitecan in Hormone Receptor-Positive/Human Epidermal Growth Factor Receptor 2-Negative Metastatic Breast Cancer",
      authors: "Rugo HS, Bardia A, Marmé F, et al.", journal: "J Clin Oncol", year: 2022,
      pmid: "36027558", doi: "10.1200/JCO.22.01002", participants: 543,
      tldr: "Sacituzumab govitecan delayed progression compared with single-drug chemotherapy in people whose cancer had grown despite several treatments.",
      summary: "TROPiCS-02 enrolled people with endocrine-resistant, inoperable recurrent or metastatic breast cancer after chemotherapy. Independent reviewers assessed progression. The comparison group received the physician’s choice of eribulin, vinorelbine, capecitabine or gemcitabine.",
      findings: ["Median progression-free survival was 5.5 months with sacituzumab govitecan and 4.0 months with chemotherapy.", "Severe treatment-related neutropenia and diarrhoea were more frequent with sacituzumab govitecan."],
      whatItMeans: "The study measured a delay in progression after extensive previous treatment.",
      caveats: ["Survival data were immature at this report. The study did not compare the order of two antibody-drug conjugates."],
      trials: ["tropics-02"], drugs: ["sacituzumab-govitecan"],
    }),
  ],
  supplements: [
    { id: "monarch-3", keyPapers: ["paper-monarch-3-pfs-2019", "paper-monarch-3-os-2024"] },
    { id: "paloma-2", keyPapers: ["paper-paloma-2-os-2024", "paper-li-paloma2-paloma3-her2low-ebiomedicine-2024"] },
    { id: "emerald", keyPapers: ["paper-emerald-elacestrant-jco-2022"] },
    { id: "postmonarch", keyPapers: ["paper-postmonarch-pfs-2025", "paper-postmonarch-os-2026"] },
    { id: "tropics-02", keyPapers: ["paper-tropics-02-pfs-2022", "paper-rugo-tropics-02-hrqol-oncologist-2024"] },
  ],
};
export default spike;
