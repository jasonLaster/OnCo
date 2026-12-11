import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";
import { doi, pubmed } from "./tnbc-evidence-shared";

/**
 * Papers read for the adjuvant-treatment argument pilot on HER2-positive breast cancer with residual invasive disease
 * after neoadjuvant chemotherapy with HER2-directed treatment (src/data/reasoning/her2-residual). Each was resolved
 * through Europe PMC; titles, authors, journals, years, DOIs and PubMed ids are its metadata, and every figure is from
 * the indexed abstract, with the results and their verbatim sources in paper-results-her2-residual-2026-12.json.
 * Read December 2026.
 *
 * Papers the corpus already held are supplemented, not repeated: KATHERINE 2019 (paper-katherine-nejm-2019, given its
 * PubMed id here), DESTINY-Breast05 (paper-destiny-breast05-n-engl-j-med-2026), APHINITY 2017 and 2024, and the
 * residual cancer burden papers of Symmans 2017 and Yau 2022, whose HER2-positive results join the triple-negative
 * batch's entries for the same PubMed ids.
 */
const asOf = "2026-12-11";
const HER2 = ["breast-her2-positive", "her2-positive-early-breast-cancer"];
type P = Omit<PaperInput, "kind" | "asOf">;
const p = (x: P): PaperInput => ({ kind: "paper", asOf, tags: ["her2-evidence", "reasoning-pilot"], cancers: HER2, ...x });

