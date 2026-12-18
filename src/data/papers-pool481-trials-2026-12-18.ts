import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (nct: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}` });
function publication(pmid: string, pmcid: string, doi: string, nct: string, role: "primary-study" | "parent-trial") {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper", paperType: "rct", year: 2026, asOf, pmid, doi,
    trials: [nct.toLowerCase()],
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url, relation: role, statedIn: "multiple" }],
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: "Full text", url }, { label: "Journal article", url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` }, registry(nct),
    ],
  } satisfies Partial<PaperInput>;
}

const stellar = publication("41325560", "PMC12959603", "10.1200/JCO-25-01204", "NCT02796261", "primary-study");
const ipsos = publication("41424028", "PMC13282095", "10.1097/CM9.0000000000003796", "NCT03191786", "parent-trial");
const brain = { cancers: ["idh-mutant-astrocytoma", "glioblastoma"], drugs: ["eflornithine", "lomustine"] };
const lung = { cancers: ["nsclc"], drugs: ["atezolizumab", "vinorelbine", "gemcitabine"] };

export const trialsPool481 = [
  {
    kind: "trial", id: "nct02796261", name: "STELLAR for recurrent astrocytoma", aka: ["STELLAR"], nct: "NCT02796261",
    phase: "3", design: "superiority", status: "negative", asOf, ...brain,
    setting: "First recurrence of anaplastic astrocytoma after radiotherapy and temozolomide",
    tldr: "Adding eflornithine to lomustine did not clearly extend life across the trial.",
    summary: "STELLAR compared eflornithine plus lomustine with lomustine alone. The definition of astrocytoma changed while the trial was running. Some people who joined would now have a diagnosis of glioblastoma.",
    result: "The trial missed its primary overall survival endpoint. The apparent benefit in a newly defined subgroup needs confirmation.",
    keyPapers: ["paper-stellar-recurrent-astrocytoma"], links: stellar.links,
  },
  {
    kind: "trial", id: "nct03191786", name: "IPSOS", nct: "NCT03191786", phase: "3", status: "completed", asOf, ...lung,
    setting: "First treatment for advanced non-small cell lung cancer when platinum chemotherapy is unsuitable",
    tldr: "IPSOS compared atezolizumab with a single chemotherapy drug for people who could not have platinum chemotherapy.",
    summary: "Doctors chose either vinorelbine or gemcitabine for the chemotherapy group. The main question was how long people lived. The linked regional analysis covers people enrolled in China and Vietnam.",
    keyPapers: ["paper-ipsos-china-vietnam"], links: ipsos.links,
  },
] satisfies TrialInput[];

