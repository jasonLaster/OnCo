import type { PaperInput } from "@/lib/schema";
import type { Spike } from "./index";

/**
 * Seven papers added by the Wave 9I ingestion backfill (docs/INGESTION-WORKFLOW.md), beside the four the corpus already
 * held under their PubMed ids (ATHENA-MONO, both KEYNOTE-716 reports earlier than the final analysis, and POLARGO).
 * Every PubMed id and DOI was resolved on 11 December 2026 by fetching the PubMed record, and the abstract that came
 * back was read before anything was written here. The full text was read where Europe PMC holds it open (the final
 * KEYNOTE-716 analysis); the other six are abstract-only records, said so in each caveat. The figures other records rest
 * on sit in src/data/paper-results-backfill-wave9-heme-gynae-2026-12.json with the sentence each came from.
 *
 * One Spike carries papers for five cancers because the entities name their own cancers; its `cancerId` is only the
 * key the supplements below hang on.
 */
function paper(p: Omit<PaperInput, "kind" | "asOf" | "links"> & { doi: string; pmid: string; nct?: string }): PaperInput {
  const { nct, ...rest } = p;
  return {
    ...rest, kind: "paper", asOf: "2026-12-11", tags: ["wave9-ingestion"],
    links: [
      { label: p.journal, url: `https://doi.org/${p.doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
      ...(nct ? [{ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` }] : []),
    ],
  };
}

