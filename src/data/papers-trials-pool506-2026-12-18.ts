import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const fullText = (pmcid: string) => `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
const reading = (pmcid: string) => ({
  version: "published" as const, source: "PubMed Central", pmcid, url: fullText(pmcid), accessed: asOf,
});
const registration = (id: string) => ({
  registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}`,
});
const precious = registration("NCT02514681");
const amethista = registration("NCT04487067");
const breastArms = [
  { name: "Pertuzumab, trastuzumab and chemotherapy", role: "experimental", n: 110, regimen: [{ agent: "Pertuzumab", drugId: "pertuzumab" }, { agent: "Trastuzumab", drugId: "trastuzumab" }, { agent: "Chemotherapy chosen by the physician" }] },
  { name: "Trastuzumab and chemotherapy", role: "active-comparator", n: 109, regimen: [{ agent: "Trastuzumab", drugId: "trastuzumab" }, { agent: "Chemotherapy chosen by the physician" }] },
] satisfies NonNullable<PaperInput["studyDesign"]>["arms"];
const liverArms = [{ name: "Atezolizumab and bevacizumab", role: "single-arm", n: 152, regimen: [{ agent: "Atezolizumab", drugId: "atezolizumab" }, { agent: "Bevacizumab", drugId: "bevacizumab" }] }] satisfies TrialInput["arms"];
const breastDesign = { method: "randomized", ratio: "1:1", masking: "open-label", designType: "parallel", country: "Japan" } as const;
const liverDesign = { method: "non-randomized", masking: "open-label", designType: "single-arm", country: "Italy", sites: 21 } as const;

export const trialsPool506: TrialInput[] = [
  {
    kind: "trial", id: "precious", name: "PRECIOUS", asOf, nct: precious.id, phase: "3", status: "completed",
    sponsor: "Japan Breast Cancer Research Group", enrolled: 226, allocation: breastDesign, arms: breastArms,
    enrolledNote: "The registry lists 226 enrolments. Figure 1 shows 219 randomised patients. The main analysis included 217 and independent imaging review included 203.",
    setting: "Previously treated HER2-positive locally advanced or metastatic breast cancer",
    tldr: "Researchers tested whether adding pertuzumab again could help people whose breast cancer had grown after earlier treatment with the drug.",
    summary: "Both groups received trastuzumab and chemotherapy chosen by their doctor. Investigators assessed the primary outcome, time to progression or death.",
    result: "Median survival was longer with pertuzumab. Independent reviewers found the same median time without progression in both groups.",
    cancers: ["breast-cancer"], drugs: ["pertuzumab", "trastuzumab"], keyPapers: ["paper-precious-os-jco-2025"],
    links: [{ label: "ClinicalTrials.gov", url: precious.url }, { label: "Final survival analysis", url: fullText("PMC12058362") }],
  },
  {
    kind: "trial", id: "amethista", name: "AMETHISTA", asOf, nct: amethista.id, phase: "3", status: "completed",
    sponsor: "Hoffmann-La Roche", enrolled: 152, allocation: liverDesign, arms: liverArms,
    setting: "First systemic treatment for unresectable hepatocellular carcinoma in Italy",
    tldr: "The study tracked severe bleeding in people taking atezolizumab and bevacizumab for liver cancer that surgery could not remove.",
    summary: "This open-label phase IIIb study measured severe to fatal bleeding in people who started treatment. The interim analysis also reported survival and tumour response across the enrolled group.",
    result: "At the interim analysis, 17 of 149 treated patients had grade 3 to 5 bleeding.",
    outcomes: [{ endpoint: "Grade 3 to 5 bleeding", primary: true, unit: "%", dataCutoff: "2022-06-17",
      arms: [{ name: "Atezolizumab and bevacizumab", n: 149, value: 11.4 }], source: fullText("PMC11799967") }],
    cancers: ["hcc"], drugs: ["atezolizumab", "bevacizumab"], keyPapers: ["paper-amethista-bleeding-esmo-open-2025"],
    links: [{ label: "ClinicalTrials.gov", url: amethista.url }, { label: "Interim analysis", url: fullText("PMC11799967") }],
  },
];

