import type { PaperInput } from "@/lib/schema";

export const papersPool647: PaperInput[] = [
  {
    id: "paper-periop-01-tinzaparin-colorectal",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Efficacy and safety of extended duration to perioperative thromboprophylaxis with low molecular weight heparin on disease-free survival after surgical resection of colorectal cancer (PERIOP-01): multicentre, open label, randomised controlled trial",
    journal: "The BMJ",
    authors: "Auer RC, Ott M, Karanicolas P, et al.",
    year: 2022,
    pmid: "36100263",
    doi: "10.1136/bmj-2022-071375",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 614,
    cancers: ["colorectal"],
    drugs: ["tinzaparin"],
    trials: [],
    registrations: [
      {
        id: "NCT01455831",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01455831",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9468899/",
      },
    ],
    tldr: "Extended perioperative tinzaparin did not improve three-year disease-free survival or five-year overall survival compared with in-hospital thromboprophylaxis after colorectal cancer surgery.",
    summary:
      "PERIOP-01 randomised adults undergoing surgical resection for non-metastatic colon or rectal adenocarcinoma to daily tinzaparin from decision to operate through 56 days postoperatively or in-hospital thromboprophylaxis alone. The trial stopped early for futility with no improvement in disease-free survival or overall survival.",
    whatItMeans:
      "Extending low-molecular-weight heparin after colorectal cancer surgery did not reduce cancer recurrence or improve survival, and both venous thromboembolism and major bleeding were infrequent in both groups.",
    caveats: [
      "The trial was open label and stopped recruitment early at the first interim analysis for futility, enrolling 614 of the planned 1075 participants.",
      "Both colon and rectal cancer patients were enrolled together; Table 2 prints P values for wound infections and anastomotic leakage that appear transposed relative to the reported counts.",
      "This extraction covers the main article. Supplementary analyses and figures are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 35,
    },
    findings: [
      "Three-year disease-free survival was 76.5% (235 of 307) with extended tinzaparin versus 79.2% (243 of 307) with in-hospital thromboprophylaxis (hazard ratio 1.1, 95% CI 0.90 to 1.33; P = 0.4).",
      "Five-year overall survival was 88.6% (272 of 307) with extended tinzaparin versus 91.2% (280 of 307) with in-hospital thromboprophylaxis (hazard ratio 1.12, 95% CI 0.72 to 1.76; P = 0.1).",
      "Postoperative venous thromboembolism occurred in 5 of 307 (1.6%) versus 4 of 307 (1.3%) patients (P = 0.8), and major surgery-related bleeding occurred in 1 of 307 (0.3%) versus 6 of 307 (2.0%) patients (P = 0.1).",
    ],
  },
  {
    id: "paper-compleement-1-italy-ribociclib",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Safety and Efficacy of Ribociclib in Combination with Letrozole in Patients with HR+, HER2− Advanced Breast Cancer: Results from the Italian Subpopulation of Phase 3b CompLEEment-1 Study",
    journal: "Targeted Oncology",
    authors: "De Laurentiis M, Caputo R, Mazza M, et al.",
    year: 2022,
    pmid: "36152144",
    doi: "10.1007/s11523-022-00913-x",
    paperType: "nonrandomized-trial",
    studyRole: "secondary-analysis",
    participants: 554,
    cancers: ["breast-hr-positive"],
    drugs: ["ribociclib", "letrozole", "goserelin"],
    trials: [],
    registrations: [
      {
        id: "NCT02941926",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02941926",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9684264/",
      },
    ],
    tldr: "In the single-arm Italian subpopulation of CompLEEment-1, ribociclib plus letrozole produced grade 3 or higher adverse events in 77.8% of patients and an investigator-assessed overall response rate of 28.2% overall (42.8% with measurable disease).",
    summary:
      "This country-level subgroup report describes 554 Italian patients with hormone receptor-positive, HER2-negative advanced breast cancer treated with first-line ribociclib plus letrozole (with goserelin in men and premenopausal women) in the open-label, single-arm Phase 3b CompLEEment-1 study.",
    whatItMeans:
      "Safety and tumour response rates in Italian patients were broadly consistent with the global CompLEEment-1 cohort, though the single-arm design cannot isolate treatment effects against an alternative therapy.",
    caveats: [
      "CompLEEment-1 is a single-arm, open-label study with no control arm and no overall survival endpoint; this paper reports only the Italian national subgroup.",
      "Disposition text reports 66 patients (11.9%) discontinuing treatment due to adverse events, whereas Table 2 lists 70 patients (12.6%) with adverse events leading to discontinuation.",
      "This extraction covers the main article. Supplementary tables and figures are outside its scope.",
    ],
    findings: [
      "Grade 3 or higher adverse events occurred in 431 of 554 patients (77.8%), treatment-related grade 3 or higher events in 394 of 554 (71.1%), and adverse events leading to discontinuation in 70 of 554 (12.6%).",
      "Investigator-assessed overall response rate was 28.2% (156 of 554; 95% CI 24.4 to 32.1) across all Italian patients and 42.8% (151 of 353; 95% CI 37.6 to 48.1) among those with measurable disease.",
      "Median time to progression was 26.7 months (95% CI 24.8 to non-estimable).",
    ],
  },
  {
    id: "paper-ct-p16-bevacizumab-biosimilar-nsclc",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Candidate Bevacizumab Biosimilar CT-P16 versus European Union Reference Bevacizumab in Patients with Metastatic or Recurrent Non-Small Cell Lung Cancer: A Randomized Controlled Trial",
    journal: "BioDrugs",
    authors: "Verschraegen C, Andric Z, Moiseenko F, et al.",
    year: 2022,
    pmid: "36169807",
    doi: "10.1007/s40259-022-00552-8",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 689,
    cancers: ["nsclc"],
    drugs: ["bevacizumab", "paclitaxel", "carboplatin"],
    trials: [],
    registrations: [
      {
        id: "NCT03676192",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03676192",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9649513/",
      },
    ],
    tldr: "The candidate bevacizumab biosimilar CT-P16 met predefined equivalence margins for induction objective response rate compared with EU-approved reference bevacizumab in metastatic or recurrent non-squamous NSCLC.",
    summary:
      "This double-blind Phase 3 trial randomised 689 patients with stage IV or recurrent non-squamous non-small-cell lung cancer to CT-P16 or EU-reference bevacizumab with paclitaxel and carboplatin induction followed by maintenance monotherapy. Both risk difference and risk ratio for central-review objective response rate fell within EMA and FDA equivalence bounds.",
    whatItMeans:
      "At one year of follow-up, CT-P16 showed equivalent tumour response and comparable progression-free survival, overall survival, and safety to reference bevacizumab, supporting biosimilarity.",
    caveats: [
      "The trial was powered for short-term objective response rate equivalence rather than survival; follow-up was ongoing at a median of 11.91 months.",
      "Three patients randomised to EU-bevacizumab received CT-P16 in error and were analysed in the CT-P16 safety population.",
      "This extraction covers the main article. Supplementary material is outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 11.91,
    },
    findings: [
      "Central-review induction objective response rate in the intention-to-treat population was 42.40% (95% CI 37.16 to 47.64) with CT-P16 versus 42.07% (95% CI 36.88 to 47.27) with EU-bevacizumab (risk difference 0.40 percentage points, 95% CI -7.02 to 7.83; risk ratio 1.0136, 90% CI 0.8767 to 1.1719).",
      "Median progression-free survival was 7.9 versus 7.2 months (hazard ratio 0.92, 95% CI 0.77 to 1.10) and median overall survival was 17.1 versus 15.6 months (hazard ratio 0.95, 95% CI 0.77 to 1.19).",
      "Grade 3 or higher treatment-emergent adverse events occurred in 151 of 345 (43.8%) patients with CT-P16 versus 144 of 344 (41.9%) with EU-bevacizumab.",
    ],
  },
  {
    id: "paper-thurm-spinal-clonidine-nephrectomy-rcc",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Spinal anaesthesia with clonidine: pain relief and earlier mobilisation after open nephrectomy – a randomised clinical trial",
    journal: "The Journal of International Medical Research",
    authors: "Thurm M, Hultin M, Johansson G, et al.",
    year: 2022,
    pmid: "36177827",
    doi: "10.1177/03000605221126883",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 135,
    cancers: ["rcc"],
    drugs: ["morphine", "fentanyl"],
    trials: [],
    registrations: [
      {
        id: "NCT02030717",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02030717",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9528013/",
      },
    ],
    tldr: "Single-shot spinal anaesthesia with bupivacaine, morphine, and clonidine led to earlier postoperative mobilisation and fewer pain-service interventions than epidural analgesia after open nephrectomy for kidney tumours, despite higher movement pain scores on days 1 and 2.",
    summary:
      "In this single-centre randomised trial at Umeå University Hospital, 135 patients undergoing open radical or partial nephrectomy for kidney tumours were assigned to spinal anaesthesia with clonidine or continuous epidural analgesia. In as-treated analyses (64 versus 68 patients), spinal anaesthesia yielded higher odds of reaching a mobility index score of at least 13 by postoperative day 3 and higher rates of opioid-free status before discharge.",
    whatItMeans:
      "Spinal anaesthesia with clonidine may support faster mobilisation and earlier hospital discharge after open kidney cancer surgery without reducing overall patient satisfaction with pain control.",
    caveats: [
      "Single-centre, unblinded trial reporting as-treated results (64 versus 68 of 135 randomised patients) rather than full intention-to-treat numbers.",
      "The primary Mobility Index Score (MobIs) was developed specifically for this study and has not been externally validated; discharge satisfaction questionnaires had higher missingness in the epidural group.",
    ],
    findings: [
      "Spinal anaesthesia increased the odds of reaching a Mobility Index Score of 13 or higher on postoperative day 3 (odds ratio 4.87, 95% CI 2.27 to 10.45; P < 0.001).",
      "Maximum movement pain scores on postoperative days 1 and 2 were higher with spinal anaesthesia (mean 4.86 versus 2.76; P < 0.001), whereas pain management problems requiring anaesthesiologic pain service were more frequent with epidural analgesia (32.4% versus 9.4%; odds ratio 3.45; P = 0.001).",
      "One day before discharge, 36 of 64 (56.3%) spinal anaesthesia patients were oxycodone-free versus 22 of 67 (32.8%) epidural analgesia patients (P = 0.007).",
    ],
  },
];
