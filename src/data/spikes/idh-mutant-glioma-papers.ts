import type { PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// IDH-mutant glioma papers and the RTOG 9802 trial record for src/data/reasoning/idh-mutant-glioma. PubMed abstracts
// read on 2026-12-12. Only records the corpus did not already hold are added. The INDIGO, first RTOG 9802, first CATNON,
// RTOG 9402, EORTC 26951 and EORTC 22033-26033 papers were already held and are supplemented below.
const asOf = "2026-12-12";
const ASTRO = "idh-mutant-astrocytoma";
const OLIGO = "oligodendroglioma";
const BOTH = [ASTRO, OLIGO];
const PCV = ["procarbazine", "lomustine", "vincristine"];

function paper(p: Omit<PaperInput, "kind" | "asOf" | "links"> & { pmid: string; doi: string }): PaperInput {
  return {
    ...p, kind: "paper", asOf,
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
    ],
  };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-indigo-secondary-endpoints-lancet-oncol-2025", name: "INDIGO: further follow-up, tumour growth, seizures and quality of life with vorasidenib",
    pmid: "41175888", doi: "10.1016/S1470-2045(25)00472-3", journal: "The Lancet Oncology", year: 2025, authors: "Cloughesy TF, van den Bent MJ, Touat M, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: BOTH, drugs: ["vorasidenib"], trials: ["indigo"], participants: 331,
    tldr: "With more follow-up, vorasidenib still delayed tumour growth and further treatment in grade 2 IDH-mutant glioma.",
    summary: "Longer double-blind follow-up of 331 people with residual or recurrent grade 2 IDH-mutant astrocytoma or oligodendroglioma. Median progression-free survival was not reached with vorasidenib and 11.4 months with placebo (hazard ratio 0.35). The hazard ratio for time to next intervention was 0.25. Quality of life and tested thinking skills did not differ.",
    whatItMeans: "The delay held up with more time. The abstract reports no overall survival figure.",
    caveats: ["The additional follow-up is six months.", "No overall survival result is reported."],
    journals: ["lancet-oncology"],
  }),
  paper({
    id: "paper-rtog-9802-molecular-bell-jco-2020", name: "RTOG 9802: benefit of PCV by IDH and 1p/19q group",
    pmid: "32706640", doi: "10.1200/JCO.19.02983", journal: "Journal of Clinical Oncology", year: 2020, authors: "Bell EH, Zhang P, Shaw EG, et al.",
    paperType: "rct", studyRole: "biomarker-substudy", cancers: BOTH, drugs: PCV, trials: ["rtog-9802"], participants: 106,
    tldr: "In a later tumour analysis, adding PCV helped both kinds of IDH-mutant glioma, and no benefit was seen without the IDH mutation.",
    summary: "Post hoc molecular study of 106 of the 251 eligible patients in RTOG 9802. Radiotherapy followed by procarbazine, lomustine and vincristine (PCV) was associated with longer overall survival in IDH-mutant astrocytoma without 1p/19q codeletion (hazard ratio 0.38) and in codeleted oligodendroglioma (hazard ratio 0.21).",
    whatItMeans: "It supports radiotherapy plus PCV for both kinds of high-risk grade 2 IDH-mutant glioma.",
    caveats: ["Post hoc.", "Fewer than half of the eligible patients could be profiled."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-catnon-second-interim-lancet-oncol-2021", name: "CATNON second interim analysis: adjuvant and concurrent temozolomide in anaplastic glioma without 1p/19q codeletion",
    pmid: "34000245", doi: "10.1016/S1470-2045(21)00090-5", journal: "The Lancet Oncology", year: 2021, authors: "van den Bent MJ, Tesileanu CMS, Wick W, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: [ASTRO], drugs: ["temozolomide"], trials: ["catnon"], participants: 751,
    tldr: "Temozolomide after radiotherapy lengthened survival. Temozolomide during radiotherapy did not.",
    summary: "751 adults with newly diagnosed anaplastic glioma without 1p/19q codeletion, a group that includes IDH-mutant astrocytoma. Median overall survival was 82.3 months with adjuvant temozolomide and 46.9 months without it (hazard ratio 0.64). Concurrent temozolomide was declared futile (hazard ratio 0.97). The benefit depended on IDH status.",
    whatItMeans: "For grade 3 IDH-mutant astrocytoma it supports temozolomide after radiotherapy rather than during it.",
    caveats: ["Interim analysis.", "The survival figures in the abstract are for all tumours without codeletion, including IDH wild type."],
    journals: ["lancet-oncology"],
  }),
  paper({
    id: "paper-eortc-26951-rtog-9402-final-lassman-jco-2022", name: "EORTC 26951 and RTOG 9402: joint final survival report of PCV in anaplastic oligodendroglial tumours",
    pmid: "35731991", doi: "10.1200/JCO.21.02543", journal: "Journal of Clinical Oncology", year: 2022, authors: "Lassman AB, Hoang-Xuan K, Polley MC, et al.",
    paperType: "rct", studyRole: "updated-analysis", cancers: [OLIGO], drugs: PCV, trials: ["eortc-26951", "rtog-9402"],
    tldr: "After about twenty years, people with codeleted tumours who had PCV with radiotherapy had lived longer.",
    summary: "Final very long-term survival from two trials of radiotherapy with or without procarbazine, lomustine and vincristine (PCV). In 1p/19q-codeleted oligodendroglioma, median overall survival was 14.2 against 9.3 years in EORTC 26951 (hazard ratio 0.60, not significant) and 13.2 against 7.3 years in RTOG 9402 (hazard ratio 0.61).",
    whatItMeans: "Some people with codeleted tumours were still free of recurrence many years after radiotherapy and PCV.",
    caveats: ["The codeleted groups are subgroups of each trial.", "Trials started in the 1990s, before the current tumour classification."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-codel-initial-design-jaeckle-neuro-oncol-2021", name: "CODEL initial design: radiotherapy, radiotherapy with temozolomide, or temozolomide alone in codeleted oligodendroglioma",
    pmid: "32678879", doi: "10.1093/neuonc/noaa168", journal: "Neuro-Oncology", year: 2021, authors: "Jaeckle KA, Ballman KV, van den Bent M, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [OLIGO], drugs: ["temozolomide"], trials: ["codel"], participants: 36,
    tldr: "Temozolomide without radiotherapy let codeleted tumours grow back sooner.",
    summary: "36 adults with 1p/19q-codeleted grade 3 oligodendroglioma were randomised to radiotherapy alone, radiotherapy with temozolomide, or temozolomide alone. Progression-free survival was shorter with temozolomide alone than with radiotherapy (hazard ratio 3.12). Overall survival did not differ, and the comparison was underpowered.",
    whatItMeans: "Temozolomide alone is not a substitute for radiotherapy. The trial was redesigned to compare PCV with temozolomide, each with radiotherapy.",
    caveats: ["36 patients.", "Temozolomide alone was not compared with radiotherapy plus PCV."],
    journals: ["neuro-oncology"],
  }),
];

const trials: TrialInput[] = [{
  id: "rtog-9802", kind: "trial", asOf, name: "RTOG 9802", nct: "NCT00003375", phase: "3", status: "positive", yearReported: 2016,
  sponsor: "Radiation Therapy Oncology Group",
  setting: "High-risk grade 2 glioma, including astrocytoma and oligodendroglioma: radiotherapy alone or radiotherapy followed by procarbazine, lomustine and vincristine (PCV)",
  tldr: "Adding PCV chemotherapy after radiotherapy lengthened life in high-risk grade 2 glioma.",
  summary: "RTOG 9802 enrolled 251 eligible people with grade 2 astrocytoma, oligoastrocytoma or oligodendroglioma who were under 40 with a subtotal resection or biopsy, or 40 and over. They were randomised to radiotherapy alone or radiotherapy followed by six cycles of procarbazine, lomustine and vincristine (PCV). A later tumour analysis found benefit in IDH-mutant astrocytoma and in 1p/19q-codeleted oligodendroglioma.",
  result: "Median overall survival 13.3 years with radiotherapy plus PCV and 7.8 years with radiotherapy alone (hazard ratio 0.59).",
  drugs: PCV, cancers: BOTH,
  keyPapers: ["paper-rtog-9802-buckner-nejm-2016", "paper-rtog-9802-molecular-bell-jco-2020"],
  links: [
    { label: "ClinicalTrials.gov NCT00003375", url: "https://clinicaltrials.gov/study/NCT00003375" },
    { label: "N Engl J Med 2016", url: "https://doi.org/10.1056/NEJMoa1500925" },
  ],
}];

const spike: Spike = {
  cancerId: ASTRO, patch: {}, entities: [...papers, ...trials],
  supplements: [
    { id: "paper-indigo-nejm-2023", pmid: "37272516", cancers: BOTH, trials: ["indigo"] },
    { id: "paper-rtog-9802-buckner-nejm-2016", drugs: ["lomustine"], trials: ["rtog-9802"] },
    { id: "paper-baumert-lancet-oncol", cancers: BOTH, drugs: ["temozolomide"] },
    { id: "indigo", keyPapers: ["paper-indigo-nejm-2023", "paper-indigo-secondary-endpoints-lancet-oncol-2025"] },
    { id: "eortc-22033", keyPapers: ["paper-baumert-lancet-oncol"] },
    { id: "catnon", keyPapers: ["paper-catnon-lancet-2017", "paper-catnon-second-interim-lancet-oncol-2021"] },
    { id: "rtog-9402", keyPapers: ["paper-rtog-9402-cairncross-jco-2013", "paper-eortc-26951-rtog-9402-final-lassman-jco-2022"] },
    { id: "eortc-26951", keyPapers: ["paper-eortc-26951-van-den-bent-jco-2013", "paper-eortc-26951-rtog-9402-final-lassman-jco-2022"] },
    { id: "codel", keyPapers: ["paper-codel-initial-design-jaeckle-neuro-oncol-2021"] },
    { id: ASTRO, keyPapers: ["paper-rtog-9802-molecular-bell-jco-2020", "paper-catnon-second-interim-lancet-oncol-2021"] },
    { id: OLIGO, keyPapers: ["paper-eortc-26951-rtog-9402-final-lassman-jco-2022", "paper-rtog-9802-molecular-bell-jco-2020", "paper-codel-initial-design-jaeckle-neuro-oncol-2021"] },
  ],
};

export default spike;
