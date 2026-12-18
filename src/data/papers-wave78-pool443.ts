import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-17";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: "https://clinicaltrials.gov/study/" + id });
const links = (pmid: string, pmc: string, doi: string) => [
  { label: "Full text and supplementary material", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmc + "/" },
  { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
  { label: "Journal article", url: "https://doi.org/" + doi },
];

export const papersWave78Pool443: PaperInput[] = [
  {
    kind: "paper", asOf, id: "paper-vernieri-fasting-mimicking-diet-2022",
    name: "Fasting-Mimicking Diet Is Safe and Reshapes Metabolism and Antitumor Immunity in Patients with Cancer",
    authors: "Vernieri C, Fucà G, Ligorio F, Huber V, Vingiani A, Iannelli F, Raimondi A, Rinchai D, Frigè G, Belfiore A, Lalli L, Chiodoni C, Cancila V, Zanardi F, Ajazi A, Cortellino S, Vallacchi V, Squarcina P, Cova A, Pesce S, Frati P, Mall R, Corsetto PA, Rizzo AM, Ferraris C, Folli S, Garassino MC, Capri G, Bianchi G, Colombo MP, Minucci S, Foiani M, Longo VD, Apolone G, Torri V, Pruneri G, Bedognetti D, Rivoltini L, de Braud F.",
    journal: "Cancer Discovery", journals: ["cancer-discovery"], year: 2022,
    pmid: "34789537", doi: "10.1158/2159-8290.CD-21-0030",
    paperType: "nonrandomized-trial", studyRole: "primary-report", participants: 101, changedPractice: false,
    registrations: [
      { ...registry("NCT03340935"), relation: "primary-study", statedIn: "multiple" },
      { ...registry("NCT03454282"), relation: "sister-trial", statedIn: "multiple", note: "Separate unplanned interim analysis of paired breast tumour samples in DigesT." },
    ],
    tldr: "In a closely monitored study of 101 people with cancer, 12.9% had severe side effects linked to a fasting-mimicking diet. The study could not tell whether the diet helped control cancer.",
    summary: "In tumor-bearing mice, cyclic fasting or fasting-mimicking diets (FMD) enhance the activity of antineoplastic treatments by modulating systemic metabolism and boosting antitumor immunity. Here we conducted a clinical trial to investigate the safety and biological effects of cyclic, five-day FMD in combination with standard antitumor therapies. In 101 patients, the FMD was safe, feasible, and resulted in a consistent decrease of blood glucose and growth factor concentration, thus recapitulating metabolic changes that mediate fasting/FMD anticancer effects in preclinical experiments. Integrated transcriptomic and deep-phenotyping analyses revealed that FMD profoundly reshapes anticancer immunity by inducing the contraction of peripheral blood immunosuppressive myeloid and regulatory T-cell compartments, paralleled by enhanced intratumor Th1/cytotoxic responses and an enrichment of IFNγ and other immune signatures associated with better clinical outcomes in patients with cancer. Our findings lay the foundations for phase II/III clinical trials aimed at investigating FMD antitumor efficacy in combination with standard antineoplastic treatments.\nSignificance:\nCyclic FMD is well tolerated and causes remarkable systemic metabolic changes in patients with different tumor types and treated with concomitant antitumor therapies. In addition, the FMD reshapes systemic and intratumor immunity, finally activating several antitumor immune programs. Phase II/III clinical trials are needed to investigate FMD antitumor activity/efficacy.",
    findings: [
      "The upper limit of the 90% confidence interval for severe diet-related side effects was 19.7%, below the prespecified 20% threshold. One patient developed grade 4 low blood sugar.",
      "Among 99 people with metabolic measurements, median blood glucose fell by 18.6%. Researchers also saw changes in circulating immune cells in a subgroup of 38.",
      "In a separate unplanned interim analysis of 22 people with early breast cancer in DigesT, researchers found more tumour-infiltrating CD8-positive T cells in surgical tissue after the diet than in biopsies before it.",
    ],
    whatItMeans: "The trial tested whether severe side effects stayed below a chosen threshold. Changes in blood or tissue cannot establish a survival benefit.",
    caveats: [
      "The single-arm trial mixed cancer types and treatments. The small comparison group for immune changes included people who declined the diet trial, so selection could explain differences.",
      "The supplementary methods required a body mass index of at least 20 and excluded recent unintentional weight loss of at least 5% in three months and diabetes treated with insulin or insulin secretagogues. Safety outside these criteria is uncertain.",
      "The DigesT analysis required paired tissue and had no untreated control. Biopsies and surgical specimens may differ for reasons unrelated to the diet.",
    ],
    cancers: ["breast-cancer", "colorectal", "lung-cancer"], technologies: ["fasting-mimicking-diet"],
    links: links("34789537", "PMC9762338", "10.1158/2159-8290.CD-21-0030"),
  },
  {
    kind: "paper", asOf, id: "paper-magbanua-ispy2-ctdna-mri-2021",
    name: "Circulating tumor DNA and magnetic resonance imaging to predict neoadjuvant chemotherapy response and recurrence risk",
    authors: "Magbanua MJM, Li W, Wolf DM, Yau C, Hirst GL, Swigart LB, Newitt DC, Gibbs J, Delson AL, Kalashnikova E, Aleshin A, Zimmermann B, Chien AJ, Tripathy D, Esserman L, Hylton N, van 't Veer L.",
    journal: "NPJ Breast Cancer", year: 2021, pmid: "33767190", doi: "10.1038/s41523-021-00239-3",
    paperType: "translational", studyRole: "biomarker-substudy", participants: 84, changedPractice: false,
    trials: ["i-spy-2"], registrations: [{ ...registry("NCT01042379"), relation: "parent-trial", statedIn: "methods" }],
    tldr: "In a small breast cancer study, adding a blood test to scans did not clearly improve early prediction of response to chemotherapy. Detectable tumour DNA just before surgery was linked to a higher risk of distant recurrence or death.",
    summary: "We investigated whether serial measurements of circulating tumor DNA (ctDNA) and functional tumor volume (FTV) by magnetic resonance imaging (MRI) can be combined to improve prediction of pathologic complete response (pCR) and estimation of recurrence risk in early breast cancer patients treated with neoadjuvant chemotherapy (NAC). We examined correlations between ctDNA and FTV, evaluated the additive value of ctDNA to FTV-based predictors of pCR using area under the curve (AUC) analysis, and analyzed the impact of FTV and ctDNA on distant recurrence-free survival (DRFS) using Cox regressions. The levels of ctDNA (mean tumor molecules/mL plasma) were significantly correlated with FTV at all time points (p < 0.05). Median FTV in ctDNA-positive patients was significantly higher compared to those who were ctDNA-negative (p < 0.05). FTV and ctDNA trajectories in individual patients showed a general decrease during NAC. Exploratory analysis showed that adding ctDNA information early during treatment to FTV-based predictors resulted in numerical but not statistically significant improvements in performance for pCR prediction (e.g., AUC 0.59 vs. 0.69, p = 0.25). In contrast, ctDNA-positivity after NAC provided significant additive value to FTV in identifying patients with increased risk of metastatic recurrence and death (p = 0.004). In this pilot study, we demonstrate that ctDNA and FTV were correlated measures of tumor burden. Our preliminary findings based on a limited cohort suggest that ctDNA at surgery improves FTV as a predictor of metastatic recurrence and death. Validation in larger studies is warranted.",
    analysisTiming: { dataCutoff: "2019-02-20" },
    sampleFlow: [
      { stage: "Paired blood and imaging data in the study", n: 84 },
      { stage: "Survival data available", n: 75 },
      { stage: "Both markers available for the survival model after chemotherapy", n: 58 },
    ],
    findings: [
      "In 53 women with detectable tumour DNA at baseline, adding blood results to the early imaging model raised the area under the curve from 0.59 to 0.69 (p = 0.25). Supplementary Table 1 also shows no clear improvement between regimens or just before surgery.",
      "During a median follow-up of 4.8 years, 10 of 75 women with follow-up developed distant metastases and 8 of them died.",
      "Supplementary Table 2 reports a hazard ratio of 11.50 for detectable tumour DNA alone in 60 women (95% confidence interval 2.87 to 46.14). After adjustment for tumour volume, response and subtype in 58 women, the estimate was 14.25 (2.27 to 89.3).",
      "The test for interaction between tumour volume and circulating tumour DNA did not show a clear difference (p = 0.1245).",
    ],
    whatItMeans: "A positive blood test after chemotherapy may help identify people at higher risk. The study did not test whether changing treatment based on the result helps them.",
    caveats: [
      "The combined survival model had only 8 events. Estimates are imprecise and the exploratory models need independent validation.",
      "Follow-up began at consent, before the blood draw used to define the groups. Patients had to reach that draw, which can introduce selection and immortal-time bias.",
    ],
    cancers: ["breast-cancer"], technologies: ["liquid-biopsy", "mri"], terms: ["ctdna", "pcr"], drugs: ["paclitaxel"],
    links: links("33767190", "PMC7994408", "10.1038/s41523-021-00239-3"),
  },
];
