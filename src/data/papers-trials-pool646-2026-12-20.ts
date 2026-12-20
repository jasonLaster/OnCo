import type { PaperInput } from "@/lib/schema";

export const papersPool646: PaperInput[] = [
  {
    id: "paper-empower-lung-3-cemiplimab-chemo",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Cemiplimab plus chemotherapy versus chemotherapy alone in non-small cell lung cancer: a randomized, controlled, double-blind phase 3 trial",
    journal: "Nature Medicine",
    authors: "Gogishvili M, Melkadze T, Makharadze T, et al.",
    year: 2022,
    pmid: "36008722",
    doi: "10.1038/s41591-022-01977-y",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 466,
    cancers: ["nsclc"],
    drugs: ["cemiplimab"],
    trials: [],
    registrations: [
      {
        id: "NCT03409614",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03409614",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9671806/",
      },
    ],
    tldr: "Adding cemiplimab to first-line platinum-doublet chemotherapy prolonged overall survival and progression-free survival compared with placebo plus chemotherapy in advanced non-small-cell lung cancer.",
    summary:
      "EMPOWER-Lung 3 randomly assigned 466 patients with untreated stage III or IV non-small-cell lung cancer without EGFR, ALK or ROS1 alterations to cemiplimab or placebo with four cycles of platinum-doublet chemotherapy. The trial stopped early at the second interim analysis after meeting its overall survival boundary.",
    whatItMeans:
      "Cemiplimab plus chemotherapy is a first-line immunotherapy-chemotherapy option across squamous and non-squamous disease regardless of PD-L1 expression, with higher rates of grade three or higher treatment-emergent adverse events than chemotherapy alone.",
    caveats: [
      "The trial stopped early at the second interim analysis with 214 deaths, and median follow-up was shorter in the non-squamous subgroup because squamous enrolment was capped.",
      "Subgroup analyses were not powered to establish differences across histology or PD-L1 strata.",
      "This extraction covers the main article. Supplementary analyses and figures are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 16.3,
    },
    findings: [
      "Median overall survival was 21.9 months with cemiplimab plus chemotherapy versus 13.0 months with placebo plus chemotherapy (hazard ratio 0.71, 95% CI 0.53 to 0.93; P = 0.014).",
      "Median progression-free survival was 8.2 months versus 5.0 months (hazard ratio 0.56, 95% CI 0.44 to 0.70; P < 0.0001).",
      "Grade three or higher treatment-emergent adverse events occurred in 136 of 312 patients (43.6%) with cemiplimab plus chemotherapy and 48 of 153 patients (31.4%) with placebo plus chemotherapy.",
    ],
  },
  {
    id: "paper-xu-sorafenib-ebv-cmv-flt3-aml",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Effect of sorafenib maintenance on Epstein-Barr virus and cytomegalovirus infections in patients with FLT3-ITD AML undergoing allogeneic hematopoietic stem cell transplantation: a secondary analysis of a randomized clinical trial",
    journal: "BMC Medicine",
    authors: "Xu X, Fan Z, Wang Y, et al.",
    year: 2022,
    pmid: "36050712",
    doi: "10.1186/s12916-022-02479-x",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 202,
    cancers: ["aml"],
    drugs: ["sorafenib"],
    trials: [],
    registrations: [
      {
        id: "NCT02474290",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02474290",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9436457/",
      },
    ],
    tldr: "Post-transplant sorafenib maintenance did not increase three-year Epstein-Barr virus or cytomegalovirus infections in FLT3-ITD acute myeloid leukaemia, while reducing relapse and improving survival.",
    summary:
      "This extended follow-up of a seven-centre Chinese open-label phase 3 trial followed 202 adults with FLT3-ITD acute myeloid leukaemia randomised to sorafenib maintenance or no maintenance after allogeneic stem cell transplantation for a median of 36.8 months.",
    whatItMeans:
      "Concerns that kinase-inhibitor maintenance after transplant might raise viral reactivation risk were not borne out for sorafenib in this trial, and three-year relapse and survival favoured sorafenib.",
    caveats: [
      "This was a secondary analysis of an open-label trial conducted at seven hospitals in China, and 59 of 100 patients on sorafenib required dose modifications for adverse events.",
      "Confidence intervals for Epstein-Barr virus and cytomegalovirus disease hazard ratios were wide and crossed no effect.",
      "This extraction covers the main article. Supplementary analyses and figures are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 36.8,
    },
    findings: [
      "Three-year cumulative incidence of EBV-DNAemia was 24.0% with sorafenib versus 24.5% with control (hazard ratio 0.930, 95% CI 0.531 to 1.629; P = 0.937), and CMV-DNAemia was 56.0% versus 52.9% (hazard ratio 0.991, 95% CI 0.682 to 1.441; P = 0.997).",
      "Three-year overall survival was 79.0% with sorafenib versus 61.4% with control (hazard ratio 0.481, 95% CI 0.283 to 0.818; P = 0.005).",
      "Three-year cumulative incidence of relapse was 13.0% with sorafenib versus 34.8% with control (hazard ratio 0.306, 95% CI 0.162 to 0.579; P < 0.001).",
    ],
  },
  {
    id: "paper-ultracars-slnb-breast-cancer",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Ultrasound-assisted carbon nanoparticle suspension mapping versus dual tracer-guided sentinel lymph node biopsy in patients with early breast cancer (ultraCars): phase III randomized clinical trial",
    journal: "British Journal of Surgery",
    authors: "Zhang L, Cheng M, Lin Y, et al.",
    year: 2022,
    pmid: "36074703",
    doi: "10.1093/bjs/znac311",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 330,
    cancers: ["breast-cancer"],
    drugs: [],
    trials: [],
    registrations: [
      {
        id: "NCT04951245",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT04951245",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10364740/",
      },
    ],
    tldr: "Ultrasound-assisted carbon nanoparticle suspension mapping was non-inferior to dual-tracer carbon nanoparticle plus indocyanine green mapping for sentinel lymph node identification in early breast cancer.",
    summary:
      "The ultraCars phase 3 trial randomly assigned 330 patients with clinically node-negative early breast cancer (including cN1 disease downstaged to cN0 after neoadjuvant chemotherapy) to ultrasound-assisted carbon nanoparticle suspension mapping or dual-tracer mapping with carbon nanoparticles plus indocyanine green.",
    whatItMeans:
      "Preoperative ultrasound guidance with carbon nanoparticles achieved a sentinel lymph node identification rate within the prespecified six-percentage-point non-inferiority margin without requiring a second fluorescence tracer.",
    caveats: [
      "The primary endpoint was intraoperative sentinel lymph node identification rate rather than false-negative rate or long-term axillary recurrence.",
      "The neoadjuvant chemotherapy subgroup analysis was exploratory and small (79 patients).",
      "This extraction covers the main article. Supplementary analyses and figures are outside its scope.",
    ],
    findings: [
      "Sentinel lymph node identification rate was 94.5% (154 of 163) with ultrasound-assisted carbon nanoparticles versus 95.8% (160 of 167) with dual-tracer mapping (difference -1.3 percentage points, 95% CI -5.9 to 3.3; one-sided non-inferiority P = 0.024 against a six-percentage-point margin).",
      "No tracer-related allergic reactions, local inflammatory reactions, or skin or fat necrosis occurred in either group.",
    ],
  },
  {
    id: "paper-kamilla-final-global-asia",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Final results of the global and Asia cohorts of KAMILLA, a phase IIIB safety trial of trastuzumab emtansine in patients with HER2-positive advanced breast cancer",
    journal: "ESMO Open",
    authors: "Wuerstlein R, Ellis P, Montemurro F, et al.",
    year: 2022,
    pmid: "36084395",
    doi: "10.1016/j.esmoop.2022.100561",
    paperType: "nonrandomized-trial",
    studyRole: "updated-analysis",
    participants: 2185,
    cancers: ["breast-cancer"],
    drugs: ["trastuzumab-emtansine"],
    trials: [],
    registrations: [
      {
        id: "NCT01702571",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01702571",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9588895/",
      },
    ],
    tldr: "In the final KAMILLA analysis of trastuzumab emtansine for HER2-positive advanced breast cancer, grade three or higher thrombocytopenia was more common in the Asia cohort than in the global cohort, while progression-free and overall survival were broadly comparable.",
    summary:
      "KAMILLA was an international open-label single-arm phase 3b safety study enrolling 2,003 patients in a global cohort and 182 patients in an Asia cohort with previously treated HER2-positive locally advanced or metastatic breast cancer.",
    whatItMeans:
      "Trastuzumab emtansine showed consistent efficacy across global and Asian cohorts with no new safety signals, though Asian patients experienced higher rates of grade three or higher thrombocytopenia and dose reductions.",
    caveats: [
      "KAMILLA was a single-arm study without a comparator, and all safety analyses were descriptive with no formal statistical comparisons between cohorts.",
      "The time origin for progression-free survival and overall survival was not explicitly stated in the report.",
      "This extraction covers the main article. Supplementary analyses and figures are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 20.6,
    },
    findings: [
      "Qualifying adverse events of primary interest occurred in 462 of 2,002 patients (23.1%) in the global cohort and 93 of 181 patients (51.4%) in the Asia cohort, driven mainly by grade three or higher thrombocytopenia (3.7% versus 36.5%).",
      "Median progression-free survival was 6.8 months in the global cohort and 5.7 months in the Asia cohort; median overall survival was 27.2 months and 29.5 months, respectively.",
    ],
  },
];
