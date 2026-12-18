import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registration = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: "https://clinicaltrials.gov/study/" + id });
const links = (pmid: string, pmc: string, doi: string, nct: string) => [
  { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/" + pmc + "/" },
  { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
  { label: "Journal article", url: "https://doi.org/" + doi },
  { label: "ClinicalTrials.gov", url: registration(nct).url },
];
const remarc = links("41056515", "PMC12828828", "10.1182/bloodadvances.2025017248", "NCT01122472");
const predict = links("41087530", "PMC12764592", "10.1038/s41416-025-03188-x", "NCT03468335");
const hpv = links("41162330", "PMC13016981", "10.1093/cid/ciaf584", "NCT00090285");
const aml = links("41237344", "PMC13052346", "10.1182/blood.2025031006", "NCT02272478");

export const papersPool480: PaperInput[] = [
  {
    id: "paper-montagne-remarc-metabolomics", kind: "paper", asOf,
    name: "Risk stratification of patients with diffuse large B-cell lymphoma using plasma NMR-based metabolomics at diagnosis",
    authors: "Montagne A, Bertho G, Papastergiou T, et al.", journal: "Blood Advances", year: 2026,
    pmid: "41056515", doi: "10.1182/bloodadvances.2025017248", links: remarc,
    paperType: "translational", studyRole: "biomarker-substudy", trials: ["remarc"], cancers: ["dlbcl"],
    registrations: [{ ...registration("NCT01122472"), relation: "parent-trial", statedIn: "multiple" }],
    participants: 154,
    sampleFlow: [{ stage: "Randomised in REMARC", n: 650 }, { stage: "Diagnostic plasma available for this analysis", n: 154 }],
    cohorts: [{ name: "Responders with stored plasma", role: "reanalysis", from: "REMARC", n: 154,
      subgroups: [{ label: "High score", n: 15 }, { label: "Low or intermediate score", n: 139 }] }],
    tldr: "Among people whose lymphoma responded to chemotherapy, those with a high score on a blood test tended to relapse or die sooner.",
    summary: "Researchers looked back at samples taken at diagnosis from 154 people whose lymphoma responded to R-CHOP. They used nuclear magnetic resonance to measure three substances in plasma and grouped people by their combined score. Survival was measured from randomisation to maintenance treatment or placebo.",
    findings: ["Among the 15 people with a high score, median progression-free survival was 15.4 months and median overall survival was 39.7 months."],
    whatItMeans: "The score may help identify people at higher risk after a response. This study cannot tell whether changing treatment on that basis would help.",
    caveats: ["Providing a sample was optional. The researchers developed and checked the cutoffs within the same trial. The hazard ratio tables print only one value for each confidence interval."],
  },
  {
    id: "paper-lutz-predict-pancreatic", kind: "paper", asOf,
    name: "Predictive criteria for overall survival and treatment duration of 2nd-line chemotherapy in patients with advanced pancreatic adenocarcinoma (AIO-PAK-0216)",
    authors: "Lutz MP, Ansorge N, Barmashenko G, et al.", journal: "British Journal of Cancer", year: 2026,
    pmid: "41087530", doi: "10.1038/s41416-025-03188-x", links: predict,
    paperType: "nonrandomized-trial", studyRole: "primary-report", trials: ["predict-aio-pak"], cancers: ["pancreatic"],
    drugs: ["liposomal-irinotecan", "fluorouracil", "leucovorin"],
    registrations: [{ ...registration("NCT03468335"), relation: "primary-study", statedIn: "trial-registration" },
      { registry: "EudraCT", id: "2016-005147-17", relation: "primary-study", statedIn: "multiple" }],
    participants: 151,
    sampleFlow: [{ stage: "Screened", n: 156 }, { stage: "Enrolled", n: 151 }, { stage: "Received treatment and included in the analysis", n: 146 }],
    cohorts: [{ name: "Treated participants by first-line duration", role: "study-cohort", n: 146,
      subgroups: [{ label: "Short", n: 49 }, { label: "Middle, Table 1", n: 47 }, { label: "Long", n: 50 }] }],
    tldr: "How long the first chemotherapy lasted did not reliably predict how long people could stay on the next treatment for advanced pancreatic cancer.",
    summary: "PREDICT followed people starting liposomal irinotecan, fluorouracil and folinic acid after gemcitabine and nab-paclitaxel. The main comparison was between the groups with the longest and shortest times on first-line treatment. The second-line clock ran from consent until permanent discontinuation for any of several reasons, including progression, side effects and death.",
    findings: ["Median time to second-line treatment failure was 3.22 months in the longest group and 2.83 months in the shortest. The one-sided log-rank test gave p = 0.790.", "Eight of 146 treated participants stopped because of adverse events or toxicity."],
    whatItMeans: "A short first treatment alone gave little guidance about the next one. Everyone received the same regimen, so the study cannot estimate its benefit over supportive care.",
    caveats: ["The abstract and supplemental table report median survival of 7.72 months. The survival section gives 7.75 months. Table 1 lists 47 people in the middle group while the prose says 50.", "The blood marker analyses were post hoc. People who stayed on treatment longer had more opportunity to show a fall in the marker."],
  },
  {
    id: "paper-palefsky-v501-anal-hpv", kind: "paper", asOf,
    name: "Anal Human Papillomavirus Infection Progression to Disease Among Men Who Have Sex With Men",
    authors: "Palefsky JM, Giuliano AR, Goldstone SE, et al.", journal: "Clinical Infectious Diseases", year: 2026,
    pmid: "41162330", doi: "10.1093/cid/ciaf584", links: hpv,
    paperType: "observational", studyRole: "secondary-analysis", trials: ["hpv-v501-020"], cancers: ["anal-hsil-precursor"], technologies: ["hpv-vaccine"],
    registrations: [{ ...registration("NCT00090285"), relation: "parent-trial", statedIn: "multiple" }],
    participants: 297,
    sampleFlow: [{ stage: "Men who have sex with men in the trial", n: 602 }, { stage: "Assigned placebo", n: 297 }],
    cohorts: [{ name: "Placebo recipients", role: "reanalysis", n: 297, subgroups: [{ label: "Negative for the relevant type at entry", n: 295 }, { label: "New persistent infection with a vaccine type", n: 89 }, { label: "Persistent infection present at entry", n: 67 }] }],
    tldr: "Some young men with a persistent anal infection developed abnormal cells carrying the same virus type. The researchers followed men who received placebo.",
    summary: "This post hoc analysis followed HIV-negative men who have sex with men. Researchers compared the human papillomavirus types in anal swabs with those in biopsies. They separated new persistent infections from those already present at entry.",
    findings: ["Of 89 men with a new persistent infection involving a type covered by the nine-valent vaccine, 30 developed anal intraepithelial neoplasia grade 2 or 3 with the same type. The estimated cumulative incidence at 30 months was 34.4 per cent."],
    whatItMeans: "The study describes how often anal lesions appeared after persistent infection. It cannot measure vaccine effectiveness or tell how often lesions would become cancer.",
    caveats: ["Several virus types could occur together, making it hard to tell which caused a lesion. For new persistent HPV16 or HPV18 infection, Table 3 reports 6 of 37 with condyloma or low-grade lesions, or 16.2 per cent. The text gives 16.3 per cent."],
  },
  {
    id: "paper-knapper-aml18-induction", kind: "paper", asOf,
    name: "CPX-351 vs daunorubicin, cytarabine, and gemtuzumab ozogamicin in older adults with non-adverse-risk AML: the NCRI AML18 trial",
    authors: "Knapper S, Dillon LW, Babu M, et al.", journal: "Blood", year: 2026,
    pmid: "41237344", doi: "10.1182/blood.2025031006", links: aml,
    paperType: "rct", studyRole: "primary-report", trials: ["ncri-aml18"], cancers: ["aml", "mds-higher-risk"],
    drugs: ["cpx-351", "daunorubicin", "cytarabine", "gemtuzumab-ozogamicin"],
    registrations: [{ ...registration("NCT02272478"), relation: "primary-study", statedIn: "abstract" }],
    analysisTiming: { medianFollowUpMonths: 35 }, participants: 439,
    cohorts: [{ name: "Induction comparison", role: "study-cohort", n: 439, subgroups: [{ label: "CPX-351", n: 295 }, { label: "Standard chemotherapy with or without gemtuzumab", n: 144 }] }],
    tldr: "In older adults fit for intensive treatment, more people survived with conventional chemotherapy, usually with gemtuzumab, than with the liposomal combination.",
    summary: "AML18 compared induction regimens for acute myeloid leukaemia and high-risk myelodysplastic syndrome. People with known adverse-risk cytogenetics could not enter. Seven people in the conventional chemotherapy arm received daunorubicin and cytarabine alone. The rest of that arm also received two doses of gemtuzumab ozogamicin.\n\nAfter recruitment slowed, the investigators changed the primary outcome from overall survival to event-free survival. An event meant treatment failure, relapse or death. Median follow-up was 35 months.",
    findings: ["At three years, event-free survival was 34 per cent with the conventional strategy and 27 per cent with CPX-351. Overall survival was 52 and 35 per cent, respectively."],
    whatItMeans: "These results apply to the people eligible for this comparison. They do not establish which treatment is better for people known to have adverse-risk cytogenetics.",
    caveats: ["The comparison closed early. Mutation analyses were exploratory. The abstract calls residual disease below a threshold negative, while Table 2 also reports a stricter definition.", "Some reported tests do not reproduce from the counts. The early death ratios are labelled differently in the text and table. The adverse event plot did not provide verifiable text for grade-specific toxicities."],
  },
];

export const trialsPool480: TrialInput[] = [
  {
    id: "predict-aio-pak", kind: "trial", name: "PREDICT (AIO-PAK-0216)", asOf, nct: "NCT03468335", phase: "3",
    setting: "Second-line therapy for locally advanced or metastatic pancreatic adenocarcinoma", sponsor: "AIO-Studien-gGmbH",
    started: "2018-03-31", enrolled: 151, cancers: ["pancreatic"], drugs: ["liposomal-irinotecan", "fluorouracil", "leucovorin"],
    keyPapers: ["paper-lutz-predict-pancreatic"], links: predict,
    tldr: "Researchers asked whether time on the first chemotherapy could predict how long the next treatment would last.",
    summary: "At 35 German sites, 146 people received liposomal irinotecan with fluorouracil and folinic acid after gemcitabine and nab-paclitaxel. Median time from consent to treatment failure was 3.71 months. There was no clear difference between those with the longest and shortest first treatments.",
  },
  {
    id: "hpv-v501-020", kind: "trial", name: "V501-020", asOf, nct: "NCT00090285", phase: "3",
    setting: "Prevention of anogenital disease in young men", sponsor: "Merck Sharp & Dohme LLC",
    started: "2004-09-03", enrolled: 4065, cancers: ["anal-hsil-precursor"], technologies: ["hpv-vaccine"],
    keyPapers: ["paper-palefsky-v501-anal-hpv"], links: hpv,
    tldr: "This study compared a vaccine against four types of human papillomavirus with placebo in young men.",
    summary: "The trial studied genital warts and other disease linked to human papillomavirus. A later analysis followed 297 men who have sex with men in the placebo arm to see how often persistent infection led to anal lesions carrying the same virus type.",
  },
  {
    id: "ncri-aml18", kind: "trial", name: "NCRI AML18", asOf, nct: "NCT02272478", phase: "2/3",
    setting: "Intensive treatment for older adults with acute myeloid leukaemia or high-risk myelodysplastic syndrome", sponsor: "Cardiff University",
    started: "2014-10-30", cancers: ["aml", "mds-higher-risk"], drugs: ["cpx-351", "daunorubicin", "cytarabine", "gemtuzumab-ozogamicin"],
    keyPapers: ["paper-knapper-aml18-induction"], links: aml,
    tldr: "This trial tested ways to improve intensive chemotherapy for older adults with blood cancers.",
    summary: "The trial included several treatment comparisons. In one, 439 people were randomised to liposomal daunorubicin and cytarabine or conventional chemotherapy, usually with gemtuzumab ozogamicin. Event-free and overall survival favoured the conventional strategy. The comparison closed in December 2022.",
  },
];
