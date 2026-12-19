import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const tpm = ["thalidomide", "prednisone", "methotrexate"];
const lgll = ["t-large-granular-lymphocytic-leukaemia", "leukaemia"];

export const trialsPool510: TrialInput[] = [
  {
    id: "apad1", kind: "trial", name: "APAD1", nct: "NCT01495650", asOf, phase: "3", status: "completed",
    cancers: ["breast-cancer"], technologies: ["exercise-oncology"], keyPapers: ["paper-apad1-quality-of-life"],
    setting: "Adjuvant chemotherapy followed by radiotherapy after surgery for non-metastatic breast cancer",
    tldr: "Women receiving treatment after breast cancer surgery tried an exercise and diet programme alongside usual care.",
    summary: "The programme ran from the start of chemotherapy until radiotherapy ended. It included three exercise sessions a week and nine dietitian consultations. The registry lists fatigue as the primary outcome. The quality of life report compares several ways of analysing questionnaire scores.",
    allocation: { method: "randomized", designType: "parallel" },
    arms: [
      { name: "Usual care", role: "no-intervention", kind: "observation", n: 71 },
      { name: "Adapted physical activity and diet counselling", role: "experimental", kind: "strategy", n: 72 },
    ],
    enrolled: 143, enrolledBasis: "randomised",
    enrolledNote: "The registry lists 240 participants. Touraine and colleagues report 143 women randomised in APAD1.",
    links: [registry("NCT01495650"), { label: "APAD1 design and quality of life results", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11893781/" }],
  },
  {
    id: "tpm-lgll", kind: "trial", name: "Thalidomide, prednisone and methotrexate for large granular lymphocytic leukaemia",
    nct: "NCT04453345", asOf, phase: "2/3", cancers: lgll, drugs: tpm, keyPapers: ["paper-tpm-lgll"],
    setting: "Symptomatic large granular lymphocytic leukaemia without previous methotrexate or thalidomide",
    tldr: "Researchers in China studied how often blood counts recovered with a combination of three medicines.",
    summary: "The registry lists phases 2 and 3. The published study describes a single phase 2 group treated at six centres. It included both T-cell and natural killer cell disease. The researchers assessed complete response using neutrophil, haemoglobin and platelet levels.",
    allocation: { method: "non-randomized", designType: "single-arm", masking: "open-label" },
    arms: [{ name: "Thalidomide, prednisone and methotrexate", role: "single-arm", kind: "regimen",
      regimen: tpm.map(drugId => ({ drugId, agent: drugId })) }],
    links: [registry("NCT04453345"), { label: "Phase 2 results", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11897152/" }],
  },
];

function report(pmid: string, pmc: string, doi: string, trial: string, nct: string, primary = false) {
  return {
    kind: "paper", asOf, year: 2025, pmid, doi, trials: [trial],
    paperType: primary ? "nonrandomized-trial" : "rct",
    studyRole: primary ? "primary-report" : "secondary-analysis",
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", relation: primary ? "primary-study" : "parent-trial", url: registry(nct).url }],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmc + "/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
      { label: "Journal article", url: "https://doi.org/" + doi }, registry(nct),
    ],
  } satisfies Partial<PaperInput>;
}

export const papersPool510: PaperInput[] = [
  {
    ...report("40064980", "PMC11893781", "10.1038/s41598-025-91569-w", "apad1", "NCT01495650"),
    id: "paper-apad1-quality-of-life", name: "Exercise, diet counselling and quality of life during breast cancer treatment",
    authors: "Touraine C, Jacot W, Gourgou S, et al.", journal: "Scientific Reports", participants: 143,
    cancers: ["breast-cancer"], technologies: ["exercise-oncology"],
    tldr: "Women in the exercise and diet programme reported less fatigue at the end of chemotherapy. The difference was less clear at the last visit.",
    summary: "The APAD1 team compared scores at individual visits, changes over time and the time until a woman first reported worse symptoms or function. All 143 women contributed to the analysis of changes over time. The deterioration analysis included the 142 with baseline scores.",
    findings: [
      "The mean fatigue score was 10.40 points lower with the programme at the end of chemotherapy and 6.42 points lower at the last visit.",
      "At the last visit the programme group scored 6.29 points higher on global health than the usual care group.",
    ],
    whatItMeans: "The answer depends on when women completed the questionnaire and which aspect of daily life they rated.",
    caveats: ["This secondary analysis tested many scales at one centre. More women in usual care missed the last questionnaire.", "The authors describe deterioration as more than the threshold in the methods and at least the threshold in the results. They do not show the five-point estimates."],
    sampleFlow: [{ stage: "Randomised and included in longitudinal models", n: 143 }, { stage: "Baseline score available for time to deterioration", n: 142 }],
  },
  {
    ...report("40069155", "PMC11897152", "10.1038/s41392-025-02164-4", "tpm-lgll", "NCT04453345", true),
    id: "paper-tpm-lgll", name: "Blood count recovery with thalidomide, prednisone and methotrexate in large granular lymphocytic leukaemia",
    authors: "Yu Y, Li Y, Cui R, et al.", journal: "Signal Transduction and Targeted Therapy", cancers: lgll, drugs: tpm, participants: 52,
    tldr: "Blood counts met the study definition of complete response in 39 of 52 people who took the three medicines.",
    summary: "The phase 2 study included 45 people with T-cell disease and seven with natural killer cell disease. Median follow-up was 29 months. The authors counted side effects in a separate group of 54 people who took treatment for at least one month.",
    findings: ["Overall, 47 of 52 people responded. Among 12 who needed transfusions at the start, 10 became independent of transfusions.", "Four of 54 people had a side effect of grade 3 or higher. Four stopped treatment because of side effects.", "No deaths occurred during follow-up."],
    whatItMeans: "Complete response here describes recovery of blood counts. The study tested for remaining abnormal cells separately in a smaller group.",
    caveats: ["Everyone received the same treatment, so the study cannot tell how it compares with other options.", "The main text reports 52 enrolled and 54 assessed for safety. The registry lists an estimated enrolment of 42 and phases 2 and 3."],
    analysisTiming: { medianFollowUpMonths: 29, population: "Efficacy cohort" },
    cohorts: [{ name: "Efficacy", role: "study-cohort", n: 52 }, { name: "Safety after at least one month", role: "study-cohort", n: 54 }],
  },
  {
    ...report("40079105", "PMC12399959", "10.3324/haematol.2024.286623", "quantum-first", "NCT02668653"),
    id: "paper-quantum-first-transplant", name: "Quizartinib and donor stem cell transplant in first remission in QuANTUM-First",
    authors: "Schlenk RF, Montesinos P, Kim HJ, et al.", journal: "Haematologica", cancers: ["aml"], drugs: ["quizartinib"], participants: 539,
    tldr: "Researchers looked at survival after people with acute myeloid leukaemia entered remission and at complications among those who had a donor transplant.",
    summary: "This post hoc analysis examined newly diagnosed acute myeloid leukaemia with an internal tandem duplication in the FLT3 gene. The broader remission group included people whose blood counts had yet to recover fully. The survival model allowed transplant status to change over time.",
    findings: ["Of 297 people in complete remission after induction, 157 had a transplant in first remission. The broader definition gave 196 transplants among 368 people.", "Both quizartinib and transplant were associated with longer survival in each remission group.", "Among protocol transplant recipients, 17 of 102 in the quizartinib group and 6 of 91 in the placebo group had severe acute graft-versus-host disease."],
    whatItMeans: "The trial assigned the medicine at random. Doctors chose who received a transplant, so differences in health could help explain the survival findings.",
    caveats: ["These overlapping groups formed after randomisation. The authors did not adjust for multiple tests.", "The main tables are images. The extracted figures come from the text and the readable safety appendix."],
    cohorts: [{ name: "Complete remission after induction", role: "reanalysis", n: 297 }, { name: "Composite complete remission after induction", role: "reanalysis", n: 368 }, { name: "Protocol transplant safety cohort", role: "reanalysis", n: 193 }],
  },
  {
    ...report("40079683", "PMC12079626", "10.1002/ijc.35407", "imbrave150", "NCT03434379"),
    id: "paper-imbrave150-hyperprogression", name: "Early progression and treatment failure in IMbrave150",
    authors: "Gao Y, Cheng AL, Li LX, et al.", journal: "International Journal of Cancer", participants: 408,
    cancers: ["hcc"], drugs: ["atezolizumab", "bevacizumab", "sorafenib"],
    tldr: "Fewer people with advanced liver cancer stopped treatment because of progression or died in the first eight weeks with atezolizumab plus bevacizumab than with sorafenib.",
    summary: "The researchers tested several definitions of rapid progression during first treatment for advanced hepatocellular carcinoma. They excluded patients treated in mainland China. Scan comparisons required a tumour measurement at week six.",
    findings: ["Early treatment failure occurred in 23 of 272 people on the combination and 32 of 136 on sorafenib.", "The scan definition that also considered new lesions identified 6 of 257 people on the combination and 9 of 118 on sorafenib.", "Neither group had a doubling of the sum of target lesion diameters at the first scan."],
    whatItMeans: "The frequency of rapid progression depended on the definition. A single scan before treatment cannot show whether a tumour started growing faster on treatment.",
    caveats: ["The authors compared survival within groups defined by events after treatment began. These comparisons cannot establish who benefits from each treatment.", "The abstract and first table disagree on one confidence limit. The methods list a 40% growth threshold where the table uses 50%. The pooled fast progression percentage also conflicts with the counts."],
    sampleFlow: [{ stage: "Evaluable for early treatment failure and fast progression", n: 408 }, { stage: "Week six tumour measurements available", n: 375 }],
  },
];
