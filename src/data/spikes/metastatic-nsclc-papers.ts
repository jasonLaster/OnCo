import type { PaperInput } from "@/lib/schema";
import { LUNG, NSCLC, ct, doi, pubmed } from "./lung-evidence-shared";

// Europe PMC metadata and PubMed abstracts, checked 11 December 2026. The trial registry supplies
// eligibility and clocks. The source sentences are in paper-results-metastatic-nsclc-2026-12.json.
const paper = (x: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers"> & { pmid: string; doi: string; nct: string }): PaperInput => {
  const { nct, ...record } = x;
  return {
    ...record, kind: "paper", asOf: "2026-12-11", cancers: [LUNG, NSCLC], tags: ["lung-evidence", "reasoning-pilot"],
    links: [doi(x.doi, x.journal), pubmed(x.pmid), ct(nct)],
  };
};

export const metastaticNsclcPapers: PaperInput[] = [
  paper({
    id: "paper-flaura2-os-nejm-2026", name: "Survival with Osimertinib plus Chemotherapy in EGFR-Mutated Advanced NSCLC",
    journal: "N Engl J Med", year: 2026, authors: "Jänne PA, Planchard D, Kobayashi K, et al.",
    doi: "10.1056/nejmoa2510308", pmid: "41104938", nct: "NCT04035486",
    paperType: "rct", studyRole: "updated-analysis", trials: ["flaura2"], drugs: ["osimertinib", "pemetrexed", "cisplatin", "carboplatin"],
    tldr: "People who started chemotherapy alongside osimertinib had longer median survival and had more severe side effects.",
    summary: "FLAURA2 randomly assigned 557 people with untreated advanced lung cancer carrying an EGFR exon 19 deletion or L858R to osimertinib alone or with pemetrexed and a platinum drug. The planned final analysis found median overall survival of 47.5 months with the combination and 37.6 months with osimertinib alone.",
    findings: ["The hazard ratio for death was 0.77 (95% CI 0.61 to 0.96). Grade 3 or higher adverse events occurred in 70% versus 34%."],
    whatItMeans: "The improvement in time before progression was followed by a survival benefit.",
    caveats: ["Both groups received osimertinib. This trial cannot compare the combination with amivantamab plus lazertinib."],
  }),
  paper({
    id: "paper-mariposa-os-nejm-2025", name: "Overall Survival with Amivantamab-Lazertinib in EGFR-Mutated Advanced NSCLC",
    journal: "N Engl J Med", year: 2025, authors: "Yang JC, Lu S, Hayashi H, et al.",
    doi: "10.1056/nejmoa2503001", pmid: "40923797", nct: "NCT04487080",
    paperType: "rct", studyRole: "updated-analysis", trials: ["mariposa"], drugs: ["amivantamab", "lazertinib", "osimertinib"],
    tldr: "More people were alive at three years with amivantamab and lazertinib than with osimertinib alone.",
    summary: "MARIPOSA enrolled people with untreated locally advanced or metastatic lung cancer carrying an EGFR exon 19 deletion or L858R. The final survival comparison included 429 people assigned to the combination and 429 assigned to osimertinib. At three years, 60% and 51% were alive, respectively.",
    findings: ["The hazard ratio for death was 0.75 (95% CI 0.61 to 0.92). Grade 3 or higher adverse events occurred in 80% versus 52%."],
    whatItMeans: "Longer follow-up clarified the survival difference that was uncertain at the interim analysis.",
    caveats: ["The trial also had a lazertinib-only group, outside this comparison."],
  }),
  paper({
    id: "paper-alex-final-os-ann-oncol-2026", name: "Alectinib versus crizotinib in previously untreated ALK-positive advanced non-small cell lung cancer: final overall survival analysis of the phase III ALEX study",
    journal: "Ann Oncol", year: 2026, authors: "Peters S, Camidge R, Dziadziuszko R, et al.",
    doi: "10.1016/j.annonc.2025.09.018", pmid: "41110693", nct: "NCT02075840",
    paperType: "rct", studyRole: "updated-analysis", trials: ["alex"], drugs: ["alectinib", "crizotinib"],
    tldr: "The difference in overall survival between alectinib and crizotinib remained uncertain in the final ALEX analysis.",
    summary: "ALEX randomly assigned 303 people with untreated stage III or IV ALK-positive lung cancer. Median overall survival was 81.1 months with alectinib and 54.2 months with crizotinib. The primary endpoint, time alive without progression, had already been reported.",
    findings: ["The final hazard ratio for death was 0.78 (95% CI 0.56 to 1.08)."],
    whatItMeans: "The longer median survival with alectinib came with an interval for the hazard ratio that includes no difference.",
    caveats: ["Overall survival was a secondary endpoint. Median follow-up differed between groups."],
  }),
  paper({
    id: "paper-crown-5y-jco-2024", name: "Lorlatinib Versus Crizotinib in Patients With Advanced ALK-Positive Non-Small Cell Lung Cancer: 5-Year Outcomes From the Phase III CROWN Study",
    journal: "J Clin Oncol", year: 2024, authors: "Solomon BJ, Liu G, Felip E, et al.",
    doi: "10.1200/jco.24.00581", pmid: "38819031", nct: "NCT03052608",
    paperType: "rct", studyRole: "updated-analysis", trials: ["crown"], drugs: ["lorlatinib", "crizotinib"],
    tldr: "In CROWN, six in ten people taking lorlatinib were alive without progression at five years.",
    summary: "CROWN randomly assigned 296 people with previously untreated advanced ALK-positive lung cancer to lorlatinib or crizotinib. At five years, investigators estimated that 60% versus 8% were alive without progression.",
    findings: ["The hazard ratio for progression or death was 0.19 (95% CI 0.13 to 0.27)."],
    whatItMeans: "Long follow-up showed that the difference in disease control persisted.",
    caveats: ["The five-year analysis was post hoc and used investigator assessment. The primary report used blinded central review."],
  }),
  paper({
    id: "paper-crown-7y-ann-oncol-2026", name: "Lorlatinib versus crizotinib as first-line treatment for advanced ALK-positive non-small-cell lung cancer: 7-year update from the phase III CROWN study",
    journal: "Ann Oncol", year: 2026, authors: "Shaw AT, Solomon BJ, Felip E, et al.",
    doi: "10.1016/j.annonc.2026.05.692", pmid: "42217582", nct: "NCT03052608",
    paperType: "rct", studyRole: "updated-analysis", trials: ["crown"], drugs: ["lorlatinib", "crizotinib"],
    tldr: "At seven years, over half the people assigned to lorlatinib were alive without progression.",
    summary: "In this further analysis of the same 296 people in CROWN, investigators estimated seven-year progression-free survival at 55% with lorlatinib and 3% with crizotinib. The planned overall survival analysis still needed more events.",
    findings: ["The hazard ratio for progression or death was 0.19 (95% CI 0.13 to 0.26)."],
    whatItMeans: "The trial shows how long disease control lasted compared with crizotinib. It leaves the comparison with alectinib open.",
    caveats: ["This was a post hoc investigator analysis of the original randomized groups."],
  }),
  paper({
    id: "paper-keynote-189-5y-jco-2023", name: "Pembrolizumab Plus Pemetrexed and Platinum in Nonsquamous Non-Small-Cell Lung Cancer: 5-Year Outcomes From the Phase 3 KEYNOTE-189 Study",
    journal: "J Clin Oncol", year: 2023, authors: "Garassino MC, Gadgeel S, Speranza G, et al.",
    doi: "10.1200/jco.22.01989", pmid: "36809080", nct: "NCT02578680",
    paperType: "rct", studyRole: "updated-analysis", trials: ["keynote-024-189"], drugs: ["pembrolizumab", "pemetrexed", "carboplatin", "cisplatin"],
    tldr: "Adding pembrolizumab to chemotherapy improved five-year survival in metastatic non-squamous lung cancer.",
    summary: "KEYNOTE-189 randomly assigned 616 people with untreated metastatic non-squamous disease without EGFR or ALK alterations to pembrolizumab or placebo with pemetrexed and a platinum drug. Five-year overall survival was 19.4% with pembrolizumab and 11.3% with placebo.",
    findings: ["The hazard ratio for death was 0.60 (95% CI 0.50 to 0.72)."],
    whatItMeans: "The survival difference persisted with longer follow-up across PD-L1 levels.",
    caveats: ["Both groups received chemotherapy. KEYNOTE-024 studied a separate group selected for high PD-L1."],
  }),
  paper({
    id: "paper-checkmate-227-final-jto-2026", name: "Nivolumab Plus Ipilimumab as First-Line Treatment for Patients With Metastatic Non-Small Cell Lung Cancer: Final, 7.5-Year Outcomes From CheckMate 227",
    journal: "J Thorac Oncol", year: 2026, authors: "Reck M, Ciuleanu TE, Pluzanski A, et al.",
    doi: "10.1016/j.jtho.2026.106258", pmid: "43057628", nct: "NCT02477826",
    paperType: "rct", studyRole: "updated-analysis", trials: ["checkmate-227"], drugs: ["nivolumab", "ipilimumab"],
    tldr: "More people assigned to nivolumab plus ipilimumab were alive at seven years than those assigned to chemotherapy.",
    summary: "CheckMate 227 Part 1 enrolled people with stage IV or recurrent disease without sensitizing EGFR or ALK alterations. In the final analysis, seven-year survival with the two antibodies versus chemotherapy was 19% versus 10% for PD-L1 of at least 1% and 14% versus 4% for PD-L1 below 1%.",
    findings: ["The hazard ratios for death were 0.78 (95% CI 0.67 to 0.91) and 0.64 (95% CI 0.51 to 0.79), respectively."],
    whatItMeans: "The survival difference persisted in both PD-L1 groups.",
    caveats: ["The primary overall survival comparison was in the group with PD-L1 of at least 1%. The lower-expression group was analysed separately."],
  }),
  paper({
    id: "paper-checkmate-9la-final-esmo-open-2025", name: "Nivolumab plus ipilimumab with chemotherapy as first-line treatment of patients with metastatic non-small-cell lung cancer: final, 6-year outcomes from CheckMate 9LA",
    journal: "ESMO Open", year: 2025, authors: "Carbone DP, Ciuleanu TE, Cobo M, et al.",
    doi: "10.1016/j.esmoop.2025.105123", pmid: "40446626", nct: "NCT03215706",
    paperType: "rct", studyRole: "updated-analysis", trials: ["checkmate-9la"], drugs: ["nivolumab", "ipilimumab", "carboplatin", "cisplatin", "pemetrexed", "paclitaxel"],
    tldr: "The survival benefit of two immunotherapy drugs with a short course of chemotherapy was still visible at six years.",
    summary: "CheckMate 9LA compared nivolumab and ipilimumab plus two cycles of chemotherapy with four cycles of chemotherapy alone in untreated stage IV or recurrent disease without sensitizing EGFR or ALK alterations. The final analysis reported six-year survival of 16% versus 10%.",
    findings: ["The hazard ratio for death was 0.74 (95% CI 0.63 to 0.87)."],
    whatItMeans: "The trial compared complete treatment strategies and found a survival benefit across histologies.",
    caveats: ["There was no group receiving only the two antibodies."],
  }),
  paper({
    id: "paper-persee-ann-oncol-2026", name: "Pembrolizumab with or without platinum-based chemotherapy as first-line treatment in advanced NSCLC expressing PD-L1 ≥50%: the PERSEE randomized phase III trial (GFPC 01-2020)",
    journal: "Ann Oncol", year: 2026, authors: "Descourt R, Mogenet A, Consigny M, et al.",
    doi: "10.1016/j.annonc.2026.10.108", pmid: "42927854", nct: "NCT04547504",
    paperType: "rct", studyRole: "primary-report", trials: ["nct04547504"], drugs: ["pembrolizumab", "carboplatin", "cisplatin", "pemetrexed", "paclitaxel"],
    tldr: "For high PD-L1, adding chemotherapy to pembrolizumab delayed progression and caused more severe side effects.",
    summary: "PERSEE randomly assigned 321 people with PD-L1 on at least 50% of tumour cells and untreated stage IV or unresectable stage III disease to pembrolizumab with or without chemotherapy. Median time alive without progression was 16.1 months with the combination versus 6.9 months with pembrolizumab alone.",
    findings: ["The hazard ratio for progression or death was 0.56 (95% CI 0.43 to 0.74). Grade 3 or higher treatment-related events occurred in 54% versus 19%."],
    whatItMeans: "This trial directly tested the addition of chemotherapy. Overall survival remained uncertain (hazard ratio 0.77, 95% CI 0.56 to 1.05).",
    caveats: ["Chemotherapy depended on histology. The combined estimate covers both squamous and non-squamous disease."],
  }),
];