export const her2ResidualAdjuvantPapers: PaperInput[] = [
  p({ id: "paper-geyer-survival-trastuzumab-emtansine-residual-2025",
    name: "Survival with Trastuzumab Emtansine in Residual HER2-Positive Breast Cancer",
    tldr: "After about eight years of follow-up, switching to T-DM1 after surgery for HER2-positive cancer left behind by pre-surgery treatment meant fewer recurrences and fewer deaths than continuing trastuzumab.",
    summary: "The prespecified final analysis of invasive disease-free survival and the second interim analysis of overall survival in KATHERINE, which randomised patients with HER2-positive early breast cancer and residual invasive disease after neoadjuvant taxane-based chemotherapy and trastuzumab to 14 cycles of T-DM1 or trastuzumab. At a median follow-up of 8.4 years the hazard ratio for invasive disease or death was 0.54 (95 percent confidence interval 0.44 to 0.66), with seven-year invasive disease-free survival of 80.8 against 67.1 percent. The hazard ratio for death was 0.66 (0.51 to 0.87, P = 0.003), with seven-year overall survival of 89.1 against 84.4 percent. Adverse events of grade 3 or higher occurred in 26.1 percent with T-DM1 and 15.7 percent with trastuzumab.",
    journal: "N Engl J Med",
    year: 2025,
    doi: "10.1056/NEJMoa2406070",
    pmid: "39813643",
    authors: "Geyer CE, Untch M, et al.",
    paperType: "rct",
    participants: 1486,
    studyRole: "updated-analysis",
    findings: ["Seven-year invasive disease-free survival was 80.8 percent with T-DM1 and 67.1 percent with trastuzumab (hazard ratio 0.54).", "Seven-year overall survival was 89.1 against 84.4 percent (hazard ratio 0.66, P = 0.003).", "Grade 3 or higher adverse events occurred in 26.1 against 15.7 percent."],
    whatItMeans: "T-DM1 after surgery for residual HER2-positive disease improves survival as well as delaying recurrence, which is the comparison DESTINY-Breast05 later used as its control.",
    caveats: ["The survival result is the second interim analysis.", "The abstract does not say how many patients had pertuzumab with their pre-surgery treatment.", "The full text, with its subgroup figure, was not read; only the abstract."],
    links: [doi("10.1056/NEJMoa2406070", "N Engl J Med 2025"), pubmed("39813643")],
    trials: ["katherine"],
    drugs: ["trastuzumab-emtansine", "trastuzumab"] }),
  p({ id: "paper-mamounas-adjuvant-t-dm1-subgroup-katherine-2021",
    name: "Adjuvant T-DM1 versus trastuzumab in patients with residual invasive disease after neoadjuvant therapy for HER2-positive breast cancer: subgroup analyses from KATHERINE",
    tldr: "In exploratory analyses of KATHERINE, T-DM1's benefit held whatever chemotherapy came before surgery, and platinum before surgery went with more low platelet counts on T-DM1.",
    summary: "Exploratory safety and efficacy analyses of KATHERINE (743 patients per arm). The hazard ratio for recurrence or death with T-DM1 against trastuzumab was 0.51 (95 percent confidence interval 0.38 to 0.67) after anthracycline-based and 0.43 (0.22 to 0.82) after anthracycline-free neoadjuvant chemotherapy; among patients presenting with cT1 cN0 tumours there were 0 against 6 invasive disease-free survival events, and in particularly high-risk groups the hazard ratios ranged from 0.43 to 0.72. Prior platinum was associated with more grade 3 to 4 thrombocytopenia in the T-DM1 arm (13.5 against 3.8 percent), without grade 3 or higher bleeding. The brain was more often the first site of recurrence with T-DM1 (5.9 against 4.3 percent), with no difference in the overall risk of a brain recurrence.",
    journal: "Ann Oncol",
    year: 2021,
    doi: "10.1016/j.annonc.2021.04.011",
    pmid: "33932503",
    authors: "Mamounas EP, Untch M, et al.",
    paperType: "rct",
    participants: 1486,
    studyRole: "secondary-analysis",
    findings: ["Hazard ratio 0.51 after anthracycline-based and 0.43 after anthracycline-free neoadjuvant chemotherapy.", "Grade 3 to 4 thrombocytopenia on T-DM1 was 13.5 percent after platinum and 3.8 percent without it.", "The brain was the first site of recurrence in 5.9 percent with T-DM1 and 4.3 percent with trastuzumab."],
    whatItMeans: "T-DM1's benefit in KATHERINE does not seem to depend on the chemotherapy given before surgery, and a platelet count is worth watching after platinum.",
    caveats: ["The authors call the analyses exploratory.", "The abstract does not say whether the brain-recurrence percentages are of all patients or of those who recurred."],
    links: [doi("10.1016/j.annonc.2021.04.011", "Ann Oncol 2021"), pubmed("33932503")],
    trials: ["katherine"],
    drugs: ["trastuzumab-emtansine", "trastuzumab"] }),
  p({ id: "paper-martin-neratinib-extenet-5-year-2017",
    name: "Neratinib after trastuzumab-based adjuvant therapy in HER2-positive breast cancer (ExteNET): 5-year analysis of a randomised, double-blind, placebo-controlled, phase 3 trial",
    tldr: "A year of neratinib tablets after a year of trastuzumab reduced invasive breast cancer events at five years, at the cost of severe diarrhoea in four in ten people who took it without preventive medicine.",
    summary: "ExteNET randomised 2840 women with HER2-positive early breast cancer who had completed neoadjuvant or adjuvant chemotherapy plus trastuzumab, between July 2009 and October 2011, to a year of neratinib 240 mg a day or placebo. At a median follow-up of 5.2 years there were 116 against 163 invasive disease-free survival events (stratified hazard ratio 0.73, 95 percent confidence interval 0.57 to 0.92); five-year invasive disease-free survival was 90.2 against 87.7 percent. Without diarrhoea prophylaxis, grade 3 diarrhoea affected 40 percent on neratinib and 2 percent on placebo.",
    journal: "Lancet Oncol",
    year: 2017,
    doi: "10.1016/S1470-2045(17)30717-9",
    pmid: "29146401",
    authors: "Martin M, Holmes FA, et al.",
    paperType: "rct",
    participants: 2840,
    studyRole: "updated-analysis",
    findings: ["Five-year invasive disease-free survival was 90.2 percent with neratinib and 87.7 percent with placebo (hazard ratio 0.73).", "Grade 3 diarrhoea occurred in 40 percent on neratinib without prophylaxis."],
    whatItMeans: "Neratinib adds a small reduction in recurrence after trastuzumab; patients in the trial had trastuzumab after surgery, not T-DM1, which KATHERINE later made the usual choice for residual disease.",
    caveats: ["Patients had trastuzumab-based treatment, not T-DM1, before neratinib.", "Randomisation was stratified by hormone receptor status, nodal status and trastuzumab schedule; residual disease after neoadjuvant therapy was not among them."],
    links: [doi("10.1016/S1470-2045(17)30717-9", "Lancet Oncol 2017"), pubmed("29146401")],
    drugs: ["neratinib", "trastuzumab"] }),
  p({ id: "paper-holmes-overall-survival-neratinib-extenet-2023",
    name: "Overall survival with neratinib after trastuzumab-based adjuvant therapy in HER2-positive breast cancer (ExteNET): A randomised, double-blind, placebo-controlled, phase 3 trial",
    tldr: "The final ExteNET analysis found no difference in overall survival between a year of neratinib and placebo after trastuzumab.",
    summary: "The final overall survival analysis of ExteNET's 2840 patients after a median follow-up of 8.1 years: 127 patients (8.9 percent) on neratinib and 137 (9.6 percent) on placebo had died. Eight-year overall survival was 90.1 against 90.2 percent (stratified hazard ratio 0.95, 95 percent confidence interval 0.75 to 1.21).",
    journal: "Eur J Cancer",
    year: 2023,
    doi: "10.1016/j.ejca.2023.02.002",
    pmid: "36898233",
    authors: "Holmes FA, Moy B, et al.",
    paperType: "rct",
    participants: 2840,
    studyRole: "updated-analysis",
    findings: ["Eight-year overall survival was 90.1 percent with neratinib and 90.2 percent with placebo (hazard ratio 0.95)."],
    whatItMeans: "Across the whole trial, neratinib's reduction in recurrence did not translate into longer survival.",
    caveats: ["Whole-trial result; subgroup survival results are in the hormone receptor-positive analysis."],
    links: [doi("10.1016/j.ejca.2023.02.002", "Eur J Cancer 2023"), pubmed("36898233")],
    drugs: ["neratinib", "trastuzumab"] }),
  p({ id: "paper-chan-final-efficacy-neratinib-hr-positive-2021",
    name: "Final Efficacy Results of Neratinib in HER2-positive Hormone Receptor-positive Early-stage Breast Cancer From the Phase III ExteNET Trial",
    tldr: "In hormone receptor-positive ExteNET patients who started neratinib within a year of trastuzumab, the 295 with residual disease after pre-surgery treatment had estimates that favoured neratinib but rest on few patients.",
    summary: "Descriptive analyses of ExteNET's hormone receptor-positive patients who started treatment within a year of trastuzumab (1334: 670 neratinib, 664 placebo) or later (297). In the first group, five-year invasive disease-free survival improved by 5.1 percentage points (hazard ratio 0.58, 95 percent confidence interval 0.41 to 0.82) and eight-year overall survival by 2.1 points (0.79, 0.55 to 1.13). Of 354 in that group who had neoadjuvant therapy, 295 had residual disease: the absolute gains were 7.4 points in five-year invasive disease-free survival (hazard ratio 0.60, 0.33 to 1.07) and 9.1 points in eight-year overall survival (0.47, 0.23 to 0.92).",
    journal: "Clin Breast Cancer",
    year: 2021,
    doi: "10.1016/j.clbc.2020.09.014",
    pmid: "33183970",
    authors: "Chan A, Moy B, et al.",
    paperType: "rct",
    participants: 2840,
    studyRole: "secondary-analysis",
    findings: ["In 295 hormone receptor-positive patients with residual disease, the invasive disease-free survival hazard ratio was 0.60 (0.33 to 1.07).", "In the same patients the overall survival hazard ratio was 0.47 (0.23 to 0.92)."],
    whatItMeans: "The residual-disease estimates favour neratinib but come from a descriptive subset of a subset, after trastuzumab rather than T-DM1.",
    caveats: ["Descriptive analyses of subgroups chosen by hormone receptor status and timing.", "Patients had trastuzumab-based treatment, not T-DM1, before neratinib."],
    links: [doi("10.1016/j.clbc.2020.09.014", "Clin Breast Cancer 2021"), pubmed("33183970")],
    drugs: ["neratinib", "trastuzumab"] }),
  p({ id: "paper-jia-adjuvant-t-dm1-versus-trastuzumab-pertuzumab-2026",
    name: "Adjuvant T-DM1 versus trastuzumab plus pertuzumab for residual disease after neoadjuvant dual HER2 blockade in HER2-positive early breast cancer: a multicenter real-world study",
    tldr: "In three Chinese centres, people with residual HER2-positive disease after trastuzumab and pertuzumab before surgery had fewer early recurrences if they chose T-DM1 rather than continuing both antibodies.",
    summary: "230 patients with residual disease after neoadjuvant chemotherapy with trastuzumab and pertuzumab, treated 2018 to 2024 at three centres in China, received adjuvant T-DM1 or trastuzumab plus pertuzumab. In the 212 whose chemotherapy had no anthracycline (89 T-DM1, 123 trastuzumab plus pertuzumab) there were 2 and 19 invasive disease-free survival events. Three-year invasive disease-free survival was 97.6 against 82.9 percent (multivariable hazard ratio 0.17, 95 percent confidence interval 0.04 to 0.75), and weighting, matching and penalized models agreed.",
    journal: "BMC Cancer",
    year: 2026,
    doi: "10.1186/s12885-026-16873-8",
    pmid: "43073908",
    authors: "Jia Y, Liang S, et al.",
    paperType: "real-world",
    participants: 230,
    findings: ["Three-year invasive disease-free survival was 97.6 percent with T-DM1 and 82.9 percent with trastuzumab plus pertuzumab (hazard ratio 0.17)."],
    whatItMeans: "The only comparison found of the two usual adjuvant choices after dual blockade favours T-DM1, but it is observational, small and early.",
    caveats: ["Treatment was chosen, not randomised.", "There were 21 events in the anthracycline-naive group.", "Results are reported at two and three years, and the hazard ratio is far larger than KATHERINE's randomised estimate."],
    links: [doi("10.1186/s12885-026-16873-8", "BMC Cancer 2026"), pubmed("43073908")],
    drugs: ["trastuzumab-emtansine", "trastuzumab", "pertuzumab"] }),
];

