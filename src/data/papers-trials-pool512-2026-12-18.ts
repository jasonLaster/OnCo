import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/" + id });
function article(pmid: string, pmcid: string, doi: string, trial: string, nct: string, parent = false) {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  return {
    kind: "paper" as const, asOf, year: 2025, pmid, doi, trials: [trial],
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", url: registry(nct).url,
      relation: parent ? "parent-trial" as const : "primary-study" as const }],
    links: [{ label: "Full text", url }, { label: "Journal article", url: "https://doi.org/" + doi }, registry(nct)],
  };
}

export const trialsPool512: TrialInput[] = [
  {
    kind: "trial", id: "cecolin-ghana-bangladesh", name: "Cecolin vaccine schedules in Ghana and Bangladesh",
    nct: "NCT04508309", phase: "3", status: "positive", design: "non-inferiority", sponsor: "PATH", enrolled: 1025, yearReported: 2025, asOf,
    setting: "Human papillomavirus vaccination in healthy girls aged 9 to 14 years",
    tldr: "Girls who received two doses of Cecolin met the study’s antibody target with all three gaps between doses.",
    summary: "The trial compared three schedules of the bivalent vaccine against two doses of a quadrivalent vaccine six months apart. A fifth group received one dose of each vaccine. The trial measured antibodies and side effects.",
    cancers: ["cervical"], drugs: ["cecolin"], keyPapers: ["cecolin-antibody-response"],
    links: [registry("NCT04508309"), { label: "Lancet Infectious Diseases", url: "https://doi.org/10.1016/S1473-3099(25)00031-3" }],
  },
  {
    kind: "trial", id: "nrg-br004", name: "NRG-BR004", nct: "NCT03199885", phase: "3",
    sponsor: "National Cancer Institute", enrolled: 190, asOf,
    setting: "First treatment for HER2-positive metastatic breast cancer",
    tldr: "Researchers tested adding atezolizumab to chemotherapy, trastuzumab and pertuzumab. The trial closed recruitment early.",
    summary: "The trial compared atezolizumab with placebo alongside a taxane, trastuzumab and pertuzumab. Its primary outcome was progression-free survival. A separate study within the trial examined how often patients could report their symptoms.",
    cancers: ["breast-cancer"], drugs: ["atezolizumab", "trastuzumab", "pertuzumab", "paclitaxel", "docetaxel"], keyPapers: ["nrg-br004-weekly-symptoms"],
    links: [registry("NCT03199885"), { label: "JNCI Cancer Spectrum", url: "https://doi.org/10.1093/jncics/pkaf032" }],
  },
  {
    kind: "trial", id: "it-matters", name: "IT-MATTERS", nct: "NCT01265849", phase: "3",
    sponsor: "CEL-SCI Corporation", enrolled: 928, status: "negative", yearReported: 2025, asOf,
    setting: "Before surgery for previously untreated, locally advanced squamous cell cancer of the oral cavity or soft palate",
    tldr: "The trial found no clear overall survival advantage from adding immune treatment before surgery.",
    summary: "All groups were due to have surgery followed by radiotherapy with or without chemotherapy. Two groups also received leukocyte interleukin injections before surgery, one with added cyclophosphamide, indomethacin and zinc. The control group went straight to surgery.",
    cancers: ["head-and-neck"], drugs: ["cyclophosphamide"], keyPapers: ["it-matters-survival"],
    links: [registry("NCT01265849"), { label: "Pathology and Oncology Research", url: "https://doi.org/10.3389/pore.2025.1612084" }],
  },
];

