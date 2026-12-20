import type { PaperInput } from "@/lib/schema";

function source(pmcid: string, doi: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const asOf = "2026-12-19";
  return { asOf, doi, reading: { version: "accepted-manuscript" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: "Full text", url }, { label: "Journal article", url: `https://doi.org/${doi}` }] };
}

const hu = source("PMC8273876", "10.1038/s41591-020-01206-4");

export const papersPool582: PaperInput[] = [
  {
    kind: "paper", id: "paper-hu-neovax-follow-up", name: "Long-term follow-up after a personalised melanoma vaccine",
    ...hu,
    links: [...hu.links,
      { label: "Supplementary tables", url: "https://static-content.springer.com/esm/art%3A10.1038%2Fs41591-020-01206-4/MediaObjects/41591_2020_1206_MOESM1_ESM.pdf" },
      { label: "Commentary", url: "https://pubmed.ncbi.nlm.nih.gov/35121912/" },
    ],
    authors: "Hu Z, Leet DE, Allesøe RL, et al.", journal: "Nature Medicine", year: 2021, pmid: "33479501",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", cancers: ["melanoma"], participants: 8,
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT01970358", relation: "primary-study", statedIn: "multiple", url: "https://clinicaltrials.gov/study/NCT01970358" }],
    cohorts: [{ name: "NeoVax recipients after melanoma surgery", role: "study-cohort", n: 8 }],
    tldr: "All eight people who received NeoVax were alive at last follow-up. Melanoma had returned in five.",
    summary: "Researchers at one centre followed people who received a personalised vaccine after surgery for high-risk melanoma. Median follow-up from surgery was 55 months.",
    findings: ["Six people had no signs of active disease at last follow-up. After recurrence, two had a complete response to pembrolizumab and one had further surgery.",
      "Researchers could still detect some vaccine-specific T cell responses years later.",
      "The team reported no further vaccine-related side effects during extended follow-up. Earlier reactions included flu-like symptoms, injection site reactions, rash and fatigue."],
    whatItMeans: "Immune responses can persist for years. This small study had no comparison group, so it cannot tell us whether vaccination prevented recurrence or extended life.",
    caveats: ["The authors followed vaccinated participants only. Some received other treatment after recurrence. Supplementary Table 1 counts weeks to recurrence from the first vaccination. The report measures follow-up from surgery."],
  },
  {
    kind: "paper", id: "paper-malorni-tnbc-prognosis", name: "Recurrence and survival in triple-negative and oestrogen-driven breast cancer",
    ...source("PMC3513514", "10.1007/s10549-012-2315-y"),
    authors: "Malorni L, Shetty PB, De Angelis C, et al.", journal: "Breast Cancer Research and Treatment", year: 2012, pmid: "23124476",
    paperType: "observational", studyRole: "primary-report", cancers: ["breast-cancer", "tnbc", "breast-hr-positive"], participants: 1289,
    cohorts: [{ name: "Triple-negative", role: "study-cohort", n: 253 }, { name: "Oestrogen-driven", role: "comparison", n: 1036 }],
    tldr: "Among people who received systemic treatment after surgery, those with triple-negative breast cancer had earlier recurrences and shorter survival than those with oestrogen-driven disease.",
    summary: "Malorni and colleagues compared early breast cancers diagnosed between 1984 and 1999. They measured time to first recurrence and overall survival from the diagnostic biopsy.",
    findings: ["Among people who received no systemic treatment after surgery, there was no clear difference in either outcome between subtypes.",
      "Within the triple-negative group, the researchers found no clear link between epidermal growth factor receptor expression and worse outcomes."],
    whatItMeans: "People received different treatments depending on their tumour characteristics. These comparisons cannot tell us how much treatment helped either group.",
    caveats: ["Table 5 calls the estimates odds ratios, while the methods describe adjusted hazard ratios. The scale is uncertain.",
      "The text reports median times to first recurrence, but neither curve reaches the halfway point in Figure 2. The medians are therefore uncertain."],
  },
];
