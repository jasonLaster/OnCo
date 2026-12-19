import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov " + id, url: "https://clinicaltrials.gov/study/" + id });
const article = (pmid: string, pmcid: string, doi: string, trial: string, nct: string, parent = false) => {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  return {
    kind: "paper", asOf, year: 2025, pmid, doi, trials: [trial],
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ id: nct, registry: "ClinicalTrials.gov", relation: parent ? "parent-trial" : "primary-study" }],
    links: [{ label: "Full text", url }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" }, registry(nct)],
  } satisfies Partial<PaperInput>;
};

const neckArms: TrialInput["arms"] = [
  { name: "Dose reduction group", role: "experimental", n: 199, kind: "strategy", description: "After amendment, 43 Gy to low-risk nodes, 60 Gy to intermediate-risk nodes and 68 Gy to high-risk targets" },
  { name: "Control group", role: "active-comparator", n: 101, kind: "strategy", description: "After amendment, 50 Gy to low-risk nodes and 68 Gy to high-risk targets" },
];
const npcArms: TrialInput["arms"] = [
  { name: "NACT+CCRT group", role: "experimental", n: 93, description: "Four cycles of docetaxel and cisplatin followed by radiotherapy with weekly cisplatin" },
  { name: "CCRT group", role: "active-comparator", n: 93, description: "Radiotherapy with weekly cisplatin alone" },
];

export const trialsPool513: TrialInput[] = [
  {
    kind: "trial", id: "upgrade-rt", name: "UPGRADE-RT", asOf, nct: "NCT02442375", phase: "3", design: "de-escalation",
    setting: "Definitive accelerated radiotherapy without concurrent chemotherapy for squamous cell cancer of the oropharynx, larynx or hypopharynx",
    cancers: ["head-and-neck"], yearReported: 2025, enrolled: 300, arms: neckArms,
    allocation: { method: "randomized", ratio: "2:1", masking: "single-blind", country: "Netherlands", sites: 5 },
    tldr: "A lower radiation dose to neck nodes at low risk of cancer did not improve how normally people ate a year later.",
    summary: "The trial compared two ways of choosing the radiation dose for neck nodes. Among 295 evaluable participants, recurrence in electively treated nodes at two years was 4.9% with the reduced dose and 4.3% with standard treatment. The safety test compared the reduced dose with a prespecified limit of 9%.",
    keyPapers: ["paper-upgrade-rt-diet"], links: [registry("NCT02442375"), { label: "Trial report", url: "https://doi.org/10.1200/JCO-24-02194" }],
  },
  {
    kind: "trial", id: "nct02512315", name: "Four cycles of docetaxel and cisplatin before chemoradiotherapy for nasopharyngeal cancer", asOf,
    nct: "NCT02512315", phase: "3", setting: "Untreated T1 to T4, N2 or N3, M0 nasopharyngeal carcinoma",
    cancers: ["nasopharyngeal"], drugs: ["docetaxel", "cisplatin"], yearReported: 2025, arms: npcArms,
    enrolled: 186, enrolledBasis: "randomised", enrolledNote: "The registry estimated 192 participants. Six of the 192 enrolled withdrew before randomisation.",
    allocation: { method: "randomized", ratio: "1:1", masking: "open-label", country: "China", sites: 6 },
    tldr: "More people were alive at five years with chemotherapy before chemoradiotherapy. Severe low white blood cell counts were more common during treatment.",
    summary: "In six centres in China, the trial compared four cycles of docetaxel and cisplatin before chemoradiotherapy with chemoradiotherapy alone. Five years after enrolment, estimated overall survival was 90.3% and 82.6%, respectively.",
    keyPapers: ["paper-xie-nasopharyngeal-induction"], links: [registry("NCT02512315"), { label: "Trial report", url: "https://doi.org/10.1136/bmj-2024-081557" }],
  },
];

