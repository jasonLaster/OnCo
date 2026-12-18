import type { PaperInput } from "@/lib/schema";

/**
 * Two open-access papers read in full from PubMed Central JATS XML for pool 445 (wave 2026-12-w79). Identifiers were
 * resolved through Europe PMC and NCBI PubMed before use, each summary reproduces the indexed PubMed abstract, and
 * every extracted figure sits in src/data/paper-results-fulltext-pool445-w79-2026-12.json. The two papers link to each
 * other only so that neither is an orphan record; they study different questions.
 */
export const papersWave79Pool445: PaperInput[] = [
  {
    "kind": "paper",
    "id": "paper-chen-cctg-co26-durvalumab-tremelimumab-colorectal-jama-oncol-2020",
    "asOf": "2026-12-17",
    "name": "Effect of Combined Immune Checkpoint Inhibition vs Best Supportive Care Alone in Patients With Advanced Colorectal Cancer: The Canadian Cancer Trials Group CO.26 Study",
    "aka": [
      "CCTG CO.26",
      "Durvalumab plus tremelimumab versus best supportive care in refractory colorectal cancer"
    ],
    "tldr": "In a Canadian randomised phase 2 trial of 180 people whose colorectal cancer had stopped responding to standard treatments, those given durvalumab and tremelimumab lived a median of 6.6 months, against 4.1 months with best supportive care alone. The trial counted a P value below 0.10 as significant. Tumours did not stop growing any sooner, and serious side effects were far more common with the combination.",
    "summary": "Importance: Single-agent immune checkpoint inhibition has not shown activities in advanced refractory colorectal cancer (CRC), other than in those patients who are microsatellite-instability high (MSI-H).\n\nObjective: To evaluate whether combining programmed death-ligand 1 (PD-L1) and cytotoxic T-lymphocyte-associated protein 4 (CTLA-4) inhibition improved patient survival in metastatic refractory CRC.\n\nDesign, setting, and participants: A randomized phase 2 study was conducted in 27 cancer centers across Canada between August 2016 and June 2017, and data were analyzed on October 18, 2018. Eligible patients had histologically confirmed adenocarcinoma of the colon or rectum; received all available standard systemic therapies (fluoropyrimidines, oxaliplatin, irinotecan, and bevacizumab if appropriate; cetuximab or panitumumab if RAS wild-type tumors; regorafenib if available); were aged 18 years or older; had adequate organ function; had Eastern Cooperative Oncology Group performance status of 0 or 1, and measurable disease.\n\nInterventions: We randomly assigned patients to receive either 75 mg of tremelimumab every 28 days for the first 4 cycles plus 1500 mg durvalumab every 28 days, or best supportive care alone (BSC) in a 2:1 ratio.\n\nMain outcomes and measures: The primary end point was overall survival (OS) and a 2-sided P<.10 was considered statistically significant. Circulating cell-free DNA from baseline plasma was used to determine microsatellite instability (MSI) and tumor mutation burden (TMB).\n\nResults: Of 180 patients enrolled (121 men [67.2%] and 59 women [32.8%]; median [range] age, 65 [36-87] years), 179 were treated. With a median follow-up of 15.2 months, the median OS was 6.6 months for durvalumab and tremelimumab and 4.1 months for BSC (hazard ratio [HR], 0.72; 90% CI, 0.54-0.97; P = .07). Progression-free survival was 1.8 months and 1.9 months respectively (HR, 1.01; 90% CI, 0.76-1.34). Grade 3 or 4 adverse events were significantly more frequent with immunotherapy (75 [64%] patients in the treatment group had at least 1 grade 3 or higher adverse event vs 12 [20%] in the BSC group). Circulating cell-free DNA analysis was successful in 168 of 169 patients with available samples. In patients who were microsatellite stable (MSS), OS was significantly improved with durvalumab and tremelimumab (HR, 0.66; 90% CI, 0.49-0.89; P = .02). Patients who were MSS with plasma TMB of 28 variants per megabase or more (21% of MSS patients) had the greatest OS benefit (HR, 0.34; 90% CI, 0.18-0.63; P = .004).\n\nConclusions and relevance: This phase 2 study suggests that combined immune checkpoint inhibition with durvalumab plus tremelimumab may be associated with prolonged OS in patients with advanced refractory CRC. Elevated plasma TMB may select patients most likely to benefit from durvalumab and tremelimumab. Further confirmation studies are warranted.\n\nTrial registration: ClinicalTrials.gov Identifier: NCT02870920.",
    "authors": "Chen EX, Jonker DJ, Loree JM, Kennecke HF, Berry SR, Couture F, Ahmad CE, Goffin JR, Kavan P, Harb M, Colwell B, Samimi S, Samson B, Abbas T, Aucoin N, Aubin F, Koski SL, Wei AC, Magoski NM, Tu D, O'Callaghan CJ.",
    "journal": "JAMA Oncology",
    "year": 2020,
    "doi": "10.1001/jamaoncol.2020.0910",
    "pmid": "32379280",
    "paperType": "rct",
    "studyRole": "primary-report",
    "changedPractice": false,
    "participants": 180,
    "registrations": [
      {
        "registry": "ClinicalTrials.gov",
        "id": "NCT02870920",
        "url": "https://clinicaltrials.gov/study/NCT02870920",
        "relation": "primary-study",
        "statedIn": "multiple"
      }
    ],
    "analysisTiming": {
      "medianFollowUpMonths": 15.2,
      "spread": {
        "type": "range",
        "lower": 0.16,
        "upper": 22.0
      },
      "population": "All randomised patients"
    },
    "sampleFlow": [
      {
        "stage": "Randomised 2:1 to durvalumab plus tremelimumab (119) or best supportive care alone (61)",
        "n": 180
      },
      {
        "stage": "Safety population: received at least one dose of study treatment, or assigned to best supportive care",
        "n": 179,
        "excluded": [
          {
            "reason": "Assigned to durvalumab and tremelimumab but did not receive it; kept in the efficacy analysis",
            "n": 1
          }
        ]
      }
    ],
    "findings": [
      "Median overall survival, the main outcome, was 6.6 months with durvalumab and tremelimumab and 4.1 months with best supportive care alone (hazard ratio 0.72, 90% confidence interval 0.54 to 0.97; P = .07). The trial set its significance level at P below .10.",
      "Median progression-free survival was 1.8 months with durvalumab and tremelimumab and 1.9 months with best supportive care (hazard ratio 1.01, 90% confidence interval 0.76 to 1.34). One patient had a partial response, and disease control was seen in 27 of 119 patients on the combination and 4 of 61 on best supportive care.",
      "In patients with microsatellite-stable tumours, the hazard ratio for death was 0.66 (P = .02). In an exploratory analysis of microsatellite-stable patients with plasma tumour mutation burden of 28 or more (35 of 163), it was 0.34 (P = .004), with an interaction P of .07.",
      "At least one grade 3 or higher adverse event occurred in 75 of 118 patients given the combination and 12 of 61 given best supportive care alone. Grade 3 or higher adverse events were more frequent in the combination group only for abdominal pain and fatigue."
    ],
    "whatItMeans": "The trial suggests that durvalumab with tremelimumab may add survival time for heavily treated, mostly microsatellite-stable colorectal cancer, but without tumours shrinking or stopping growth for longer. It was a phase 2 trial with a loose significance level, and it did not show who is most likely to benefit.",
    "caveats": [
      "The trial was open label and used a significance level of 10%. The authors describe the result as suggesting a survival benefit and call for confirmation studies.",
      "The treatment group had more women (P = .046) and more Asian patients (P = .099), and the best supportive care group had more BRAF variants (P = .13) and fewer treatments after progression (P = .25). The authors write that these features may favour the treatment group.",
      "The tumour mutation burden threshold of 28 was derived from the same patients by a minimum P value approach in an exploratory analysis, and the interaction test gave P = .07. All 11 missing baseline blood samples were from the best supportive care group.",
      "The abstract and the Results text differ in places. The abstract prints a lower interval bound of 0.49 for the microsatellite-stable hazard ratio, the Results text prints 0.48, and the Results text gives 62% of the treatment group with a grade 3 or higher adverse event, against 64% in the abstract and Table 2."
    ],
    "cancers": [
      "colorectal"
    ],
    "drugs": [
      "durvalumab",
      "tremelimumab"
    ],
    "companies": [
      "cctg"
    ],
    "journals": [
      "jama-oncology"
    ],
    "technologies": [
      "tmb-testing",
      "liquid-biopsy"
    ],
    "terms": [
      "mss-pmmr",
      "tmb"
    ],
    "links": [
      {
        "label": "JAMA Oncology 2020",
        "url": "https://doi.org/10.1001/jamaoncol.2020.0910"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/32379280/"
      },
      {
        "label": "PubMed Central",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7206536/"
      },
      {
        "label": "ClinicalTrials.gov (NCT02870920)",
        "url": "https://clinicaltrials.gov/study/NCT02870920"
      }
    ],
    "tags": [
      "europepmc-ingest",
      "immunotherapy",
      "randomized-phase-2"
    ],
    "related": [
      "paper-van-putten-nki-routine-whole-genome-sequencing-nat-med-2026"
    ]
  },
  {
    "kind": "paper",
    "id": "paper-van-putten-nki-routine-whole-genome-sequencing-nat-med-2026",
    "asOf": "2026-12-17",
    "name": "Real-world clinical utility of tumor whole-genome sequencing in solid cancers",
    "aka": [
      "Netherlands Cancer Institute routine whole-genome sequencing cohort",
      "Real-world tumour WGS in 888 patients"
    ],
    "tldr": "At one Dutch cancer centre, whole-genome sequencing of the tumour and a matching blood sample produced a report for 793 of 888 usable samples (89%), in a median of 6 working days. Among 723 patients, 73% had at least one possible target for treatment, though many of those targets were for experimental treatments. The survival comparisons were not randomised and were not adjusted for how well patients were.",
    "summary": "Molecular testing is essential in precision oncology. Whole-genome sequencing (WGS) provides a tumor-agnostic solution for detecting an increasingly complex range of DNA-based biomarkers. Here we present real-world data from 888 patients to demonstrate the clinical utility of routine, paired tumor-normal WGS diagnostics for solid cancers in a comprehensive cancer center. WGS succeeded in 89% of cases with a median turnaround time of 6 working days. Potentially actionable biomarkers were identified in 73% of patients, including biomarkers for reimbursed (27%) and experimental (63%) therapies. Within 1 year, 40% and 19% of patients, respectively, started biomarker-informed treatment, which was associated with a 31% longer median overall survival (+96 days) compared with patients not receiving such therapy. Among patients without prior systemic therapy, biomarker-informed treatment yielded significantly longer overall survival (median not reached) than non-biomarker-informed therapy (427 days) or no systemic therapy (214 days). In cancers of unknown primary (n = 123), WGS contributed to diagnostic solution or detected biomarker-driven reimbursed treatment options in 67%, with 68% starting tumor-type-specific therapy. Clinically relevant pathogenic germline variants were identified in 6.5% of patients. Overall, WGS-based diagnostics had clinical consequences for 41% of tested patients, providing a versatile tool for routine clinical practice in solid oncology.",
    "authors": "van Putten J, Snaebjornsson P, Bosch LJW, Koster R, Roepman P, Usset J, Boelens MC, van Wezel T, Rosenberg EH, Marchetti S, Vollebergh M, Lambregts DMJ, van der Kolk LE, Cuppen E, Nienhuis HH, Monkhorst K.",
    "journal": "Nature Medicine",
    "year": 2026,
    "doi": "10.1038/s41591-026-04280-2",
    "pmid": "41862707",
    "paperType": "real-world",
    "studyRole": "primary-report",
    "changedPractice": false,
    "participants": 723,
    "analysisTiming": {
      "additionalFollowUp": [
        {
          "statistic": "median",
          "value": 8.8,
          "unit": "months",
          "spread": {
            "type": "range",
            "lower": 0.0,
            "upper": 28.7
          },
          "population": "588 patients with known primary tumours who were alive and in care when the WGS result was reported",
          "source": {
            "location": "Results, Biomarker-informed treatment in patients with known primary tumors",
            "text": "The average follow-up was 10.1 months (median, 8.8; range, 0.0–28.7)."
          }
        }
      ]
    },
    "cohorts": [
      {
        "name": "Netherlands Cancer Institute routine diagnostic WGS cohort",
        "role": "study-cohort",
        "n": 723,
        "period": "January 2021 to November 2022",
        "description": "Patients with a successful WGS report and consent for patient-level analysis of electronic health record data.",
        "dataType": "Paired tumour-normal whole-genome sequencing in routine diagnostics, with treatment and survival from the electronic health record",
        "subgroups": [
          {
            "label": "Known primary tumour",
            "n": 600
          },
          {
            "label": "Cancer of unknown primary",
            "n": 123
          }
        ]
      }
    ],
    "sampleFlow": [
      {
        "stage": "Tissue sampling procedures in 935 unique patients",
        "n": 978,
        "unit": "specimens",
        "excluded": [
          {
            "reason": "No tumour cells in the cryosection",
            "n": 90
          }
        ]
      },
      {
        "stage": "Samples suitable for WGS",
        "n": 888,
        "unit": "specimens",
        "excluded": [
          {
            "reason": "No successful diagnostic WGS report",
            "n": 95
          }
        ]
      },
      {
        "stage": "Samples with a diagnostic WGS report",
        "n": 793,
        "unit": "specimens"
      },
      {
        "stage": "Patients with a WGS report and consent for patient-level analysis",
        "n": 723,
        "unit": "patients"
      }
    ],
    "findings": [
      "WGS gave a diagnostic report for 793 of 888 suitable samples (89%), with a median turnaround of 6 working days. Cytology samples succeeded less often (20 of 35) than surgical specimens or biopsies (773 of 853).",
      "At least one potentially actionable biomarker was found in 527 of 723 patients (73%). Simulated 50-gene and 523-gene panels would have found one in 352 and 505 of the 723 patients.",
      "Of 159 patients with a biomarker for a reimbursed treatment, 63 started it. Of 373 patients with a biomarker for an experimental treatment, 71 started it. Follow-up was short, with a median of 8.8 months.",
      "In cancer of unknown primary, WGS gave a definitive tumour-type diagnosis for 77 of 123 patients. A pathogenic germline variant was found in 45 of 692 patients with consent for germline analysis.",
      "Among patients with an actionable biomarker, biomarker-informed therapy was associated with longer survival than no such therapy (hazard ratio 0.78, 95% confidence interval 0.63 to 0.96), but the paper says these non-randomised comparisons were not adjusted for baseline clinical condition."
    ],
    "whatItMeans": "At this centre, whole-genome sequencing could be run quickly in routine care and often found something that a doctor could act on. The survival differences cannot show that the tests or the matched treatments caused longer survival.",
    "caveats": [
      "This is a single-centre retrospective observational study, with no predefined criteria for when clinicians requested WGS, so the case mix may not apply elsewhere.",
      "The survival analyses were exploratory, with no prespecified hypothesis testing and no adjustment for confounders such as performance status. The authors write that the prognostic and predictive effects of biomarkers cannot be discriminated.",
      "Treatment information outside the centre was unavailable for about 20% of patients, so treatment uptake may be under or overestimated. Follow-up was short and many cancer of unknown primary patients returned to their referring hospital.",
      "What counts as actionable depends on local drug reimbursement, and most actionable biomarkers were linked to experimental rather than reimbursed treatments."
    ],
    "cancers": [
      "cancer-of-unknown-primary"
    ],
    "technologies": [
      "wes-wgs",
      "cgp"
    ],
    "institutions": [
      "nki",
      "hartwig-medical-foundation"
    ],
    "journals": [
      "nature-medicine"
    ],
    "terms": [
      "tmb"
    ],
    "links": [
      {
        "label": "Nature Medicine 2026",
        "url": "https://doi.org/10.1038/s41591-026-04280-2"
      },
      {
        "label": "PubMed",
        "url": "https://pubmed.ncbi.nlm.nih.gov/41862707/"
      },
      {
        "label": "PubMed Central",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13099640/"
      }
    ],
    "tags": [
      "europepmc-ingest",
      "genomics",
      "real-world"
    ],
    "related": [
      "paper-chen-cctg-co26-durvalumab-tremelimumab-colorectal-jama-oncol-2020"
    ]
  },
];
