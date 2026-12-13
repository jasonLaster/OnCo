import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const cancerId = "cancer-of-unknown-primary";
const cancers = [cancerId, "cup-unfavourable"];
const gefcapi = "paper-gefcapi-04-ann-oncol-2019";
const fudan = "paper-fudan-cup-001-lancet-oncol-2024";
const update = "paper-cupisco-follow-up-jco-2026";
const primary = "paper-cupisco-molecularly-guided-therapy-cup-lancet-2024";
const nice = "https://www.nice.org.uk/guidance/cg104/resources/july-2025-exceptional-surveillance-of-metastatic-malignant-disease-of-unknown-primary-origin-in-adults-diagnosis-and-management-nice-guideline-cg104-pdf-19985345951173";

function paper(p: Omit<PaperInput, "kind" | "asOf" | "links"> & { doi: string }): PaperInput {
  return { ...p, kind: "paper", asOf, cancers,
    links: [{ label: p.journal, url: "https://doi.org/" + p.doi },
      p.pmid ? { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + p.pmid + "/" }
        : { label: "NICE review of the conference abstract", url: nice }] };
}

const papers = [
  paper({
    id: "paper-huebner-cup-br-j-cancer-2009",
    name: "Paclitaxel and carboplatin vs gemcitabine and vinorelbine in patients with adeno- or undifferentiated carcinoma of unknown primary: a randomised prospective phase II trial",
    journal: "British Journal of Cancer", year: 2009, pmid: "19066607", doi: "10.1038/sj.bjc.6604818",
    authors: "Huebner G, Link H, Kohne CH, et al.", paperType: "rct", drugs: ["carboplatin", "paclitaxel", "gemcitabine", "vinorelbine"],
    tldr: "Researchers studied two chemotherapy combinations for cancer whose starting point was unknown.",
    summary: "The main measure combined delivery of chemotherapy on schedule with survival. The team saw responses with both combinations.",
    whatItMeans: "Carboplatin with paclitaxel is one combination to discuss when the primary remains unknown.",
    caveats: ["The primary endpoint was feasibility. The study cannot establish which combination prolongs life."],
  }),
  paper({
    id: gefcapi, name: "A phase III trial of empiric chemotherapy with cisplatin and gemcitabine or systemic treatment tailored by molecular gene expression analysis in patients with carcinomas of an unknown primary (CUP) site (GEFCAPI 04)",
    journal: "Annals of Oncology", year: 2019, doi: "10.1093/annonc/mdz394", authors: "Fizazi K, Maillard A, Penel N, et al.",
    paperType: "rct", trials: ["gefcapi-04"], drugs: ["cisplatin", "gemcitabine"],
    tldr: "Choosing treatment based on where a test suggested the cancer started did not delay progression in this study.",
    summary: "The conference abstract reports no significant improvement in progression-free survival with treatment guided by gene expression compared with cisplatin and gemcitabine. The trial excluded predefined favourable groups.",
    whatItMeans: "A test that predicts the primary site asks a different question from a search for a treatment target.",
    caveats: ["Conference abstract. Some people in the testing group did not receive treatment tailored to the test result."],
  }),
  paper({
    id: fudan, name: "Site-specific therapy guided by a 90-gene expression assay versus empirical chemotherapy in patients with cancer of unknown primary (Fudan CUP-001): a randomised controlled trial",
    journal: "The Lancet Oncology", year: 2024, pmid: "39068945", doi: "10.1016/s1470-2045(24)00313-9",
    authors: "Liu X, Zhang X, Jiang S, et al.", paperType: "rct", trials: ["fudan-cup-001"],
    tldr: "At one hospital in China, treatment based on a test for the likely primary site delayed progression.",
    summary: "The trial compared treatment guided by a gene expression test with platinum chemotherapy in people who had received no prior treatment and could not have radical local treatment.",
    whatItMeans: "Ask which test the team would use and what the result would change.",
    caveats: ["Earlier trials used other tests and treatment choices. This study cannot establish the value of every classifier."],
  }),
  paper({
    id: update, name: "Molecularly Guided Therapy Versus Continued Chemotherapy in Unfavorable Cancer of Unknown Primary: Updated Efficacy and Safety From the Randomized, Phase II CUPISCO Study",
    pmid: "42691436", doi: "10.1200/jco-25-02974", journal: "Journal of Clinical Oncology", year: 2026,
    authors: "Krämer A, Bochtler T, Pauli C, et al.", paperType: "rct", studyRole: "updated-analysis", trials: ["cupisco"],
    tldr: "With longer follow-up, people who received treatment guided by tumour testing still had more time without progression.",
    summary: "After initial chemotherapy controlled the cancer, the trial compared a strategy guided by genomic testing with continued chemotherapy. More people in the guided group experienced severe treatment-related side effects. They also spent longer on treatment.",
    whatItMeans: "The study did not establish whether people lived longer.",
    caveats: ["These are the same randomised groups as in the first report. The comparison cannot establish the benefit of an individual drug."],
  }),
  paper({
    id: "paper-nivocup-ann-oncol-2022", name: "Open-label phase II study of the efficacy of nivolumab for cancer of unknown primary",
    pmid: "34843940", doi: "10.1016/j.annonc.2021.11.009", journal: "Annals of Oncology", year: 2022,
    authors: "Tanizaki J, Yonemori K, Akiyoshi K, et al.", paperType: "nonrandomized-trial", drugs: ["nivolumab"],
    tldr: "Some people with cancer of unknown primary saw their tumours shrink with nivolumab after chemotherapy.",
    summary: "Independent reviewers assessed tumour response in the previously treated group. The investigators reported no deaths related to treatment. They studied people without previous treatment separately.",
    whatItMeans: "The study cannot tell whether nivolumab extends life compared with another treatment.",
    caveats: ["There was no control group. The untreated group was exploratory."],
  }),
];

