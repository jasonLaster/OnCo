import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const both = ["thymoma", "thymic-carcinoma"];
const cap = ["cisplatin", "doxorubicin", "cyclophosphamide"];
const doublet = ["carboplatin", "paclitaxel"];
const octreotide = ["octreotide-lanreotide", "prednisone"];
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });
const pmc = (pmcid: string) => ({ label: "Full text at PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` });
const registry = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });

function paper({ pmcid, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; pmcid?: string;
}): PaperInput {
  return { kind: "paper", asOf, studyRole: "primary-report", ...p,
    links: [pubmed(p.pmid), { label: p.journal, url: "https://doi.org/" + encodeURI(p.doi) }, ...(pmcid ? [pmc(pmcid)] : [])] };
}

const papers = [
  paper({
    id: "paper-loehrer-cap-thymoma-1994", name: "Cisplatin, doxorubicin and cyclophosphamide in metastatic or recurrent thymoma",
    pmid: "8201378", doi: "10.1200/JCO.1994.12.6.1164", journal: "Journal of Clinical Oncology", year: 1994, authors: "Loehrer PJ, Kim K, Aisner SC, et al.",
    paperType: "nonrandomized-trial", cancers: both, drugs: cap, journals: ["jco"],
    tldr: "Tumours shrank in half of the people assessed after three chemotherapy drugs.",
    summary: "The intergroup study of CAP, called PAC in the paper, included 29 people with thymoma and one with thymic carcinoma. Three had a complete response and 12 a partial response. The combined response rate was 50%.",
    whatItMeans: "The study mainly tells us about advanced thymoma. It cannot give a separate estimate for carcinoma.",
    caveats: ["No comparison group.", "The authors pooled both diagnoses."],
  }),
  paper({
    id: "paper-fornasiero-adoc-invasive-thymoma-1991", name: "ADOC chemotherapy for invasive thymoma in Padova",
    pmid: "2049749", doi: "10.1002/1097-0142(19910701)68:1<30::aid-cncr2820680106>3.0.co;2-4", journal: "Cancer", year: 1991, authors: "Fornasiero A, Daniele O, Ghiotto C, et al.",
    paperType: "observational", cancers: ["thymoma"], drugs: [...cap, "vincristine"], journals: ["cancer-wiley"],
    tldr: "Most people in this small historical series had a response to four chemotherapy drugs.",
    summary: "From 1977 to 1990, 37 people with stage III or IV thymoma received cisplatin, doxorubicin, vincristine and cyclophosphamide. The authors reported a clinical response in 91.8% and a median response duration of 12 months.",
    whatItMeans: "The series cannot tell us whether adding vincristine to the other drugs helps.",
    caveats: ["One centre, with no control group.", "Response criteria and patient selection can differ between studies."],
  }),
  paper({
    id: "paper-lemma-e1c99-thymic-2011", name: "E1C99 carboplatin and paclitaxel in advanced thymoma and thymic carcinoma",
    pmid: "21502559", doi: "10.1200/JCO.2010.32.9607", pmcid: "PMC3107762", journal: "Journal of Clinical Oncology", year: 2011, authors: "Lemma GL, Lee JW, Aisner SC, et al.",
    paperType: "nonrandomized-trial", cancers: both, drugs: doublet, trials: ["e1c99"], journals: ["jco"],
    tldr: "Both study groups had responses. The researchers counted B3 thymoma with carcinoma.",
    summary: "ECOG enrolled 46 people. Researchers assessed response in 44 and side effects in 45. The response rates were 42.9% in the thymoma group and 21.7% in the group combining B3 thymoma and thymic carcinoma. Severe falls in white blood cells were common.",
    whatItMeans: "The published groups do not match the distinction between thymoma and carcinoma on a current pathology report.",
    caveats: ["No control group.", "The carcinoma group fell short of the study's planned response threshold."],
  }),
  paper({
    id: "paper-thomas-sunitinib-thymic-2015", name: "Sunitinib in chemotherapy-refractory thymoma and thymic carcinoma",
    pmid: "25592632", doi: "10.1016/S1470-2045(14)71181-7", pmcid: "PMC4401497", journal: "The Lancet Oncology", year: 2015, authors: "Thomas A, Rajan A, Berman A, et al.",
    paperType: "nonrandomized-trial", cancers: both, drugs: ["sunitinib"], trials: ["sunitinib-thymic"], journals: ["lancet-oncology"],
    tldr: "Six people with thymic carcinoma and one with thymoma had a partial response to sunitinib.",
    summary: "After progression on platinum chemotherapy, 40 people received sunitinib. Researchers could assess response in 23 with carcinoma and 16 with thymoma. The response rates were 26% and 6% respectively. Five people had a fall in the heart's pumping ability.",
    whatItMeans: "The researchers stopped enrolling people with thymoma because so few responded.",
    caveats: ["No control group.", "One response in carcinoma could not be confirmed on a repeat scan."],
  }),
  paper({
    id: "paper-cho-pembrolizumab-thymic-2019", name: "Pembrolizumab for refractory or relapsed thymic epithelial tumours",
    pmid: "29906252", doi: "10.1200/JCO.2017.77.3184", journal: "Journal of Clinical Oncology", year: 2019, authors: "Cho J, Kim HS, Ku BM, et al.",
    paperType: "nonrandomized-trial", cancers: both, drugs: ["pembrolizumab"], journals: ["jco"],
    tldr: "Five of seven people with thymoma had severe immune side effects on pembrolizumab.",
    summary: "After platinum chemotherapy, 7 people with thymoma and 26 with thymic carcinoma received pembrolizumab. Grade 3 or worse immune reactions affected 5 and 4 respectively. Across the study, these included myocarditis and myasthenia gravis.",
    whatItMeans: "A response in thymic carcinoma cannot establish that the same treatment is safe in thymoma.",
    caveats: ["No control group and very few people with thymoma.", "The trial excluded severe autoimmune disease and some active autoimmune conditions."],
  }),
  paper({
    id: "paper-zucali-everolimus-thymic-2018", name: "Everolimus in thymoma and thymic carcinoma after cisplatin",
    pmid: "29240542", doi: "10.1200/JCO.2017.74.4078", journal: "Journal of Clinical Oncology", year: 2018, authors: "Zucali PA, De Pas T, Palmieri G, et al.",
    paperType: "nonrandomized-trial", cancers: both, drugs: ["everolimus"], trials: ["everolimus-thymic"], journals: ["jco"],
    tldr: "Many tumours stayed stable on everolimus. Three people died of lung inflammation.",
    summary: "The study enrolled 32 people with thymoma and 19 with thymic carcinoma after cisplatin. Median time without progression was 16.6 months in thymoma and 5.6 months in carcinoma. Stable disease accounted for most of the disease control reported.",
    whatItMeans: "The risk of fatal pneumonitis matters when weighing a period without growth.",
    caveats: ["No control group.", "The publication reports 51 enrolled and the registry lists 41. The reason for the difference is unclear."],
  }),
  paper({
    id: "paper-loehrer-octreotide-thymoma-2004", name: "Octreotide alone or with prednisone in advanced thymoma and thymic carcinoma",
    pmid: "14722038", doi: "10.1200/JCO.2004.02.047", journal: "Journal of Clinical Oncology", year: 2004, authors: "Loehrer PJ, Wang W, Johnson DH, et al.",
    paperType: "nonrandomized-trial", cancers: both, drugs: octreotide, trials: ["e1c97"], journals: ["jco"],
    tldr: "Only people with pure thymoma responded in this study of tumours visible on an octreotide scan.",
    summary: "Of 38 people assessed, two had a complete and ten a partial response. Four partial responses occurred on octreotide alone. After two months, people with stable disease added prednisone. Those whose cancer grew left the study.",
    whatItMeans: "A positive octreotide scan was part of the study's selection process.",
    caveats: ["The study cannot isolate the effect of adding prednisone.", "The authors reported greater toxicity with prednisone."],
  }),
  paper({
    id: "paper-rimner-itmig-port-thymoma-2016", name: "Postoperative radiation therapy in completely resected stage II and III thymoma",
    pmid: "27346413", doi: "10.1016/j.jtho.2016.06.011", pmcid: "PMC5257334", journal: "Journal of Thoracic Oncology", year: 2016, authors: "Rimner A, Yao X, Huang J, et al.",
    paperType: "observational", cancers: ["thymoma"], journals: ["journal-of-thoracic-oncology"],
    tldr: "People who received radiotherapy after surgery lived longer in a registry study. The reason remains uncertain.",
    summary: "The ITMIG retrospective database included 1,263 people after complete removal of Masaoka or Masaoka-Koga stage II or III thymoma. Estimated survival ten years after surgery was 86% with radiotherapy and 79% with surgery alone.",
    whatItMeans: "The registry cannot establish that radiotherapy caused the difference.",
    caveats: ["The groups differed in age, tumour size and stage.", "The analysis excluded thymic carcinoma."],
  }),
];

