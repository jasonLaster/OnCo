import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// Nasopharyngeal carcinoma papers and trials for src/data/reasoning/nasopharyngeal-carcinoma. PubMed abstracts and
// registry records read on 2026-12-12. Only records the corpus did not already hold are added; the Intergroup 0099,
// GEM2012 induction, GEM20110714, JUPITER-02, CAPTAIN-1st and CONTINUUM publications it already held are linked.
const asOf = "2026-12-12";
const LA = ["nasopharyngeal", "locoregionally-advanced-nasopharyngeal-carcinoma"];
const RM = ["nasopharyngeal", "recurrent-metastatic-nasopharyngeal-carcinoma"];
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });
const doiLink = (label: string, doi: string) => ({ label, url: `https://doi.org/${doi}` });

function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; nct?: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf,
    links: [
      doiLink(p.journal, p.doi),
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      ...(nct ? [ct(nct)] : []),
    ],
  };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-gemcitabine-cisplatin-induction-final-survival-npc-jco-2022", name: "Induction gemcitabine and cisplatin in nasopharyngeal carcinoma: final survival analysis",
    pmid: "35709465", doi: "10.1200/JCO.22.00327", journal: "Journal of Clinical Oncology", year: 2022, authors: "Zhang Y, Chen L, Hu GQ, et al.", nct: "NCT01872962",
    paperType: "rct", studyRole: "updated-analysis", cancers: LA, drugs: ["gemcitabine", "cisplatin"], trials: ["gem2012-npc"],
    tldr: "Five years on, more people who had chemotherapy before radiotherapy were alive, without more serious late side effects.",
    summary: "In 480 people, induction gemcitabine and cisplatin before chemoradiotherapy was compared with chemoradiotherapy alone. At a median follow-up of 69.8 months, five-year overall survival was 87.9% against 78.8% (hazard ratio 0.51). Late toxicity of grade 3 or higher was 11.3% against 11.4%.",
    whatItMeans: "The gain in survival held with longer follow-up.",
    caveats: ["Trial run in China.", "The finding about people with little Epstein-Barr virus DNA is a subgroup observation."],
  }),
  paper({
    id: "paper-dipper-adjuvant-camrelizumab-npc-jama-2025", name: "DIPPER: camrelizumab after chemoradiotherapy for nasopharyngeal carcinoma",
    pmid: "40079940", doi: "10.1001/jama.2025.1132", journal: "JAMA", year: 2025, authors: "Liang YL, Liu X, Shen LF, et al.", nct: "NCT03427827",
    paperType: "rct", studyRole: "primary-report", cancers: LA, drugs: ["camrelizumab"], trials: ["dipper"],
    tldr: "A year of camrelizumab after radiotherapy kept more people free of relapse three years later.",
    summary: "450 people who had finished induction chemotherapy and chemoradiotherapy were assigned to camrelizumab or observation. Three-year event-free survival was 86.9% against 77.3% (hazard ratio 0.56). Adverse events of grade 3 or 4 were reported in 11.2% and 3.2%.",
    whatItMeans: "Fewer relapses were seen. The report's summary gives no survival result.",
    caveats: ["Open-label.", "Run at 11 centres in China."],
  }),
  paper({
    id: "paper-gem20110714-final-survival-npc-jco-2021", name: "GEM20110714: final survival analysis of gemcitabine-cisplatin against fluorouracil-cisplatin",
    pmid: "34379443", doi: "10.1200/JCO.21.00396", journal: "Journal of Clinical Oncology", year: 2021, authors: "Hong S, Zhang Y, Yu G, et al.", nct: "NCT01528618",
    paperType: "rct", studyRole: "updated-analysis", cancers: RM, drugs: ["gemcitabine", "cisplatin", "fluorouracil"], trials: ["gem20110714"],
    tldr: "People given gemcitabine with cisplatin lived longer than people given the older cisplatin combination.",
    summary: "362 people with recurrent or metastatic disease were assigned to one of two cisplatin combinations. Median overall survival was 22.1 months with gemcitabine against 18.6 months with fluorouracil (hazard ratio 0.72).",
    whatItMeans: "This is why gemcitabine with cisplatin became the chemotherapy that newer drugs are added to.",
    caveats: ["Trial run in China.", "About half of each group had further treatment after the study."],
  }),
  paper({
    id: "paper-captain-1st-five-year-survival-npc-jama-oncol-2026", name: "CAPTAIN-1st: five-year survival with camrelizumab and chemotherapy",
    pmid: "41609753", doi: "10.1001/jamaoncol.2025.6245", journal: "JAMA Oncology", year: 2026, authors: "Huang Y, Sun D, Zhou H, et al.", nct: "NCT03707509",
    paperType: "rct", studyRole: "updated-analysis", cancers: RM, drugs: ["camrelizumab", "gemcitabine", "cisplatin"], trials: ["captain-1st"],
    tldr: "Five years on, more people who had camrelizumab added to chemotherapy were alive.",
    summary: "Secondary analysis of 263 people. Median overall survival was 34.5 months with camrelizumab against 26.6 months with placebo (hazard ratio 0.74, 95% CI 0.55 to 0.99). Five-year survival was 37.8% against 24.2%.",
    whatItMeans: "The delay in progression seen earlier came with longer survival in this trial.",
    caveats: ["The interval for the survival difference comes close to no effect.", "The groups differed in age.", "Trial run in China."],
  }),
  paper({
    id: "paper-rationale-309-tislelizumab-npc-cancer-cell-2023", name: "RATIONALE-309: tislelizumab with chemotherapy for recurrent or metastatic nasopharyngeal carcinoma",
    pmid: "37207654", doi: "10.1016/j.ccell.2023.04.014", journal: "Cancer Cell", year: 2023, authors: "Yang Y, Pan J, Wang H, et al.", nct: "NCT03924986",
    paperType: "rct", studyRole: "primary-report", cancers: RM, drugs: ["tislelizumab"], trials: ["rationale-309"],
    tldr: "Adding tislelizumab to chemotherapy delayed the cancer growing.",
    summary: "263 people with no earlier chemotherapy for recurrent or metastatic disease were assigned to tislelizumab or placebo with chemotherapy. At the interim analysis the hazard ratio for progression or death was 0.52.",
    whatItMeans: "A third PD-1 antibody showed a similar delay in progression.",
    caveats: ["Interim analysis; a three-year report followed."],
  }),
  paper({
    id: "paper-rationale-309-three-year-npc-jama-oncol-2026", name: "RATIONALE-309: three-year follow-up of tislelizumab with chemotherapy",
    pmid: "41746630", doi: "10.1001/jamaoncol.2026.0020", journal: "JAMA Oncology", year: 2026, authors: "Yang Y, Yen CJ, Pan J, et al.", nct: "NCT03924986",
    paperType: "rct", studyRole: "updated-analysis", cancers: RM, drugs: ["tislelizumab", "gemcitabine", "cisplatin"], trials: ["rationale-309"],
    tldr: "After three years the delay in progression remained. Survival looked longer, but that difference could still be chance.",
    summary: "Median progression-free survival was 9.6 months with tislelizumab against 7.4 months with placebo (hazard ratio 0.53). Median overall survival was 45.3 against 31.8 months (hazard ratio 0.73, 95% CI 0.51 to 1.05).",
    whatItMeans: "The survival comparison is affected by people on placebo being allowed to move to tislelizumab.",
    caveats: ["The interval for overall survival includes no difference.", "Crossover was allowed."],
  }),
  paper({
    id: "paper-keynote-122-pembrolizumab-npc-ann-oncol-2023", name: "KEYNOTE-122: pembrolizumab against chemotherapy after platinum in nasopharyngeal carcinoma",
    pmid: "36535566", doi: "10.1016/j.annonc.2022.12.007", journal: "Annals of Oncology", year: 2023, authors: "Chan ATC, Lee VHF, Hong RL, et al.", nct: "NCT02611960",
    paperType: "rct", studyRole: "primary-report", cancers: RM, drugs: ["pembrolizumab", "capecitabine", "gemcitabine", "docetaxel"], trials: ["keynote-122"],
    tldr: "Pembrolizumab did not help people live longer than chemotherapy, though serious side effects were fewer.",
    summary: "233 people previously treated with platinum were assigned to pembrolizumab or to capecitabine, gemcitabine or docetaxel. Median overall survival was 17.2 against 15.3 months (hazard ratio 0.90, P = 0.2262). Treatment-related adverse events of grade 3 to 5 occurred in 10.3% and 43.8%.",
    whatItMeans: "Activity in a single group does not show a survival gain; this randomised trial did not find one.",
    caveats: ["Open-label."],
  }),
  paper({
    id: "paper-polaris-02-toripalimab-npc-jco-2021", name: "POLARIS-02: toripalimab for previously treated nasopharyngeal carcinoma",
    pmid: "33492986", doi: "10.1200/JCO.20.02712", journal: "Journal of Clinical Oncology", year: 2021, authors: "Wang FH, Wei XL, Feng J, et al.", nct: "NCT02915432",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: RM, drugs: ["toripalimab"], trials: ["polaris-02"],
    tldr: "About one person in five had their cancer shrink on toripalimab alone. There was no comparison group.",
    summary: "190 people whose disease had not responded to standard chemotherapy received toripalimab. The response rate was 20.5%, median progression-free survival 1.9 months and median overall survival 17.4 months.",
    whatItMeans: "The drug is active in some people. A single group cannot show how it compares with chemotherapy.",
    caveats: ["No comparison group."],
  }),
];

