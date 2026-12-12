import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

type Report = Omit<PaperInput, "kind" | "asOf" | "links" | "pubmedIndex" | "pmid" | "doi"> & {
  pmid: string;
  doi: string;
  registration: string;
  publicationTypes: string[];
  pmcid?: string;
};

function paper({ registration, publicationTypes, pmcid, ...report }: Report): PaperInput {
  return {
    kind: "paper",
    asOf: "2026-12-11",
    ...report,
    pubmedIndex: { pmid: report.pmid, doi: report.doi, registrations: [registration], publicationTypes, pmcid },
    links: [
      { label: report.journal, url: `https://doi.org/${report.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${report.pmid}/` },
      { label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${registration}` },
    ],
  };
}

const poseidonFiveYear = paper({
  id: "paper-poseidon-five-year-os-jto-2025",
  name: "Five-year overall survival outcomes from the POSEIDON trial",
  authors: "Peters S, Cho BC, Luft AV, et al.",
  journal: "Journal of Thoracic Oncology", year: 2025,
  pmid: "39243945", doi: "10.1016/j.jtho.2024.09.1381", registration: "NCT03164616",
  publicationTypes: ["Journal Article", "Randomized Controlled Trial", "Clinical Trial, Phase III", "Multicenter Study", "Research Support, Non-U.S. Gov't"],
  paperType: "rct", studyRole: "updated-analysis", participants: 1013,
  cancers: ["nsclc"], trials: ["nct03164616"], drugs: ["durvalumab", "tremelimumab"],
  tldr: "The survival benefit of adding tremelimumab and durvalumab to first-line chemotherapy persisted at longer follow-up in metastatic non-small-cell lung cancer.",
  summary: "The investigators followed people with first-line metastatic non-small-cell lung cancer who had been assigned to chemotherapy with both immunotherapy drugs, chemotherapy with durvalumab alone, or chemotherapy alone.",
  whatItMeans: "The longer follow-up shows that the survival difference persisted for the regimen with both immunotherapy drugs.",
  caveats: ["The abstract gives survival estimates by histology without a reported treatment-by-histology interaction test."],
});

const poseidonTmb = paper({
  id: "paper-poseidon-tumour-mutational-burden-esmo-open-2025",
  name: "Overall survival by tumour mutational burden in POSEIDON",
  authors: "Peters S, Oliner KS, L'Hernault A, et al.",
  journal: "ESMO Open", year: 2025,
  pmid: "40334315", doi: "10.1016/j.esmoop.2025.105058", registration: "NCT03164616",
  publicationTypes: ["Journal Article", "Randomized Controlled Trial", "Clinical Trial, Phase III"], pmcid: "PMC12167883",
  paperType: "rct", studyRole: "biomarker-substudy",
  cancers: ["nsclc"], trials: ["nct03164616"], drugs: ["durvalumab", "tremelimumab"],
  related: [poseidonFiveYear.id],
  tldr: "The survival benefit with the two immunotherapy drugs and chemotherapy appeared larger when tumours had a higher mutational burden.",
  summary: "The investigators studied whether the overall survival estimates differed according to blood and tissue tumour mutational burden.",
  whatItMeans: "These exploratory patterns leave open whether measuring mutational burden helps choose a regimen.",
  caveats: ["The abstract reports descriptive subgroup patterns without a treatment-by-biomarker interaction test."],
});

const cosmic313 = paper({
  id: "paper-cosmic-313-primary-nejm-2023",
  name: "Cabozantinib plus nivolumab and ipilimumab in renal-cell carcinoma",
  authors: "Choueiri TK, Powles T, Albiges L, et al.",
  journal: "New England Journal of Medicine", year: 2023,
  pmid: "37163623", doi: "10.1056/NEJMoa2212851", registration: "NCT03937219",
  publicationTypes: ["Clinical Trial, Phase III", "Journal Article", "Randomized Controlled Trial"], pmcid: "PMC10257898",
  paperType: "rct", studyRole: "primary-report", participants: 855,
  cancers: ["rcc"], trials: ["cosmic-313"], drugs: ["cabozantinib", "nivolumab", "ipilimumab"],
  tldr: "Adding cabozantinib to nivolumab and ipilimumab delayed progression and caused more severe side effects in advanced clear-cell kidney cancer.",
  summary: "The trial compared cabozantinib plus nivolumab and ipilimumab with placebo plus nivolumab and ipilimumab in previously untreated advanced clear-cell renal-cell cancer with intermediate or poor prognostic risk.",
  whatItMeans: "The progression finding came with more severe adverse events.",
  caveats: ["The primary progression analysis included only the first patients randomized. Overall survival follow-up was still ongoing at this cut."],
});

const ev303 = paper({
  id: "paper-ev-303-keynote-905-nejm-2026",
  name: "Perioperative enfortumab vedotin and pembrolizumab in bladder cancer",
  authors: "Vulsteke C, Adra N, Danchaivijitr P, et al.",
  journal: "New England Journal of Medicine", year: 2026,
  pmid: "41707170", doi: "10.1056/NEJMoa2511674", registration: "NCT03924895",
  publicationTypes: ["Journal Article", "Randomized Controlled Trial", "Clinical Trial, Phase III", "Multicenter Study"],
  paperType: "rct", studyRole: "primary-report", participants: 344,
  cancers: ["muscle-invasive-bladder-cancer"], trials: ["ev-303"], drugs: ["enfortumab-vedotin", "pembrolizumab"],
  tldr: "Enfortumab vedotin and pembrolizumab before and after bladder removal improved survival compared with surgery alone in people who could not take cisplatin or declined it.",
  summary: "The trial compared enfortumab vedotin and pembrolizumab before and after radical cystectomy with cystectomy alone in muscle-invasive bladder cancer.",
  whatItMeans: "The combination improved event-free and overall survival in the predominantly cisplatin-ineligible population studied.",
  caveats: ["The trial compared the drug combination plus surgery with surgery alone. It enrolled people ineligible for cisplatin and people who declined it."],
});

const spike: Spike = {
  cancerId: "nsclc",
  patch: {},
  entities: [poseidonFiveYear, poseidonTmb, cosmic313, ev303],
  supplements: [
    { id: "paper-pacific-nejm-2017", pmid: "28885881", studyRole: "primary-report" },
    { id: "pacific", keyPapers: ["paper-spigel-pacific-five-year-survival-jco-2022"] },
    { id: "nct03164616", keyPapers: [poseidonFiveYear.id, poseidonTmb.id] },
    { id: "cosmic-313", keyPapers: [cosmic313.id] },
    { id: "ev-303", keyPapers: [ev303.id] },
    { id: "paper-preopanc-2-neoadjuvant-folfirinox-vs-chemoradiotherapy-lancet-oncol-2025", trials: ["preopanc-2"], studyRole: "primary-report" },
    { id: "preopanc-2", keyPapers: ["paper-preopanc-2-neoadjuvant-folfirinox-vs-chemoradiotherapy-lancet-oncol-2025"] },
    { id: "paper-lu-laura-osimertinib-stage-iii-nejm-2024", studyRole: "primary-report" },
    { id: "paper-nct04025879-n-engl-j-med-2024", studyRole: "primary-report" },
    { id: "paper-flaura2-long-term-safety-lung-cancer-2026", studyRole: "secondary-analysis" },
  ],
};

export default spike;
