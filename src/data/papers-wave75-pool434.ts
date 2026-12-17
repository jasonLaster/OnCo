import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-16";
const registry = { label: "ClinicalTrials.gov NCT01623349", url: "https://clinicaltrials.gov/study/NCT01623349" };
const ovarianReport = "paper-konstantinopoulos-alpelisib-olaparib-2019";
const ovarianFullText = { label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7025391/" };

// The registry covers both combinations. Only the alpelisib report is counted below.
export const trialWave75Pool434: TrialInput = {
  kind: "trial", id: "nct01623349", nct: "NCT01623349", asOf,
  name: "Olaparib with buparlisib or alpelisib in recurrent ovarian or breast cancer",
  phase: "1", setting: "Recurrent ovarian or breast cancer",
  sponsor: "Dana-Farber Cancer Institute", enrolled: 118,
  allocation: { method: "non-randomized", masking: "open-label", designType: "dose-escalation" },
  tldr: "Researchers tested doses of olaparib with either buparlisib or alpelisib in people whose ovarian or breast cancer had come back.",
  summary: "The study looked for doses that patients could tolerate. The registry counts 118 participants across the study. The alpelisib report covers 34 people who enrolled for that combination, of whom 32 started treatment.",
  result: "For further testing, the researchers chose alpelisib 200 mg once daily with olaparib 200 mg twice daily.",
  cancers: ["ovarian", "breast-cancer"], drugs: ["alpelisib", "olaparib"],
  keyPapers: [ovarianReport], links: [registry, ovarianFullText],
};

// The summaries reproduce the indexed PubMed abstracts. The ovarian manuscript in PMC has a different abstract.
export const papersWave75Pool434: PaperInput[] = [
  {
    kind: "paper", id: ovarianReport, asOf,
    name: "Olaparib and α-specific PI3K inhibitor alpelisib for patients with epithelial ovarian cancer: a dose-escalation and dose-expansion phase 1b trial",
    authors: "Konstantinopoulos PA, Barry WT, Birrer M, Westin SN, Cadoo KA, Shapiro GI, Mayer EL, O'Cearbhaill RE, Coleman RL, Kochupurakkal B, Whalen C, Curtis J, Farooq S, Luo W, Eismann J, Buss MK, Aghajanian C, Mills GB, Palakurthi S, Kirschmeier P, Liu J, Cantley LC, Kaufmann SH, Swisher EM, D'Andrea AD, Winer E, Wulf GM, Matulonis UA.",
    journal: "The Lancet Oncology", year: 2019,
    doi: "10.1016/s1470-2045(18)30905-7", pmid: "30880072",
    paperType: "nonrandomized-trial", studyRole: "primary-report", participants: 34,
    trials: ["nct01623349"], journals: ["lancet-oncology"],
    cancers: ["ovarian", "breast-cancer"], drugs: ["alpelisib", "olaparib"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT01623349", url: registry.url, relation: "primary-study", statedIn: "methods" }],
    tldr: "In a small study of olaparib with alpelisib, tumours shrank in 10 of 28 people treated for recurrent ovarian cancer. Everyone received the combination, so the study cannot show how much each drug contributed.",
    summary: "Background: Based on preclinical work, we found that combination of poly (ADP-ribose) polymerase (PARP) inhibitors with drugs that inhibit the homologous recombination repair (HRR) pathway (such as PI3K inhibitors) might sensitise HRR-proficient epithelial ovarian cancers to PARP inhibitors. We aimed to assess the safety and identify the recommended phase 2 dose of the PARP inhibitor olaparib in combination with the PI3K inhibitor alpelisib in patients with epithelial ovarian cancer and in patients with breast cancer.\n\nMethods: In this multicentre, open-label, phase 1b trial following a 3 + 3 dose-escalation design, we recruited patients aged 18 years or older with the following key eligibility criteria: confirmed diagnosis of either recurrent ovarian, fallopian tube, or primary peritoneal cancer of high-grade serous histology; confirmed diagnosis of either recurrent ovarian, fallopian tube, or primary peritoneal cancer of any histology with known germline BRCA mutations; confirmed diagnosis of recurrent breast cancer of triple-negative histology; or confirmed diagnosis of recurrent breast cancer of any histology with known germline BRCA mutations. Additional patients with epithelial ovarian cancer were enrolled in a dose-expansion cohort. Four dose levels were planned: the starting dose level of alpelisib 250 mg once a day plus olaparib 100 mg twice a day (dose level 0); alpelisib 250 mg once a day plus olaparib 200 mg twice a day (dose level 1); alpelisib 300 mg once a day plus olaparib 200 mg twice a day (dose level 2); and alpelisib 200 mg once a day plus olaparib 200 mg twice a day (dose level 3). Both drugs were administered orally, in tablet formulation. The primary objective was to identify the maximum tolerated dose and the recommended phase 2 dose of the combination of alpelisib and olaparib for patients with epithelial ovarian cancer and patients with breast cancer. Analyses included all patients who received at least one dose of the study drugs. The trial is active, but closed to enrolment; follow-up for patients who completed treatment is ongoing. This trial is registered with ClinicalTrials.gov, number NCT01623349.\n\nFindings: Between Oct 3, 2014, and Dec 21, 2016, we enrolled 34 patients (28 in the dose-escalation cohort and six in the dose-expansion cohort); two in the dose-escalation cohort were ineligible at the day of scheduled study initiation. Maximum tolerated dose and recommended phase 2 dose were identified as alpelisib 200 mg once a day plus olaparib 200 mg twice a day (dose level 3). Considering all dose levels, the most common treatment-related grade 3-4 adverse events were hyperglycaemia (five [16%] of 32 patients), nausea (three [9%]), and increased alanine aminotransferase concentrations (three [9%]). No treatment-related deaths occurred. Dose-limiting toxic effects included hyperglycaemia and fever with decreased neutrophil count. Of the 28 patients with epithelial ovarian cancer, ten (36%) achieved a partial response and 14 (50%) had stable disease according to Response Evaluation Criteria in Solid Tumors 1.1.\n\nInterpretation: Combining alpelisib and olaparib is feasible with no unexpected toxic effects. The observed activity provides preliminary clinical evidence of synergism between olaparib and alpelisib, particularly in epithelial ovarian cancer, and warrants further investigation.\n\nFunding: Ovarian Cancer Dream Team (Stand Up To Cancer, Ovarian Cancer Research Alliance, National Ovarian Cancer Coalition), Breast Cancer Research Foundation, Novartis.",
    sampleFlow: [
      { stage: "Enrolled for alpelisib and olaparib", n: 34, excluded: [{ reason: "Ineligible before treatment", n: 2 }] },
      { stage: "Received study treatment", n: 32 },
      { stage: "Treated for ovarian, fallopian tube or primary peritoneal cancer", n: 28 },
    ],
    analysisTiming: { dataCutoff: "2018-02-15", medianFollowUpMonths: 12, spread: { type: "iqr", lower: 8, upper: 17 } },
    findings: [
      "The study team selected alpelisib 200 mg once daily and olaparib 200 mg twice daily for further study.",
      "Of 32 people treated across both cancers, 3 stopped because of side effects. Two stopped because of high blood sugar and one because of nausea and vomiting.",
      "Of 28 people treated for ovarian cancer, 10 had a partial response and 14 had stable disease.",
    ],
    whatItMeans: "The researchers found a dose to study further. The trial cannot tell whether adding alpelisib helps people live longer than taking olaparib alone.",
    caveats: [
      "The main goal was to find a dose. The study had no comparison group, and the researchers did not require a second scan to confirm tumour shrinkage.",
      "The safety results combine people with ovarian and breast cancer across several doses. The report gives no separate ovarian safety rate.",
      "The main text refers to survival curves by inherited BRCA status in the appendix. The public article text alone does not supply those estimates.",
    ],
    links: [ovarianFullText, registry, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/30880072/" },
      { label: "The Lancet Oncology", url: "https://doi.org/10.1016/s1470-2045(18)30905-7" }],
    tags: ["europepmc-ingest"],
  },
  {
    kind: "paper", id: "paper-sarkar-breast-cancer-biological-age-2026", asOf,
    name: "Chemotherapy-Induced Biological Age Acceleration and Lifetime Outcomes in Breast Cancer Survivors",
    authors: "Sarkar S, Sedrak MS, Carroll JE, Schechter C, Muss HB, Mandelblatt JS.",
    journal: "JAMA Network Open", year: 2026,
    doi: "10.1001/jamanetworkopen.2026.43008", pmid: "43007671",
    paperType: "computational", studyRole: "primary-report", cancers: ["breast-cancer"],
    tldr: "Researchers modelled how faster biological ageing after chemotherapy might affect breast cancer survivors. The estimates depend on the assumption that changes in a single marker of ageing last for life.",
    summary: "Importance: Growing evidence suggests some breast cancer survivors may experience accelerated aging (biological age in excess of chronological age) after receiving chemotherapy.\n\nObjective: To quantify the range of lifetime changes in accelerated aging following chemotherapy.\n\nDesign, setting, and participants: This comparative effectiveness study used an established Cancer Intervention and Surveillance Modeling Network breast cancer model integrating biological aging with breast cancer epidemiology. Biological aging was modeled using data on distributions of postchemotherapy senescence measured by p16INK4a levels, and the model assumed chemotherapy-induced senescence only affected non-breast cancer mortality. The simulated population included US women diagnosed with breast cancer at ages 30 to 79 years between 1990 and 2030, with follow-up until death. Two model simulations were run; the first assumed all women who developed breast cancer received anthracycline, and the second assumed all received nonanthracycline treatment. Modeling was conducted from November 2025 to April 2026. Results were validated by comparing model-predicted trends with findings from the Anthracycline for Early Breast Cancer (ABC) trials.\n\nExposures: More vs less cytotoxic chemotherapy, using exemplar anthracycline-based vs nonanthracycline regimens.\n\nMain outcomes and measures: Lifetime outcomes included the age at which the risk of non-breast cancer mortality exceeded the risk of breast cancer mortality by chemotherapy regimen, posttreatment life-years, and all-cause mortality by age group at diagnosis and median senescence levels.\n\nResults: The study included a simulated population of 400 million US women aged 30 to 79 years diagnosed with breast cancer. Breast cancer survivors who received anthracycline lost 9.4 (IQR, 7.6-11.2) years of remaining life years. Overall, among anthracycline recipients, the risk of non-breast cancer mortality was projected to exceed breast cancer mortality 16 (IQR, 12-19) years earlier than expected based on chronological age. There was heterogeneity in results, with greater variability for women diagnosed at younger vs older ages. Women receiving more vs less cytotoxic regimens were estimated to lose a median difference of 7.6 (IQR, 7.0-8.0) more years of life due to earlier ages at onset of aging-related diseases. The model closely replicated all-cause and 8-year breast cancer survival trends in the ABC trials.\n\nConclusions and relevance: In this simulation model of chemotherapy-induced biological aging, increased breast cancer survival was seen with more (vs less) cytotoxic regimens, but this was paired with greater potential risk of earlier non-breast cancer mortality due to age acceleration. These results suggest the value of integrating knowledge about biological aging into survivorship care and could inform future research to address accelerated aging among breast cancer survivors.",
    findings: [
      "In the simulation, breast cancer survival was higher with anthracycline chemotherapy, while deaths from other causes tended to occur earlier.",
      "Across all ages, the model attributed a median of 7.6 more years lost to accelerated ageing with anthracyclines than without them. Each regimen had its own baseline life expectancy.",
      "The model projected similar overall survival across a lifetime, with differences emerging late in follow-up.",
    ],
    whatItMeans: "These projections suggest a question for long-term studies of breast cancer survivors. They cannot predict how long an individual will live or establish which chemotherapy to choose.",
    caveats: [
      "The researchers simulated the same population under two treatment scenarios. The model assumed that accelerated ageing affected only deaths from causes other than breast cancer.",
      "The model used a single marker of cell ageing and assumed no recovery. The comparison with the ABC trials covered eight years and cannot verify the lifetime projections.",
      "The article points to additional mortality curves in a supplement. The main text gives no counts for each age group in the simulation.",
    ],
    links: [{ label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13752737/" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/43007671/" },
      { label: "JAMA Network Open", url: "https://doi.org/10.1001/jamanetworkopen.2026.43008" }],
    tags: ["europepmc-ingest"],
  },
];
