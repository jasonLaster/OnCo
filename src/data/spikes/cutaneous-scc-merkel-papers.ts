import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

// Cutaneous squamous cell carcinoma and Merkel cell carcinoma papers for src/data/reasoning/cutaneous-scc-merkel.
// PubMed abstracts and registry records read on 2026-12-12. Only papers the corpus did not already hold are added;
// the trials they report are supplemented.
const asOf = "2026-12-12";
const CSCC = ["cutaneous-scc", "advanced-cutaneous-scc"];
const MCC = ["merkel-cell-carcinoma"];
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });

function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; nct?: string;
}): PaperInput {
  return {
    ...p, kind: "paper", asOf,
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      ...(nct ? [ct(nct)] : []),
    ],
  };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-keynote-629-cscc-hughes-ann-oncol-2021", name: "KEYNOTE-629 longer follow-up: pembrolizumab in advanced skin squamous cell carcinoma",
    pmid: "34293460", doi: "10.1016/j.annonc.2021.07.008", journal: "Annals of Oncology", year: 2021, authors: "Hughes BGM, Munoz-Couselo E, Mortier L, et al.", nct: "NCT03284424",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", cancers: CSCC, drugs: ["pembrolizumab"], trials: ["keynote-629"],
    tldr: "Tumours shrank in half of people with locally advanced disease and about a third of people whose cancer had come back or spread, and most of those responses were still lasting.",
    summary: "KEYNOTE-629 gave pembrolizumab to 159 people with skin squamous cell carcinoma that was locally advanced, or had recurred or spread. There was no comparison group. The response rate was 50.0% in the locally advanced group and 35.2% in the recurrent or spread group.",
    whatItMeans: "Pembrolizumab has measurable activity in this disease. A single group cannot show how it compares with another drug.",
    caveats: [
      "No comparison group.",
      "A correction to this paper was published in Annals of Oncology in 2022. Its text was not retrieved for this record, so check it before quoting a figure.",
    ],
  }),
  paper({
    id: "paper-neoadjuvant-cemiplimab-cscc-follow-up-lancet-oncol-2023", name: "Neoadjuvant cemiplimab before surgery: first follow-up of the phase 2 study",
    pmid: "37875144", doi: "10.1016/S1470-2045(23)00459-X", journal: "The Lancet Oncology", year: 2023, authors: "Gross ND, Miller DM, Khushalani NI, et al.", nct: "NCT04154943",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", cancers: ["cutaneous-scc"], drugs: ["cemiplimab"], trials: ["neoadjuvant-cemiplimab-cscc"],
    tldr: "A year on, most people given cemiplimab before surgery were alive without a setback, and none of those with no living cancer left at surgery had it return.",
    summary: "The study followed 79 people with resectable stage II to IV disease for a median of 18.7 months. Estimated event-free survival at 12 months was 89%. What happened after surgery was left to each doctor.",
    whatItMeans: "The early follow-up is encouraging. It does not show whether surgery alone would have done as well, because everyone received the drug.",
    caveats: ["No comparison group.", "Treatment after surgery varied between patients."],
  }),
  paper({
    id: "paper-neoadjuvant-cemiplimab-cscc-final-jco-2026", name: "Neoadjuvant cemiplimab before surgery: final analysis of the phase 2 study",
    pmid: "42921711", doi: "10.1200/JCO-26-02166", journal: "Journal of Clinical Oncology", year: 2026, authors: "Gross ND, Miller DM, Khushalani NI, et al.", nct: "NCT04154943",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", cancers: ["cutaneous-scc"], drugs: ["cemiplimab"], trials: ["neoadjuvant-cemiplimab-cscc"],
    tldr: "After more than four years, no new recurrences had appeared, and the later events were deaths from other health problems.",
    summary: "At a median follow-up of 54 months, estimated event-free survival was 76.2% and overall survival 79.4%. None of the 40 people with a pathological complete response had a recurrence.",
    whatItMeans: "Responses held up over time in this group. The study still has no comparison group.",
    caveats: ["No comparison group.", "Outcomes split by how well the tumour responded describe groups formed after treatment."],
  }),
  paper({
    id: "paper-javelin-merkel-200-part-a-five-year-esmo-open-2021", name: "JAVELIN Merkel 200 Part A: five-year survival after chemotherapy",
    pmid: "34715570", doi: "10.1016/j.esmoop.2021.100290", journal: "ESMO Open", year: 2021, authors: "D'Angelo SP, Bhatia S, Brohl AS, et al.", nct: "NCT02155647",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", cancers: MCC, drugs: ["avelumab"], trials: ["javelin-merkel-200"],
    tldr: "About a quarter of people given avelumab after chemotherapy had stopped working were alive five years later.",
    summary: "In 88 people whose Merkel cell carcinoma had progressed after chemotherapy, median overall survival was 12.6 months and the five-year survival rate was 26%.",
    whatItMeans: "Some people live for years after this treatment. There was no comparison group in the trial.",
    caveats: ["No comparison group.", "People with a transplanted organ or a suppressed immune system were excluded from the trial."],
  }),
  paper({
    id: "paper-javelin-merkel-200-part-b-first-line-jitc-2021", name: "JAVELIN Merkel 200 Part B: avelumab as first treatment for spread Merkel cell carcinoma",
    pmid: "34301810", doi: "10.1136/jitc-2021-002646", journal: "Journal for ImmunoTherapy of Cancer", year: 2021, authors: "D'Angelo SP, Lebbé C, Mortier L, et al.", nct: "NCT02155647",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: MCC, drugs: ["avelumab"], trials: ["javelin-merkel-200"],
    tldr: "When avelumab was the first treatment, about four in ten tumours shrank and three in ten stayed smaller for at least six months.",
    summary: "The first-treatment group had 116 people. The objective response rate was 39.7% and median overall survival 20.3 months. There was no comparison group.",
    whatItMeans: "This is evidence of activity, and it cannot rank avelumab against other immunotherapy.",
    caveats: ["No comparison group.", "Biomarker findings were exploratory."],
  }),
  paper({
    id: "paper-javelin-merkel-200-part-b-four-year-esmo-open-2024", name: "JAVELIN Merkel 200 Part B: four-year survival with first-line avelumab",
    pmid: "38744102", doi: "10.1016/j.esmoop.2024.103461", journal: "ESMO Open", year: 2024, authors: "D'Angelo SP, Lebbé C, Mortier L, et al.", nct: "NCT02155647",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", cancers: MCC, drugs: ["avelumab"], trials: ["javelin-merkel-200"],
    tldr: "About four in ten people who started on avelumab were alive four years later.",
    summary: "After a median of 54.3 months of follow-up in 116 people, median overall survival was 20.3 months and the four-year survival rate was 38%. Some people received other cancer drugs afterwards.",
    whatItMeans: "The long follow-up describes what happened after starting avelumab, including any later treatment.",
    caveats: ["No comparison group.", "Later cancer treatments are part of the survival figure."],
  }),
  paper({
    id: "paper-keynote-017-merkel-two-year-jco-2019", name: "KEYNOTE-017: two-year results of first-line pembrolizumab in Merkel cell carcinoma",
    pmid: "30726175", doi: "10.1200/JCO.18.01896", journal: "Journal of Clinical Oncology", year: 2019, authors: "Nghiem P, Bhatia S, Lipson EJ, et al.", nct: "NCT02267603",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", cancers: MCC, drugs: ["pembrolizumab"], trials: ["keynote-017"],
    tldr: "Just over half of tumours shrank, and serious side effects led about one in seven people to stop.",
    summary: "Fifty people who had had no systemic treatment received pembrolizumab. The response rate was 56%. Grade 3 or greater treatment-related side effects occurred in 14 people, including one death.",
    whatItMeans: "Responses were lasting in this group, and side effects can be severe.",
    caveats: ["No comparison group.", "Comparisons with older chemotherapy data are across different patients and eras."],
  }),
  paper({
    id: "paper-pod1um-201-retifanlimab-merkel-jitc-2025", name: "POD1UM-201: retifanlimab for advanced Merkel cell carcinoma",
    pmid: "40796223", doi: "10.1136/jitc-2025-012478", journal: "Journal for ImmunoTherapy of Cancer", year: 2025, authors: "Grignani G, Rutkowski P, Lebbé C, et al.", nct: "NCT03599713",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: MCC, drugs: ["retifanlimab"], trials: ["pod1um-201"],
    tldr: "Retifanlimab shrank tumours in just over half of people who had not had chemotherapy, with no comparison group.",
    summary: "The study gave retifanlimab to 101 people with recurrent locally advanced or metastatic Merkel cell carcinoma. The response rate was 54.5% and median progression-free survival 16.0 months.",
    whatItMeans: "Retifanlimab is another immunotherapy with activity in this disease. The study cannot rank it against avelumab or pembrolizumab.",
    caveats: ["No comparison group.", "Median overall survival had not been reached."],
  }),
  paper({
    id: "paper-admec-o-adjuvant-nivolumab-merkel-lancet-2023", name: "ADMEC-O: nivolumab after complete removal of Merkel cell carcinoma",
    pmid: "37451295", doi: "10.1016/S0140-6736(23)00769-9", journal: "The Lancet", year: 2023, authors: "Becker JC, Ugurel S, Leiter U, et al.", nct: "NCT02196961",
    paperType: "rct", studyRole: "primary-report", cancers: MCC, drugs: ["nivolumab"], trials: ["admec-o"],
    tldr: "Fewer people given nivolumab had the cancer return within two years, but the difference could still be chance and survival data were not mature.",
    summary: "This phase 2 trial assigned 179 people with completely resected disease to nivolumab for a year or to observation. Disease-free survival at 24 months was 84% with nivolumab and 73% with observation. The hazard ratio was 0.58 with an interval from 0.30 to 1.12.",
    whatItMeans: "The result is suggestive, not settled. Larger randomised trials were still running.",
    caveats: [
      "This was a planned interim analysis, and the confidence interval includes no difference.",
      "Radiotherapy after surgery was more common in the observation group.",
      "A correction was published in The Lancet in 2023. Its text was not retrieved for this record.",
    ],
  }),
  paper({
    id: "paper-cemiplimab-kidney-transplant-cscc-hanna-jco-2024", name: "Cemiplimab for kidney transplant recipients with advanced skin squamous cell carcinoma",
    pmid: "38252908", doi: "10.1200/JCO.23.01498", journal: "Journal of Clinical Oncology", year: 2024, authors: "Hanna GJ, Dharanesswaran H, Giobbie-Hurder A, et al.", nct: "NCT04339062",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: CSCC, drugs: ["cemiplimab"], trials: ["cemiplimab-kidney-transplant-cscc"],
    tldr: "In a very small study with a changed immune-suppression plan, no transplanted kidney was rejected, and about half of tumours shrank.",
    summary: "Twelve kidney transplant recipients switched to an mTOR inhibitor and steroid pulses before cemiplimab. Five of eleven who could be assessed responded. One patient died of an allergic reaction linked to the immune-suppression switch.",
    whatItMeans: "This is not permission to treat a transplant recipient the usual way. It tested one carefully managed plan in a few people.",
    caveats: ["Twelve patients only.", "Kidney recipients only. A rejected heart, liver or lung has no equivalent of dialysis."],
  }),
  paper({
    id: "paper-ici-solid-organ-transplant-ipd-meta-analysis-jama-oncol-2025", name: "Checkpoint inhibitors after organ transplant: pooled individual patient data",
    pmid: "40545616", doi: "10.1001/jamaoncol.2025.2374", journal: "JAMA Oncology", year: 2025, authors: "Saleem N, Wang J, Rejuso A, et al.",
    paperType: "meta-analysis", studyRole: "pooled-analysis", cancers: CSCC, drugs: [], trials: [],
    tldr: "Among transplant recipients given these drugs, more than a third had rejection within a year and about one in five lost the transplanted organ.",
    summary: "The review pooled 343 organ transplant recipients with advanced cancers, mostly kidney recipients, from case reports, series, observational studies and trials. Acute rejection occurred in 36.2% and graft loss in 18.4% at one year. Response was higher in skin squamous cell carcinoma than in other cancers.",
    whatItMeans: "The risk of losing the transplant is real and has to be weighed with the transplant team before any checkpoint inhibitor.",
    caveats: ["Much of the data comes from case reports and series, which tend to overstate both good and bad outcomes.", "The rates pool several cancers and several drugs."],
  }),
];

