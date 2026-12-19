import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const trial = "calgb-40601";
const paper = "calgb-40601-proteogenomics";
const nct = "NCT00770809";
const registry = { label: "ClinicalTrials.gov NCT00770809", url: "https://clinicaltrials.gov/study/NCT00770809" };
const fullText = { label: "Full text and supplementary tables", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12208316/" };
const cancers = ["breast-her2-positive"];
const drugs = ["paclitaxel", "trastuzumab", "lapatinib"];
const paclitaxel = { agent: "Paclitaxel", drugId: "paclitaxel", dose: "80 mg/m2", schedule: "Once per week" };
const trastuzumab = { agent: "Trastuzumab", drugId: "trastuzumab", dose: "4 mg/kg then 2 mg/kg" };
const lapatinib = { agent: "Lapatinib", drugId: "lapatinib", schedule: "Daily" };

export const trials519: TrialInput[] = [{
  id: trial, kind: "trial", name: "CALGB 40601", aka: ["Alliance CALGB 40601"],
  asOf, cancers, drugs, nct, phase: "3", status: "completed", enrolled: 305,
  sponsor: "National Cancer Institute",
  setting: "Before surgery for stage II or III HER2-positive breast cancer",
  tldr: "This trial studied whether adding one or both of two targeted medicines to paclitaxel cleared invasive breast cancer before surgery.",
  summary: "The trial randomly assigned 305 women to paclitaxel with trastuzumab, lapatinib or both. The primary outcome was pathological complete response. A later study examined tumour samples collected before treatment for clues to why some cancers remained at surgery.",
  allocation: { method: "randomized", masking: "open-label", designType: "parallel" },
  arms: [
    { name: "Paclitaxel, trastuzumab and lapatinib", role: "experimental", n: 118,
      regimen: [paclitaxel, trastuzumab, { ...lapatinib, dose: "1,000 mg" }] },
    { name: "Paclitaxel and trastuzumab", role: "active-comparator", n: 120,
      regimen: [paclitaxel, trastuzumab] },
    { name: "Paclitaxel and lapatinib", role: "experimental", n: 67,
      regimen: [paclitaxel, { ...lapatinib, dose: "1,500 mg" }] },
  ],
  keyPapers: [paper], links: [registry, fullText],
}];

export const papers519: PaperInput[] = [{
  id: paper, kind: "paper", name: "Tumour markers and response to treatment before surgery in CALGB 40601",
  aka: ["Proteogenomic analysis of the CALGB 40601 (Alliance) HER2+ breast cancer neoadjuvant trial reveals resistance biomarkers"],
  asOf, cancers, drugs, trials: [trial], paperType: "translational", studyRole: "biomarker-substudy",
  authors: "Jaehnig EJ, Fernandez-Martinez A, Vashist TD, et al.", journal: "Cell Reports Medicine", year: 2025,
  pmid: "40480221", doi: "10.1016/j.xcrm.2025.102154",
  reading: { version: "published", source: "PubMed Central", pmcid: "PMC12208316", url: fullText.url, accessed: asOf },
  registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry.url, relation: "parent-trial", statedIn: "multiple" }],
  links: [fullText, registry, { label: "Cell Reports Medicine", url: "https://doi.org/10.1016/j.xcrm.2025.102154" }],
  tldr: "Two proteins were more abundant before treatment in breast tumours that still contained invasive cancer at surgery. The study leaves open whether either protein could help guide treatment.",
  summary: "Researchers compared genes and proteins in biopsies taken before treatment for HER2-positive breast cancer. They looked for differences between women who had a pathological complete response and those who had residual disease at surgery. They checked their findings against other groups treated before surgery.",
  participants: 54,
  sampleFlow: [
    { stage: "Women randomly assigned in CALGB 40601", n: 305, unit: "patients" },
    { stage: "Women with frozen biopsies supplied for analysis", n: 117, unit: "patients" },
    { stage: "Women with samples that passed quality checks", n: 54, unit: "patients", excluded: [{ reason: "No evidence of ERBB2 amplification in the research samples", n: 4 }] },
  ],
  cohorts: [
    { name: "CALGB 40601 protein and gene profiling", role: "discovery", n: 54, unit: "patients",
      description: "Of 218 frozen biopsies, 80 passed quality checks. Some women contributed two biopsies.",
      subgroups: [{ label: "Paclitaxel, trastuzumab and lapatinib", n: 22 }, { label: "Paclitaxel and trastuzumab", n: 24 }, { label: "Paclitaxel and lapatinib", n: 8 }] },
    { name: "CALGB 40601 RNA sequencing", role: "reanalysis", description: "A larger set of trial samples with RNA measurements, including the survival comparisons." },
    { name: "Discovery Protocol 1", role: "external-validation", n: 14, regimen: "Trastuzumab, usually with pertuzumab" },
    { name: "Debets study", role: "external-validation", n: 45, regimen: "Trastuzumab and pertuzumab" },
    { name: "External RNA analysis", role: "external-validation", from: "CHER-LOB, I-SPY2, Park and Shen", description: "Ten treatment groups from four studies, with each group analysed separately before pooling." },
  ],
  biomarkerDefinitions: [
    { name: "ERBB2 amplification", method: "Gene copy number from whole-exome sequencing", specimen: "Frozen core biopsy", timepoint: "Before treatment" },
    { name: "GPRC5A, TPBG, NEU1 and SP140L expression", method: "RNA sequencing", cohort: "CALGB 40601", positivity: "Highest quartile for each survival comparison", cutoffBasis: "cohort-percentile" },
  ],
  findings: [
    "All four women whose research samples lacked evidence of extra copies of the HER2 gene had residual disease. The authors excluded them from further protein discovery analyses.",
    "Of 24 proteins linked to response in two studies, four also showed an association in a third study. They were GPRC5A, TPBG, NEU1 and SP140L.",
    "Across ten other treatment groups, tumours with residual disease had higher levels of GPRC5A and TPBG RNA on average. Results varied between groups. The association for TPBG protein lost statistical significance after adjustment for tumour subtype.",
    "In the larger trial RNA analysis, the highest quarter for GPRC5A or TPBG expression had shorter overall survival than the remaining patients. Neither NEU1 nor SP140L showed a statistically significant survival association.",
  ],
  whatItMeans: "These markers need further testing before they can guide a choice between medicines. The trial assigned treatments at random, but the marker groups reflected differences between tumours.",
  caveats: [
    "Few women in each treatment group had usable frozen samples. Different biopsies from the same tumour can give different results.",
    "The survival analysis gives no group sizes, death counts, follow-up duration or starting point in the text. The reported tests do not say how large the survival differences were.",
    "The introduction calls the trial phase II. ClinicalTrials.gov lists phase III. The trial record follows the registry.",
    "The text reports no significant difference for NEU1 in the external RNA datasets. Table S5 labels its last gene OXLD1. The two labels are kept separate. The supplementary spreadsheets were unavailable through the text reader.",
  ],
}];
