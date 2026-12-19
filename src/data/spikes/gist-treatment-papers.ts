import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const cancers = ["gist"];

// The original trial record gives the five-year estimates. Keep them on the paper and show the update on the trial.
export const gistReadouts: Partial<Record<string, string>> = {
  ssgxviii: "At ten-year follow-up, the hazard ratio for recurrence or death was 0.66 and for death was 0.55 with three years versus one year of imatinib. Overall survival at ten years was 79.0% versus 65.3%.",
};

const ct = (nct: string) => ({ label: "ClinicalTrials.gov " + nct, url: "https://clinicaltrials.gov/study/" + nct });

function paper(p: Omit<PaperInput, "kind" | "asOf" | "links" | "cancers"> & { pmid: string; doi: string }, ...registrations: string[]): PaperInput {
  return {
    ...p, kind: "paper", asOf, cancers,
    links: [
      { label: p.journal, url: "https://doi.org/" + p.doi },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + p.pmid + "/" },
      ...registrations.map(ct),
    ],
  };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-gist-acosog-z9001", name: "ACOSOG Z9001: One year of imatinib after surgery",
    pmid: "19303137", doi: "10.1016/s0140-6736(09)60500-6", journal: "The Lancet", year: 2009, authors: "Dematteo RP, Ballman KV, Antonescu CR, et al.",
    paperType: "rct", studyRole: "primary-report", drugs: ["imatinib"], trials: ["acosog-z9001"],
    tldr: "A year of imatinib reduced the risk of recurrence compared with placebo after surgery.",
    summary: "The trial randomly assigned 713 people to imatinib or placebo. At one year, 98% and 83% respectively were alive without recurrence.",
    whatItMeans: "The trial included more than just the highest-risk tumours.",
    caveats: ["The study stopped enrolment early. People whose tumour came back on placebo could switch to imatinib."],
  }, "NCT00041197"),
  paper({
    id: "paper-gist-imadgist", name: "IMADGIST: Six versus three years of adjuvant imatinib",
    pmid: "39241959", doi: "10.1016/j.annonc.2024.08.2343", journal: "Annals of Oncology", year: 2024, authors: "Blay JY, Schiffler C, Bouché O, et al.",
    paperType: "rct", studyRole: "primary-report", drugs: ["imatinib"], trials: ["imadgist"],
    tldr: "Continuing imatinib for another three years improved disease-free survival compared with stopping.",
    summary: "After three years on imatinib, 136 people were randomly assigned to continue for three more years or stop. The hazard ratio for recurrence or death was 0.40.",
    whatItMeans: "This comparison begins at the decision to continue after three years.",
    caveats: ["Abstract only. The groups had similar survival at this report. The study included people who had already taken imatinib for three years."],
  }, "NCT02260505"),
  paper({
    id: "paper-gist-eortc-62005", name: "EORTC 62005: Imatinib dose and progression in metastatic disease",
    pmid: "15451219", doi: "10.1016/s0140-6736(04)17098-0", journal: "The Lancet", year: 2004, authors: "Verweij J, Casali PG, Zalcberg J, et al.",
    paperType: "rct", studyRole: "primary-report", drugs: ["imatinib"], trials: ["eortc-62005"],
    tldr: "The first report found longer progression-free survival with twice-daily imatinib than with the same amount once a day.",
    summary: "Among 946 patients assigned to imatinib 400 mg once or twice daily, the initial hazard ratio for progression or death was 0.82 for the higher dose.",
    whatItMeans: "The study did not show a difference in response rates.",
    caveats: ["Abstract only. More patients needed treatment breaks and dose reductions on the higher dose. The difference in tumour control narrowed over time. ClinicalTrials.gov lists the study status as unknown."],
  }, "NCT00685828"),
  paper({
    id: "paper-gist-swog-s0033", name: "SWOG S0033: Imatinib at two starting doses",
    pmid: "18235122", doi: "10.1200/jco.2007.13.4452", journal: "Journal of Clinical Oncology", year: 2008, authors: "Blanke CD, Rankin C, Demetri GD, et al.",
    paperType: "rct", studyRole: "primary-report", drugs: ["imatinib"], trials: ["swog-s0033"],
    tldr: "Starting on the higher dose of imatinib did not significantly improve survival.",
    summary: "Median progression-free survival was 18 months with 400 mg daily and 20 months with 400 mg twice daily. Median overall survival was 55 and 51 months respectively.",
    whatItMeans: "The overall comparison did not establish an advantage for the higher dose.",
    caveats: ["Abstract only. Patients taking the standard dose could switch to the higher dose if their cancer grew. Severe side effects were more common on the higher dose. ClinicalTrials.gov lists the study as terminated."],
  }, "NCT00009906"),
  paper({
    id: "paper-gist-ssgxviii-ten-year", name: "SSGXVIII/AIO: survival ten years after adjuvant imatinib for high-risk disease",
    pmid: "32469385", doi: "10.1001/jamaoncol.2020.2091", journal: "JAMA Oncology", year: 2020, authors: "Joensuu H, Eriksson M, Sundby Hall K, et al.",
    paperType: "rct", studyRole: "updated-analysis", drugs: ["imatinib"], trials: ["ssgxviii"],
    tldr: "More people were alive at ten years after three years of imatinib than after one year.",
    summary: "The follow-up included 397 people after surgery for a tumour at high risk of recurrence. At ten years, 79.0% were alive in the three-year group and 65.3% in the one-year group.",
    whatItMeans: "The survival difference persisted at longer follow-up.",
    caveats: ["These are averages across the trial. Sensitivity to imatinib depends on the tumour mutation."],
  }, "NCT00116935"),
  paper({
    id: "paper-gist-metagist", name: "MetaGIST: starting doses of imatinib by mutation",
    pmid: "20124181", doi: "10.1200/jco.2009.24.2099", journal: "Journal of Clinical Oncology", year: 2010, authors: "Gastrointestinal Stromal Tumor Meta-Analysis Group (MetaGIST).",
    paperType: "meta-analysis", studyRole: "pooled-analysis", drugs: ["imatinib"], trials: ["eortc-62005", "swog-s0033"],
    tldr: "The higher dose delayed progression mainly in people whose tumours had a particular change in the KIT gene.",
    summary: "The analysis pooled 1,640 participants from two dose trials. Mutation data were available for 772. The benefit for progression-free survival was concentrated in the group with KIT exon 9 mutations.",
    whatItMeans: "Overall survival was similar across doses.",
    caveats: ["The mutation finding was stronger in the European and Australasian trial. The pooled analysis reuses both trials."],
  }, "NCT00685828", "NCT00009906"),
  paper({
    id: "paper-gist-navigator-follow-up", name: "NAVIGATOR: longer follow-up of avapritinib in PDGFRA D842V disease",
    pmid: "33465704", doi: "10.1016/j.ejca.2020.12.008", journal: "European Journal of Cancer", year: 2021, authors: "Jones RL, Serrano C, von Mehren M, et al.",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", drugs: ["avapritinib"], trials: ["navigator"],
    tldr: "Most people with this tumour mutation responded to avapritinib. The study had no comparison group.",
    summary: "Among 56 people with the PDGFRA D842V mutation, 51 had an objective response. Changes in thinking or memory and bleeding inside the skull were recorded.",
    whatItMeans: "The report separates these patients from the wider safety population.",
    caveats: ["Only eleven had never taken a kinase inhibitor."],
  }, "NCT02508532"),
  paper({
    id: "paper-gist-voyager", name: "VOYAGER: avapritinib versus regorafenib after earlier treatment",
    pmid: "34343033", doi: "10.1200/jco.21.00217", journal: "Journal of Clinical Oncology", year: 2021, authors: "Kang YK, George S, Jones RL, et al.",
    paperType: "rct", studyRole: "primary-report", drugs: ["avapritinib", "regorafenib"], trials: ["voyager"],
    tldr: "Avapritinib did not delay progression more than regorafenib in a trial open to people with different mutations.",
    summary: "The trial randomly assigned 476 people with advanced disease. Median progression-free survival was 4.2 months on avapritinib and 5.6 months on regorafenib.",
    whatItMeans: "The main comparison did not show superiority.",
    caveats: ["Overall survival data were immature and patients could switch from regorafenib to avapritinib."],
  }, "NCT03465722"),
  paper({
    id: "paper-gist-sunitinib-follow-up", name: "Sunitinib after imatinib failure: final analysis with crossover",
    pmid: "22661587", doi: "10.1158/1078-0432.ccr-11-3005", journal: "Clinical Cancer Research", year: 2012, authors: "Demetri GD, Garrett CR, Schöffski P, et al.",
    paperType: "rct", studyRole: "updated-analysis", drugs: ["sunitinib"], trials: ["gist-sunitinib"],
    tldr: "Sunitinib delayed progression. Most people who started on placebo later took sunitinib.",
    summary: "The final analysis included 361 people. Median time to progression was 26.6 weeks with sunitinib and 6.4 weeks with placebo. Of 118 people assigned placebo, 103 crossed over.",
    whatItMeans: "The survival comparison by original assignment did not show a clear difference.",
    caveats: ["The estimate of what would have happened without crossover depends on a model."],
  }, "NCT00075218"),
  paper({
    id: "paper-gist-intrigue-ctdna", name: "INTRIGUE: resistance mutations in circulating tumour DNA",
    pmid: "38182785", doi: "10.1038/s41591-023-02734-5", journal: "Nature Medicine", year: 2024, authors: "Heinrich MC, Jones RL, George S, et al.",
    paperType: "rct", studyRole: "biomarker-substudy", drugs: ["ripretinib", "sunitinib"], trials: ["nct03673501"],
    tldr: "The drug that delayed progression longer differed between two small groups defined by blood tests.",
    summary: "In patients with KIT exon 11 mutations, the exploratory analysis favoured ripretinib with additional mutations confined to exons 17 or 18 and sunitinib with additional mutations confined to exons 13 or 14.",
    whatItMeans: "The pattern is a hypothesis for a trial that selects people by mutation.",
    caveats: ["Only some participants had detectable KIT mutations in their blood. The overall trial did not establish superiority."],
  }, "NCT03673501"),
  paper({
    id: "paper-gist-intrigue-survival", name: "INTRIGUE: final overall survival after imatinib",
    pmid: "40408605", doi: "10.1200/jco-24-02818", journal: "Journal of Clinical Oncology", year: 2025, authors: "Heinrich MC, Blay JY, Gelderblom H, et al.",
    paperType: "rct", studyRole: "updated-analysis", drugs: ["ripretinib", "sunitinib"], trials: ["nct03673501"],
    tldr: "Overall survival was similar with ripretinib and sunitinib after imatinib.",
    summary: "At the planned final analysis, 211 people had died. Median overall survival was 35.5 months with ripretinib and 31.5 months with sunitinib.",
    whatItMeans: "The estimate remained compatible with no difference.",
    caveats: ["Overall survival was a secondary end point. The primary comparison had not shown superiority."],
  }, "NCT03673501"),
];