const spike: Spike = {
  cancerId: "cutaneous-scc", patch: {}, entities: papers,
  supplements: [
    { id: "keynote-629", keyPapers: ["paper-keynote-629-pembrolizumab-cscc-grob-jco-2020", "paper-keynote-629-cscc-hughes-ann-oncol-2021"] },
    { id: "neoadjuvant-cemiplimab-cscc", keyPapers: ["paper-neoadjuvant-cemiplimab-cscc-follow-up-lancet-oncol-2023", "paper-neoadjuvant-cemiplimab-cscc-final-jco-2026"] },
    { id: "javelin-merkel-200", keyPapers: ["paper-javelin-merkel-200-part-a-five-year-esmo-open-2021", "paper-javelin-merkel-200-part-b-first-line-jitc-2021", "paper-javelin-merkel-200-part-b-four-year-esmo-open-2024"] },
    { id: "keynote-017", keyPapers: ["paper-keynote-017-merkel-two-year-jco-2019"] },
    { id: "pod1um-201", keyPapers: ["paper-pod1um-201-retifanlimab-merkel-jitc-2025"] },
    { id: "admec-o", keyPapers: ["paper-admec-o-adjuvant-nivolumab-merkel-lancet-2023"] },
    { id: "cemiplimab-kidney-transplant-cscc", keyPapers: ["paper-cemiplimab-kidney-transplant-cscc-hanna-jco-2024", "paper-ici-solid-organ-transplant-ipd-meta-analysis-jama-oncol-2025"] },
  ],
};

export default spike;
