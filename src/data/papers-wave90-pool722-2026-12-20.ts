import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const pmcid = "PMC7581675";
const pmcUrl = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
const doi = "10.3389/fonc.2020.580241";
const pmid = "33163408";

export const papersWave90Pool722: PaperInput[] = [
  {
    id: "paper-lyu-pd1-subtotal-thermal-ablation-hcc-fonc-2020",
    kind: "paper",
    paperType: "nonrandomized-trial",
    name: "Ablation Reboots the Response in Advanced Hepatocellular Carcinoma With Stable or Atypical Response During PD-1 Therapy: A Proof-of-Concept Study",
    authors: "Lyu N, Kong Y, Li X, Mu L, Deng H, Chen H, He M, Lai J, Li J, Tang H, Lin Y, Zhao M",
    journal: "Frontiers in Oncology",
    year: 2020,
    asOf,
    pmid,
    doi,
    registrations: [
      {
        id: "NCT03939975",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03939975",
        relation: "primary-study",
        statedIn: "methods",
      },
    ],
    studyRole: "primary-report",
    participants: 50,
    cancers: ["hcc"],
    drugs: ["nivolumab", "pembrolizumab", "sorafenib"],
    technologies: ["microwave-rf-ablation"],
    reading: { version: "published", source: "PubMed Central", pmcid, url: pmcUrl, accessed: asOf },
    links: [
      { label: "Frontiers in Oncology", url: `https://doi.org/${doi}` },
      { label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "Full text", url: pmcUrl },
      { label: "ClinicalTrials.gov NCT03939975", url: "https://clinicaltrials.gov/study/NCT03939975" },
    ],
    tldr: "In a single-arm multicentre proof-of-concept trial (NCT03939975) of 50 patients with advanced hepatocellular carcinoma previously treated with sorafenib, anti-PD-1 monotherapy (nivolumab or pembrolizumab) produced an objective response in 5 of 50 patients (10%), and adding subtotal thermal ablation in 33 patients with stable disease or atypical progression yielded 7 additional responses (2 complete, 5 partial), bringing the overall objective response rate to 12 of 50 (24%), median progression-free survival to 5 months, and median overall survival to 16.9 months.",
    summary:
      "Lyu and colleagues conducted a prospective, three-centre, single-arm proof-of-concept trial in China (NCT03939975) enrolling 50 patients with advanced hepatocellular carcinoma (HCC) after sorafenib failure or intolerance between July 2015 and November 2017. Forty-six patients (92%) had hepatitis B virus infection, 46 (92%) had Child-Pugh A liver function (4 had Child-Pugh B), all 50 had Eastern Cooperative Oncology Group performance status 0 or 1, and 45 (90%) had macrovascular invasion or extrahepatic metastases. Patients received intravenous nivolumab (3 mg/kg every 2 weeks) or pembrolizumab (3 mg/kg every 3 weeks). Those with stable disease (21 patients) or atypical progression (16 patients, defined as mixed responses across lesions) were offered computed tomography-guided subtotal radiofrequency or microwave ablation of up to two lesions while continuing the same anti-PD-1 agent.\n\nThirty-three of the 37 eligible candidates underwent 47 subtotal thermal ablation sessions (technical success rate 100%); three had no lesions suitable for ablation and one declined. Anti-PD-1 monotherapy alone produced 5 objective responses in 50 patients (10%; 2 complete, 3 partial). Among the 33 patients who received additional subtotal ablation, 7 (21.2%) achieved an improved response (2 complete [6.1%] and 5 partial [15.1%]), increasing the overall objective response rate to 12 of 50 (24%; 4 complete, 8 partial) and disease control (at least 3 months) to 30 of 50 (60%). Median duration of response among the 12 responders was 21.4 months (95% CI 14.7 to 28.1).\n\nAt a median follow-up of 17.9 months (range 4.6 to 41.6; data cutoff 31 March 2019), 41 patients (82%) had progressed or died and 32 (64%) had died. Median time to progression was 6.1 months (95% CI 2.6 to 11.2), median progression-free survival was 5 months (95% CI 2.9 to 7.1; 6-, 12-, and 24-month rates 44%, 34%, and 11.9%), and median overall survival was 16.9 months (95% CI 7.7 to 26.1; 6-, 12-, and 24-month rates 78%, 56%, and 35.9%). Forty-one patients (82%) experienced at least one anti-PD-1-related adverse event, 7 (14%) had serious adverse events, and 4 (8%) discontinued immunotherapy because of adverse events (including one fatal grade 4 pneumonitis). Across 47 ablation sessions, no grade E severe complications, ablation-related deaths (grade F), or ablation-attributed immunotherapy interruptions occurred; grade C transaminase increase occurred in 9 of 47 sessions (19.1%).",
    findings: [
      "Anti-PD-1 monotherapy (nivolumab or pembrolizumab) achieved an objective response in 5 of 50 patients (10%; 2 complete, 3 partial); adding subtotal thermal ablation in 33 patients with stable disease or atypical progression yielded 7 additional responses (21.2%: 2 complete, 5 partial), raising overall objective response to 12 of 50 (24%) and disease control to 30 of 50 (60%).",
      "At a median follow-up of 17.9 months (range 4.6 to 41.6), median time to progression was 6.1 months (95% CI 2.6 to 11.2), median progression-free survival was 5 months (95% CI 2.9 to 7.1), and median overall survival was 16.9 months (95% CI 7.7 to 26.1); median duration of response among the 12 responders was 21.4 months (95% CI 14.7 to 28.1).",
      "Anti-PD-1-related adverse events occurred in 41 of 50 patients (82%), serious adverse events in 7 (14%), and adverse-event discontinuations in 4 (8%), including one fatal grade 4 pneumonitis; no grade E or F complications or immunotherapy interruptions were attributed to the 47 subtotal ablation sessions.",
      "In post-hoc comparisons by achieved disease control (at least 3 months), patients with disease control had longer median progression-free survival (16.4 versus 2.6 months) and median overall survival (27 versus 6.6 months; HR 0.228, 95% CI 0.109 to 0.478, P < 0.001) than those without.",
    ],
    whatItMeans:
      "This small single-arm proof-of-concept study suggests that adding subtotal thermal ablation during anti-PD-1 therapy is technically feasible and may convert some patients with stable or atypically progressing advanced hepatocellular carcinoma into objective responders without adding severe ablation-related mortality. Without a randomised control arm, it cannot show whether ablation improves survival over continuing anti-PD-1 therapy alone or switching systemic therapy.",
    caveats: [
      "Single-arm, non-randomised proof-of-concept study with 50 patients (33 receiving ablation); cannot separate the effect of subtotal thermal ablation from delayed responses to ongoing anti-PD-1 therapy or patient selection.",
      "Ninety-two percent of enrolled patients had hepatitis B virus-associated hepatocellular carcinoma treated at three hospitals in China, and 44% received other therapies (hepatic arterial infusion chemotherapy, TACE, or lenvatinib) as their most recent line after sorafenib, limiting generalisability to non-HBV or strictly second-line post-sorafenib populations.",
      "Post-hoc survival comparisons between patients who achieved disease control for at least 3 months and those who did not compare groups defined by a post-treatment outcome and are subject to immortal-time and responder bias; in addition, the published 95% confidence interval for the progression-free survival hazard ratio (HR 0.181; printed 95% CI 0.9 to 0.364) has an inverted lower bound and was not silently altered.",
      "Patients received either nivolumab or pembrolizumab without separate efficacy or safety breakdowns by agent.",
    ],
  },
];