const trials: TrialInput[] = [
  {
    id: "acosog-z9001", kind: "trial", name: "ACOSOG Z9001", asOf, cancers, nct: "NCT00041197", phase: "3", status: "completed", yearReported: 2009,
    sponsor: "National Cancer Institute (NCI)", enrolled: 732, setting: "After complete removal of a primary gastrointestinal stromal tumour at least three centimetres across that stained for KIT",
    tldr: "A year of imatinib reduced the risk of recurrence compared with placebo after surgery.",
    summary: "ACOSOG Z9001 (NCT00041197) studied imatinib in gastrointestinal stromal tumour. A year of imatinib reduced the risk of recurrence compared with placebo after surgery. The study stopped enrolment early. People whose tumour came back on placebo could switch to imatinib.",
    result: "A year of imatinib reduced the risk of recurrence compared with placebo after surgery.",
    drugs: ["imatinib"], technologies: ["kinase-inhibitors"], links: [ct("NCT00041197")],
    keyPapers: ["paper-gist-acosog-z9001"],
  },
  {
    id: "imadgist", kind: "trial", name: "IMADGIST", asOf, cancers, nct: "NCT02260505", phase: "3", status: "completed", yearReported: 2024,
    sponsor: "Centre Leon Berard", enrolled: 136, setting: "After three years of adjuvant imatinib for localised gastrointestinal stromal tumour at high risk of recurrence",
    tldr: "Continuing imatinib for another three years improved disease-free survival compared with stopping.",
    summary: "IMADGIST (NCT02260505) studied imatinib in gastrointestinal stromal tumour. Continuing imatinib for another three years improved disease-free survival compared with stopping. The groups had similar survival at this report. The study included people who had already taken imatinib for three years.",
    result: "Continuing imatinib for another three years improved disease-free survival compared with stopping.",
    drugs: ["imatinib"], technologies: ["kinase-inhibitors"], links: [ct("NCT02260505")],
    keyPapers: ["paper-gist-imadgist"],
  },
  {
    id: "b2222", kind: "trial", name: "B2222", asOf, cancers, nct: "NCT00237185", phase: "2", status: "completed", yearReported: 2002,
    sponsor: "Novartis Pharmaceuticals", enrolled: 148, setting: "Unresectable or metastatic gastrointestinal stromal tumour",
    tldr: "More than half of patients had a partial response to imatinib.",
    summary: "B2222 (NCT00237185) studied imatinib in gastrointestinal stromal tumour. More than half of patients had a partial response to imatinib. The trial compared two doses of imatinib. Everyone received the drug.",
    result: "More than half of patients had a partial response to imatinib.",
    drugs: ["imatinib"], technologies: ["kinase-inhibitors"], links: [ct("NCT00237185")],
    keyPapers: ["paper-demetri-imatinib-gist-nejm-2002"],
  },
  {
    id: "eortc-62005", kind: "trial", name: "EORTC 62005", asOf, cancers, nct: "NCT00685828", phase: "3", status: "positive", yearReported: 2004,
    sponsor: "European Organisation for Research and Treatment of Cancer - EORTC", enrolled: 946, setting: "Metastatic gastrointestinal stromal tumour",
    tldr: "The first report found longer progression-free survival with twice-daily imatinib than with the same amount once a day.",
    summary: "EORTC 62005 (NCT00685828) studied imatinib in gastrointestinal stromal tumour. The first report found longer progression-free survival with twice-daily imatinib than with the same amount once a day. More patients needed treatment breaks and dose reductions on the higher dose. The difference in tumour control narrowed over time. ClinicalTrials.gov lists the study status as unknown.",
    result: "The first report found longer progression-free survival with twice-daily imatinib than with the same amount once a day.",
    drugs: ["imatinib"], technologies: ["kinase-inhibitors"], links: [ct("NCT00685828")],
    keyPapers: ["paper-gist-eortc-62005", "paper-gist-metagist"],
  },
  {
    id: "swog-s0033", kind: "trial", name: "SWOG S0033", asOf, cancers, nct: "NCT00009906", phase: "3", status: "negative", yearReported: 2008,
    sponsor: "National Cancer Institute (NCI)", enrolled: 748, setting: "Metastatic or unresectable gastrointestinal stromal tumour",
    tldr: "Starting on the higher dose of imatinib did not significantly improve survival.",
    summary: "SWOG S0033 (NCT00009906) studied imatinib in gastrointestinal stromal tumour. Starting on the higher dose of imatinib did not significantly improve survival. Patients taking the standard dose could switch to the higher dose if their cancer grew. Severe side effects were more common on the higher dose. ClinicalTrials.gov lists the study as terminated.",
    result: "Starting on the higher dose of imatinib did not significantly improve survival.",
    drugs: ["imatinib"], technologies: ["kinase-inhibitors"], links: [ct("NCT00009906")],
    keyPapers: ["paper-gist-swog-s0033", "paper-gist-metagist"],
  },
  {
    id: "gist-sunitinib", kind: "trial", name: "Sunitinib after imatinib in advanced GIST", asOf, cancers, nct: "NCT00075218", phase: "3", status: "completed", yearReported: 2006,
    sponsor: "Pfizer", enrolled: 361, setting: "Gastrointestinal stromal tumour resistant to imatinib or in people who could not tolerate it",
    tldr: "Sunitinib delayed tumour growth compared with placebo after imatinib.",
    summary: "Sunitinib after imatinib in advanced GIST (NCT00075218) studied sunitinib in gastrointestinal stromal tumour. Sunitinib delayed tumour growth compared with placebo after imatinib. The trial was unblinded early. Most people assigned placebo later received sunitinib, making the survival comparison hard to interpret.",
    result: "Sunitinib delayed tumour growth compared with placebo after imatinib.",
    drugs: ["sunitinib"], technologies: ["kinase-inhibitors"], links: [ct("NCT00075218")],
    keyPapers: ["paper-demetri-sunitinib-gist-lancet-2006", "paper-gist-sunitinib-follow-up"],
  },
];

