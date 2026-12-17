import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-17";
const p = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });
const pubmed = (id: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });
const pmc = (id: string) => ({ label: "PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });

const calculator = "paper-polley-tnbc-clinical-calculator-breast-cancer-res-treat-2021";
const ki67 = "paper-zhu-ki-67-prognostic-predictive-tnbc-sci-rep-2020";

/**
 * Two open-access papers read in full from PubMed Central JATS XML for pool 436 (wave 2026-12-w76). Identifiers were
 * resolved through NCBI PubMed (esummary) and Crossref before use, and every figure sits in
 * src/data/paper-results-fulltext-pool436-w76-2026-12.json with the sentence or table row it came from.
 */
export const papersWave76Pool436: PaperInput[] = [
  p({
    id: calculator,
    name: "A clinical calculator to predict disease outcomes in women with triple-negative breast cancer",
    aka: ["Mayo Clinic triple-negative breast cancer calculator", "Polley TNBC recurrence and survival calculator"],
    tldr: "Researchers trained two online risk tools on 605 women with triple-negative breast cancer treated with surgery at Mayo Clinic. The tools estimate recurrence-free and overall survival at 5 and 10 years. In 478 women from British Columbia the tools ranked patients no better than tumour size and nodal status alone, although their predicted recurrence-free survival came closer to the observed rates.",
    summary: "Retrospective model-development study. The training cohort was 605 women with centrally confirmed triple-negative breast cancer who had primary breast surgery at Mayo Clinic, 1985 to 2012. A pathologist blinded to clinical information scored Ki67 and stromal tumour-infiltrating lymphocytes on the surgical specimens. Recurrence-free survival (recurrence or death from any cause) and overall survival were counted from diagnosis. The final models were full Cox models of age, menopausal status, tumour size, nodal status, grade, surgery type, adjuvant radiotherapy, adjuvant chemotherapy, Ki67, stromal tumour-infiltrating lymphocytes and neutrophil-to-lymphocyte ratio, chosen from six model types. Median follow-up was 7.2 years for recurrence-free survival and 10.6 years for overall survival, and estimated recurrence-free survival was 71.4% at 5 years and 65.4% at 10 years.\n\nIn tenfold cross-validation the final models had C-indices of 0.72 for recurrence-free survival and 0.73 for overall survival, against 0.64 and 0.62 for base models that used only tumour size and nodal status (p < 0.001 for both comparisons). In the external British Columbia cohort of 478 women (diagnosed 1986 to 1992, median follow-up about 15 years) the final and base C-indices were 0.59 and 0.60 for recurrence-free survival and 0.61 and 0.61 for overall survival. Across all patients the final recurrence-free survival model's median predicted 5-year survival was 63.0% against an observed 63.8%, while the base model predicted 74.1%. The authors describe the calculator as a tool for discussing outlook and for trial stratification and say it is not intended to choose among adjuvant therapies.",
    journal: "Breast Cancer Research and Treatment", year: 2021, doi: "10.1007/s10549-020-06030-5", pmid: "33389409",
    authors: "Polley MC, Leon-Ferre RA, Leung S, Cheng A, Gao D, Sinnwell J, Liu H, Hillman DW, Eyman-Casey A, Gilbert JA, Negron V, Boughey JC, Liu MC, Ingle JN, Kalari K, Couch F, Carter JM, Visscher DW, Nielsen TO, Goetz MP.",
    paperType: "observational", studyRole: "primary-report", participants: 605,
    cohorts: [
      { name: "Mayo Clinic triple-negative breast cancer cohort", role: "training", n: 605, period: "1985 to 2012", setting: "Primary breast surgery" },
      { name: "British Columbia Breast Cancer Outcomes Unit triple-negative cohort", role: "external-validation", n: 478, period: "1986 to 1992" },
    ],
    findings: [
      "In the Mayo Clinic training cohort of 605 women, estimated recurrence-free survival was 71.4% at 5 years and 65.4% at 10 years, and estimated overall survival was 77.3% and 66.7%.",
      "In the final Cox model, 1 to 3 positive nodes carried a hazard ratio for recurrence-free survival of 2.12 (95% CI 1.39 to 3.22) and 10 or more positive nodes 8.90 (95% CI 4.61 to 17.18), against no positive nodes. Each percentage point of stromal tumour-infiltrating lymphocytes carried 0.98 (95% CI 0.97 to 0.99). Ki67 per percentage point carried 1.00 (95% CI 0.99 to 1.01).",
      "In the external cohort the final models' C-indices (0.59 for recurrence-free survival, 0.61 for overall survival) were no higher than those of the base models (0.60 and 0.61).",
    ],
    whatItMeans: "The calculator gives a more tailored estimate than tumour size and nodal status alone for women like those treated at Mayo Clinic, but it did not rank women better than that simple model in a second population. Its estimates describe women treated decades ago. They do not predict the benefit of any one treatment and should not be read as a personal prognosis.",
    caveats: [
      "The external cohort is described inconsistently: the abstract says stage II/III, the Methods say stage I or II, and the listed exclusions (603 eligible less 1, 141, 9 and 1) leave 451, not the 478 analysed.",
      "The text says the base model's 10-year predictions fell outside the observed interval in all sixteen subgroups. Table 3 marks 14 of the 16 rows.",
      "The overall-survival p-values in the adjuvant chemotherapy block of Table 2 appear shifted by one row, and treatment was not randomised, so the chemotherapy hazard ratios are not treatment effects.",
      "The cohorts end with surgery in 2012 or earlier, so they leave out the modern era of treatment, as the authors acknowledge, and the authors state the models are not suitable for the neoadjuvant setting.",
    ],
    links: [doi("Breast Cancer Res Treat 2021", "10.1007/s10549-020-06030-5"), pubmed("33389409"), pmc("PMC7925385")],
    tags: ["europepmc-ingest", "prognostic", "risk-model", "external-validation"],
    cancers: ["tnbc"], related: [ki67, "ki-67-index"],
  }),
  p({
    id: ki67,
    name: "The prognostic and predictive potential of Ki-67 in triple-negative breast cancer",
    aka: ["Fudan TNBC Ki-67 cohort", "Zhu Ki-67 cutoff in triple-negative breast cancer"],
    tldr: "In 1800 women with early triple-negative breast cancer treated at one Shanghai hospital, a Ki-67 above 30% on the surgical specimen went with worse disease-free and overall survival, most clearly in stage I disease. The 30% cutoff was chosen from the same data it was tested on, and the hints about who needs chemotherapy come from small subgroups.",
    summary: "Retrospective single-centre cohort of 1800 women aged 18 to 70 with early invasive triple-negative breast cancer who had surgery at Fudan University Shanghai Cancer Center between 2011 and 2016, with no neoadjuvant chemotherapy or radiotherapy. Ki-67 was read on the surgical specimen by two pathologists. An online tool searched for the cutoff that best separated disease-free survival and picked 30%, which put 1336 women (74.2%) in the high group and 464 in the low group. The groups were then matched 1:2 on age, BMI, location, multifocality and T and N stage, leaving 464 with Ki-67 of 30% or less and 928 above 30% (1392 in all). Median follow-up for the whole cohort was 43.2 months.\n\nIn the matched cohort a Ki-67 above 30% went with worse disease-free survival (p = 0.008) and overall survival (p = 0.043). In multivariable Cox models the hazard ratio for a high Ki-67 was 1.947 (95% CI 1.108 to 3.421) for overall survival and 1.604 (95% CI 1.118 to 2.300) for disease-free survival. In 523 stage I (T1N0M0) women the univariate hazard ratio for disease-free survival was 3.577 (95% CI 1.390 to 9.207). Kaplan-Meier differences were significant only in women with tumours of 2 cm or less (n = 690) or node-negative disease (n = 945). Among node-negative women adjuvant chemotherapy went with better overall survival when Ki-67 was high (p = 0.017) and not when it was low (p = 0.875). The authors conclude that chemotherapy's advantage in stage I disease with Ki-67 of 30% or less is unclear.",
    journal: "Scientific Reports", year: 2020, doi: "10.1038/s41598-019-57094-3", pmid: "31937819",
    authors: "Zhu X, Chen L, Huang B, Wang Y, Ji L, Wu J, Di G, Liu G, Yu K, Shao Z, Wang Z.",
    paperType: "observational", studyRole: "primary-report", participants: 1800,
    analysisTiming: { dataCutoff: "2019-03-12", medianFollowUpMonths: 43.2, population: "All 1800 women in the cohort" },
    cohorts: [{ name: "Fudan University Shanghai Cancer Center early triple-negative breast cancer cohort", role: "study-cohort", n: 1800, period: "2011 to 2016", setting: "Surgery without neoadjuvant therapy" }],
    sampleFlow: [
      { stage: "Consecutive women with triple-negative breast cancer at the centre, 2011 to 2016", n: 2465, excluded: [{ reason: "Not early invasive disease with surgery, outside 18 to 70 years, not a single primary, neoadjuvant therapy, missing clinical data or no follow-up" }] },
      { stage: "Enrolled in the study", n: 1800 },
      { stage: "Matched cohort for the survival analyses", n: 1392 },
    ],
    findings: [
      "In the matched cohort of 1392 women, Ki-67 above 30% carried a multivariable hazard ratio for death of 1.947 (95% CI 1.108 to 3.421; p = 0.020) and for disease-free survival events of 1.604 (95% CI 1.118 to 2.300; p = 0.010).",
      "In 523 stage I women the Ki-67 hazard ratio for disease-free survival was 3.577 (95% CI 1.390 to 9.207; p = 0.008). For stage II and stage III the printed tests were not significant (p = 0.366 and p = 0.351).",
      "Among 945 node-negative women, adjuvant chemotherapy went with better overall survival when Ki-67 was above 30% (p = 0.017) and not when it was 30% or less (p = 0.875). Neither result tests whether the benefit differs between the two groups.",
    ],
    whatItMeans: "A high Ki-67 on the surgical specimen may mark triple-negative cancers with worse outcomes, especially small node-negative tumours. The study cannot show that Ki-67 should decide who gets chemotherapy, because the cutoff was fitted to these women, the chemotherapy comparisons were not randomised and the study did not test whether chemotherapy's benefit differs by Ki-67.",
    caveats: [
      "The 30% cutoff was selected on the same patients it was then tested on, so the apparent separation is likely overstated. The abstract gives p = 0.008 for the cutoff, while the Results give p = 0.020 for the cutoff search and 0.008 for the matched disease-free survival comparison.",
      "The Results print 74.2% for both the low-Ki-67 group (464) and the high group (1336). The counts match Table 1 and 74.2% fits only the high group.",
      "In Table 3 the stage III disease-free survival hazard ratio (0.351) lies outside its printed interval (0.738 to 2.355) and repeats the p-value. The stage I overall-survival interval runs from 0.316 to 5628.069. Stage II and III sizes are not given for that table.",
      "The text gives 3.615 as the overall-survival hazard ratio for node-negative, Ki-67-high women without chemotherapy and prints the interval of the Ki-67 hazard ratio beside it, so that figure is not used here.",
      "Patients treated with neoadjuvant chemotherapy were excluded, so the findings do not apply to women who start with chemotherapy. The authors list the small T1bN0M0 group and the neoadjuvant setting as limits.",
    ],
    links: [doi("Sci Rep 2020", "10.1038/s41598-019-57094-3"), pubmed("31937819"), pmc("PMC6959292")],
    tags: ["europepmc-ingest", "prognostic", "biomarker", "ki-67"],
    cancers: ["tnbc"], related: [calculator, "ki-67-index"],
  }),
];
