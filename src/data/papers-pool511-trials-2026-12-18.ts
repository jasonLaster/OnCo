import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${id}` });
const pubmed = (id: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });

function article(pmid: string, pmcid: string, doi: string, trial: string, id: string, studyRole: PaperInput["studyRole"]) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper" as const, asOf, year: 2025, pmid, doi, studyRole, trials: [trial],
    reading: { version: "published" as const, source: "PubMed Central", accessed: asOf, pmcid, url },
    registrations: [{ registry: "ClinicalTrials.gov", id, url: registry(id).url,
      relation: studyRole === "primary-report" ? "primary-study" as const : "parent-trial" as const }],
    links: [{ label: "Full text", url }, pubmed(pmid), { label: "Journal article", url: `https://doi.org/${doi}` }, registry(id)],
  };
}

export const trialsPool511: TrialInput[] = [
  {
    kind: "trial", id: "telpegfilgrastim-neutropenia", name: "Telpegfilgrastim to prevent neutropenia during chemotherapy",
    asOf, nct: "NCT04466137", phase: "3", status: "completed", design: "non-inferiority",
    setting: "People with non-myeloid cancers receiving chemotherapy that can lower blood cell counts",
    sponsor: "Xiamen Amoytop Biotech Co., Ltd.", enrolled: 398, enrolledBasis: "registry",
    tldr: "This trial compared two doses of telpegfilgrastim with other medicines that help the body make white blood cells during chemotherapy.",
    summary: "The registry lists 398 participants across the study. The lung cancer report covers 133 people assigned to treatment and 132 who received a study drug. The researchers counted days with very low neutrophil levels during the first cycle.",
    result: "In the lung cancer report, both doses met the trial's one-day limit for extra time with grade 4 neutropenia.",
    cancers: ["nsclc"], keyPapers: ["paper-telpegfilgrastim-lung"], links: [registry("NCT04466137"), pubmed("40098083")],
  },
  {
    kind: "trial", id: "foll12", name: "FOLL12", asOf, nct: "NCT02063685", phase: "3", status: "completed",
    setting: "Previously untreated follicular lymphoma, stages II to IV", sponsor: "Fondazione Italiana Linfomi - ETS",
    enrolled: 807, enrolledBasis: "registry", cancers: ["follicular-lymphoma"], drugs: ["rituximab"],
    tldr: "This study compared routine rituximab maintenance with follow-up treatment chosen using test results after initial treatment.",
    summary: "After initial treatment for follicular lymphoma, the experimental strategy used scans and tests for remaining lymphoma to guide further treatment. The study also allowed an optional scan during initial treatment. That scan did not guide care.",
    keyPapers: ["paper-foll12-interim-pet"], links: [registry("NCT02063685"), pubmed("40106688")],
  },
];

