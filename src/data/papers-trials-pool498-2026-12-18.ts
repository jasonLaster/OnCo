import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const hic = "hic-homeopathy";
const rc = "rc48-c006";
const geicam = "geicam-2003-02";
const diamond = "diamond-2";
const hicPaper = "paper-frass-homeopathy-lung-reanalysis";
const rcPaper = "paper-rc48-c006-liver-metastases";
const geicamPaper = "paper-geicam-2003-02-symptom-patterns";
const diamondPaper = "paper-diamond-2-dirozalkib";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const sources = (id: string, pmc: string) => [
  { label: "ClinicalTrials.gov", url: registry(id).url },
  { label: "Full report", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmc}/` },
];
const hicLinks = [
  ...sources("NCT01509612", "PMC13562290"),
  { label: "The Oncologist, retraction of the earlier report", url: "https://academic.oup.com/oncolo/article/30/11/oyaf364/8340391" },
];
const rcLinks = sources("NCT03500380", "PMC13616963");
const geicamLinks = sources("NCT00129389", "PMC13653878");
const diamondLinks = sources("NCT05204628", "PMC13748627");

export const trialsPool498: TrialInput[] = [
  {
    id: hic, kind: "trial", name: "HIC, add-on homeopathy in advanced lung cancer", asOf,
    nct: "NCT01509612", phase: "3", cancers: ["nsclc"], keyPapers: [hicPaper], links: hicLinks,
    setting: "Stage IV non-small cell lung cancer alongside conventional cancer care",
    tldr: "This study compared add-on homeopathy with placebo. The journal retracted the earlier report, and the later analysis used the same data.",
    summary: "The randomised comparison measured global health on a quality of life questionnaire. A separate group chose observation and contributed survival data. Unequal attendance at follow-up limits the comparison of questionnaire scores.",
    allocation: { method: "partly-randomized", masking: "double-blind", assignmentNote: "Only the homeopathy and placebo groups underwent randomisation." },
    arms: [
      { name: "Add-on homeopathy", role: "experimental", kind: "strategy" },
      { name: "Add-on placebo", role: "placebo-comparator" },
      { name: "Non-randomised observation", role: "no-intervention", kind: "observation", n: 52 },
    ],
  },
  {
    id: rc, kind: "trial", name: "RC48-C006", asOf, nct: "NCT03500380", phase: "2/3",
    setting: "Advanced HER2-positive breast cancer, with liver metastases required in phase 3",
    cancers: ["breast-cancer"], drugs: ["disitamab-vedotin", "lapatinib", "capecitabine"], keyPapers: [rcPaper], links: rcLinks,
    tldr: "In the phase 3 comparison, people taking disitamab vedotin lived longer without the cancer worsening than people taking lapatinib and capecitabine.",
    summary: "The phase 3 stage enrolled women with liver metastases after trastuzumab and taxanes. Independent reviewers who did not know the treatment assignments assessed progression. Some women in the comparison group later received disitamab vedotin.",
    enrolled: 104, enrolledBasis: "randomised", enrolledNote: "The registry estimated 301 participants across both stages. The report counts 104 women randomised in phase 3.",
    allocation: { method: "randomized", masking: "open-label", ratio: "1:1" },
    arms: [
      { name: "Disitamab vedotin", role: "experimental", n: 53, regimen: [{ agent: "Disitamab vedotin", drugId: "disitamab-vedotin" }] },
      { name: "Lapatinib plus capecitabine", role: "active-comparator", n: 51, regimen: [{ agent: "Lapatinib", drugId: "lapatinib" }, { agent: "Capecitabine", drugId: "capecitabine" }] },
    ],
  },
  {
    id: geicam, kind: "trial", name: "GEICAM/2003-02", asOf, nct: "NCT00129389", phase: "3",
    setting: "Chemotherapy after surgery for high-risk, node-negative early breast cancer",
    cancers: ["breast-cancer"], drugs: ["fluorouracil", "doxorubicin", "cyclophosphamide", "paclitaxel"], keyPapers: [geicamPaper], links: geicamLinks,
    tldr: "This trial compared two chemotherapy schedules after breast cancer surgery. One included weekly paclitaxel.",
    summary: "The trial measured disease-free survival. A separate analysis examined how symptoms and daily functioning changed together among women who completed questionnaires before and after chemotherapy.",
    enrolled: 1925, allocation: { method: "randomized", masking: "open-label" },
    arms: [
      { name: "FAC", role: "active-comparator", n: 974, description: "Six cycles of fluorouracil, doxorubicin and cyclophosphamide." },
      { name: "FAC followed by weekly paclitaxel", role: "experimental", n: 951, description: "Four cycles of fluorouracil, doxorubicin and cyclophosphamide followed by eight weeks of paclitaxel." },
    ],
  },
  {
    id: diamond, kind: "trial", name: "DIAMOND-2", asOf, nct: "NCT05204628", phase: "3", design: "superiority",
    setting: "Advanced ALK-positive non-small cell lung cancer without previous ALK inhibitor treatment",
    cancers: ["nsclc"], drugs: ["crizotinib"], keyPapers: [diamondPaper], links: diamondLinks,
    tldr: "People taking dirozalkib lived longer without the cancer worsening than people taking crizotinib. The trial could not yet establish whether they lived longer overall.",
    summary: "The trial in China allowed one previous chemotherapy regimen. Investigators assessed progression for the primary comparison, and an independent team checked the scans without knowing which treatment people received.",
    enrolled: 275, enrolledBasis: "randomised", enrolledNote: "The registry estimated 238 participants. The investigators increased the target during the pandemic and randomised 275.",
    allocation: { method: "randomized", ratio: "1:1", masking: "open-label", stratifiedBy: ["Brain metastases", "Previous chemotherapy"] },
    arms: [
      { name: "Dirozalkib", role: "experimental", n: 137, regimen: [{ agent: "Dirozalkib", dose: "500 mg", route: "Oral", schedule: "Once daily" }] },
      { name: "Crizotinib", role: "active-comparator", n: 138, regimen: [{ agent: "Crizotinib", drugId: "crizotinib", dose: "250 mg", route: "Oral", schedule: "Twice daily" }] },
    ],
  },
];

export const papersPool498: PaperInput[] = [
  {
    id: hicPaper, kind: "paper", name: "Add-on homeopathy in lung cancer, reanalysis of the HIC trial", asOf,
    pmid: "42720799", doi: "10.1007/s00520-026-11154-3", journal: "Supportive Care in Cancer", year: 2026,
    authors: "Frass M, Lechleitner P, et al.", paperType: "rct", studyRole: "updated-analysis",
    cancers: ["nsclc"], trials: [hic], registrations: [registry("NCT01509612")], links: hicLinks, participants: 150,
    tldr: "The authors reused data from a report that the journal retracted. This analysis cannot independently confirm a benefit from homeopathy.",
    summary: "The authors compared quality of life with add-on homeopathy or placebo during conventional lung cancer care. They excluded eight people after randomisation. More people in the placebo group died before the final questionnaire, so the groups who answered may have differed in health.",
    sampleFlow: [{ stage: "Enrolled", n: 158 }, { stage: "Randomised", n: 106 }, { stage: "Retained after mutation exclusions", n: 98 }, { stage: "Attended the third visit", n: 79 }],
    findings: [
      "At 18 weeks, mean global health scores were 86.4 among 46 homeopathy respondents and 41.6 among 33 placebo respondents.",
      "The authors reported median survival of 435 and 257 days respectively over a 730-day observation window. The 52 people who chose observation were a separate group.",
    ],
    caveats: [
      "The Oncologist retracted the earlier report in 2025. Reanalysis leaves the concerns about the original evidence unresolved.",
      "The methods describe an intention-to-treat analysis, but the results exclude eight randomised participants. The questionnaires also have different numbers of respondents.",
      "The authors attributed no adverse effects to the study intervention and called for systematic monitoring. The main text gives no graded comparison of serious harms.",
    ],
    whatItMeans: "Independent trials alongside current lung cancer care would be needed before drawing a treatment conclusion.",
  },
  {
    id: rcPaper, kind: "paper", name: "Disitamab vedotin for breast cancer with liver metastases in RC48-C006", asOf,
    pmid: "42802176", doi: "10.1038/s41467-026-75733-y", journal: "Nature Communications", year: 2026,
    authors: "Wang J, Ouyang Q, et al.", paperType: "rct", studyRole: "primary-report",
    cancers: ["breast-cancer"], trials: [rc], registrations: [registry("NCT03500380")], links: rcLinks, participants: 104,
    tldr: "Disitamab vedotin delayed worsening of breast cancer with liver metastases compared with lapatinib and capecitabine. Its effect on overall survival remains uncertain.",
    summary: "This final phase 3 analysis followed women previously treated with trastuzumab and taxanes. Independent reviewers assessed progression without knowing the treatment group. The trial adjusted the confidence level for an earlier interim analysis.",
    analysisTiming: { dataCutoff: "2023-12-31", population: "Progression-free survival in the phase 3 groups", arms: [{ name: "Disitamab vedotin", medianFollowUpMonths: 15.4 }, { name: "Lapatinib plus capecitabine", medianFollowUpMonths: 19.4 }] },
    findings: [
      "Independent reviewers counted 38 progression or death events with disitamab vedotin and 44 with lapatinib plus capecitabine. Median progression-free survival was 9.9 versus 4.9 months.",
      "Ten of 53 women and 15 of 51 women died respectively. Median follow-up for survival was 17.2 and 18.4 months.",
      "Treatment-related events of grade 3 or higher affected 20 of 53 and 18 of 50 treated women respectively.",
    ],
    caveats: ["One woman assigned the combination did not receive it. Safety counts exclude treatment after crossover.", "The report describes consistent subgroup results without a test for differences between subgroups. The supplementary files were unavailable for verification."],
    whatItMeans: "The comparison applies to women with liver metastases. Treatment switching makes the survival results harder to interpret.",
  },
  {
    id: geicamPaper, kind: "paper", name: "Symptom patterns and functioning during chemotherapy in GEICAM/2003-02", asOf,
    pmid: "42859303", doi: "10.1007/s11136-026-04412-8", journal: "Quality of Life Research", year: 2026,
    authors: "Blasco A, Pastor-Barriuso R, et al.", paperType: "rct", studyRole: "secondary-analysis",
    cancers: ["breast-cancer"], trials: [geicam], registrations: [registry("NCT00129389")], links: geicamLinks, participants: 820,
    tldr: "Women who reported worsening symptoms during chemotherapy for early breast cancer also tended to report more difficulty with daily activities.",
    summary: "The researchers looked for symptoms that changed together from before chemotherapy to the end of treatment. Fatigue had the strongest connections to difficulties with functioning. The analysis explored associations among women who completed both questionnaires.",
    sampleFlow: [{ stage: "Enrolled", n: 1925 }, { stage: "Baseline questionnaire", n: 1563 }, { stage: "Both questionnaires", n: 820 }],
    findings: ["Three symptom patterns explained 53.59% of variation in symptom changes.", "Mean fatigue scores rose by 15.59 points with fluorouracil, doxorubicin and cyclophosphamide and by 19.63 points with the schedule that included paclitaxel."],
    caveats: ["Missing follow-up questionnaires may have affected the results. The additional symptom patterns varied across sensitivity analyses.", "The published changes in some scores differ from simple subtraction of the displayed means. The results retain the reported changes."],
    whatItMeans: "The associations cannot show that one symptom caused another or establish which treatment schedule is better.",
  },
  {
    id: diamondPaper, kind: "paper", name: "Dirozalkib versus crizotinib in advanced lung cancer in DIAMOND-2", asOf,
    pmid: "43011476", doi: "10.34133/cancomm.0068", journal: "Cancer Communications", year: 2026,
    authors: "Liu Y, Meng X, et al.", paperType: "rct", studyRole: "primary-report",
    cancers: ["nsclc"], trials: [diamond], registrations: [registry("NCT05204628")], links: diamondLinks, participants: 275,
    tldr: "People taking dirozalkib went longer without lung cancer worsening than those taking crizotinib. Severe diarrhoea was more common with dirozalkib.",
    summary: "This was the final analysis of progression-free survival in advanced ALK-positive lung cancer. Investigators knew the treatment assignments. A blinded independent review also found a longer time without progression on dirozalkib.",
    analysisTiming: { dataCutoff: "2025-05-31", arms: [{ name: "Dirozalkib", medianFollowUpMonths: 32.8 }, { name: "Crizotinib", medianFollowUpMonths: 31.6 }] },
    findings: [
      "Investigators recorded 63 progression or death events with dirozalkib and 95 with crizotinib. Median progression-free survival was 29.5 and 12.9 months respectively.",
      "At the cut-off, 32 of 137 and 34 of 138 people had died. The overall survival analysis was immature.",
      "Grade 3 or higher diarrhoea affected 26 of 137 people on dirozalkib and 1 of 138 on crizotinib.",
    ],
    caveats: ["The authors analysed intracranial progression and the subset with regulatory information on testing kits after the fact. They did not report a separate starting point for intracranial progression.", "The published analysis counts progression-free survival from randomisation. Section 10.4.4 of the accompanying protocol counts it from the first study treatment."],
    whatItMeans: "The results inform a comparison before treatment with an ALK inhibitor. Longer follow-up is needed to compare overall survival.",
  },
];
