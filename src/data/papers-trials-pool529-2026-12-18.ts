import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}` });
const reading = (pmcid: string) => ({
  version: "published" as const, source: "PubMed Central", pmcid,
  url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`, accessed: asOf,
});
const article = (pmcid: string) => ({ label: "Full paper", url: reading(pmcid).url });

export const trialsPool529: TrialInput[] = [
  {
    kind: "trial", id: "pitvin", name: "PITVIN", nct: "NCT01861535", phase: "3", asOf,
    design: "non-inferiority", allocation: { method: "randomized", masking: "open-label", designType: "parallel" },
    setting: "High-grade precancerous lesions of the vulva",
    tldr: "Researchers compared imiquimod cream with surgery for high-grade changes in the skin of the vulva.",
    summary: "PITVIN asked whether imiquimod could clear the visible lesions as often as surgery within a set margin. The trial assessed complete clinical response at six months. A separate study used pretreatment biopsies from the cream group to examine why some lesions cleared earlier than others.",
    cancers: ["vulvar"], drugs: ["imiquimod"], keyPapers: ["paper-pitvin-immune-response"],
    links: [registry("NCT01861535"), article("PMC12542709")],
  },
  {
    kind: "trial", id: "luo-cart-btki", name: "CD19 CAR T cells with or without a BTK inhibitor in B-cell lymphoma",
    nct: "NCT05020392", phase: "3", asOf, allocation: { method: "non-randomized", masking: "open-label", designType: "parallel" },
    setting: "Relapsed or refractory CD19-positive B-cell lymphoma",
    tldr: "People receiving engineered immune cells could also take a drug that blocks a signal inside B cells.",
    summary: "The trial studied the safety of chimeric antigen receptor (CAR) T cells directed at CD19, alone or with a Bruton tyrosine kinase (BTK) inhibitor. Treatment depended on patient preference, health and financial circumstances. Differences between the groups could therefore reflect who received the extra drug.",
    result: "Low blood cell counts were common in both groups. Complete responses were more frequent with the combination, but the groups were small and treatment was chosen.",
    cancers: ["non-hodgkin-lymphoma", "dlbcl", "follicular-lymphoma", "burkitt-lymphoma", "mantle-cell-lymphoma"],
    keyPapers: ["paper-luo-cart-btki"], links: [registry("NCT05020392"), article("PMC12541673")],
  },
  {
    kind: "trial", id: "attlas", name: "ATTLAS", nct: "NCT03991403", phase: "3", status: "positive", yearReported: 2024, enrolled: 228, asOf,
    allocation: { method: "randomized", masking: "open-label", designType: "parallel" },
    setting: "Advanced non-squamous non-small cell lung cancer with an EGFR mutation or ALK rearrangement",
    tldr: "The study compared two drug combinations after targeted lung cancer treatment stopped working.",
    summary: "ATTLAS compared atezolizumab, bevacizumab, paclitaxel and carboplatin with pemetrexed and a platinum drug. The main outcome was time without progression. Researchers later studied a subset with tumour tissue available after resistance to an epidermal growth factor receptor (EGFR) inhibitor.",
    result: "Median investigator-assessed progression-free survival was 8.48 months with atezolizumab plus bevacizumab, paclitaxel and carboplatin versus 5.62 months with pemetrexed and platinum (hazard ratio 0.62, 95% confidence interval 0.45 to 0.86; p = 0.004); overall survival was similar (20.63 versus 20.27 months, hazard ratio 1.01).",
    cancers: ["nsclc"], drugs: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin", "pemetrexed", "cisplatin"],
    keyPapers: ["paper-attlas-jco-2024", "paper-attlas-spatial"], links: [registry("NCT03991403"), article("PMC11095857"), article("PMC12581073")],
  },
];

