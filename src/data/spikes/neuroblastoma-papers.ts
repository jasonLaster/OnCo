import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const cancerId = "neuroblastoma";
const low = "neuroblastoma-low-risk";
const high = "neuroblastoma-high-risk";
const infant = "paper-anbl00p2-expectant-observation-nuchtern-ann-surg-2012";
const local = "paper-p9641-low-risk-neuroblastoma-strother-jco-2012";
const intermediate = "paper-anbl0531-twist-jco-2019";
const transplant = "paper-anbl0532-tandem-transplant-park-jama-2019";
const antibody = "paper-yu-anti-gd2-neuroblastoma-nejm-2010";
const relapse = "paper-anbl1221-expansion-dinutuximab-gm-csf-mody-jco-2020";

const review: PaperInput = {
  kind: "paper", id: "paper-duke-eflornithine-neuroblastoma-jco-2024", asOf,
  name: "US Food and Drug Administration Approval Summary: Eflornithine for High-Risk Neuroblastoma After Prior Multiagent, Multimodality Therapy",
  journal: "Journal of Clinical Oncology", year: 2024, authors: "Duke ES, Bradford D, Sinha AK, et al.",
  doi: "10.1200/JCO.24.00546", pmid: "38917371", paperType: "nonrandomized-trial",
  cancers: [cancerId, high], drugs: ["eflornithine"], trials: ["nmtrc003", "anbl0032"],
  tldr: "The FDA reviewed evidence for oral eflornithine to reduce the chance of high-risk neuroblastoma coming back after immunotherapy.",
  summary: "The investigators matched children who took eflornithine after immunotherapy with children from ANBL0032 who did not. The group taking eflornithine had better event-free survival. The FDA also examined how changes in the comparison affected the estimates.",
  whatItMeans: "Ask the team about the response to earlier treatment, including anti-GD2 therapy, and how they would monitor hearing and blood counts.",
  caveats: ["The study used an external comparison group. Matching can leave important differences between the groups."],
  links: [{ label: "Journal of Clinical Oncology", url: "https://doi.org/10.1200/JCO.24.00546" },
    { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/38917371/" }],
};

const trials: TrialInput[] = [
  {
    kind: "trial", id: "anbl00p2", name: "COG ANBL00P2", nct: "NCT00445718", phase: "observational",
    sponsor: "Children's Oncology Group", status: "positive", enrolled: 97, yearReported: 2012, asOf,
    cancers: [cancerId, low], keyPapers: [infant], setting: "Young infants with a small adrenal mass and no evidence of spread",
    tldr: "Most infants whose families chose close observation avoided surgery.",
    summary: "Families chose between observation and immediate surgery. The observation plan used ultrasound scans and urine tests to identify changes that could prompt surgery. Some masses turned out to have another cause.",
    links: [{ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT00445718" },
      { label: "Annals of Surgery", url: "https://pubmed.ncbi.nlm.nih.gov/22964741/" }],
  },
  {
    kind: "trial", id: "p9641", name: "COG P9641", nct: "NCT00003119", phase: "3",
    sponsor: "Children's Oncology Group", status: "positive", enrolled: 968, yearReported: 2012, asOf,
    cancers: [cancerId, low], keyPapers: [local], setting: "Initial surgery for low-risk neuroblastoma with selective chemotherapy",
    tldr: "Many children with low-risk neuroblastoma needed only surgery followed by check-ups.",
    summary: "Surgeons removed as much of the tumour as they safely could. The study reserved chemotherapy for specific situations, including symptoms, limited removal at diagnosis or further growth that surgery could not address.",
    links: [{ label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT00003119" },
      { label: "Journal of Clinical Oncology", url: "https://pubmed.ncbi.nlm.nih.gov/22529259/" }],
  },
];

const spike: Spike = {
  cancerId, entities: [review, ...trials],
  patch: { keyPapers: [infant, local, intermediate, transplant, antibody, review.id, relapse], trials: trials.map(t => t.id) },
  supplements: [
    { id: low, trials: trials.map(t => t.id) },
    { id: high, keyPapers: [review.id] },
    { id: infant, trials: ["anbl00p2"] }, { id: local, trials: ["p9641"] },
    { id: intermediate, trials: ["anbl0531"] }, { id: antibody, trials: ["anbl0032"] },
    { id: "nmtrc003", keyPapers: [review.id, "paper-oesterheld-eflornithine-neuroblastoma-jco-2024"] }, { id: "eflornithine", keyPapers: [review.id, "paper-oesterheld-eflornithine-neuroblastoma-jco-2024"] },
  ],
};
export default spike;