const spike: Spike = {
  cancerId: "gist", patch: {}, entities: [...papers, ...trials],
  supplements: [
    { id: "nct05208047", drugs: ["bezuclastinib", "sunitinib"], links: [
      { label: "FDA report of PEAK efficacy and safety after imatinib", url: "https://www.fda.gov/drugs/cancer-approvals/fda-approves-bezuclastinib-combination-sunitinib-advanced-gastrointestinal-stromal-tumors" },
    ] },
    { id: "paper-ssg-xviii-adjuvant-imatinib-joensuu-jama-2012", trials: ["ssgxviii"], studyRole: "primary-report" },
    { id: "paper-demetri-imatinib-gist-nejm-2002", trials: ["b2222"], studyRole: "primary-report" },
    { id: "paper-navigator-avapritinib-heinrich-lancet-oncol-2020", trials: ["navigator"], studyRole: "primary-report" },
    { id: "paper-intrigue-ripretinib-vs-sunitinib-jco-2022", trials: ["nct03673501"], studyRole: "primary-report" },
    { id: "paper-invictus-ripretinib-lancet-oncol-2020", trials: ["invictus"], studyRole: "primary-report" },
    { id: "paper-grid-regorafenib-gist-lancet-2013", trials: ["grid"], studyRole: "primary-report" },
    { id: "paper-demetri-sunitinib-gist-lancet-2006", trials: ["gist-sunitinib"], studyRole: "primary-report" },
    { id: "ssgxviii", links: [{ label: "Ten-year follow-up", url: "https://pubmed.ncbi.nlm.nih.gov/32469385/" }], keyPapers: ["paper-ssg-xviii-adjuvant-imatinib-joensuu-jama-2012", "paper-gist-ssgxviii-ten-year", "paper-ssgxviii-ruptured-gist-joensuu-bjc-2024"] },
    { id: "navigator", keyPapers: ["paper-navigator-avapritinib-heinrich-lancet-oncol-2020", "paper-gist-navigator-follow-up"] },
    { id: "voyager", keyPapers: ["paper-gist-voyager"] },
    { id: "nct03673501", keyPapers: ["paper-intrigue-ripretinib-vs-sunitinib-jco-2022", "paper-gist-intrigue-ctdna", "paper-gist-intrigue-survival"] },
    { id: "grid", keyPapers: ["paper-grid-regorafenib-gist-lancet-2013"] },
    { id: "invictus", keyPapers: ["paper-invictus-ripretinib-lancet-oncol-2020"] },
  ],
};

export default spike;
