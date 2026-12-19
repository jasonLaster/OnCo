import type { PaperInput } from "@/lib/schema";

export const papersPool522: PaperInput[] = [{
  kind: "paper",
  id: "paper-checkmate-649-qtwist-gastric-cancer-2025",
  name: "Q-TWiST analysis of first-line nivolumab plus chemotherapy versus chemotherapy in patients with advanced gastric cancer, gastroesophageal junction cancer, or esophageal adenocarcinoma from CheckMate 649: 4-year follow-up results",
  asOf: "2026-12-18",
  pmid: "40632415",
  doi: "10.1007/s10120-025-01634-6",
  authors: "Lin D, Quan W, Garretson M, et al.",
  journal: "Gastric Cancer",
  year: 2025,
  paperType: "rct",
  studyRole: "secondary-analysis",
  reading: {
    version: "published", source: "PubMed Central", pmcid: "PMC12378121",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12378121/", accessed: "2026-12-18",
  },
  drugs: ["nivolumab", "folfox", "capox"],
  trials: ["checkmate-649"],
  cancers: ["gastric", "esophageal"],
  registrations: [{ registry: "ClinicalTrials.gov", id: "NCT02872116", relation: "parent-trial", statedIn: "multiple" }],
  analysisTiming: {
    dataCutoff: "2023-07-10",
    additionalFollowUp: [{
      population: "Both randomised treatment groups", statistic: "minimum", value: 48, unit: "months",
      source: {
        location: "Materials and methods, Data source",
        text: "The post-hoc Q-TWiST analysis was conducted using trial data of all randomized patients, patients with PD-L1 CPS ≥ 1, and patients with PD-L1 CPS ≥ 5 from the CheckMate 649 study (48-month minimum follow-up; 66-month maximum follow-up; July 10, 2023, database lock).",
      },
    }],
  },
  cohorts: [{
    name: "CheckMate 649 chemotherapy comparison", role: "reanalysis", n: 1581, unit: "patients",
    description: "The higher score group is part of the lower threshold group.",
    subgroups: [{ label: "PD-L1 combined positive score of at least 1", n: 1297 }, { label: "PD-L1 combined positive score of at least 5", n: 955 }],
  }],
  tldr: "People who took nivolumab with chemotherapy spent more time before their cancer grew without severe treatment side effects.",
  summary: "CheckMate 649 compared first treatments for advanced cancer of the stomach, oesophagus or the junction between them. After at least four years of follow-up, the researchers estimated that adding nivolumab to chemotherapy gave people an average of 2.6 more months before the cancer grew without severe treatment side effects. People also spent an average of 0.8 more months with severe side effects before the cancer grew.",
  whatItMeans: "The researchers gave half weight to time with severe side effects and time after the cancer grew. With those weights, adding nivolumab gave an estimated 3.4 extra months of quality-adjusted survival. People may value those periods differently.",
  caveats: [
    "The researchers chose this analysis after the trial began. They counted severe treatment side effects only until the cancer grew, although some can last longer.",
    "In the group with a combined positive score of at least 1, the mean survival difference in Table 1 falls outside its confidence interval and disagrees with the arm averages.",
    "The report gives no starting point for the survival estimates. Further subgroup results appear only in plots and could not be verified from the text.",
  ],
  links: [
    { label: "Gastric Cancer", url: "https://doi.org/10.1007/s10120-025-01634-6" },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/40632415/" },
    { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12378121/" },
    { label: "ClinicalTrials.gov NCT02872116", url: "https://clinicaltrials.gov/study/NCT02872116" },
  ],
}];
