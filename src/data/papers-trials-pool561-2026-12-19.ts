import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";

const ctLink = (nct: string) => ({
  label: `ClinicalTrials.gov ${nct}`,
  url: `https://clinicaltrials.gov/study/${nct}`,
});

const pmcLink = (pmcid: string) => ({
  label: `PubMed Central ${pmcid}`,
  url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`,
});

function article(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  year: number,
  nct: string,
) {
  return {
    kind: "paper" as const,
    year,
    asOf,
    pmid,
    doi,
    journal,
    reading: {
      version: "published" as const,
      source: "PubMed Central",
      pmcid,
      url: pmcLink(pmcid).url,
      accessed: asOf,
    },
    registrations: [
      { id: nct, registry: "ClinicalTrials.gov" as const, url: ctLink(nct).url },
    ],
    links: [
      pmcLink(pmcid),
      { label: `${journal} ${year}`, url: `https://doi.org/${doi}` },
      { label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      ctLink(nct),
    ],
  };
}

export const trialsPool561: TrialInput[] = [
  {
    kind: "trial",
    id: "abx-ct-301",
    name: "ABX-CT-301",
    nct: "NCT04102553",
    asOf,
    phase: "3",
    status: "completed",
    yearReported: 2023,
    enrolled: 200,
    enrolledBasis: "registry",
    enrolledNote:
      "ClinicalTrials.gov records 200 participants enrolled; the published report states 200 men consented across 6 French centres, 195 were randomised to scan order, 190 formed the intention-to-treat population (102 imaged with 18F-PSMA-1007 first and 88 with 18F-fluorocholine first), and 189 completed all follow-up (1 died 3.5 months after PET imaging and remained in the ITT set).",
    sponsor: "ABX advanced biochemical compounds GmbH",
    allocation: {
      method: "randomized",
      masking: "open-label",
      stratifiedBy: ["Study centre"],
    },
    setting:
      "Men in France with biochemical recurrence of prostate cancer after prior definitive therapy (prostatectomy, radiotherapy, or cryotherapy)",
    tldr: "In a crossover imaging study where every man had both PET/CT scans in randomised order, 18F-PSMA-1007 detected more sites of biochemical prostate cancer recurrence than 18F-fluorocholine against a 6-month expert-panel reference standard; clinical outcomes such as survival were not tested.",
    summary:
      "ABX-CT-301 was a prospective, open-label, multicentre crossover imaging trial conducted at 6 French centres. Every participant underwent both 18F-PSMA-1007 PET/CT and 18F-fluorocholine PET/CT within 24 to 240 hours, with only the order of the two scans randomised; there were no independent treatment arms. Three independent masked readers scored scans, and an independent three-specialist panel masked to PET/CT results established a composite standard of truth from clinical, imaging, biopsy, and PSA data over approximately 6 months (median follow-up 8.3 months).",
    result:
      "Patient-level correct detection rates across masked readers were 0.82 (95% CI 0.78 to 0.86) for 18F-PSMA-1007 versus 0.65 (95% CI 0.60 to 0.71) for 18F-fluorocholine when undetermined findings were counted as positive (odds ratio 2.40, 95% CI 1.79 to 3.21; P < 0.0001), and 0.77 (95% CI 0.72 to 0.82) versus 0.57 (95% CI 0.51 to 0.62) when undetermined findings were counted as negative (odds ratio 2.61, 95% CI 1.97 to 3.46; P < 0.0001). No serious adverse events or drug-related adverse events occurred.",
    arms: [
      {
        name: "18F-PSMA-1007 PET/CT first, then 18F-fluorocholine PET/CT within 24 to 240 hours",
        role: "experimental",
        n: 102,
        regimen: [{ agent: "18F-PSMA-1007", drugId: "psma-1007-f18" }],
      },
      {
        name: "18F-fluorocholine PET/CT first, then 18F-PSMA-1007 PET/CT within 24 to 240 hours",
        role: "active-comparator",
        n: 88,
        regimen: [{ agent: "18F-fluorocholine" }],
      },
    ],
    cancers: ["prostate"],
    drugs: ["psma-1007-f18"],
    keyPapers: ["paper-olivier-abx-ct-301-jnm-2023"],
    links: [
      ctLink("NCT04102553"),
      pmcLink("PMC10071780"),
      { label: "JNM 2023", url: "https://doi.org/10.2967/jnumed.122.264743" },
    ],
  },
];

