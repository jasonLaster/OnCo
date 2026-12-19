import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";

const ctLink = (nct: string, label?: string) => ({
  label: label ?? `ClinicalTrials.gov ${nct}`,
  url: `https://clinicaltrials.gov/study/${nct}`,
});
const pmLink = (pmid: string) => ({
  label: `PubMed ${pmid}`,
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
});
const pmcUrl = (pmcid: string) => `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;

function article(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  nct: string,
  relation: "primary-study" | "parent-trial" = "primary-study",
): Pick<PaperInput, "kind" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "registrations" | "links"> {
  const url = pmcUrl(pmcid);
  const registryUrl = `https://clinicaltrials.gov/study/${nct}`;
  return {
    kind: "paper",
    year: 2024,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registryUrl, relation }],
    links: [
      { label: journal, url: `https://doi.org/${doi}` },
      pmLink(pmid),
      { label: "Full text (PMC)", url },
      ctLink(nct),
    ],
  };
}

export const trialsPool555: TrialInput[] = [
  {
    kind: "trial",
    id: "choice-01",
    name: "CHOICE-01",
    nct: "NCT03856411",
    asOf,
    phase: "3",
    status: "positive",
    yearReported: 2024,
    enrolled: 465,
    enrolledBasis: "randomised",
    enrolledNote: "465 patients were randomised across 59 hospitals in China (309 toripalimab plus chemotherapy, 156 placebo plus chemotherapy); 464 received at least one dose and formed the safety population (308 vs 156).",
    sponsor: "Shanghai Junshi Bioscience Co., Ltd.",
    allocation: {
      method: "randomized",
      ratio: "2:1",
      masking: "double-blind",
      stratifiedBy: [
        "Baseline PD-L1 expression (tumour cells below 1% vs 1% or more)",
        "Histology (squamous vs non-squamous)",
        "Smoking status (frequent 20 or more pack-years vs infrequent or non-smoker)",
      ],
    },
    setting: "Adults in China with previously untreated locally advanced (stage IIIB or IIIC) or metastatic (stage IVA or IVB) non-small-cell lung cancer without EGFR or ALK mutations",
    tldr: "Adding toripalimab to first-line chemotherapy prolonged survival in advanced non-small-cell lung cancer without EGFR or ALK mutations. The benefit was seen in non-squamous disease and was not shown in squamous disease.",
    summary: "CHOICE-01 randomly assigned 465 patients in a 2:1 ratio to toripalimab or placebo alongside histology-specific platinum chemotherapy (pemetrexed plus cisplatin or carboplatin for non-squamous disease; nab-paclitaxel plus carboplatin for squamous disease) for four to six cycles, followed by maintenance toripalimab or placebo for up to two years. Active crossover from placebo to toripalimab after progression was allowed. In the prespecified final overall survival analysis after 283 deaths, survival was longer with toripalimab in the overall population and in non-squamous disease, whereas no survival benefit was shown in squamous disease.",
    result: "Median overall survival was 23.8 months with toripalimab plus chemotherapy versus 17.0 months with placebo plus chemotherapy (printed HR 0.69, 95% CI 0.57 to 0.93; nominal P = 0.01; Figure 2a prints the same ratio with an interval of 0.53 to 0.92, which fits it better). Median overall survival was 27.8 versus 15.9 months in non-squamous disease (HR 0.49, 95% CI 0.35 to 0.69) and 19.6 versus 18.1 months in squamous disease (HR 1.09, 95% CI 0.77 to 1.56).",
    arms: [
      {
        name: "Toripalimab 240 mg intravenously every 3 weeks plus platinum-doublet chemotherapy for 4 to 6 cycles, then maintenance toripalimab (with pemetrexed in non-squamous disease) up to 2 years",
        role: "experimental",
        n: 309,
        regimen: [
          { agent: "Toripalimab", drugId: "toripalimab", dose: "240 mg", schedule: "Every 3 weeks, up to 2 years" },
          { agent: "Pemetrexed", drugId: "pemetrexed", dose: "500 mg/m²", schedule: "Every 3 weeks (non-squamous)" },
          { agent: "Nab-paclitaxel", drugId: "nab-paclitaxel", dose: "100 mg/m²", schedule: "Days 1, 8 and 15 every 3 weeks (squamous)" },
          { agent: "Carboplatin", drugId: "carboplatin", dose: "AUC 5", schedule: "Every 3 weeks for 4 to 6 cycles" },
          { agent: "Cisplatin", drugId: "cisplatin", dose: "75 mg/m²", schedule: "Every 3 weeks for 4 to 6 cycles (non-squamous option)" },
        ],
      },
      {
        name: "Placebo intravenously every 3 weeks plus platinum-doublet chemotherapy for 4 to 6 cycles, then maintenance placebo (with pemetrexed in non-squamous disease) up to 2 years",
        role: "placebo-comparator",
        n: 156,
        regimen: [
          { agent: "Placebo" },
          { agent: "Pemetrexed", drugId: "pemetrexed", dose: "500 mg/m²", schedule: "Every 3 weeks (non-squamous)" },
          { agent: "Nab-paclitaxel", drugId: "nab-paclitaxel", dose: "100 mg/m²", schedule: "Days 1, 8 and 15 every 3 weeks (squamous)" },
          { agent: "Carboplatin", drugId: "carboplatin", dose: "AUC 5", schedule: "Every 3 weeks for 4 to 6 cycles" },
          { agent: "Cisplatin", drugId: "cisplatin", dose: "75 mg/m²", schedule: "Every 3 weeks for 4 to 6 cycles (non-squamous option)" },
        ],
      },
    ],
    cancers: ["nsclc"],
    drugs: ["toripalimab", "pemetrexed", "nab-paclitaxel", "carboplatin", "cisplatin"],
    keyPapers: ["paper-zhong-choice-01-final-os-sttt-2024"],
    links: [
      ctLink("NCT03856411"),
      { label: "Final OS and biomarker analysis (STTT 2024)", url: "https://doi.org/10.1038/s41392-024-02087-6" },
    ],
  },
];