export const papersPool481 = [
  {
    ...stellar, ...brain, id: "paper-stellar-recurrent-astrocytoma", studyRole: "primary-report",
    name: "STELLAR results for recurrent astrocytoma", authors: "Colman H, Lombardi G, et al.", journal: "Journal of Clinical Oncology",
    participants: 343,
    sampleFlow: [{ stage: "Randomised", n: 343 }, { stage: "Received study treatment", n: 319 }],
    analysisTiming: { population: "All randomised patients", method: "reverse-kaplan-meier", arms: [
      { name: "Eflornithine plus lomustine", medianFollowUpMonths: 55.2 },
      { name: "Lomustine alone", medianFollowUpMonths: 54.4 },
    ] },
    tldr: "Adding eflornithine did not clearly extend life overall. People with one type of tumour appeared to live longer on the combination.",
    summary: "STELLAR enrolled adults whose astrocytoma had come back after radiation and temozolomide. A change in how doctors classify brain tumours led researchers to look separately at those with an IDH mutation and grade 3 disease.",
    findings: [
      "Across all 343 people, median survival was 23.4 months with eflornithine plus lomustine and 20.3 months with lomustine alone. The difference was inconclusive.",
      "Among 196 people with grade 3 IDH-mutant astrocytoma under the revised criteria, median survival was 34.9 and 23.5 months respectively.",
      "Among those treated, 40 of 169 on the combination and none of 150 on lomustine alone had grade 3 or 4 hearing impairment.",
    ],
    whatItMeans: "The overall result leaves open whether adding eflornithine helps people whose tumours meet the newer definition. Hearing loss was a concern with the combination.",
    caveats: [
      "The team defined the subgroup before seeing the results. The statistical comparison was unplanned and the trial was too small to confirm a benefit in that subgroup.",
      "The abstract gives a hazard ratio of 0.94 for overall survival. The results section gives 0.95. Table A3 lists both estimates.",
      "The authors reduced the lomustine dose in the combination arm after early cases of severe thrombocytopenia. Follow-up could not establish whether hearing loss resolved.",
      "The abstract and methods give conflicting time limits after radiation. The results of the earlier interim analysis were not published.",
    ],
  },
  {
    ...publication("41416818", "PMC12951087", "10.1111/cas.70297", "NCT02486718", "parent-trial"),
    id: "paper-impower010-japan-five-year", studyRole: "updated-analysis", cancers: ["resectable-nsclc"], drugs: ["atezolizumab"],
    name: "IMpower010 after lung cancer surgery in Japan", authors: "Okada M, Sugawara S, et al.", journal: "Cancer Science",
    participants: 117, analysisTiming: { dataCutoff: "2024-01-26", medianFollowUpMonths: 72.4, population: "Japanese subgroup" },
    sampleFlow: [{ stage: "Recruited in Japan", n: 149 }, { stage: "Randomised", n: 117 }],
    tldr: "In Japan, people who received atezolizumab after surgery and chemotherapy tended to live longer without lung cancer returning. Its effect on length of life remains uncertain.",
    summary: "This analysis compared atezolizumab with best supportive care after complete removal of non-small cell lung cancer and platinum chemotherapy. It reports the final analysis of disease-free survival and the second interim look at overall survival in Japan.",
    findings: [
      "Among 117 people randomised in Japan, median disease-free survival was too early to estimate with atezolizumab and 56.8 months with supportive care.",
      "Neither group had reached median overall survival. Adverse events led 13 of 56 people who received atezolizumab to stop it.",
    ],
    whatItMeans: "The Japanese results describe a small part of the international trial. They cannot establish how much longer people in Japan might live with treatment.",
    caveats: [
      "The researchers ran no formal hypothesis tests in Japan. The groups defined by tumour markers were small and overlapped.",
      "Local investigators knew which treatment each person received. Safety reporting narrowed after the earlier analysis. The absence of fatal adverse events refers to safety reporting alone.",
    ],
  },
  {
    ...ipsos, ...lung, id: "paper-ipsos-china-vietnam", studyRole: "secondary-analysis",
    name: "IPSOS results for advanced lung cancer in China and Vietnam", authors: "Han B, Peters S, et al.", journal: "Chinese Medical Journal",
    participants: 70, analysisTiming: { dataCutoff: "2022-04-30", medianFollowUpMonths: 39.6, population: "China and Vietnam" },
    sampleFlow: [{ stage: "Enrolled worldwide", n: 453 }, { stage: "Randomised in China or Vietnam", n: 70 }, { stage: "Treated in China or Vietnam", n: 65 }],
    tldr: "Median survival was longer with atezolizumab, but the regional study was too small to establish a survival benefit.",
    summary: "IPSOS compared atezolizumab with vinorelbine or gemcitabine as first treatment for advanced non-small cell lung cancer when platinum chemotherapy was unsuitable. The authors looked back at results from China and Vietnam.",
    findings: [
      "For the 70 people in this analysis, median survival was 15.8 months with atezolizumab and 12.5 months with chemotherapy.",
      "Among those treated, 14 of 42 on atezolizumab and 12 of 23 on chemotherapy had grade 3 or 4 events linked to treatment. One person on atezolizumab died of heart failure linked to treatment.",
    ],
    whatItMeans: "The results describe people treated in these two countries. The survival estimates leave room for benefit or harm.",
    caveats: [
      "The regional comparison was unplanned and too small for a firm conclusion. Doctors judged who could receive platinum.",
      "The chemotherapy group had more missing response assessments. Only two people in that group responded, which limits the comparison of response duration.",
    ],
  },
] satisfies PaperInput[];