export const papersPool561: PaperInput[] = [
  {
    ...article("36206498", "PMC9870236", "10.1200/JCO.22.00727", "Journal of Clinical Oncology", 2023, "NCT03856411"),
    id: "paper-wang-choice-01-jco-2023",
    name: "Toripalimab plus chemotherapy as first-line treatment in advanced NSCLC (CHOICE-01 primary report)",
    authors: "Wang Z, Wu L, Li B, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    trials: ["choice-01"],
    cancers: ["nsclc"],
    drugs: ["toripalimab", "pemetrexed", "nab-paclitaxel", "carboplatin", "cisplatin"],
    participants: 465,
    analysisTiming: { dataCutoff: "2021-10-31" },
    sampleFlow: [
      { stage: "Screened across 59 centres in China", n: 835 },
      { stage: "Randomised intention-to-treat population", n: 465 },
      { stage: "Toripalimab plus chemotherapy arm", n: 309 },
      { stage: "Placebo plus chemotherapy arm", n: 156 },
      { stage: "Safety population (received any study treatment)", n: 464 },
      { stage: "Whole-exome sequencing biomarker cohort", n: 394 },
    ],
    studyDesign: {
      allocation: { method: "randomized", ratio: "2:1", masking: "double-blind", sites: 59 },
      arms: [
        { name: "Toripalimab plus histology-specific platinum chemotherapy", role: "experimental", n: 309 },
        { name: "Placebo plus histology-specific platinum chemotherapy", role: "placebo-comparator", n: 156 },
      ],
    },
    tldr: "In the primary report of CHOICE-01, adding toripalimab to first-line chemotherapy lengthened investigator-assessed progression-free survival in Chinese patients with advanced NSCLC without EGFR or ALK mutations; interim overall survival crossed its stopping boundary and was later updated in the final survival report.",
    summary:
      "CHOICE-01 randomised 465 untreated patients in China with locally advanced (stage IIIB or IIIC) or metastatic NSCLC without EGFR or ALK mutations 2:1 to toripalimab 240 mg or placebo every 3 weeks plus platinum-doublet chemotherapy for 4 to 6 cycles, followed by maintenance therapy for up to 2 years, with crossover from placebo to toripalimab permitted after progression. This primary publication reports the interim (November 17, 2020) and final (October 31, 2021) analyses of the primary endpoint (investigator-assessed progression-free survival), the second interim overall survival analysis (median follow-up 16.2 months), response, safety, and exploratory whole-exome sequencing biomarkers (394 patients).",
    findings: [
      "At the final progression-free survival analysis (October 31, 2021 cutoff, 70.1% of events), median investigator-assessed progression-free survival was 8.4 months with toripalimab plus chemotherapy versus 5.6 months with placebo plus chemotherapy (stratified HR 0.49, 95% CI 0.39 to 0.61; two-sided log-rank P < 0.0001; 1-year rates 36.7% vs 17.2%). At the earlier interim cutoff (November 17, 2020, 7.1 months median follow-up, 46.9% of events), median progression-free survival was 8.3 versus 5.6 months (HR 0.58, 95% CI 0.44 to 0.77; P = 0.0001).",
      "At the second interim overall survival analysis (median follow-up 16.2 months, 45.2% of events), median overall survival was not reached (95% CI 21.7 to not estimable) versus 17.1 months (95% CI 14.4 to 22.2; stratified HR 0.69, 95% CI 0.53 to 0.92; two-sided P = 0.0099, crossing the 0.0245 boundary); 1-year and 2-year rates were 74.0% versus 72.8% and 51.2% versus 33.9%. These interim survival figures are superseded by the August 2022 final overall survival analysis (PMID 39715755).",
      "In histology subgroups at the interim survival look, the overall survival hazard ratio was 0.48 (95% CI 0.32 to 0.71) in non-squamous NSCLC and 0.99 (95% CI 0.67 to 1.48) in squamous NSCLC. By October 31, 2021, 65.4% of placebo-arm patients (and 71.2% in squamous disease) versus 13.3% of toripalimab-arm patients had received subsequent anti-PD-1 or PD-L1 therapy.",
      "Investigator-assessed objective response rate was 65.7% versus 46.2% (P < 0.0001), with median duration of response 8.4 versus 4.2 months (HR 0.38, 95% CI 0.28 to 0.53).",
      "In the safety population (464 treated patients), grade 3 or higher treatment-emergent adverse events occurred in 78.6% versus 82.1% of patients, while serious adverse events (44.8% vs 35.3%), discontinuations of toripalimab or placebo due to adverse events (14.3% vs 3.2%), fatal adverse events (5.5% vs 2.6%), infusion-related reactions (2.6% vs 1.3%), any immune-related adverse events (49.4% vs 21.2%), and grade 3 or higher immune-related adverse events (15.6% vs 3.2%) were higher with toripalimab.",
      "In exploratory whole-exome sequencing of 394 tumours, progression-free survival hazard ratios were 0.34 (95% CI 0.21 to 0.54; median 13.1 vs 5.5 months) in TMB-high disease (122 patients) versus 0.62 (95% CI 0.46 to 0.83; median 8.3 vs 6.5 months) in TMB-low disease (interaction P = 0.026), with no overall survival interaction by TMB (interaction P = 0.9962). Exploratory interaction tests for focal adhesion-PI3K-Akt pathway mutations were P <= 0.001 for progression-free survival and overall survival; in small exploratory gene subsets, median progression-free survival was 9.9 versus 2.9 months in SMARCA4-mutant non-squamous disease (33 patients) and 4.2 versus 8.2 months in RB1-mutant squamous disease (21 patients).",
    ],
    whatItMeans:
      "This primary report establishes the final investigator-assessed progression-free survival benefit of adding toripalimab to first-line chemotherapy in Chinese patients with advanced NSCLC without EGFR or ALK mutations. Overall survival and safety cuts in this article are superseded by the August 2022 final analysis (PMID 39715755), and exploratory biomarker subgroups require prospective validation.",
    caveats: [
      "Overall survival and safety results in this October 2021 cutoff report are interim cuts superseded by the August 2022 final overall survival analysis (PMID 39715755). The paper does not state a time origin for progression-free survival, overall survival, or duration of response in the text.",
      "All 59 study centres were in China, and 65.4% of placebo-arm patients (71.2% in squamous NSCLC) received subsequent anti-PD-1 or PD-L1 therapy, complicating unadjusted survival comparisons.",
      "Tables 1, 2 and 3 are images in the PubMed Central XML, and PD-L1 subgroup hazard ratios appear only in Figures 2B and 3B and the online Data Supplement, so the recorded results come from the article text. The typeset Table 2 adds intervals for final median progression-free survival (7.7 to 9.6 months with toripalimab and 5.5 to 6.8 months with placebo) and responder counts (203 of 309 and 72 of 156). Table 3 counts adverse events in 308 and 156 treated patients. Whole-exome sequencing biomarker analyses (TMB, SMARCA4, RB1, FA-PI3K-Akt) are exploratory without multiplicity adjustment.",
    ],
  },
  {
    ...article("36413710", "PMC10022857", "10.1200/JCO.21.02734", "Journal of Clinical Oncology", 2023, "NCT02136134"),
    id: "paper-sonneveld-castor-os-jco-2023",
    name: "Final overall survival with daratumumab, bortezomib, and dexamethasone in relapsed or refractory multiple myeloma (CASTOR)",
    authors: "Sonneveld P, Chanan-Khan A, Weisel K, et al.",
    paperType: "rct",
    studyRole: "updated-analysis",
    trials: ["castor"],
    cancers: ["multiple-myeloma"],
    drugs: ["daratumumab", "bortezomib", "dexamethasone"],
    participants: 498,
    analysisTiming: { dataCutoff: "2021-06-28" },
    sampleFlow: [
      { stage: "Randomised intention-to-treat population", n: 498 },
      { stage: "Daratumumab, bortezomib, and dexamethasone (D-Vd) arm", n: 251 },
      { stage: "Bortezomib and dexamethasone (Vd) arm", n: 247 },
      { stage: "Safety population (D-Vd 243, Vd 237)", n: 480 },
      { stage: "Vd patients crossing over per protocol to daratumumab monotherapy", n: 87 },
    ],
    studyDesign: {
      allocation: { method: "randomized", ratio: "1:1", masking: "open-label" },
      arms: [
        { name: "Daratumumab plus bortezomib and dexamethasone (D-Vd)", role: "experimental", n: 251 },
        { name: "Bortezomib and dexamethasone (Vd)", role: "active-comparator", n: 247 },
      ],
    },
    tldr: "At 72.6 months median follow-up in CASTOR, adding daratumumab to bortezomib and dexamethasone lengthened overall survival in relapsed or refractory multiple myeloma (median 49.6 vs 38.5 months; HR 0.74), despite protocol-permitted crossover to daratumumab after progression in the control arm.",
    summary:
      "This prespecified final overall survival analysis of the open-label phase 3 CASTOR trial (498 patients with relapsed or refractory multiple myeloma after at least 1 prior line of therapy, excluding bortezomib-refractory disease) reports survival, PFS2, minimal residual disease negativity, subsequent therapy, and extended safety at a median follow-up of 72.6 months (range 0.0 to 79.8, cutoff June 28, 2021). After the positive primary progression-free survival analysis and a protocol amendment, control-arm (Vd) patients were offered single-agent daratumumab after disease progression or a washout period.",
    findings: [
      "Overall survival (secondary endpoint) was longer with D-Vd than Vd: 148 of 251 (59.0%) versus 171 of 247 (69.2%) patients died, with median overall survival 49.6 months (95% CI 42.2 to 62.3) versus 38.5 months (95% CI 31.2 to 46.2) and stratified HR 0.74 (95% CI 0.59 to 0.92; stratified log-rank P = 0.0075, crossing the prespecified stopping boundary of P = 0.0323).",
      "In the prespecified subgroup with 1 prior line of therapy, the overall survival hazard ratio was 0.56 (95% CI 0.39 to 0.80). Other prespecified baseline subgroups appear only in Figure 3 (image-only in PMC XML), where several subgroup intervals cross 1.",
      "PFS2 (time from random assignment to progression on the next line of therapy) was median 37.7 versus 19.9 months (HR 0.43, 95% CI 0.34 to 0.54; P < 0.0001), median time to subsequent therapy was 25.4 versus 9.7 months (HR 0.27, 95% CI 0.21 to 0.34; P < 0.0001), and MRD negativity at 10^-5 was 15.1% versus 1.6% (P < 0.0001).",
      "In the Vd control arm, 87 patients received protocol-provided single-agent daratumumab after progression (median OS 63.4 months, 95% CI 51.2 to 72.4; 35 [40.2%] alive) and 38 additional patients received off-study daratumumab, so 125 of 200 (about 63%) Vd patients receiving subsequent therapy received salvage daratumumab.",
      "In the safety population (243 D-Vd vs 237 Vd), the most common grade 3 or 4 treatment-emergent adverse events were thrombocytopenia (46.1% vs 32.9%), anaemia (16.0% vs 16.0%), neutropenia (13.6% vs 4.6%), lymphopenia (10.3% vs 2.5%), and pneumonia (10.7% vs 10.1%). Grade 3 or 4 infections occurred in 72 of 243 (29.6%) versus 45 of 237 (19.0%), serious adverse events in 134 of 243 (55.1%) versus 81 of 237 (34.2%), adverse events leading to discontinuation in 10.7% versus 9.3%, fatal adverse events in 17 of 243 (7.0%) versus 14 of 237 (5.9%), and second primary malignancies in 20 of 243 (8.2%) versus 5 of 237 (2.1%) (exposure-adjusted 0.35 vs 0.46 events per 100 patient-months at risk).",
    ],
    whatItMeans:
      "Final follow-up confirms that adding daratumumab to bortezomib and dexamethasone extends overall survival in bortezomib-eligible relapsed or refractory multiple myeloma, alongside higher rates of serious adverse events, grade 3 or 4 thrombocytopenia, neutropenia, lymphopenia, and infections. Control-arm crossover to daratumumab monotherapy (rather than combination regimens) occurred after progression.",
    caveats: [
      "CASTOR was open-label, excluded patients refractory to bortezomib or another proteasome inhibitor, and evaluated overall survival as a secondary endpoint (the primary endpoint was progression-free survival). Patients in the Vd control arm were offered single-agent daratumumab after progression (87 per protocol plus 38 off-study), which can confound overall survival comparisons.",
      "The paper explicitly defines the time origin for PFS2 (random assignment) but does not print a time origin for overall survival or time to subsequent therapy in this article (referring to the earlier primary publication). Main Tables 1, A1, and A2 and Figure 3 (prespecified OS subgroups, several of which cross 1) are image-only in the PubMed Central XML; safety figures in Results match Table 1 in the typeset PDF, whereas subsequent-therapy counts in Results (161/243 [66.3%] vs 200/237 [84.4%] in the safety set) differ from Appendix Table A2 in the PDF (163/251 [64.9%] vs 201/247 [81.4%] in the ITT set). The text gives 171 deaths in the control arm, but the patient-flow figure prints 170.",
      "Second primary malignancies were counted in 20 of 243 and 5 of 237 patients. After adjustment for time on treatment, the paper reports 0.35 and 0.46 events per 100 patient-months at risk.",
      "Two published JCO comments discuss this report: Patel (2023, PMID 36940403, DOI 10.1200/JCO.22.02850) and Huang et al. (2023, PMID 36940404, DOI 10.1200/JCO.22.02665).",
    ],
  },
  {
    ...article("36418170", "PMC10071780", "10.2967/jnumed.122.264743", "Journal of Nuclear Medicine", 2023, "NCT04102553"),
    id: "paper-olivier-abx-ct-301-jnm-2023",
    name: "18F-PSMA-1007 versus 18F-fluorocholine PET/CT for localising prostate cancer biochemical recurrence (ABX-CT-301)",
    authors: "Olivier P, Giraudet AL, Skanjeti A, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    trials: ["abx-ct-301"],
    cancers: ["prostate"],
    drugs: ["psma-1007-f18"],
    participants: 190,
    sampleFlow: [
      { stage: "Consented (matching ClinicalTrials.gov enrollment)", n: 200 },
      { stage: "Randomised to scan order", n: 195 },
      { stage: "Intention-to-treat population (102 PSMA-1007 first, 88 fluorocholine first)", n: 190 },
      { stage: "Completed all follow-up assessments (1 died 3.5 months after PET, kept in ITT)", n: 189 },
      { stage: "Expert-panel confirmed prostate cancer recurrence by standard of truth", n: 179 },
      { stage: "Patients with panel-evaluable lesion regions (78 confirmed regions)", n: 72 },
    ],
    studyDesign: {
      allocation: { method: "randomized", masking: "open-label", sites: 6 },
      arms: [
        { name: "18F-PSMA-1007 PET/CT first, then 18F-fluorocholine PET/CT", role: "experimental", n: 102 },
        { name: "18F-fluorocholine PET/CT first, then 18F-PSMA-1007 PET/CT", role: "active-comparator", n: 88 },
      ],
    },
    tldr: "In the ABX-CT-301 crossover imaging study (190 men with biochemical prostate cancer recurrence), 18F-PSMA-1007 PET/CT achieved higher patient-level correct detection rates than 18F-fluorocholine PET/CT under both ways of counting undetermined findings (0.82 vs 0.65 and 0.77 vs 0.57), with no serious or drug-related adverse events; survival and recurrence outcomes were not tested.",
    summary:
      "ABX-CT-301 was a prospective, open-label, multicentre, randomised crossover phase 3 imaging trial at 6 French centres enrolling men with suspected biochemical recurrence of prostate cancer after definitive therapy (81% prior prostatectomy; median baseline PSA 1.7 ng/mL). Every patient underwent both 18F-PSMA-1007 PET/CT and 18F-fluorocholine PET/CT within 24 to 240 hours, with only scan order randomised (102 vs 88). Three independent masked readers scored scans, and an independent three-specialist panel masked to PET/CT determined a composite standard of truth over approximately 6 months (median follow-up 8.3 months, range 2.9 to 16.1, extended due to COVID-19).",
    findings: [
      "Against the expert-panel composite standard of truth (which confirmed recurrence in 179 of 190 men, 94%), patient-level correct detection rates for the statistical average of 3 masked readers were 0.82 (95% CI 0.78 to 0.86) with 18F-PSMA-1007 versus 0.65 (95% CI 0.60 to 0.71) with 18F-fluorocholine when undetermined findings were counted as positive (odds ratio 2.40, 95% CI 1.79 to 3.21; P < 0.0001; positive predictive value 0.96 vs 0.96).",
      "When undetermined findings were counted as negative, patient-level correct detection rates were 0.77 (95% CI 0.72 to 0.82) for 18F-PSMA-1007 versus 0.57 (95% CI 0.51 to 0.62) for 18F-fluorocholine (odds ratio 2.61, 95% CI 1.97 to 3.46; P < 0.0001; positive predictive value 0.95 vs 0.97).",
      "Correct detection rates were higher for 18F-PSMA-1007 across all four baseline PSA strata (undetermined counted as negative): PSA < 0.5 ng/mL (0.57 vs 0.39; OR 2.10, 95% CI 1.13 to 3.89; P = 0.002), 0.5 to < 1.0 ng/mL (0.83 vs 0.43; OR 6.88, 95% CI 3.35 to 14.13; P < 0.0001), 1.0 to < 2.0 ng/mL (0.81 vs 0.50; OR 4.31, 95% CI 2.26 to 8.24; P < 0.0001), and >= 2.0 ng/mL (0.85 vs 0.74; OR 2.01, 95% CI 1.27 to 3.19; P = 0.003).",
      "Unmasked clinical investigator correct detection rates were 0.80 (95% CI 0.74 to 0.86) versus 0.50 (95% CI 0.42 to 0.57; P < 0.0001), and composite region-level sensitivities across 78 confirmed lesion regions in 72 patients were 0.77 (95% CI 0.69 to 0.84) versus 0.57 (95% CI 0.48 to 0.67; P < 0.0001). Treatment plans changed after both PET/CT scans in 100 of 187 patients (89 major changes), with investigators judging 18F-PSMA-1007 contributed more in 93 of 149 diagnostic-thinking changes.",
      "No serious adverse events and no study discontinuations due to adverse events occurred; 4 events occurred after 18F-PSMA-1007 and 1 after 18F-fluorocholine, none attributed to either radiotracer.",
    ],
    whatItMeans:
      "18F-PSMA-1007 PET/CT localised biochemical prostate cancer recurrence in more patients than 18F-fluorocholine PET/CT, particularly at low PSA levels, with minimal reported acute adverse events. Because every participant received both scans and follow-up was about 6 to 8 months, these are diagnostic detection and management-change findings rather than evidence of improved survival or long-term disease control.",
    caveats: [
      "This was a crossover diagnostic imaging study where every participant received both tracers and only the scan order was randomised; there were no independent treatment arms, and no clinical survival or long-term recurrence outcomes were evaluated.",
      "Histopathology was unavailable for most lesions; the reference standard was a consensus decision by an independent masked expert panel reviewing clinical, imaging, biopsy, and PSA data over approximately 6 months (median follow-up 8.3 months), and lesion-level region verification was possible in only 72 of 190 patients. Interreader agreement across the 3 masked readers was fair (Cohen kappa 0.30 to 0.36 for 18F-PSMA-1007 and 0.34 to 0.40 for 18F-fluorocholine).",
      "ClinicalTrials.gov lists 200 participants enrolled and the paper states 200 consented, 195 were randomised, and 190 were included in the ITT analysis (189 completed follow-up; 1 died at 3.5 months and stayed in ITT); Figure 1 gives the reasons. Of the 5 not randomised, 3 had a 68Ga-PSMA-11 PET/CT, 1 cancelled and 1 withdrew consent. Of the 5 randomised but left out, 1 received 18F-FDG instead of 18F-fluorocholine and 4 had a failed 18F-PSMA-1007 delivery. The paper's intention-to-treat group is therefore the people who had both scans. Table 2 prints positive predictive value difference CIs without minus signs (0.002 [0.031 to 0.035] and 0.02 [0.01 to 0.05]), and diagnostic-thinking/management-change comparisons were not powered for statistical testing.",
    ],
  },
  {
    ...article("36443540", "PMC9928798", "10.1007/s11523-022-00929-3", "Targeted Oncology", 2023, "NCT01715285"),
    id: "paper-koroki-latitude-subsequent-target-oncol-2023",
    name: "Clinical outcomes of first subsequent therapies after abiraterone acetate plus prednisone in LATITUDE",
    authors: "Koroki Y, Taguri M.",
    paperType: "observational",
    studyRole: "secondary-analysis",
    trials: ["latitude"],
    cancers: ["prostate", "prostate-mhspc"],
    drugs: ["abiraterone", "prednisone", "docetaxel", "cabazitaxel", "enzalutamide", "radium-223"],
    participants: 597,
    sampleFlow: [
      { stage: "LATITUDE total randomised", n: 1199 },
      { stage: "Abiraterone acetate plus prednisone (AAP) intention-to-treat arm analysed in Cox-MSM", n: 597 },
      { stage: "Continued AAP or discontinued without subsequent therapy", n: 380 },
      { stage: "Discontinued AAP and received first subsequent therapy", n: 217 },
      { stage: "Subsequent chemotherapy (docetaxel or cabazitaxel)", n: 127 },
      { stage: "Subsequent non-chemotherapy (enzalutamide, radium-223, or abiraterone)", n: 49 },
      { stage: "Subsequent other treatments", n: 41 },
    ],
    studyDesign: {
      allocation: { method: "non-randomized" },
      arms: [
        { name: "Subsequent chemotherapy (docetaxel or cabazitaxel)", role: "experimental", n: 127 },
        { name: "Subsequent non-chemotherapy (enzalutamide, radium-223, or abiraterone)", role: "active-comparator", n: 49 },
        { name: "Subsequent other treatments", role: "active-comparator", n: 41 },
      ],
    },
    tldr: "In a post hoc observational analysis of 217 men who started subsequent therapy after abiraterone in LATITUDE, weighted hazard ratios comparing chemotherapy, non-chemotherapy, and other treatments for overall survival and time to treatment failure had wide confidence intervals crossing 1, leaving important differences unexcluded.",
    summary:
      "Using final-analysis datasets from the phase 3 LATITUDE trial (NCT01715285; 597 men randomised to abiraterone acetate plus prednisone plus androgen deprivation), this post hoc observational study examined outcomes from initiation of first subsequent therapy among the 217 men who discontinued abiraterone and received subsequent therapy: 127 received chemotherapy (docetaxel or cabazitaxel), 49 received non-chemotherapy (enzalutamide, radium-223, or continued/restarted abiraterone), and 41 received other treatments. Marginal structural Cox models with inverse probability of treatment weighting (IPTW) and inverse probability of treatment and censoring weighting (IPTC) adjusted for baseline and time-varying covariates.",
    findings: [
      "Unadjusted median overall survival from initiation of subsequent therapy was 14.7 months (95% CI 13.1 to 16.8) for chemotherapy (n = 127), 23.3 months (95% CI 16.6 to 31.2) for non-chemotherapy (n = 49), and 10.3 months (95% CI 4.0 to 15.4) for other treatments (n = 41), with unadjusted OS HR 1.754 (95% CI 1.162 to 2.649) for chemotherapy versus non-chemotherapy, 0.528 (95% CI 0.294 to 0.947) for non-chemotherapy versus other treatments, and 0.820 (95% CI 0.478 to 1.408) for chemotherapy versus other treatments.",
      "After Cox-MSM IPTW adjustment, median overall survival was 15.8 months (95% CI 13.5 to 19.6) for chemotherapy, 20.7 months (95% CI 14.9 to 30.1) for non-chemotherapy, and 12.4 months (95% CI 4.0 to not reached) for other treatments. All IPTW-adjusted OS hazard ratios had wide 95% confidence intervals crossing 1: chemotherapy versus non-chemotherapy HR 1.212 (95% CI 0.742 to 1.979), non-chemotherapy versus other treatments HR 0.534 (95% CI 0.267 to 1.066), and chemotherapy versus other treatments HR 0.635 (95% CI 0.317 to 1.271).",
      "IPTC sensitivity analyses in Supplementary Table 1 yielded similar wide intervals crossing 1 for OS: chemotherapy versus non-chemotherapy HR 1.174 (95% CI 0.701 to 1.964), chemotherapy versus other treatments HR 0.604 (95% CI 0.296 to 1.233), and non-chemotherapy versus other treatments HR 0.538 (95% CI 0.270 to 1.072).",
      "IPTW-adjusted median time to treatment failure was 7.2 months (95% CI 6.3 to 8.4) for chemotherapy, 8.1 months (95% CI 5.7 to 16.7) for non-chemotherapy, and 8.3 months (95% CI 3.9 to 10.9) for other treatments, with IPTW-adjusted HRs all crossing 1: 1.287 (95% CI 0.832 to 1.989) for chemotherapy versus non-chemotherapy, 0.785 (95% CI 0.486 to 1.269) for non-chemotherapy versus other treatments, and 0.898 (95% CI 0.612 to 1.318) for chemotherapy versus other treatments.",
      "Prior abiraterone discontinuation due to adverse events occurred in 6 of 127 (4.7%) patients in the chemotherapy group, 9 of 49 (18.4%) in the non-chemotherapy group, and 1 of 41 (2.4%) in the other-treatments group.",
    ],
    whatItMeans:
      "Although unadjusted survival appeared shorter with chemotherapy than non-chemotherapy—reflecting younger patients with higher PSA, pain, and fatigue being chosen for chemotherapy—weighted analyses yielded wide confidence intervals spanning 1 for every comparison. These observational data do not establish equivalence or no difference between chemotherapy and non-chemotherapy after abiraterone.",
    caveats: [
      "Subsequent therapy was chosen by clinicians after discontinuation of abiraterone rather than randomised. Although Cox-MSM IPTW and IPTC adjusted for selected baseline and time-varying covariates, weighting cannot remove unmeasured confounding, and model misspecification cannot be ruled out.",
      "Sample sizes in the non-chemotherapy (n = 49) and other-treatment (n = 41) groups were small, producing wide 95% confidence intervals crossing 1; failure to reject the null does not prove no difference between treatments.",
      "Only the first subsequent therapy was modelled (ignoring later treatment switches), missing time-varying covariates were imputed by last observation carried forward, and NCT00268476 (STAMPEDE) is cited in the Introduction only as background.",
    ],
  },
];
