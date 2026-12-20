import type { PaperInput, TrialInput } from "@/lib/schema";

const url = "https://pmc.ncbi.nlm.nih.gov/articles/PMC11903305/";
const registry = "https://clinicaltrials.gov/study/NCT02950766";
const asOf = "2026-12-19";
const common = {
  asOf, cancers: ["rcc"], drugs: ["neovax", "ipilimumab"],
  links: [{ label: "Full text", url }, { label: "ClinicalTrials.gov", url: registry }],
};

export const trialsPool587: TrialInput[] = [{
  ...common, kind: "trial", id: "neovax-rcc", name: "NeoVax after surgery for high-risk kidney cancer",
  nct: "NCT02950766", phase: "1", keyPapers: ["paper-braun-neovax-rcc"],
  setting: "After complete removal of stage III or IV renal cell carcinoma",
  tldr: "Researchers tested a personalised vaccine alone or with ipilimumab injected near the vaccination site.",
  summary: "This early trial at one centre looked at side effects and how much ipilimumab people could tolerate. The first report covered the vaccine alone and the lower dose of ipilimumab.",
  result: "None of the nine people in the first two groups had a side effect that limited the dose.",
}];

export const papersPool587: PaperInput[] = [{
  ...common, kind: "paper", id: "paper-braun-neovax-rcc", name: "Immune responses to a personalised vaccine after kidney cancer surgery",
  authors: "Braun DA, Moranzoni G, Chea V, et al.", journal: "Nature", year: 2025,
  doi: "10.1038/s41586-024-08507-5", pmid: "39910301", trials: ["neovax-rcc"],
  reading: { version: "published", source: "PubMed Central", pmcid: "PMC11903305", url, accessed: asOf },
  registrations: [{ registry: "ClinicalTrials.gov", id: "NCT02950766", relation: "primary-study", statedIn: "multiple", url: registry }],
  paperType: "nonrandomized-trial", studyRole: "primary-report", participants: 9,
  cohorts: [{ name: "Vaccinated after surgery for clear cell renal cell carcinoma", role: "study-cohort", n: 9 }],
  tldr: "All nine people developed an immune response to the vaccine. The study cannot tell us whether it prevented kidney cancer from returning.",
  summary: "Researchers made a vaccine for each person using changes found in their tumour. Five people also received ipilimumab near the injection site. The others received the vaccine alone.",
  findings: [
    "All nine people had skin reactions at the injection site and eight had temporary flu-like symptoms. No one had a side effect that limited the dose.",
    "In laboratory tests, T cells from seven people recognised their own tumour cells.",
    "No cancer had returned after a median follow-up of 40.2 months from surgery. One person died from a cause unrelated to the cancer or treatment.",
  ],
  whatItMeans: "An immune response shows that T cells recognised the vaccine targets. A comparison group would help researchers assess whether vaccination changes the risk of recurrence.",
  caveats: ["This small study at one centre had no unvaccinated comparison group. The report excluded the group receiving a higher dose of ipilimumab."],
}];
