import type { DrugInput, PaperInput, TrialInput } from "@/lib/schema";
import type { Spike } from "./index";

// Kaposi sarcoma papers, trials and one drug for src/data/reasoning/kaposi-sarcoma-treatment. PubMed abstracts and
// ClinicalTrials.gov records read on 2026-12-12. The ACTG A5263 report and trial record were already held and are
// only supplemented. The publications of the two 1998 liposomal doxorubicin trials, the 1996 liposomal daunorubicin
// trial and the 2010 paclitaxel comparison print no registry number, so those registry records are matched here on
// drugs, doses, schedule and sponsor. The 2018 erratum to the 2016 pomalidomide report could not be read.
const asOf = "2026-12-12";
const KS = "kaposi-sarcoma";
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });
const doiLink = (label: string, doi: string) => ({ label, url: `https://doi.org/${doi}` });
const pubmed = (pmid: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

function paper({ nct, ...p }: Omit<PaperInput, "kind" | "asOf" | "links"> & {
  pmid: string; doi: string; nct?: string;
}): PaperInput {
  return { ...p, kind: "paper", asOf, links: [doiLink(p.journal, p.doi), pubmed(p.pmid), ...(nct ? [ct(nct)] : [])] };
}

const ABV = ["doxorubicin", "bleomycin", "vincristine"];

const papers: PaperInput[] = [
  paper({
    id: "paper-northfelt-pld-abv-kaposi-jco-1998", name: "Liposomal doxorubicin against three-drug chemotherapy in advanced AIDS-related Kaposi sarcoma",
    pmid: "9667262", doi: "10.1200/JCO.1998.16.7.2445", journal: "Journal of Clinical Oncology", year: 1998, authors: "Northfelt DW, Dezube BJ, Thommes JA, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [KS], drugs: ["pegylated-liposomal-doxorubicin", ...ABV], trials: ["northfelt-pld-abv-kaposi"],
    tldr: "Liposomal doxorubicin shrank Kaposi sarcoma in more people than a three-drug mix, with less toxicity.",
    summary: "Randomised phase 3 trial in 258 people with advanced AIDS-related Kaposi sarcoma: pegylated liposomal doxorubicin 20 mg/m2 (133) or doxorubicin, bleomycin and vincristine (125) every 14 days for six cycles. The overall response rate was 45.9% against 24.8% (P < .001). The publication prints no registry number.",
    whatItMeans: "A randomised reason to prefer the single liposomal drug over the older mix when chemotherapy is needed. It reports response and clinical benefit, and its abstract reports no survival comparison.",
    caveats: ["Run before today's HIV treatment.", "The abstract reports no overall survival result."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-stewart-pld-bv-kaposi-jco-1998", name: "Liposomal doxorubicin against bleomycin and vincristine in HIV-related Kaposi sarcoma",
    pmid: "9469358", doi: "10.1200/JCO.1998.16.2.683", journal: "Journal of Clinical Oncology", year: 1998, authors: "Stewart S, Jablonowski H, Goebel FD, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [KS], drugs: ["pegylated-liposomal-doxorubicin", "bleomycin", "vincristine"], trials: ["stewart-pld-bv-kaposi"],
    tldr: "Liposomal doxorubicin shrank Kaposi sarcoma more often than bleomycin with vincristine, but lowered white cells more.",
    summary: "Randomised phase 3 trial in 241 people with HIV-related Kaposi sarcoma: pegylated liposomal doxorubicin 20 mg/m2 (121) or bleomycin and vincristine (120) every 3 weeks for six cycles. Response was 58.7% against 23.3% (P < .001). More people stopped bleomycin and vincristine early because of an adverse event (26.7% against 10.7%).",
    whatItMeans: "Liposomal doxorubicin was more active. It causes more low white cell counts, and the older pair more nerve damage.",
    caveats: ["Run before today's HIV treatment.", "The abstract reports no overall survival result."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-gill-liposomal-daunorubicin-abv-kaposi-jco-1996", name: "Liposomal daunorubicin against three-drug chemotherapy in AIDS-related Kaposi sarcoma",
    pmid: "8708728", doi: "10.1200/JCO.1996.14.8.2353", journal: "Journal of Clinical Oncology", year: 1996, authors: "Gill PS, Wernz J, Scadden DT, et al.", nct: "NCT00002093",
    paperType: "rct", studyRole: "primary-report", cancers: [KS], drugs: ["liposomal-daunorubicin", ...ABV], trials: ["gill-daunoxome-abv-kaposi"],
    tldr: "Liposomal daunorubicin worked about as often as a three-drug mix, with less hair loss and nerve damage.",
    summary: "Randomised phase 3 trial: 232 people with advanced AIDS-related Kaposi sarcoma, 227 treated (116 with liposomal daunorubicin 40 mg/m2, 111 with doxorubicin, bleomycin and vincristine). Response was 25% against 28% and median survival 369 against 342 days (P = .19), neither a significant difference. Severe neutropenia was more frequent with liposomal daunorubicin.",
    whatItMeans: "An older alternative of similar activity. openFDA lists the product used, DaunoXome, as discontinued.",
    caveats: ["Run before today's HIV treatment.", "A similar result is not proof of equivalence."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-cianfrocca-paclitaxel-pld-kaposi-cancer-2010", name: "Paclitaxel against liposomal doxorubicin in advanced HIV-associated Kaposi sarcoma",
    pmid: "20564162", doi: "10.1002/cncr.25362", journal: "Cancer", year: 2010, authors: "Cianfrocca M, Lee S, Von Roenn J, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [KS], drugs: ["paclitaxel", "pegylated-liposomal-doxorubicin"], trials: ["e1d96-paclitaxel-pld-kaposi"],
    tldr: "Paclitaxel and liposomal doxorubicin both eased pain and swelling; the small trial could not tell them apart.",
    summary: "Randomised trial with 73 analysable people enrolled from 1998 to 2002 (36 on paclitaxel 100 mg/m2 every 2 weeks, 37 on pegylated liposomal doxorubicin 20 mg/m2 every 3 weeks). Response was 56% against 46%, median progression-free survival 17.5 against 12.2 months and 2-year survival 79% against 78%, none significantly different. Grade 3 to 5 toxicity was 84% against 66% (P = .077).",
    whatItMeans: "Either drug is a reasonable choice; side effects and access help decide.",
    caveats: ["73 people is too few to show that two drugs are equivalent.", "The publication prints no registry number."],
  }),
  paper({
    id: "paper-actg-a5264-etoposide-kaposi-cid-2018", name: "Immediate or as-needed oral etoposide with HIV treatment for mild-to-moderate Kaposi sarcoma",
    pmid: "29365083", doi: "10.1093/cid/ciy044", journal: "Clinical Infectious Diseases", year: 2018, authors: "Hosseinipour MC, Kang M, Krown SE, et al.", nct: "NCT01352117",
    paperType: "rct", studyRole: "primary-report", cancers: [KS], drugs: ["etoposide"], trials: ["actg-a5264"],
    tldr: "Adding chemotherapy tablets at once to HIV treatment gave early benefits that had faded by 48 weeks.",
    summary: "Randomised trial in Africa and South America in 190 adults with mild-to-moderate Kaposi sarcoma starting antiretroviral therapy: therapy alone with oral etoposide if the sarcoma progressed (94), or with etoposide from the start (96). The week-48 outcome did not differ (P = .91). Time to progression, immune reconstitution inflammatory syndrome and time to response favoured immediate etoposide. 25 people (13%) died.",
    whatItMeans: "Starting HIV treatment alone and keeping chemotherapy for those who progress is a reasonable path in limited disease, with close follow-up.",
    caveats: ["The authors report high mortality and low tumour response in both groups.", "Oral etoposide is not the chemotherapy used for advanced disease."],
  }),
  paper({
    id: "paper-kaart-haart-chemotherapy-kaposi-jaids-2012", name: "KAART: HIV treatment with or without chemotherapy for HIV-associated Kaposi sarcoma in South Africa",
    pmid: "22395672", doi: "10.1097/QAI.0b013e318251aedd", journal: "Journal of Acquired Immune Deficiency Syndromes", year: 2012, authors: "Mosam A, Shaik F, Uldrick TS, et al.", nct: "NCT00380770",
    paperType: "rct", studyRole: "primary-report", cancers: [KS], drugs: ABV.concat("etoposide"), trials: ["kaart"],
    tldr: "Adding chemotherapy to HIV treatment shrank more Kaposi sarcoma, but survival at one year was no different.",
    summary: "Open-label randomised trial in Durban in 112 people starting HIV treatment who had no symptomatic visceral disease or fungating lesions: antiretroviral therapy alone (59) or with bleomycin, doxorubicin and vincristine, or oral etoposide when those were unavailable (53). Overall response at 12 months was 39% against 66% (difference 27%, P = 0.005). 77% were alive, with no survival difference (P = 0.49).",
    whatItMeans: "Chemotherapy adds response. HIV treatment alone still did a great deal.",
    caveats: ["Open-label, one hospital.", "People needing urgent chemotherapy were not included."],
  }),
  paper({
    id: "paper-martin-carbonero-pld-haart-kaposi-aids-2004", name: "Liposomal doxorubicin added to HIV treatment in moderate-to-advanced Kaposi sarcoma",
    pmid: "15280789", doi: "10.1097/01.aids.0000131385.60974.b9", journal: "AIDS", year: 2004, authors: "Martin-Carbonero L, Barrios A, Saballs P, et al.",
    paperType: "rct", studyRole: "primary-report", cancers: [KS], drugs: ["pegylated-liposomal-doxorubicin"], trials: ["martin-carbonero-pld-kaposi"],
    tldr: "In a small trial, more people responded when liposomal doxorubicin was added to HIV treatment.",
    summary: "28 people with HIV and moderate-to-advanced Kaposi sarcoma, new to antiretroviral therapy or with it failing, were randomly chosen to start a new regimen with or without pegylated liposomal doxorubicin. After 48 weeks the response rate was 76% against 20%.",
    whatItMeans: "HIV treatment alone may not be enough when the sarcoma is more advanced.",
    caveats: ["28 people.", "The abstract reports no survival result."],
  }),
  paper({
    id: "paper-polizzotto-pomalidomide-kaposi-jco-2016", name: "Pomalidomide for symptomatic Kaposi sarcoma with and without HIV: first report",
    pmid: "27863194", doi: "10.1200/JCO.2016.69.3812", journal: "Journal of Clinical Oncology", year: 2016, authors: "Polizzotto MN, Uldrick TS, Wyvill KM, et al.", nct: "NCT01495598",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [KS], drugs: ["pomalidomide"], trials: ["nci-pomalidomide-kaposi"],
    tldr: "The first report of the tablet pomalidomide in Kaposi sarcoma, with responses in people with and without HIV.",
    summary: "Single-group phase 1/2 trial of 22 people with symptomatic Kaposi sarcoma on pomalidomide 5 mg on days 1 to 21 of 28. 16 responded (73%). The later report of the full cohort of 28 people replaces these figures.",
    whatItMeans: "Read the 2022 full-cohort report for the current figures.",
    caveats: ["No comparison group.", "A correction was published in 2018; OnCo could not read it, so no figure here rests on this report."],
    journals: ["jco"],
  }),
  paper({
    id: "paper-ramaswami-pomalidomide-kaposi-clin-cancer-res-2022", name: "Pomalidomide for Kaposi sarcoma with and without HIV: the full cohort and long-term outcomes",
    pmid: "34862247", doi: "10.1158/1078-0432.CCR-21-3364", journal: "Clinical Cancer Research", year: 2022, authors: "Ramaswami R, Polizzotto MN, Lurain K, et al.", nct: "NCT01495598",
    paperType: "nonrandomized-trial", studyRole: "updated-analysis", cancers: [KS], drugs: ["pomalidomide"], trials: ["nci-pomalidomide-kaposi"],
    tldr: "Most people on the tablet pomalidomide had their Kaposi sarcoma shrink, with or without HIV.",
    summary: "28 people (18 with HIV, 21 with advanced T1 disease) took pomalidomide 5 mg on days 1 to 21 of 28 with aspirin, and those with HIV had antiretroviral therapy. The overall response rate was 71% (95% CI 51 to 87): 12 of 18 with HIV and 8 of 10 without. Median progression-free survival was 10.2 months. Half had grade 3 neutropenia.",
    whatItMeans: "An oral option that spares cumulative chemotherapy toxicity. There is no comparison group.",
    caveats: ["One centre, no comparison group.", "28 people."],
    journals: ["clinical-cancer-research"],
  }),
  paper({
    id: "paper-delyon-pembrolizumab-classic-endemic-kaposi-lancet-oncol-2022", name: "Pembrolizumab in classic or endemic Kaposi sarcoma",
    pmid: "35279271", doi: "10.1016/S1470-2045(22)00097-3", journal: "The Lancet Oncology", year: 2022, authors: "Delyon J, Biard L, Renaud M, et al.", nct: "NCT03469804",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [KS], drugs: ["pembrolizumab"], trials: ["kapkey"],
    tldr: "In a small trial, the immune drug pembrolizumab shrank classic or endemic Kaposi sarcoma in most people.",
    summary: "Single-group phase 2 trial in 3 French hospitals: 17 adults (8 classic, 9 endemic) with progressive skin disease needing systemic treatment, on pembrolizumab 200 mg every 3 weeks for up to 6 months. 2 had a complete and 10 a partial response (71%, 95% CI 44 to 90). Treatment-related adverse events occurred in 13, two of them grade 3.",
    whatItMeans: "Promising for classic and endemic disease. It says nothing about people with HIV or a transplant, who were not studied.",
    caveats: ["No comparison group.", "17 people.", "People with HIV or an organ transplant could not join."],
    journals: ["lancet-oncology"],
  }),
  paper({
    id: "paper-zer-nivolumab-ipilimumab-classic-kaposi-ann-oncol-2022", name: "Nivolumab and ipilimumab in previously treated classic Kaposi sarcoma",
    pmid: "35339649", doi: "10.1016/j.annonc.2022.03.012", journal: "Annals of Oncology", year: 2022, authors: "Zer A, Icht O, Yosef L, et al.", nct: "NCT03219671",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [KS], drugs: ["nivolumab", "ipilimumab"], trials: ["zer-nivolumab-ipilimumab-kaposi"],
    tldr: "In a small trial, two immune drugs together shrank classic Kaposi sarcoma in most men who had been treated before.",
    summary: "Single-group phase 2 trial of 18 men (median age 76.5) with progressive classic Kaposi sarcoma after at least one systemic treatment, on nivolumab 240 mg every 2 weeks and ipilimumab 1 mg/kg every 6 weeks. The response rate by RECIST 1.1 was 87%, progression-free survival at 6 months 76.5%, and 4 people (22%) had grade 3 to 4 adverse events.",
    whatItMeans: "A possible option after other treatment, not proven against anything.",
    caveats: ["No comparison group.", "18 people, all male.", "People with HIV, immunosuppression or active autoimmune disease could not join."],
    journals: ["annals-of-oncology"],
  }),
  paper({
    id: "paper-stallone-sirolimus-kidney-transplant-kaposi-nejm-2005", name: "Switching from ciclosporin to sirolimus for Kaposi sarcoma after kidney transplant",
    pmid: "15800227", doi: "10.1056/NEJMoa042831", journal: "New England Journal of Medicine", year: 2005, authors: "Stallone G, Schena A, Infante B, et al.",
    paperType: "nonrandomized-trial", studyRole: "primary-report", cancers: [KS], drugs: ["sirolimus"], trials: ["stallone-sirolimus-kaposi"],
    tldr: "Kidney transplant patients changed from one anti-rejection drug to sirolimus saw their skin Kaposi sarcoma clear.",
    summary: "Ciclosporin was stopped and sirolimus started in 15 kidney transplant recipients with biopsy-proven Kaposi sarcoma. All skin lesions had gone by 3 months and remission was confirmed on biopsy at 6 months. There were no acute rejection episodes and no change in graft function.",
    whatItMeans: "The basis for changing immunosuppression to an mTOR inhibitor. It was 15 people with skin disease and a kidney graft, with no comparison group.",
    caveats: ["No comparison group.", "15 kidney transplant recipients; other organs were not studied."],
    journals: ["nejm"],
  }),
  paper({
    id: "paper-edf-eado-eortc-kaposi-guideline-ejc-2019", name: "European consensus guideline on Kaposi sarcoma (EDF/EADO/EORTC)",
    pmid: "31096150", doi: "10.1016/j.ejca.2018.12.036", journal: "European Journal of Cancer", year: 2019, authors: "Lebbe C, Garbe C, Stratigos AJ, et al.",
    paperType: "guideline", studyRole: "primary-report", cancers: [KS], drugs: ["pegylated-liposomal-doxorubicin", "paclitaxel", "sirolimus"],
    tldr: "European specialists' advice on treating each type of Kaposi sarcoma.",
    summary: "Consensus guideline. Local treatments for localised lesions; pegylated liposomal doxorubicin or paclitaxel first-line for extensive disease; antiretroviral therapy first in AIDS-related disease; less immunosuppression and a switch to an mTOR inhibitor after transplant.",
    whatItMeans: "Agreed practice where trials are few. OnCo read the abstract.",
    caveats: ["Expert consensus, not a trial.", "Only the abstract was read for OnCo."],
    journals: ["european-journal-of-cancer"],
  }),
];

type Trial = Omit<TrialInput, "kind" | "asOf">;
const trial = (t: Trial): TrialInput => ({ ...t, kind: "trial", asOf });

const src = (doi: string) => `https://doi.org/${doi}`;
const D = {
  northfelt: "10.1200/JCO.1998.16.7.2445", stewart: "10.1200/JCO.1998.16.2.683", gill: "10.1200/JCO.1996.14.8.2353", e1d96: "10.1002/cncr.25362",
  a5264: "10.1093/cid/ciy044", kaart: "10.1097/QAI.0b013e318251aedd", martin: "10.1097/01.aids.0000131385.60974.b9", pom: "10.1158/1078-0432.CCR-21-3364",
  delyon: "10.1016/S1470-2045(22)00097-3", zer: "10.1016/j.annonc.2022.03.012", stallone: "10.1056/NEJMoa042831",
};

const trials: TrialInput[] = [
  trial({
    id: "northfelt-pld-abv-kaposi", name: "Northfelt: liposomal doxorubicin or ABV", nct: "NCT00002318", phase: "3", status: "positive", yearReported: 1998, sponsor: "Sequus Pharmaceuticals",
    enrolled: 258, enrolledBasis: "randomised", enrolledNote: "The publication reports 258 people randomised; the matching registry record gives 225. The publication prints no registry number, so the match is on drugs and schedule.",
    setting: "Advanced AIDS-related Kaposi sarcoma needing chemotherapy",
    tldr: "Liposomal doxorubicin shrank the sarcoma in more people than a three-drug mix.",
    summary: "Randomised phase 3 trial of pegylated liposomal doxorubicin against doxorubicin, bleomycin and vincristine every 14 days.",
    result: "Response 45.9% with pegylated liposomal doxorubicin and 24.8% with doxorubicin, bleomycin and vincristine (P < .001).",
    outcomes: [{ endpoint: "Objective response", primary: true, unit: "%", arms: [{ name: "Pegylated liposomal doxorubicin", n: 133, value: 45.9 }, { name: "Doxorubicin, bleomycin and vincristine", n: 125, value: 24.8 }], p: "<0.001", source: src(D.northfelt) }],
    drugs: ["pegylated-liposomal-doxorubicin", ...ABV], cancers: [KS], keyPapers: ["paper-northfelt-pld-abv-kaposi-jco-1998"],
    links: [ct("NCT00002318"), doiLink("J Clin Oncol 1998", D.northfelt)],
  }),
  trial({
    id: "stewart-pld-bv-kaposi", name: "Stewart: liposomal doxorubicin or bleomycin and vincristine", nct: "NCT00002105", phase: "3", status: "positive", yearReported: 1998, sponsor: "Sequus Pharmaceuticals",
    enrolled: 241, enrolledBasis: "randomised", enrolledNote: "The publication reports 241 people randomised; the matching registry record gives 220. The publication prints no registry number, so the match is on drugs and schedule.",
    setting: "HIV-related Kaposi sarcoma needing chemotherapy",
    tldr: "Liposomal doxorubicin shrank the sarcoma more often than bleomycin with vincristine.",
    summary: "Randomised phase 3 trial of pegylated liposomal doxorubicin against bleomycin and vincristine every 3 weeks for six cycles.",
    result: "Response 58.7% with pegylated liposomal doxorubicin and 23.3% with bleomycin and vincristine (P < .001).",
    outcomes: [
      { endpoint: "Objective response", primary: true, unit: "%", arms: [{ name: "Pegylated liposomal doxorubicin", n: 121, value: 58.7 }, { name: "Bleomycin and vincristine", n: 120, value: 23.3 }], p: "<0.001", source: src(D.stewart) },
      { endpoint: "Stopped early because of an adverse event", unit: "%", arms: [{ name: "Pegylated liposomal doxorubicin", value: 10.7 }, { name: "Bleomycin and vincristine", value: 26.7 }], source: src(D.stewart) },
    ],
    drugs: ["pegylated-liposomal-doxorubicin", "bleomycin", "vincristine"], cancers: [KS], keyPapers: ["paper-stewart-pld-bv-kaposi-jco-1998"],
    links: [ct("NCT00002105"), doiLink("J Clin Oncol 1998", D.stewart)],
  }),
  trial({
    id: "gill-daunoxome-abv-kaposi", name: "Gill: liposomal daunorubicin or ABV", nct: "NCT00002093", phase: "3", status: "mixed", yearReported: 1996, sponsor: "Nexstar Pharmaceuticals",
    enrolled: 232, enrolledBasis: "randomised", enrolledNote: "The publication reports 232 people randomised and 227 treated; the registry record gives no enrolment figure.",
    setting: "Advanced AIDS-related Kaposi sarcoma, first systemic treatment",
    tldr: "Liposomal daunorubicin worked about as often as a three-drug mix.",
    summary: "Randomised phase 3 trial of liposomal daunorubicin against doxorubicin, bleomycin and vincristine every 2 weeks.",
    result: "Response 25% and 28%, median survival 369 and 342 days (P = .19): no significant difference.",
    outcomes: [
      { endpoint: "Objective response", primary: true, unit: "%", arms: [{ name: "Liposomal daunorubicin", n: 116, value: 25 }, { name: "Doxorubicin, bleomycin and vincristine", n: 111, value: 28 }], source: src(D.gill) },
      { endpoint: "Overall survival", unit: "days", arms: [{ name: "Liposomal daunorubicin", value: 369 }, { name: "Doxorubicin, bleomycin and vincristine", value: 342 }], p: "0.19", source: src(D.gill) },
    ],
    drugs: ["liposomal-daunorubicin", ...ABV], cancers: [KS], keyPapers: ["paper-gill-liposomal-daunorubicin-abv-kaposi-jco-1996"],
    links: [ct("NCT00002093"), doiLink("J Clin Oncol 1996", D.gill)],
  }),
  trial({
    id: "e1d96-paclitaxel-pld-kaposi", name: "E1D96: paclitaxel or liposomal doxorubicin", nct: "NCT00003350", phase: "3", status: "mixed", yearReported: 2010, sponsor: "National Cancer Institute (NCI)", started: "1999-03",
    enrolled: 73, enrolledBasis: "analysed", enrolledNote: "The publication reports 73 analysable people; the registry record gives an estimate of 240. The publication prints no registry number and reports enrolment from 1998, so the match is on the two drugs and the population.",
    setting: "Advanced HIV-associated Kaposi sarcoma",
    tldr: "Paclitaxel and liposomal doxorubicin gave similar results in a trial much smaller than planned.",
    summary: "Randomised comparison of paclitaxel every 2 weeks and pegylated liposomal doxorubicin every 3 weeks.",
    result: "Response 56% and 46% (P = .49), median progression-free survival 17.5 and 12.2 months (P = .66), 2-year survival 79% and 78% (P = .75).",
    outcomes: [
      { endpoint: "Objective response", primary: true, unit: "%", arms: [{ name: "Paclitaxel", n: 36, value: 56 }, { name: "Pegylated liposomal doxorubicin", n: 37, value: 46 }], p: "0.49", source: src(D.e1d96) },
      { endpoint: "Progression-free survival", unit: "months", arms: [{ name: "Paclitaxel", value: 17.5 }, { name: "Pegylated liposomal doxorubicin", value: 12.2 }], p: "0.66", source: src(D.e1d96) },
    ],
    drugs: ["paclitaxel", "pegylated-liposomal-doxorubicin"], cancers: [KS], keyPapers: ["paper-cianfrocca-paclitaxel-pld-kaposi-cancer-2010"],
    links: [ct("NCT00003350"), doiLink("Cancer 2010", D.e1d96)],
  }),
  trial({
    id: "actg-a5264", name: "ACTG A5264 / AMC 067 (REACT-KS)", nct: "NCT01352117", phase: "3", status: "mixed", yearReported: 2018, sponsor: "Advancing Clinical Therapeutics Globally for HIV/AIDS and Other Infections", enrolled: 192, started: "2011-11-18",
    setting: "Mild-to-moderate AIDS-associated Kaposi sarcoma, starting antiretroviral therapy, in Africa and South America",
    tldr: "Immediate chemotherapy tablets gave early benefits that had gone by 48 weeks.",
    summary: "Randomised trial of antiretroviral therapy with oral etoposide as needed against antiretroviral therapy with immediate oral etoposide.",
    result: "Response at week 48 was 30% as needed and 32.5% immediate; the ordinal outcome did not differ (P = .91). Time to progression favoured immediate etoposide (P = .021).",
    outcomes: [{ endpoint: "Response at week 48", unit: "%", arms: [{ name: "Antiretroviral therapy, etoposide as needed", n: 94, value: 30 }, { name: "Antiretroviral therapy with immediate etoposide", n: 96, value: 32.5 }], source: src(D.a5264) }],
    drugs: ["etoposide"], cancers: [KS], keyPapers: ["paper-actg-a5264-etoposide-kaposi-cid-2018"],
    links: [ct("NCT01352117"), doiLink("Clin Infect Dis 2018", D.a5264)],
  }),
  trial({
    id: "kaart", name: "KAART", nct: "NCT00380770", phase: "4", status: "positive", yearReported: 2012, sponsor: "University of KwaZulu", enrolled: 112, started: "2003-01",
    setting: "HIV-associated Kaposi sarcoma not needing urgent chemotherapy, no previous antiretroviral therapy, South Africa",
    tldr: "Chemotherapy added to HIV treatment shrank more sarcomas; survival was the same at one year.",
    summary: "Open-label randomised trial of antiretroviral therapy with or without chemotherapy.",
    result: "12-month response 39% with antiretroviral therapy and 66% with chemotherapy added (P = 0.005); no survival difference (P = 0.49).",
    outcomes: [{ endpoint: "Response at 12 months", primary: true, unit: "%", arms: [{ name: "Antiretroviral therapy", n: 59, value: 39 }, { name: "Antiretroviral therapy and chemotherapy", n: 53, value: 66 }], p: "0.005", source: src(D.kaart) }],
    drugs: ABV.concat("etoposide"), cancers: [KS], keyPapers: ["paper-kaart-haart-chemotherapy-kaposi-jaids-2012"],
    links: [ct("NCT00380770"), doiLink("J Acquir Immune Defic Syndr 2012", D.kaart)],
  }),
  trial({
    id: "martin-carbonero-pld-kaposi", name: "Liposomal doxorubicin with HIV treatment (Spain)", phase: "not-applicable", status: "positive", yearReported: 2004, enrolled: 28,
    setting: "Moderate-to-advanced HIV-associated Kaposi sarcoma, starting or changing antiretroviral therapy",
    tldr: "More people responded when liposomal doxorubicin was added to HIV treatment.",
    summary: "Small randomised trial; the abstract names no phase and no registry record was found.",
    result: "Response at 48 weeks 76% with pegylated liposomal doxorubicin added and 20% with antiretroviral therapy alone.",
    outcomes: [{ endpoint: "Response at 48 weeks", unit: "%", arms: [{ name: "Antiretroviral therapy and liposomal doxorubicin", value: 76 }, { name: "Antiretroviral therapy", value: 20 }], source: src(D.martin) }],
    drugs: ["pegylated-liposomal-doxorubicin"], cancers: [KS], keyPapers: ["paper-martin-carbonero-pld-haart-kaposi-aids-2004"],
    links: [doiLink("AIDS 2004", D.martin), pubmed("15280789")],
  }),
  trial({
    id: "nci-pomalidomide-kaposi", name: "NCI pomalidomide trial in Kaposi sarcoma", nct: "NCT01495598", phase: "1/2", status: "positive", yearReported: 2022, sponsor: "National Cancer Institute (NCI)", enrolled: 28, started: "2012-01-10",
    setting: "Symptomatic Kaposi sarcoma, with or without HIV",
    tldr: "Most people on pomalidomide had their sarcoma shrink.",
    summary: "Single-group phase 1/2 trial of pomalidomide on days 1 to 21 of each 28-day cycle.",
    result: "Response 71% (95% CI 51 to 87) in 28 people; median progression-free survival 10.2 months.",
    outcomes: [{ endpoint: "Objective response", primary: true, unit: "%", arms: [{ name: "Pomalidomide", n: 28, value: 71 }], source: src(D.pom) }],
    drugs: ["pomalidomide"], cancers: [KS], keyPapers: ["paper-ramaswami-pomalidomide-kaposi-clin-cancer-res-2022", "paper-polizzotto-pomalidomide-kaposi-jco-2016"],
    links: [ct("NCT01495598"), doiLink("Clin Cancer Res 2022", D.pom)],
  }),
  trial({
    id: "kapkey", name: "KAPKEY", nct: "NCT03469804", phase: "2", status: "positive", yearReported: 2022, sponsor: "Assistance Publique - Hôpitaux de Paris", enrolled: 17, started: "2018-07-01",
    setting: "Classic or endemic Kaposi sarcoma with progressive skin disease needing systemic treatment",
    tldr: "Pembrolizumab shrank the sarcoma in most of a small group.",
    summary: "Single-group phase 2 trial of pembrolizumab every 3 weeks for up to 6 months.",
    result: "Response 71% (95% CI 44 to 90) in 17 people.",
    outcomes: [{ endpoint: "Best overall response within 6 months", primary: true, unit: "%", arms: [{ name: "Pembrolizumab", n: 17, value: 71 }], source: src(D.delyon) }],
    drugs: ["pembrolizumab"], cancers: [KS], keyPapers: ["paper-delyon-pembrolizumab-classic-endemic-kaposi-lancet-oncol-2022"],
    links: [ct("NCT03469804"), doiLink("Lancet Oncol 2022", D.delyon)],
  }),
  trial({
    id: "zer-nivolumab-ipilimumab-kaposi", name: "Nivolumab and ipilimumab in classic Kaposi sarcoma", nct: "NCT03219671", phase: "2", status: "positive", yearReported: 2022, sponsor: "Alona Zer", started: "2018-04-01",
    enrolled: 18, enrolledBasis: "registered", enrolledNote: "The publication reports 18 men enrolled; the registry record gives an estimate of 20.",
    setting: "Progressive classic Kaposi sarcoma after at least one systemic treatment",
    tldr: "Two immune drugs together shrank the sarcoma in most of a small group.",
    summary: "Single-group phase 2 trial of nivolumab every 2 weeks and ipilimumab every 6 weeks for up to 24 months.",
    result: "Response 87% by RECIST 1.1; 6-month progression-free survival 76.5%.",
    outcomes: [{ endpoint: "Objective response", primary: true, unit: "%", arms: [{ name: "Nivolumab and ipilimumab", n: 18, value: 87 }], source: src(D.zer) }],
    drugs: ["nivolumab", "ipilimumab"], cancers: [KS], keyPapers: ["paper-zer-nivolumab-ipilimumab-classic-kaposi-ann-oncol-2022"],
    links: [ct("NCT03219671"), doiLink("Ann Oncol 2022", D.zer)],
  }),
  trial({
    id: "stallone-sirolimus-kaposi", name: "Sirolimus switch after kidney transplant", phase: "not-applicable", status: "positive", yearReported: 2005, enrolled: 15,
    setting: "Kaposi sarcoma in kidney transplant recipients on ciclosporin",
    tldr: "Skin lesions cleared after the switch to sirolimus.",
    summary: "Single group of 15 people whose ciclosporin was stopped and sirolimus started. No registry record was found.",
    result: "All skin lesions gone at 3 months in 15 of 15, confirmed on biopsy at 6 months, with no acute rejection.",
    outcomes: [{ endpoint: "Skin lesions cleared at 3 months", unit: "%", arms: [{ name: "Sirolimus", n: 15, value: 100 }], source: src(D.stallone) }],
    drugs: ["sirolimus"], cancers: [KS], keyPapers: ["paper-stallone-sirolimus-kidney-transplant-kaposi-nejm-2005"],
    links: [doiLink("N Engl J Med 2005", D.stallone), pubmed("15800227")],
  }),
  trial({
    id: "amc-114", name: "AMC-114: paclitaxel or liposomal doxorubicin in resource-limited settings", nct: "NCT05411237", phase: "3", status: "planned", sponsor: "AIDS Malignancy Consortium", enrolled: 130, started: "2026-09", startedType: "estimated",
    setting: "HIV-associated Kaposi sarcoma, T1 or T0 progressing after at least 12 weeks of antiretroviral therapy",
    tldr: "A planned trial comparing the two main chemotherapy drugs where resources are limited.",
    summary: "Non-inferiority trial of pegylated liposomal doxorubicin and paclitaxel. The registry listed it as not yet recruiting on 12 December 2026.",
    design: "non-inferiority",
    drugs: ["paclitaxel", "pegylated-liposomal-doxorubicin"], cancers: [KS],
    links: [ct("NCT05411237")],
  }),
];

const drugs: DrugInput[] = [
  {
    kind: "drug", asOf, id: "liposomal-daunorubicin", name: "Liposomal daunorubicin", brand: "DaunoXome", modality: "Liposomal anthracycline chemotherapy", status: "historic",
    mechanism: "Daunorubicin, a drug that damages the DNA of dividing cells, carried inside liposomes.",
    tldr: "A chemotherapy studied for AIDS-related Kaposi sarcoma; the United States product is listed as discontinued.",
    summary: "Liposomal daunorubicin was sold as DaunoXome. openFDA records its first approval under NDA 050704 on 8 April 1996 and listed its marketing status as discontinued on 12 December 2026. In a randomised trial in AIDS-related Kaposi sarcoma its activity was similar to doxorubicin, bleomycin and vincristine.",
    cancers: [KS], trials: ["gill-daunoxome-abv-kaposi"],
    links: [{ label: "openFDA NDA050704", url: "https://api.fda.gov/drug/drugsfda.json?search=application_number:NDA050704" }, pubmed("8708728")],
  },
];

const spike: Spike = {
  cancerId: KS, patch: {}, entities: [...papers, ...trials, ...drugs],
  supplements: [
    { id: "paper-actg-a5263-kaposi-sarcoma-resource-limited-krown-lancet-2020", studyRole: "primary-report" },
    {
      id: KS,
      keyPapers: papers.map((p) => p.id),
      trials: [...trials.map((t) => t.id), "actg-a5263"],
    },
  ],
};

export default spike;