const spike: Spike = {
  cancerId: "ovarian", patch: {},
  entities: [
    paper({
      id: "paper-duo-o-durvalumab-olaparib-bevacizumab-ann-oncol-2026",
      name: "Durvalumab with carboplatin/paclitaxel and bevacizumab followed by durvalumab and bevacizumab with or without olaparib maintenance in newly diagnosed non-BRCA-mutated advanced ovarian cancer",
      aka: ["DUO-O"],
      authors: "Harter P, Trillsch F, Okamoto A, et al.", journal: "Annals of Oncology", year: 2026,
      doi: "10.1016/j.annonc.2025.11.020", pmid: "41380962", nct: "NCT03737643", participants: 1130, paperType: "rct", studyRole: "primary-report",
      cancers: ["ovarian"], trials: ["duo-o"], drugs: ["durvalumab", "olaparib", "bevacizumab", "carboplatin", "paclitaxel"],
      tldr: "In newly diagnosed advanced ovarian cancer without a tumour BRCA mutation, adding durvalumab and olaparib to standard chemotherapy with bevacizumab delayed progression, while adding durvalumab alone did not clearly do so.",
      summary: "DUO-O randomly assigned 1,130 people with newly diagnosed advanced ovarian cancer and no tumour BRCA mutation, in three equal groups, to chemotherapy with bevacizumab then bevacizumab (control), the same with durvalumab, or the same with durvalumab followed by olaparib maintenance. The report covers the prespecified interim analysis that served as the primary analysis, and a later cut with an interim overall survival analysis.\n\nIn the homologous recombination deficiency-positive group, the hazard ratio for progression with durvalumab plus olaparib against control was 0.49 (95% CI 0.34 to 0.69), with median progression-free survival 37.3 against 23.0 months. In the whole non-BRCA-mutated group it was 0.63 (95% CI 0.52 to 0.76; 24.2 against 19.3 months). The durvalumab-only comparison gave 0.87 (95% CI 0.73 to 1.04; P = 0.13). The interim overall survival hazard ratio for durvalumab plus olaparib was 0.95 (95% CI 0.76 to 1.20) at 39.0% maturity.\n\nSource: the abstract on PubMed, read on 11 December 2026. The full text is not open on Europe PMC.",
      findings: [
        "Progression hazard ratio 0.49 (95% CI 0.34 to 0.69) for durvalumab plus olaparib against control in the homologous recombination deficiency-positive group; 0.63 (95% CI 0.52 to 0.76) in all non-BRCA-mutated patients.",
        "Durvalumab without olaparib: hazard ratio 0.87 (95% CI 0.73 to 1.04, P = 0.13) in all non-BRCA-mutated patients.",
        "Interim overall survival hazard ratio 0.95 (95% CI 0.76 to 1.20, P = 0.68) at 39.0% maturity.",
      ],
      whatItMeans: "Time without progression was longer with durvalumab plus olaparib, and the estimated effect was larger when the tumour showed homologous recombination deficiency. Survival data were not mature at the cut reported, so whether the extra time without progression becomes longer life is not yet known.",
      caveats: [
        "Abstract only: the full text, the safety tables and the time origin of the survival endpoints were not read. The abstract says safety was generally consistent with the individual agents and gives no figures.",
        "The progression results come from a prespecified interim analysis that qualified as the primary analysis; the abstract says further insight into long-term benefit is anticipated with additional follow-up.",
        "Progression-free survival was assessed by the investigators.",
      ],
    }),
    paper({
      id: "paper-keynote-716-final-dmfs-jco-2024",
      name: "Pembrolizumab Versus Placebo as Adjuvant Therapy in Resected Stage IIB or IIC Melanoma: Final Analysis of Distant Metastasis-Free Survival in the Phase III KEYNOTE-716 Study",
      aka: ["KEYNOTE-716 final analysis"],
      authors: "Luke JJ, Ascierto PA, Khattak MA, et al.", journal: "Journal of Clinical Oncology", year: 2024,
      doi: "10.1200/JCO.23.02355", pmid: "38452313", nct: "NCT03553836", participants: 976, paperType: "rct", studyRole: "updated-analysis",
      cancers: ["melanoma"], trials: ["keynote-716"], drugs: ["pembrolizumab"],
      related: ["paper-keynote-716-lancet-2022", "paper-keynote-716-lancet-oncol-2022-update"],
      tldr: "After resection of stage IIB or IIC melanoma, a year of pembrolizumab lowered the risk of the cancer spreading to distant sites compared with placebo, and the benefit held at three years of follow-up.",
      summary: "This Clinical Trial Update reports the protocol-specified final analysis of distant metastasis-free survival in KEYNOTE-716, which randomly assigned 976 people with completely resected stage IIB or IIC melanoma and a negative sentinel lymph node biopsy to pembrolizumab (487) or placebo (489). Median follow-up was 39.4 months.\n\nMedian distant metastasis-free survival was not reached in either group; the estimated 36-month rate was 84.4% with pembrolizumab and 74.7% with placebo (hazard ratio 0.59, 95% CI 0.44 to 0.79). The 36-month recurrence-free survival rate was 76.2% against 63.4% (hazard ratio 0.62, 95% CI 0.49 to 0.79). A post hoc analysis by stage gave similar hazard ratios in stage IIB and stage IIC. Treatment-related adverse events of grade 3 or 4 occurred in 17.2% against 5.1%, and immune-mediated events and infusion reactions of grade 3 or 4 in 11.0% against 1.2%. Overall survival results are to be reported at the fifth interim analysis.\n\nSource: the open full text on Europe PMC, read as raw text on 11 December 2026.",
      findings: [
        "Distant metastasis-free survival: 36-month rate 84.4% against 74.7%; hazard ratio 0.59 (95% CI 0.44 to 0.79).",
        "Recurrence-free survival: 36-month rate 76.2% against 63.4%; hazard ratio 0.62 (95% CI 0.49 to 0.79).",
        "Grade 3 or 4 treatment-related adverse events: 17.2% with pembrolizumab, 5.1% with placebo; treatment-related events led to discontinuation in 15.9% against 2.5%.",
      ],
      whatItMeans: "The earlier benefit in this trial held with 12 more months of follow-up. The report gives no overall survival result, so it does not show that treating stage II disease with pembrolizumab after surgery lengthens life; it shows a longer time before the melanoma returned or spread.",
      caveats: [
        "There was no formal hypothesis testing in this analysis, because the significance criteria for recurrence-free and distant metastasis-free survival were met at earlier analyses.",
        "The stage-specific analyses were post hoc, and the subgroup hazard ratios came from unstratified models.",
        "Overall survival was not reported; the authors say it will be reported at the fifth interim analysis.",
      ],
    }),
    paper({
      id: "paper-peyrade-r-minichop-lancet-oncol-2011",
      name: "Attenuated immunochemotherapy regimen (R-miniCHOP) in elderly patients older than 80 years with diffuse large B-cell lymphoma: a multicentre, single-arm, phase 2 trial",
      aka: ["R-miniCHOP", "Peyrade 2011"],
      authors: "Peyrade F, Jardin F, Thieblemont C, et al.", journal: "Lancet Oncology", year: 2011,
      doi: "10.1016/S1470-2045(11)70069-9", pmid: "21482186", nct: "NCT01087424", participants: 150, paperType: "nonrandomized-trial", studyRole: "primary-report",
      cancers: ["dlbcl"], drugs: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
      tldr: "In 150 people over 80 with diffuse large B-cell lymphoma, a reduced-dose version of the standard chemotherapy with full-dose rituximab left about six in ten alive at two years, at the cost of low blood counts and some treatment-related deaths.",
      summary: "This single-arm phase 2 study, funded by the Groupe d'Etude des Lymphomes de l'Adulte (GELA), treated people aged over 80 with diffuse large B-cell lymphoma with six cycles, three weeks apart, of rituximab 375 mg/m2 with reduced-dose CHOP: cyclophosphamide 400 mg/m2, doxorubicin 25 mg/m2, vincristine 1 mg and prednisone 40 mg/m2 on days 1 to 5. 150 patients were enrolled between January 2006 and January 2009 at 38 centres and 149 were analysed; the median age was 83 years.\n\nAfter a median follow-up of 20 months, median overall survival was 29 months (95% CI 21 to not reached) and 2-year overall survival was 59% (49 to 67%). Median progression-free survival was 21 months and 2-year progression-free survival 47% (38 to 56%). Of 58 deaths, 33 were from lymphoma progression and 12 were attributed to treatment toxicity. Grade 3 or higher neutropenia occurred in 59 patients and febrile neutropenia in 11. In the multivariate analysis, only a serum albumin of 35 g/L or less was associated with shorter survival (hazard ratio 3.2, 95% CI 1.4 to 7.1).\n\nSource: the abstract on PubMed, read on 11 December 2026. The full text is not open on Europe PMC.",
      findings: [
        "Median overall survival 29 months (95% CI 21 to not reached); 2-year overall survival 59% (49 to 67%).",
        "Median progression-free survival 21 months; 2-year progression-free survival 47% (38 to 56%).",
        "12 deaths were attributed to treatment toxicity; grade 3 or higher neutropenia in 59 patients.",
      ],
      whatItMeans: "The study shows that this reduced-dose regimen was feasible and gave results the authors judged a good compromise between efficacy and safety in people over 80. With no comparison group, it cannot show how the regimen compares with full-dose treatment, with other reduced-dose regimens or with palliative care.",
      caveats: [
        "A single-arm trial: there is no control group, so the survival figures describe the people treated and do not measure the benefit of the regimen.",
        "Abstract only: the full text, the time origin of the survival endpoints and a safety table by grade were not read. The 2-year interval levels are not stated in the abstract.",
      ],
    }),
    paper({
      id: "paper-dreamm-7-belantamab-bortezomib-dexamethasone-nejm-2024",
      name: "Belantamab Mafodotin, Bortezomib, and Dexamethasone for Multiple Myeloma",
      aka: ["DREAMM-7"],
      authors: "Hungria V, Robak P, Hus M, et al.", journal: "New England Journal of Medicine", year: 2024,
      doi: "10.1056/NEJMoa2405090", pmid: "38828933", nct: "NCT04246047", participants: 494, paperType: "rct", studyRole: "primary-report",
      cancers: ["multiple-myeloma"], trials: ["dreamm-7"], drugs: ["belantamab-mafodotin", "bortezomib", "dexamethasone", "daratumumab"],
      tldr: "In myeloma that had progressed after at least one treatment, belantamab mafodotin with bortezomib and dexamethasone kept the disease under control for much longer than daratumumab with the same two drugs, with frequent eye side effects.",
      summary: "DREAMM-7 was an open-label phase 3 trial that randomly assigned 494 people whose multiple myeloma had progressed after at least one line of therapy to belantamab mafodotin, bortezomib and dexamethasone (BVd, 243 patients) or daratumumab, bortezomib and dexamethasone (DVd, 251 patients).\n\nAt a median follow-up of 28.2 months, median progression-free survival was 36.6 months with BVd and 13.4 months with DVd (hazard ratio 0.41, 95% CI 0.31 to 0.53). Overall survival at 18 months was 84% against 73%. A complete response or better with no measurable residual disease occurred in 25% against 10%. Grade 3 or higher adverse events occurred in 95% against 78%, and ocular events in 79% against 29%; ocular events were managed with dose changes and worsening visual acuity mostly resolved.\n\nSource: the abstract on PubMed, read on 11 December 2026. The full text is not open on Europe PMC.",
      findings: [
        "Median progression-free survival 36.6 months against 13.4 months; hazard ratio 0.41 (95% CI 0.31 to 0.53).",
        "Overall survival at 18 months 84% against 73%.",
        "Grade 3 or higher adverse events 95% against 78%; ocular events 79% against 29%.",
      ],
      whatItMeans: "The belantamab combination delayed progression more than the daratumumab combination, but almost all people had a serious side effect and most had an eye problem, so the trade is about disease control against treatment burden. Survival data were not mature at this cut.",
      caveats: [
        "Abstract only: the full text, the time origin of the survival endpoints and subgroup analyses were not read.",
        "An open-label trial. Overall survival was a key secondary endpoint, and the abstract gives its 18-month rates without an interval.",
        "Ocular events were frequent and are the main reason a reader weighs this regimen carefully.",
      ],
    }),
    paper({
      id: "paper-dreamm-8-belantamab-pomalidomide-dexamethasone-nejm-2024",
      name: "Belantamab Mafodotin, Pomalidomide, and Dexamethasone in Multiple Myeloma",
      aka: ["DREAMM-8"],
      authors: "Dimopoulos MA, Beksac M, Pour L, et al.", journal: "New England Journal of Medicine", year: 2024,
      doi: "10.1056/NEJMoa2403407", pmid: "38828951", nct: "NCT04484623", participants: 302, paperType: "rct", studyRole: "primary-report",
      cancers: ["multiple-myeloma"], trials: ["dreamm-8"], drugs: ["belantamab-mafodotin", "pomalidomide", "dexamethasone", "bortezomib"],
      tldr: "In myeloma that had returned after treatment including lenalidomide, belantamab mafodotin with pomalidomide and dexamethasone delayed progression compared with pomalidomide, bortezomib and dexamethasone, with frequent eye side effects.",
      summary: "DREAMM-8 was an open-label phase 3 trial that randomly assigned 302 lenalidomide-exposed people with relapsed or refractory myeloma after at least one line of therapy to belantamab mafodotin, pomalidomide and dexamethasone (BPd, 155 patients) or pomalidomide, bortezomib and dexamethasone (PVd, 147 patients).\n\nAt a median follow-up of 21.8 months, the estimated 12-month progression-free survival was 71% with BPd and 51% with PVd (hazard ratio 0.52, 95% CI 0.37 to 0.73). Overall survival data were immature. A response of partial response or better occurred in 77% against 72%, and a complete response or better in 40% against 16%. Grade 3 or higher adverse events occurred in 94% against 76%. Ocular events occurred in 89% on BPd (grade 3 or 4 in 43%) and 30% on PVd (2%); they led to discontinuation in 9% on BPd and in no one on PVd.\n\nSource: the abstract on PubMed, read on 11 December 2026. The full text is not open on Europe PMC.",
      findings: [
        "Estimated 12-month progression-free survival 71% (95% CI 63 to 78) against 51% (95% CI 42 to 60); hazard ratio 0.52 (95% CI 0.37 to 0.73).",
        "Complete response or better 40% against 16%; response of partial response or better 77% against 72%.",
        "Ocular events 89% against 30%; ocular events led to treatment discontinuation in 9% on BPd.",
      ],
      whatItMeans: "People given the belantamab combination were more often free of progression at one year and had deeper responses, at the cost of frequent eye side effects. The difference in overall response between the groups was small, and survival data were immature.",
      caveats: [
        "Abstract only: the full text, the time origin of the survival endpoints and subgroup analyses were not read.",
        "Overall survival data were immature at this analysis, so no survival conclusion can be drawn.",
        "The population was lenalidomide-exposed, so the results speak for people who have already had lenalidomide, not for all relapsed myeloma.",
      ],
    }),
    paper({
      id: "paper-galsky-unfit-for-cisplatin-metastatic-urothelial-jco-2011",
      name: "Treatment of patients with metastatic urothelial cancer \"unfit\" for Cisplatin-based chemotherapy",
      aka: ["Galsky cisplatin-unfit definition", "Galsky 2011"],
      authors: "Galsky MD, Hahn NM, Rosenberg J, et al.", journal: "Journal of Clinical Oncology", year: 2011,
      doi: "10.1200/JCO.2011.34.8433", pmid: "21555688", paperType: "review",
      cancers: ["urothelial"], drugs: ["cisplatin", "carboplatin"],
      related: ["paper-galsky-consensus-cisplatin-unfit-urothelial-lancet-oncol-2011"],
      tldr: "This review proposes one shared definition of a person with metastatic urothelial cancer who is unfit for cisplatin: any one of poor performance status, reduced kidney function, hearing loss, nerve damage or heart failure of set severity.",
      summary: "This review explores the criteria used to define people with metastatic urothelial carcinoma as unfit for cisplatin and summarises the prospective trials of chemotherapy regimens in them. It notes that several phase 2 trials and one large phase 3 trial have enrolled such patients with heterogeneous eligibility criteria.\n\nA uniform definition is proposed on the basis of a survey of genitourinary medical oncologists. A patient would be unfit if at least one of the following applied: Eastern Cooperative Oncology Group performance status of 2, creatinine clearance below 60 mL/min, grade 2 or worse hearing loss, grade 2 or worse neuropathy, or New York Heart Association class III heart failure. The authors argue that a uniform definition will make trials more uniform and their results easier to interpret.\n\nSource: the abstract on PubMed, read on 11 December 2026. The full text was not read.",
      findings: [
        "Proposed definition of unfit for cisplatin: at least one of ECOG performance status 2, creatinine clearance below 60 mL/min, grade 2 or worse hearing loss, grade 2 or worse neuropathy, or NYHA class III heart failure.",
        "The definition rests on the results of a survey of genitourinary medical oncologists.",
      ],
      whatItMeans: "The authors propose this definition so that trials in this group are more uniform and their results easier to interpret. It is a proposed definition for trial eligibility and reporting, built from a survey of specialists.",
      caveats: [
        "Abstract only: the survey method, the number of respondents and any thresholds the full text discusses were not read.",
        "A definition built from a survey of specialists is a consensus, not a measurement of who is harmed by cisplatin.",
      ],
    }),
    paper({
      id: "paper-galsky-consensus-cisplatin-unfit-urothelial-lancet-oncol-2011",
      name: "A consensus definition of patients with metastatic urothelial carcinoma who are unfit for cisplatin-based chemotherapy",
      aka: ["Galsky consensus definition", "Galsky 2011 Lancet Oncology"],
      authors: "Galsky MD, Hahn NM, Rosenberg J, et al.", journal: "Lancet Oncology", year: 2011,
      doi: "10.1016/S1470-2045(10)70275-8", pmid: "21376284", paperType: "review",
      cancers: ["urothelial"], drugs: ["cisplatin"],
      related: ["paper-galsky-unfit-for-cisplatin-metastatic-urothelial-jco-2011"],
      tldr: "This 2011 paper by the same group sets out a consensus definition of people with metastatic urothelial cancer who are unfit for cisplatin-based chemotherapy.",
      summary: "The title of this paper states its purpose: a consensus definition of patients with metastatic urothelial carcinoma who are unfit for cisplatin-based chemotherapy. The PubMed record has no abstract, and the full text was not read for this record, so no figure from it is used anywhere on this site.\n\nThe criteria themselves are taken from the same first author's review in the Journal of Clinical Oncology (PubMed 21555688), whose abstract states that the proposed definition rests on a survey of genitourinary medical oncologists. Source: the PubMed record, read on 11 December 2026.",
      findings: [
        "The paper gives a consensus definition of cisplatin-unfit metastatic urothelial carcinoma; the criteria used on this site come from the related review (PubMed 21555688).",
      ],
      whatItMeans: "This record exists so the original consensus paper is not confused with the review that restates its definition.",
      caveats: [
        "No abstract is indexed and the full text was not read, so nothing in this record describes the paper's own methods or thresholds.",
      ],
    }),
  ],
  supplements: [
    { id: "paper-keynote-716-lancet-2022", studyRole: "primary-report" },
    { id: "paper-keynote-716-lancet-oncol-2022-update", studyRole: "updated-analysis" },
    { id: "paper-polargo-polatuzumab-r-gemox-dlbcl-jco-2026", studyRole: "primary-report" },
    { id: "duo-o", keyPapers: ["paper-duo-o-durvalumab-olaparib-bevacizumab-ann-oncol-2026"] },
    { id: "keynote-716", keyPapers: ["paper-keynote-716-final-dmfs-jco-2024"] },
    { id: "dreamm-7", keyPapers: ["paper-dreamm-7-belantamab-bortezomib-dexamethasone-nejm-2024"] },
    { id: "dreamm-8", keyPapers: ["paper-dreamm-8-belantamab-pomalidomide-dexamethasone-nejm-2024"] },
    { id: "dlbcl", keyPapers: ["paper-peyrade-r-minichop-lancet-oncol-2011"] },
    { id: "urothelial", keyPapers: ["paper-galsky-unfit-for-cisplatin-metastatic-urothelial-jco-2011", "paper-galsky-consensus-cisplatin-unfit-urothelial-lancet-oncol-2011"] },
  ],
};
export default spike;
