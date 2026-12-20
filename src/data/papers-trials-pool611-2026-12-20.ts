import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";

const ctLink = (nct: string, label?: string) => ({
  label: label ?? `ClinicalTrials.gov ${nct}`,
  url: `https://clinicaltrials.gov/study/${nct}`,
});
const pmLink = (pmid: string) => ({
  label: `PubMed ${pmid}`,
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
});
const pmcUrl = (pmcid: string) => `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;

function article(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  nct: string,
): Pick<PaperInput, "kind" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links"> {
  const url = pmcUrl(pmcid);
  return {
    kind: "paper",
    year: 2023,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: journal, url: `https://doi.org/${doi}` },
      pmLink(pmid),
      { label: "Full text (PMC)", url },
      ctLink(nct),
    ],
  };
}

export const trialsPool611: TrialInput[] = [
  {
    kind: "trial",
    id: "astral-1",
    name: "ASTRAL-1",
    nct: "NCT02348489",
    asOf,
    phase: "3",
    status: "negative",
    yearReported: 2023,
    enrolled: 815,
    sponsor: "Astex Pharmaceuticals",
    allocation: {
      method: "randomized",
      ratio: "1:1",
      masking: "open-label",
      stratifiedBy: [
        "Age (<75 vs >=75 years)",
        "ECOG performance status (0 to 1 vs 2 to 3)",
        "Study-center region (North America vs Europe vs rest of the world)",
        "Secondary AML or poor-risk cytogenetics",
      ],
    },
    setting: "Adults with newly diagnosed acute myeloid leukaemia unfit for intensive induction chemotherapy",
    tldr: "ASTRAL-1 compared subcutaneous guadecitabine against preselected physician treatment choice in newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy and did not improve complete remission or overall survival.",
    summary:
      "ASTRAL-1 randomly assigned 815 adults with previously untreated acute myeloid leukaemia who were unfit for intensive induction chemotherapy to subcutaneous guadecitabine (n = 408) or a preselected physician treatment choice (n = 407: 42% azacitidine, 43% decitabine, 15% low-dose cytarabine). Half of the participants had Eastern Cooperative Oncology Group performance status 2 to 3, and 42% in the guadecitabine arm and 41% in the treatment choice arm received fewer than four cycles. Neither co-primary endpoint was met, and grade 3 or higher febrile neutropenia, pneumonia and neutropenia were more frequent with guadecitabine.",
    result:
      "Complete remission was 19% (79 of 408) with guadecitabine versus 17% (71 of 407) with treatment choice (stratified P = 0.48); median overall survival was 7.1 versus 8.5 months (hazard ratio 0.97, 95% CI 0.83 to 1.14; stratified log-rank P = 0.73).",
    arms: [
      { name: "Guadecitabine", role: "experimental", n: 408 },
      { name: "Preselected treatment choice (azacitidine, decitabine, or low-dose cytarabine)", role: "active-comparator", n: 407 },
    ],
    cancers: ["aml"],
    drugs: ["azacitidine", "decitabine", "cytarabine"],
    keyPapers: ["paper-fenaux-astral-1-guadecitabine-aml-blood-adv-2023"],
    links: [ctLink("NCT02348489"), pmLink("37276510")],
  },
  {
    kind: "trial",
    id: "alliance-a221602",
    name: "Alliance A221602",
    nct: "NCT03578081",
    asOf,
    phase: "3",
    status: "negative",
    design: "non-inferiority",
    yearReported: 2023,
    enrolled: 690,
    sponsor: "Alliance for Clinical Trials in Oncology / NCI",
    allocation: {
      method: "randomized",
      ratio: "1:1",
      masking: "double-blind",
      sites: 111,
      stratifiedBy: ["Sex", "Highly emetogenic chemotherapy regimen", "5-HT3 receptor antagonist (ondansetron vs palonosetron)"],
    },
    setting: "Patients with malignant disease receiving intravenous highly emetogenic chemotherapy (single-day cisplatin or doxorubicin plus cyclophosphamide)",
    tldr: "Alliance A221602 tested whether omitting an NK-1 receptor antagonist from a four-drug olanzapine-based antiemetic regimen preserved nausea control during highly emetogenic chemotherapy and did not meet non-inferiority.",
    summary:
      "Alliance A221602 was a double-blind, placebo-controlled phase 3 non-inferiority trial that randomly assigned 690 patients receiving highly emetogenic chemotherapy (predominantly women with breast cancer receiving adjuvant doxorubicin plus cyclophosphamide, plus patients receiving cisplatin) to a four-drug antiemetic regimen (5-HT3 antagonist, dexamethasone, olanzapine and intravenous fosaprepitant or aprepitant) or the same three-drug olanzapine regimen with placebo. Among 646 evaluable patients, omitting the NK-1 receptor antagonist resulted in a 7.4 percentage point lower rate of complete freedom from nausea over days 0 to 5 (one-sided 95% confidence upper limit 13.5%, exceeding the 10% non-inferiority margin).",
    result:
      "Overall 0 to 120 hour freedom from nausea was 30% (97 of 320) without an NK-1 receptor antagonist versus 38% (123 of 326) with fosaprepitant or aprepitant (difference 7.4 percentage points, one-sided 95% CI upper limit 13.5 percentage points; non-inferiority P = 0.2443).",
    arms: [
      { name: "Olanzapine, 5-HT3 antagonist, dexamethasone plus placebo (3-drug regimen)", role: "experimental", n: 320 },
      { name: "Olanzapine, 5-HT3 antagonist, dexamethasone plus fosaprepitant or aprepitant (4-drug regimen)", role: "active-comparator", n: 326 },
    ],
    cancers: ["breast-cancer"],
    drugs: ["aprepitant", "dexamethasone", "ondansetron", "palonosetron"],
    keyPapers: ["paper-navari-alliance-a221602-cinv-oncologist-2023"],
    links: [ctLink("NCT03578081"), pmLink("37284847")],
  },
  {
    kind: "trial",
    id: "keylynk-010",
    name: "KEYLYNK-010",
    nct: "NCT03834519",
    asOf,
    phase: "3",
    status: "negative",
    yearReported: 2023,
    enrolled: 793,
    sponsor: "Merck Sharp & Dohme",
    allocation: {
      method: "randomized",
      ratio: "2:1",
      masking: "open-label",
      sites: 193,
      stratifiedBy: ["Prior next-generation hormonal agent (abiraterone vs enzalutamide)", "Measurable disease at baseline (yes vs no)"],
    },
    setting: "Biomarker-unselected metastatic castration-resistant prostate cancer after progression on one next-generation hormonal agent and docetaxel",
    tldr: "KEYLYNK-010 compared pembrolizumab plus olaparib against switching to another hormonal agent in heavily pretreated, biomarker-unselected metastatic castration-resistant prostate cancer and stopped early for futility.",
    summary:
      "KEYLYNK-010 randomly assigned 793 men with biomarker-unselected metastatic castration-resistant prostate cancer that had progressed after prior docetaxel and either abiraterone or enzalutamide (2:1) to pembrolizumab plus olaparib (n = 529) or the alternative next-generation hormonal agent (n = 264). The trial was stopped for futility after the second interim analysis: neither radiographic progression-free survival nor overall survival improved, while grade 3 to 5 treatment-related adverse events were substantially more common with pembrolizumab plus olaparib.",
    result:
      "Median radiographic progression-free survival was 4.4 versus 4.2 months (hazard ratio 1.02, 95% CI 0.82 to 1.25; one-sided P = 0.5544); median overall survival was 15.8 versus 14.6 months (hazard ratio 0.94, 95% CI 0.77 to 1.14; one-sided P = 0.2616).",
    arms: [
      { name: "Pembrolizumab plus olaparib", role: "experimental", n: 529 },
      { name: "Next-generation hormonal agent (abiraterone acetate plus prednisone or enzalutamide)", role: "active-comparator", n: 264 },
    ],
    cancers: ["prostate"],
    drugs: ["pembrolizumab", "olaparib", "abiraterone", "enzalutamide"],
    targets: ["parp", "brca"],
    keyPapers: ["paper-antonarakis-keylynk-010-mcrpc-jco-2023"],
    links: [ctLink("NCT03834519"), pmLink("37290035")],
  },
];

