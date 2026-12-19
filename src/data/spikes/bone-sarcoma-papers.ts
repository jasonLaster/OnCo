import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

const asOf = "2026-12-12";
const osteo = "osteosarcoma";
const ewing = "ewing-sarcoma";
const jco = "Journal of Clinical Oncology";
const map = ["methotrexate", "doxorubicin", "cisplatin"];
const vdcIe = ["vincristine", "doxorubicin", "cyclophosphamide", "ifosfamide", "etoposide"];
const consolidation = ["busulfan", "melphalan", "vincristine", "dactinomycin", "ifosfamide"];
const pubmed = (pmid: string) => ({ label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" });
const mtpContext = [
  { label: "EMA indication for Mepact", url: "https://www.ema.europa.eu/en/medicines/human/EPAR/mepact" },
  { label: "Sarcome-13 protocol on interpretation and access", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6530327/" },
];

function paper(cancer: string, drugs: string[], p: Omit<PaperInput, "kind" | "asOf" | "links" | "paperType"> & { pmid: string; doi: string }): PaperInput {
  return { ...p, kind: "paper", asOf, paperType: "rct", cancers: [cancer], drugs,
    links: [pubmed(p.pmid), { label: p.journal, url: "https://doi.org/" + p.doi }, ...(p.trials?.includes("int-0133") ? mtpContext : [])] };
}

const mtpDrugs = [...map, "ifosfamide", "mifamurtide"];
const mtp = paper(osteo, mtpDrugs, {
  id: "paper-int-0133-mifamurtide-2008", name: "INT-0133 factorial analysis of mifamurtide and ifosfamide in osteosarcoma",
  pmid: "18235123", doi: "10.1200/JCO.2008.14.0095", journal: jco, year: 2008, authors: "Meyers PA, et al.",
  trials: ["int-0133"], participants: 662,
  tldr: "More people were alive at six years in the groups assigned mifamurtide. Adding ifosfamide did not improve survival.",
  summary: "People with resectable osteosarcoma without detectable metastases received surgery, methotrexate, doxorubicin and cisplatin. The trial separately randomised the addition of ifosfamide and mifamurtide (muramyl tripeptide).",
  findings: ["Six-year overall survival was 78% with mifamurtide and 70% without it.", "Event-free survival showed a trend with mifamurtide that fell short of statistical significance."],
  whatItMeans: "The authors found no evidence of interaction in this analysis and pooled the chemotherapy groups to assess mifamurtide.",
  caveats: ["The earlier analysis raised concern that the effect could depend on ifosfamide. The pooled result cannot isolate the benefit with MAP alone.",
    "The European indication covers younger people after complete removal of high-grade nonmetastatic disease. The Sarcome-13 protocol describes the FDA decision declining authorisation in the US."],
});
const sarc = paper(osteo, ["regorafenib"], {
  id: "paper-sarc024-osteosarcoma-2019", name: "SARC024 regorafenib for progressive metastatic osteosarcoma",
  pmid: "31013172", doi: "10.1200/JCO.18.02374", journal: jco, year: 2019, authors: "Davis LE, et al.", participants: 42,
  tldr: "Regorafenib delayed progression compared with placebo in a small randomised trial.",
  summary: "Participants had measurable metastatic osteosarcoma that was growing after prior treatment. People assigned placebo could switch to regorafenib at progression.",
  findings: ["Median progression-free survival was 3.6 months with regorafenib and 1.7 months with placebo."],
  whatItMeans: "This trial adds evidence for disease control after progression.",
  caveats: ["Enrolment stopped early. Ten people crossed over. The trial did not establish an overall survival difference."],
});
const int = paper(ewing, [...vdcIe, "dactinomycin"], {
  id: "paper-int-0091-ewing-2003", name: "INT-0091 addition of ifosfamide and etoposide for Ewing sarcoma and related bone tumours",
  pmid: "12594313", doi: "10.1056/NEJMoa020890", journal: "New England Journal of Medicine", year: 2003,
  authors: "Grier HE, et al.", trials: ["int-0091"], participants: 518,
  tldr: "Alternating in ifosfamide and etoposide improved outcomes in the group without metastases.",
  summary: "The trial compared vincristine, doxorubicin, cyclophosphamide and dactinomycin with the same treatment alternating with ifosfamide and etoposide.",
  findings: ["Among 398 people without metastases, five-year event-free survival was 69% with alternating treatment and 54% with the original regimen."],
  whatItMeans: "The result supports including ifosfamide and etoposide in localised disease.",
  caveats: ["Among 120 people with metastases, the trial found no significant difference in five-year event-free survival."],
});
const euro = paper(ewing, [...vdcIe, "dactinomycin", "busulfan", "melphalan"], {
  id: "paper-euro-ewing-2012-brennan-2022", name: "EURO EWING 2012 comparison of VDC/IE and VIDE strategies",
  pmid: "36522207", doi: "10.1016/S0140-6736(22)01790-1", journal: "The Lancet", year: 2022,
  authors: "Brennan B, et al.", trials: ["euro-ewing-2012"], participants: 640,
  tldr: "More people stayed free of events with the VDC/IE strategy, and fewer developed severe fever with a low neutrophil count.",
  summary: "The trial compared two sequences of induction and consolidation treatment for newly diagnosed Ewing or Ewing-like sarcoma. The European group began with VIDE and the US group with VDC/IE.",
  findings: ["Three-year event-free survival was 67% with VDC/IE and 61% with VIDE.", "Grade 3 to 5 febrile neutropenia affected 58% and 74%, respectively."],
  whatItMeans: "The results favour the VDC/IE strategy across the study population.",
  caveats: ["The rates pool stages. The direction stated beside the hazard ratio in the abstract conflicts with the labelled rates and conclusion, so only the rates are shown."],
});
const vtcDrugs = [...vdcIe, "topotecan"];
const vtc = paper(ewing, vtcDrugs, {
  id: "paper-aews1031-topotecan-2021", name: "AEWS1031 topotecan-containing cycles for nonmetastatic Ewing sarcoma",
  pmid: "34652968", doi: "10.1200/JCO.21.00358", journal: jco, year: 2021, authors: "Leavey PJ, et al.",
  trials: ["aews1031"], participants: 642,
  tldr: "Including cycles of vincristine, topotecan and cyclophosphamide did not improve survival.",
  summary: "People with previously untreated nonmetastatic Ewing sarcoma received interval-compressed chemotherapy. The experimental schedule included five cycles of vincristine, topotecan and cyclophosphamide within the planned course.",
  findings: ["Five-year event-free survival was 79% with the experimental schedule and 78% with standard treatment. Overall survival was 88% and 86%, respectively."],
  whatItMeans: "The trial found no clear benefit from adding these cycles to initial treatment.",
  caveats: ["This comparison does not address treatment after relapse."],
});
const highRisk = paper(ewing, consolidation, {
  id: "paper-ewing-high-risk-bumel-2018", name: "High-dose consolidation after VIDE for localised high-risk Ewing sarcoma",
  pmid: "30188789", doi: "10.1200/JCO.2018.78.2516", journal: jco, year: 2018, authors: "Whelan J, et al.", participants: 240,
  tldr: "In a selected high-risk group, high-dose treatment improved survival and caused more severe acute side effects.",
  summary: "After VIDE induction, the trial compared busulfan and melphalan with stem cell rescue against vincristine, dactinomycin and ifosfamide. High risk reflected a poor histological response or a large tumour in specified local treatment settings.",
  findings: ["The hazard ratio was 0.64 for event-free survival and 0.63 for overall survival.", "Two people died from high-dose treatment toxicity and one after standard treatment."],
  whatItMeans: "The comparison informs specialist discussions after VIDE for people meeting the trial’s high-risk criteria.",
  caveats: ["It does not test consolidation after interval-compressed VDC/IE or in metastatic disease."],
});
const pulmonary = paper(ewing, consolidation, {
  id: "paper-ewing-r2pulm-2019", name: "R2Pulm consolidation for Ewing sarcoma with lung or pleural metastases only",
  pmid: "31553693", doi: "10.1200/JCO.19.00915", journal: jco, year: 2019, authors: "Dirksen U, et al.", participants: 287,
  tldr: "High-dose treatment showed no clear survival advantage over conventional chemotherapy with whole-lung irradiation.",
  summary: "After VIDE and an initial course of VAI, the study compared busulfan and melphalan with stem cell rescue against further VAI and whole-lung irradiation.",
  findings: ["The overall survival hazard ratio was 1.00. Four people died from high-dose treatment toxicity and none after VAI with lung irradiation."],
  whatItMeans: "The localised high-risk trial and this metastatic trial answer different questions.",
  caveats: ["Some people needing radiation to the primary tumour were excluded because radiation and busulfan together could damage organs."],
});

const trials: TrialInput[] = [
  {
    id: "int-0133", kind: "trial", name: "INT-0133", phase: "3", status: "completed", asOf, yearReported: 2008,
    setting: "Resectable osteosarcoma without metastases treated with methotrexate, doxorubicin and cisplatin with or without ifosfamide and mifamurtide",
    tldr: mtp.tldr, summary: mtp.summary, result: mtp.findings![0],
    cancers: [osteo], drugs: mtpDrugs, keyPapers: [mtp.id], links: [pubmed("18235123"), ...mtpContext],
  },
  {
    id: "aews1031", kind: "trial", name: "AEWS1031", nct: "NCT01231906", phase: "3", status: "negative", asOf, yearReported: 2021, enrolled: 642,
    setting: "Nonmetastatic Ewing sarcoma treated with vincristine, doxorubicin, cyclophosphamide, ifosfamide and etoposide with or without cycles containing topotecan",
    tldr: vtc.tldr, summary: vtc.summary, result: vtc.findings![0],
    cancers: [ewing], drugs: vtcDrugs, keyPapers: [vtc.id],
    links: [pubmed("34652968"), { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT01231906" }],
  },
];

const good = "paper-bielack-j-clin-oncol";
const poor = "paper-marina-lancet-oncol";
const interval = "paper-aews0031-interval-compressed-chemotherapy-ewing-womer-jco-2012";
const rego = "paper-florence-duffaud-lancet-oncol-2019";
const cabo = "paper-florence-duffaud-lancet-oncol-2020";

const spike: Spike = {
  cancerId: "sarcoma", patch: {}, entities: [mtp, sarc, int, euro, vtc, highRisk, pulmonary, ...trials],
  supplements: [
    { id: osteo, trials: ["int-0133", "euramos-1", "regobone", "cabone"], keyPapers: [good, poor, mtp.id, rego, sarc.id, cabo] },
    { id: ewing, trials: ["int-0091", "aews0031", "euro-ewing-2012", "euro-ewing99", "aews1031", "cabone"],
      keyPapers: [int.id, interval, euro.id, "paper-euro-ewing99-r1-late-toxicity-corvest-2023", vtc.id, highRisk.id, pulmonary.id, cabo] },
    { id: good, trials: ["euramos-1"], cancers: [osteo], drugs: [...map, "peginterferon-alfa-2b"] },
    { id: poor, cancers: [osteo], drugs: [...map, "ifosfamide", "etoposide"] },
    { id: interval, drugs: vdcIe },
    { id: rego, trials: ["regobone"], cancers: [osteo], drugs: ["regorafenib"] },
    { id: cabo, trials: ["cabone"], cancers: [osteo, ewing], drugs: ["cabozantinib"] },
    { id: "euramos-1", keyPapers: [good, poor] },
    { id: "regobone", keyPapers: [rego] },
    { id: "cabone", keyPapers: [cabo] },
    { id: "aews0031", keyPapers: [interval] },
    { id: "int-0091", keyPapers: [int.id] },
    { id: "euro-ewing-2012", keyPapers: [euro.id] },
  ],
};
export default spike;