export const papersPool511: PaperInput[] = [
  {
    ...article("40085955", "PMC12143816", "10.1182/bloodadvances.2024014707", "polarix", "NCT03274492", "secondary-analysis"),
    id: "paper-polarix-older-adults", name: "First treatment for older adults with diffuse large B-cell lymphoma in POLARIX",
    authors: "Hu B, Reagan PM, Sehn LH, et al.", journal: "Blood Advances", paperType: "rct",
    cancers: ["dlbcl"], drugs: ["polatuzumab-vedotin", "vincristine"],
    analysisTiming: { medianFollowUpMonths: 40 },
    sampleFlow: [{ stage: "Randomised", n: 879 }, { stage: "Aged 60 or older", n: 629 }, { stage: "Evaluable for safety in this age group", n: 623 }],
    tldr: "Among people aged 60 or older, more were alive without lymphoma progression at two years with polatuzumab vedotin in place of vincristine. Overall survival was similar.",
    summary: "The researchers looked back at four overlapping age groups in POLARIX. The two regimens shared rituximab, cyclophosphamide, doxorubicin and prednisone. Pola-R-CHP added polatuzumab vedotin and R-CHOP added vincristine.",
    findings: [
      "At two years, 77.9% on Pola-R-CHP and 70.3% on R-CHOP were alive without progression among those aged 60 or older.",
      "The hazard ratio for death was 0.99 (95% confidence interval 0.67 to 1.47). Neither group had reached median survival.",
      "Grade 3 or 4 fever with low neutrophil counts affected 50 of 306 and 24 of 317 people respectively.",
    ],
    whatItMeans: "The difference in lymphoma control came with more episodes of fever with low neutrophil counts.",
    caveats: [
      "This was a post hoc analysis of overlapping age groups. They did not formally test whether the treatment effect varied by age.",
      "The paper defines when progression-free survival starts but gives no separate start for the other survival measures. Some estimates appear only in plots.",
      "For people aged 75 or older on Pola-R-CHP, the supplement lists 57 in its efficacy heading, while the main efficacy table lists 60. The main safety table lists 57.",
    ],
  },
  {
    ...article("40098083", "PMC11916207", "10.1186/s12885-025-13736-6", "telpegfilgrastim-neutropenia", "NCT04466137", "primary-report"),
    id: "paper-telpegfilgrastim-lung", name: "Telpegfilgrastim during docetaxel and carboplatin for non-small-cell lung cancer",
    authors: "Shi Y, Wang X, Pei Z, et al.", journal: "BMC Cancer", paperType: "rct",
    cancers: ["nsclc"], drugs: ["docetaxel", "carboplatin"],
    sampleFlow: [{ stage: "Screened", n: 152 }, { stage: "Randomised", n: 133 }, { stage: "Full analysis and safety sets", n: 132 }],
    tldr: "Both doses of telpegfilgrastim met the study's limit for extra days with very low neutrophil counts during the first chemotherapy cycle.",
    summary: "People with non-small-cell lung cancer received a fixed dose or a weight-based dose of telpegfilgrastim, or daily injections of a growth factor. The control group switched to a longer-acting growth factor after the first cycle.",
    findings: [
      "Grade 4 neutropenia lasted a mean of 0.02 days with 2 mg, 0.09 days with 33 micrograms per kilogram and 0.16 days with daily injections in the first cycle.",
      "The adjusted differences from control were -0.14 days (95% confidence interval -0.35 to 0.06) and -0.06 days (-0.26 to 0.15). Both upper limits were below one day.",
      "Grade 3 or higher treatment-related adverse events affected 2 of 43, 0 of 45 and 1 of 44 people respectively.",
    ],
    whatItMeans: "A single injection kept the duration of very low neutrophil counts within the margin set for comparison with daily injections. The study could not establish which dose prevented more infections.",
    caveats: [
      "People knew which treatment they received. One person assigned to the fixed dose had an allergic reaction after chemotherapy and never received the study drug.",
      "The registry covers a broader population. Fewer people contributed data in later cycles and the control treatment changed.",
      "For the weight-based dose in cycle two, the reported test for grade 3 or higher neutropenia could not be reproduced from the counts.",
      "Table 3 gives 3 people and 3.4% for increased platelet counts in the control group. These disagree for a group of 44.",
    ],
  },
  {
    ...article("40106688", "PMC12182788", "10.1182/bloodadvances.2024014790", "foll12", "NCT02063685", "biomarker-substudy"),
    id: "paper-foll12-interim-pet", name: "Interim PET scans and outcomes in follicular lymphoma in FOLL12",
    authors: "Durmo R, Chauvie S, Fallanca F, et al.", journal: "Blood Advances", paperType: "observational",
    cancers: ["follicular-lymphoma"], drugs: ["rituximab", "bendamustine"],
    analysisTiming: { medianFollowUpMonths: 68 },
    sampleFlow: [{ stage: "Enrolled", n: 807 }, { stage: "Interim scan", n: 211 }, { stage: "Central review", n: 123 }],
    tldr: "People whose scan still showed active follicular lymphoma during initial treatment were more likely to have progression or die during follow-up.",
    summary: "Researchers looked back at optional positron emission tomography (PET) scans taken after four cycles of treatment. Reviewers classified Deauville scores of 4 or 5 as positive. Progression-free survival was the main outcome.",
    findings: [
      "At five years, 70% of the 102 people with a negative interim scan and 34% of the 21 with a positive scan were estimated to be alive without progression.",
      "After adjustment for the treatment arm and risk score, the hazard ratio for progression or death was 2.82 (95% confidence interval 1.47 to 5.42) for positive versus negative scans.",
      "Estimated five-year survival was 96% and 85% in the negative and positive groups respectively. Eleven people died.",
    ],
    whatItMeans: "The scan gave information about prognosis. The trial did not test changing treatment on the basis of this scan.",
    caveats: [
      "Only 123 of 211 scans were available for central review. The paper does not specify the starting point for survival or each model's sample size.",
      "For complete response after a negative scan, the text gives 91% and Table 2 gives 90%. Both report 92 of 102.",
      "The abstract describes two positive scans, while the results group everyone with a positive final scan together. The supplement and main text also give different totals for scans outside central review.",
    ],
  },
];