export const papersPool611: PaperInput[] = [
  {
    ...article("37270691", "PMC10351948", "10.1200/JCO.23.00903", "Journal of Clinical Oncology", "NCT01515787"),
    id: "paper-basch-prospect-pros-jco-2023",
    name: "PROSPECT (Alliance N1048): patient-reported outcomes during and after neoadjuvant FOLFOX versus chemoradiation in rectal cancer",
    authors: "Basch E, Dueck AC, Mitchell SA, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 940,
    tldr: "In the PROSPECT rectal cancer trial, patients on neoadjuvant FOLFOX had less diarrhoea and better bowel function before surgery, whereas chemoradiation caused fewer systemic symptoms during treatment; by 12 months after surgery, fatigue, neuropathy and sexual function favoured FOLFOX.",
    summary:
      "Prespecified patient-reported outcomes report from the randomised phase 2/3 PROSPECT trial comparing neoadjuvant FOLFOX with selective chemoradiation against standard pelvic chemoradiation in locally advanced rectal cancer suitable for sphincter-sparing surgery. Of 1,194 randomly assigned patients and 1,128 who started treatment, 940 (493 FOLFOX, 447 chemoradiation) contributed baseline and post-baseline PRO-CTCAE symptom data across 14 symptoms, and 373 (200 FOLFOX, 173 chemoradiation) completed additional bowel, bladder, sexual function and overall quality-of-life instruments. During neoadjuvant therapy, diarrhoea was lower and bowel function better with FOLFOX, while 12 systemic symptoms including fatigue, neuropathy, nausea, constipation and appetite loss were lower with chemoradiation. At 12 months after surgery, fatigue, neuropathy and sexual function were significantly better with FOLFOX, with no difference in bladder function or overall quality of life.",
    findings: [
      "During neoadjuvant treatment, severe (composite score 3) fatigue affected 41.7% (205 of 492) with FOLFOX versus 19.5% (87 of 446) with chemoradiation, and severe neuropathy affected 19.1% (94 of 492) with FOLFOX, whereas severe diarrhoea affected 19.7% (88 of 447) with chemoradiation.",
      "At 12 months after surgery, fatigue and neuropathy rates were significantly lower with FOLFOX (both multiplicity-adjusted P < 0.05), and male and female sexual function scores were significantly better with FOLFOX (multiplicity-adjusted P < 0.05).",
      "No significant differences were detected in bladder function or overall health-related quality of life at any time point after multiplicity adjustment.",
    ],
    whatItMeans:
      "Because disease-free survival was non-inferior in PROSPECT, the contrasting symptom timelines help patients and clinicians weigh short-term chemotherapy side effects before surgery against lower fatigue, neuropathy and sexual dysfunction a year after surgery.",
    caveats: [
      "Open-label trial; analyses were conducted in the per-protocol population who initiated treatment and completed baseline and at least one post-baseline survey (940 of 1,194 randomised; 373 for additional quality-of-life scales).",
      "Participants enrolled in Switzerland were excluded from PRO collection because translations and electronic access were not feasible at trial start.",
      "In the PMC XML copy, appendix tables A1 to A5 and Table 1 are image-only or online-only without machine-readable XML cells, so exact counts are limited to those printed in the article text.",
    ],
    cancers: ["colorectal", "rectal-cancer"],
    trials: ["prospect"],
    drugs: ["folfox", "fluorouracil", "capecitabine"],
  },
  {
    ...article("37276510", "PMC10471926", "10.1182/bloodadvances.2023010179", "Blood Advances", "NCT02348489"),
    id: "paper-fenaux-astral-1-guadecitabine-aml-blood-adv-2023",
    name: "ASTRAL-1: guadecitabine versus treatment choice in newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy",
    authors: "Fenaux P, Gobbi M, Kropf PL, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 815,
    tldr: "In the phase 3 ASTRAL-1 trial in newly diagnosed acute myeloid leukaemia unfit for intensive chemotherapy, guadecitabine did not improve complete remission or overall survival over azacitidine, decitabine or low-dose cytarabine, and caused more severe febrile neutropenia, neutropenia and pneumonia.",
    summary:
      "Global, open-label phase 3 randomised trial comparing subcutaneous guadecitabine (n = 408) against preselected physician treatment choice (n = 407: 42% azacitidine, 43% decitabine, 15% low-dose cytarabine) in 815 adults with newly diagnosed acute myeloid leukaemia unfit for intensive induction chemotherapy. After a median follow-up of 25.5 months, neither co-primary endpoint was met: complete remission was 19% versus 17% (stratified P = 0.48) and median overall survival was 7.1 versus 8.5 months (hazard ratio 0.97, 95% CI 0.83 to 1.14; stratified log-rank P = 0.73). Grade 3 or higher adverse events occurred in 92% versus 88% of treated patients, with significantly higher rates of febrile neutropenia (34% vs 27%), pneumonia (29% vs 20%) and neutropenia (27% vs 21%) in the guadecitabine arm.",
    findings: [
      "Complete remission (co-primary endpoint) was 19% (79 of 408) with guadecitabine versus 17% (71 of 407) with treatment choice (difference 1.92 percentage points, 95% CI -3.67 to 7.50; stratified P = 0.48).",
      "Median overall survival (co-primary endpoint) was 7.1 months with guadecitabine versus 8.5 months with treatment choice (hazard ratio 0.97, 95% CI 0.83 to 1.14; stratified log-rank P = 0.73); 12-month survival was 37% versus 36% and 24-month survival was 18% versus 14%.",
      "In a post hoc subgroup of patients who received at least four treatment cycles, median overall survival was 15.6 versus 13.0 months (hazard ratio 0.78, 95% CI 0.64 to 0.96; log-rank P = 0.02), which is subject to post-randomisation selection bias.",
      "Grade 3 or higher adverse events occurred in 92% (367 of 401) versus 88% (343 of 392), with higher grade 3 or higher febrile neutropenia (34% vs 27%), pneumonia (29% vs 20%) and neutropenia (27% vs 21%) with guadecitabine (all P < 0.05).",
    ],
    whatItMeans:
      "Guadecitabine failed to outperform standard hypomethylating agents or low-dose cytarabine in unfit newly diagnosed acute myeloid leukaemia and increased serious neutropenic infections; treatment in this setting has since moved to venetoclax-based combinations.",
    caveats: [
      "Open-label trial conducted before venetoclax plus azacitidine became standard of care in unfit newly diagnosed acute myeloid leukaemia.",
      "A large share of patients (42% guadecitabine, 41% treatment choice) received fewer than four treatment cycles, and half had ECOG performance status 2 to 3.",
      "The survival association in patients receiving four or more cycles is post hoc and defined by a post-randomisation event, so it cannot establish a causal benefit.",
    ],
    cancers: ["aml"],
    trials: ["astral-1"],
    drugs: ["azacitidine", "decitabine", "cytarabine"],
  },
  {
    ...article("37284847", "PMC10400142", "10.1093/oncolo/oyad140", "The Oncologist", "NCT03578081"),
    id: "paper-navari-alliance-a221602-cinv-oncologist-2023",
    name: "Alliance A221602: olanzapine with or without fosaprepitant for preventing chemotherapy-induced nausea and vomiting",
    authors: "Navari RM, Le-Rademacher J, Smieliauskas F, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 690,
    tldr: "In the double-blind phase 3 Alliance A221602 trial, dropping the NK-1 receptor antagonist from a four-drug olanzapine-based antiemetic regimen failed to meet non-inferiority for preventing nausea during highly emetogenic chemotherapy.",
    summary:
      "Double-blind, placebo-controlled phase 3 non-inferiority trial enrolling 690 patients (646 evaluable) receiving intravenous highly emetogenic chemotherapy (single-day cisplatin at least 70 mg/m2 or doxorubicin plus cyclophosphamide) across 111 sites. All participants received a 5-HT3 receptor antagonist, dexamethasone and olanzapine, and were randomly assigned to intravenous fosaprepitant or aprepitant versus placebo. Overall 0 to 120 hour freedom from nausea was 30% (97 of 320) without an NK-1 receptor antagonist versus 38% (123 of 326) with it (difference 7.4 percentage points, one-sided 95% confidence upper limit 13.5 percentage points; non-inferiority P = 0.2443 against the 10% margin). Complete response (no vomiting and no rescue medication) was 47% (151 of 320) versus 55% (179 of 326; P = 0.0497), while first-24-hour sedation was higher in the NK-1 antagonist arm (P = 0.017).",
    findings: [
      "Primary endpoint (0 to 120 hour no nausea): 30% (97 of 320) with olanzapine plus placebo versus 38% (123 of 326) with olanzapine plus fosaprepitant or aprepitant; difference 7.4 percentage points (one-sided 95% CI upper limit 13.5 percentage points; non-inferiority P = 0.2443, margin 10 percentage points).",
      "Secondary endpoint complete response (no vomiting and no rescue antiemetics over 0 to 120 hours): 47% (151 of 320) without NK-1 antagonist versus 55% (179 of 326) with NK-1 antagonist (two-sided chi-square P = 0.0497).",
      "Undesired sedation during the first 24 hours was higher in the NK-1 receptor antagonist arm (P = 0.017), with no evident difference in undesired appetite increase.",
    ],
    whatItMeans:
      "The trial supports keeping an NK-1 receptor antagonist alongside olanzapine, dexamethasone and a 5-HT3 antagonist as the four-drug standard for preventing nausea and vomiting from highly emetogenic chemotherapy.",
    caveats: [
      "Efficacy was analysed in the modified intention-to-treat evaluable population (646 of 690 enrolled patients, 93.6%).",
      "Because non-inferiority was not met for the overall period, acute and delayed period nausea tests were not formally conducted under the gatekeeping procedure.",
      "Most participants were women with breast cancer receiving adjuvant doxorubicin plus cyclophosphamide (508 of 646 evaluable); chemotherapy and sex subgroup tables were descriptive without hypothesis tests.",
    ],
    cancers: ["breast-cancer"],
    trials: ["alliance-a221602"],
    drugs: ["aprepitant", "dexamethasone", "ondansetron", "palonosetron"],
  },
  {
    ...article("37290035", "PMC10419579", "10.1200/JCO.23.00233", "Journal of Clinical Oncology", "NCT03834519"),
    id: "paper-antonarakis-keylynk-010-mcrpc-jco-2023",
    name: "KEYLYNK-010: pembrolizumab plus olaparib versus next-generation hormonal agent in biomarker-unselected metastatic castration-resistant prostate cancer",
    authors: "Antonarakis ES, Park SH, Goh JC, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 793,
    tldr: "In the phase 3 KEYLYNK-010 trial, pembrolizumab plus olaparib did not improve radiographic progression-free survival or overall survival over switching to abiraterone or enzalutamide in previously treated, biomarker-unselected metastatic castration-resistant prostate cancer, and caused more severe toxicity.",
    summary:
      "Open-label phase 3 randomised trial (2:1) comparing pembrolizumab plus olaparib (n = 529) against a next-generation hormonal agent (abiraterone acetate plus prednisone or enzalutamide, n = 264) in 793 men with biomarker-unselected metastatic castration-resistant prostate cancer after prior docetaxel and one prior hormonal agent. The trial was stopped for futility at the second interim analysis (median follow-up 18.7 months). Neither dual primary endpoint was met: median radiographic progression-free survival at final rPFS analysis (IA1, median follow-up 12.7 months) was 4.4 versus 4.2 months (hazard ratio 1.02, 95% CI 0.82 to 1.25; one-sided P = 0.5544), and median overall survival at IA2 was 15.8 versus 14.6 months (hazard ratio 0.94, 95% CI 0.77 to 1.14; one-sided P = 0.2616). Grade 3 to 5 treatment-related adverse events occurred in 34.6% (182 of 526, including 4 deaths) versus 9.0% (23 of 256, no treatment-related deaths).",
    findings: [
      "Dual primary endpoint rPFS at final analysis (IA1): median 4.4 versus 4.2 months (hazard ratio 1.02, 95% CI 0.82 to 1.25; one-sided P = 0.5544; 291 vs 128 events).",
      "Dual primary endpoint OS at final analysis (IA2, stopped for futility): median 15.8 versus 14.6 months (hazard ratio 0.94, 95% CI 0.77 to 1.14; one-sided P = 0.2616; 293 vs 149 deaths).",
      "Exploratory BRCA-mutated subgroup (52 vs 24 patients): rPFS hazard ratio 0.40 (95% CI 0.21 to 0.79) and OS hazard ratio 0.52 (95% CI 0.27 to 0.99); HRR-mutated subgroup (138 vs 59): rPFS hazard ratio 0.69 (95% CI 0.46 to 1.03) and OS hazard ratio 0.88 (95% CI 0.59 to 1.33).",
      "Grade 3 to 5 treatment-related adverse events affected 34.6% (182 of 526, including 4 treatment-related deaths) with pembrolizumab plus olaparib versus 9.0% (23 of 256, grade 3 to 4, 0 deaths) with next-generation hormonal therapy.",
    ],
    whatItMeans:
      "Adding pembrolizumab to olaparib does not improve survival in unselected men with heavily pretreated metastatic castration-resistant prostate cancer and adds substantial toxicity; PARP inhibition remains targeted to patients with BRCA or homologous recombination repair alterations.",
    caveats: [
      "Open-label trial stopped early for futility at the second interim analysis; because neither dual primary endpoint was met, time to first subsequent therapy was not formally tested.",
      "Biomarker subgroups (HRR-mutated, BRCA-mutated, PD-L1 CPS) were exploratory without multiplicity control or formal interaction tests.",
      "In the PMC XML copy, Tables 1 to 3 are image-only without machine-readable XML cells, so extracted values come from the article results prose.",
    ],
    cancers: ["prostate"],
    trials: ["keylynk-010"],
    drugs: ["pembrolizumab", "olaparib", "abiraterone", "enzalutamide"],
    targets: ["parp", "brca"],
  },
];