function trial(id: string, nct: string, name: string, sponsor: string, setting: string, tldr: string, summary: string): TrialInput {
  const report = papers.find(p => p.trials?.includes(id))!;
  return { kind: "trial", id, nct, name, sponsor, setting, phase: "2", asOf, yearReported: report.year,
    tldr, summary, cancers: both, drugs: report.drugs, keyPapers: [report.id], links: [registry(nct), pubmed(report.pmid!)] };
}

const trials = [
  trial("e1c99", "NCT00010257", "ECOG E1C99", "Eastern Cooperative Oncology Group", "Advanced thymic tumours unsuitable for surgery",
    "The study tested carboplatin and paclitaxel in two groups defined by tumour type.",
    "Researchers assessed tumour response in 44 people. The group called carcinoma included B3 thymoma, which limits how directly the results apply today."),
  trial("e1c97", "NCT00003283", "ECOG E-1C97", "Eastern Cooperative Oncology Group", "Recurrent or metastatic thymic tumours with a positive octreotide scan",
    "The study tested octreotide first and added prednisone for some people.",
    "Response after two months determined the next treatment. This design leaves the contribution of prednisone uncertain."),
  trial("sunitinib-thymic", "NCT01621568", "Sunitinib after chemotherapy for advanced thymic tumours", "National Cancer Institute", "Progression after platinum chemotherapy",
    "The first report found little activity in thymoma and more responses in carcinoma.",
    "The registry includes another schedule for carcinoma. The 2015 report covers 41 people enrolled on the original schedule, of whom 40 received treatment."),
  trial("everolimus-thymic", "NCT02049047", "Everolimus after chemotherapy for thymic tumours", "Armando Santoro", "Advanced thymoma or thymic carcinoma after cisplatin",
    "The study looked at disease control and side effects with everolimus.",
    "The paper reports 51 people enrolled and the registry lists 41. Three people died of pneumonitis during the study."),
];

const spike: Spike = {
  cancerId: "thymic-epithelial", entities: [...papers, ...trials],
  patch: { keyPapers: papers.map(p => p.id), trials: trials.map(t => t.id) },
  supplements: [
    ...both.map(id => ({ id, keyPapers: papers.filter(p => p.cancers?.includes(id)).map(p => p.id), trials: trials.map(t => t.id) })),
    { id: "paper-remora-lenvatinib-thymic-carcinoma-lancet-oncol-2020", studyRole: "primary-report", links: [pubmed("32502444")] },
    { id: "paper-giaccone-pembrolizumab-thymic-carcinoma-lancet-oncol-2018", studyRole: "primary-report",
      links: [pmc("PMC10683856"), registry("NCT02364076")],
      caveats: ["The registry now describes a combination with epacadostat. The 2018 results here concern pembrolizumab alone."] },
  ],
};
export default spike;
