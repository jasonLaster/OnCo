import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// Each report follows an existing randomisation. The JAMA Oncology paper
// analyses subgroups at the first cutoff. Monk et al. report final survival.
function update({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links" | "paperType"> & {
  pmid: string; doi: string; nct: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf: "2026-12-11", paperType: "rct", tags: ["reasoning-pilot"],
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      { label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` },
    ],
  };
}

const ruby = update({
  id: "paper-ruby-os-ann-oncol-2024", name: "RUBY Part 1: overall survival with dostarlimab and chemotherapy for endometrial cancer",
  journal: "Annals of Oncology", year: 2024, authors: "Powell MA, Bjørge L, Willmott L, et al.",
  pmid: "38866180", doi: "10.1016/j.annonc.2024.05.546", nct: "NCT03981796", studyRole: "updated-analysis",
  cancers: ["endometrial", "advanced-recurrent-endometrial-cancer"], trials: ["ruby"], drugs: ["dostarlimab", "carboplatin", "paclitaxel"],
  tldr: "People given dostarlimab with chemotherapy and then on its own lived longer on average than those given placebo with the same chemotherapy.",
  summary: "RUBY followed 494 people with newly diagnosed advanced endometrial cancer or a first recurrence. At the second interim analysis the trial met its overall survival goal. The hazard ratio for death was 0.69 overall and 0.32 among those whose tumours had deficient mismatch repair or high microsatellite instability.",
  whatItMeans: "With working mismatch repair, the estimate favoured dostarlimab but the confidence interval also allowed no survival difference.",
  caveats: ["The survival analysis was interim. The subgroup comparisons had nominal significance tests."],
});
const k775 = update({
  id: "paper-keynote-775-jco-2023", name: "KEYNOTE-775: final overall survival with lenvatinib and pembrolizumab after platinum chemotherapy",
  journal: "Journal of Clinical Oncology", year: 2023, authors: "Makker V, Colombo N, Casado Herráez A, et al.",
  pmid: "37058687", doi: "10.1200/JCO.22.02152", nct: "NCT03517449", studyRole: "updated-analysis",
  cancers: ["endometrial", "advanced-recurrent-endometrial-cancer"], trials: ["keynote-775"], drugs: ["lenvatinib", "pembrolizumab", "doxorubicin", "paclitaxel"],
  tldr: "After platinum chemotherapy, people who received lenvatinib and pembrolizumab lived longer than those who received doxorubicin or paclitaxel.",
  summary: "The final planned survival analysis included 827 people with advanced endometrial cancer. The hazard ratio for death was 0.65 overall and 0.70 among people whose tumours had working mismatch repair. The combination also delayed progression in both groups.",
  whatItMeans: "This comparison helps answer a question about treatment after platinum chemotherapy.",
  caveats: ["The trial excluded previous treatment targeting PD-1, PD-L1, PD-L2 or VEGF-directed blood vessel growth."],
});
const k826 = update({
  id: "paper-keynote-826-jco-2023", name: "KEYNOTE-826: final overall survival with pembrolizumab and chemotherapy for cervical cancer",
  journal: "Journal of Clinical Oncology", year: 2023, authors: "Monk BJ, Colombo N, Tewari KS, et al.",
  pmid: "37910822", doi: "10.1200/JCO.23.00914", nct: "NCT03635567", studyRole: "updated-analysis",
  cancers: ["cervical", "recurrent-metastatic-cervical-cancer"], trials: ["keynote-826"], drugs: ["pembrolizumab", "bevacizumab", "paclitaxel", "carboplatin", "cisplatin"],
  tldr: "Adding pembrolizumab to chemotherapy prolonged survival in persistent, recurrent or metastatic cervical cancer.",
  summary: "After a median of 39.1 months of follow-up, median survival was 28.6 months with pembrolizumab and 16.5 with placebo among people with a PD-L1 combined positive score of at least 1. Both groups received chemotherapy, with or without bevacizumab.",
  whatItMeans: "The final analysis confirmed the survival benefit in the group with a positive test.",
  caveats: ["The result across all participants cannot establish the benefit for people with a score below 1."],
});
const subgroups = update({
  id: "paper-keynote-826-subgroups-jama-oncol-2024", name: "KEYNOTE-826: cervical cancer outcomes by chemotherapy and bevacizumab use",
  journal: "JAMA Oncology", year: 2024, authors: "Tewari KS, Colombo N, Monk BJ, et al.",
  pmid: "38095881", doi: "10.1001/jamaoncol.2023.5410", nct: "NCT03635567", studyRole: "secondary-analysis",
  cancers: ["cervical", "recurrent-metastatic-cervical-cancer"], trials: ["keynote-826"], drugs: ["pembrolizumab", "bevacizumab", "paclitaxel", "carboplatin", "cisplatin"],
  tldr: "Survival estimates favoured pembrolizumab both when people received bevacizumab and when they did not.",
  summary: "This exploratory analysis looked at the original comparison of pembrolizumab against placebo with chemotherapy. Among people with a PD-L1 combined positive score of at least 1, the hazard ratio for death was 0.62 with bevacizumab and 0.67 without it.",
  whatItMeans: "The comparison in each group concerns adding pembrolizumab. The trial cannot tell us whether adding bevacizumab helped.",
  caveats: ["Clinicians chose whether to give bevacizumab. The estimates for people with a score below 1 were imprecise."],
});

const spike: Spike = {
  cancerId: "endometrial", entities: [ruby, k775, k826, subgroups],
  patch: { keyPapers: [ruby.id, k775.id] },
  supplements: [
    { id: "cervical", keyPapers: [k826.id, subgroups.id, "paper-sib-cervical-liu-2025"] },
    { id: "paper-ruby-nejm-2023", pmid: "36972026", trials: ["ruby"] },
    { id: "paper-nrg-gy018-nejm-2023", trials: ["nrg-gy018-keynote-868"] },
    { id: "ruby", keyPapers: ["paper-ruby-nejm-2023", ruby.id] },
    { id: "nrg-gy018-keynote-868", keyPapers: ["paper-nrg-gy018-nejm-2023"] },
    { id: "duo-e", keyPapers: ["paper-duo-e-jco-2023"] },
    { id: "keynote-775", keyPapers: ["paper-keynote-775-nejm-2022", k775.id, "paper-keynote-775-hrqol-ejc-2023", "paper-keynote-775-east-asia-jgo-2024"] },
    { id: "keynote-826", keyPapers: ["paper-keynote-826-nejm-2021", k826.id, subgroups.id] },
    { id: "keynote-a18", keyPapers: ["paper-keynote-a18-pfs-lancet-2024", "paper-keynote-a18-os-lancet-2024"] },
    { id: "interlace", keyPapers: ["paper-interlace-lancet-2024"] },
  ],
};
export default spike;
