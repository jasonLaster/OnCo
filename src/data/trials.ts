import type { TrialInput } from "@/lib/schema";
import { TRIAL_OUTCOMES } from "./trial-outcomes";

const asOf = "2026-09-04";
type T = Omit<TrialInput, "kind" | "asOf"> & { asOf?: TrialInput["asOf"] };
const t = (x: T): TrialInput => ({ kind: "trial", asOf, ...x });
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });

const raw: TrialInput[] = [
  // ---- Pivotal trials behind approvals that previously linked only to running studies ----
  t({ id: "netter-1", companies: ["novartis"], name: "NETTER-1", nct: "NCT01578239", phase: "3", status: "positive", yearReported: 2017, sponsor: "Advanced Accelerator Applications (Novartis)", enrolled: 231,
    setting: "Inoperable, progressive midgut neuroendocrine tumours: 177Lu-Dotatate plus octreotide versus high-dose octreotide LAR",
    tldr: "The trial that made radioligand therapy a standard: a radioactive drug homing to the somatostatin receptor held midgut neuroendocrine tumours in check far longer than high-dose octreotide, and it underpins Lutathera's approvals.",
    summary: "NETTER-1, trial NCT01578239 sponsored by Advanced Accelerator Applications and published in the New England Journal of Medicine in 2017, randomised 231 patients with inoperable, progressive, somatostatin receptor-positive midgut neuroendocrine tumours to 177Lu-Dotatate (four cycles, with octreotide) or high-dose octreotide LAR. Progression-free survival at 20 months was 65.2% with 177Lu-Dotatate against 10.8% with octreotide, and the response rate was 18% against 3%. The result supported the 2018 US and EU approvals of Lutathera and made peptide receptor radionuclide therapy the reference treatment after somatostatin analogues.",
    result: "PFS at 20 months 65.2% vs 10.8% (HR 0.21); ORR 18% vs 3%.",
    outcomes: [{ endpoint: "Progression-free survival at 20 months", primary: true, unit: "%", arms: [{ name: "177Lu-Dotatate + octreotide", n: 116, value: 65.2 }, { name: "High-dose octreotide LAR", n: 113, value: 10.8 }], hr: 0.21, ci: [0.13, 0.33], p: "<0.001", source: "https://doi.org/10.1056/NEJMoa1607427" }, { endpoint: "Objective response rate", unit: "%", arms: [{ name: "177Lu-Dotatate + octreotide", n: 101, value: 18 }, { name: "High-dose octreotide LAR", n: 100, value: 3 }], p: "<0.001", source: "https://doi.org/10.1056/NEJMoa1607427" }],
    drugs: ["lutathera", "octreotide-lanreotide"], cancers: ["neuroendocrine", "small-intestinal-net"], targets: ["sstr2"], technologies: ["prrt"],
    links: [ct("NCT01578239"), { label: "Strosberg et al., Phase 3 trial of 177Lu-Dotatate for midgut neuroendocrine tumours (NEJM 2017)", url: "https://doi.org/10.1056/NEJMoa1607427" }] }),
  t({ id: "luminosity", companies: ["abbvie"], name: "LUMINOSITY", nct: "NCT03539536", phase: "2", status: "positive", yearReported: 2024, sponsor: "AbbVie", enrolled: 270,
    setting: "Previously treated c-Met protein-overexpressing, EGFR wild-type non-squamous NSCLC: telisotuzumab vedotin single arm",
    tldr: "The single-arm study behind the first c-Met-directed antibody-drug conjugate approval in lung cancer: tumours shrank in about a third of patients whose cancers carried high c-Met protein, with eye and nerve side effects to watch.",
    summary: "LUMINOSITY, trial NCT03539536 sponsored by AbbVie and published in the Journal of Clinical Oncology in 2024, gave telisotuzumab vedotin to previously treated patients with non-squamous, EGFR wild-type non-small-cell lung cancer whose tumours overexpressed c-Met protein on immunohistochemistry. The objective response rate was 28.6% overall, 34.6% in the c-Met high group and 22.9% in the intermediate group, with peripheral sensory neuropathy, peripheral oedema and keratitis among the notable side effects. The c-Met high results supported the 2025 US accelerated approval of Emrelis, the first c-Met-directed ADC in lung cancer; the confirmatory phase 3 trial TeliMET NSCLC-01 is ongoing.",
    result: "ORR 28.6% overall; 34.6% in c-Met high, 22.9% in c-Met intermediate.",
    outcomes: [{ endpoint: "Objective response rate (independent review)", primary: true, unit: "%", arms: [{ name: "Telisotuzumab vedotin, c-Met high", n: 78, value: 34.6 }, { name: "Telisotuzumab vedotin, c-Met intermediate", n: 83, value: 22.9 }], source: "https://doi.org/10.1200/JCO.24.00720" }],
    drugs: ["telisotuzumab-vedotin"], cancers: ["nsclc", "met-altered-nsclc"], targets: ["met"], technologies: ["adc"],
    links: [ct("NCT03539536"), { label: "Camidge et al., Telisotuzumab vedotin monotherapy in previously treated c-Met protein-overexpressing non-squamous NSCLC: LUMINOSITY (Journal of Clinical Oncology 2024)", url: "https://doi.org/10.1200/JCO.24.00720" }] }),
  t({ id: "navigate", technologies: ["cgp", "kinase-inhibitors"], companies: ["bayer"], name: "NAVIGATE", nct: "NCT02576431", phase: "2", status: "positive", yearReported: 2018, sponsor: "Bayer (Loxo Oncology)", enrolled: 215,
    setting: "TRK fusion-positive solid tumours in adults and children, any tumour type: larotrectinib single-arm basket trial",
    tldr: "The basket trial behind the first tumour-agnostic TRK inhibitor approval: larotrectinib shrank tumours in three of four patients whatever the organ, as long as the cancer carried an NTRK gene fusion.",
    summary: "NAVIGATE, trial NCT02576431 sponsored by Bayer through Loxo Oncology, enrolled adults and children with TRK fusion-positive solid tumours of any type. Its early results were pooled with the adult phase 1 study and the paediatric SCOUT trial in the New England Journal of Medicine in 2018: 75% of the first 55 patients responded on independent review across 17 tumour types, and most responses were durable. The data supported the 2018 US accelerated approval of larotrectinib, the first treatment approved for a genomic marker regardless of tumour site, and the 2019 EU approval.",
    result: "ORR 75% by independent review in the first 55 pooled patients across 17 tumour types.",
    outcomes: [{ endpoint: "Objective response rate (independent review, pooled with LOXO-TRK-14001 and SCOUT)", primary: true, unit: "%", arms: [{ name: "Larotrectinib", n: 55, value: 75 }], source: "https://doi.org/10.1056/NEJMoa1714448" }],
    drugs: ["larotrectinib"], cancers: ["metastatic-cancer", "ntrk-fusion-nsclc"], targets: ["ntrk"],
    links: [ct("NCT02576431"), { label: "Drilon et al., Efficacy of larotrectinib in TRK fusion-positive cancers in adults and children (NEJM 2018)", url: "https://doi.org/10.1056/NEJMoa1714448" }] }),
  // ---- TNBC ----
  t({
     asOf:"2026-11-12", id: "keynote-522", name: "KEYNOTE-522", nct: "NCT03036488", phase: "3", status: "positive", yearReported: 2020, sponsor: "Merck",
    keyPapers: ["paper-keynote-522-nejm-2022", "paper-keynote-522-japan-subgroup-cancer-sci-2026"],
    setting: "Early-stage (II-III) TNBC: pembrolizumab + chemotherapy before surgery, pembrolizumab after",
    tldr: "KEYNOTE-522 compared adding pembrolizumab before and after surgery with placebo on the same chemotherapy and surgery sequence in early triple-negative breast cancer. It measured improvements in response and survival.",
    summary: "KEYNOTE-522 randomised 1,174 people with previously untreated stage II or III triple-negative breast cancer to a whole pembrolizumab or placebo strategy before and after surgery, with the same chemotherapy backbone. The first-602 pCR analysis reported 64.8% versus 51.2%. The 2022 report estimated three-year event-free survival at 84.5% versus 76.8%; the 2024 report estimated five-year overall survival at 86.6% versus 81.7%. An ASCO 2026 conference abstract reports seven-year EFS of 78.3% versus 69.8% and OS of 85.1% versus 77.2%. Keep each endpoint, analysis cohort and follow-up cutoff attached to its result. The trial did not separately randomise postoperative pembrolizumab or chemotherapy omission.",
    result: "EFS HR 0.63; OS HR 0.66 (5-year); 7-year OS 85.1% vs 77.2%.",
    drugs: ["pembrolizumab", "carboplatin", "paclitaxel"], cancers: ["tnbc", "tnbc-early"], technologies: ["checkpoint-inhibitor"], terms: ["pcr", "efs"],
    links: [ct("NCT03036488")], people: ["rebecca-dent", "peter-schmid", "loi-sherene"] }),
  t({ id: "keynote-355", technologies: ["checkpoint-inhibitor"], name: "KEYNOTE-355", nct: "NCT02819518", phase: "3", status: "positive", yearReported: 2020, sponsor: "Merck",
    setting: "First-line metastatic TNBC: pembrolizumab + chemotherapy vs chemotherapy",
    tldr: "This trial found longer survival with pembrolizumab plus chemotherapy in its selected group with previously untreated advanced triple-negative breast cancer.",
    summary: "KEYNOTE-355, trial NCT02819518 sponsored by Merck and published in the New England Journal of Medicine in 2022, established pembrolizumab plus chemotherapy as first-line treatment for metastatic triple-negative breast cancer with PD-L1 expression. It randomised 847 patients and met its primary progression-free and overall survival endpoints in tumours with a combined positive score of ten or more, in the prespecified CPS-ten-or-more comparison. This does not prove that the effect is exactly absent in every lower-score group. OnCo links it to triple-negative breast cancer, pembrolizumab, the CPS term, the TNBC roadmap and IMpassion131. Other first-line strategies, including ADC-based regimens, are separate comparisons; this trial alone cannot rank them.",
    result: "OS HR 0.73 in CPS ≥10.",
    drugs: ["pembrolizumab"], cancers: ["tnbc", "tnbc-metastatic"], terms: ["cps"], links: [ct("NCT02819518")] ,
  asOf: "2026-11-12",
  notes: [
    "In this study, previously untreated referred to the locally recurrent inoperable or metastatic setting, not to absence of every earlier cancer treatment. The 2020 report stratified randomisation by previous exposure to the same chemotherapy class in neoadjuvant or adjuvant care. The later overall-survival report met its significance criterion for combined positive score ten or more; a nonsignificant broader subgroup or an untested significance comparison does not demonstrate exactly zero effect in each lower-score stratum.",

  "The CPS-at-least-one analysis includes people with CPS at least ten. Its nonsignificant overall-survival comparison is therefore not an isolated result for CPS one to nine. Nested subgroup findings, the prespecified testing hierarchy and individual benefit are different questions; none establishes that every person below a cutoff has exactly zero treatment effect.",
]
}),
  t({ id: "impassion130", technologies: ["checkpoint-inhibitor"], name: "IMpassion130", nct: "NCT02425891", phase: "3", status: "mixed", yearReported: 2018, sponsor: "Roche",
    setting: "First-line metastatic TNBC: atezolizumab + nab-paclitaxel",
    tldr: "IMpassion130 was the first immunotherapy success in breast cancer, later undermined when a sister trial failed and the approval was withdrawn.",
    summary: "IMpassion130, trial NCT02425891 sponsored by Roche and reported in 2018, was the first immunotherapy success in breast cancer, adding atezolizumab to nab-paclitaxel in first-line metastatic triple-negative breast cancer, and it was later undermined when a sister trial failed and the approval was withdrawn. It randomised 902 patients, met its primary progression-free survival endpoint in PD-L1-positive patients by the SP142 assay, and showed a survival difference in that group that was not formally tested under the hierarchical design, but IMpassion131 with paclitaxel was negative and the US approval was withdrawn in 2021. The record treats it as a lesson in chemotherapy partner and biomarker assay choice, and why the two trials diverged is the open question.",
    result: "PFS HR 0.62 in PD-L1+; approval withdrawn 2021 (US).",
    drugs: ["atezolizumab", "paclitaxel"], cancers: ["tnbc", "tnbc-metastatic"], links: [ct("NCT02425891")], people: ["rebecca-dent", "peter-schmid"] }),
  t({
    notes:["The 2021 primary report gives progression-free survival of 5.6 versus 1.7 months and overall survival of 12.1 versus 6.7 months in the population without brain metastases. The total randomised count, the primary population and the biomarker-assessable subset are different denominators. Current breast-cancer labels and sequencing questions should be read separately from the original comparison.",
"All 468 participants in the original primary population without brain metastases had previously received a taxane. The comparator was physician's-choice single-agent eribulin, vinorelbine, capecitabine or gemcitabine. The 2021 progression-free and overall-survival results belong to that previously treated metastatic population; they are not a comparison between two ADCs or evidence for postoperative use or use after a specified prior TOP1 conjugate."
], asOf:"2026-11-11", id: "ascent", technologies: ["adc", "topoisomerase-inhibitors"], name: "ASCENT", nct: "NCT02574455", phase: "3", status: "positive", yearReported: 2020, sponsor: "Gilead (Immunomedics)",
    setting: "Pretreated metastatic TNBC: sacituzumab govitecan vs chemotherapy",
    tldr: "ASCENT compared sacituzumab govitecan with single-agent chemotherapy in previously treated metastatic triple-negative breast cancer. The primary analysis excluded patients with brain metastases.",
    summary: "ASCENT (NCT02574455), published in the New England Journal of Medicine in 2021, randomised 529 patients overall. The primary population comprised 468 without brain metastases. Sacituzumab govitecan improved progression-free and overall survival compared with physician’s-choice single-agent chemotherapy in that population. The randomised comparison does not establish equal effects at every TROP2 expression level.\n\nA prespecified exploratory biomarker analysis had TROP2 data for 290 of the 468 primary-population patients. The authors supported benefit in the high and medium groups and considered the low group too small for a definitive conclusion. The absence of a TROP2 label-selection requirement is a separate regulatory fact. Post hoc demographic and brain-metastasis analyses retain their own populations and uncertainty; none is a prospective validation of a universal marker cutoff.",
    result: "OS 12.1 vs 6.7 months, HR 0.48.",
    drugs: ["sacituzumab-govitecan"], cancers: ["tnbc", "tnbc-metastatic"], targets: ["trop2"], links: [{"label":"ClinicalTrials.gov NCT02574455","url":"https://clinicaltrials.gov/study/NCT02574455"},{"label":"ASCENT primary analysis (NEJM 2021)","url":"https://doi.org/10.1056/NEJMoa2028485"},{"label":"ASCENT subgroup analyses (npj Breast Cancer 2024)","url":"https://doi.org/10.1038/s41523-024-00635-5"},{"label":"NICE TA819 (17 August 2022)","url":"https://www.nice.org.uk/guidance/ta819"},{"label":"ASCENT original randomised report, 2021","url":"https://pubmed.ncbi.nlm.nih.gov/33882206/"},{"label":"ASCENT prespecified exploratory biomarker analysis","url":"https://pubmed.ncbi.nlm.nih.gov/34116144/"},{"label":"ASCENT post hoc subgroup report, 2024","url":"https://pubmed.ncbi.nlm.nih.gov/38664404/"}], people: ["aditya-bardia"] }),
  t({ id: "ascent-03", technologies: ["adc", "topoisomerase-inhibitors"], name: "ASCENT-03", nct: "NCT05382299", phase: "3", status: "positive", yearReported: 2025, sponsor: "Gilead",
    setting: "First-line metastatic TNBC, not candidates for PD-1 inhibitors: sacituzumab govitecan vs chemotherapy",
    tldr: "Moved the TROP2 ADC sacituzumab govitecan (Trodelvy) into first-line use for metastatic triple-negative breast cancer in patients who cannot receive immunotherapy; it was approved for that use in the US and the EU in 2026.",
    summary: "FDA reports 558 randomized patients with previously untreated unresectable locally advanced or metastatic TNBC who were not candidates for PD-1/PD-L1 therapy. Sacituzumab govitecan versus chemotherapy improved median PFS, 9.7 versus 6.9 months (HR 0.62, 95% CI 0.50 to 0.77). Overall survival was immature at approval. ClinicalTrials.gov lists 623 actual participants; the difference from the FDA efficacy-study population is retained without inventing a reconciliation. These are advanced-disease outcomes, not postoperative recurrence prevention.",
    result: "FDA reports 558 randomized patients with previously untreated unresectable locally advanced or metastatic TNBC who were not candidates for PD-1/PD-L1 therapy. Sacituzumab govitecan versus chemotherapy improved median PFS, 9.7 versus 6.9 months (HR 0.62, 95% CI 0.50 to 0.77). Overall survival was immature at approval. ClinicalTrials.gov lists 623 actual participants; the difference from the FDA efficacy-study population is retained without inventing a reconciliation. These are advanced-disease outcomes, not postoperative recurrence prevention.",
    drugs: ["sacituzumab-govitecan"], cancers: ["tnbc", "tnbc-metastatic"], links: [{"label": "FDA approval and randomized efficacy results", "url": "https://www.fda.gov/drugs/cancer-approvals/fda-approves-sacituzumab-govitecan-hziy-monotherapy-and-combination-pembrolizumab-first-line"}],
    asOf: "2026-10-06",
  }),
  t({ id: "ascent-04", technologies: ["adc", "topoisomerase-inhibitors"], name: "ASCENT-04 / KEYNOTE-D19", nct: "NCT05382286", phase: "3", status: "positive", yearReported: 2025, sponsor: "Gilead / Merck",
    setting: "First-line PD-L1+ (CPS ≥10) metastatic TNBC: sacituzumab govitecan + pembrolizumab vs chemotherapy + pembrolizumab",
    tldr: "Showed that pairing an ADC with immunotherapy beats chemotherapy plus immunotherapy in first-line PD-L1-positive TNBC.",
    summary: "FDA reports 443 randomized patients with previously untreated advanced TNBC and PD-L1 CPS at least 10. Sacituzumab govitecan plus pembrolizumab versus chemotherapy plus pembrolizumab improved median PFS, 11.2 versus 7.8 months (HR 0.65, 95% CI 0.51 to 0.84). Overall survival was immature at approval. The June 24, 2026 approval concerns advanced disease, not postoperative recurrence prevention.",
    result: "FDA reports 443 randomized patients with previously untreated advanced TNBC and PD-L1 CPS at least 10. Sacituzumab govitecan plus pembrolizumab versus chemotherapy plus pembrolizumab improved median PFS, 11.2 versus 7.8 months (HR 0.65, 95% CI 0.51 to 0.84). Overall survival was immature at approval. The June 24, 2026 approval concerns advanced disease, not postoperative recurrence prevention.",
    drugs: ["sacituzumab-govitecan", "pembrolizumab"], cancers: ["tnbc", "tnbc-metastatic"], links: [{"label": "FDA approval and randomized efficacy results", "url": "https://www.fda.gov/drugs/cancer-approvals/fda-approves-sacituzumab-govitecan-hziy-monotherapy-and-combination-pembrolizumab-first-line"}],
    asOf: "2026-10-06",
  }),
  t({ id: "tropion-breast01", technologies: ["adc", "topoisomerase-inhibitors"], name: "TROPION-Breast01", nct: "NCT05104866", phase: "3", status: "mixed", yearReported: 2023, sponsor: "AstraZeneca / Daiichi Sankyo",
    setting: "HR+/HER2- metastatic breast cancer after endocrine and 1-2 chemotherapies: Dato-DXd vs chemotherapy",
    tldr: "The trial that got Datroway approved in hormone-positive breast cancer, though it did not extend overall survival.",
    summary: "TROPION-Breast01, trial NCT05104866 sponsored by AstraZeneca and Daiichi Sankyo and reported in 2023, is the trial that got datopotamab deruxtecan approved in HR-positive, HER2-negative metastatic breast cancer after endocrine therapy and one or two chemotherapies, though it did not extend overall survival. It randomised 732 patients to datopotamab deruxtecan or chemotherapy, met its primary progression-free survival endpoint with a higher response rate, but overall survival, also a primary endpoint, was no different, and the US approval in January 2025 rested on progression alone. OnCo links it to HR-positive breast cancer, datopotamab deruxtecan, Aditya Bardia, Sara M. Tolaney, the TROP2 ADC roadmap and the TROPION-Breast01 paper on why a progression win did not translate to survival. Why the two TROP2 ADCs diverged on survival is the open question.",
    result: "PFS HR 0.63; OS HR 1.01.",
    drugs: ["datopotamab-deruxtecan"], cancers: ["breast-hr-positive"], links: [ct("NCT05104866")], people: ["aditya-bardia", "sara-tolaney"], keyPapers: ["paper-tropion-breast01-china-cohort-esmo-open-2026"] }),
  t({ id: "tropion-breast02", technologies: ["adc", "topoisomerase-inhibitors"], name: "TROPION-Breast02", nct: "NCT05374512", phase: "3", status: "positive", yearReported: 2025, sponsor: "AstraZeneca / Daiichi Sankyo",
    setting: "First-line metastatic TNBC, not candidates for PD-1/PD-L1: Dato-DXd vs chemotherapy",
    tldr: "TROPION-Breast02 found longer overall survival with the ADC datopotamab deruxtecan than chemotherapy in first-line advanced triple-negative breast cancer when immunotherapy was unsuitable.",
    summary: "TROPION-Breast02 randomized 644 patients (323/321) with previously untreated advanced TNBC for whom PD-1/PD-L1 inhibitor therapy was unsuitable. FDA reports median PFS 10.8 versus 5.6 months (HR 0.57, 95% CI 0.47 to 0.69) and OS 23.7 versus 18.7 months (HR 0.79, 95% CI 0.64 to 0.98). FDA approved the advanced-disease indication May 22, 2026. These outcomes do not establish postoperative benefit or provide a head-to-head comparison against sacituzumab govitecan.",
    result: "TROPION-Breast02 randomized 644 patients (323/321) with previously untreated advanced TNBC for whom PD-1/PD-L1 inhibitor therapy was unsuitable. FDA reports median PFS 10.8 versus 5.6 months (HR 0.57, 95% CI 0.47 to 0.69) and OS 23.7 versus 18.7 months (HR 0.79, 95% CI 0.64 to 0.98). FDA approved the advanced-disease indication May 22, 2026. These outcomes do not establish postoperative benefit or provide a head-to-head comparison against sacituzumab govitecan.",
    drugs: ["datopotamab-deruxtecan"], cancers: ["tnbc", "tnbc-metastatic"], links: [{"label": "FDA approval and randomized efficacy results", "url": "https://www.fda.gov/drugs/cancer-approvals/fda-approves-datopotamab-deruxtecan-dlnk-unresectable-or-metastatic-triple-negative-breast-cancer"},
{
  "label": "Dent et al.: TROPION-Breast02 randomised primary report (2026)",
  "url": "https://pubmed.ncbi.nlm.nih.gov/41937088/"
}
], people: ["rebecca-dent"],
    asOf: "2026-11-11",

  }),
  t({ id: "tropion-breast05", technologies: ["adc", "topoisomerase-inhibitors"], name: "TROPION-Breast05", nct: "NCT06103864", phase: "3", status: "recruiting", sponsor: "AstraZeneca / Daiichi Sankyo",
    setting: "A Phase III Study of Dato-DXd With or Without Durvalumab Compared With Investigator's Choice of Chemotherapy in Combination With Pembrolizumab in Patients With PD-L1 Positive Locally Recurrent Inoperable or Metastatic Triple-negative Breast Cancer (TROPION-Breast05)",
    tldr: "Tests whether Dato-DXd plus a PD-L1 blocker beats today's immunotherapy-chemotherapy standard.",
    summary: "TROPION-Breast05 compares datopotamab deruxtecan with or without durvalumab against chemotherapy plus pembrolizumab in previously untreated PD-L1-positive advanced TNBC. The primary PFS comparison is datopotamab deruxtecan plus durvalumab against chemotherapy plus pembrolizumab. ClinicalTrials.gov record last updated 2026-09-25: recruiting. Enrollment is planned at 625 participants. Primary completion is estimated at 2027-07-28. No tabular results are posted on ClinicalTrials.gov; this does not exclude separate publications.",
    drugs: ["datopotamab-deruxtecan", "durvalumab", "pembrolizumab"], cancers: ["tnbc"], links: [ct("NCT06103864")],
    asOf: "2026-10-06",

    started: "2023-11-23",

    startedType: "actual",

    notes: ["ClinicalTrials.gov record last updated 2026-09-25: recruiting. Enrollment is planned at 625 participants. Primary completion is estimated at 2027-07-28. No tabular results are posted on ClinicalTrials.gov; this does not exclude separate publications."],

    targets: ["trop2"],
  }),
  t({ id: "bl-b01d1-307", name: "BL-B01D1-307", nct: "NCT06382142", asOf: "2026-11-08", phase: "3", status: "positive", yearReported: 2026, sponsor: "SystImmune / BMS",
    setting: "Previously treated locally advanced or metastatic TNBC: izalontamab brengitecan vs chemotherapy",
    tldr: "A bispecific ADC, izalontamab brengitecan, succeeded in this phase 3 trial against chemotherapy in previously treated triple-negative breast cancer: the drug's third phase 3 success and the first with both progression-free and overall survival gains in this cancer. It is an interim result, announced in February 2026.",
    summary: "BL-B01D1-307, trial NCT06382142, registered by Sichuan Baili Pharmaceutical and announced by SystImmune and Bristol Myers Squibb on 26 February 2026, compared the bispecific antibody-drug conjugate izalontamab brengitecan with chemotherapy in previously treated locally advanced or metastatic triple-negative breast cancer. The trade report of that announcement calls it the third phase 3 trial in which the drug reached its primary endpoints, and the first to show both progression-free and overall survival gains for it in this cancer. It randomised 418 patients in China to the EGFR by HER3 conjugate or chemotherapy and met its primary progression-free survival endpoint by blinded review and its interim overall survival endpoint with statistically significant and clinically meaningful improvements. The interim analysis (data cut-off 13 January 2026, median follow-up 11.0 months) was reported as abstract LBA1003 at ASCO 2026: median progression-free survival 8.5 against 3.1 months (hazard ratio 0.29, 95% CI 0.22 to 0.38) and median overall survival 15.9 against 12.5 months (hazard ratio 0.60, 95% CI 0.42 to 0.85). These figures rest on that congress abstract and the sponsors' announcement: on 17 November 2026 no full paper was indexed on PubMed and the registry had no results posted. A parallel phase 3 in oesophageal squamous cell carcinoma was also positive. It has not been replicated outside China, and the global first-line IZABRIGHT-Breast01 trial will show whether the result travels, which is the open question.",
    result: "PFS and OS significantly improved at a prespecified interim analysis (ASCO 2026 abstract LBA1003: median PFS 8.5 vs 3.1 months, HR 0.29; median OS 15.9 vs 12.5 months, HR 0.60); no full paper yet.",
    drugs: ["izalontamab-brengitecan"], cancers: ["tnbc"], technologies: ["bispecific-adc"],
    links: [ct("NCT06382142"), { label: "ASCO 2026 abstract LBA1003 (Journal of Clinical Oncology 44, 17 suppl)", url: "https://doi.org/10.1200/JCO.2026.44.17_suppl.LBA1003" }, { label: "Targeted Oncology report", url: "https://www.targetedonc.com/view/iza-bren-meets-pfs-and-os-end-points-in-phase-3-tnbc-trial" }], related: ["src-targeted-oncology"] }),
  t({ id: "izabright-breast01", technologies: ["adc", "bispecific-adc"], name: "IZABRIGHT-Breast01", nct: "NCT06926868", phase: "2/3", status: "recruiting", sponsor: "BMS",
    setting: "First-line metastatic TNBC ineligible for PD-(L)1 inhibitors: iza-bren vs chemotherapy",
    tldr: "IZABRIGHT-Breast01 is the global first-line trial of the EGFR×HER3 bispecific ADC in triple-negative breast cancer.",
    summary: "IZABRIGHT-Breast01, trial NCT06926868 sponsored by Bristol Myers Squibb, is the global first-line trial of the EGFR by HER3 bispecific antibody-drug conjugate izalontamab brengitecan in metastatic triple-negative breast cancer patients ineligible for PD-1 or PD-L1 inhibitors, comparing it with chemotherapy. It plans to enrol 600 patients, directly competes for the populations studied in ASCENT-03 and TROPION-Breast02, and is ongoing with no results. OnCo links it to triple-negative breast cancer, izalontamab brengitecan and the TNBC roadmap. Whether a bispecific ADC that succeeded in a Chinese phase 3 can match or beat the approved TROP2 ADCs in a global first-line population is the question it exists to answer.",
    drugs: ["izalontamab-brengitecan"], cancers: ["tnbc"], links: [ct("NCT06926868")] }),
  t({
    notes:["The registry specifies randomisation after neoadjuvant chemotherapy with pembrolizumab and definitive surgery showing a pathological complete response. It compares continued pembrolizumab for 27 weeks with observation and asks whether observation is non-inferior for recurrence-free survival. That endpoint starts at this new randomisation and includes invasive local, regional or distant recurrence or death from any cause. Quality of life and adverse effects are also assessed. This is a separate postoperative comparison from KEYNOTE-522's whole perioperative assignment; a favourable pCR prognosis alone is not its answer.","The registry lists an estimated enrolment of 1,295, recruiting status and no posted results when checked on November 12, 2026; its last posted update is August 5, 2026. The planned postoperative duration is about 27 weeks, not a further year of immunotherapy after surgery. The study does not promise that a particular person can safely stop treatment."], asOf:"2026-11-12", id: "optimice-pcr", technologies: ["checkpoint-inhibitor"], name: "OptimICE-pCR (A012103)", nct: "NCT05812807", phase: "3", status: "recruiting", sponsor: "Alliance / NCI",
    setting: "Stage II-III TNBC with pathologic complete response after KEYNOTE-522 regimen: adjuvant pembrolizumab vs observation",
    tldr: "A trial comparing postoperative pembrolizumab with observation after a pathological complete response to preoperative treatment for triple-negative breast cancer.",
    summary: "OptimICE-pCR, Alliance A012103 and NCT05812807, is a randomised phase 3 trial after pathological complete response to neoadjuvant chemotherapy with pembrolizumab and definitive surgery for early-stage triple-negative breast cancer. It asks whether observation gives non-inferior recurrence-free survival compared with another 27 weeks of pembrolizumab and also assesses quality of life and adverse effects. The registry lists an estimated 1,295 participants, recruiting status and no posted results. This tests a postoperative continuation question rather than assuming that response alone establishes safe treatment omission.",
    drugs: ["pembrolizumab"], cancers: ["tnbc"], terms: ["pcr"], links: [{"label":"ClinicalTrials.gov NCT05812807","url":"https://clinicaltrials.gov/study/NCT05812807"}] }),
  t({ id: "scarlet-s2212", technologies: ["checkpoint-inhibitor"], name: "SCARLET (SWOG S2212)", nct: "NCT05929768", phase: "3", status: "recruiting", sponsor: "SWOG / NCI",
    setting: "Stage II-III TNBC: anthracycline-free carboplatin/docetaxel + pembrolizumab vs KEYNOTE-522 regimen",
    tldr: "Tests whether the anthracycline can be dropped from TNBC pre-surgery treatment without losing effect.",
    summary: "SCARLET, SWOG trial S2212, NCT05929768, sponsored by SWOG and the NCI, tests whether the anthracycline can be dropped from pre-surgery treatment of stage II to III triple-negative breast cancer without losing effect, comparing an anthracycline-free regimen of carboplatin, docetaxel and pembrolizumab with the KEYNOTE-522 regimen. It is a non-inferiority trial of 2,400 patients with event-free survival as the primary endpoint, and success would reduce cardiotoxicity and leukaemia risk; it is ongoing with no results. OnCo links it to triple-negative breast cancer, pembrolizumab, carboplatin, the TNBC roadmap, the idea of neoadjuvant ADC plus immunotherapy replacing anthracyclines, the SWOG Cancer Research Network and Priyanka Sharma. Whether de-escalation informed by tumour-infiltrating lymphocytes and pembrolizumab can safely retire anthracyclines is the question it will answer.",
    drugs: ["pembrolizumab", "carboplatin"], cancers: ["tnbc"], links: [ct("NCT05929768")], people: ["priyanka-sharma"] }),
  t({ id: "olympia", technologies: ["parp-inhibitor"], name: "OlympiA", nct: "NCT02032823", phase: "3", status: "positive", yearReported: 2021, sponsor: "AstraZeneca / NRG / BIG",
    setting: "Adjuvant olaparib for one year in germline BRCA-mutated, HER2-negative, high-risk early breast cancer",
    tldr: "OlympiA found better outcomes with one year of olaparib after standard treatment in people with high-risk early breast cancer, inherited BRCA1 or BRCA2 variants and HER2-negative disease.",
    summary: "OlympiA, trial NCT02032823 sponsored by AstraZeneca, NRG Oncology and the Breast International Group and published in the New England Journal of Medicine in 2021, showed that a year of the PARP inhibitor olaparib after standard treatment improves survival in women with germline BRCA mutations and high-risk, HER2-negative early breast cancer, about eighty percent of whom had triple-negative disease. It randomised 1,836 patients to olaparib or placebo, met its primary invasive disease-free survival endpoint and showed an overall survival benefit that was sustained at six years. It makes germline testing a treatment decision for every such patient, and whether the benefit extends to somatic or non-BRCA HRD alterations is the open question.",
    result: "At six years, invasive disease-free survival was 79.6% with olaparib versus 70.3% with placebo (HR 0.65). Overall survival was 87.5% versus 83.2% (HR 0.72).",
    drugs: ["olaparib"], cancers: ["tnbc", "breast-hr-positive", "tnbc-early", "hr-positive-early-high-risk"], targets: ["brca"], links: [{"label": "ClinicalTrials.gov NCT02032823", "url": "https://clinicaltrials.gov/study/NCT02032823"}, {"label": "OlympiA overall survival (Annals of Oncology 2022)", "url": "https://doi.org/10.1016/j.annonc.2022.09.159"}, {"label": "NICE TA886 (10 May 2023)", "url": "https://www.nice.org.uk/guidance/ta886"}, {"label": "Lynparza label (openFDA): OlympiA eligibility and results", "url": "https://api.fda.gov/drug/label.json?search=openfda.brand_name:%22LYNPARZA%22"}, {"label": "OlympiA six-year primary publication", "url": "https://doi.org/10.1016/j.annonc.2026.08.002"},
    {"label":"Tutt et al., OlympiA primary report and eligibility (2021)","url":"https://pubmed.ncbi.nlm.nih.gov/34081848/"},
    {"label":"Garber et al., OlympiA six-year report (2026)","url":"https://pubmed.ncbi.nlm.nih.gov/42636977/"}
  ], keyPapers: ["paper-olympia-nejm-2021", "paper-olympia-6-year-update-ann-oncol-2026"], people: ["andrew-tutt", "charles-geyer", "judy-garber"],
    asOf: "2026-11-12",
    enrolled: 1836,
    enrolledBasis: "randomised",

  notes: [
    "The 2021 primary comparison randomised 1,836 people with high-risk HER2-negative early breast cancer and germline BRCA1 or BRCA2 pathogenic or likely pathogenic variants to one year of olaparib or placebo after local treatment and chemotherapy. Three-year invasive disease-free survival was 85.9% versus 77.1%, difference 8.8 points (95% confidence interval 4.5 to 13.0), with hazard ratio 0.58 and its prespecified 99.5% interval 0.41 to 0.82. In the TNBC neoadjuvant group, residual invasive disease was required; after adjuvant chemotherapy, eligibility required positive axillary nodes or an invasive primary at least 2 cm. The hormone-receptor-positive entry rules differed. The trial did not establish benefit for every inherited variant, lower-risk situation or somatic-only alteration.",
    "The 2026 third interim report has median follow-up 6.1 years and describes maintained benefit. Six-year overall survival was 87.5% versus 83.2%, with hazard ratio 0.72 (95% confidence interval 0.56 to 0.93). The authors report an estimated survival difference of 4.4 points (0.9 to 6.7); subtracting the separately rounded percentages gives 4.3, so retain the reported estimate rather than silently treating it as rounded arithmetic. This is longer observation of OlympiA, not a second independent trial or a comparison with postoperative pembrolizumab combinations."
  ]
}),

  // ---- HER2 / HR+ breast ----
  t({ id: "destiny-breast03", technologies: ["adc", "topoisomerase-inhibitors"], name: "DESTINY-Breast03", nct: "NCT03529110", phase: "3", status: "positive", yearReported: 2021, sponsor: "Daiichi Sankyo / AstraZeneca",
    setting: "HER2+ metastatic breast cancer after trastuzumab and taxane: T-DXd vs T-DM1",
    tldr: "The head-to-head ADC trial where Enhertu beat Kadcyla by a wide margin, showing that payload and bystander effect matter.",
    summary: "DESTINY-Breast03, trial NCT03529110 sponsored by Daiichi Sankyo and AstraZeneca and reported in 2021, was the head-to-head antibody-drug conjugate trial in which trastuzumab deruxtecan beat trastuzumab emtansine by a wide margin in HER2-positive metastatic breast cancer after trastuzumab and a taxane, showing that payload and bystander effect matter. It randomised 524 patients, met its primary progression-free survival endpoint by blinded review with a very large effect and a much higher response rate, and showed an overall survival benefit, redefining second-line HER2-positive therapy and validating the DXd platform. OnCo links it to HER2-positive breast cancer, both drugs, Ian E. Krop, Javier Cortés, Sara A. Hurvitz, Sung-Bae Kim, Vall d'Hebron, the ADC roadmap and the DESTINY-Breast03 and KATHERINE papers. Whether T-DM1 retains any role after this result is the open question.",
    result: "At longer follow-up, median overall survival was 52.6 months with trastuzumab deruxtecan versus 42.7 with trastuzumab emtansine (HR 0.73). The investigator-assessed progression-free survival HR was 0.30.",
    drugs: ["trastuzumab-deruxtecan", "trastuzumab-emtansine"], cancers: ["breast-her2-positive"], links: [ct("NCT03529110")], people: ["ian-krop", "javier-cortes", "sara-hurvitz", "kim-sung-bae"] }),
  t({
    notes:["The original paper’s hormone receptor-negative efficacy table uses 40 versus 18 patients, while 63 were classified hormone receptor-negative at randomisation. For primary and key secondary intention-to-treat analyses, status came from the interactive response system at randomisation, including mis-stratified patients; other analyses used electronic data corrected for mis-stratification. Preserve the endpoint-specific denominator.",
"The original 2022 report gives overall-population progression-free survival of 9.9 versus 5.1 months, hazard ratio 0.50, and overall survival of 23.4 versus 16.8 months, hazard ratio 0.64. The primary endpoint was progression-free survival in the hormone receptor-positive cohort; the hormone receptor-negative analyses were exploratory, not a separately powered trial. Keep these original overall-population results distinct from subgroup estimates and later follow-up. They do not answer a postoperative question or compare T-DXd directly with another ADC."
], keyPapers: ["paper-destiny-breast04-pro-2025", "paper-destiny-breast04-asian-subgroup-yamashita-2024"], asOf:"2026-12-18", id: "destiny-breast04", technologies: ["adc", "topoisomerase-inhibitors"], name: "DESTINY-Breast04", nct: "NCT03734029", phase: "3", status: "positive", yearReported: 2022, sponsor: "Daiichi Sankyo / AstraZeneca",
    setting: "HER2-low metastatic breast cancer after chemotherapy: T-DXd vs chemotherapy",
    tldr: "DESTINY-Breast04 compared trastuzumab deruxtecan with chemotherapy in previously treated HER2-low metastatic breast cancer. Its results concern the enrolled score categories and clinical setting.",
    summary: "DESTINY-Breast04 (NCT03734029) randomised 557 patients with HER2-low metastatic breast cancer after one or two prior lines of chemotherapy: 494 were hormone receptor-positive and 63 hormone receptor-negative at randomisation. HER2-low meant IHC 1+ or IHC 2+/ISH-negative. The primary endpoint was progression-free survival in the hormone receptor-positive cohort; key secondary endpoints included overall-population progression-free survival and overall survival. The 2022 report showed longer progression-free and overall survival with trastuzumab deruxtecan.\n\nThe study did not randomize IHC 0 tumours and does not establish a universal HER2-expression floor, biological category or eligibility for everyone with HER2-negative disease. Exploratory hormone receptor-negative analyses use their specified efficacy populations, distinct from the randomised stratification count. The later Nature Medicine report and current drug label are separate dated sources, not interchangeable versions of the original result.",
    result: "At 32 months of median follow-up, overall survival was 22.9 versus 16.8 months across all patients (hazard ratio 0.69, 95% CI 0.55 to 0.86).",
    drugs: ["trastuzumab-deruxtecan"], cancers: ["breast-hr-positive", "tnbc", "her2-low-metastatic-breast-cancer", "tnbc-metastatic"], terms: ["her2-low"], links: [{"label":"ClinicalTrials.gov NCT03734029","url":"https://clinicaltrials.gov/study/NCT03734029"},{"label":"DESTINY-Breast04 long-term survival (Nature Medicine 2025)","url":"https://doi.org/10.1038/s41591-025-03981-4"},{"label":"NICE TA1197 (7 October 2026): recommended","url":"https://www.nice.org.uk/guidance/ta1197"},{"label":"NICE TA992 (29 July 2024): not recommended, replaced by TA1197","url":"https://www.nice.org.uk/guidance/ta992"},{"label":"Original 2022 report: methods, Table 2 and analysis-population footnotes","url":"https://pmc.ncbi.nlm.nih.gov/articles/PMC10561652/"},{"label":"Original publication identity","url":"https://pubmed.ncbi.nlm.nih.gov/35665782/"},{"label":"Later 32-month-follow-up report","url":"https://pubmed.ncbi.nlm.nih.gov/41062831/"},{"label":"Current U.S. ENHERTU indication and study context","url":"https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7e67e73e-ddf4-4e4d-8b50-09d7514910b6"}], people: ["shanu-modi"] }),
  t({
    notes:["The current U.S. ENHERTU label has a specified HR-positive low/ultralow indication after progression on endocrine therapy in the metastatic setting. Do not turn that into an ultralow indication for hormone receptor-negative disease or infer a universal cutoff for other ADCs."], asOf:"2026-11-09", id: "destiny-breast06", technologies: ["adc", "topoisomerase-inhibitors"], name: "DESTINY-Breast06", nct: "NCT04494425", phase: "3", status: "positive", yearReported: 2024, sponsor: "Daiichi Sankyo / AstraZeneca",
    setting: "HR+ HER2-low/ultralow breast cancer after endocrine therapy, chemotherapy-naive: T-DXd vs chemotherapy",
    tldr: "DESTINY-Breast06 compared trastuzumab deruxtecan with chemotherapy after endocrine therapy in hormone receptor-positive metastatic breast cancer without prior chemotherapy for metastatic disease.",
    summary: "DESTINY-Breast06 (NCT04494425), reported in 2024, randomised 866 patients with hormone receptor-positive metastatic breast cancer after endocrine-based therapy and no prior chemotherapy for metastatic disease. Of these, 713 had HER2-low and 153 HER2-ultralow disease. The primary endpoint was blinded-central-review progression-free survival in HER2-low disease; the ultralow analysis was exploratory.\n\nIn the primary HER2-low population, median progression-free survival was 13.2 versus 8.1 months, hazard ratio 0.62 with 95 percent confidence interval 0.52 to 0.75. Overall survival was immature in the original report. The trial did not establish an ultralow treatment effect in TNBC or test every HER2 expression category. Prior chemotherapy in a non-metastatic setting is not the same as prior metastatic chemotherapy. Current drug-label eligibility is a separate product-specific question.",
    result: "PFS HR 0.62.",
    drugs: ["trastuzumab-deruxtecan"], cancers: ["breast-hr-positive", "her2-low-metastatic-breast-cancer", "hr-positive-metastatic-post-cdk46"], terms: ["her2-low"], links: [{"label":"ClinicalTrials.gov NCT04494425","url":"https://clinicaltrials.gov/study/NCT04494425"},{"label":"Original 2024 report","url":"https://pubmed.ncbi.nlm.nih.gov/39282896/"},{"label":"Current U.S. ENHERTU indication and regulatory study analysis","url":"https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7e67e73e-ddf4-4e4d-8b50-09d7514910b6"}], keyPapers: ["paper-destiny-breast06-nejm-2024"], people: ["giuseppe-curigliano"] }),
  t({ id: "destiny-breast09", technologies: ["adc", "topoisomerase-inhibitors"], name: "DESTINY-Breast09", nct: "NCT04784715", phase: "3", status: "positive", yearReported: 2025, sponsor: "Daiichi Sankyo / AstraZeneca",
    setting: "First-line HER2+ metastatic breast cancer: T-DXd + pertuzumab vs THP",
    tldr: "Showed Enhertu plus pertuzumab beats the decade-old first-line standard for HER2-positive metastatic breast cancer.",
    summary: "DESTINY-Breast09, trial NCT04784715 sponsored by Daiichi Sankyo and AstraZeneca and reported in 2025, showed that trastuzumab deruxtecan plus pertuzumab beats the decade-old first-line standard of a taxane, trastuzumab and pertuzumab for HER2-positive metastatic breast cancer. It randomised 1,157 patients across three arms, met its primary progression-free survival endpoint by blinded review for the combination against THP with a large effect and a higher response rate, with overall survival immature but trending favourably, while the trastuzumab deruxtecan monotherapy arm remained blinded. OnCo links it to HER2-positive breast cancer, trastuzumab deruxtecan, pertuzumab, Cristina Saura, Javier Cortés, Sara M. Tolaney and Vall d'Hebron. It replaces the CLEOPATRA-era regimen, and whether the ADC alone would do as well as the combination is the question the blinded arm will answer.",
    result: "PFS HR 0.56.",
    drugs: ["trastuzumab-deruxtecan"], cancers: ["breast-her2-positive"], links: [ct("NCT04784715")], people: ["cristina-saura", "javier-cortes", "sara-tolaney"] }),
  t({ id: "destiny-breast11", technologies: ["adc", "topoisomerase-inhibitors"], name: "DESTINY-Breast11", nct: "NCT05113251", phase: "3", status: "positive", yearReported: 2025, sponsor: "Daiichi Sankyo / AstraZeneca",
    setting: "Neoadjuvant high-risk HER2+ early breast cancer: T-DXd followed by THP vs ddAC-THP",
    tldr: "DESTINY-Breast11 brought Enhertu into pre-surgery treatment of HER2-positive breast cancer, replacing anthracyclines.",
    summary: "DESTINY-Breast11, trial NCT05113251 sponsored by Daiichi Sankyo and AstraZeneca and reported in 2025, brought trastuzumab deruxtecan into pre-surgery treatment of high-risk HER2-positive early breast cancer, replacing anthracyclines. It randomised 927 patients to trastuzumab deruxtecan followed by a taxane, trastuzumab and pertuzumab, or dose-dense anthracycline chemotherapy followed by the same, met its primary pathologic complete response endpoint with a better tolerated regimen, and led to FDA approval in the second quarter of 2026 alongside DESTINY-Breast05, while the trastuzumab deruxtecan monotherapy arm was stopped early for lower efficacy and event-free survival remains immature. Whether a higher pathologic complete response rate converts into fewer recurrences is the open question.",
    result: "pCR 67.3% vs 56.3%.",
    drugs: ["trastuzumab-deruxtecan"], cancers: ["breast-her2-positive", "her2-positive-early-breast-cancer"], terms: ["pcr"], links: [ct("NCT05113251")] }),
  t({ id: "natalee", technologies: ["cdk46-inhibitor"], name: "NATALEE", nct: "NCT03701334", phase: "3", status: "positive", yearReported: 2023, sponsor: "Novartis",
    setting: "Adjuvant ribociclib 3 years + endocrine therapy in stage II-III HR+/HER2- breast cancer",
    tldr: "Extended CDK4/6 inhibitors to a broad group of early hormone-positive breast cancer patients, including node-negative.",
    summary: "NATALEE, trial NCT03701334 sponsored by Novartis and published in the New England Journal of Medicine in 2024, extended adjuvant CDK4/6 inhibitors to a broad group of stage II to III HR-positive, HER2-negative early breast cancer patients, including those with node-negative disease. It randomised 5,101 patients to three years of ribociclib plus a non-steroidal aromatase inhibitor or the aromatase inhibitor alone, met its primary invasive disease-free survival endpoint at three years with the benefit growing at four years, and led to approval in September 2024. At six years the difference in invasive disease-free survival was 5.3 percentage points. The overall survival analysis was descriptive, with a nominal one-sided p value of 0.019. OnCo links it to HR-positive breast cancer, ribociclib, Gabriel N. Hortobagyi, Dennis J. Slamon, the bottleneck of dormant cells and the monarchE and NATALEE papers. Whether three years of a costly drug is justified in lower-risk patients is the open question.",
    result: "At six years, adding ribociclib improved invasive disease-free survival by 5.3 percentage points (HR 0.741). Overall survival was 2.1 percentage points higher (HR 0.809) in a prespecified descriptive analysis.",
    drugs: ["ribociclib"], cancers: ["breast-hr-positive", "hr-positive-early-high-risk"], links: [ct("NCT03701334")], people: ["gabriel-hortobagyi", "dennis-slamon"] }),
  t({ id: "monarche", technologies: ["cdk46-inhibitor"], name: "monarchE", nct: "NCT03155997", phase: "3", status: "positive", yearReported: 2020, sponsor: "Eli Lilly",
    setting: "Adjuvant abemaciclib 2 years + endocrine therapy in high-risk node-positive HR+/HER2- breast cancer",
    tldr: "The first CDK4/6 inhibitor to reduce recurrence after surgery in high-risk hormone-positive breast cancer.",
    summary: "monarchE, trial NCT03155997 sponsored by Eli Lilly and reported in 2020, produced the first CDK4/6 inhibitor to reduce recurrence after surgery in high-risk, node-positive HR-positive, HER2-negative early breast cancer. It randomised 5,637 patients to two years of abemaciclib plus endocrine therapy or endocrine therapy alone, met its primary invasive disease-free survival endpoint at two years with the benefit widening at five years in a carry-over effect, and improved distant relapse-free survival. At a median follow-up of 76.2 months, the overall survival benefit met the prespecified significance threshold (HR 0.842, 95% CI 0.722 to 0.981). OnCo links it to HR-positive breast cancer, abemaciclib, Stephen Johnston, Nadia Harbeck, Miguel Martín, the lymph node status term, the idea of using residual disease tests to decide who needs ten years of hormone therapy and the monarchE and NATALEE papers.",
    result: "At seven years, invasive disease-free survival was 77.4% with abemaciclib plus endocrine therapy versus 70.9% with endocrine therapy alone (HR 0.734). Overall survival was 86.8% versus 85.0% (HR 0.842).",
    drugs: ["abemaciclib"], cancers: ["breast-hr-positive", "hr-positive-early-high-risk"], links: [ct("NCT03155997")], people: ["stephen-johnston", "nadia-harbeck", "miguel-martin"] }),
  t({ id: "veritac-2", technologies: ["endocrine-therapy", "protac-degrader"], name: "VERITAC-2", nct: "NCT05654623", phase: "3", status: "mixed", yearReported: 2025, sponsor: "Arvinas / Pfizer",
    setting: "ER+/HER2- advanced breast cancer after CDK4/6 and endocrine therapy: vepdegestrant vs fulvestrant",
    tldr: "The trial that got the first PROTAC approved, with benefit only in tumours with ESR1 mutations.",
    summary: "VERITAC-2, trial NCT05654623 sponsored by Arvinas and Pfizer and reported in 2025, is the trial that got the first PROTAC, vepdegestrant, approved, with benefit only in tumours carrying ESR1 mutations. It randomised 624 patients with ER-positive, HER2-negative advanced breast cancer after a CDK4/6 inhibitor and endocrine therapy to vepdegestrant or fulvestrant, met its primary progression-free survival endpoint in the ESR1-mutant population and not in the overall population, and led to approval in the second quarter of 2026 for ESR1-mutant disease. OnCo links it to HR-positive breast cancer, the oestrogen receptor as a target, vepdegestrant, fulvestrant and the first PROTAC paper, and it mirrors EMERALD with elacestrant, so two oral ER-degrading agents now show the same pattern. Whether degrading the receptor offers anything over the oral SERDs is the open question.",
    result: "PFS HR 0.57 in ESR1-mutant; ITT not significant.",
    drugs: ["vepdegestrant"], cancers: ["breast-hr-positive"], targets: ["estrogen-receptor"], links: [ct("NCT05654623")], keyPapers: ["paper-protac-concept-sakamoto-pnas-2001"] }),

  // ---- Lung ----
  t({ id: "adaura", technologies: ["kinase-inhibitors"], name: "ADAURA", nct: "NCT02511106", phase: "3", status: "positive", yearReported: 2020, sponsor: "AstraZeneca",
    setting: "Adjuvant osimertinib 3 years after resection of stage IB-IIIA EGFR-mutant NSCLC",
    tldr: "People who took osimertinib after surgery for lung cancer with an EGFR mutation lived longer than those who took placebo.",
    summary: "ADAURA, trial NCT02511106 sponsored by AstraZeneca and reported in 2020 with survival results in 2023, showed that three years of osimertinib after resection of stage IB to IIIA EGFR-mutant non-small-cell lung cancer improves overall survival. It randomised 682 patients to osimertinib or placebo, met its primary disease-free survival endpoint in stage II to IIIA disease and showed an overall survival benefit at five years. In the exploratory eight-year update, 79% of the osimertinib group and 64% of the placebo group were alive across stages IB to IIIA. OnCo links it to non-small-cell lung cancer, EGFR as a target, osimertinib, Roy S. Herbst, Yi-Long Wu, ALINA, the Chinese Thoracic Oncology Group, Guangdong Provincial People's Hospital, the FLAURA and ADAURA papers and terms on data maturity and EGFR mutation subtypes. Whether three years is the right duration is the open question.",
    result: "In stages IB to IIIA, four-year disease-free survival was 73% with osimertinib versus 38% with placebo (HR 0.27). In an exploratory update, eight-year overall survival was 79% versus 64% (HR 0.52).",
    drugs: ["osimertinib"], cancers: ["nsclc", "egfr-mutant-nsclc", "resectable-nsclc"], targets: ["egfr"], links: [ct("NCT02511106")], people: ["roy-herbst", "wu-yi-long"], keyPapers: ["paper-flaura-nejm-2018", "paper-adaura-8-year-os-jto-2026", "paper-herbst-adaura-updated-dfs-jco-2023"] }),
  t({ id: "flaura2", technologies: ["kinase-inhibitors"], name: "FLAURA2", nct: "NCT04035486", phase: "3", status: "positive", yearReported: 2023, sponsor: "AstraZeneca",
    setting: "First-line EGFR-mutant NSCLC: osimertinib + chemotherapy vs osimertinib",
    tldr: "Adding chemotherapy to osimertinib extended both progression-free and, in 2025, overall survival.",
    summary: "FLAURA2, trial NCT04035486 sponsored by AstraZeneca and published in the New England Journal of Medicine in 2023, showed that adding platinum chemotherapy to first-line osimertinib in EGFR-mutant non-small-cell lung cancer extends progression-free survival and, in 2025, overall survival. It randomised 557 patients to osimertinib with or without chemotherapy and met its primary investigator-assessed progression-free survival endpoint, with the survival benefit reported later. OnCo links it to non-small-cell lung cancer, osimertinib, Suresh S. Ramalingam, Pasi A. Jänne, Guangdong Provincial People's Hospital, FURLONG, the bottleneck of acquired resistance, the idea of alternating schedules and the FLAURA and MARIPOSA papers. The two regimens have never been compared directly, and which patients need intensification is the open question.",
    result: "PFS HR 0.62; OS HR 0.77.",
    drugs: ["osimertinib"], cancers: ["nsclc", "egfr-mutant-nsclc"], links: [ct("NCT04035486")], people: ["suresh-ramalingam", "pasi-janne"], keyPapers: ["paper-flaura-nejm-2018", "paper-mariposa-nejm-2024", "paper-flaura2-long-term-safety-lung-cancer-2026"] }),
  t({ id: "mariposa", technologies: ["bispecific-antibody"], name: "MARIPOSA", nct: "NCT04487080", phase: "3", status: "positive", yearReported: 2023, sponsor: "Johnson & Johnson",
    setting: "First-line EGFR-mutant NSCLC: amivantamab + lazertinib vs osimertinib",
    tldr: "The first regimen to beat osimertinib in EGFR-mutant lung cancer on overall survival: 60 against 51 percent alive at three years.",
    summary: "MARIPOSA, trial NCT04487080 sponsored by Johnson & Johnson and published in the New England Journal of Medicine in 2024, produced the first regimen to beat osimertinib in first-line EGFR-mutant non-small-cell lung cancer, with overall survival hazard ratio 0.75 and 3-year survival of 60 against 51 percent (NEJM 2025; the median was not reached with the combination). It randomised 1,074 patients to amivantamab plus lazertinib or osimertinib, met its primary progression-free survival endpoint by blinded review and showed an overall survival benefit in 2025, at the cost of venous thromboembolism needing prophylaxis and skin toxicity needing management. Whether the survival gain justifies the added toxicity for every patient is the open question.",
    result: "PFS HR 0.70; OS HR 0.75.",
    drugs: ["amivantamab"], cancers: ["nsclc", "egfr-mutant-nsclc"], targets: ["egfr", "met"], links: [ct("NCT04487080"), { label: "Overall survival with amivantamab-lazertinib in EGFR-mutated advanced NSCLC (NEJM 2025)", url: "https://doi.org/10.1056/NEJMoa2503001" }], people: ["lee-dae-ho", "cho-byoung-chul"], keyPapers: ["paper-flaura-nejm-2018", "paper-mariposa-nejm-2024"] }),
  t({ id: "tropion-lung01", technologies: ["adc", "topoisomerase-inhibitors"], name: "TROPION-Lung01", nct: "NCT04656652", phase: "3", status: "mixed", yearReported: 2023, sponsor: "AstraZeneca / Daiichi Sankyo",
    setting: "Previously treated advanced NSCLC: Dato-DXd vs docetaxel",
    tldr: "A TROP2 ADC helped in non-squamous lung cancer but not squamous, and the overall survival result fell short.",
    summary: "TROPION-Lung01, trial NCT04656652 sponsored by AstraZeneca and Daiichi Sankyo and reported in 2023, found that the TROP2 antibody-drug conjugate datopotamab deruxtecan helped in previously treated non-squamous non-small-cell lung cancer but not in squamous disease, and that the overall survival result fell short. It randomised 604 patients to datopotamab deruxtecan or docetaxel, met its primary progression-free survival endpoint with a modest effect driven by the non-squamous subgroup, while overall survival, also a primary endpoint, was not significantly different. It led to a narrowed EGFR-mutant approval based on TROPION-Lung05 rather than an all-comers indication, and whether TROP2 ADCs have a place in lung cancer without a driver mutation is the open question.",
    result: "PFS HR 0.75; OS HR 0.94.",
    drugs: ["datopotamab-deruxtecan"], cancers: ["nsclc", "pdl1-high-nsclc"], keyPapers: ["paper-tropion-lung01"], links: [ct("NCT04656652")], people: ["benjamin-besse"] }),
  t({ id: "codebreak-300", technologies: ["kras-inhibitors"], name: "CodeBreaK 300", nct: "NCT05198934", phase: "3", status: "positive", yearReported: 2023, sponsor: "Amgen",
    setting: "KRAS G12C colorectal cancer, previously treated: sotorasib + panitumumab vs standard of care",
    tldr: "CodeBreaK 300 showed that a KRAS drug needs an EGFR antibody partner to work in colorectal cancer.",
    summary: "CodeBreaK 300, trial NCT05198934 sponsored by Amgen and published in the New England Journal of Medicine in 2023, showed that a KRAS G12C inhibitor needs an EGFR antibody partner to work in colorectal cancer. It randomised 160 patients with previously treated KRAS G12C colorectal cancer to sotorasib at two doses with panitumumab or standard trifluridine-tipiracil or regorafenib, met its primary progression-free survival endpoint for the 960 mg dose with responses in about a quarter against none, and led to approval in January 2025. OnCo links it to colorectal cancer, KRAS and EGFR as targets, sotorasib, panitumumab, the pairing of a KRAS G12C inhibitor with an anti-EGFR antibody and the CodeBreaK 200 and 300 papers. Whether the combination can move into first-line treatment is the open question.",
    result: "PFS HR 0.49.",
    drugs: ["sotorasib"], cancers: ["colorectal", "kras-g12c-colorectal"], targets: ["kras", "egfr"], links: [ct("NCT05198934")], keyPapers: ["paper-codebreak-300-nejm-2023"] }),
  t({ id: "dellphi-304", technologies: ["t-cell-engager"], name: "DeLLphi-304", aka: ["dellphi-304"], nct: "NCT05740566", phase: "3", status: "positive", yearReported: 2025, sponsor: "Amgen",
    setting: "Second-line small-cell lung cancer: tarlatamab vs chemotherapy",
    tldr: "DeLLphi-304 showed that tarlatamab, a T-cell engager, improved survival over chemotherapy in a common solid tumour, small-cell lung cancer that had come back after platinum chemotherapy.",
    summary: "DeLLphi-304, trial NCT05740566 sponsored by Amgen and presented at the ASCO 2025 plenary and in the New England Journal of Medicine, was a phase 3 trial in which a T-cell engager improved survival in a common solid tumour, second-line small-cell lung cancer. It randomised 509 patients to the DLL3 engager tarlatamab or chemotherapy with topotecan, lurbinectedin or amrubicin, met its primary overall survival endpoint with a large effect, and improved progression-free survival and response rate. OnCo links it to small-cell lung cancer, DLL3 as a target, tarlatamab, topotecan, Luis Paz-Ares, Charles M. Rudin and the DeLLphi-301 paper, and it confirms the single-arm DeLLphi-301 result that supported accelerated approval. DeLLphi-305 separately reported a survival benefit with tarlatamab plus durvalumab as first-line maintenance after durvalumab-based induction.",
    result: "With extended follow-up, median overall survival was 13.6 months with tarlatamab and 8.4 months with chemotherapy.",
    drugs: ["tarlatamab", "amrubicin"], cancers: ["sclc", "extensive-stage-sclc"], targets: ["dll3"], companies: ["amgen"], links: [ct("NCT05740566"), { label: "DeLLphi-305 maintenance trial", url: "https://pubmed.ncbi.nlm.nih.gov/42929702/" }], people: ["luis-paz-ares", "charles-rudin"], keyPapers: ["paper-dellphi-304-ann-oncol-2026-update", "paper-tarlatamab-sclc-n-engl-j-med-2025", "paper-dellphi-301-nejm-2023"] }),

  // ---- Melanoma / IO ----
  t({ id: "checkmate-067", technologies: ["checkpoint-inhibitor"], name: "CheckMate 067", nct: "NCT01844505", phase: "3", status: "positive", yearReported: 2015, sponsor: "BMS",
    setting: "Untreated advanced melanoma: nivolumab + ipilimumab vs nivolumab vs ipilimumab",
    tldr: "The trial with the longest immunotherapy follow-up: 43% of patients on the combination were alive at 10 years, and 52% had not died of melanoma.",
    summary: "CheckMate 067, trial NCT01844505 sponsored by Bristol Myers Squibb and reported in 2015 with ten-year results in the New England Journal of Medicine, is the trial with the longest immunotherapy follow-up: at ten years 43% of patients on nivolumab plus ipilimumab for untreated advanced melanoma were alive (37% on nivolumab alone and 19% on ipilimumab alone), and melanoma-specific survival was 52%, 44% and 23%. The trial was not designed to compare the two nivolumab groups with each other. It randomised 945 patients to the combination, nivolumab alone or ipilimumab alone, met its co-primary progression-free survival endpoint, and established that immunotherapy can produce durable cures. Who needs the ipilimumab component and its toxicity remains the open question.",
    result: "10-year OS 43% vs 37% vs 19%.",
    drugs: ["nivolumab", "ipilimumab"], cancers: ["melanoma", "advanced-melanoma"], links: [ct("NCT01844505")], people: ["dirk-schadendorf", "jedd-wolchok", "paolo-ascierto", "michael-postow", "f-stephen-hodi", "james-larkin"], keyPapers: ["paper-checkmate-067-10-year-nejm-2025"] }),
  t({ id: "interpath-001", name: "INTerpath-001 (V940-001)", nct: "NCT05933577", phase: "3", status: "positive", yearReported: 2026, sponsor: "Moderna / Merck",
    setting: "Adjuvant resected stage IIB-IV melanoma: intismeran autogene + pembrolizumab vs pembrolizumab",
    tldr: "INTerpath-001 was the first positive phase 3 trial of a personalised cancer vaccine, announced 19 August 2026.",
    summary: "INTerpath-001, also V940-001, trial NCT05933577 sponsored by Moderna and Merck and announced on 19 August 2026, was the first positive phase 3 trial of a personalised cancer vaccine, testing intismeran autogene plus pembrolizumab against pembrolizumab alone after resection of stage IIB to IV melanoma. It randomised 1,137 patients (757 to intismeran, 380 to placebo) and met its primary recurrence-free survival endpoint and its key secondary distant metastasis-free survival endpoint. In the New England Journal of Medicine report of 11 November 2026 (median follow-up 24.6 months), recurrence-free survival at 24 months was 82.2% against 70.0% (two-sided P<0.001); the curves did not separate in the first 6 months (hazard ratio 0.99, 95% CI 0.66 to 1.49) and the hazard ratio after 6 months was 0.42 (0.30 to 0.58). Distant metastasis-free survival at 24 months was 88.5% against 80.2% (P = 0.002). Grade 3 or higher adverse events occurred in 23.6% against 20.3%, and eight patients (1.1%) in the intismeran group died from an adverse event, five of them before intismeran was given. The vaccine is not approved: no US label was found on 17 November 2026. Sister trials run in lung, kidney, bladder and skin squamous cancers. It confirms the phase 2b KEYNOTE-942 signal, and whether the effect size justifies bespoke manufacturing for every patient is the open question.",
    result: "24-month RFS 82.2% vs 70.0% (P<0.001; HR 0.99 before 6 months, 0.42 after); 24-month DMFS 88.5% vs 80.2% (P = 0.002).",
    drugs: ["intismeran-autogene", "pembrolizumab"], cancers: ["melanoma", "stage-iii-melanoma", "stage-ii-melanoma"], technologies: ["neoantigen-mrna-vaccine"],
    links: [ct("NCT05933577"), { label: "Merck press release", url: "https://www.merck.com/news/merck-and-moderna-announce-phase-3-interpath-001-trial-of-intismeran-autogene-plus-keytruda-met-endpoints-of-recurrence-free-survival-rfs-and-distant-metastasis-free-survival-dmfs-in-patient/" }], people: ["jeffrey-weber"] }),

  // ---- Urothelial / GU ----
  t({ id: "ev-302", technologies: ["adc"], name: "EV-302 / KEYNOTE-A39", aka: ["EV-302", "KEYNOTE-A39"], nct: "NCT04223856", phase: "3", status: "positive", yearReported: 2023, sponsor: "Astellas / Pfizer / Merck",
    setting: "First-line advanced urothelial cancer: enfortumab vedotin + pembrolizumab vs platinum chemotherapy",
    tldr: "People with advanced bladder cancer lived longer with enfortumab vedotin plus pembrolizumab than with platinum chemotherapy.",
    summary: "EV-302, also KEYNOTE-A39, trial NCT04223856 sponsored by Astellas, Pfizer and Merck, compared two first-line treatments for advanced urothelial cancer. It randomised 886 patients to enfortumab vedotin plus pembrolizumab or platinum with gemcitabine, and met both primary endpoints of progression-free and overall survival. In the 2025 update, median survival was 33.8 months with the combination and 15.9 months with chemotherapy. Half the patients in each group lived longer than its median. It is the template for ADC plus immunotherapy combinations now copied in breast and lung cancer, and how far that template travels is the open question.",
    result: "In the 2025 update, median overall survival was 33.8 months with enfortumab vedotin plus pembrolizumab versus 15.9 with chemotherapy (HR 0.51). Median progression-free survival was 12.5 versus 6.3 months (HR 0.48).",
    drugs: ["enfortumab-vedotin", "pembrolizumab"], cancers: ["urothelial", "muscle-invasive-bladder-cancer"], targets: ["nectin4"], links: [ct("NCT04223856")], people: ["thomas-powles", "jonathan-rosenberg", "lee-jae-lyun"] }),
  t({ id: "imvigor011", name: "IMvigor011", nct: "NCT04660344", phase: "3", status: "positive", yearReported: 2025, sponsor: "Roche",
    setting: "Muscle-invasive bladder cancer after cystectomy, ctDNA-positive (Signatera): atezolizumab vs placebo",
    tldr: "The first trial to use a blood test for leftover cancer to decide who gets immunotherapy, and it worked.",
    summary: "IMvigor011, trial NCT04660344 sponsored by Roche and reported in 2025, was the first trial to use a blood test for leftover cancer to decide who gets immunotherapy, and it worked. It enrolled 761 patients after cystectomy for muscle-invasive bladder cancer, randomised those who were circulating tumour DNA-positive by Signatera to atezolizumab or placebo, met its primary disease-free survival endpoint and improved overall survival, while persistently ctDNA-negative patients had excellent outcomes without treatment, leading to FDA approval in the second quarter of 2026 as the first ctDNA-guided indication. Whether the approach transfers to other cancers is the open question.",
    result: "DFS HR 0.64; OS HR 0.59 in ctDNA+.",
    drugs: ["atezolizumab", "signatera"], cancers: ["urothelial"], technologies: ["mrd-testing"], terms: ["mrd", "ctdna"], links: [ct("NCT04660344")], people: ["thomas-powles"] }),
  t({ id: "vision", name: "VISION", nct: "NCT03511664", phase: "3", status: "positive", yearReported: 2021, sponsor: "Novartis",
    setting: "PSMA+ metastatic castration-resistant prostate cancer after ARPI and taxane: 177Lu-PSMA-617 + SOC vs SOC",
    tldr: "VISION was the trial that established radioligand therapy in prostate cancer.",
    summary: "VISION, trial NCT03511664 sponsored by Novartis and published in the New England Journal of Medicine in 2021, was the trial that established radioligand therapy in prostate cancer. It randomised 831 men with PSMA-positive metastatic castration-resistant prostate cancer after an androgen receptor pathway inhibitor and a taxane to 177Lu-PSMA-617 plus standard care or standard care alone, selected by PSMA PET, and met both primary endpoints of overall and radiographic progression-free survival. Whether radioligand therapy should now be given before chemotherapy or even at diagnosis, as PSMAfore and PSMAddition test, is the open question.",
    result: "OS HR 0.62.",
    drugs: ["pluvicto"], cancers: ["prostate", "prostate-mcrpc"], targets: ["psma"], technologies: ["radioligand-therapy", "psma-pet"], links: [ct("NCT03511664")], people: ["oliver-sartor", "ken-herrmann", "michael-morris"] }),
  t({ id: "psmafore", technologies: ["radioligand-therapy"], name: "PSMAfore", nct: "NCT04689828", phase: "3", status: "positive", yearReported: 2023, sponsor: "Novartis",
    setting: "PSMA+ mCRPC after one ARPI, taxane-naive: 177Lu-PSMA-617 vs ARPI switch",
    tldr: "PSMAfore moved Pluvicto before chemotherapy in prostate cancer.",
    summary: "PSMAfore, trial NCT04689828 sponsored by Novartis and published in the Lancet in 2024, moved Pluvicto, or 177Lu-PSMA-617, before chemotherapy in PSMA-positive metastatic castration-resistant prostate cancer after one androgen receptor pathway inhibitor. It randomised 468 taxane-naive men to the radioligand or a switch of androgen receptor pathway inhibitor, met its primary radiographic progression-free survival endpoint with a large effect, and overall survival was confounded by crossover of most control patients, with crossover-adjusted analyses favouring the radioligand; approval in the pre-chemotherapy setting followed in 2025. Whether earlier use improves survival, not just progression, is the open question.",
    result: "In a post hoc update, radiographic progression-free survival was longer with 177Lu-PSMA-617 than with a change of hormone treatment (HR 0.49). Overall survival did not differ significantly by assigned treatment (HR 0.91). Many patients switched to 177Lu-PSMA-617.",
    drugs: ["pluvicto"], cancers: ["prostate", "prostate-mcrpc"], links: [ct("NCT04689828")], people: ["oliver-sartor", "michael-morris"] }),

  // ---- Early detection / MRD ----
  t({ id: "nhs-galleri", name: "NHS-Galleri", aka: ["NHS-Galleri trial"], nct: "NCT05611632", phase: "3", status: "active", yearReported: 2026,
    sponsor: "GRAIL, Inc. (lead sponsor on the registry) with NHS England and the Cancer Research UK Cancer Prevention Trials Unit at Queen Mary University of London",
    setting: "142,250 asymptomatic adults aged 50 to 77 in England, randomised 1:1 to three annual rounds of the Galleri multi-cancer early detection blood test added to usual NHS care, or to blood draws stored without results",
    tldr: "The largest cancer screening trial ever run, testing whether a multi-cancer blood test reduces late-stage diagnoses; it reports that it did not, and its test-performance paper appeared in Nature Medicine on 22 September 2026.",
    summary: "NHS-Galleri (ISRCTN91431511; ClinicalTrials.gov NCT05611632) randomised 142,250 people aged 50 to 77 in England 1:1 to GRAIL's Galleri multi-cancer early detection (MCED) test added to usual NHS care, or to control, with three annual screening rounds; positive results were referred to NHS standard-of-care diagnostic pathways informed by the predicted cancer signal origin. The primary endpoint was a reduction in the incidence of stage III/IV cancer diagnoses in the intervention arm versus control, tested first in 12 prespecified cancer types (lung, head and neck, colorectal, pancreas, myeloma or plasma cell neoplasm, liver or bile duct, stomach, oesophagus, anus, lymphoma, ovary and bladder).\n\nThe primary endpoint was published in the New England Journal of Medicine (Sasieni et al., 2026): with 71,122 participants randomised to blood testing and 71,128 to control, the incidence rate of stage III or IV cancer did not differ significantly (incidence rate ratio 1.03; 95% CI 0.92 to 1.14; P = 0.63), the incidence rate ratio for stage IV cancer after three rounds was 0.86 (0.74 to 1.00), and fewer than 1% had trial-related adverse events, none serious; the authors call for further follow-up. The test-performance paper in Nature Medicine (22 September 2026) gives, for the intervention arm, the following figures, for the intervention arm: positive results in 1.03, 0.80 and 0.90 percent of participants in rounds 1 to 3; 937 MCED-detected primary cancers in aggregate; cancer detection rates 0.60, 0.40 and 0.41 percent; positive predictive values 58.0, 50.4 and 45.8 percent; negative predictive values 98.98, 98.90 and 98.86 percent; specificity 99.50 to 99.60 percent; episode sensitivity 26.7 to 37.2 percent for all cancers and 47.6 to 63.4 percent for the 12 prespecified types.\n\nThe registry lists the trial as active, not recruiting, with 142,318 participants, primary completion on 12 June 2026 and study completion in January 2031 for longer follow-up including cancer-specific mortality. The data feed GRAIL's FDA premarket approval application and the advisory committee of 23 September 2026.",
    technologies: ["mced", "cfdna-methylation-testing", "methylation-profiling"], drugs: ["galleri"], companies: ["grail"], terms: ["stage-shift", "ppv", "screening"],
    cancers: ["lung-cancer", "head-and-neck", "colorectal", "pancreatic", "multiple-myeloma", "hcc", "cholangiocarcinoma", "gastric", "esophageal", "anal", "hodgkin-lymphoma", "non-hodgkin-lymphoma", "ovarian", "urothelial"],
    keyPapers: ["paper-nhs-galleri-primary-nejm-2026", "paper-nhs-galleri-performance-nat-med-2026", "paper-nhs-galleri-design-cancers-2022"],
    links: [{ label: "NEJM 2026: primary endpoint", url: "https://doi.org/10.1056/NEJMoa2505723" }, { label: "ISRCTN91431511", url: "https://www.isrctn.com/ISRCTN91431511" }, ct("NCT05611632"), { label: "Nature Medicine 2026: test performance across three rounds", url: "https://doi.org/10.1038/s41591-026-04652-8" }, { label: "NHS-Galleri", url: "https://www.nhs-galleri.org" }],
    people: ["peter-sasieni", "charles-swanton", "peter-johnson", "eric-klein", "deb-schrag"] }),
  t({ id: "pathfinder-2", name: "PATHFINDER 2", nct: "NCT05155605", phase: "observational", status: "active", yearReported: 2025, sponsor: "GRAIL",
    setting: "~35,000 adults ≥50 receiving Galleri alongside standard screening, single-arm",
    tldr: "PATHFINDER 2 is the US real-world study of the Galleri test that forms the core of its FDA submission.",
    summary: "PATHFINDER 2, trial NCT05155605 sponsored by GRAIL and reported in 2025, is the US real-world study of the Galleri multi-cancer blood test that forms the core of its FDA submission. It enrolled about 35,000 adults aged fifty or over who received Galleri alongside standard screening in a single-arm design, with 25,490 participants and one-year follow-up in the premarket approval application; a cancer signal was detected in about one percent, the positive predictive value was around sixty percent with very high specificity, and GRAIL reported at ESMO 2025 that adding the test found several times more cancers than standard screening alone. It improves on PATHFINDER 1, but the randomised NHS-Galleri trial did not meet its stage-shift endpoint, so whether detection translates into benefit is the open question.",
    technologies: ["mced", "cfdna-methylation-testing", "methylation-profiling"], drugs: ["galleri"], terms: ["ppv"], keyPapers: ["paper-pathfinder-2-nat-med-2026"], links: [ct("NCT05155605"), { label: "Nature Medicine 2026: PATHFINDER 2", url: "https://doi.org/10.1038/s41591-026-04618-w" }], people: ["eric-klein", "deb-schrag"] }),
  t({ id: "dynamic", name: "DYNAMIC", nct: "ACTRN12615000381583", phase: "2", status: "positive", yearReported: 2022, sponsor: "Walter and Eliza Hall Institute",
    setting: "Stage II colon cancer: ctDNA-guided adjuvant chemotherapy vs standard management",
    tldr: "Showed that a blood test can safely halve the number of colon cancer patients given chemotherapy after surgery.",
    summary: "DYNAMIC, registered as ACTRN12615000381583, sponsored by the Walter and Eliza Hall Institute and published in the New England Journal of Medicine in 2022, showed that a circulating tumour DNA blood test can safely halve the number of stage II colon cancer patients given chemotherapy after surgery. It randomised 455 patients to ctDNA-guided management or standard management, and chemotherapy use fell from 28 to 15 percent while two-year recurrence-free survival was non-inferior. DYNAMIC-III in stage III gave a more nuanced result, and whether escalating treatment in ctDNA-positive patients helps is the open question.",
    result: "Chemotherapy use 15% vs 28% with non-inferior RFS.",
    technologies: ["mrd-testing"], cancers: ["colorectal"], terms: ["mrd"], links: [{ label: "NEJM 2022", url: "https://www.nejm.org/doi/full/10.1056/NEJMoa2200075" }], people: ["jeanne-tie"] }),

{
    outcomes:[{"endpoint":"Progression-free survival from randomisation, overall 2024 report","primary":true,"unit":"months","arms":[{"name":"SBRT plus standard care","n":55,"value":7.2},{"name":"Standard care","n":51,"value":3.2}],"hr":0.53,"ci":[0.35,0.81],"p":"0.0035","source":"https://pubmed.ncbi.nlm.nih.gov/38104577/"},{"endpoint":"Progression-free survival, prespecified NSCLC subgroup","unit":"months","arms":[{"name":"SBRT plus standard care","n":31,"value":10},{"name":"Standard care","n":28,"value":2.2}],"hr":0.41,"ci":[0.22,0.75],"p":"0.0039","source":"https://pubmed.ncbi.nlm.nih.gov/38104577/"},{"endpoint":"Progression-free survival, prespecified breast subgroup","unit":"months","arms":[{"name":"SBRT plus standard care","n":24,"value":4.4,"note":"For this comparison the manuscript results give P = 0.20 and the published abstract gives P = 0.43."},{"name":"Standard care","n":23,"value":4.2}],"hr":0.78,"ci":[0.43,1.43],"p":"0.20","source":"https://pubmed.ncbi.nlm.nih.gov/38104577/"}],
  "id": "curb-oligoprogression",
  "kind": "trial",
  "name": "CURB: SBRT for oligoprogressive breast or non-small-cell lung cancer",
  "aka": [
    "CURB oligoprogression trial",
    "PROMISE-004"
  ],
  "nct": "NCT03808662",
  "phase": "2",
  "status": "mixed",
  "yearReported": 2024,
  "setting": "Metastatic breast cancer or NSCLC after at least first-line systemic treatment, with no more than five progressing lesions: SBRT plus standard care versus standard care",
  "sponsor": "Memorial Sloan Kettering Cancer Center",
  "started": "2019-01-16",
  "startedType": "actual",
  "enrolled": 106,
  "enrolledBasis": "randomised",
  "enrolledNote": "The 2024 primary report gives 106 randomised participants; the registry captured in November 2026 reports 107 actual enrollment. The reason for the source difference is not established here.",
  "tldr": "CURB tested added SBRT for limited progression during systemic treatment. Its lung and breast subgroup findings should not be combined into one rule for every metastatic cancer.",
  "summary": "The randomised phase 2 report compared standard care with or without SBRT in 106 participants, including 59 with NSCLC and 47 with breast cancer. Progression-free survival began at randomisation. The overall comparison favoured added SBRT; the prespecified lung subgroup showed a benefit and the breast estimate was imprecise and nonsignificant.\n\nThe captured registry lists active, not recruiting status and estimated 2027 completion. That administrative status is distinct from the published 2024 analysis or current availability at a site. It does not make the report a study in every oligoresidual or first-line limited-metastatic setting.",
  "result": "Overall progression-free survival hazard ratio 0.53; breast subgroup 0.78 with 95 percent confidence interval 0.43 to 1.43. The latter does not establish exactly zero effect.",
  "cancers": [
    "nsclc",
    "breast-cancer"
  ],
  "technologies": [
    "sbrt"
  ],
  "keyPapers": [
    "paper-curb-oligoprogression-lancet-2024"
  ],
  "links": [
    {
      "label": "ClinicalTrials.gov registry",
      "url": "https://clinicaltrials.gov/study/NCT03808662"
    },
    {
      "label": "Original randomised report",
      "url": "https://pubmed.ncbi.nlm.nih.gov/38104577/"
    }
  ],
  "asOf": "2026-11-09",
  "tags": [
    "education-audit",
    "local-treatment"
  ]
},
{
    outcomes:[{"endpoint":"Progression-free survival from randomisation, eligible 2026 analysis","primary":true,"unit":"months","arms":[{"name":"Systemic therapy plus ablation","value":19.5,"note":"The 2026 eligible analysis; confidence interval for the hazard ratio is 95 percent."},{"name":"Systemic therapy without ablation","value":23}],"hr":0.92,"ci":[0.57,1.47],"p":"0.42","source":"https://pubmed.ncbi.nlm.nih.gov/42842849/"}],
  "id": "nrg-br002",
  "kind": "trial",
  "name": "NRG-BR002: metastasis-directed ablation in limited metastatic breast cancer",
  "aka": [
    "NRG BR002"
  ],
  "nct": "NCT02364557",
  "phase": "2/3",
  "status": "negative",
  "yearReported": 2026,
  "setting": "Breast cancer with no more than four metastases, controlled primary and no progression on up to twelve months of first-line systemic therapy: standard care with or without metastasis-directed SBRT/surgery",
  "sponsor": "NRG Oncology",
  "started": "2014-12-24",
  "startedType": "actual",
  "enrolled": 129,
  "enrolledBasis": "registry",
  "tldr": "NRG-BR002 did not meet its progression endpoint for added metastasis-directed ablation in a selected breast-cancer population. The planned phase 3 portion did not proceed.",
  "summary": "The 2026 report analysed 125 eligible participants among 129 enrolled. Most had HR-positive, HER2-negative disease; 93 percent of ablation was SBRT. The study compared first-line systemic treatment alone with the same approach plus treatment of visible metastases.\n\nProgression-free survival was measured from randomisation. The trial did not show a statistically significant progression-free or overall-survival improvement and did not proceed to phase 3. The captured registry lists completed status. These findings do not erase palliation or establish the effect in every breast subtype or other disease setting.",
  "result": "Progression-free survival hazard ratio 0.92, 95 percent confidence interval 0.57 to 1.47; overall-survival hazard ratio 1.07, interval 0.60 to 1.89.",
  "cancers": [
    "breast-cancer"
  ],
  "technologies": [
    "sbrt"
  ],
  "keyPapers": [
    "paper-nrg-br002-jco-2026"
  ],
  "links": [
    {
      "label": "ClinicalTrials.gov registry",
      "url": "https://clinicaltrials.gov/study/NCT02364557"
    },
    {
      "label": "Primary 2026 report",
      "url": "https://pubmed.ncbi.nlm.nih.gov/42842849/"
    }
  ],
  "asOf": "2026-11-09",
  "tags": [
    "education-audit",
    "local-treatment"
  ]
},
{
  "id": "alliance-a011202",
  "kind": "trial",
  "name": "Alliance A011202: axillary treatment after residual positive sentinel nodes",
  "aka": [
    "A011202"
  ],
  "nct": "NCT01901094",
  "phase": "3",
  "status": "active",
  "setting": "cT1 to T3 N1 breast cancer with positive sentinel-node disease after neoadjuvant chemotherapy: axillary dissection plus nodal radiation versus axillary plus nodal radiation without dissection",
  "sponsor": "Alliance for Clinical Trials in Oncology",
  "started": "2014-02-24",
  "startedType": "actual",
  "enrolled": 2012,
  "enrolledBasis": "registry",
  "tldr": "A011202 studies how to treat the axilla when sentinel nodes remain positive after chemotherapy. Both registry arms include radiation; this differs from the B-51 ypN0 question.",
  "summary": "The retrieved registry describes an open-label randomised phase 3 comparison in cT1 to T3 N1 breast cancer with residual positive sentinel-node disease after neoadjuvant chemotherapy. The protocol requires a nodal metastasis greater than 0.2 millimetres; isolated tumour cells at or below that size are treated as N0i+. One arm includes completion level I/II axillary dissection and nodal radiation. The other includes radiation to the full axilla and nodal regions without that dissection.\n\nThe captured record lists 2,012 actual participants, active not recruiting status and estimated primary completion on 31 January 2031. Its primary measure is invasive breast cancer recurrence-free interval, with a stated follow-up timeframe up to eight years after radiation completion. The captured record supplies no efficacy estimate. Registry status is separate from a treatment result or availability at a local site.",
  "result": "The registry describes the comparison and follow-up, without an efficacy estimate.",
  "cancers": [
    "breast-cancer"
  ],
  "technologies": [
    "sentinel-node",
    "imrt-igrt"
  ],
  "terms": [
    "completion-surgery",
    "regional-nodal-irradiation"
  ],
  "links": [
    {
      "label": "Exact ClinicalTrials.gov record and arms",
      "url": "https://clinicaltrials.gov/study/NCT01901094"
    }
  ],
  "asOf": "2026-11-09",
  "tags": [
    "education-audit",
    "local-treatment"
  ]
},

{
  "id": "future-super",
  "kind": "trial",
  "name": "FUTURE-SUPER",
  "aka": [
    "FUTURE SUPER",
    "NCT04395989"
  ],
  "asOf": "2026-11-09",
  "nct": "NCT04395989",
  "phase": "2",
  "status": "positive",
  "design": "superiority",
  "started": "2020-07-28",
  "startedType": "actual",
  "yearReported": 2024,
  "enrolled": 139,
  "enrolledBasis": "registry",
  "setting": "Single-centre first-line untreated metastatic/recurrent TNBC; Fudan subtype/genomic-marker cohorts, matched combinations plus nab-paclitaxel versus nab-paclitaxel alone",
  "sponsor": "Fudan University",
  "tldr": "FUTURE-SUPER tested a defined subtype-linked treatment strategy in advanced TNBC. The pooled phase 2 PFS comparison was positive; the current registry does not establish availability.",
  "summary": "Single-centre, open-label phase 2 study at Fudan University Shanghai Cancer Center. Participants were women aged 18-70, ECOG 0-1, with untreated metastatic or recurrent TNBC. Five cohorts combined a Fudan subtype classification with genomic biomarkers. Within that strategy, 139 participants were randomised to matched additions to nab-paclitaxel (69) or nab-paclitaxel alone (70). This is a different classifier from Lehmann TNBCtype-4.\n\nThe primary comparison was investigator-assessed progression-free survival in the pooled intention-to-treat groups. At the 31 May 2023 cutoff, median follow-up was 22.5 months (interquartile range 15.2-29.0). It tested a package of classification, matching rules and regimens; it did not separately establish each component's effect.",
  "result": "At the 31 May 2023 analysis, median PFS was 11.3 versus 5.8 months, hazard ratio 0.44 (95 percent confidence interval 0.30-0.65). Treatment-related serious events occurred in 7/69 versus 0/70.",
  "outcomes": [
    {
      "endpoint": "Investigator-assessed progression-free survival, pooled intention-to-treat comparison",
      "primary": true,
      "unit": "months",
      "arms": [
        {
          "name": "Subtype/genomic-marker strategy plus nab-paclitaxel",
          "n": 69,
          "value": 11.3,
          "note": "95 percent confidence interval 8.6-15.2"
        },
        {
          "name": "Nab-paclitaxel alone",
          "n": 70,
          "value": 5.8,
          "note": "95 percent confidence interval 4.0-6.7"
        }
      ],
      "hr": 0.44,
      "ci": [
        0.3,
        0.65
      ],
      "p": "<0.0001",
      "source": "https://pubmed.ncbi.nlm.nih.gov/38211606/"
    }
  ],
  "notes": [
    "The four Fudan subtype labels generated five treatment cohorts after genomic splitting. Additions included pyrotinib for LAR with activating HER2 mutation; everolimus in specified PI3K/AKT-altered LAR/MES groups; camrelizumab plus famitinib in IM; and bevacizumab in BLIS/MES without those alterations. This does not equate those groups with TNBCtype-4 or pathology receptor labels.",
    "The positive outcome label refers to the published pooled primary comparison. Registry recruitment status captured on 9 November 2026 is UNKNOWN, last known ACTIVE_NOT_RECRUITING; last posted update 22 December 2023. It is not an available-slot claim. Registry actual enrollment is 139 and no results module is posted.",
    "The registry uses enrollment for its PFS clock and first dose for its secondary OS clock. Do not silently make those endpoints share a start or turn the PFS result into a demonstrated OS benefit."
  ],
  "replication": "This single-centre phase 2 strategy result does not isolate a classifier or individual matched component; independent larger comparative validation and setting-specific comparators remain important.",
  "cancers": [
    "tnbc"
  ],
  "keyPapers": [
    "paper-future-super-lancet-oncology-2024"
  ],
  "drugs": [
    "nab-paclitaxel",
    "pyrotinib",
    "everolimus",
    "camrelizumab",
    "bevacizumab"
  ],
  "terms": [
    "tnbc-molecular-subtyping"
  ],
  "related": [
    "paper-future-super-lancet-oncology-2024"
  ],
  "links": [
    {
      "label": "ClinicalTrials.gov NCT04395989",
      "url": "https://clinicaltrials.gov/study/NCT04395989"
    },
    {
      "label": "Fan et al., Optimising first-line subtyping-based therapy in triple-negative breast cancer (FUTURE-SUPER): a multi-cohort, randomised, phase 2 trial (Lancet Oncol 2024)",
      "url": "https://pubmed.ncbi.nlm.nih.gov/38211606/"
    }
  ],
  "tags": [
    "education-audit",
    "subtyping-strategy"
  ]
},
];

/** Structured outcomes, enrolment, and replication notes live in trial-outcomes.ts and are merged here. */
export const trials: TrialInput[] = raw.map((t) => ({ ...t, ...TRIAL_OUTCOMES[t.id] }));
