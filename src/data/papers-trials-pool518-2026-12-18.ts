import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const danger = "paper-danger-emesis-2025";
const integrate = "paper-integrate-switching-2025";
const first = { registry: "ANZCTR", id: "ACTRN12612000239864" };
const second = { registry: "ClinicalTrials.gov", id: "NCT02773524", url: "https://clinicaltrials.gov/study/NCT02773524" };
const analysis = { label: "INTEGRATE survival analysis", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12212049/" };
const arms: TrialInput["arms"] = [
  { name: "Regorafenib", role: "experimental" },
  { name: "Placebo", role: "placebo-comparator" },
];

export const trialsPool518: TrialInput[] = [
  {
    kind: "trial", id: "integrate-i", name: "INTEGRATE I", asOf, phase: "2",
    setting: "Advanced stomach or gastro-oesophageal junction cancer after one or two lines of treatment",
    tldr: "This trial compared regorafenib with a placebo. People who started on placebo could switch to regorafenib if their cancer grew.",
    summary: "The main question was how long people lived without the cancer getting worse. Switching treatment after the cancer grew could also affect the comparison of overall survival.",
    enrolled: 152, allocation: { method: "randomized", ratio: "2:1" }, arms,
    registrations: [first], drugs: ["regorafenib"], cancers: ["gastric"], keyPapers: [integrate], links: [analysis],
  },
  {
    kind: "trial", id: "integrate-iia", name: "INTEGRATE IIa", asOf, phase: "3", nct: second.id,
    setting: "Advanced stomach or gastro-oesophageal junction cancer after at least two lines of treatment",
    sponsor: "Australasian Gastro-Intestinal Trials Group",
    tldr: "The trial compared how long people lived with regorafenib or a placebo after earlier treatments stopped working.",
    summary: "The trial did not allow people on placebo to switch to regorafenib when the cancer grew. The survival analysis reports 251 participants. The registry lists 250.",
    allocation: { method: "randomized", ratio: "2:1", masking: "double-blind" }, arms,
    registrations: [second], drugs: ["regorafenib"], cancers: ["gastric"], keyPapers: [integrate],
    links: [{ label: "ClinicalTrials.gov", url: second.url }, analysis],
  },
];

export const papersPool518: PaperInput[] = [
  {
    kind: "paper", id: danger, asOf,
    name: "Preventing vomiting during chemoradiotherapy for cervical cancer in DANGER-emesis",
    authors: "Detlefsen SS, Andersen DS, Knudsen AØ, et al.", journal: "Supportive Care in Cancer",
    year: 2025, pmid: "40437122", doi: "10.1007/s00520-025-09573-9",
    paperType: "nonrandomized-trial", studyRole: "primary-report",
    trials: ["nct03668639"], cancers: ["cervical"], drugs: ["netupitant-palonosetron", "dexamethasone", "cisplatin"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT03668639", statedIn: "multiple", relation: "primary-study" }],
    participants: 73,
    studyDesign: {
      allocation: { method: "non-randomized", designType: "single-arm", masking: "open-label" },
      arms: [{ name: "Netupitant, palonosetron and dexamethasone", role: "single-arm", n: 73 }],
    },
    sampleFlow: [
      { stage: "Screened", n: 154 }, { stage: "Received study medication", n: 73 },
      { stage: "Completed all five cycles", n: 37 },
    ],
    cohorts: [
      { name: "DANGER-emesis", role: "study-cohort", n: 73 },
      { name: "GAND-emesis fosaprepitant group", role: "comparison", n: 118, description: "Historical comparison for symptom control" },
    ],
    tldr: "Most women avoided vomiting during treatment for cervical cancer, but many still felt sick. Everyone received the same medicines to prevent nausea and vomiting.",
    summary: "Women receiving weekly cisplatin and radiotherapy took netupitant and palonosetron with dexamethasone. The researchers checked side effects each week and used diaries to track symptoms and extra medication. They estimated that 86% remained free of vomiting through five weeks.",
    findings: [
      "Over days 1 to 35, 63 of 73 women had no vomiting and 13 of 73 had no nausea.",
      "Seven women had grade 3 side effects attributed to the anti-sickness medicines. None of those events led to withdrawal.",
    ],
    whatItMeans: "Avoiding vomiting can still leave someone feeling sick. The study tracked these symptoms separately.",
    caveats: [
      "The paper describes a single-arm phase 2 study. The registry lists phase 2/3. The comparison with fosaprepitant used an earlier study with different radiotherapy schedules.",
      "Only 37 women completed all five cycles. The researchers used investigator reports and the worst symptoms in partly completed diaries to fill gaps.",
      "Table 3 lists two treatment-related cases of nausea but prints zero per cent for all grades. The text and table also differ on how they name a gastrointestinal side effect.",
    ],
    links: [
      { label: "Full paper", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12119652/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT03668639" },
    ],
  },
  {
    kind: "paper", id: integrate, asOf,
    name: "How treatment switching affected the INTEGRATE survival comparison for regorafenib",
    authors: "Soon YY, Sjoquist K, Marschner IC, et al.", journal: "JNCI Cancer Spectrum",
    year: 2025, pmid: "40455046", doi: "10.1093/jncics/pkaf053",
    paperType: "methods", studyRole: "secondary-analysis",
    trials: ["integrate-i", "integrate-iia"], drugs: ["regorafenib"], cancers: ["gastric"],
    registrations: [
      { ...first, statedIn: "multiple", relation: "parent-trial" },
      { ...second, statedIn: "multiple", relation: "parent-trial" },
    ],
    cohorts: [
      { name: "INTEGRATE I", role: "reanalysis", n: 152, description: "Switching allowed after progression" },
      { name: "INTEGRATE IIa", role: "reanalysis", n: 251, description: "Switching prohibited" },
    ],
    tldr: "Researchers checked whether combining two trials gave a fair picture of survival with regorafenib for advanced stomach cancer or cancer where the stomach meets the food pipe.",
    summary: "In the earlier trial, 30 of 52 people taking placebo switched to regorafenib after their cancer grew. That could narrow the survival difference. Choosing to run a second trial after encouraging early results could exaggerate the apparent benefit. The team examined both possibilities using the original data from each trial.",
    findings: [
      "In the later trial, the hazard ratio for death with regorafenib compared with placebo was 0.71 (95% confidence interval 0.54 to 0.93).",
      "The estimates for the earlier trial depended on how the researchers accounted for switching and the choice to continue the research.",
    ],
    whatItMeans: "The analysis helps explain why the two trials might give different estimates. It reuses the same follow-up as the original reports.",
    caveats: [
      "The models rely on assumptions about when treatment starts and which factors affected switching. The trials cannot fully test those assumptions.",
      "The paper reports 251 participants in the later trial and the registry lists 250. This analysis gives no death count or median follow-up for either trial.",
    ],
    links: [analysis, { label: "Phase 3 registry", url: second.url }],
  },
];
