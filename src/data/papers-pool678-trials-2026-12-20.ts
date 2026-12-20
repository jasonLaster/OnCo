import type { PaperInput, TrialInput } from "@/lib/schema";

export const piscesTrial: TrialInput = {
  kind: "trial",
  id: "pisces",
  name: "PISCES",
  nct: "NCT01064310",
  phase: "3",
  status: "completed",
  setting: "Randomised double-blind crossover trial comparing pazopanib followed by sunitinib versus sunitinib followed by pazopanib in metastatic renal cell carcinoma.",
  tldr: "Randomised crossover trial of pazopanib and sunitinib in metastatic renal cell carcinoma.",
  summary: "PISCES (NCT01064310) randomly assigned patients with metastatic renal cell carcinoma to pazopanib for ten weeks, a two-week washout, and sunitinib for ten weeks, or the reverse sequence. An ancillary biomarker study measured peripheral blood pro-angiogenic monocytes at baseline, week ten and week twenty.",
  asOf: "2026-12-20",
  drugs: ["pazopanib", "sunitinib"],
  cancers: ["rcc"],
  keyPapers: ["paper-pisces-pro-angiogenic-monocytes-mrcc-oudard-cells-2021"],
  links: [
    {
      label: "ClinicalTrials.gov NCT01064310",
      url: "https://clinicaltrials.gov/study/NCT01064310"
    }
  ]
};