export const papersPool506: PaperInput[] = [
  {
    kind: "paper", id: "paper-alpine-mutations-blood-adv-2025", asOf,
    name: "Acquired mutations in patients with relapsed/refractory CLL who progressed in the ALPINE study",
    authors: "Brown JR, Li J, Eichhorst BF, et al.", journal: "Blood Advances", year: 2025,
    pmid: "39853273", doi: "10.1182/bloodadvances.2024014206", reading: reading("PMC12008693"),
    paperType: "translational", studyRole: "biomarker-substudy", trials: ["alpine"],
    registrations: [{ ...registration("NCT03734016"), relation: "parent-trial", statedIn: "abstract" }],
    cancers: ["cll", "cll-relapsed"], targets: ["btk"], drugs: ["zanubrutinib", "ibrutinib"],
    tldr: "Most people whose leukaemia grew again in this small study had no new mutation in the gene targeted by their medicine.",
    summary: "Researchers compared blood samples before treatment and at progression in ALPINE. They looked for changes in BTK, PLCG2 and other genes in people with relapsed or refractory chronic lymphocytic leukaemia.",
    analysisTiming: { dataCutoff: "2022-08-08", medianFollowUpMonths: 25.7, population: "Patients with samples at progression" },
    participants: 57, sampleFlow: [{ stage: "Samples at progression", n: 57 }, { stage: "Paired samples without Richter transformation at progression", n: 52 }],
    studyDesign: { arms: [{ name: "Zanubrutinib", role: "experimental", n: 24, regimen: [{ agent: "Zanubrutinib", drugId: "zanubrutinib" }] }, { name: "Ibrutinib", role: "active-comparator", n: 28, regimen: [{ agent: "Ibrutinib", drugId: "ibrutinib" }] }] },
    endpoints: [{ name: "Acquired BTK or PLCG2 mutations at progression", role: "exploratory", endpointType: "biomarker" }],
    findings: ["Eight of 52 people acquired BTK mutations. Two acquired PLCG2 mutations, including one who also acquired a BTK mutation."],
    whatItMeans: "Changes in these genes may explain some early relapses. The study leaves the cause of most relapses open.",
    caveats: ["The analysis selected people who had progressed and had paired samples. It cannot compare the risk of resistance across the full treatment groups.",
      "The abstract counts 17 BTK mutations. The Results count 18 variants and mention one of uncertain significance."],
    links: [{ label: "Full report and supplemental tables", url: fullText("PMC12008693") }],
  },
  {
    kind: "paper", id: "paper-precious-os-jco-2025", asOf,
    name: "Pertuzumab Retreatment for Human Epidermal Growth Factor Receptor 2-Positive Locally Advanced/Metastatic Breast Cancer (PRECIOUS Study): Final Overall Survival Analysis",
    authors: "Yamamoto Y, Iwata H, Saji S, et al.", journal: "Journal of Clinical Oncology", year: 2025,
    pmid: "39854662", doi: "10.1200/JCO-24-01673", reading: reading("PMC12058362"),
    paperType: "rct", studyRole: "updated-analysis", trials: ["precious"],
    registrations: [{ ...precious, relation: "primary-study", note: "Registration indexed by PubMed." }],
    cancers: ["breast-cancer"], drugs: ["pertuzumab", "trastuzumab"],
    tldr: "Median survival was longer for people who received pertuzumab again. Independent reviewers found no difference in how long the cancer stayed under control.",
    summary: "PRECIOUS compared adding pertuzumab again to trastuzumab and chemotherapy with continuing trastuzumab and chemotherapy alone. The final survival analysis followed people with HER2-positive locally advanced or metastatic breast cancer in Japan.",
    studyDesign: { allocation: breastDesign },
    analysisTiming: { dataCutoff: "2021-12-31", medianFollowUpMonths: 25.8 },
    analysisStatus: { interim: false, note: "Final overall survival and updated progression analyses. The earlier primary analysis used the available significance level." },
    sampleFlow: [{ stage: "Intention-to-treat analysis", n: 217 }, { stage: "Independent imaging review", n: 203 }],
    endpoints: [
      { name: "Investigator-assessed progression-free survival", role: "primary", endpointType: "clinical" },
      { name: "Overall survival", role: "secondary", endpointType: "clinical" },
      { name: "Independent reviewer-assessed progression-free survival", role: "secondary", endpointType: "clinical" },
    ],
    safetyReporting: { status: "in-supplement", note: "The authors report more diarrhoea with pertuzumab. Table S5 was unavailable in the archived article." },
    findings: ["Median survival was 36.2 months with pertuzumab and 26.5 months without it.",
      "Investigators reported median progression-free survival of 5.5 and 4.2 months. Independent reviewers found 4.4 months in each group."],
    whatItMeans: "The survival difference favoured retreatment. The earlier analysis used the planned allowance for statistical testing, so the survival comparison remains descriptive.",
    caveats: ["The Results say 211 patients were randomly assigned. Figure 1 shows 219, matching the groups of 110 and 109. Two people in the pertuzumab group were excluded from the main analysis.",
      "Independent reviewers used imaging alone and assessed fewer people. The Results list 66 and 72 events, while the Discussion says 133 in total.",
      "The correction addresses the numbers at risk in Figure 4A. The archived article lacks the supplement with detailed endpoint definitions and safety tables. Figures 2 and 4 measure time from random assignment."],
    links: [{ label: "Final report", url: fullText("PMC12058362") }, { label: "Correction to Figure 4A", url: fullText("PMC12058359") }],
  },
  {
    kind: "paper", id: "paper-amethista-bleeding-esmo-open-2025", asOf,
    name: "Atezolizumab plus bevacizumab as first-line treatment of unresectable hepatocellular carcinoma: interim analysis results from the phase IIIb AMETHISTA trial",
    authors: "Piscaglia F, Masi G, Martinelli E, et al.", journal: "ESMO Open", year: 2025,
    pmid: "39874903", doi: "10.1016/j.esmoop.2024.104110", reading: reading("PMC11799967"),
    paperType: "nonrandomized-trial", studyRole: "primary-report", trials: ["amethista"],
    registrations: [{ ...amethista, relation: "primary-study", statedIn: "multiple" }],
    cancers: ["hcc"], drugs: ["atezolizumab", "bevacizumab"],
    tldr: "About one in nine people who started these two medicines for advanced liver cancer had severe or fatal bleeding by the interim analysis.",
    summary: "AMETHISTA followed patients in Italy receiving atezolizumab and bevacizumab as their first systemic treatment for unresectable hepatocellular carcinoma. Researchers counted patients with bleeding separately from the total number of bleeding episodes.",
    studyDesign: { allocation: liverDesign, arms: liverArms },
    analysisTiming: { dataCutoff: "2022-06-17", medianFollowUpMonths: 13.4, population: "Median observation time at the interim analysis" },
    analysisStatus: { interim: true }, safetyReporting: { status: "tabulated" },
    participants: 152, sampleFlow: [{ stage: "Screened", n: 210 }, { stage: "Enrolled for efficacy analysis", n: 152 }, { stage: "Treated and assessed for safety", n: 149 }],
    endpoints: [
      { name: "Grade 3 to 5 bleeding", role: "primary", endpointType: "safety", definition: "Severe, life-threatening or fatal bleeding after treatment started" },
      { name: "Overall survival", role: "secondary", endpointType: "clinical", clockStart: "Start of study treatment" },
      { name: "Progression-free survival", role: "secondary", endpointType: "clinical", clockStart: "Start of study treatment" },
      { name: "Survival after progression", role: "secondary", endpointType: "clinical", clockStart: "First disease progression" },
      { name: "Objective response", role: "secondary", endpointType: "clinical", definition: "Complete or partial response by investigator assessment" },
    ],
    findings: ["Seventeen of 149 treated people had 21 severe to fatal bleeding events. Three people died from bleeding.",
      "Median survival was 18.2 months. Tumours shrank enough to count as a response in 41 of 152 people enrolled."],
    whatItMeans: "The study gives an estimate of how often severe bleeding occurred during treatment in this group.",
    caveats: ["There was no comparison group. The study required preserved liver function and an endoscopy before treatment.",
      "The report gives inconsistent accounts of whether fatal bleeds were related to bevacizumab. The bleeding count includes fatal bleeds regardless of whether investigators linked them to treatment."],
    links: [{ label: "Interim report and supplement", url: fullText("PMC11799967") }],
  },
];
