import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-11";
const p = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });
const pubmed = (id: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });
const pmc = (id: string) => ({ label: "PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });

/**
 * Six breast cancer and checkpoint-toxicity publications resolved live through PubMed, Europe PMC, Crossref and
 * ClinicalTrials.gov on 11 December 2026 for Wave 11I (early breast cancer real-world reasoning coverage). Every
 * PubMed id and DOI was checked against the corpus first so no duplicate paper record is created; PMID 34110325
 * carries no abstract on PubMed or Europe PMC and no PubMed Central full text, so it was omitted here. The mastectomy slice now cites its text via OpenAlex.
 * Every load-bearing figure sits in src/data/paper-results-backfill-wave11-breast-2026-12.json beside its verbatim
 * source span.
 */
export const wave11BreastBackfillPapers: PaperInput[] = [
  p({
    id: "paper-alexandra-impassion030-jama-2025",
    name: "Adjuvant Atezolizumab for Early Triple-Negative Breast Cancer: The ALEXANDRA/IMpassion030 Randomized Clinical Trial",
    aka: ["ALEXANDRA/IMpassion030", "IMpassion030 final invasive disease-free survival analysis"],
    tldr: "In 2,199 people who had surgery first for stage II or III triple-negative breast cancer, adding up to a year of atezolizumab to postoperative chemotherapy did not reduce recurrences or deaths compared with chemotherapy alone, and caused more severe side effects.",
    summary: "ALEXANDRA/IMpassion030 was an open-label international randomized phase 3 trial conducted at more than 330 centers in 31 countries among patients who underwent upfront surgery for stage II or III triple-negative breast cancer. Patients were randomly assigned 1:1 to 20 weeks of standard postoperative chemotherapy with atezolizumab for up to 1 year (1,101 patients) or to the same chemotherapy alone (1,098 patients).\n\nThe independent data monitoring committee stopped enrollment at 2,199 of 2,300 planned patients and halted atezolizumab after a planned early interim and futility analysis. At the premature final analysis (median follow-up 32 months), invasive disease-free survival events had occurred in 141 patients (12.8 percent) assigned to atezolizumab plus chemotherapy and 125 patients (11.4 percent) assigned to chemotherapy alone, giving a stratified invasive disease-free survival hazard ratio of 1.11 (95% CI 0.87 to 1.42; P = .38). Treatment-related grade 3 or 4 adverse events occurred in 54 percent versus 44 percent, with fatal adverse events in 0.8 percent versus 0.6 percent.\n\nSource: the PubMed abstract (PMID 39883436) and ClinicalTrials.gov NCT03498716, verified on 11 December 2026.",
    journal: "JAMA", year: 2025, doi: "10.1001/jama.2024.26886", pmid: "39883436",
    authors: "Ignatiadis M, Bailey A, McArthur H, et al.", paperType: "rct", studyRole: "primary-report", participants: 2199,
    findings: [
      "Invasive disease-free survival events occurred in 141 of 1,101 patients (12.8 percent) with postoperative atezolizumab plus chemotherapy versus 125 of 1,098 (11.4 percent) with chemotherapy alone; stratified hazard ratio 1.11 (95% CI 0.87 to 1.42; P = .38) at 32 months median follow-up.",
      "Enrollment stopped at 2,199 of 2,300 planned participants and all patients discontinued atezolizumab after an interim futility review.",
      "Treatment-related grade 3 or 4 adverse events were more frequent with atezolizumab plus chemotherapy than with chemotherapy alone (54 percent versus 44 percent).",
    ],
    whatItMeans: "Starting PD-L1 blockade only after primary tumour removal failed to improve outcomes in stage II or III triple-negative breast cancer, contrasting with perioperative PD-1 blockade begun while the primary tumour is intact before surgery.",
    caveats: [
      "The trial tested postoperative atezolizumab after upfront surgery, so it does not evaluate continuing a checkpoint inhibitor that was started before surgery.",
      "Follow-up at the premature final analysis averaged 32 months after early termination for futility.",
    ],
    links: [doi("JAMA 2025", "10.1001/jama.2024.26886"), pubmed("39883436"), pmc("PMC11783246"), ct("NCT03498716")],
    trials: ["impassion030"], journals: ["jama"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT03498716", url: "https://clinicaltrials.gov/study/NCT03498716", relation: "primary-study" }],
  }),
  p({
    id: "paper-calgb-40603-long-term-jco-2022",
    name: "CALGB 40603 (Alliance): Long-Term Outcomes and Genomic Correlates of Response and Survival After Neoadjuvant Chemotherapy With or Without Carboplatin and Bevacizumab in Triple-Negative Breast Cancer",
    aka: ["CALGB 40603 long-term outcomes", "Alliance CALGB 40603 survival analysis"],
    tldr: "Followed for a median of 7.9 years in CALGB 40603, people with stage II or III triple-negative breast cancer whose cancer cleared completely at surgery lived longer without recurrence than those with residual cancer, while the trial was not large enough to show a long-term survival gain from adding carboplatin or bevacizumab.",
    summary: "This updated analysis of the 2 by 2 factorial randomized phase 2 CALGB 40603 (Alliance) trial evaluated long-term event-free survival, overall survival, distant recurrence-free interval and pretreatment RNA-sequencing correlates among 443 patients with stage II or III triple-negative breast cancer who started weekly paclitaxel followed by dose-dense doxorubicin and cyclophosphamide with or without carboplatin and/or bevacizumab.\n\nAt a median follow-up of 7.9 years (95% CI 7.6 to 8.1), event-free survival in the modified intention-to-treat population was not significantly improved by adding carboplatin (hazard ratio 0.94, 95% CI 0.67 to 1.32; P = .72) or bevacizumab (hazard ratio 0.92, 95% CI 0.66 to 1.29; P = .64), although the trial had not been powered for long-term survival comparisons. Patients achieving a pathologic complete response (205 of 443, 46.3 percent) had higher 5-year event-free survival (85.5 percent versus 56.6 percent, log-rank P < .0001) and 5-year overall survival (87.9 percent versus 63.4 percent, P < .0001) than patients with residual invasive disease.\n\nSource: the PubMed abstract (PMID 35044810) and PubMed Central full text (PMC9015203), verified on 11 December 2026.",
    journal: "Journal of Clinical Oncology", year: 2022, doi: "10.1200/jco.21.01506", pmid: "35044810",
    authors: "Shepherd JH, Ballman K, Polley M-YC, et al.", paperType: "rct", studyRole: "updated-analysis", participants: 443,
    findings: [
      "Adding carboplatin did not significantly change long-term event-free survival in the 443-patient modified intention-to-treat population (hazard ratio 0.94, 95% CI 0.67 to 1.32; P = .72) at a median follow-up of 7.9 years.",
      "Adding bevacizumab likewise showed no clear event-free survival improvement (hazard ratio 0.92, 95% CI 0.66 to 1.29; P = .64).",
      "Patients with pathologic complete response (205 patients, 46.3 percent) had higher 5-year event-free survival (85.5 percent versus 56.6 percent) and 5-year overall survival (87.9 percent versus 63.4 percent) than patients with residual disease.",
    ],
    whatItMeans: "Although carboplatin raised pathologic complete response rates in the primary report of CALGB 40603, this phase 2 study was too small to detect or rule out a modest long-term survival difference from carboplatin.",
    caveats: [
      "CALGB 40603 was powered for pathologic complete response rather than event-free or overall survival, leaving wide confidence intervals around the long-term treatment hazard ratios.",
      "All patients were treated before perioperative PD-1 blockade became part of standard neoadjuvant care for stage II or III triple-negative breast cancer.",
    ],
    links: [doi("J Clin Oncol 2022", "10.1200/JCO.21.01506"), pubmed("35044810"), pmc("PMC9015203"), ct("NCT00861705")],
    trials: ["calgb-40603"], journals: ["jco"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT00861705", url: "https://clinicaltrials.gov/study/NCT00861705", relation: "primary-study" }],
  }),
  p({
    id: "paper-neostop-carboplatin-ccr-2021",
    name: "Randomized Phase II Trial of Anthracycline-free and Anthracycline-containing Neoadjuvant Carboplatin Chemotherapy Regimens in Stage I-III Triple-negative Breast Cancer (NeoSTOP)",
    aka: ["NeoSTOP", "NeoSTOP randomized phase 2 trial"],
    tldr: "In 100 people with stage I to III triple-negative breast cancer in the NeoSTOP trial, a two-drug preoperative regimen of carboplatin and docetaxel cleared cancer from the breast and lymph nodes at the same 54 percent rate as a four-drug regimen containing doxorubicin and cyclophosphamide, with much less febrile neutropenia.",
    summary: "NeoSTOP was a multisite randomized phase 2 trial in 100 adults with stage I to III triple-negative breast cancer comparing two preoperative carboplatin regimens without immunotherapy: weekly paclitaxel for 12 weeks with carboplatin every 21 days for 4 cycles followed by dose-dense doxorubicin and cyclophosphamide for 4 cycles (arm A, 48 patients) versus carboplatin plus docetaxel every 21 days for 6 cycles (arm B, 52 patients).\n\nPathologic complete response in the breast and axilla was 54 percent (95% CI 40 to 69 percent) in arm A and 54 percent (95% CI 40 to 68 percent) in arm B, and residual cancer burden 0 or I was 67 percent in both arms. At a median follow-up of 38 months, event-free and overall survival appeared similar between arms. Grade 3 or 4 neutropenia (60 percent versus 8 percent; P < 0.001) and grade 3 or 4 febrile neutropenia (19 percent versus 0 percent; P < 0.001) occurred more often in the anthracycline-containing arm, which also had one treatment-related death from acute leukemia.\n\nSource: the PubMed abstract (PMID 33208340) and PubMed Central full text (PMC7887017), verified on 11 December 2026.",
    journal: "Clinical Cancer Research", year: 2021, doi: "10.1158/1078-0432.ccr-20-3646", pmid: "33208340",
    authors: "Sharma P, Kimler BF, O'Dea A, et al.", paperType: "rct", studyRole: "primary-report", participants: 100,
    findings: [
      "Pathologic complete response in breast and axilla was 54 percent (95% CI 40 to 68 percent) with six cycles of carboplatin plus docetaxel versus 54 percent (95% CI 40 to 69 percent) with paclitaxel plus carboplatin followed by doxorubicin and cyclophosphamide.",
      "Residual cancer burden class 0 or I was 67 percent in both randomized arms.",
      "Grade 3 or 4 febrile neutropenia occurred in 0 percent with carboplatin plus docetaxel versus 19 percent with the anthracycline-containing four-drug regimen (P < 0.001).",
    ],
    whatItMeans: "NeoSTOP provided randomized phase 2 evidence that six cycles of carboplatin and docetaxel achieve comparable pathologic response rates with substantially lower severe hematologic toxicity than a four-drug platinum and anthracycline sequence, forming the chemotherapy backbone later combined with pembrolizumab in NeoPACT and SCARLET.",
    caveats: [
      "With 100 randomized participants, NeoSTOP was a noncomparative-sized phase 2 trial and was not powered to prove formal non-inferiority on event-free or overall survival.",
      "Neither arm included pembrolizumab or another immune checkpoint inhibitor.",
    ],
    links: [doi("Clin Cancer Res 2021", "10.1158/1078-0432.CCR-20-3646"), pubmed("33208340"), pmc("PMC7887017"), ct("NCT02413320")],
    journals: ["clinical-cancer-research"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT02413320", url: "https://clinicaltrials.gov/study/NCT02413320", relation: "primary-study" }],
  }),
  p({
    id: "paper-asco-breast-followup-guideline-jco-2013",
    name: "Breast cancer follow-up and management after primary treatment: American Society of Clinical Oncology clinical practice guideline update",
    aka: ["ASCO 2013 breast cancer follow-up guideline", "Khatcheressian 2013 ASCO follow-up guideline update"],
    tldr: "After reviewing 14 new studies including five randomized trials, the American Society of Clinical Oncology reaffirmed that routine follow-up after curative breast cancer treatment should rest on regular clinical visits and yearly mammography rather than blood tumour markers or whole-body scans in people without symptoms.",
    summary: "To update the 2006 American Society of Clinical Oncology breast cancer survivorship follow-up guideline, an Update Committee searched MEDLINE and the Cochrane Collaboration Library from March 2006 through March 2012. Fourteen new publications met inclusion criteria: nine systematic reviews (three incorporating meta-analyses) and five randomized controlled trials.\n\nFinding no new evidence of survival or quality-of-life benefit from intensive laboratory or imaging surveillance, the committee kept existing recommendations unchanged: regular history and physical examination (every 3 to 6 months for 3 years, every 6 to 12 months for years 4 and 5, then annually) and yearly mammography. Complete blood counts, chemistry panels, bone scans, chest radiographs, liver or pelvic ultrasound, computed tomography, positron emission tomography, breast magnetic resonance imaging and serum tumour markers (CEA, CA 15-3 and CA 27.29) are not recommended for routine surveillance in asymptomatic patients without specific clinical findings.\n\nSource: the PubMed abstract (PMID 23129741), verified on 11 December 2026.",
    journal: "Journal of Clinical Oncology", year: 2013, doi: "10.1200/jco.2012.45.9859", pmid: "23129741",
    authors: "Khatcheressian JL, Hurley P, Bantug E, et al.", paperType: "guideline",
    findings: [
      "Fourteen new publications from March 2006 through March 2012 met inclusion criteria: nine systematic reviews and five randomized controlled trials.",
      "The Update Committee recommended regular history, physical examination and annual mammography, and advised against routine blood panels, serum tumour markers or systemic imaging in asymptomatic survivors.",
    ],
    whatItMeans: "Across randomized surveillance trials and systematic reviews reviewed through 2012, routine whole-body imaging and blood marker panels detected recurrences earlier without improving survival, anchoring clinical visits and mammography as standard follow-up.",
    caveats: [
      "The systematic review covered evidence published through March 2012, before modern circulating tumour DNA assays and contemporary subtype-directed systemic therapies.",
      "The recommendations apply to asymptomatic patients after curative-intent primary treatment and do not restrict diagnostic testing when symptoms or examination findings arise.",
    ],
    links: [doi("J Clin Oncol 2013", "10.1200/JCO.2012.45.9859"), pubmed("23129741")],
    journals: ["jco"],
  }),
  p({
    id: "paper-goodman-chronic-irae-melanoma-jama-netw-open-2023",
    name: "Extended Follow-Up of Chronic Immune-Related Adverse Events Following Adjuvant Anti-PD-1 Therapy for High-Risk Resected Melanoma",
    aka: ["Goodman 2023 extended chronic immune toxicity cohort", "Extended follow-up of chronic immune-related adverse events after adjuvant anti-PD-1"],
    tldr: "In 318 people followed for a median of nearly three years after postoperative anti-PD-1 therapy for resected melanoma, immune side effects lasting at least three months past treatment developed in 46.2 percent and remained unresolved at last follow-up in 29.2 percent of the whole cohort, most often thyroid or adrenal hormone deficiencies and joint inflammation.",
    summary: "This retrospective multicenter cohort study across six institutions in the United States and Australia analyzed 318 patients treated with adjuvant anti-PD-1 therapy for resected advanced or metastatic melanoma between 2015 and 2022 who had at least 18 months of evaluable follow-up after stopping therapy (median follow-up 1,057 days, interquartile range 915 to 1,321).\n\nChronic immune-related adverse events, defined as persisting at least 3 months after therapy cessation, developed in 147 of 318 patients (46.2 percent; 95% CI 0.41 to 0.52), including 74 (50.3 percent of chronic cases) grade 2 or higher and 6 (4.1 percent) grade 3 to 5. During extended follow-up, 54 of the 147 patients (36.7 percent) had resolution at a median of 11.2 months after stopping anti-PD-1, leaving 93 of the original 318 patients (29.2 percent; 95% CI 0.25 to 0.34) with persistent immune toxicity at last follow-up, most commonly hypothyroidism, arthritis, dermatitis and adrenal insufficiency.\n\nSource: the PubMed abstract (PMID 37535354) and PubMed Central full text (PMC10401300), verified on 11 December 2026.",
    journal: "JAMA Network Open", year: 2023, doi: "10.1001/jamanetworkopen.2023.27145", pmid: "37535354",
    authors: "Goodman RS, Lawless A, Woodford R, et al.", paperType: "observational", participants: 318,
    findings: [
      "Chronic immune-related adverse events lasting at least 3 months after anti-PD-1 cessation occurred in 147 of 318 patients (46.2 percent; 95% CI 0.41 to 0.52).",
      "At median follow-up of 1,057 days (interquartile range 915 to 1,321), 54 of 147 chronic cases (36.7 percent) had resolved and 93 of 318 patients in the cohort (29.2 percent; 95% CI 0.25 to 0.34) still had persistent toxicity at last follow-up.",
      "Persistent endocrinopathies affected 54 of 318 patients (17.0 percent), while nonendocrine toxicities such as arthritis and dermatitis resolved more often over extended follow-up.",
    ],
    whatItMeans: "Longer follow-up after curative-intent anti-PD-1 monotherapy shows that roughly a third of chronic nonendocrine immune toxicities eventually resolve, whereas almost three in ten treated patients retain lasting immune effects years after treatment ends, particularly hormone deficiencies requiring replacement.",
    caveats: [
      "Requiring at least 18 months of recurrence-free or evaluable follow-up after treatment cessation selects survivors and can shift cumulative persistence estimates.",
      "Patients received single-agent adjuvant anti-PD-1 for resected melanoma rather than perioperative pembrolizumab combined with cytotoxic chemotherapy for early triple-negative breast cancer.",
    ],
    links: [doi("JAMA Netw Open 2023", "10.1001/jamanetworkopen.2023.27145"), pubmed("37535354"), pmc("PMC10401300")],
  }),
  p({
    id: "paper-marhold-irae-pcr-etnbc-oncoimmunology-2023",
    name: "Emergence of immune-related adverse events correlates with pathological complete response in patients receiving pembrolizumab for early triple-negative breast cancer",
    aka: ["Marhold 2023 pembrolizumab immune toxicity and response cohort"],
    tldr: "In a small retrospective series of 35 people treated with preoperative pembrolizumab and chemotherapy for early triple-negative breast cancer at three hospitals in Austria and England, complete tumour clearance at surgery was more common among those who developed immune-related side effects, though unmeasured immune differences and post-surgery events limit interpretation.",
    summary: "This retrospective three-center study at academic hospitals in Austria and England reviewed patients with early triple-negative breast cancer who received neoadjuvant pembrolizumab plus chemotherapy between October 2020 and March 2023 and completed primary breast surgery before the data cutoff (35 patients evaluable for pathologic response).\n\nOverall pathologic complete response was 57.1 percent (20 of 35). In the abstract and main text, patients who developed neoadjuvant or post-neoadjuvant immune-related adverse events had a higher pathologic complete response rate than patients without immune-related adverse events (72.2 percent versus 30.8 percent; P = .03 by two-sided Fisher's exact test; Table 5 prints 16 of 22, or 72.7 percent, versus 4 of 13, or 30.8 percent). Patients who permanently discontinued neoadjuvant chemotherapy at or before 12 weeks had 0 of 4 complete responses versus 20 of 31 (64.5 percent) among those continuing beyond 12 weeks.\n\nSource: the PubMed abstract (PMID 38025838) and PubMed Central full text (PMC10653620), verified on 11 December 2026.",
    journal: "Oncoimmunology", year: 2023, doi: "10.1080/2162402x.2023.2275846", pmid: "38025838",
    authors: "Marhold M, Udovica S, Halstead A, et al.", paperType: "real-world", participants: 35,
    findings: [
      "Pathologic complete response was observed in 57.1 percent (20 of 35) of patients treated with neoadjuvant pembrolizumab plus chemotherapy.",
      "Emergence of immune-related adverse events correlated with pathologic complete response (printed as 72.2 percent versus 30.8 percent in the abstract and prose, and 16 of 22 [72.7 percent] versus 4 of 13 [30.8 percent] in Table 5; P = .03).",
      "Early discontinuation of neoadjuvant chemotherapy within 12 weeks occurred in 4 of 35 patients (11.4 percent), none of whom achieved a pathologic complete response.",
    ],
    whatItMeans: "Immune toxicity during perioperative chemo-immunotherapy went along with higher pathologic response at surgery in this small real-world cohort, but observational correlation does not show that continuing pembrolizumab after toxicity improves outcomes.",
    caveats: [
      "The cohort included only 35 surgical patients and counted both neoadjuvant and post-neoadjuvant immune-related adverse events, introducing exposure-duration and post-surgery ascertainment issues.",
      "No adjustment was possible for tumour-infiltrating lymphocytes, homologous recombination deficiency, germline BRCA status or tumour mutational burden, and median follow-up was only 181 days.",
      "The paper prints some figures two ways: immune-related side effects in 63.9 percent in the abstract and 62.9 percent (22 of 35) in the results, 181 days as both a mean and a median follow-up, and 18 of 22 patients with these side effects stopping pembrolizumab in Table 4 against 13 stops before surgery in Table 2.",
    ],
    links: [doi("Oncoimmunology 2023", "10.1080/2162402X.2023.2275846"), pubmed("38025838"), pmc("PMC10653620")],
    journals: ["oncoimmunology"],
  }),
];

/**
 * Inbound `keyPapers` links from existing trial, cancer, person, recovery and imaging records so every Wave 11I paper
 * is reachable from the corpus pages it informs and adds zero orphan records.
 */
export const wave11BreastBackfillKeyPapers: Record<string, string[]> = {
  "impassion030": ["paper-alexandra-impassion030-jama-2025"],
  "calgb-40603": ["paper-calgb-40603-long-term-jco-2022"],
  "tnbc-early": ["paper-neostop-carboplatin-ccr-2021", "paper-marhold-irae-pcr-etnbc-oncoimmunology-2023"],
  "priyanka-sharma": ["paper-neostop-carboplatin-ccr-2021"],
  "mammography": ["paper-asco-breast-followup-guideline-jco-2013"],
  "melanoma": ["paper-goodman-chronic-irae-melanoma-jama-netw-open-2023"],
  "rejuv-recovery-endocrine-permanence": ["paper-goodman-chronic-irae-melanoma-jama-netw-open-2023"],
};