export const papersPool512: PaperInput[] = [
  {
    ...article("40120597", "PMC12287245", "10.1016/S1473-3099(25)00031-3", "cecolin-ghana-bangladesh", "NCT04508309"),
    id: "cecolin-antibody-response", name: "Antibody responses and safety with different Cecolin schedules",
    journal: "The Lancet Infectious Diseases", authors: "Agbenyega T, Schuind AE, Adjei S, et al.",
    paperType: "rct", studyRole: "primary-report", participants: 1025, cancers: ["cervical"], drugs: ["cecolin"],
    tldr: "Girls in Ghana and Bangladesh produced antibodies against two types of human papillomavirus when they received the second dose of Cecolin after six, twelve or twenty-four months.",
    summary: "The researchers compared antibody concentrations one month after dose two. They tested each virus type separately in girls who followed the protocol and had no detectable antibodies to that type at the start.",
    findings: ["All three Cecolin schedules met the non-inferiority threshold for both HPV-16 and HPV-18. Each lower confidence limit for the concentration ratio exceeded 0.5.", "Researchers reported 17 serious events in 16 girls and attributed none to vaccination."],
    whatItMeans: "The antibody results support flexibility in the timing of the second dose.",
    caveats: ["The trial did not measure cancer prevention. The single-dose comparison was exploratory.", "The scanned appendix tables could not be checked against searchable text."],
  },
  {
    ...article("40170372", "PMC12127797", "10.1093/jncics/pkaf032", "nrg-br004", "NCT03199885", true),
    id: "nrg-br004-weekly-symptoms", name: "Weekly symptom reporting in NRG-BR004",
    journal: "JNCI Cancer Spectrum", authors: "Bandos H, Kim S, Henry NL, et al.",
    paperType: "methods", studyRole: "secondary-analysis", participants: 103, cancers: ["breast-cancer"],
    tldr: "Most participants with metastatic breast cancer filled in at least three quarters of their weekly symptom questionnaires during the first two cycles of chemotherapy.",
    summary: "Patients could submit reports electronically or on paper. The investigators counted an assessment as complete if the patient answered at least one question. They also compared patients’ ratings of symptoms with clinicians’ assessments.",
    findings: ["Of 103 participants, 82 met the completion target over the first 12 weeks. Most submissions were on paper.", "Clinicians recorded lower median maximum symptom grades than patients reported."],
    whatItMeans: "Weekly questionnaires were feasible when patients could choose how to submit them.",
    caveats: ["The methods describe the first 100 eligible patients, while the results and completion table include 103. The study pooled treatment groups and cannot establish the benefit of adding atezolizumab.", "The paper describes a difference in fatal toxicities when recruitment closed. The registry gives slow recruitment as the reason for termination. The supplementary plots lack searchable data labels."],
  },
  {
    ...article("40179324", "PMC12118624", "10.1200/JCO-24-01818", "rationale-302", "NCT03430843", true),
    id: "rationale-302-notch1", name: "NOTCH1 mutations and response to tislelizumab in RATIONALE-302",
    journal: "Journal of Clinical Oncology", authors: "Lu Z, Du W, Jiao X, et al.",
    paperType: "translational", studyRole: "biomarker-substudy", participants: 512, cancers: ["esophageal"], drugs: ["tislelizumab"],
    analysisTiming: { dataCutoff: "2020-12-01" },
    tldr: "Researchers found a larger survival difference between tislelizumab and chemotherapy in people whose oesophageal cancers had a change in the NOTCH1 gene.",
    summary: "This post hoc analysis examined samples from people with advanced squamous cell cancer of the oesophagus after their first treatment stopped working. Researchers could test for mutations in tumours from 209 of the 512 participants.",
    findings: ["With a NOTCH1 mutation, median overall survival was 18.4 months with tislelizumab and 5.3 months with chemotherapy. The hazard ratios for death were 0.35 with the mutation and 0.81 without it."],
    whatItMeans: "The finding needs confirmation before doctors can use this marker to choose treatment.",
    caveats: ["The researchers tested many markers in a subset of the trial. The paper gives a data cut-off but does not specify where the survival clocks start. The extended data were unavailable for separate verification."],
  },
  {
    ...article("40191245", "PMC11968324", "10.3389/pore.2025.1612084", "it-matters", "NCT01265849"),
    id: "it-matters-survival", name: "Survival after leukocyte interleukin injections before surgery in IT-MATTERS",
    journal: "Pathology and Oncology Research", authors: "Talor E, Tímár J, Lavin P, et al.",
    paperType: "rct", studyRole: "primary-report", participants: 928, cancers: ["head-and-neck"],
    analysisTiming: { medianFollowUpMonths: 56, population: "All three groups in the intention-to-treat analysis" },
    sampleFlow: [{ stage: "Randomised", n: 928 }, { stage: "Included in the intention-to-treat analysis", n: 923 }, { stage: "Underwent surgery", n: 851 }],
    tldr: "The trial found no clear survival advantage overall. Survival favoured the injection combination in the lower-risk group and standard care in the higher-risk group.",
    summary: "The researchers assigned recurrence risk after surgery for squamous cell cancer of the oral cavity or soft palate. They compared injections plus cyclophosphamide, indomethacin and zinc before standard care with standard care alone. A smaller group received the injections without these extra medicines.",
    findings: ["The overall survival analysis included 923 people and 462 deaths. The log-rank test gave p = 0.41.", "Among people classified as low risk, estimated survival at five years was 62.7% with the combination and 48.6% with standard care alone."],
    whatItMeans: "The risk groups cannot tell someone considering surgery in advance whether they would benefit.",
    caveats: ["The authors planned the risk analyses, but treatment could have affected who reached surgery and which risk group they entered. Some people had no risk classification.", "The reported four-year survival gap does not match the two rates. The five-year counts and percentages in Table 1 also disagree. Table 5 and the text give different lower confidence limits for progression-free survival."],
  },
];
