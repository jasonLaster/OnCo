import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: "https://clinicaltrials.gov/study/" + id });

export const icon8: TrialInput = {
  id: "icon8", name: "ICON8", kind: "trial", asOf, phase: "3", nct: "NCT01654146",
  status: "negative", setting: "First-line chemotherapy for epithelial ovarian, fallopian tube or primary peritoneal cancer",
  cancers: ["ovarian"], drugs: ["paclitaxel", "carboplatin"],
  keyPapers: ["paper-icon8-os", "paper-icon8-pfs"],
  tldr: "Giving paclitaxel weekly, with either schedule of carboplatin, showed no clear survival advantage over giving both drugs every three weeks.",
  summary: "Women with newly diagnosed disease received carboplatin and paclitaxel. The trial compared two weekly schedules with standard treatment every three weeks. Neither weekly schedule showed a clear advantage for time without progression or overall survival.",
  links: [{ label: "ClinicalTrials.gov", url: registry("NCT01654146").url }, { label: "Final survival analysis", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9630160/" }],
};

export const icon8AndIspyPapers: PaperInput[] = [
  {
    kind: "paper", asOf, id: "paper-icon8-pfs",
    name: "Weekly dose-dense chemotherapy in first-line epithelial ovarian, fallopian tube, or primary peritoneal carcinoma treatment (ICON8): primary progression free survival analysis results from a GCIG phase 3 randomised controlled trial",
    authors: "Clamp AR, James EC, McNeish IA, et al.",
    journal: "The Lancet", journals: ["lancet"], year: 2019,
    pmid: "31791688", doi: "10.1016/s0140-6736(19)32259-7", participants: 1566,
    paperType: "rct", studyRole: "primary-report", trials: ["icon8"], cancers: ["ovarian"],
    registrations: [{ ...registry("NCT01654146"), relation: "primary-study", statedIn: "methods" }],
    tldr: "Weekly paclitaxel showed no clear advantage in delaying ovarian cancer progression.",
    summary: "ICON8 compared weekly paclitaxel with weekly or three-weekly carboplatin against both drugs every three weeks. Severe side effects were more frequent on the weekly schedules.",
    whatItMeans: "The first analysis addressed time without progression. A later report examined overall survival.",
    caveats: ["The relative risk changed over time. The abstract and Results give slightly different restricted means for the standard and fully weekly groups."],
    links: [{ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6902268/" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/31791688/" }, { label: "Comment by Eskander", url: "https://pubmed.ncbi.nlm.nih.gov/31791687/" }, { label: "Comment by Balieiro Anastacio da Costa", url: "https://pubmed.ncbi.nlm.nih.gov/32919509/" }, { label: "Comment by Ludmir", url: "https://pubmed.ncbi.nlm.nih.gov/32919510/" }],
  },
  {
    kind: "paper", asOf, id: "paper-icon8-os",
    name: "Weekly dose-dense chemotherapy in first-line epithelial ovarian, fallopian tube, or primary peritoneal cancer treatment (ICON8): overall survival results from an open-label, randomised, controlled, phase 3 trial",
    authors: "Clamp AR, James EC, McNeish IA, et al.",
    journal: "The Lancet Oncology", journals: ["lancet-oncology"], year: 2022,
    pmid: "35690073", doi: "10.1016/s1470-2045(22)00283-2", participants: 1566,
    paperType: "rct", studyRole: "updated-analysis", trials: ["icon8"], cancers: ["ovarian"],
    registrations: [{ ...registry("NCT01654146"), relation: "primary-study", statedIn: "methods" }],
    tldr: "Women given weekly paclitaxel had no clear survival advantage over women given both drugs every three weeks.",
    summary: "After a median follow-up of 69 months, neither weekly schedule showed a clear advantage in overall survival or time without progression.",
    whatItMeans: "The results do not support switching routinely to weekly treatment in this population.",
    caveats: ["Most participants were European. The relative hazard of progression or death varied over time."],
    links: [{ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9630160/" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/35690073/" }],
  },
  {
    kind: "paper", asOf, id: "paper-ispy2-mukhtar-surgery",
    name: "Breast Conservation Surgery and Mastectomy Have Similar Locoregional Recurrence After Neoadjuvant Chemotherapy: Results From 1462 Patients on the Prospective, Randomized I-SPY2 Trial",
    authors: "Mukhtar RA, Chau H, Woriax H, et al.",
    journal: "Annals of Surgery", journals: [], year: 2023,
    pmid: "37325931", doi: "10.1097/sla.0000000000005968", participants: 1462,
    paperType: "observational", studyRole: "secondary-analysis", trials: ["i-spy-2"], cancers: ["breast-cancer"],
    registrations: [{ ...registry("NCT01042379"), relation: "parent-trial", statedIn: "abstract" }],
    tldr: "After chemotherapy for high-risk breast cancer, researchers found no clear link between the type of surgery and cancer returning in the breast area or nearby lymph nodes.",
    summary: "Local or regional recurrence occurred in 5.4% after breast conservation and 7.0% after mastectomy. More residual cancer at surgery was associated with higher recurrence risk.",
    whatItMeans: "The amount of cancer left after chemotherapy helped identify patients at higher risk.",
    caveats: ["Patients chose surgery with their clinicians. The groups differed in tumour extent and use of radiotherapy, so the comparison cannot establish equivalence."],
    links: [{ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13006117/" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/37325931/" }],
  },
  {
    kind: "paper", asOf, id: "paper-ispy2-wolf-subtypes",
    name: "Redefining breast cancer subtypes to guide treatment prioritization and maximize response: Predictive biomarkers across 10 cancer therapies",
    authors: "Wolf DM, Yau C, Wulfkuhle J, et al.",
    journal: "Cancer Cell", journals: ["cancer-cell"], year: 2022,
    pmid: "35623341", doi: "10.1016/j.ccell.2022.05.005", participants: 987,
    paperType: "translational", studyRole: "biomarker-substudy", trials: ["i-spy-2"], cancers: ["breast-cancer"],
    registrations: [{ ...registry("NCT01042379"), relation: "parent-trial", statedIn: "methods" }],
    tldr: "Breast tumours with different immune and DNA repair markers responded differently to treatment before surgery.",
    summary: "Researchers compared responses across ten treatment arms. In a simulation, selecting treatment by five response-based subtypes gave an estimated complete response rate of 58%, compared with 51% using standard receptor groups.",
    whatItMeans: "The markers could guide future trials of treatment selection.",
    caveats: ["The researchers chose the best treatments in hindsight. Small subgroups and simulated assignments limit conclusions about individual benefit."],
    links: [{ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9426306/" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/35623341/" }, { label: "Comment by Denkert", url: "https://pubmed.ncbi.nlm.nih.gov/35700705/" }],
  },
];