/**
 * Inbound links, so no paper is an orphan: KATHERINE's papers from its trial record, ExteNET's from neratinib (the
 * corpus holds no ExteNET trial record), Jia's from KATHERINE and from T-DM1. KATHERINE 2019 gets the PubMed id its
 * record lacked, which the results for 30516102 need to attach to it.
 */
const supplements: Spike["supplements"] = [
  { id: "paper-katherine-nejm-2019", pmid: "30516102" },
  { id: "katherine", keyPapers: ["paper-geyer-survival-trastuzumab-emtansine-residual-2025", "paper-mamounas-adjuvant-t-dm1-subgroup-katherine-2021", "paper-jia-adjuvant-t-dm1-versus-trastuzumab-pertuzumab-2026"] },
  { id: "neratinib", keyPapers: ["paper-martin-neratinib-extenet-5-year-2017", "paper-holmes-overall-survival-neratinib-extenet-2023", "paper-chan-final-efficacy-neratinib-hr-positive-2021"] },
  { id: "trastuzumab-emtansine", keyPapers: ["paper-geyer-survival-trastuzumab-emtansine-residual-2025", "paper-jia-adjuvant-t-dm1-versus-trastuzumab-pertuzumab-2026"] },
];

const spike: Spike = { cancerId: "breast-her2-positive", entities: her2ResidualAdjuvantPapers, patch: {}, supplements };
export default spike;
