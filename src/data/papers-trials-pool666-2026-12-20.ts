import type { PaperInput } from "@/lib/schema";

export const papersPool666: PaperInput[] = [
  {
    id: "paper-gem-claridex-clarithromycin-rd-myeloma",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Lenalidomide and dexamethasone with or without clarithromycin in patients with multiple myeloma ineligible for autologous transplant: a randomized trial",
    journal: "Blood Cancer Journal",
    authors: "Puig N, Hernández MT, Rosiñol L, et al.",
    year: 2021,
    pmid: "34021118",
    doi: "10.1038/s41408-021-00490-8",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 286,
    cancers: ["multiple-myeloma"],
    drugs: ["lenalidomide", "dexamethasone"],
    trials: [],
    registrations: [
      {
        id: "NCT02575144",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02575144",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8139975/",
      },
    ],
    tldr: "Adding clarithromycin to lenalidomide and dexamethasone did not improve progression-free survival in transplant-ineligible newly diagnosed multiple myeloma and increased steroid-related toxicity and fatal adverse events.",
    summary:
      "GEM-CLARIDEX randomised 286 patients aged 65 years or older with newly diagnosed multiple myeloma ineligible for autologous stem cell transplant to continuous clarithromycin plus lenalidomide and dexamethasone (C-Rd) or lenalidomide and dexamethasone alone (Rd). Although complete response or better was more frequent with C-Rd, progression-free survival did not improve and toxic deaths were higher in the clarithromycin arm.",
    whatItMeans:
      "Continuous clarithromycin should not be added to lenalidomide and dexamethasone in older, transplant-ineligible patients with newly diagnosed multiple myeloma, as delayed steroid clearance increased severe steroid-related adverse events and fatal toxicity without extending progression-free survival.",
    caveats: [
      "The trial was open label and did not meet its primary progression-free survival endpoint.",
      "The Abstract prints an inverted progression-free survival hazard ratio (0.783) relative to Results (1.293 for C-Rd versus Rd), and the Results text similarly inverts subgroup hazard ratios compared with Table 2.",
      "Table 3 prints Fisher exact P values that correspond to one-sided rather than two-sided tests, and the Abstract reports different total death denominators (50 and 40) than Results (46 and 38).",
      "This extraction covers the main article. Supplementary files are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 19,
    },
    findings: [
      "At a median follow-up of 19.0 months, median progression-free survival was 23 months with C-Rd versus 29 months with Rd (hazard ratio 1.293, 95% CI 0.919 to 1.818; P = 0.14).",
      "Complete response or better occurred in 33 (22.6%) versus 21 (14.4%) patients (one-sided Fisher exact P = 0.048), while overall response rate was 71.5% versus 76.4%.",
      "Adverse events resulting in death occurred in 36 of 143 (25%) patients in the C-Rd group versus 22 of 143 (15%) in the Rd group, with higher grade 3 or 4 steroid-related adverse events (15% versus 6%, P = 0.021) and asthenia (11% versus 3%, P = 0.009).",
    ],
  },
  {
    id: "paper-trim-line-rivaroxaban-cvc-pilot",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Thromboprophylaxis with rivaroxaban in patients with malignancy and central venous lines (TRIM-Line): A two-center open-label pilot randomized controlled trial",
    journal: "Research and Practice in Thrombosis and Haemostasis",
    authors: "Ikesaka R, Siegal D, Mallick R, et al.",
    year: 2021,
    pmid: "34027291",
    doi: "10.1002/rth2.12517",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 105,
    cancers: ["colorectal", "breast-cancer"],
    drugs: ["rivaroxaban"],
    trials: [],
    registrations: [
      {
        id: "NCT03506815",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03506815",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8116834/",
      },
    ],
    tldr: "The TRIM-Line pilot trial met its recruitment feasibility target for rivaroxaban thromboprophylaxis in adults with active cancer and a newly inserted central venous catheter, with imprecise clinical event estimates.",
    summary:
      "TRIM-Line randomised 105 adults with active cancer within 72 hours of central venous catheter insertion to oral rivaroxaban 10 mg daily for 90 days or observation at two Canadian centres, with blinded central event adjudication. Recruitment averaged 9.5 patients per month, exceeding the feasibility target of more than 8 per month.",
    whatItMeans:
      "This pilot trial supports the feasibility of a larger randomised trial of low-dose rivaroxaban for preventing catheter-related thrombosis in cancer, but it was not powered to establish clinical efficacy or bleeding risk.",
    caveats: [
      "TRIM-Line was a two-centre, open-label feasibility pilot trial not powered to detect differences in clinical outcomes; event counts were small and confidence intervals were wide.",
      "Participants had mixed primary malignancies (most commonly colorectal and breast cancer), and Table 2 lists N = 52 in the rivaroxaban column while the Results text prints 0 of 51 for catheter-related complications.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 3,
    },
    findings: [
      "Overall recruitment averaged 9.5 patients per month (7.5 and 2.0 per month at the two centres), meeting the feasibility goal of more than 8 per month.",
      "Symptomatic thrombotic complications occurred in 3 of 52 (5.8%) patients on rivaroxaban versus 5 of 53 (9.4%) on observation (hazard ratio 0.58, 95% CI 0.14 to 2.5).",
      "Major bleeding occurred in 1 of 52 (1.9%) patients on rivaroxaban versus 0 of 53 on observation, and clinically relevant nonmajor bleeding occurred in 2 of 52 (3.9%) versus 2 of 53 (3.7%) (hazard ratio 1.02, 95% CI 0.14 to 7.24).",
    ],
  },
  {
    id: "paper-targit-a-subgroups-bjc-2021",
    kind: "paper",
    asOf: "2026-12-20",
    name: "New clinical and biological insights from the international TARGIT-A randomised trial of targeted intraoperative radiotherapy during lumpectomy for breast cancer",
    journal: "British Journal of Cancer",
    authors: "Vaidya JS, Bulsara M, Baum M, et al.",
    year: 2021,
    pmid: "34035435",
    doi: "10.1038/s41416-021-01440-8",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 2298,
    cancers: ["breast-cancer"],
    drugs: [],
    trials: ["targit-a"],
    registrations: [
      {
        id: "NCT00983684",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT00983684",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8329051/",
      },
    ],
    tldr: "In secondary analyses of TARGIT-A, local recurrence-free survival did not differ between risk-adapted TARGIT-IORT and whole-breast EBRT across tumour subgroups, and non-breast cancer mortality was lower even among patients who received supplemental EBRT.",
    summary:
      "This secondary analysis of the 2298-patient immediate TARGIT-A randomised trial examined local recurrence-free survival across tumour size, grade, receptor, and nodal subgroups, tested whether the prognostic significance of local recurrence differed by arm, and compared non-breast cancer mortality among patients who did or did not receive supplemental EBRT after TARGIT-IORT.",
    whatItMeans:
      "Subgroup estimates for local recurrence-free survival were consistent with the main TARGIT-A comparison, though post-hoc survival subgroup findings and post-randomisation comparisons of supplemental EBRT are exploratory and hypothesis-generating.",
    caveats: [
      "This report presents secondary, exploratory, and reviewer-prompted post-hoc subgroup analyses without multiplicity adjustment.",
      "Comparisons splitting the TARGIT-IORT arm by receipt of supplemental EBRT (241 versus 899 patients) depend on post-randomisation pathology selection rather than random allocation.",
      "Table 1 prints arm totals of 914 and 914 for Grade 1 or 2 (sum 1828 versus total 1797) and 114 and 105 for ER-negative (sum 219 versus total 207), differing from Table 2 counts.",
      "This extraction covers the main article. Supplementary files are outside its scope.",
    ],
    findings: [
      "Local recurrence-free survival hazard ratios crossed 1.0 in every tumour subgroup examined (grade, size, ER, PgR, HER2, and lymph node status).",
      "In post-hoc subgroups, overall survival favoured TARGIT-IORT in lower-risk tumours (n = 1468, hazard ratio 0.65, 95% CI 0.44 to 0.96; P = 0.0308) and Grade 1 or 2 tumours (n = 1797, hazard ratio 0.72, 95% CI 0.53 to 0.98; P = 0.0361).",
      "Local recurrence predicted distant disease (interaction P = 0.008), breast cancer mortality (P = 0.003), and overall mortality (P = 0.020) in the EBRT arm but not the TARGIT-IORT arm; non-breast cancer mortality was lower both in TARGIT-IORT plus EBRT versus EBRT (HR 0.38, 95% CI 0.17 to 0.88; P = 0.009) and TARGIT-IORT alone versus EBRT (HR 0.65, 95% CI 0.44 to 0.96; P = 0.0265).",
    ],
  },
  {
    id: "paper-keynote-189-japan-nsclc",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Pembrolizumab plus pemetrexed-platinum for metastatic nonsquamous non-small-cell lung cancer: KEYNOTE-189 Japan Study",
    journal: "Cancer Science",
    authors: "Horinouchi H, Nogami N, Saka H, et al.",
    year: 2021,
    pmid: "34036692",
    doi: "10.1111/cas.14980",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 40,
    cancers: ["nsclc"],
    drugs: ["pembrolizumab", "pemetrexed", "cisplatin", "carboplatin"],
    trials: ["keynote-024-189"],
    registrations: [
      {
        id: "NCT02578680",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02578680",
      },
      {
        id: "NCT03950674",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03950674",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8353942/",
      },
    ],
    tldr: "In 40 Japanese patients from KEYNOTE-189 and its Japan extension, descriptive estimates for overall survival, progression-free survival, and response favoured pembrolizumab plus pemetrexed-platinum over placebo plus pemetrexed-platinum, with no grade 5 adverse events.",
    summary:
      "This combined analysis evaluated 40 Japanese patients with previously untreated metastatic nonsquamous non-small-cell lung cancer without sensitizing EGFR or ALK alterations (10 from global KEYNOTE-189 and 30 from the Japan extension study), randomised 2:1 to pembrolizumab or placebo with pemetrexed and platinum chemotherapy.",
    whatItMeans:
      "Outcomes in Japanese patients were directionally consistent with the global KEYNOTE-189 trial, though small sample size and absence of preplanned inferential testing leave individual efficacy estimates imprecise.",
    caveats: [
      "Only 40 Japanese patients were enrolled (25 pembrolizumab, 15 placebo); inferential hypothesis testing was not preplanned, and all comparisons are descriptive.",
      "Confidence intervals for overall survival and progression-free survival hazard ratios crossed 1.0, and 40% of placebo-arm patients received subsequent PD-(L)1 inhibitor therapy.",
      "This extraction covers the main article. Supplementary files are outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 18.5,
    },
    findings: [
      "At a median follow-up of 18.5 months, median overall survival was not reached with pembrolizumab plus pemetrexed-platinum versus 25.9 months with placebo plus pemetrexed-platinum (hazard ratio 0.29, 95% CI 0.07 to 1.15).",
      "Median progression-free survival was 16.5 versus 7.1 months (hazard ratio 0.62, 95% CI 0.27 to 1.42), and confirmed objective response rate by central review was 56% versus 33%.",
      "Grade 3 or 4 all-cause adverse events occurred in 18 of 25 (72%) versus 9 of 15 (60%) patients with no grade 5 events, and adverse events led to discontinuation of any treatment component in 9 of 25 (36%) versus 3 of 15 (20%).",
    ],
  },
];
