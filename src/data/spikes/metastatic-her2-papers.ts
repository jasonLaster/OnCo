import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";
import { doi, pubmed } from "./tnbc-evidence-shared";

// Europe PMC metadata and abstracts checked 2026-12-11. The active and untreated
// subgroups come from the full text of Lin et al. (PMC9716438).
const triplet = ["tucatinib", "trastuzumab", "capecitabine"];
function paper(p: Omit<PaperInput, "kind" | "asOf" | "links"> & { doi: string; pmid: string }): PaperInput {
  return {
    kind: "paper", asOf: "2026-12-11", tags: ["her2-evidence", "reasoning-pilot"],
    cancers: ["breast-her2-positive"],
    links: [doi(p.doi, p.journal), pubmed(p.pmid)], ...p,
  };
}

const papers = [
  paper({
    id: "paper-cleopatra-end-of-study-2020",
    name: "Pertuzumab, trastuzumab, and docetaxel for HER2-positive metastatic breast cancer (CLEOPATRA): end-of-study results from a double-blind, randomised, placebo-controlled, phase 3 study",
    journal: "Lancet Oncology", journals: ["lancet-oncology"], year: 2020, authors: "Swain SM, Miles D, Kim SB, et al.",
    pmid: "32171426", doi: "10.1016/s1470-2045(19)30863-0", participants: 808,
    paperType: "rct", studyRole: "updated-analysis",
    trials: ["cleopatra"], drugs: ["pertuzumab", "trastuzumab", "docetaxel"],
    tldr: "At eight years, more people were alive in the group assigned to add pertuzumab to trastuzumab and docetaxel.",
    summary: "CLEOPATRA followed people starting first-line treatment for HER2-positive metastatic breast cancer. The end-of-study analysis compared survival by original treatment assignment. Median survival was 57.1 months with pertuzumab and 40.8 months with placebo.",
    findings: ["Eight-year survival was 37% with pertuzumab and 23% with placebo.", "The hazard ratio for death was 0.69 (95% confidence interval 0.58 to 0.82)."],
    whatItMeans: "The survival difference seen earlier in CLEOPATRA persisted with longer follow-up.",
    caveats: ["This was a descriptive analysis after the confirmatory survival test.", "The placebo group included 50 people who later received pertuzumab."],
  }),
  paper({
    id: "paper-destiny-breast03-long-term-2024",
    name: "Trastuzumab deruxtecan versus trastuzumab emtansine in HER2-positive metastatic breast cancer: long-term survival analysis of the DESTINY-Breast03 trial",
    journal: "Nature Medicine", journals: ["nature-medicine"], year: 2024, authors: "Cortés J, Hurvitz SA, Im SA, et al.",
    pmid: "38825627", doi: "10.1038/s41591-024-03021-7", participants: 524,
    paperType: "rct", studyRole: "updated-analysis",
    trials: ["destiny-breast03"], drugs: ["trastuzumab-deruxtecan", "trastuzumab-emtansine"],
    tldr: "After earlier treatment with trastuzumab and a taxane, people given trastuzumab deruxtecan lived longer than those given trastuzumab emtansine. Lung inflammation was more common.",
    summary: "This update of DESTINY-Breast03 reports median overall survival of 52.6 months with trastuzumab deruxtecan and 42.7 months with trastuzumab emtansine. The investigators assessed progression in this update. Blinded central review supplied the earlier primary endpoint.",
    findings: ["The hazard ratio for death was 0.73 (95% confidence interval 0.56 to 0.94).", "Adjudicated drug-related interstitial lung disease or pneumonitis occurred in 16.7% and 3.4%, respectively."],
    whatItMeans: "Longer follow-up allowed the researchers to estimate median survival in both groups.",
    caveats: ["This survival update was exploratory after the earlier analysis met the statistical threshold.", "The trial excluded previous HER2-directed antibody-drug conjugates."],
  }),
  paper({
    id: "paper-her2climb-final-os-2022",
    name: "Tucatinib versus placebo added to trastuzumab and capecitabine for patients with pretreated HER2+ metastatic breast cancer with and without brain metastases (HER2CLIMB): final overall survival analysis",
    journal: "Annals of Oncology", journals: ["annals-of-oncology"], year: 2022, authors: "Curigliano G, Mueller V, Borges V, et al.",
    pmid: "34954044", doi: "10.1016/j.annonc.2021.12.005", participants: 612,
    paperType: "rct", studyRole: "updated-analysis",
    trials: ["her2climb"], drugs: triplet,
    tldr: "People who took tucatinib with trastuzumab and capecitabine lived longer than those who took the same two medicines with a placebo.",
    summary: "The final survival analysis of HER2CLIMB followed the randomized groups for a median of 29.6 months. Median survival was 24.7 months with tucatinib and 19.2 months with placebo. The investigators also assessed progression in this follow-up.",
    findings: ["The hazard ratio for death was 0.73 (95% confidence interval 0.59 to 0.90).", "Median progression-free survival was 7.6 months with tucatinib and 4.9 months with placebo."],
    whatItMeans: "The survival difference persisted after longer follow-up in a population that included people with brain metastases.",
    caveats: ["The protocol allowed people assigned placebo to switch to tucatinib after the primary analysis.", "This follow-up was descriptive."],
  }),
  paper({
    id: "paper-her2climb-brain-update-2023",
    name: "Tucatinib vs Placebo, Both in Combination With Trastuzumab and Capecitabine, for Previously Treated ERBB2 (HER2)-Positive Metastatic Breast Cancer in Patients With Brain Metastases: Updated Exploratory Analysis of the HER2CLIMB Randomized Clinical Trial",
    journal: "JAMA Oncology", journals: ["jama-oncology"], year: 2023, authors: "Lin NU, Murthy RK, Abramson V, et al.",
    pmid: "36454580", doi: "10.1001/jamaoncol.2022.5610", participants: 291,
    paperType: "rct", studyRole: "updated-analysis",
    trials: ["her2climb"], drugs: triplet, cancers: ["breast-her2-positive", "her2-positive-breast-brain-metastases"],
    tldr: "Among people whose cancer had spread to the brain, those assigned tucatinib lived longer and went longer without the cancer growing in the brain.",
    summary: "The HER2CLIMB investigators followed people with brain metastases and distinguished stable disease after treatment from untreated lesions or progression after local therapy. In the active group, median overall survival was 21.4 months with tucatinib and 11.8 months with placebo. Both groups received trastuzumab and capecitabine.",
    findings: ["For active brain metastases the hazard ratio for progression in the brain or death was 0.34 (95% confidence interval 0.22 to 0.54).", "The hazard ratio for death in that group was 0.52 (95% confidence interval 0.36 to 0.77)."],
    whatItMeans: "The active group included people who had never had local treatment for their brain metastases and others whose cancer grew after local treatment.",
    caveats: ["The subgroup analyses were exploratory.", "People who needed immediate local treatment had to receive it before entering the trial."],
  }),
  paper({
    id: "paper-frenel-tucatinib-after-tdxd-2024",
    name: "Tucatinib Combination Treatment After Trastuzumab-Deruxtecan in Patients With ERBB2-Positive Metastatic Breast Cancer",
    journal: "JAMA Network Open", year: 2024, authors: "Frenel JS, Zeghondy J, Guérin-Charbonnel C, et al.",
    pmid: "38568692", doi: "10.1001/jamanetworkopen.2024.4435", participants: 101,
    paperType: "observational", studyRole: "primary-report", drugs: [...triplet, "trastuzumab-deruxtecan"],
    tldr: "French researchers followed people who took tucatinib, trastuzumab and capecitabine after trastuzumab deruxtecan. Everyone received the same combination.",
    summary: "Researchers at 12 French centres reviewed records for 101 people from the start of the tucatinib combination. Of these, 82 had progressed on trastuzumab deruxtecan and 18 had stopped it because of side effects. The table lists the remaining reason as unknown. The combination was the immediate next treatment for 86 people.",
    findings: [
      "Median progression-free survival was 4.7 months (95% confidence interval 3.9 to 5.6). Median overall survival was 13.4 months. The lower confidence limit was 11.1 months and the upper limit was not reached.",
      "Tumours shrank or disappeared in 29 of the 89 people with response data. The other 12 had no response data available.",
      "Of 16 people with active brain metastases, 15 had brain response data. Three of those 15 had a response in the brain.",
      "With a median follow-up of 11.6 months, 76 people stopped the combination because the cancer progressed and 25 stopped because of side effects.",
    ],
    whatItMeans: "The study describes what happened after the switch. It cannot tell us whether another treatment would have worked better.",
    caveats: ["Treatment was chosen in routine care. The timing of assessments was not standardised.", "The text and table disagree on how many brain responses were complete. The discussion also gives different response percentages without specifying the denominator."],
  }),
];

const spike: Spike = {
  cancerId: "breast-her2-positive", entities: papers, patch: { keyPapers: papers.map(p => p.id) },
  supplements: [
    { id: "paper-destiny-breast03-nejm-2022", pmid: "35320644" },
    { id: "cleopatra", keyPapers: ["paper-cleopatra-end-of-study-2020"] },
    { id: "destiny-breast03", keyPapers: ["paper-destiny-breast03-long-term-2024", "paper-iwata-destiny-breast03-asian-cancer-sci-2024"] },
    { id: "her2climb", keyPapers: ["paper-her2climb-final-os-2022", "paper-her2climb-brain-update-2023"], drugs: ["capecitabine"] },
    { id: "tucatinib", keyPapers: ["paper-frenel-tucatinib-after-tdxd-2024"] },
  ],
};
export default spike;