export const papersPool513: PaperInput[] = [
  {
    ...article("40209141", "PMC12005863", "10.1200/PO-24-00742", "penelope-b", "NCT01864746", true),
    id: "paper-penelope-b-brca", name: "Inherited cancer risk variants and palbociclib in PENELOPE-B",
    journal: "JCO Precision Oncology", authors: "Hahnen E, Hauke J, et al.", paperType: "translational", studyRole: "biomarker-substudy",
    cancers: ["breast-hr-positive", "hr-positive-early-high-risk"], drugs: ["palbociclib"], participants: 442,
    tldr: "Too few people carried inherited changes in BRCA1 or BRCA2 to tell whether they benefited from adding palbociclib to endocrine therapy.",
    summary: "This retrospective study sampled women with high-risk hormone receptor-positive, HER2-negative breast cancer left after chemotherapy. Researchers selected a higher proportion of women who had a disease event and weighted the analysis to account for that sampling.",
    sampleFlow: [{ stage: "Blood available", n: 898 }, { stage: "Selected for testing", n: 445 }, { stage: "Successfully analysed", n: 442 }],
    findings: ["Of 442 women tested, 42 had a pathogenic variant in any gene tested and 15 had one in BRCA1 or BRCA2.", "Among the 15 carriers, estimated three-year invasive disease-free survival was 95% with palbociclib and 72.8% with placebo. Both groups received endocrine therapy.", "The abstract reports hazard ratios of 0.349 for invasive disease-free survival and 0.562 for distant disease-free survival in these carriers, without confidence intervals."],
    whatItMeans: "The difference in this small group cannot establish that inherited variants predict benefit. The authors found no statistically significant interaction between treatment and variant status across all genes tested.",
    caveats: ["Only eight BRCA carriers received palbociclib and seven received placebo. There were too few deaths to estimate a survival hazard ratio in carriers.", "The main report does not state when the survival clock started. The separate data supplement was unavailable for verification."],
  },
  {
    ...article("40233286", "PMC12316137", "10.1200/JCO-24-02194", "upgrade-rt", "NCT02442375"),
    id: "paper-upgrade-rt-diet", name: "Diet, recurrence and swallowing after reduced elective neck irradiation in UPGRADE-RT",
    journal: "Journal of Clinical Oncology", authors: "van den Bosch S, Doornaert PAH, et al.", paperType: "rct", studyRole: "primary-report",
    cancers: ["head-and-neck"], participants: 300, analysisTiming: { medianFollowUpMonths: 24.5 },
    tldr: "Reducing radiation to low-risk neck nodes did not improve the average diet score at one year. Fewer people needed tube feeding during the acute period.",
    summary: "Five Dutch centres randomly assigned 300 people to reduced or standard elective radiation without concurrent chemotherapy. The authors included 295 in their analysis. After the first 38 participants, the trial changed the main radiation schedule from 66 Gy in 33 sessions to 68 Gy in 34 sessions because of late laryngeal toxicity. Clinicians scored how normally people could eat, from zero to 100.",
    sampleFlow: [{ stage: "Randomised", n: 300 }, { stage: "Evaluable", n: 295 }],
    findings: ["At one year the average diet scores were 91.6 and 92.6. The adjusted difference was -1.07 points (95% confidence interval -6.48 to 4.35).", "The two-year recurrence estimate in electively irradiated nodes was 4.9% with dose reduction. Its upper one-sided confidence limit was 7.5%, below the 9% boundary (P = 0.005)."],
    whatItMeans: "Swallowing during treatment and eating normally a year later were separate questions. The early swallowing result was exploratory. The comparison of radiation schedules before and after the amendment was not randomised.",
    caveats: ["The one-year score was available for 146 and 73 participants. The recurrence test used a fixed boundary for the reduced dose alone.", "The abstract reverses the direction of the boundary test. The methods and results specify an upper limit below the boundary. The separate data supplement was unavailable."],
  },
  {
    ...article("40233321", "PMC12824654", "10.1182/blood.2024027506", "nct05079230", "NCT05079230"),
    id: "paper-enhance-3-aml", name: "Adding magrolimab to venetoclax and azacitidine in ENHANCE-3",
    journal: "Blood", authors: "Daver N, Vyas P, et al.", paperType: "rct", studyRole: "primary-report",
    cancers: ["aml", "aml-older-unfit"], drugs: ["magrolimab", "venetoclax", "azacitidine"], participants: 378,
    analysisTiming: { arms: [{ name: "Magrolimab", medianFollowUpMonths: 7.62 }, { name: "Placebo", medianFollowUpMonths: 7.36 }] },
    studyDesign: { allocation: { method: "randomized", ratio: "1:1", masking: "double-blind" }, arms: [
      { name: "Magrolimab, venetoclax, and azacitidine", n: 189, role: "experimental" },
      { name: "Placebo, venetoclax, and azacitidine", n: 189, role: "placebo-comparator" },
    ] },
    tldr: "Adding magrolimab did not improve survival in people with newly diagnosed acute myeloid leukaemia who could not have intensive chemotherapy.",
    summary: "Everyone was assigned venetoclax and azacitidine with either magrolimab or placebo. The trial stopped early when a planned interim analysis showed that a survival benefit was unlikely. The final analysis included all 378 people randomised.",
    findings: ["Median survival was 10.7 months with magrolimab and 14.1 months with placebo. The hazard ratio was 1.178 (95% confidence interval 0.848 to 1.637).", "Among treated patients, 36 of 189 and 21 of 184 had fatal adverse events, respectively."],
    whatItMeans: "The added treatment did not meet the survival goal. The authors reported more fatal infections in the magrolimab group.",
    caveats: ["Early stopping limited follow-up. The safety analysis excluded five people assigned placebo who never started treatment. An event after starting treatment does not by itself establish its cause."],
  },
  {
    ...article("40233976", "PMC11997745", "10.1136/bmj-2024-081557", "nct02512315", "NCT02512315"),
    id: "paper-xie-nasopharyngeal-induction", name: "Docetaxel and cisplatin before chemoradiotherapy in N2 or N3 nasopharyngeal carcinoma",
    journal: "The BMJ", authors: "Xie WH, Xiao WW, et al.", paperType: "rct", studyRole: "primary-report",
    cancers: ["nasopharyngeal"], drugs: ["docetaxel", "cisplatin"], participants: 186, analysisTiming: { medianFollowUpMonths: 76.9 },
    tldr: "In this trial, people given chemotherapy before chemoradiotherapy were more likely to be alive at five years. They also had more severe neutropenia during treatment.",
    summary: "The trial randomly assigned 186 people with nasopharyngeal cancer involving lymph nodes to four cycles of docetaxel and cisplatin before chemoradiotherapy or to chemoradiotherapy alone. The authors measured survival from enrolment.",
    findings: ["Five-year survival without distant metastasis was 91.3% versus 78.2%. Overall survival at five years was 90.3% versus 82.6%.", "Grade 3 or 4 neutropenia occurred in 43 of 92 and 10 of 90 treated participants."],
    whatItMeans: "The study tested the whole regimen against chemoradiotherapy alone. It cannot tell whether four cycles are better than fewer cycles.",
    caveats: ["The trial was open label. The separate analyses by nodal stage were post hoc. The registry describes a diagnosis start date, while the paper counts from enrolment."],
  },
];