export const papersPool678: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-pisces-pro-angiogenic-monocytes-mrcc-oudard-cells-2021",
    name: "Pro-angiogenic monocyte decrease and clinical outcomes during anti-angiogenic therapy in PISCES",
    tldr: "In a PISCES biomarker cohort of metastatic renal cell carcinoma, a greater than twenty percent drop in VEGFR-1-positive monocytes at week twenty was associated with longer progression-free and overall survival.",
    summary: "Ancillary prospective biomarker study from the randomised PISCES crossover trial of pazopanib and sunitinib in metastatic renal cell carcinoma. Peripheral blood myeloid subpopulations were measured by flow cytometry at baseline, week ten and week twenty and compared with clinical response, progression-free survival and overall survival.",
    asOf: "2026-12-20",
    journal: "Cells",
    year: 2021,
    doi: "10.3390/cells11010017",
    pmid: "35011579",
    authors: "Oudard S, Benhamouda N, Escudier B, et al.",
    paperType: "translational",
    studyRole: "biomarker-substudy",
    findings: [],
    whatItMeans: "In this exploratory ancillary cohort of metastatic renal cell carcinoma treated with pazopanib and sunitinib, patients whose VEGFR-1-positive monocytes fell by more than twenty percent at week twenty had longer progression-free and overall survival than those without that reduction. Because groups were defined by a post-treatment blood change rather than randomisation, the finding is prognostic and requires external validation.",
    caveats: [
      "The abstract states that blood samples were collected from 86 patients, whereas the clinical protocol section in Methods reports 67 included patients with metastatic renal cell carcinoma; group counts for the week-twenty biomarker subgroups are not printed.",
      "Subgroups were defined by monocyte changes measured at week twenty during treatment rather than at baseline, without multivariable adjustment or landmark survival correction reported for the VEGFR-1 comparison.",
      "Per-group sample sizes and confidence intervals for median progression-free and overall survival are not printed in the text."
    ],
    cancers: ["rcc"],
    drugs: ["pazopanib", "sunitinib"],
    trials: ["pisces"],
    registrations: [
      {
        id: "NCT01064310",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01064310"
      }
    ],
    links: [
      {
        label: "Full text",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8750389/"
      },
      {
        label: "Journal article",
        url: "https://doi.org/10.3390/cells11010017"
      }
    ],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC8750389",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8750389/",
      accessed: "2026-12-20"
    }
  },
  {
    kind: "paper",
    id: "paper-finland-hpv-vaccine-invasive-cancer-lehtinen-bmjopen-2021",
    name: "HPV vaccination and invasive HPV-positive cancer in Finnish long-term trial follow-up",
    tldr: "During up to eleven years of Finnish Cancer Registry follow-up, no invasive HPV-positive cancers occurred in vaccinated trial participants versus seventeen cases in non-vaccinated controls.",
    summary: "Population-based Finnish Cancer Registry follow-up comparing adolescent women vaccinated against HPV in the PATRICIA, FUTURE II and HPV-012 trials with non-HPV-vaccinated women from adjacent birth cohorts and the FUTURE II placebo arm between 2007 and 2019.",
    asOf: "2026-12-20",
    journal: "BMJ Open",
    year: 2021,
    doi: "10.1136/bmjopen-2021-050669",
    pmid: "35149535",
    authors: "Lehtinen M, Lagheden C, Luostarinen T, et al.",
    paperType: "rct",
    studyRole: "updated-analysis",
    findings: [],
    whatItMeans: "In this registry-based long-term follow-up of Finnish HPV vaccine trial cohorts, intention-to-treat vaccine efficacy against all HPV DNA-positive invasive cancers was 100 percent, though the confidence interval was wide because total cancer counts were small.",
    caveats: [
      "Most non-vaccinated controls came from adjacent birth cohorts invited to registry follow-up rather than from the randomised placebo arms alone, and opportunistic vaccination in controls could not be fully excluded.",
      "Total invasive cancer counts were small (zero in vaccinated women versus seventeen in non-vaccinated women), yielding a wide ninety-five percent confidence interval for vaccine efficacy (two to one hundred percent).",
      "Minor printing discrepancies appear in the article: the abstract lists NCT00169494 for the HPV-012 trial whereas Methods lists NCT00337818, the abstract states 2465 PATRICIA plus 012 participants while Methods totals 2409 plus 66 equals 2475, and the Results text prints 174 320 women-years once alongside 174 340 in Results and Tables 1 and 2."
    ],
    cancers: ["cervical"],
    drugs: ["hpv-bivalent-vaccine", "hpv-quadrivalent-vaccine"],
    trials: ["patricia"],
    registrations: [
      {
        id: "NCT00122681",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT00122681"
      },
      {
        id: "NCT00092534",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT00092534"
      },
      {
        id: "NCT00169494",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT00169494"
      }
    ],
    links: [
      {
        label: "Full text",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8719207/"
      },
      {
        label: "Journal article",
        url: "https://doi.org/10.1136/bmjopen-2021-050669"
      }
    ],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC8719207",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8719207/",
      accessed: "2026-12-20"
    }
  },
  {
    kind: "paper",
    id: "paper-gallium-china-subgroup-hong-cmj-2022",
    name: "Obinutuzumab versus rituximab plus chemotherapy in Chinese patients in GALLIUM",
    tldr: "In the small exploratory Chinese subgroup of GALLIUM, progression-free survival hazard ratios favoured obinutuzumab plus chemotherapy, but confidence intervals crossed no effect.",
    summary: "Exploratory subgroup analysis of fifty-eight Chinese patients with previously untreated advanced follicular lymphoma enrolled in the global phase III GALLIUM trial and randomised to obinutuzumab or rituximab plus CHOP or CVP chemotherapy followed by maintenance.",
    asOf: "2026-12-20",
    journal: "Chinese Medical Journal",
    year: 2022,
    doi: "10.1097/CM9.0000000000001737",
    pmid: "35194005",
    authors: "Hong X, Song Y, Shi Y, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    findings: [],
    whatItMeans: "Point estimates for investigator- and independent-review progression-free survival in Chinese patients were directionally consistent with the global GALLIUM trial, but the subgroup was small, unpowered and open-label, with wide confidence intervals crossing no effect.",
    caveats: [
      "Exploratory single-country subgroup analysis of fifty-eight patients; GALLIUM was not powered to detect treatment differences within China and confidence intervals for progression-free survival crossed no effect.",
      "No Chinese patients received bendamustine because it was not approved in China at enrolment; all received CHOP or CVP chemotherapy.",
      "Supplementary secondary efficacy tables and full adverse-event tables in the DOCX supplement were outside this main-text extraction."
    ],
    cancers: ["follicular-lymphoma"],
    drugs: ["obinutuzumab", "rituximab"],
    trials: ["gallium"],
    registrations: [
      {
        id: "NCT01332968",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01332968"
      }
    ],
    links: [
      {
        label: "Full text",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8869628/"
      },
      {
        label: "Journal article",
        url: "https://doi.org/10.1097/CM9.0000000000001737"
      }
    ],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC8869628",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8869628/",
      accessed: "2026-12-20"
    }
  },
  {
    kind: "paper",
    id: "paper-pollux-castor-age-subgroup-mateos-haematologica-2020",
    name: "Daratumumab regimens by age in relapsed or refractory multiple myeloma in POLLUX and CASTOR",
    tldr: "In age-subgroup analyses of POLLUX and CASTOR, adding daratumumab was associated with longer progression-free survival and deeper responses in patients aged 65 to 74 years and 75 years or older.",
    summary: "Subgroup analysis of patients aged 65 to 74 years and 75 years or older in the phase III POLLUX (daratumumab plus lenalidomide and dexamethasone) and CASTOR (daratumumab plus bortezomib and dexamethasone) trials in relapsed or refractory multiple myeloma.",
    asOf: "2026-12-20",
    journal: "Haematologica",
    year: 2020,
    doi: "10.3324/haematol.2019.217448",
    pmid: "31221782",
    authors: "Mateos MV, Spencer A, Nooka AK, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    findings: [],
    whatItMeans: "Progression-free survival, complete response and MRD-negativity results in older patients (aged 65 to 74 years and 75 years or older) were consistent with the overall POLLUX and CASTOR trials, though subgroups aged 75 years or older were small, overall survival was immature at these cut-offs, and frailty scores were not collected.",
    caveats: [
      "Age subgroups were not powered for formal hypothesis testing, subgroups aged 75 years or older were small, overall survival data were immature at these clinical cut-offs, and geriatric frailty scores were not collected.",
      "Tables 1 to 4 are stored as images without machine-readable cells in the PubMed Central XML, so all extracted numbers come from the main Results text; additional MRD threshold breakdowns in the PDF supplement are outside this extraction.",
      "Overall intention-to-treat progression-free survival rows reflect the March 2017 (POLLUX) and January 2017 (CASTOR) clinical cut-offs."
    ],
    cancers: ["multiple-myeloma"],
    drugs: ["daratumumab", "lenalidomide", "bortezomib", "dexamethasone"],
    trials: ["pollux", "castor"],
    journals: ["haematologica"],
    registrations: [
      {
        id: "NCT02076009",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02076009"
      },
      {
        id: "NCT02136134",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02136134"
      }
    ],
    links: [
      {
        label: "Full text",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7012498/"
      },
      {
        label: "Journal article",
        url: "https://doi.org/10.3324/haematol.2019.217448"
      }
    ],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC7012498",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7012498/",
      accessed: "2026-12-20"
    }
  }
];
