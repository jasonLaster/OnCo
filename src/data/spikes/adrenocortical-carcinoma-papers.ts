import type { DrugInput, PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// Adrenocortical carcinoma papers and trials for src/data/reasoning/adrenocortical-carcinoma. PubMed abstracts and
// registry records read on 2026-12-12. Only records the corpus did not already hold are added; the FIRM-ACT and ADIUVO
// reports, the ESE-ENSAT guideline and the ADIUVO and ADIUVO-2 trial records were already held.
const asOf = "2026-12-12";
const ACC = "adrenocortical";
const LOC = "localised-adrenocortical-carcinoma";
const ADV = "advanced-adrenocortical-carcinoma";
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });
const doiLink = (label: string, doi: string) => ({ label, url: `https://doi.org/${doi}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; nct?: string;
}): PaperInput {
  return { ...p, kind: "paper", asOf, links: [doiLink(p.journal, p.doi), pubmed(p.pmid), ...(nct ? [ct(nct)] : [])] };
}

const papers: PaperInput[] = [
  paper({
    id: "paper-terzolo-adjuvant-mitotane-retrospective-nejm-2007", name: "Adjuvant mitotane after radical surgery for adrenocortical carcinoma: the Italian and German series",
    pmid: "17554118", doi: "10.1056/NEJMoa063360", journal: "New England Journal of Medicine", year: 2007, authors: "Terzolo M, Angeli A, Fassnacht M, et al.",
    paperType: "observational", studyRole: "primary-report", cancers: [LOC, ACC], drugs: ["mitotane"],
    tldr: "In a look back at records, people given mitotane after surgery for adrenal cancer went longer before it returned.",
    summary: "Retrospective study of 177 people after radical surgery at 8 Italian and 47 German centres between 1985 and 2005. 47 Italians had adjuvant mitotane; 55 Italians and 75 Germans had no adjuvant treatment. Median recurrence-free survival was 42 months with mitotane, against 10 months and 25 months in the two untreated groups.",
    whatItMeans: "This is the main evidence behind giving mitotane after surgery. Nobody was randomised, so the groups may have differed in ways that matter.",
    caveats: ["Retrospective, with no random assignment.", "Mitotane dose was reduced for a time in 13% of people."],
    journals: ["nejm"],
  }),
  paper({
    id: "paper-berruti-adjuvant-mitotane-long-term-jcem-2017", name: "Adjuvant mitotane after radical surgery for adrenocortical carcinoma: long-term results",
    pmid: "28324035", doi: "10.1210/jc.2016-2894", journal: "The Journal of Clinical Endocrinology and Metabolism", year: 2017, authors: "Berruti A, Grisanti S, Pulzer A, et al.",
    paperType: "observational", studyRole: "updated-analysis", cancers: [LOC, ACC], drugs: ["mitotane"],
    tldr: "With nine more years of follow-up, the group given mitotane still had fewer recurrences; the effect on survival was less clear.",
    summary: "The 2007 series after nine more years, counting 162 people free of recurrence and alive three months after surgery. The risk of recurrence was higher in both untreated groups than with mitotane (hazard ratios 2.98 and 2.61). The risk of death was higher in the untreated Italian group (hazard ratio 2.03), and not clearly higher in the German group (hazard ratio 1.60, P = 0.083).",
    whatItMeans: "The same people as the 2007 paper, so it is not a second, independent confirmation.",
    caveats: ["The authors name the retrospective design as a major limitation."],
  }),
  paper({
    id: "paper-calabrese-adjuvant-mitotane-eur-j-endocrinol-2019", name: "Adjuvant mitotane in non-metastatic adrenocortical carcinoma: a single-centre review",
    pmid: "30991359", doi: "10.1530/EJE-18-0923", journal: "European Journal of Endocrinology", year: 2019, authors: "Calabrese A, Basile V, Puglisi S, et al.",
    paperType: "observational", studyRole: "primary-report", cancers: [LOC, ACC], drugs: ["mitotane"],
    tldr: "At one hospital, people not given mitotane after surgery had more recurrences, but overall survival was not clearly different.",
    summary: "Retrospective review of 152 people with non-metastatic adrenocortical carcinoma after complete resection at one Italian hospital: 100 had adjuvant mitotane and 52 had none. The risk of recurrence was higher without mitotane (hazard ratio 2.79). Overall survival did not differ significantly. In subgroups, the risk of death was lower with mitotane when Ki-67 was raised and in stage III.",
    whatItMeans: "Supports mitotane for higher-risk disease, as a signal from records and not as proof.",
    caveats: ["Retrospective, one centre.", "The survival findings in subgroups come from splitting the group after the fact."],
  }),
  paper({
    id: "paper-galacctic-linsitinib-adrenocortical-lancet-oncol-2015", name: "GALACCTIC: linsitinib against placebo in advanced adrenocortical carcinoma",
    pmid: "25795408", doi: "10.1016/S1470-2045(15)70081-1", journal: "The Lancet Oncology", year: 2015, authors: "Fassnacht M, Berruti A, Baudin E, et al.", nct: "NCT00924989",
    paperType: "rct", studyRole: "primary-report", cancers: [ADV, ACC], drugs: ["linsitinib"], trials: ["galacctic"],
    tldr: "The targeted tablet linsitinib did not help people with advanced adrenal cancer live longer than a placebo.",
    summary: "Double-blind randomised phase 3 trial: 139 people with locally advanced or metastatic adrenocortical carcinoma, 90 assigned to linsitinib and 49 to placebo. Median overall survival was 323 days and 356 days (hazard ratio 0.94, 95% CI 0.61 to 1.44). The trial was unblinded early because linsitinib had not increased progression-free or overall survival.",
    whatItMeans: "Linsitinib cannot be recommended for this cancer.",
    caveats: ["A negative trial.", "The authors say further study could look for people whose tumours respond."],
    journals: ["lancet-oncology"],
  }),
  paper({
    id: "paper-cabozantinib-adrenocortical-phase-2-lancet-oncol-2024", name: "Cabozantinib on its own in advanced adrenocortical carcinoma: a phase 2 trial",
    pmid: "38608694", doi: "10.1016/S1470-2045(24)00095-0", journal: "The Lancet Oncology", year: 2024, authors: "Campbell MT, Balderrama-Brondani V, Jimenez C, et al.", nct: "NCT03370718",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [ADV, ACC], drugs: ["cabozantinib"],
    tldr: "In a small trial, the tablet cabozantinib held advanced adrenal cancer steady for some months in many of those who took it.",
    summary: "Single-group phase 2 trial of 18 people at one United States centre, on cabozantinib 60 mg a day. At four months 13 of 18 (72.2%) had not progressed, and median progression-free survival was 6 months. Grade 3 or worse treatment-related adverse events occurred in 11 of 18.",
    whatItMeans: "A promising signal that needs a comparison trial.",
    caveats: ["No comparison group.", "18 people at one centre.", "Recent mitotane users needed a blood level under 2 mg/L to join."],
    journals: ["lancet-oncology"],
  }),
  paper({
    id: "paper-pembrolizumab-adrenocortical-phase-2-jitc-2019", name: "Pembrolizumab in advanced adrenocortical carcinoma: a phase 2 cohort",
    pmid: "31533818", doi: "10.1186/s40425-019-0722-x", journal: "Journal for ImmunoTherapy of Cancer", year: 2019, authors: "Habra MA, Stephen B, Campbell M, et al.", nct: "NCT02721732",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [ADV, ACC], drugs: ["pembrolizumab"],
    tldr: "The immune drug pembrolizumab shrank the cancer in a few people in a small trial.",
    summary: "A group of 16 people with metastatic adrenocortical carcinoma whose earlier treatment had recently failed. Five of 14 who could be assessed were alive without progression at 27 weeks, and 2 of 14 had a partial response. Severe treatment-related adverse events occurred in 2 of 16.",
    whatItMeans: "Modest activity after other treatment, with no comparison group.",
    caveats: ["No comparison group.", "Small: 14 people could be assessed."],
    journals: ["jitc"],
  }),
  paper({
    id: "paper-nivolumab-adrenocortical-phase-2-jcem-2019", name: "Nivolumab in metastatic adrenocortical carcinoma: a phase 2 trial",
    pmid: "31276163", doi: "10.1210/jc.2019-00600", journal: "The Journal of Clinical Endocrinology and Metabolism", year: 2019, authors: "Carneiro BA, Konda B, Costa RB, et al.", nct: "NCT02720484",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [ADV, ACC], drugs: ["nivolumab"],
    tldr: "In a very small trial, the immune drug nivolumab held the cancer back only briefly for most people.",
    summary: "Single-group phase 2 trial of 10 people with metastatic adrenocortical carcinoma. Median progression-free survival was 1.8 months. The registry records that the trial was stopped because it did not meet the first stage requirements of its interim analysis.",
    whatItMeans: "Little activity in this small group.",
    caveats: ["No comparison group.", "10 people.", "Stopped early."],
  }),
  paper({
    id: "paper-avelumab-adrenocortical-javelin-jitc-2018", name: "Avelumab in previously treated adrenocortical carcinoma: a JAVELIN Solid Tumor cohort",
    pmid: "30348224", doi: "10.1186/s40425-018-0424-9", journal: "Journal for ImmunoTherapy of Cancer", year: 2018, authors: "Le Tourneau C, Hoimes C, Zarwan C, et al.", nct: "NCT01772004",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [ADV, ACC], drugs: ["avelumab"],
    tldr: "The immune drug avelumab shrank the cancer in a few people whose adrenal cancer had already had platinum chemotherapy.",
    summary: "50 people with metastatic adrenocortical carcinoma after platinum-based therapy, half of whom stayed on mitotane. The response rate was 6.0%, median progression-free survival 2.6 months and median overall survival 10.6 months.",
    whatItMeans: "Low response rate, with no comparison group.",
    caveats: ["No comparison group.", "Mitotane blood levels were not recorded."],
    journals: ["jitc"],
  }),
  paper({
    id: "paper-henning-gemcitabine-adrenocortical-jcem-2017", name: "Gemcitabine-based chemotherapy in adrenocortical carcinoma: a multicentre review",
    pmid: "29092062", doi: "10.1210/jc.2017-01624", journal: "The Journal of Clinical Endocrinology and Metabolism", year: 2017, authors: "Henning JEK, Deutschbein T, Altieri B, et al.",
    paperType: "observational", studyRole: "primary-report", cancers: [ADV, ACC], drugs: ["gemcitabine", "capecitabine"],
    tldr: "In routine care, gemcitabine chemotherapy helped some people for a while, and most progressed within months.",
    summary: "Retrospective study of 145 people with advanced adrenocortical carcinoma given gemcitabine-based chemotherapy, 132 of them with capecitabine. Median progression-free survival was 12 weeks. A partial response was seen in 4.9% and stable disease in 25.0%.",
    whatItMeans: "An option after first-line treatment, with modest effect.",
    caveats: ["Retrospective, with no comparison group."],
  }),
  paper({
    id: "paper-sperone-gemcitabine-fluoropyrimidine-adrenocortical-erc-2010", name: "Gemcitabine with 5-fluorouracil or capecitabine as later chemotherapy in adrenocortical carcinoma",
    pmid: "20410174", doi: "10.1677/ERC-09-0281", journal: "Endocrine-Related Cancer", year: 2010, authors: "Sperone P, Ferrero A, Daffara F, et al.",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [ADV, ACC], drugs: ["gemcitabine", "capecitabine", "mitotane"],
    tldr: "In a small trial of people already heavily treated, this chemotherapy stopped the cancer growing for a time in under half.",
    summary: "28 people with advanced adrenocortical carcinoma progressing after mitotane and one or two lines of chemotherapy received gemcitabine with 5-fluorouracil (the first six) or capecitabine, and stayed on mitotane. 46.3% had not progressed at four months. Median overall survival was 9.8 months.",
    whatItMeans: "A second or third-line choice, with no comparison group.",
    caveats: ["No comparison group.", "28 people."],
    journals: ["endocrine-related-cancer"],
  }),
  paper({
    id: "paper-esmo-euracan-adrenocortical-guideline-ann-oncol-2020", name: "ESMO-EURACAN guidelines on adrenocortical carcinomas and malignant phaeochromocytomas (2020)",
    pmid: "32861807", doi: "10.1016/j.annonc.2020.08.2099", journal: "Annals of Oncology", year: 2020, authors: "Fassnacht M, Assie G, Baudin E, et al.",
    paperType: "guideline", studyRole: "primary-report", cancers: [ACC, LOC, ADV],
    tldr: "A European guideline for this cancer. OnCo has not read its recommendations, so none are quoted from it.",
    summary: "PubMed holds no abstract for this guideline and the full text could not be read on 12 December 2026. A correction was published in Annals of Oncology in 2023.",
    whatItMeans: "Read the guideline itself for its recommendations.",
    caveats: ["Recommendations not read for OnCo."],
    journals: ["annals-of-oncology"],
  }),
];

type Trial = Omit<TrialInput, "kind" | "asOf">;
const trial = (t: Trial): TrialInput => ({ ...t, kind: "trial", asOf });

const trials: TrialInput[] = [
  trial({
    id: "firm-act", name: "FIRM-ACT", nct: "NCT00094497", phase: "3", status: "mixed", yearReported: 2012, sponsor: "Collaborative Group for Adrenocortical Carcinoma Treatment", enrolled: 304, started: "2004-06",
    setting: "Advanced adrenocortical carcinoma not removable by surgery, first chemotherapy: etoposide, doxorubicin and cisplatin with mitotane (EDP-mitotane) or streptozocin with mitotane",
    tldr: "EDP-mitotane shrank more tumours and held them back longer than streptozocin-mitotane, but did not clearly help people live longer.",
    summary: "An international randomised open-label phase 3 trial. People whose cancer progressed received the other regimen. The primary endpoint was overall survival, which did not differ significantly.",
    result: "Median overall survival 14.8 months with EDP-mitotane and 12.0 months with streptozocin-mitotane (hazard ratio 0.79, 95% CI 0.61 to 1.02, P = 0.07). Median progression-free survival 5.0 and 2.1 months.",
    outcomes: [
      { endpoint: "Overall survival", primary: true, unit: "months", arms: [{ name: "EDP-mitotane", value: 14.8 }, { name: "Streptozocin-mitotane", value: 12.0 }], hr: 0.79, ci: [0.61, 1.02], p: "0.07", source: "https://doi.org/10.1056/NEJMoa1200966" },
      { endpoint: "Progression-free survival", unit: "months", arms: [{ name: "EDP-mitotane", value: 5.0 }, { name: "Streptozocin-mitotane", value: 2.1 }], hr: 0.55, ci: [0.43, 0.69], p: "<0.001", source: "https://doi.org/10.1056/NEJMoa1200966" },
      { endpoint: "Objective response", unit: "%", arms: [{ name: "EDP-mitotane", value: 23.2 }, { name: "Streptozocin-mitotane", value: 9.2 }], p: "<0.001", source: "https://doi.org/10.1056/NEJMoa1200966" },
    ],
    drugs: ["etoposide", "doxorubicin", "cisplatin", "mitotane", "streptozocin"], cancers: [ADV, ACC],
    keyPapers: ["paper-firm-act-edp-mitotane-adrenocortical-carcinoma-nejm-2012"],
    links: [ct("NCT00094497"), doiLink("N Engl J Med 2012", "10.1056/NEJMoa1200966")],
  }),
  trial({
    id: "galacctic", name: "GALACCTIC", nct: "NCT00924989", phase: "3", status: "negative", yearReported: 2015, sponsor: "Astellas Pharma Inc", enrolled: 139, started: "2009-12",
    setting: "Locally advanced or metastatic adrenocortical carcinoma after mitotane and one or two other drug regimens at most: linsitinib or placebo",
    tldr: "Linsitinib did not help people live longer than placebo.",
    summary: "An international double-blind placebo-controlled phase 3 trial in nine countries. The registry required prior mitotane and one or two prior drug regimens, with mitotane given around surgery not counted.",
    result: "Negative: median overall survival 323 days with linsitinib and 356 days with placebo (hazard ratio 0.94, 95% CI 0.61 to 1.44, P = 0.77).",
    outcomes: [
      { endpoint: "Overall survival", primary: true, unit: "days", arms: [{ name: "Linsitinib", n: 90, value: 323 }, { name: "Placebo", n: 49, value: 356 }], hr: 0.94, ci: [0.61, 1.44], p: "0.77", source: "https://doi.org/10.1016/S1470-2045(15)70081-1" },
    ],
    drugs: ["linsitinib"], cancers: [ADV, ACC], companies: ["astellas"],
    keyPapers: ["paper-galacctic-linsitinib-adrenocortical-lancet-oncol-2015"],
    links: [ct("NCT00924989"), doiLink("Lancet Oncol 2015", "10.1016/S1470-2045(15)70081-1")],
  }),
];

const drugs: DrugInput[] = [
  {
    kind: "drug", asOf, id: "linsitinib", name: "Linsitinib", code: "OSI-906", modality: "Oral small-molecule kinase inhibitor", status: "negative",
    mechanism: "Blocks both the IGF-1 receptor and the insulin receptor.",
    tldr: "A tablet tested in advanced adrenal cancer that did not help people live longer than placebo.",
    summary: "Linsitinib (OSI-906) is an oral inhibitor of the IGF-1 receptor and the insulin receptor. In the phase 3 GALACCTIC trial in advanced adrenocortical carcinoma it did not increase overall survival over placebo, and the authors said it cannot be recommended for this group.",
    targets: ["igf1r"], companies: ["astellas"], cancers: [ACC], trials: ["galacctic"],
    links: [pubmed("25795408"), ct("NCT00924989")],
  },
];

const spike: Spike = {
  cancerId: ACC, patch: {}, entities: [...papers, ...trials, ...drugs],
  supplements: [
    { id: "paper-firm-act-edp-mitotane-adrenocortical-carcinoma-nejm-2012", trials: ["firm-act"], studyRole: "primary-report" },
    { id: "paper-adiuvo-adjuvant-mitotane-low-grade-acc-terzolo-lancet-diabetes-endocrinol-2023", studyRole: "primary-report" },
    { id: ACC, keyPapers: ["paper-galacctic-linsitinib-adrenocortical-lancet-oncol-2015", "paper-esmo-euracan-adrenocortical-guideline-ann-oncol-2020"], trials: ["firm-act", "galacctic"] },
    { id: LOC, keyPapers: ["paper-terzolo-adjuvant-mitotane-retrospective-nejm-2007", "paper-berruti-adjuvant-mitotane-long-term-jcem-2017", "paper-calabrese-adjuvant-mitotane-eur-j-endocrinol-2019"], trials: ["adiuvo", "adiuvo-2"] },
    { id: ADV, keyPapers: ["paper-cabozantinib-adrenocortical-phase-2-lancet-oncol-2024", "paper-pembrolizumab-adrenocortical-phase-2-jitc-2019", "paper-avelumab-adrenocortical-javelin-jitc-2018", "paper-nivolumab-adrenocortical-phase-2-jcem-2019", "paper-henning-gemcitabine-adrenocortical-jcem-2017", "paper-sperone-gemcitabine-fluoropyrimidine-adrenocortical-erc-2010", "paper-galacctic-linsitinib-adrenocortical-lancet-oncol-2015"], trials: ["firm-act", "galacctic"] },
  ],
};

export default spike;
