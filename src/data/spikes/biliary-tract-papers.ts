import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// PubMed XML, Crossref and ClinicalTrials.gov checked 2026-12-11.
// The corrected ClarIDHy interval and HERIZON subgroup come from PMC full text.
const biliary = "biliary-tract-cancer";
const duct = "cholangiocarcinoma";
function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; nct: string; links?: PaperInput["links"];
}): PaperInput {
  return {
    ...p, kind: "paper", asOf: "2026-12-11",
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      { label: nct, url: `https://clinicaltrials.gov/study/${nct}` },
      ...p.links ?? [],
    ],
  };
}

const papers = [
  paper({
    id: "paper-keynote-966-longer-follow-up-2026",
    name: "Pembrolizumab plus gemcitabine and cisplatin for advanced biliary tract cancer: longer-term follow-up from the randomised, double-blind, placebo-controlled, phase 3 KEYNOTE-966 trial",
    authors: "Ueno M, Yoo C, Ren Z, et al.", journal: "EClinicalMedicine", year: 2026,
    doi: "10.1016/j.eclinm.2026.104213", pmid: "42898854", nct: "NCT04003636",
    paperType: "rct", studyRole: "updated-analysis", participants: 1069, trials: ["keynote-966"],
    cancers: [biliary, duct, "gallbladder"], drugs: ["pembrolizumab", "gemcitabine", "cisplatin"], related: ["paper-keynote-966-lancet-2023"],
    tldr: "The survival benefit of adding pembrolizumab to chemotherapy persisted with longer follow-up.",
    summary: "KEYNOTE-966 compared pembrolizumab with placebo alongside gemcitabine and cisplatin. At a median follow-up of 36.6 months, the hazard ratio for death was 0.86 (95% CI 0.75 to 0.98).",
    findings: ["Estimated survival at three years was 13% with pembrolizumab and 11% with placebo."],
    whatItMeans: "This follows the same people who took part in the original trial.",
    caveats: ["The trial had already met its primary endpoint. The update reports no new significance test."],
  }),
  paper({
    id: "paper-claridhy-pfs-2020",
    name: "Ivosidenib in IDH1-mutant, chemotherapy-refractory cholangiocarcinoma (ClarIDHy): a multicentre, randomised, double-blind, placebo-controlled, phase 3 study",
    authors: "Abou-Alfa GK, Macarulla T, Javle MM, et al.", journal: "The Lancet Oncology", year: 2020,
    doi: "10.1016/S1470-2045(20)30157-1", pmid: "32416072", nct: "NCT02989857",
    paperType: "rct", studyRole: "primary-report", participants: 185, trials: ["claridhy"],
    cancers: [duct], drugs: ["ivosidenib"], related: ["paper-claridhy-final-os-2021"],
    tldr: "Ivosidenib delayed growth of bile duct cancer with an IDH1 mutation after earlier treatment stopped working.",
    summary: "ClarIDHy compared ivosidenib with placebo in advanced cholangiocarcinoma. At the cutoff for the primary analysis, 185 people had entered the randomised comparison.",
    findings: ["Median progression-free survival was 2.7 months with ivosidenib and 1.4 months with placebo."],
    whatItMeans: "The primary outcome measured time alive without cancer growth.",
    caveats: ["People assigned to placebo could switch to ivosidenib after their cancer grew."],
  }),
  paper({
    id: "paper-claridhy-final-os-2021",
    name: "Final Overall Survival Efficacy Results of Ivosidenib for Patients With Advanced Cholangiocarcinoma With IDH1 Mutation: The Phase 3 Randomized Clinical ClarIDHy Trial",
    authors: "Zhu AX, Macarulla T, Javle MM, et al.", journal: "JAMA Oncology", year: 2021,
    doi: "10.1001/jamaoncol.2021.3836", pmid: "34554208", nct: "NCT02989857",
    paperType: "rct", studyRole: "updated-analysis", participants: 187, trials: ["claridhy"],
    cancers: [duct], drugs: ["ivosidenib"], related: ["paper-claridhy-pfs-2020"],
    links: [{ label: "Corrected article", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8461552/" },
      { label: "Correction to the crossover analysis", url: "https://pubmed.ncbi.nlm.nih.gov/42879142/" }],
    tldr: "The trial left uncertainty about whether ivosidenib extends life. Many people who started on placebo later took ivosidenib.",
    summary: "In the final ClarIDHy analysis, median survival was 10.3 months with ivosidenib and 7.5 months with placebo. The hazard ratio by original assignment was 0.79 (95% CI 0.56 to 1.12). Of 61 people assigned to placebo, 43 switched to ivosidenib.",
    findings: ["The corrected crossover model gave a hazard ratio of 0.49 (bootstrap 95% CI 0.25 to 1.24)."],
    whatItMeans: "Both intervals allow for no survival benefit.",
    caveats: ["The model assumes the same treatment effect whenever ivosidenib starts. The narrower interval in the original abstract comes from an additional analysis without bootstrapping."],
  }),
  paper({
    id: "paper-fight-202-final-2024", name: "An open-label study of pemigatinib in cholangiocarcinoma: final results from FIGHT-202",
    authors: "Vogel A, Sahai V, Hollebecque A, et al.", journal: "ESMO Open", year: 2024,
    doi: "10.1016/j.esmoop.2024.103488", pmid: "38838500", nct: "NCT02924376",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", participants: 147, trials: ["fight-202"],
    cancers: [duct], drugs: ["pemigatinib"], related: ["paper-fight-202-pemigatinib-lancet-oncol-2020"],
    tldr: "Some bile duct cancers with an FGFR2 fusion or rearrangement shrank during pemigatinib treatment.",
    summary: "In the final FIGHT-202 analysis, 108 people had an FGFR2 fusion or rearrangement. All had received earlier treatment. Independent reviewers assessed tumour response.",
    findings: ["The response rate in this group was 37.0% (95% CI 27.9 to 46.9)."],
    whatItMeans: "The response estimate applies to a specific gene change.",
    caveats: ["Everyone received pemigatinib. Without a comparison group, the study cannot show how much longer people lived because of treatment."],
  }),
  paper({
    id: "paper-herizon-btc-01-final-2026", name: "Zanidatamab in HER2-Positive Metastatic Biliary Tract Cancer: Final Results From HERIZON-BTC-01",
    authors: "Pant S, Fan J, Oh DY, et al.", journal: "JAMA Oncology", year: 2026,
    doi: "10.1001/jamaoncol.2025.4736", pmid: "41264278", nct: "NCT04466891",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", participants: 80, trials: ["herizon-btc-01"],
    cancers: [biliary, duct, "gallbladder"], drugs: ["zanidatamab"], related: ["paper-harding-lancet-oncol"],
    links: [{ label: "Full report and results by staining score", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12635922/" }],
    tldr: "About half of the people with the strongest HER2 staining had a confirmed response to zanidatamab.",
    summary: "HERIZON-BTC-01 followed people with previously treated biliary tract cancer with extra copies of the HER2 gene. The final report separated tumours by how strongly they stained for the HER2 protein.",
    findings: ["Among 62 people with IHC 3+ tumours, the confirmed response rate was 51.6% (95% CI 38.6 to 64.5)."],
    whatItMeans: "The staining score matters when interpreting the response rate.",
    caveats: ["This subgroup came from a single-arm trial. The study cannot establish a survival advantage over another treatment."],
  }),
];

const spike: Spike = {
  cancerId: biliary, patch: { keyPapers: papers.map(p => p.id) }, entities: papers,
  supplements: [
    { id: "keynote-966", keyPapers: ["paper-keynote-966-longer-follow-up-2026"] },
    { id: "topaz-1", keyPapers: ["paper-topaz-1-three-year-survival-j-hepatol-2025"] },
    { id: "claridhy", keyPapers: ["paper-claridhy-pfs-2020", "paper-claridhy-final-os-2021"] },
    { id: "fight-202", keyPapers: ["paper-fight-202-pemigatinib-lancet-oncol-2020", "paper-fight-202-final-2024"] },
    { id: "herizon-btc-01", keyPapers: ["paper-harding-lancet-oncol", "paper-herizon-btc-01-final-2026"] },
    { id: "paper-harding-lancet-oncol", trials: ["herizon-btc-01"] },
  ],
};
export default spike;
