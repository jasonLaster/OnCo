import type { PaperInput } from "@/lib/schema";

export const papersPool621: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-rule-mabcute-rituximab-maintenance-2022",
    asOf: "2026-12-20",
    name: "Efficacy and safety assessment of prolonged maintenance with subcutaneous rituximab in patients with relapsed or refractory indolent non-Hodgkin lymphoma: results of the phase III MabCute study",
    authors: "Rule S, Barreto W, Briones J, et al.",
    journal: "Haematologica",
    year: 2022,
    pmid: "34134469",
    doi: "10.3324/haematol.2020.274803",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 692,
    changedPractice: false,
    tldr: "In the phase 3 MabCute trial for relapsed or refractory indolent non-Hodgkin lymphoma, extending subcutaneous rituximab maintenance beyond two years could not answer the primary progression-free survival question because too few events occurred, and two years of maintenance remains standard.",
    summary: "MabCute enrolled 692 adults with relapsed or refractory CD20-positive indolent non-Hodgkin lymphoma for rituximab plus chemotherapy induction, followed by two years of subcutaneous rituximab in 494 responders. A total of 276 continuing responders were randomised to extended subcutaneous rituximab maintenance (138 patients) or observation (138 patients). At a median follow-up of 28.1 months, only 46 progression-free survival events occurred against 129 needed for 80% power, giving a hazard ratio of 0.76 (95% confidence interval 0.37 to 1.53; stratified log-rank P = 0.410). Serious adverse events were similar between arms (22.5% versus 23.2%), while grade 3 or higher neutropenia (8.7% versus 5.8%) and pneumonia (5.1% versus 2.9%) were slightly more common with extended rituximab.",
    whatItMeans: "Extending rituximab maintenance past two years did not show a clear benefit over observation in relapsed or refractory indolent non-Hodgkin lymphoma, though the study was underpowered because far fewer patients progressed than expected.",
    caveats: [
      "The primary progression-free survival endpoint could not be formally answered because only 46 of the 129 required events occurred by study end.",
      "An early wording difference in the protocol caused uneven adverse event collection between arms in Maintenance II until a retrospective amendment for grade 3 or higher events was applied.",
      "Table 2 lists grade 3 or higher events affecting at least 1% of patients in either arm. It reports 48 of 138 patients on extended maintenance and 40 of 138 under observation."
    ],
    cohorts: [
      { name: "Induction ITT population", n: 692, role: "study-cohort" },
      { name: "Maintenance I treated population", n: 494, role: "study-cohort" },
      { name: "Maintenance II randomized ITT population", n: 276, role: "study-cohort" }
    ],
    cancers: ["non-hodgkin-lymphoma", "follicular-lymphoma", "marginal-zone-lymphoma", "waldenstrom"],
    drugs: ["rituximab", "bendamustine"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8804572/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34134469/" },
      { label: "Journal article", url: "https://doi.org/10.3324/haematol.2020.274803" },
      { label: "ClinicalTrials.gov (NCT01461928)", url: "https://clinicaltrials.gov/study/NCT01461928" },
      { label: "PubMed commentary (PMID 34134474)", url: "https://pubmed.ncbi.nlm.nih.gov/34134474/" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT01461928", url: "https://clinicaltrials.gov/study/NCT01461928", relation: "primary-study" }
    ],
    sampleFlow: [
      { stage: "Induction ITT population", n: 692 },
      { stage: "Maintenance I treated population", n: 494 },
      { stage: "Maintenance II randomized ITT population", n: 276 }
    ]
  },
  {
    kind: "paper",
    id: "paper-san-miguel-maia-alcyone-mrd-2022",
    asOf: "2026-12-20",
    name: "Sustained minimal residual disease negativity in newly diagnosed multiple myeloma and the impact of daratumumab in MAIA and ALCYONE",
    authors: "San-Miguel J, Avet-Loiseau H, Paiva B, et al.",
    journal: "Blood",
    year: 2022,
    pmid: "34269818",
    doi: "10.1182/blood.2020010439",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 1443,
    changedPractice: false,
    tldr: "In the MAIA and ALCYONE trials for transplant-ineligible newly diagnosed multiple myeloma, adding daratumumab increased minimal residual disease negativity lasting at least six or twelve months, and achieving negative status was strongly associated with longer progression-free survival.",
    summary: "This secondary and post hoc analysis evaluated minimal residual disease negativity at a sensitivity of 1 in 100,000 cells using next-generation sequencing in MAIA (737 patients; median follow-up 36.4 months) and ALCYONE (706 patients; median follow-up 40.1 months). In the intention-to-treat populations, daratumumab increased minimal residual disease negativity lasting at least 6 months (14.9% versus 4.3% in MAIA; 15.7% versus 4.5% in ALCYONE) and at least 12 months (10.9% versus 2.4% in MAIA; 14.0% versus 2.8% in ALCYONE; all P < 0.0001). Across both trials pooled, patients who achieved negative status had much lower risk of progression or death than those who remained positive (hazard ratio 0.19; 95% confidence interval 0.14 to 0.26).",
    whatItMeans: "Daratumumab-based first-line regimens produce deeper and more durable remissions than standard therapy alone in older or transplant-ineligible myeloma, and sustained clearance of residual myeloma cells marks patients with longer remission.",
    caveats: [
      "Progression-free survival comparisons by minimal residual disease status are post hoc analyses grouping patients by a post-randomisation response outcome rather than randomised assignment.",
      "Minimal residual disease testing was performed only in patients achieving complete response or better, and patients with missing or indeterminate samples were counted as positive.",
      "Few patients in the control arms achieved 12-month sustained negativity (9 in MAIA and 10 in ALCYONE), limiting subgroup precision."
    ],
    cohorts: [
      { name: "MAIA ITT population", n: 737, role: "study-cohort" },
      { name: "ALCYONE ITT population", n: 706, role: "study-cohort" },
      { name: "Pooled MAIA and ALCYONE ITT population", n: 1443, role: "study-cohort" }
    ],
    cancers: ["multiple-myeloma"],
    drugs: ["daratumumab", "lenalidomide", "dexamethasone", "bortezomib", "melphalan", "prednisone"],
    related: ["paper-maia-daratumumab-rd-nejm-2019"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8796656/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34269818/" },
      { label: "Journal article", url: "https://doi.org/10.1182/blood.2020010439" },
      { label: "ClinicalTrials.gov (NCT02252172)", url: "https://clinicaltrials.gov/study/NCT02252172" },
      { label: "ClinicalTrials.gov (NCT02195479)", url: "https://clinicaltrials.gov/study/NCT02195479" },
      { label: "PubMed commentary (PMID 35084473)", url: "https://pubmed.ncbi.nlm.nih.gov/35084473/" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT02252172", url: "https://clinicaltrials.gov/study/NCT02252172", relation: "parent-trial" },
      { registry: "ClinicalTrials.gov", id: "NCT02195479", url: "https://clinicaltrials.gov/study/NCT02195479", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "Pooled MAIA and ALCYONE ITT population", n: 1443 },
      { stage: "MAIA ITT population", n: 737 },
      { stage: "ALCYONE ITT population", n: 706 }
    ]
  },
  {
    kind: "paper",
    id: "paper-becattini-caravaggio-renal-function-2022",
    asOf: "2026-12-20",
    name: "Renal function and clinical outcome of patients with cancer-associated venous thromboembolism randomized to receive apixaban or dalteparin. Results from the Caravaggio trial",
    authors: "Becattini C, Bauersachs R, Maraziti G, et al.",
    journal: "Haematologica",
    year: 2022,
    pmid: "34382385",
    doi: "10.3324/haematol.2021.279072",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 1142,
    changedPractice: false,
    tldr: "In a prespecified analysis of the Caravaggio trial for cancer-associated blood clots, moderate kidney impairment did not increase major bleeding or clot recurrence, and apixaban kept a similar safety profile to dalteparin.",
    summary: "This prespecified Caravaggio analysis included 1,142 adults with cancer and acute proximal deep vein thrombosis or pulmonary embolism who had baseline creatinine clearance of at least 30 mL per minute, including 275 with moderate renal impairment (30 to 59 mL per minute). Over 180 days, major bleeding was similar in moderate versus no or mild renal impairment (4.0% versus 3.8%; hazard ratio 1.06, 95% confidence interval 0.53 to 2.11), with no treatment interaction between apixaban and dalteparin (P for interaction = 0.8819). In moderate renal impairment, recurrent venous thromboembolism occurred in 2.2% with apixaban versus 8.0% with dalteparin (hazard ratio 0.27, 95% confidence interval 0.08 to 0.96; P for interaction = 0.1085). In time-varying multivariate analysis, advanced or metastatic cancer predicted major bleeding (hazard ratio 2.84, 95% confidence interval 1.20 to 6.71).",
    whatItMeans: "Moderate kidney impairment does not appear to worsen major bleeding with oral apixaban compared with injected dalteparin for cancer-associated thrombosis, though patients with severe kidney failure below 30 mL per minute were excluded.",
    caveats: [
      "Subgroup comparisons by baseline kidney function were exploratory with no adjustment for multiple testing, and interaction P values for treatment by renal impairment were not statistically significant.",
      "Patients with severe renal impairment (creatinine clearance below 30 mL per minute) were excluded from Caravaggio.",
      "In Table 4, recurrent clots occurred in 3 of 137 patients on apixaban and 11 of 138 on dalteparin in the moderate kidney impairment subgroup."
    ],
    cohorts: [
      { name: "Caravaggio renal function analysis set", n: 1142, role: "study-cohort" },
      { name: "Moderate renal impairment subgroup (CrCl 30 to 59 mL/min)", n: 275, role: "study-cohort" }
    ],
    cancers: ["metastatic-cancer"],
    drugs: ["apixaban", "dalteparin"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9244816/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34382385/" },
      { label: "Journal article", url: "https://doi.org/10.3324/haematol.2021.279072" },
      { label: "ClinicalTrials.gov (NCT03045406)", url: "https://clinicaltrials.gov/study/NCT03045406" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT03045406", url: "https://clinicaltrials.gov/study/NCT03045406", relation: "parent-trial" }
    ],
    sampleFlow: [
      { stage: "Caravaggio renal function analysis set", n: 1142 },
      { stage: "Moderate renal impairment subgroup", n: 275 }
    ]
  },
  {
    kind: "paper",
    id: "paper-fuchs-keynote061-2yr-update-2022",
    asOf: "2026-12-20",
    name: "Pembrolizumab versus paclitaxel for previously treated PD-L1-positive advanced gastric or gastroesophageal junction cancer: 2-year update of the randomized phase 3 KEYNOTE-061 trial",
    authors: "Fuchs CS, Ozguroglu M, Bang YJ, et al.",
    journal: "Gastric Cancer",
    year: 2022,
    pmid: "34468869",
    doi: "10.1007/s10120-021-01227-z",
    paperType: "rct",
    studyRole: "updated-analysis",
    participants: 592,
    changedPractice: false,
    tldr: "After two additional years of follow-up in KEYNOTE-061, second-line pembrolizumab did not significantly prolong overall survival compared with paclitaxel in PD-L1-positive advanced gastric or gastro-oesophageal junction cancer, though 24-month survival was numerically higher and severe treatment-related side effects were fewer.",
    summary: "KEYNOTE-061 randomly assigned 592 patients with previously treated advanced gastric or gastro-oesophageal junction adenocarcinoma to pembrolizumab or paclitaxel, including 395 patients in the primary PD-L1 combined positive score 1 or higher population (196 pembrolizumab, 199 paclitaxel). After two additional years of follow-up (cutoff October 7, 2019; 366 of 395 deaths), median overall survival was 9.1 versus 8.3 months (hazard ratio 0.81, 95% confidence interval 0.66 to 1.00) with 24-month survival rates of 19.9% versus 8.5%. Median progression-free survival was 1.5 versus 4.1 months (hazard ratio 1.25, 95% confidence interval 1.02 to 1.54). In post hoc subgroups with higher PD-L1 scores, overall survival hazard ratios were 0.72 (score 5 or higher) and 0.69 (score 10 or higher). Grade 3 to 5 treatment-related adverse events occurred in 15.0% with pembrolizumab versus 35.1% with paclitaxel.",
    whatItMeans: "Even with mature long-term follow-up, pembrolizumab monotherapy did not beat paclitaxel on overall survival in the primary PD-L1-positive second-line population, though patients with higher PD-L1 expression or better performance status showed numerically stronger long-term survival and fewer severe chemotherapy side effects.",
    caveats: [
      "KEYNOTE-061 missed its primary overall survival endpoint at the primary analysis, so this two-year update and all subgroup analyses are descriptive without formal alpha control.",
      "Analyses of PD-L1 combined positive score 5 or higher and 10 or higher subgroups were post hoc.",
      "The open-label design led to more untreated patients and potentially different subsequent therapies in the paclitaxel arm."
    ],
    cohorts: [
      { name: "Overall randomized ITT population", n: 592, role: "study-cohort" },
      { name: "Overall as-treated safety population", n: 570, role: "study-cohort" },
      { name: "PD-L1 CPS >=1 ITT population", n: 395, role: "study-cohort" },
      { name: "PD-L1 CPS >=5 post hoc subgroup", n: 186, role: "study-cohort" },
      { name: "PD-L1 CPS >=10 post hoc subgroup", n: 108, role: "study-cohort" }
    ],
    cancers: ["gastric"],
    drugs: ["pembrolizumab", "paclitaxel"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8732941/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/34468869/" },
      { label: "Journal article", url: "https://doi.org/10.1007/s10120-021-01227-z" },
      { label: "ClinicalTrials.gov (NCT02370498)", url: "https://clinicaltrials.gov/study/NCT02370498" }
    ],
    registrations: [
      { registry: "ClinicalTrials.gov", id: "NCT02370498", url: "https://clinicaltrials.gov/study/NCT02370498", relation: "primary-study" }
    ],
    sampleFlow: [
      { stage: "Overall randomized ITT population", n: 592 },
      { stage: "Overall as-treated safety population", n: 570 },
      { stage: "PD-L1 CPS >=1 ITT population", n: 395 }
    ]
  }
];
