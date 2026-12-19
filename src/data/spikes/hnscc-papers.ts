import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// PubMed identities, DOIs and abstracts checked 2026-12-11 against efetch XML. The pivotal reports are already in
// the corpus; this file adds the later data cuts and subgroup analyses the HNSCC slice reads results from.
function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers"> & {
  pmid: string; doi: string; nct: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf: "2026-12-11", cancers: ["head-and-neck"], tags: ["reasoning-pilot"],
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      { label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` },
    ],
  };
}

const papers = [
  paper({
    id: "paper-keynote-048-jco-2022-cps", name: "Pembrolizumab Alone or With Chemotherapy for Recurrent/Metastatic Head and Neck Squamous Cell Carcinoma in KEYNOTE-048: Subgroup Analysis by Programmed Death Ligand-1 Combined Positive Score",
    pmid: "35333599", doi: "10.1200/jco.21.02198", journal: "J Clin Oncol", year: 2022,
    authors: "Burtness B, Rischin D, Greil R, et al.", nct: "NCT02358031",
    paperType: "rct", studyRole: "secondary-analysis",
    drugs: ["pembrolizumab", "cetuximab"], trials: ["keynote-048"],
    tldr: "Researchers looked at KEYNOTE-048 participants whose tumours had low PD-L1 scores.",
    summary: "This post hoc analysis reported survival in the 128 participants with a PD-L1 combined positive score below 1 and the 373 with a score of 1 to 19. Pembrolizumab alone did not improve survival over cetuximab with chemotherapy in either group. Pembrolizumab with chemotherapy improved survival in the 1 to 19 group.",
    whatItMeans: "The score below 1 group was small and the intervals were wide. The analysis was not planned before the trial.",
    caveats: ["Both subgroup analyses were post hoc."],
  }),
  paper({
    id: "paper-keynote-048-jco-2023", name: "Pembrolizumab With or Without Chemotherapy in Recurrent or Metastatic Head and Neck Squamous Cell Carcinoma: Updated Results of the Phase III KEYNOTE-048 Study",
    pmid: "36219809", doi: "10.1200/jco.21.02508", journal: "J Clin Oncol", year: 2023,
    authors: "Harrington KJ, Burtness B, Greil R, et al.", nct: "NCT02358031",
    paperType: "rct", studyRole: "updated-analysis",
    drugs: ["pembrolizumab", "cetuximab"], trials: ["keynote-048"],
    tldr: "Four years after the first report, pembrolizumab regimens still showed survival benefit over cetuximab with chemotherapy.",
    summary: "With a median follow-up of 45.0 months, pembrolizumab alone improved survival in the CPS 20 or more and CPS 1 or more populations and was non-inferior in the total population. Pembrolizumab with chemotherapy improved survival in all three populations.",
    whatItMeans: "This was a post hoc analysis with no adjustment for multiple comparisons.",
    caveats: ["The analysis was post hoc."],
  }),
  paper({
    id: "paper-keynote-048-ejc-2025", name: "Pembrolizumab with or without chemotherapy in recurrent or metastatic head and neck squamous cell carcinoma: 5-year follow-up from the randomized phase III KEYNOTE-048 study",
    pmid: "40262400", doi: "10.1016/j.ejca.2025.115395", journal: "Eur J Cancer", year: 2025,
    authors: "Tahara M, Greil R, Rischin D, et al.", nct: "NCT02358031",
    paperType: "rct", studyRole: "updated-analysis",
    drugs: ["pembrolizumab", "cetuximab"], trials: ["keynote-048"],
    tldr: "After five years, survival remained longer with pembrolizumab regimens than with cetuximab and chemotherapy.",
    summary: "At a median follow-up of about 69 months, overall survival remained longer with pembrolizumab alone in the CPS 20 or more and CPS 1 or more populations and with pembrolizumab and chemotherapy in all populations. Five-year survival in the total population was 14.4% with pembrolizumab, 16.0% with pembrolizumab and chemotherapy, and 6.5% and 5.2% with cetuximab and chemotherapy.",
    whatItMeans: "This is the latest published data cut. Progression-free survival did not differ in a clinically meaningful way.",
    caveats: ["The two pembrolizumab groups were not compared directly in the trial design."],
  }),
  paper({
    id: "paper-keynote-048-ijc-2026-reconstructed", name: "Pembrolizumab-Chemotherapy Versus Pembrolizumab in Head and Neck Squamous Cell Carcinoma: A PD-L1 CPS-Stratified Analysis of Updated KEYNOTE-048 Data",
    pmid: "42433120", doi: "10.1002/ijc.70649", journal: "Int J Cancer", year: 2026,
    authors: "Xing S, Shi S, Jin M, et al.", nct: "NCT02358031",
    paperType: "rct", studyRole: "secondary-analysis",
    drugs: ["pembrolizumab"], trials: ["keynote-048"],
    tldr: "Authors rebuilt patient-level survival data from published curves to compare the two pembrolizumab regimens.",
    summary: "Using reconstructed time-to-event data from KEYNOTE-048, the authors compared pembrolizumab with chemotherapy against pembrolizumab alone. In the CPS 1 to 19 group survival was numerically longer with the combination without statistical significance. In the CPS 20 or more group median survival was 14.7 and 14.9 months.",
    whatItMeans: "The trial did not compare these two groups directly. A comparison rebuilt from published curves cannot replace a randomised comparison.",
    caveats: ["The data were reconstructed from published figures and the comparison was post hoc."],
  }),
  paper({
    id: "paper-checkmate-141-oral-oncol-2018", name: "Nivolumab vs investigator's choice in recurrent or metastatic squamous cell carcinoma of the head and neck: 2-year long-term survival update of CheckMate 141 with analyses by tumor PD-L1 expression",
    pmid: "29884413", doi: "10.1016/j.oraloncology.2018.04.008", journal: "Oral Oncol", year: 2018,
    authors: "Ferris RL, Blumenschein G, Fayette J, et al.", nct: "NCT02105636",
    paperType: "rct", studyRole: "updated-analysis",
    drugs: ["nivolumab"], trials: ["checkmate-141"],
    tldr: "Two years on, nivolumab still prolonged survival compared with investigator's choice after platinum.",
    summary: "With a minimum follow-up of 24.2 months, the hazard ratio for death was 0.68. Estimated 24-month survival was 16.9% with nivolumab and 6.0% with investigator's choice. Survival benefit appeared whether tumour PD-L1 expression was 1% or more or below 1%.",
    whatItMeans: "The PD-L1 subgroups were not powered to compare benefit between them. The interval for the PD-L1 below 1% group includes no difference.",
    caveats: ["The PD-L1 subgroup analyses were exploratory."],
  }),
];

const spike: Spike = {
  cancerId: "head-and-neck",
  entities: papers,
  patch: { keyPapers: papers.map(p => p.id) },
  supplements: [
    { id: "keynote-048", keyPapers: ["paper-keynote-048-jco-2022-cps", "paper-keynote-048-jco-2023", "paper-keynote-048-ejc-2025", "paper-keynote-048-ijc-2026-reconstructed", "paper-keynote-048-japan-5yr-oridate-2024"] },
    { id: "checkmate-141", keyPapers: ["paper-checkmate-141-oral-oncol-2018"] },
  ],
};
export default spike;