const trials: TrialInput[] = [
  {
    id: "gefcapi-04", kind: "trial", name: "GEFCAPI 04", nct: "NCT01540058", phase: "3", status: "negative", asOf,
    sponsor: "Gustave Roussy, Cancer Campus, Grand Paris", enrolled: 243, yearReported: 2019, cancers,
    setting: "First treatment for cancer of unknown primary outside predefined favourable subsets",
    tldr: "Treatment based on a predicted primary site did not improve time without progression compared with standard chemotherapy.",
    summary: "Researchers randomly assigned participants to cisplatin plus gemcitabine or treatment guided by a gene expression test. Central review found no significant difference in progression-free survival.",
    drugs: ["cisplatin", "gemcitabine"], keyPapers: [gefcapi],
    links: [{ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT01540058" },
      { label: "Conference abstract", url: "https://doi.org/10.1093/annonc/mdz394" }],
  },
  {
    id: "fudan-cup-001", kind: "trial", name: "Fudan CUP-001", nct: "NCT03278600", phase: "3", status: "positive", asOf,
    sponsor: "Fudan University", enrolled: 182, yearReported: 2024, cancers,
    setting: "Untreated cancer of unknown primary unsuitable for radical local treatment",
    tldr: "People assigned to treatment for the predicted primary site had longer without progression in this trial.",
    summary: "A centre in Shanghai compared treatment guided by gene expression with platinum chemotherapy. The trial showed an improvement in progression-free survival.",
    keyPapers: [fudan], links: [{ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03278600" },
      { label: "Trial report", url: "https://doi.org/10.1016/s1470-2045(24)00313-9" }],
  },
];

const spike: Spike = {
  cancerId, entities: [...papers, ...trials],
  patch: {
    keyPapers: ["paper-esmo-cancer-of-unknown-primary-guideline-ann-oncol-2023", primary, update,
      "paper-hayashi-site-specific-vs-empirical-chemotherapy-cup-jco-2019", ...papers.filter(p => p.id !== update).map(p => p.id)],
    trials: ["cupisco", "gefcapi-04", "fudan-cup-001"],
  },
  supplements: [
    { id: "cupisco", keyPapers: [primary, update] },
    { id: "cup-unfavourable", keyPapers: papers.map(p => p.id), trials: trials.map(t => t.id) },
  ],
};
export default spike;
