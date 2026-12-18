import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const fullText = (pmcid: string) => ({ label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/" });
const ovarian = ["ovarian", "platinum-sensitive-ovarian-cancer"];
const chemotherapy = ["paclitaxel", "carboplatin", "bevacizumab"];

export const trialsPool485: TrialInput[] = [{
  kind: "trial", id: "nct04201561", name: "Selenium for nerve damage during ovarian cancer treatment",
  nct: "NCT04201561", asOf, phase: "3", sponsor: "Seoul National University Hospital",
  enrolled: 68, enrolledBasis: "randomised", enrolledNote: "The registry estimated 68 participants and the paper reports 68 enrolled and randomised.",
  started: "2019-12-24", startedType: "actual", yearReported: 2026, status: "negative",
  setting: "Second-line paclitaxel, carboplatin and bevacizumab for platinum-sensitive recurrent ovarian cancer",
  tldr: "Giving selenium before chemotherapy did not clearly reduce nerve problems three months after treatment.",
  summary: "This double-blind pilot trial compared intravenous sodium selenite with saline before each of six cycles. The researchers assessed nerve symptoms in the 60 people who followed the protocol.",
  result: "The groups did not differ significantly in neuropathy of grade 1 or higher three months after chemotherapy.",
  cancers: ovarian, drugs: chemotherapy, keyPapers: ["paper-yim-selenium-ovarian-neuropathy"],
  links: [registry("NCT04201561"), fullText("PMC12951986")],
}];

export const papersPool485: PaperInput[] = [
  {
    kind: "paper", id: "paper-yim-selenium-ovarian-neuropathy", asOf,
    name: "Selenium and nerve symptoms during chemotherapy for recurrent ovarian cancer",
    authors: "Yim GW, Han KH, Lee ST, et al.", journal: "BMC Medicine", year: 2026,
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC12951986", accessed: asOf },
    pmid: "41630017", doi: "10.1186/s12916-026-04637-x", paperType: "rct", studyRole: "primary-report",
    trials: ["nct04201561"], registrations: [{ id: "NCT04201561", relation: "primary-study", statedIn: "multiple" }],
    cancers: ovarian, drugs: chemotherapy, participants: 68,
    sampleFlow: [{ stage: "Randomised and assessed for adverse events", n: 68 }, { stage: "Per-protocol analysis", n: 60 }],
    tldr: "People given selenium had fewer problems with movement at two early visits. The trial found no clear difference in nerve symptoms three months after chemotherapy.",
    summary: "People with platinum-sensitive recurrent ovarian cancer received intravenous selenium or saline before paclitaxel, carboplatin and bevacizumab. The main comparison was neuropathy of grade 1 or higher three months after six cycles.",
    findings: [
      "The authors found no significant difference in the main outcome. They reported tingling, pain and movement problems separately.",
      "Before cycles three and four, 3.3% in the selenium group had motor problems of grade 2 or higher, compared with 23.3% and 20% in the saline group.",
      "Quality of life, use of duloxetine or gabapentin, progression-free survival and cancer-specific survival did not differ significantly.",
    ],
    whatItMeans: "The early differences leave open whether selenium prevents lasting nerve damage.",
    caveats: [
      "This single-centre pilot used an exploratory grading scale. Its sample size calculation mentions a non-inferiority margin, but the authors report a test for a difference.",
      "The three-month symptom percentages do not all match the per-protocol group sizes. The paper gives no single count for people with any of the symptoms.",
      "The reported test for any adverse event does not agree with the arm counts. The supplementary quality-of-life spreadsheets were unavailable for text verification.",
    ],
    links: [fullText("PMC12951986"), registry("NCT04201561")],
  },
  {
    kind: "paper", id: "paper-keynote-122-ebv-dna", asOf,
    name: "Epstein-Barr virus DNA and outcomes in KEYNOTE-122",
    authors: "Chan ATC, Lee VHF, Hong RL, et al.", journal: "Cancer Medicine", year: 2026,
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC12866814", accessed: asOf },
    pmid: "41631899", doi: "10.1002/cam4.71496", paperType: "rct", studyRole: "biomarker-substudy",
    trials: ["keynote-122"], registrations: [{ id: "NCT02611960", relation: "parent-trial", statedIn: "abstract" }],
    cancers: ["nasopharyngeal", "recurrent-metastatic-nasopharyngeal-carcinoma"],
    drugs: ["pembrolizumab", "capecitabine", "gemcitabine", "docetaxel"], participants: 215,
    sampleFlow: [{ stage: "Randomised", n: 233 }, { stage: "Treated", n: 228 }, { stage: "Baseline viral DNA available", n: 215 }],
    analysisTiming: { dataCutoff: "2020-11-30", medianFollowUpMonths: 45.1 },
    tldr: "People with less Epstein-Barr virus DNA in their blood before treatment tended to live longer in both treatment groups.",
    summary: "This exploratory analysis studied people with recurrent or metastatic nasopharyngeal cancer after platinum treatment. Researchers measured viral DNA in blood before treatment and at the start of the second cycle of pembrolizumab or chemotherapy.",
    findings: [
      "Baseline viral DNA was associated with survival and time without progression in both groups. The authors found no clear association with tumour response at baseline.",
      "Larger falls in viral DNA by the second cycle were associated with better response and longer survival in both groups.",
    ],
    whatItMeans: "The blood test may help estimate outlook. These results do not establish which treatment a person should receive.",
    caveats: [
      "The authors used one-sided tests without adjusting for multiple comparisons. Fewer people had paired measurements than had a baseline result.",
      "Survival time started at treatment, before the second blood sample. The abstract and main text give different bounds for one association with survival.",
    ],
    links: [fullText("PMC12866814"), registry("NCT02611960")],
  },
  {
    kind: "paper", id: "paper-soft-text-bci-minimal-risk", asOf,
    name: "Breast Cancer Index and distant recurrence before menopause in SOFT and TEXT",
    authors: "O'Regan RM, Ren Y, Zhang Y, et al.", journal: "The Breast", year: 2026,
    reading: { version: "published", source: "PubMed Central", pmcid: "PMC12887762", accessed: asOf },
    pmid: "41637791", doi: "10.1016/j.breast.2026.104714", paperType: "rct", studyRole: "biomarker-substudy",
    trials: ["soft-text", "nct00066703"], registrations: [
      { id: "NCT00066690", relation: "parent-trial", statedIn: "abstract" },
      { id: "NCT00066703", relation: "parent-trial", statedIn: "abstract" },
    ],
    cancers: ["breast-hr-positive"], drugs: ["tamoxifen", "exemestane"], participants: 2025,
    cohorts: [
      { name: "SOFT node-negative cohort", role: "reanalysis", n: 1110, from: "SOFT" },
      { name: "TEXT node-negative cohort", role: "reanalysis", n: 915, from: "TEXT" },
    ],
    tldr: "A tumour test identified a group of premenopausal women whose breast cancer rarely returned at distant sites within ten years of starting the trial.",
    summary: "Researchers applied an extra Breast Cancer Index cut-off to stored tumour samples from women with hormone receptor-positive early breast cancer and no involved lymph nodes. They analysed SOFT and TEXT separately. All women received hormone therapy.",
    findings: [
      "The estimated ten-year risk of distant recurrence in the minimal-risk group was 2.3% in SOFT and 2.0% in TEXT. In the revised low-risk group it was 4.1% and 4.6%, respectively.",
    ],
    whatItMeans: "The estimates describe risk with treatment. They cannot establish whether someone can safely omit ovarian suppression.",
    caveats: [
      "The groups were small and the uncertainty intervals overlapped. Some women also received chemotherapy.",
      "For both low-risk treatment subgroups in SOFT the text gives intervals that exclude their own estimates. Table 2 gives different intervals.",
    ],
    links: [fullText("PMC12887762"), registry("NCT00066690"), registry("NCT00066703")],
  },
];
