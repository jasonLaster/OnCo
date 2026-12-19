import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// PubMed XML, Crossref and ClinicalTrials.gov checked 11 December 2026.
function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers"> & {
  pmid: string; doi: string; nct: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf: "2026-12-11", cancers: ["hcc"], tags: ["reasoning-pilot"],
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      { label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` },
    ],
  };
}

const papers = [
  paper({
    id: "paper-himalaya-four-year-2024", name: "Four-year overall survival update from the phase III HIMALAYA study of tremelimumab plus durvalumab in unresectable hepatocellular carcinoma",
    pmid: "38382875", doi: "10.1016/j.annonc.2024.02.005", journal: "Annals of Oncology", year: 2024,
    authors: "Sangro B, Chan SL, Kelley RK, et al.", nct: "NCT03298451", trials: ["himalaya"],
    drugs: ["tremelimumab", "durvalumab", "sorafenib"], paperType: "rct", studyRole: "updated-analysis",
    tldr: "Four years after assignment, more people were alive with tremelimumab plus durvalumab than with sorafenib.",
    summary: "HIMALAYA followed people with unresectable liver cancer who had received no previous systemic treatment. At four years, an estimated 25.2% were alive with the combination known as STRIDE and 15.1% with sorafenib. The authors reported no new serious treatment-related events with STRIDE since the primary analysis.",
    whatItMeans: "The difference in survival persisted. A later report follows these same groups to five years.",
  }),
  paper({
    id: "paper-himalaya-five-year-2025", name: "Five-year overall survival update from the HIMALAYA study of tremelimumab plus durvalumab in unresectable HCC",
    pmid: "40222621", doi: "10.1016/j.jhep.2025.03.033", journal: "Journal of Hepatology", year: 2025,
    authors: "Rimassa L, Chan SL, Sangro B, et al.", nct: "NCT03298451", trials: ["himalaya"],
    drugs: ["tremelimumab", "durvalumab", "sorafenib"], paperType: "rct", studyRole: "updated-analysis",
    tldr: "At five years, about one person in five was alive with STRIDE and about one in ten with sorafenib.",
    summary: "HIMALAYA compared a single dose of tremelimumab plus regular durvalumab with sorafenib for unresectable liver cancer. In this exploratory update, estimated survival at five years was 19.6% with the combination and 9.4% with sorafenib. The authors also looked at survival among people whose tumours shrank during treatment.",
    whatItMeans: "The longer follow-up shows that the survival difference persisted. Tumour shrinkage during treatment cannot identify in advance who will live longer.",
  }),
  paper({
    id: "paper-checkmate-9dw-lancet-2025", name: "Nivolumab plus ipilimumab versus lenvatinib or sorafenib as first-line treatment for unresectable hepatocellular carcinoma (CheckMate 9DW): an open-label, randomised, phase 3 trial",
    pmid: "40349714", doi: "10.1016/S0140-6736(25)00403-9", journal: "The Lancet", year: 2025,
    authors: "Yau T, Galle PR, Decaens T, et al.", nct: "NCT04039607", trials: ["checkmate-9dw"],
    drugs: ["nivolumab", "ipilimumab", "lenvatinib", "sorafenib"], participants: 668, paperType: "rct", studyRole: "primary-report",
    tldr: "People assigned nivolumab plus ipilimumab lived longer overall, although more died in the first six months.",
    summary: "CheckMate 9DW randomly assigned 668 people with unresectable liver cancer and preserved liver function to nivolumab plus ipilimumab or a kinase inhibitor chosen by the investigator. After a median follow-up of 35.2 months, median survival was 23.7 months with immunotherapy and 20.6 months with lenvatinib or sorafenib.",
    whatItMeans: "The survival curves crossed. The higher risk of death early on matters alongside the later survival gain.",
    caveats: ["The prespecified interim analysis compared the combination with a choice of two drugs. It cannot establish the effect against either drug separately."],
  }),
  paper({
    id: "paper-leap-002-lancet-oncol-2023", name: "Lenvatinib plus pembrolizumab versus lenvatinib plus placebo for advanced hepatocellular carcinoma (LEAP-002): a randomised, double-blind, phase 3 trial",
    pmid: "38039993", doi: "10.1016/S1470-2045(23)00469-2", journal: "The Lancet Oncology", year: 2023,
    authors: "Llovet JM, Kudo M, Merle P, et al.", nct: "NCT03713593", trials: ["leap-002"],
    drugs: ["lenvatinib", "pembrolizumab"], participants: 794, paperType: "rct", studyRole: "primary-report",
    tldr: "Adding pembrolizumab to lenvatinib fell short of both planned tests of benefit in advanced liver cancer.",
    summary: "LEAP-002 randomly assigned 794 people with Child-Pugh A liver function and no previous systemic therapy to lenvatinib with pembrolizumab or placebo. Median survival was 21.2 versus 19.0 months. Median time alive without progression was 8.2 versus 8.0 months. Neither difference met the threshold set in advance for that outcome.",
    whatItMeans: "These results leave uncertainty about any added benefit from pembrolizumab. Both groups received lenvatinib.",
  }),
  paper({
    id: "paper-imbrave050-update-2026", name: "Updated data from IMbrave050: Adjuvant atezolizumab plus bevacizumab for high-risk hepatocellular carcinoma",
    pmid: "41580093", doi: "10.1016/j.jhep.2026.01.006", journal: "Journal of Hepatology", year: 2026,
    authors: "Yopp A, Chen M, Cheng AL, et al.", nct: "NCT04102098", trials: ["imbrave050"],
    drugs: ["atezolizumab", "bevacizumab"], paperType: "rct", studyRole: "updated-analysis",
    tldr: "The early advantage in time alive without recurrence after surgery or ablation disappeared with longer follow-up.",
    summary: "IMbrave050 compared atezolizumab plus bevacizumab with active surveillance in people at high risk of liver cancer returning. The hazard ratio for recurrence or death changed from 0.72 at the planned interim analysis to 0.90 in the later analysis. The updated confidence interval included no difference. Follow-up for overall survival was still incomplete.",
    whatItMeans: "The authors concluded that the balance of benefit and harm did not support using this combination after curative treatment.",
    caveats: ["The updated analysis of recurrence-free survival was post hoc. People under surveillance could receive the combination after recurrence."],
  }),
];

const spike: Spike = {
  cancerId: "hcc", entities: papers, patch: { keyPapers: papers.map(p => p.id) },
  supplements: [
    { id: "paper-imbrave150-nejm-2020", pmid: "32402160", trials: ["imbrave150"], drugs: ["bevacizumab"] },
    { id: "imbrave150", keyPapers: ["paper-imbrave150-nejm-2020", "paper-atezolizumab-hcc-j-hepatol-2022", "paper-imbrave150-hyperprogression"] },
    { id: "himalaya", keyPapers: ["paper-himalaya-nejm-evidence-2022", "paper-himalaya-four-year-2024", "paper-himalaya-five-year-2025"] },
    { id: "checkmate-9dw", keyPapers: ["paper-checkmate-9dw-lancet-2025"] },
    { id: "reflect", keyPapers: ["paper-reflect-lenvatinib-lancet-2018"] },
    { id: "leap-002", keyPapers: ["paper-leap-002-lancet-oncol-2023"] },
    { id: "imbrave050", keyPapers: ["paper-imbrave050-lancet-2023", "paper-imbrave050-update-2026"] },
    { id: "emerald-1", keyPapers: ["paper-emerald-1-lancet-2025"] },
  ],
};
export default spike;