type Trial = Omit<TrialInput, "kind" | "asOf" | "links"> & { doi: string; journal: string };

function trial({ doi, journal, ...t }: Trial): TrialInput {
  return { ...t, kind: "trial", asOf, links: [...(t.nct ? [ct(t.nct)] : []), doiLink(journal, doi)] };
}

const trials: TrialInput[] = [
  trial({
    id: "intergroup-0099", name: "Intergroup 0099", phase: "3", status: "positive", yearReported: 1998, sponsor: "SWOG, with RTOG and ECOG",
    setting: "Advanced nasopharyngeal cancer: radiotherapy with or without cisplatin, then cisplatin with fluorouracil",
    tldr: "Adding chemotherapy to radiotherapy helped more people live three years without the cancer getting worse.",
    summary: "A randomised trial of radiotherapy alone against radiotherapy with cisplatin followed by cisplatin and fluorouracil. Of 193 people registered, 147 were eligible for the main analysis.",
    result: "Three-year progression-free survival 69% against 24%; three-year survival 78% against 47%.",
    drugs: ["cisplatin", "fluorouracil"], cancers: LA, keyPapers: ["paper-intergroup-0099-chemoradiotherapy-nasopharyngeal-jco-1998"],
    journal: "J Clin Oncol 1998", doi: "10.1200/JCO.1998.16.4.1310",
  }),
  trial({
    id: "gem2012-npc", name: "Induction gemcitabine-cisplatin trial (NCT01872962)", nct: "NCT01872962", phase: "3", status: "positive", yearReported: 2019, sponsor: "Sun Yat-sen University", enrolled: 480,
    setting: "Locoregionally advanced nasopharyngeal carcinoma: induction gemcitabine and cisplatin before chemoradiotherapy, or chemoradiotherapy alone",
    tldr: "Chemotherapy before radiotherapy lowered the chance of the cancer returning and helped more people stay alive.",
    summary: "480 people in China were randomised. Recurrence-free survival at three years was 85.3% with induction against 76.5% without; the final analysis found five-year overall survival of 87.9% against 78.8%.",
    result: "Five-year overall survival 87.9% against 78.8% (hazard ratio 0.51).",
    drugs: ["gemcitabine", "cisplatin"], cancers: LA, institutions: ["sysucc"],
    keyPapers: ["paper-zhang-gemcitabine-cisplatin-induction-nasopharyngeal-nejm-2019", "paper-gemcitabine-cisplatin-induction-final-survival-npc-jco-2022"],
    journal: "NEJM 2019", doi: "10.1056/NEJMoa1905287",
  }),
  trial({
    id: "dipper", name: "DIPPER", nct: "NCT03427827", phase: "3", status: "positive", yearReported: 2025, sponsor: "Sun Yat-sen University", enrolled: 450,
    setting: "High-risk locoregionally advanced nasopharyngeal carcinoma after induction and chemoradiotherapy: camrelizumab or observation",
    tldr: "Camrelizumab after radiotherapy kept more people free of relapse.",
    summary: "450 people at 11 centres in China were randomised after finishing chemoradiotherapy. The primary end point was event-free survival.",
    result: "Three-year event-free survival 86.9% against 77.3% (hazard ratio 0.56).",
    drugs: ["camrelizumab"], cancers: LA, companies: ["hengrui"], institutions: ["sysucc"], keyPapers: ["paper-dipper-adjuvant-camrelizumab-npc-jama-2025", "paper-continuum-dipper-metabolic-subtypes-huang-jco-2026"],
    journal: "JAMA 2025", doi: "10.1001/jama.2025.1132",
  }),
  trial({
    id: "gem20110714", name: "GEM20110714", nct: "NCT01528618", phase: "3", status: "positive", yearReported: 2016, sponsor: "Sun Yat-sen University", enrolled: 362,
    setting: "Recurrent or metastatic nasopharyngeal carcinoma, first treatment: gemcitabine with cisplatin or fluorouracil with cisplatin",
    tldr: "Gemcitabine with cisplatin worked better than the older cisplatin combination and became the usual first chemotherapy.",
    summary: "362 people at 22 hospitals in China were randomised. Median progression-free survival was 7.0 against 5.6 months, and the final analysis found median overall survival of 22.1 against 18.6 months.",
    result: "Progression-free survival hazard ratio 0.55; final overall survival hazard ratio 0.72.",
    drugs: ["gemcitabine", "cisplatin", "fluorouracil"], cancers: RM, institutions: ["sysucc"],
    keyPapers: ["paper-zhang-gemcitabine-cisplatin-vs-fluorouracil-cisplatin-rm-npc-lancet-2016", "paper-gem20110714-final-survival-npc-jco-2021"],
    journal: "Lancet 2016", doi: "10.1016/S0140-6736(16)31388-5",
  }),
  trial({
    id: "rationale-309", name: "RATIONALE-309", nct: "NCT03924986", phase: "3", status: "positive", yearReported: 2023, sponsor: "BeiGene", enrolled: 263,
    setting: "Untreated recurrent or metastatic nasopharyngeal carcinoma: tislelizumab or placebo with gemcitabine and cisplatin",
    tldr: "Tislelizumab added to chemotherapy delayed the cancer growing.",
    summary: "263 people were randomised. At three years, median progression-free survival was 9.6 against 7.4 months; the overall survival interval included no difference.",
    result: "Progression-free survival hazard ratio 0.53; overall survival hazard ratio 0.73 (95% CI 0.51 to 1.05).",
    drugs: ["tislelizumab", "gemcitabine", "cisplatin"], cancers: RM, companies: ["beone"],
    keyPapers: ["paper-rationale-309-tislelizumab-npc-cancer-cell-2023", "paper-rationale-309-three-year-npc-jama-oncol-2026"],
    journal: "Cancer Cell 2023", doi: "10.1016/j.ccell.2023.04.014",
  }),
  trial({
    id: "keynote-122", name: "KEYNOTE-122", nct: "NCT02611960", phase: "3", status: "negative", yearReported: 2023, sponsor: "Merck Sharp & Dohme", enrolled: 233, tags: ["failure"],
    setting: "Platinum-pretreated recurrent or metastatic nasopharyngeal carcinoma: pembrolizumab or capecitabine, gemcitabine or docetaxel",
    tldr: "Pembrolizumab did not help people live longer than chemotherapy.",
    summary: "233 people were randomised. The primary end point, overall survival, was not met.",
    result: "Overall survival hazard ratio 0.90 (95% CI 0.67 to 1.19).",
    drugs: ["pembrolizumab", "capecitabine", "gemcitabine", "docetaxel"], cancers: RM, companies: ["merck"], keyPapers: ["paper-keynote-122-pembrolizumab-npc-ann-oncol-2023", "paper-keynote-122-ebv-dna"],
    journal: "Annals of Oncology 2023", doi: "10.1016/j.annonc.2022.12.007",
  }),
  trial({
    id: "polaris-02", name: "POLARIS-02 (nasopharyngeal cohort)", nct: "NCT02915432", phase: "2", status: "positive", yearReported: 2021, sponsor: "Shanghai Junshi Bioscience", enrolled: 190,
    setting: "Recurrent or metastatic nasopharyngeal carcinoma refractory to standard chemotherapy: toripalimab alone, single group",
    tldr: "Toripalimab alone shrank the cancer in about one person in five.",
    summary: "A single-group study of 190 people with nasopharyngeal carcinoma, part of a larger study of toripalimab in several cancers.",
    result: "Objective response rate 20.5%, with no comparison group.",
    drugs: ["toripalimab"], cancers: RM, companies: ["junshi"], keyPapers: ["paper-polaris-02-toripalimab-npc-jco-2021"],
    journal: "J Clin Oncol 2021", doi: "10.1200/JCO.20.02712",
  }),
];

const spike: Spike = {
  cancerId: "nasopharyngeal", patch: {}, entities: [...papers, ...trials],
  supplements: [
    { id: "paper-intergroup-0099-chemoradiotherapy-nasopharyngeal-jco-1998", trials: ["intergroup-0099"] },
    { id: "jupiter-02", keyPapers: ["paper-jupiter-02-toripalimab-chemotherapy-npc-nat-med-2021", "paper-mai-jama"] },
    { id: "captain-1st", keyPapers: ["paper-captain-1st-camrelizumab-chemotherapy-npc-lancet-oncol-2021", "paper-captain-1st-five-year-survival-npc-jama-oncol-2026"] },
  ],
};

export default spike;
