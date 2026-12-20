import type { PaperInput } from "@/lib/schema";

export const papersPool603: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-mezzanotte-sharpe-tnbc-aes",
    name: "Adverse events in patients treated with neoadjuvant chemo/immunotherapy for triple negative breast cancer: results from seven academic medical centers.",
    pmid: "40613977",
    doi: "10.1007/s10549-025-07758-8",
    year: 2025,
    journal: "Breast Cancer Research and Treatment",
    authors: "Mezzanotte-Sharpe J, Hsu CY, Choi D, et al.",
    paperType: "real-world",
    studyRole: "primary-report",
    findings: [
      "Across 415 patients treated with neoadjuvant pembrolizumab and chemotherapy for triple-negative breast cancer at seven academic centres, 52% achieved a pathological complete response, 88% had an adverse event, 38% had a grade 3 or higher adverse event, 31% stopped pembrolizumab early, and 26% were hospitalised.",
      "Hospitalisation was more frequent among obese patients than normal-weight patients (32% versus 18.5%, P = 0.014), whereas adverse event, pathological complete response, and hospitalisation rates did not differ significantly between White and Black patients."
    ],
    caveats: [
      "This retrospective chart review has no control arm, may under-report outside hospitalisations or late immune-related toxicities, and excluded patients without surgical pathology. Dose reductions and treatment delays were not collected, and follow-up was incomplete for adjuvant pembrolizumab. Tables 2 to 5 confirm that 129 of 415 patients stopped pembrolizumab early, 214 had a pathological complete response, 365 had an adverse event, 159 had a grade 3 or higher event and 107 were hospitalised."
    ],
    whatItMeans: "In routine academic practice, early stopping of pembrolizumab and hospitalisations during neoadjuvant chemoimmunotherapy for triple-negative breast cancer are common, especially in patients with obesity.",
    cancers: ["tnbc"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12259778/" }
    ],
    asOf: "2026-12-20",
    tldr: "In a seven-centre cohort of 415 patients with early triple-negative breast cancer given neoadjuvant pembrolizumab and chemotherapy, 52% had a pathological complete response, 38% had a grade 3 or higher adverse event, and 31% stopped pembrolizumab early.",
    summary: "Researchers reviewed records from 415 patients treated with neoadjuvant pembrolizumab and chemotherapy across seven academic medical centres. Adverse events, early stopping of pembrolizumab, and hospitalisations were frequent, and hospitalisation was higher in obese patients than in normal-weight patients."
  },
  {
    kind: "paper",
    id: "paper-wu-cip-rechallenge",
    name: "Immunotherapy rechallenge after ICI-related pneumonitis in lung cancer patients: a retrospective cohort study.",
    pmid: "40989697",
    doi: "10.3389/fonc.2025.1527690",
    year: 2025,
    journal: "Frontiers in Oncology",
    authors: "Wu G, Qu J, Zheng J, et al.",
    paperType: "observational",
    studyRole: "primary-report",
    findings: [
      "Among 106 lung cancer patients who developed checkpoint inhibitor pneumonitis out of 2,673 screened, 17 (16.0%) had grade 3 to 4 pneumonitis, and 15 of 30 patients (50.0%) who restarted immunotherapy experienced recurrence or progression of pneumonitis.",
      "Median progression-free survival and overall survival from treatment start were longer in the merged non-permanent discontinuation group than in patients who permanently stopped immunotherapy (13.67 versus 7.90 months, P < 0.001; and 33.77 versus 13.23 months, P = 0.002)."
    ],
    caveats: [
      "This single-centre retrospective cohort mixes non-small-cell and small-cell lung cancer across stages I to IV and is subject to selection and immortal-time bias because patients had to survive and recover to restart immunotherapy. The paper prints log-rank chi-square statistics labelled as HR without confidence intervals; those mislabelled statistics are omitted here."
    ],
    whatItMeans: "Restarting immunotherapy after checkpoint inhibitor pneumonitis carried a 50% pneumonitis recurrence rate in this cohort; longer survival in rechallenged patients cannot be taken as causal because of selection and immortal-time bias.",
    cancers: ["lung-cancer", "nsclc"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12450690/" }
    ],
    asOf: "2026-12-20",
    tldr: "In 106 lung cancer patients with checkpoint inhibitor pneumonitis, half of the 30 patients who restarted immunotherapy had pneumonitis recurrence or progression.",
    summary: "This single-centre retrospective study followed 106 lung cancer patients who developed pneumonitis on immune checkpoint inhibitors. Patients who continued or restarted treatment had longer observed survival than those who permanently stopped, though selection and immortal-time bias limit comparison."
  },
  {
    kind: "paper",
    id: "paper-masanam-mibc-bcs",
    name: "Breast-Conserving Therapy for Multiple Ipsilateral Breast Cancer After Neoadjuvant Systemic Therapy.",
    pmid: "41484823",
    doi: "10.1245/s10434-025-18939-6",
    year: 2026,
    journal: "Annals of Surgical Oncology",
    authors: "Masanam MK, Bellon JR, Leone JP, et al.",
    paperType: "observational",
    studyRole: "primary-report",
    findings: [
      "Among 1,515 patients with stage I to III breast cancer who underwent breast-conserving surgery after neoadjuvant systemic therapy (73 with multiple ipsilateral breast cancer and 1,442 with unifocal disease), overall local recurrence at a median follow-up of 34.7 months was 1.4% (1 of 73) versus 3.1% (45 of 1,442) (P = 0.40).",
      "Three-year Kaplan-Meier estimates of local recurrence (1.6% versus 1.8%, P = 0.30), distant recurrence (7.0% versus 3.2%, P = 0.97), and breast-cancer-specific mortality (5.1% versus 2.3%, P = 0.30) did not differ significantly between groups."
    ],
    caveats: [
      "This single-institution retrospective cohort included only 73 patients with multiple ipsilateral breast cancer, had a median follow-up under three years, and reflects surgical selection in patients with two to three foci. The printed P value of 0.37 for overall distant recurrence incidence in Table 3 does not reproduce from the reported counts (4 of 73 versus 66 of 1,442) and is omitted from structured testing."
    ],
    whatItMeans: "In carefully selected patients with multiple ipsilateral breast cancer treated with neoadjuvant systemic therapy, early local recurrence rates after breast-conserving surgery were low, though longer follow-up and larger cohorts are needed.",
    cancers: ["breast-cancer"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12982253/" }
    ],
    asOf: "2026-12-20",
    tldr: "In 1,515 patients undergoing breast-conserving surgery after neoadjuvant therapy, local recurrence was 1.4% for multiple ipsilateral breast cancer and 3.1% for unifocal disease at 34.7 months median follow-up.",
    summary: "Researchers compared 73 patients with multiple ipsilateral breast cancer and 1,442 with unifocal breast cancer who had breast-conserving surgery after neoadjuvant therapy. Local recurrence, distant recurrence, and breast-cancer-specific mortality were not significantly different at nearly three years of median follow-up."
  },
  {
    kind: "paper",
    id: "paper-karayama-irp-relapse",
    name: "Risk factors for relapse of immune-related pneumonitis after 6-week oral prednisolone therapy: a follow-up analysis of a phase II study.",
    pmid: "39379903",
    doi: "10.1186/s12890-024-03284-3",
    year: 2024,
    journal: "BMC Pulmonary Medicine",
    authors: "Karayama M, Inui N, Inoue Y, et al.",
    paperType: "nonrandomized-trial",
    studyRole: "secondary-analysis",
    findings: [
      "Among 56 patients with grade 2 or higher immune-related pneumonitis treated with a six-week oral prednisolone taper (jRCT1041190029), 22 (39.3%) developed pneumonitis relapse over a median observation time of 944 days, with cumulative incidence of 34.8% at 12 months and 41.1% at 24 months.",
      "In multivariate Fine-Gray competing-risks regression, an organising pneumonia radiographic pattern (HR 3.17, 95% CI 1.37 to 7.32, P = 0.007) and time from immunotherapy start to pneumonitis onset of 100 days or longer (HR 2.61, 95% CI 1.01 to 6.74, P = 0.048) were associated with higher relapse risk."
    ],
    caveats: [
      "This follow-up analysis of a small single-arm Japanese phase II study (n = 56 across multiple solid tumour types, 67.9% non-small-cell lung cancer) had only 22 relapse events, limiting multivariable adjustment, and follow-up chest CT after 12 weeks was at physician discretion. Results text reports univariate Fine-Gray P = 0.012 for the organising pneumonia pattern while Table 2 prints P = 0.003."
    ],
    whatItMeans: "Relapse after a six-week prednisolone taper for immune-related pneumonitis is common, particularly with an organising pneumonia CT pattern or later pneumonitis onset, though all relapsed patients in this small cohort improved with retreatment.",
    cancers: ["metastatic-cancer", "nsclc"],
    links: [
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11462669/" }
    ],
    asOf: "2026-12-20",
    tldr: "In 56 patients treated with a six-week oral prednisolone taper for immune-related pneumonitis, 39.3% relapsed, with higher risk linked to organising pneumonia pattern and onset at 100 days or later.",
    summary: "This follow-up of a single-arm Japanese phase II study tracked 56 cancer patients after a six-week prednisolone taper for grade 2 or higher immune-related pneumonitis. Nearly four in ten relapsed, and an organising pneumonia radiographic pattern and later onset were associated with relapse."
  }
];