export const papersPool555: PaperInput[] = [
  {
    ...article("39608979", "PMC11603811", "10.1136/jitc-2024-009240", "Journal for Immunotherapy of Cancer", "NCT03134872", "primary-study"),
    id: "paper-zhou-camel-5yr-jitc-2024",
    name: "Five-year outcomes of camrelizumab plus carboplatin and pemetrexed in advanced non-squamous NSCLC (CameL)",
    authors: "Zhou C, Chen G, Huang Y, et al.",
    paperType: "rct",
    studyRole: "updated-analysis",
    trials: ["camel"],
    cancers: ["nsclc"],
    drugs: ["camrelizumab", "carboplatin", "pemetrexed"],
    participants: 412,
    sampleFlow: [
      { stage: "Enrolled and received at least one dose (full analysis and safety set)", n: 412 },
      { stage: "Camrelizumab plus chemotherapy arm", n: 205 },
      { stage: "Chemotherapy alone arm", n: 207 },
      { stage: "Completed two years of camrelizumab", n: 33 },
    ],
    studyDesign: {
      allocation: { method: "randomized", ratio: "1:1", masking: "open-label", sites: 52 },
      arms: [
        { name: "Camrelizumab plus carboplatin and pemetrexed", role: "experimental", n: 205 },
        { name: "Carboplatin and pemetrexed alone", role: "active-comparator", n: 207 },
      ],
    },
    tldr: "At five years in CameL, adding camrelizumab to first-line chemotherapy maintained longer overall and progression-free survival in Chinese patients with advanced non-squamous non-small-cell lung cancer despite high crossover.",
    summary: "This five-year update reports survival, investigator-assessed progression-free survival, tumour response, safety and outcomes among 33 patients who completed two years of camrelizumab in the open-label phase 3 CameL trial (median follow-up 65.2 months, range 59.7 to 72.2, data cutoff 28 May 2023). Overall survival was reported both as randomised and with a rank-preserving structural failure time model adjusting for crossover from chemotherapy alone to immunotherapy.",
    findings: [
      "Median overall survival was 27.1 months (95% CI 21.9 to 31.5) with camrelizumab plus chemotherapy versus 19.8 months (95% CI 15.9 to 23.7) with chemotherapy alone (HR 0.74, 95% CI 0.58 to 0.93; nominal one-sided P = 0.0043); five-year overall survival was 31.2% versus 19.3%.",
      "In the chemotherapy arm, 95 of 207 patients (45.9%) crossed over on protocol to camrelizumab and 14 (6.8%) received outside immunotherapy (52.7% effective crossover); in the exploratory rank-preserving structural failure time crossover-adjusted analysis, the chemotherapy median was 16.8 months and the HR was 0.62 (95% CI 0.49 to 0.79).",
      "Investigator-assessed median progression-free survival was 11.0 versus 6.5 months (HR 0.55, 95% CI 0.44 to 0.68), with five-year progression-free survival of 16.1% versus 3.0% and objective response rates of 55.1% versus 32.9%.",
      "Grade 3 or higher treatment-related adverse events occurred in 146 of 205 patients (71.2%) with camrelizumab plus chemotherapy versus 102 of 207 (49.3%) with chemotherapy alone, serious treatment-related adverse events in 38.0% versus 13.0%, and treatment-related deaths in 2.9% versus 1.4%. Reactive cutaneous capillary endothelial proliferation occurred in 77.1% versus 1.0% (grade 3 or higher in 2.0% vs 0%).",
      "Among the 33 patients who completed two years of camrelizumab, five-year overall survival was 84.3% and five-year progression-free survival was 57.3%, describing a post-randomisation subgroup selected by survival and response.",
    ],
    whatItMeans: "Long-term follow-up shows durable five-year survival for a subset of patients given camrelizumab with chemotherapy, with safety consistent with earlier reports. Applicability outside China and formal statistical control at five years remain limited.",
    caveats: [
      "No alpha was allocated for this five-year update; all reported P-values are nominal and one-sided. The trial was open-label and enrolled only patients in China.",
      "PD-L1 expression was not a stratification factor, though adding PD-L1 as a Cox covariate gave similar HRs (OS 0.76, PFS 0.58). High crossover (52.7% effective) complicates unadjusted OS, while the RPSFT model is exploratory and model-dependent.",
      "Patients who completed two years of camrelizumab (33 of 205) form a post-randomisation group affected by immortal time and responder selection. Subgroup hazard ratios appear only in figures and were not extracted.",
    ],
  },
  {
    ...article("39690158", "PMC11652652", "10.1038/s41392-024-02064-z", "Signal Transduction and Targeted Therapy", "NCT03520478", "parent-trial"),
    id: "paper-wang-chart-pros-sttt-2024",
    name: "Patient-reported pain and quality of life with rezvilutamide versus bicalutamide in CHART",
    authors: "Wang H, Jiang S, Luo H, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    trials: ["chart-prostate"],
    cancers: ["prostate"],
    drugs: ["rezvilutamide", "bicalutamide"],
    participants: 654,
    sampleFlow: [
      { stage: "Randomised intention-to-treat population", n: 654 },
      { stage: "Rezvilutamide plus androgen deprivation", n: 326 },
      { stage: "Bicalutamide plus androgen deprivation", n: 328 },
    ],
    studyDesign: {
      allocation: { method: "randomized", ratio: "1:1", masking: "open-label", sites: 72 },
      arms: [
        { name: "Rezvilutamide 240 mg daily plus androgen deprivation", role: "experimental", n: 326 },
        { name: "Bicalutamide 50 mg daily plus androgen deprivation", role: "active-comparator", n: 328 },
      ],
    },
    tldr: "In exploratory analyses of the open-label CHART trial, patients with high-volume metastatic hormone-sensitive prostate cancer reported longer time before pain worsened and quality of life declined with rezvilutamide than with bicalutamide, measured at the 25th percentile because medians were mostly not reached.",
    summary: "This report presents exploratory patient-reported outcomes from the open-label phase 3 CHART trial (654 men across 72 hospitals in China, Poland, the Czech Republic and Bulgaria; median follow-up 29.3 months, interquartile range 21.0 to 33.3, data cutoff 28 February 2022). Pain was tracked with the Brief Pain Inventory-Short Form (BPI-SF) and quality of life with the Functional Assessment of Cancer Therapy-Prostate (FACT-P, version 4). Unstratified exploratory subgroup analyses examined outcomes by baseline pain severity and ethnicity.",
    findings: [
      "Medians for BPI-SF pain progression were not reached in either arm; at the 25th percentile, time to worst pain intensity progression was 9.2 versus 6.4 months (HR 0.75, 95% CI 0.57 to 0.97; P = 0.026) and time to pain interference progression was 20.2 versus 10.2 months (HR 0.70, 95% CI 0.52 to 0.93; P = 0.015), whereas time to average pain progression crossed no effect (HR 0.79, 95% CI 0.58 to 1.08; P = 0.133).",
      "Time to deterioration in FACT-P total score at the 25th percentile was 12.8 versus 6.0 months (HR 0.66, 95% CI 0.50 to 0.86; P = 0.002), with lower hazard ratios in physical, emotional, functional, FACT-G, prostate cancer subscale and trial outcome index domains, while social and family well-being (HR 0.89, 95% CI 0.70 to 1.13) and the FACT-P pain scale (HR 0.85, 95% CI 0.67 to 1.08) crossed no effect.",
      "In exploratory unstratified subgroup analyses by baseline pain severity, hazard ratios for radiographic progression-free survival and overall survival varied across strata and crossed no effect in the mild (104 patients) and severe (21 patients) pain groups.",
      "In exploratory unstratified analyses by ethnicity, BPI-SF worst pain and pain interference hazard ratios were below 1 in Asian participants (591 patients) and crossed no effect in the small non-Asian group (63 patients).",
    ],
    whatItMeans: "Exploratory questionnaire data suggest that rezvilutamide did not worsen and may delay deterioration in several pain and quality-of-life domains compared with bicalutamide during treatment, though open-label awareness and lack of formal multiplicity control warrant caution.",
    caveats: [
      "All patient-reported outcomes and subgroup analyses in this report are exploratory without multiplicity adjustment, and CHART was an open-label trial assessing subjective symptom questionnaires.",
      "Because median times to deterioration were mostly not reached at 29.3 months median follow-up, reported milestone times are 25th percentiles rather than medians, and questionnaires were not collected during long-term survival follow-up.",
      "Most participants were Asian (591 of 654, 90.4%), leaving small non-Asian (63 patients) and severe baseline pain (21 patients) subgroups with wide confidence intervals. Longitudinal mixed-model trajectories appear only in figures.",
    ],
  },
  {
    ...article("39715755", "PMC11666711", "10.1038/s41392-024-02087-6", "Signal Transduction and Targeted Therapy", "NCT03856411", "primary-study"),
    id: "paper-zhong-choice-01-final-os-sttt-2024",
    name: "Final overall survival and biomarker exploration with toripalimab plus chemotherapy in advanced NSCLC (CHOICE-01)",
    authors: "Zhong J, Fei K, Wu L, et al.",
    paperType: "rct",
    studyRole: "updated-analysis",
    trials: ["choice-01"],
    cancers: ["nsclc"],
    drugs: ["toripalimab", "pemetrexed", "nab-paclitaxel", "carboplatin", "cisplatin"],
    participants: 465,
    sampleFlow: [
      { stage: "Screened", n: 835 },
      { stage: "Randomised intention-to-treat population", n: 465 },
      { stage: "Safety population (received at least one dose)", n: 464 },
      { stage: "Baseline tumour tissue whole-exome sequencing", n: 394 },
      { stage: "Pretreatment plasma ctDNA sequencing", n: 460 },
      { stage: "Cycle 3 day 1 plasma ctDNA profiling", n: 113 },
    ],
    studyDesign: {
      allocation: { method: "randomized", ratio: "2:1", masking: "double-blind", sites: 59 },
      arms: [
        { name: "Toripalimab plus histology-specific platinum chemotherapy", role: "experimental", n: 309 },
        { name: "Placebo plus histology-specific platinum chemotherapy", role: "placebo-comparator", n: 156 },
      ],
    },
    tldr: "At the prespecified final survival analysis of CHOICE-01, toripalimab plus chemotherapy maintained longer overall survival than placebo plus chemotherapy in non-squamous NSCLC, with no survival gain in squamous NSCLC.",
    summary: "This report gives the prespecified final overall survival analysis (283 deaths at 21.2 months median survival follow-up, data cutoff 31 August 2022), updated safety and exploratory tissue whole-exome and plasma circulating tumour DNA (ctDNA) analyses from the double-blind phase 3 CHOICE-01 trial in China. Because an earlier interim analysis had already crossed the overall survival efficacy boundary, this final analysis is descriptive with nominal P-values.",
    findings: [
      "Overall survival in the intention-to-treat population was median 23.8 months with toripalimab plus chemotherapy versus 17.0 months with placebo plus chemotherapy (HR 0.69, 95% CI 0.57 to 0.93 in the text and 0.53 to 0.92 in Figure 2a; nominal P = 0.01); three-year overall survival was 32.5% versus 18.4%.",
      "In prespecified histology subgroups, median overall survival was 27.8 versus 15.9 months in non-squamous NSCLC (HR 0.49, 95% CI 0.35 to 0.69; nominal P below 0.001) and 19.6 versus 18.1 months in squamous NSCLC (HR 1.09, 95% CI 0.77 to 1.56; nominal P = 0.65). All PD-L1 tumour-cell expression subgroups had confidence intervals crossing 1.",
      "In the placebo arm, 81 of 156 patients (51.9%) crossed over on protocol to toripalimab and 102 of 156 (65.4%) received any subsequent anti-PD-1 or PD-L1 therapy, compared with 53 of 309 (17.2%) in the toripalimab arm.",
      "Grade 3 or higher treatment-emergent adverse events occurred in 78.9% versus 82.1% of patients, while serious adverse events (46.4% vs 35.3%), permanent discontinuation of toripalimab or placebo due to adverse events (15.3% vs 3.2%), grade 3 or higher immune-related adverse events (16.9% vs 3.2%) and fatal treatment-emergent adverse events (5.5% vs 2.6%) were more frequent with toripalimab.",
      "Exploratory biomarker analyses reported treatment-by-pathway interaction tests for FA-PI3K-Akt and IL-7 signalling mutations and blood tumour mutational burden, and clinical response rates among patients who became ctDNA-negative at cycle 3 day 1 (82.1% of 39 vs 57.1% of 14).",
    ],
    whatItMeans: "Final survival follow-up supports a survival benefit of toripalimab plus chemotherapy in Chinese patients with non-squamous advanced NSCLC, whereas squamous disease showed no survival advantage despite earlier progression-free survival gains. Exploratory ctDNA and pathway signals require prospective validation.",
    caveats: [
      "Both the Abstract and Results print overall survival HR 0.69 with 95% CI 0.57 to 0.93, which do not fit each other. Figure 2a prints the stratified hazard ratio 0.69 with 0.53 to 0.92, which does fit, and the subgroup plot prints an overall 0.73 with 0.573 to 0.933. The text seems to have paired the first ratio with the second interval. The values in the text are kept as printed.",
      "Because the interim analysis had already crossed the efficacy boundary, this final survival analysis is descriptive and all P-values are nominal. High crossover in the placebo arm (51.9% on protocol; 65.4% any subsequent PD-1 or PD-L1 therapy) affects unadjusted survival contrasts.",
      "The trial enrolled only patients in China, and PD-L1 stratification used a 1% rather than 50% threshold. Biomarker and ctDNA analyses are exploratory, cycle 3 day 1 ctDNA negativity is a post-randomisation subgroup subject to selection bias, and subgroup forest-plot and biomarker hazard ratios appear only in figures.",
    ],
  },
  {
    ...article("40453056", "PMC12082160", "10.1016/j.bneo.2024.100018", "Blood Neoplasia", "NCT00554164", "primary-study"),
    links: [
      ...(article("40453056", "PMC12082160", "10.1016/j.bneo.2024.100018", "Blood Neoplasia", "NCT00554164", "primary-study").links ?? []),
      { label: "Erratum (Table 1 row label, 2026)", url: "https://doi.org/10.1016/j.bneo.2026.100192" },
    ],
    id: "paper-duhrsen-petal-10yr-blood-neoplasia-2024",
    name: "Ten-year follow-up of response-guided first-line therapy and relapse treatment in aggressive lymphoma (PETAL)",
    authors: "Dührsen U, Bockisch A, Hertenstein B, et al.",
    paperType: "rct",
    studyRole: "updated-analysis",
    trials: ["petal"],
    cancers: ["non-hodgkin-lymphoma", "dlbcl", "follicular-lymphoma", "peripheral-t-cell-lymphoma"],
    drugs: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone", "methotrexate"],
    participants: 862,
    sampleFlow: [
      { stage: "Aggressive lymphoma cohort with baseline and interim PET", n: 862 },
      { stage: "Interim PET-negative after two cycles", n: 754 },
      { stage: "Interim PET-positive after two cycles (randomised to continued R-CHOP vs Burkitt protocol)", n: 108 },
      { stage: "Relapsed or progressed after first-line therapy", n: 240 },
    ],
    studyDesign: {
      allocation: { method: "randomized", ratio: "1:1", masking: "open-label" },
      arms: [
        { name: "Interim PET-positive: continued (R-)CHOP14 (6 more cycles) vs Burkitt protocol (6 blocks)", role: "experimental", n: 108 },
        { name: "Interim PET-negative CD20-positive: 4 more cycles R-CHOP vs 4 more cycles R-CHOP plus 2 extra rituximab doses (randomised subset Feb 2010 to Oct 2011)", role: "active-comparator" },
      ],
    },
    tldr: "At 10.3 years median follow-up in PETAL, 66.0% of all aggressive lymphoma patients were alive and 57.0% were progression-free, while neither interim PET-guided treatment escalation improved outcomes and non-randomised salvage survival reflected strong patient selection.",
    summary: "This 10-year follow-up of the German phase 3 PETAL trial (862 patients with newly diagnosed aggressive non-Hodgkin lymphoma, including 623 with diffuse large B-cell lymphoma; median follow-up 10.3 years, interquartile range 7.7 to 11.9) reports long-term progression-free and overall survival from the interim PET scan across lymphoma subtypes, second primary malignancies, and post-relapse adherence and outcomes in 240 relapsing patients.",
    findings: [
      "Across all 862 patients, five-year and ten-year progression-free survival were 66.9% and 57.0%, and five-year and ten-year overall survival were 75.6% and 66.0%; in diffuse large B-cell lymphoma (623 patients), ten-year progression-free and overall survival were 58.1% and 65.5%. Ten-year overall survival was 92.0% in primary mediastinal B-cell lymphoma (42 patients), 90.5% in ALK-positive anaplastic large cell lymphoma (21 patients), 79.4% in grade 3 follicular lymphoma (54 patients) and 26.0% in ALK-negative peripheral T-cell lymphoma (55 patients).",
      "Neither adding two extra doses of rituximab in interim PET-negative CD20-positive disease nor switching to the intensive Burkitt protocol in interim PET-positive disease (108 patients) had a statistically significant impact on outcomes, though numeric hazard ratios and arm rates appear only in Figure 3.",
      "Over ten years, 240 of 862 patients (27.8%) progressed or relapsed, 100 (11.6%) developed a second primary malignancy, and 286 (33.2%) died. Five-year post-relapse overall survival was 33.5% overall (33.1% in 158 relapsed diffuse large B-cell lymphoma patients; 9.7% in 31 relapsed ALK-negative T-cell lymphoma patients).",
      "Among 133 relapsing patients eligible for autologous stem cell transplant, 94 (70.7%) started recommended (R-)DHAP and 50 of 94 (53.2%) proceeded to high-dose chemotherapy and transplant; among 107 transplant-ineligible patients, only 16 (15.0%) received recommended (R-)ESHAP.",
      "Across non-randomised salvage modalities, five-year post-relapse overall survival was 64.3% with allogeneic transplant (28 patients, with 6 of 28 or 21.4% dying of transplant-related complications), 45.5% with autologous transplant without allogeneic transplant (69 patients) and 22.6% with chemotherapy, immunotherapy or radiotherapy without transplant (127 patients).",
    ],
    whatItMeans: "Ten-year data confirm durable remission for more than half of patients treated with first-line immunochemotherapy and highlight poor outcomes in ALK-negative T-cell lymphoma and early relapse. Differences between salvage modalities cannot be interpreted as causal because transplant recipients were much younger and had disease controlled before transplant.",
    caveats: [
      "The two separate first-line randomisations (interim PET-positive and interim PET-negative CD20-positive) report their numeric survival curves and hazard ratios only in Figure 3 images, which could not be extracted from text or tables.",
      "Salvage therapy comparisons by transplant type were post hoc and non-randomised with major selection bias: allogeneic transplant recipients were much younger (median age 46 vs 58 for autologous transplant and 68 for non-transplant salvage) and had prior remission with no progression during the preceding line. Relapse care also predated CAR T-cell and bispecific antibody therapies.",
      "The main text prints odds ratio 0.968 per month (95% CI 0.931 to 0.994; P = 0.019) for interval to relapse and not reaching autologous transplant, whereas Supplemental Table S4 prints 0.962 (matching the interval's geometric centre). Table 1 labels the second transplant row (28 patients) as Auto-SCT; an erratum published on 10 February 2026 corrects it to Allo-SCT. Table 1 also prints normal-approximation confidence bounds outside 0% to 100% for three small subgroups.",
    ],
  },
];