export const papersPool529: PaperInput[] = [
  {
    kind: "paper", id: "paper-defi-long-term", name: "Long-term nirogacestat treatment for progressing desmoid tumours in DeFi",
    authors: "Ratan R, Kasper B, Alcindor T, et al.", journal: "Journal of Clinical Oncology", year: 2025, asOf,
    pmid: "41115259", doi: "10.1200/JCO-25-00582", reading: reading("PMC12634144"), paperType: "rct",
    studyRole: "updated-analysis", trials: ["defi"], registrations: [{ id: "NCT03785964", relation: "parent-trial", statedIn: "multiple" }],
    participants: 70, analysisTiming: { dataCutoff: "2024-12-19" }, cancers: ["desmoid-tumour"], drugs: ["nirogacestat"],
    tldr: "Some desmoid tumours continued to shrink after two years on nirogacestat.",
    summary: "The final follow-up included the 70 adults originally assigned nirogacestat. Of these, 69 took at least one dose and 39 continued into the open-label extension. Researchers counted responses through each year, including people who had already stopped treatment.",
    findings: ["Through four years, 32 of 70 people had a confirmed response, including 8 complete responses.", "The estimated proportion alive without progression at four years was 78.8% (95% confidence interval 65.6% to 87.4%).", "Adverse events led 18 of 70 people to stop treatment through four years."],
    whatItMeans: "Some responses developed late. The study leaves open how long to continue treatment after a response.",
    caveats: ["This report follows one arm only. It excludes people who switched from placebo.", "Only 15 people received at least four years of treatment. The median exposure of 33.6 months describes time on the drug."],
    links: [article("PMC12634144"), registry("NCT03785964")],
  },
  {
    kind: "paper", id: "paper-pitvin-immune-response", name: "Immune cells and time to lesion clearance with imiquimod in PITVIN",
    authors: "Muntinga CLP, de Vos van Steenwijk PJ, Kooreman LFS, et al.", journal: "Journal for ImmunoTherapy of Cancer", year: 2025, asOf,
    pmid: "41120128", doi: "10.1136/jitc-2025-012666", reading: reading("PMC12542709"), paperType: "translational",
    studyRole: "biomarker-substudy", trials: ["pitvin"], registrations: [{ id: "NCT01861535", relation: "parent-trial", statedIn: "multiple" }],
    participants: 38, cancers: ["vulvar"], drugs: ["imiquimod"],
    tldr: "People whose vulvar lesions cleared sooner with imiquimod tended to have more helper T cells in the lesion before treatment.",
    summary: "Researchers studied pretreatment biopsies from people with high-grade precancerous lesions of the vulva who followed the imiquimod protocol. They counted immune cells in the surface layer and underlying tissue and compared the counts by response.",
    findings: ["Of 38 people, 27 had no visible lesion at 16 weeks, 4 more responded by six months and 7 still had high-grade changes.", "The median helper T cell count per square millimetre of surface tissue was 83 in early responders, 50 in later responders and 39 in people without a response."],
    whatItMeans: "The immune cells present before treatment may help explain differences in how quickly lesions clear.",
    caveats: ["This analysis included only the cream group and just four later responders. It did not test a biopsy rule for choosing treatment duration."],
    links: [article("PMC12542709"), registry("NCT01861535")],
  },
  {
    kind: "paper", id: "paper-luo-cart-btki", name: "Safety and response with CD19 CAR T cells and BTK inhibition in B-cell lymphoma",
    authors: "Luo W, Zhang Y, Li C, et al.", journal: "Cancer Medicine", year: 2025, asOf,
    pmid: "41123227", doi: "10.1002/cam4.71321", reading: reading("PMC12541673"), paperType: "nonrandomized-trial",
    studyRole: "primary-report", trials: ["luo-cart-btki"], registrations: [{ id: "NCT05020392", relation: "primary-study", statedIn: "multiple" }],
    participants: 37, analysisTiming: { medianFollowUpMonths: 6.8 }, cancers: ["non-hodgkin-lymphoma", "dlbcl"],
    sampleFlow: [{ stage: "Screened", n: 46 }, { stage: "Treated", n: 37 }],
    tldr: "More people had a complete response with the extra drug, but how they chose treatment may explain some of the difference.",
    summary: "Luo and colleagues studied adults with B-cell lymphoma that had come back or resisted treatment. All received chimeric antigen receptor (CAR) T cells targeting CD19. Of these, 13 also took a Bruton tyrosine kinase (BTK) inhibitor and 24 received the cells alone. Safety was the main outcome.",
    findings: ["Cytokine release syndrome occurred in 17 of 37 people. One person had a grade 3 episode.", "Complete response rates were 61.5% with the combination and 25.0% with cells alone. Overall response rates were 84.6% and 66.7%.", "The overall survival log-rank test gave p = 0.029, while the hazard ratio of 0.13 had a 95% confidence interval of 0.02 to 1.10. The study found no clear difference in progression-free survival or response duration."],
    whatItMeans: "The study cannot establish whether adding the inhibitor extends life.",
    caveats: ["Treatment was chosen, several types of lymphoma were included and median follow-up was 6.8 months.", "The paper does not specify the starting point for each survival analysis. The overall survival interval includes no difference despite the log-rank result."],
    links: [article("PMC12541673"), registry("NCT05020392")],
  },
  {
    kind: "paper", id: "paper-attlas-spatial", name: "Tumour tissue after resistance to EGFR inhibitors in ATTLAS and a separate lung cancer cohort",
    authors: "Bang YH, Park GH, Oh JW, et al.", journal: "Journal for ImmunoTherapy of Cancer", year: 2025, asOf,
    pmid: "41173494", doi: "10.1136/jitc-2025-012374", reading: reading("PMC12581073"), paperType: "translational",
    studyRole: "biomarker-substudy", trials: ["attlas"], registrations: [{ id: "NCT03991403", relation: "parent-trial", statedIn: "trial-registration" }],
    participants: 143, cancers: ["nsclc"], sampleFlow: [{ stage: "Available tissue", n: 157, excluded: [{ reason: "Tissue quality", n: 14 }] }, { stage: "Eligible for image analysis", n: 143 }],
    tldr: "Researchers looked at cells in lung tumour samples for clues to who might respond to immunotherapy after targeted treatment.",
    summary: "After resistance to epidermal growth factor receptor (EGFR) inhibitors, researchers studied 89 people who received checkpoint inhibitor monotherapy and 54 participants in ATTLAS. The trial subset included 36 people on the four-drug combination and 18 on pemetrexed and carboplatin.",
    findings: ["In the trial subset with more lymphocytes in the cancer area, the progression-free survival hazard ratio for the four drugs versus chemotherapy was 0.42 (95% confidence interval 0.19 to 0.91).", "For people with more endothelial cells the corresponding estimate was 0.29 (0.07 to 1.15).", "In the separate monotherapy cohort, response rates were 41.7% with higher lymphocyte density and 9.7% with lower density."],
    whatItMeans: "These tissue findings need independent testing before they can guide a choice between treatments.",
    caveats: ["The trial analysis was post hoc and required usable tissue. Researchers chose cut-offs using survival outcomes.", "The text does not give the size of each treatment group within the high-marker subsets. The forest plot values for the remaining trial subgroups could not be verified from the text layer."],
    links: [article("PMC12581073"), registry("NCT03991403")],
  },
];
