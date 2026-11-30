# Landmark-paper watch: proposals for review

Written by `scripts/landmark-papers.ts` for papers registered 2026-11-23 to 2026-11-30. 341 articles read from 21 journals (Crossref and Europe PMC), 48 about cancer, 0 already in OnCo by DOI or PubMed id. Below, highest score first: every research paper from the general journals of the first rank (NEJM, The Lancet, Nature, Science, Cell, JAMA, BMJ), whatever its score, and the best of the rest; 41 in all.

Nothing here is in the corpus. To add one: resolve the DOI, read the abstract below (it is quoted as published), write the record in a `src/data/papers-*.ts` file with tldr, summary, findings, whatItMeans and caveats taken from the abstract only, and check every suggested link: they are name matches, not judgements. Close the pull request when done; it is never merged automatically.

## 1. First-in-human results of NKT2152 monotherapy, an oral HIF-2α inhibitor, in advanced clear cell renal cell carcinoma: an open-label, multicenter, phase 1/2 study

Nature Cancer, 2026-11-27. Choueiri TK, Xu W, Msaouel P, et al.. [doi:10.1038/s43018-026-01282-4](https://doi.org/10.1038/s43018-026-01282-4) · [PubMed 43104112](https://pubmed.ncbi.nlm.nih.gov/43104112/)

**Score 23**: journal tier 4 (+8); randomised or phase 3 (+4); registered trial NCT05119335 (+2); a trial OnCo holds: nct05119335 (+3); 8 records named (+6).

Suggested id `paper-choueiri-first-human-results-nkt2152-nature-cancer-2026`, paperType `rct` (a guess), journals `nature-cancer`. Would link to cancers: `clear-cell-rcc`, `rcc`; drugs: `epoetin-alfa`, `nkt2152`; targets: `hif2a`; trials: `nct05281471`, `nct06463665`, `nct05119335`; pathways: `renal-cell-carcinoma-signalling`.

> NKT2152 (imdatifan) is an oral, potent selective inhibitor of hypoxia-inducible factor-2α (HIF-2α), which accumulates with von Hippel-Lindau deficiency and drives clear cell renal cell carcinoma. This first-in-human study included phase 1 dose finding, phase 2 dose expansion and pharmacology substudies in heavily pretreated patients with advanced clear cell renal cell carcinoma; 93% had International Metastatic Renal Cell Carcinoma Database Consortium intermediate- or poor-risk disease. Primary end points were dose-limiting toxicities in phase 1 and objective response rate in phase 2. Secondary end points included safety, pharmacokinetics, progression-free survival, time to response, duration of response and overall survival. Sixty patients received eight dose-escalation regimens, including continuous and loading and maintenance schedules necessitated by the prolonged half-life of NKT2152. Sustained erythropoietin suppression confirmed HIF-2α inhibition. The maximum tolerated dose was not reached, and two regimens were selected for randomized expansion in 40 patients. Anemia, fatigue and hypoxia were the most common adverse events. The pooled objective response rate was 22%, the median duration of response was 28.6 months and the median progression-free survival was 9.2 months, with no notable exposure-related efficacy or safety differences. Lower baseline circulating kidney injury molecule-1 and early reductions correlated with higher response rates and prolonged survival, supporting kidney injury molecule-1 as a candidate response biomarker. This study met all prespecified primary and secondary end points. ClinicalTrials.gov identifier: NCT05119335 .

## 2. Rafutrombopag for chemotherapy-induced thrombocytopenia in patients with solid tumours: a multicentre, randomised, double-blind, placebo-controlled, phase 3 trial

The Lancet Oncology, 2026-11-01. Qin S, Ma J, Zhang Y, et al.. [doi:10.1016/s1470-2045(26)00456-0](https://doi.org/10.1016/s1470-2045(26)00456-0) · [PubMed 43098165](https://pubmed.ncbi.nlm.nih.gov/43098165/)

**Score 22**: journal tier 4 (+8); randomised or phase 3 (+4); registered trial NCT05864014 (+2); a trial OnCo holds: nct05864014 (+3); 4 records named (+4); 1 citations (+1).

Suggested id `paper-qin-rafutrombopag-chemotherapy-induced-thrombocytopenia-lancet-oncology-2026`, paperType `rct` (a guess), journals `lancet-oncology`. Would link to drugs: `platinum-etoposide`; trials: `nct07381309`, `nct05281471`, `nct06463665`, `nct05864014`.

> Background Chemotherapy-induced thrombocytopenia can disrupt planned chemotherapy through treatment delay, dose reduction, discontinuation, or rescue therapy. We assessed the efficacy and safety of rafutrombopag, an oral thrombopoietin receptor agonist, in patients with solid tumours and established chemotherapy-induced thrombocytopenia associated with platinum-based chemotherapy. Methods In this randomised, double-blind, placebo-controlled, phase 3 trial done at 43 sites in China, adults aged 18-75 years with solid tumours, platelet count less than 75 × 10 9 /L, and an actual thrombocytopenia-related chemotherapy delay of at least 7 days associated with platinum-based combination chemotherapy were randomly assigned 1:1:1 to continuous rafutrombopag, switch rafutrombopag, or placebo. During the pre-chemotherapy correction period, patients in the continuous and switch groups received 7·5 mg oral rafutrombopag once daily and patients in the placebo group received matching placebo during the correction period; patients in the switch group changed to placebo when cycle 1 chemotherapy began. The protocol target for resuming chemotherapy was a platelet count of at least 100 × 10 9 /L. Response was assessed within 14 days; patients who had not responded by day 14 could receive rescue therapy, resume chemotherapy, or both at the investigator's discretion. During two subsequent 3-week chemotherapy cycles, the continuous group continued platelet-guided rafutrombopag (2·5 mg dose-level adjustments; maximum 15 mg once daily), and the switch and placebo groups received matching placebo. The primary endpoint was a composite response, defined as platelet response (platelet count of at least 100 × 10 9 /L) within 14 days after starting study treatment, completion of the first on-study chemotherapy cycle using the same chemotherapy regimen as before enrolment, platelet count of at least 75 × 10 9 /L on cycle 1 day 21, and no platelet-increasing rescue therapy before cycle 1 day 21. Efficacy was analysed in the intention-to-treat population and safety was assessed in all patients who received at least one dose of study treatment. The trial is registered with ClinicalTrials.gov (NCT05864014) and is complete. Findings Between April 27, 2023, and March 3, 2025, 213 patients were randomly assigned to continuous rafutrombopag (n=70), switch rafutrombopag (n=72), or placebo (n=71). Overall, 211 (99%) patients entered the pre-chemotherapy correction period and received at least one dose of study treatment. The median age of enrolled patients was 61 years (IQR 56-68), 112 (53%) were male and 101 (47%) were female. 204 (96%) of 213 patients were Han Chinese and nine (4%) were from other ethnic groups. The primary endpoint was met by 53 (76%) of 70 patients in the continuous group, 35 (49%) of 72 in the switch group, and 28 (39%) of 71 in the placebo group. Compared with placebo, the absolute difference was 36·2 percentage points (95% CI 21·0 to 51·3; p Interpretation In patients with solid tumours and established chemotherapy-induced thrombocytopenia associated with platinum-based chemotherapy with an actual thrombocytopenia-related chemotherapy delay, continuous rafutrombopag improved the prespecified composite primary endpoint compared with placebo. The switch regimen did not show a significant difference from placebo. Safety findings should be interpreted in the context of cancer and ongoing chemotherapy. Funding Jiangsu Hengrui Pharmaceuticals.

## 3. Chlorophyllin for Toxic Effect Prevention During Total Neoadjuvant Therapy in Rectal Cancer

JAMA Oncology, 2026-11-25. Krishnatry R, Gota V, Gundapuneedi BS, et al.. [doi:10.1001/jamaoncol.2026.4843](https://doi.org/10.1001/jamaoncol.2026.4843) · [PubMed 43084277](https://pubmed.ncbi.nlm.nih.gov/43084277/)

**Score 20**: journal tier 4 (+8); randomised or phase 3 (+4); registered trial NCT05856305 (+2); 8 records named (+6).

Suggested id `paper-krishnatry-chlorophyllin-toxic-effect-prevention-jama-oncology-2026`, paperType `rct` (a guess), journals `jama-oncology`. Would link to cancers: `rectal-cancer`, `urethral-adenocarcinoma`, `lung-adenocarcinoma`, `colorectal`; trials: `nct06162650`, `nct07381309`, `nct06949111`; technologies: `brachytherapy`.

> Importance Total neoadjuvant therapy (TNT) for locally advanced rectal cancer is associated with substantial toxic effect burden. Sodium copper chlorophyllin has potential cytoprotective and radioprotective effects, providing a rationale for clinical validation. Objective To determine whether prophylactic chlorophyllin improves combined acute grade 2 or higher gastrointestinal tract, hematologic, or genitourinary toxic effects during intensified TNT. Design, Setting, and Participants This double-blind, placebo-controlled, phase 2 randomized clinical trial accrued patients from July 2023 to October 2024 at 2 tertiary cancer centers in India. Eligible patients were 18 years or older; had nonmetastatic, locally advanced, histologically confirmed adenocarcinoma of the mid or low rectum; and were suitable for chemotherapy and radiotherapy. Data were analyzed from July 2023 to August 2025. Interventions Chlorophyllin, 750 mg per day, or placebo started 10 to 14 days before TNT and continued until 3 months after TNT. TNT included short-course radiotherapy, 18 weeks of chemotherapy, and brachytherapy boost. Main Outcomes and Measures The primary outcome was incidence of acute grade 2 or higher gastrointestinal tract, hematologic, or genitourinary toxic effects by Common Terminology Criteria for Adverse Events version 5.0. Secondary outcomes included grade 3 or higher toxic effects, treatment compliance, and all other grades of acute adverse events. Results Of 73 included patients, 46 (63%) were male, and the median (IQR) age was 53 (45-62) years. A total of 36 were included in the placebo group and 37 in the chlorophyllin group. A total of 52 patients (71%) had T3 disease and 58 (79%) had node-positive disease. All 73 patients completed radiation, and 14 (19%), including 10 (28%) in the placebo group and 4 (11%) in the chlorophyllin group (P =.07), needed chemotherapy dose reductions. Grade 2 or higher toxic effects occurred in 34 (94%) in the placebo group and 24 (65%) in the chlorophyllin group (absolute reduction, 29.6 percentage points; 90% CI, 15.2-43.9; risk ratio, 0.69; 90% CI, 0.56-0.86; P =.003); grade 3 or higher toxic effects occurred in 19 (53%) and 10 (27%), respectively (absolute reduction, 25.8 percentage points; 90% CI, 7.5-44.0; risk ratio, 0.51; 90% CI, 0.30-0.86; P =.03). The impact was observed with no evidence of heterogeneity detected for sex, Eastern Cooperative Oncology Group Performance Status score, histology, T stage, and N stage and after adjustment for chemotherapy and brachytherapy use. Compared to patients in the placebo group, patients in the chlorophyllin arm had significant improvement in grade 3 gastrointestinal tract toxic effects (8 [22%] vs 1 [3%]; P =.01), especially for grade 2 or higher proctitis, anal pain, rectal bleeding, and both grade 2 or higher and grade 3 or higher diarrhea. No unexpected serious drug-related adverse events were noted. Conclusions and Relevance In this phase 2 randomized clinical trial, chlorophyllin significantly improved acute treatment-related adverse events compared with placebo with no safety concerns, thereby supporting its further evaluation in a multicentric phase 3 randomized clinical trial. Trial Registration ClinicalTrials.gov Identifier: NCT05856305; Clinical Trials Registry–India Identifier: CTRI/2023/04/051458

## 4. Population characteristics and induction treatment outcomes of patients with metastatic clear-cell renal cell carcinoma treated with ipilimumab plus nivolumab (A031704/PDIGREE): an adaptive, randomised, open-label, phase 3 trial

The Lancet Oncology, 2026-11-01. Zhang T, Ballman KV, McGregor BA, et al.. [doi:10.1016/s1470-2045(26)00431-6](https://doi.org/10.1016/s1470-2045(26)00431-6) · [PubMed 43085380](https://pubmed.ncbi.nlm.nih.gov/43085380/)

**Score 20**: journal tier 4 (+8); randomised or phase 3 (+4); registered trial NCT03793166 (+2); 6 records named (+6).

Suggested id `paper-zhang-population-characteristics-induction-treatment-lancet-oncology-2026`, paperType `rct` (a guess), journals `lancet-oncology`. Would link to cancers: `rcc`; drugs: `cabozantinib`, `ipilimumab`, `nivolumab`, `relatlimab-nivolumab`; pathways: `renal-cell-carcinoma-signalling`.

> Background Ipilimumab plus nivolumab is standard first-line treatment for patients with metastatic clear-cell renal cell carcinoma (mccRCC). The aim of the A031704/PDIGREE trial was to evaluate an ipilimumab-nivolumab-based, response-adapted treatment strategy to establish its optimal implementation. Methods In this adaptive, randomised, open-label, phase 3 trial, we enrolled patients aged 18 years or older with International Metastatic Renal Cell Carcinoma Database Consortium (IMDC) intermediate-risk or poor-risk mccRCC at 258 study sites (academic, regional, and community centres) in the USA. During step 1 of the study, participants were treated with up to four cycles of 1 mg/kg intravenous ipilimumab and 3 mg/kg intravenous nivolumab once every 3 weeks. At 12 weeks, step 2 treatment with nivolumab with or without cabozantinib was assigned by Immunotherapy Response Evaluation Criteria in Solid Tumours response. Patients randomly assigned to nivolumab alone received nivolumab 480 mg intravenously once every 4 weeks, and those assigned to nivolumab plus cabozantinib received nivolumab 80 mg intravenously once every 4 weeks plus cabozantinib 40 mg orally once per day. The study was open label. The primary outcome is event-driven 3-year overall survival. This Article is a prespecified report of patient demographics, treatment withdrawals during step 1, and adverse events that occurred during step 1 in all patients who received at least one dose of ipilimumab-nivolumab. The study is registered with ClinicalTrials.gov (NCT03793166) and is ongoing. Findings From June 7, 2019, to May 15, 2024, 1111 patients were enrolled to step 1, of whom 1093 received at least one dose of ipilimumab-nivolumab and were evaluable for adverse events. In step 1, median age was 64·0 years (range 29·0-86·0), 819 (73·7%) were male, and 292 (26·3%) were female; 945 (85·1%) patients were White, 47 (4·2%) were Black, 36 (3·2%) were Asian, 14 (1·3%) were American Indian or Alaska Native, and 115 (10·4%) self-reported to have Hispanic ethnicity. 365 patients discontinued treatment during step 1 and 746 patients were enrolled to step 2. In step 2, 141 patients with progressive disease were treated with cabozantinib, nine patients with complete response were treated with nivolumab, and 596 patients with partial response or stable disease were randomly assigned to nivolumab (n=298) or nivolumab-cabozantinib (n=298). Fewer patients in step 2 had poor-risk disease (21·0% vs 27·6%; p=0·014) or bone metastases (24·4% vs 34·1%; p=0·0007) compared with the overall population who enrolled in step 1. The most common grade 3 or worse treatment-related adverse events during step 1 were diarrhoea (53 [4·8%] of 1093 participants) and elevated alanine aminotransferase (39 [3·6%]). There were 44 deaths, 15 (34·1%) of which were attributed as possibly related to treatment. Interpretation To our knowledge, PDIGREE has enrolled and treated the largest mccRCC population with ipilimumab-nivolumab to date. Despite the real-world setting and relatively poor-risk population, there were no new safety signals compared with those reported in previous of ipilimumab-nivolumab and cabozantinib-nivolumab in first-line mccRCC. These findings support use of first-line ipilimumab-nivolumab before a response-adapted treatment strategy. Funding National Institutes of Health.

## 5. Multicenter Randomized Phase II Trial of Maintenance Systemic Therapy Versus Local Consolidative Therapy Plus Maintenance Systemic Therapy for Limited Metastatic Non–Small Cell Lung Cancer (NRG-LU002)

Journal of Clinical Oncology, 2026-11-23. Iyengar P, Hu C, Gomez D, et al.. [doi:10.1200/jco-25-02395](https://doi.org/10.1200/jco-25-02395) · [PubMed 43071915](https://pubmed.ncbi.nlm.nih.gov/43071915/)

**Score 18**: journal tier 4 (+8); randomised or phase 3 (+4); 8 records named (+6).

Suggested id `paper-iyengar-multicenter-maintenance-systemic-therapy-jco-2026`, paperType `rct` (a guess), journals `jco`. Would link to cancers: `lung-cancer`, `nsclc`; trials: `nct05318573`, `nct07381309`, `nct07728955`, `nct06441344`; pathways: `nsclc-signalling`, `sclc-signalling`.

> Purpose First-line treatments for advanced non–small cell lung cancer (NSCLC) without actionable mutations include immunotherapy (IO) and/or chemotherapy. The NRG-LU002 randomized phase II trial evaluated the addition of local consolidative therapy (LCT)—radiation and/or surgery—to maintenance systemic therapy (MST) in oligometastatic NSCLC. Materials and Methods Patients with metastatic NSCLC and up to three residual extracranial metastatic sites (excluding primary) showing stable disease or partial response after four courses of first-line therapy were randomly assigned 1:2 to MST alone or LCT followed by MST. LCT permitted included stereotactic body radiation therapy, hypofractionated radiation, and/or surgery. Stratification was by histology and IO use. The primary end point was progression-free survival (PFS), with secondary end points including overall survival (OS), quality of life, and toxicity. Results From April 2017 to November 2021, 215 patients (81 MST and 134 LCT + MST) enrolled at 68 sites (median age 65 years, 78% nonsquamous histology, 90% IO-based therapy). Median follow-up was 21.9 months. PFS rates at 1 and 2 years, respectively, were 48.0% and 35.9% (MST) versus 51.5% and 40.1% (LCT + MST), with a hazard ratio (HR) of 0.93 (P =.66). Among IO-treated patients, PFS HR was 0.90. OS HRs were 1.05 for both all patients and IO subgroup. Grade ≥2 adverse events were more frequent in LCT + MST (84% v 73%, P =.05), including grade ≥3 pneumonitis (10% v 1%, P =.02). Early pneumonitis was linked to worse PFS/OS. Longer MST (>6 months) correlated with improved outcomes by landmark analyses. Liver metastases and poor performance status predicted worse prognosis. Conclusion Adding LCT to IO-based first-line therapy in oligometastatic NSCLC did not improve PFS or OS. Increased toxicity from local treatment reduced MST administration, affecting outcomes. Further refinement of patient selection is needed to optimize LCT therapeutic ratios.

## 6. Randomized Phase II Clinical Trials in Rare Cancer Populations

Journal of Clinical Oncology, 2026-11-24. Ballman KV. [doi:10.1200/jco-26-01504](https://doi.org/10.1200/jco-26-01504) · [PubMed 43077656](https://pubmed.ncbi.nlm.nih.gov/43077656/)

**Score 18**: journal tier 4 (+8); randomised or phase 3 (+4); 6 records named (+6).

Suggested id `paper-ballman-clinical-trials-rare-cancer-jco-2026`, paperType `rct` (a guess), journals `jco`. Would link to drugs: `regorafenib`, `nivolumab`, `relatlimab-nivolumab`; trials: `nct05281471`, `nct06463665`, `control-cipn-trial`.

> Single-arm phase II trials are commonly used in rare cancers because randomized trials are considered infeasible. However, single-arm designs depend on historical control benchmarks that may be uncertain or misspecified. We evaluated the operating characteristics of single-arm and small randomized designs for binary efficacy end points in rare cancer settings. Simulation studies were conducted for trials with sample sizes up to 100 patients. Single-arm trial outcomes were compared with a historical control. Simulations examined the impact of uncertainty and systematic misspecification in the historical control estimate. Randomized designs were compared with single-arm designs using the same total sample size and decision rules requiring the experimental arm to exceed the control arm by more than a prespecified number of successes. A sarcoma trial evaluating regorafenib plus nivolumab was used as an illustrative example. Single-arm trials were well calibrated when the historical control value was fixed and correctly specified. Uncertainty in the historical control value and systematic underestimation increased the probability of declaring a regimen promising despite no treatment benefit. In contrast, small randomized designs were largely insensitive to historical-control misspecification. In the sarcoma example, the planned single-arm design had favorable operating characteristics when the historical 4-month progression-free survival rate was assumed correct and precise. Uncertainty or misspecification of this estimate materially altered those characteristics. For rare cancers, single-arm phase II trials can be efficient when historical control rates are accurate and precise, but their conclusions are fragile when benchmarks are uncertain or biased. Small randomized phase II designs provide internally controlled screening evidence and should be considered when historical control values are uncertain.

## 7. Rucaparib versus docetaxel or second-generation androgen pathway inhibitor therapy for metastatic castration-resistant prostate cancer: final overall survival and safety from the phase III TRITON3 study

Annals of Oncology, 2026-11-01. Bryce AH, Chowdhury S, McDermott R, et al.. [doi:10.1016/j.annonc.2026.11.009](https://doi.org/10.1016/j.annonc.2026.11.009) · [PubMed 43098296](https://pubmed.ncbi.nlm.nih.gov/43098296/)

**Score 18**: journal tier 4 (+8); randomised or phase 3 (+4); 12 records named (+6).

Suggested id `paper-bryce-rucaparib-docetaxel-second-generation-annals-of-oncology-2026`, paperType `rct` (a guess), journals `annals-of-oncology`. Would link to cancers: `prostate-mcrpc`, `mds`, `prostate`, `leukaemia`; drugs: `docetaxel`, `rucaparib`; trials: `nct07381309`, `nct04514419`, `triton3`; pathways: `aml-signalling`, `prostate-cancer-signalling`; related: `brca-somatic`.

> Background We report final overall survival (OS) from TRITON3, evaluating rucaparib versus physician's choice (docetaxel or androgen-receptor pathway inhibitor [ARPI]) in chemotherapy-naive men with BRCA/ATM-mutated metastatic castration-resistant prostate cancer (mCRPC) progressing after one prior ARPI. We previously reported that rucaparib significantly improved radiographic progression-free survival (PFS) for patients with BRCA mutations, including versus docetaxel and ARPI only. Patients and methods This open-label, phase 3 trial randomized 405 patients (302 with BRCA mutations) 2:1 to receive rucaparib or physician's choice. Crossover from physician's choice to rucaparib was allowed after confirmed radiographic disease progression. OS was a key secondary endpoint. The primary endpoint and other key secondary endpoints were reported previously. Results For rucaparib vs physician's choice, median OS was 23.2 versus 21.2 months (HR 0.91, 95% CI 0.68-1.20; median follow-up, 44 months; BRCA subgroup), was 22.8 versus 21.7 months (HR 0.99, 95% CI 0.78-1.26; ITT), and was similar vs docetaxel or ARPI alone. PSA response rates (BRCA subgroup) were 54.7% (rucaparib) versus 26.7% (physician's choice). Of the 76% eligible to crossover in the BRCA subgroup (n = 53), median radiographic PFS from rucaparib initiation was 6.2 months (n = 30) and 18.1 months (n = 23) for those receiving initial docetaxel or initial ARPI, respectively. With long-term follow-up, acute myeloid leukemia/myelodysplastic syndrome incidence was 1%. Conclusions Although rucaparib demonstrated significant increases in radiographic PFS and response rate, OS was similar in both arms, albeit most patients crossed over. Thus, rucaparib is a safe and beneficial treatment option against BRCA-mutated mCRPC.

## 8. Identifying which patients with metastatic hormone-sensitive prostate cancer benefit most from androgen receptor pathway inhibitors (STOPCAP): a systematic review and meta-analysis of individual participant data

The Lancet, 2026-11-01. Fisher DJ, Rydzewska LH, Godolphin PJ, et al.. [doi:10.1016/s0140-6736(26)01483-2](https://doi.org/10.1016/s0140-6736(26)01483-2) · [PubMed 43098155](https://pubmed.ncbi.nlm.nih.gov/43098155/)

**Score 17**: journal tier 5 (+10); 14 records named (+6); 1 citations (+1).

Suggested id `paper-fisher-identifying-which-metastatic-hormone-lancet-2026`, paperType `meta-analysis` (a guess), journals `lancet`. Would link to cancers: `prostate-mhspc`, `prostate`; drugs: `abiraterone`, `docetaxel`; targets: `androgen-receptor`; trials: `nct04514419`, `stampede`, `latitude`, `peace-1`, `enzamet`, `stamp-merkel`, `nct02489318`; technologies: `titan`; pathways: `prostate-cancer-signalling`.

> Background Adding novel androgen receptor pathway inhibitors (ARPIs) to standard of care improves outcomes for patients with metastatic hormone-sensitive prostate cancer (mHSPC), but whether benefits are consistent across patient subgroups remains uncertain. We aimed to assess whether ARPI effects vary according to participant or tumour characteristics, or by docetaxel use. Methods In this systematic review and meta-analysis (STOPCAP), we sought individual participant data for completed trials adding ARPIs to standard of care. Intention-to-treat, two-stage, common-effect meta-analysis of hazard ratios (HRs) were adjusted for a common set of covariates and docetaxel use. Main effects were based on overall survival. Interaction effects were based on progression-free survival (PFS) to maximise power, then overall survival whenever significant PFS interactions were found. Prostate cancer-specific survival (PCSS), exploratory competing risk analyses of causes of death, and 5-year absolute effects were estimated overall and for key subgroups. Findings Individual participant data were available from seven eligible trial comparisons (two comparisons from STAMPEDE, LATITUDE, PEACE-1, SWOG-S1216, ENZAMET, and TITAN) and 7778 participants (66% of total eligible). In the primary analysis of six trials (6467 participants and 3322 events), adding an ARPI improved overall survival (HR 0·66 [95% CI 0·62-0·710]; p Interpretation Adding an ARPI to standard of care significantly improved overall survival for most patients with mHSPC. Although abiraterone improved cancer-specific survival for all, non-cancer mortality was increased among older patients. Further individual participant data are needed to fully assess the effects of androgen receptor inhibitors by age. Current data highlight the importance of considering age and comorbidities when selecting ARPI therapy. Funding UK Medical Research Council and Prostate Cancer UK.

## 9. Immunotherapy response in TLS-positive solid tumors treated with regorafenib plus avelumab: the prospective, multicenter, open-label, phase 2 REGOMUNE trial

Nature Cancer, 2026-11-27. Cousin S, Guegan JP, Haefliger S, et al.. [doi:10.1038/s43018-026-01275-3](https://doi.org/10.1038/s43018-026-01275-3) · [PubMed 43104111](https://pubmed.ncbi.nlm.nih.gov/43104111/)

**Score 17**: journal tier 4 (+8); phase 2 (+2); registered trial NCT03475953 (+2); 5 records named (+5).

Suggested id `paper-cousin-immunotherapy-response-tls-positive-nature-cancer-2026`, paperType `observational` (a guess), journals `nature-cancer`. Would link to drugs: `regorafenib`, `avelumab`; targets: `hnf1a`; trials: `nct05281471`, `nct06463665`.

> Tertiary lymphoid structures organize local immune responses, but their presence does not ensure benefit from immune checkpoint blockade. Here we report the mature tertiary lymphoid structure-positive cohort of REGOMUNE, a prospective, multicenter, open-label, single-arm phase 2 trial of regorafenib plus the anti-programmed death-ligand 1 antibody avelumab in advanced solid tumors. The primary endpoint was the 6-month progression-free rate; secondary endpoints included best overall response, objective response rate, progression-free and overall survival, growth modulation index and safety. Among 132 patients screened, 38 were treated and 34 were assessable for efficacy. The prespecified primary endpoint was met: 10 of the first 29 eligible and assessable patients were progression free at 6 months, exceeding the success boundary of 8. In all 34 assessable patients, the 6-month progression-free rate was 35.3% (95% confidence interval, 19.8-53.5%), and the objective response rate was 26.5%. The median progression-free and overall survival were 3.6 and 8.6 months, respectively. Grade 3-4 treatment-related adverse events occurred in 23 of 38 patients; no treatment-related deaths occurred. Exploratory tumor and blood profiling associated benefit with antigen-presentation programs, TCF1-7-positive T-cell niches and early systemic immune remodeling. These functional immune features warrant independent prospective validation. ClinicalTrials.gov identifier: NCT03475953 .

## 10. AI-based digital pathology defines spatial border ecosystems in triple-negative breast cancer

Science, 2026-11-26. Zhang H, Yang F, Tian P, et al.. [doi:10.1126/science.aei6252](https://doi.org/10.1126/science.aei6252) · [PubMed 43097611](https://pubmed.ncbi.nlm.nih.gov/43097611/)

**Score 16**: journal tier 5 (+10); 6 records named (+6).

Suggested id `paper-zhang-based-digital-pathology-defines-science-2026`, paperType `translational` (a guess), journals `science`. Would link to cancers: `tnbc`, `breast-cancer`; trials: `nct03168880`; technologies: `digital-pathology-ai`, `pathology-foundation-model`; pathways: `breast-cancer-signalling`.

> The invasive tumor border in triple-negative breast cancer (TNBC) is currently poorly understood. We integrated digital pathology and spatial multi-omics to define border ecosystems in TNBC. AI-based digital pathology identified five border ecosystems, three associated with prognosis. Spatial multi-omics analyses further resolved the spatial niche, molecular mechanisms and clinical relevance of these ecosystems. Immune-infiltrated borders contain a triadic immune niche associated with favorable prognosis and immunotherapy sensitivity. Tumor–stroma borders harbor a MIF+ fibroblast exclusion niche that blocks immune infiltration and suppresses T cells function, predicting poor prognosis. Tumor–adipose borders, featured an FLT1+ endothelial niche, promote hypoxia, vascular leakage, and tumor dissemination. Targeting this niche inhibits tumor progression. Collectively, these findings establish a spatial resource that might enable border-directed therapeutic strategies in TNBC.

## 11. Heterogeneity co-evolves with architecture to determine colon cancer outcome

Nature, 2026-11-25. Bertillot F, Hervé S, Outla Z, et al.. [doi:10.1038/s41586-026-11301-0](https://doi.org/10.1038/s41586-026-11301-0) · [PubMed 43086445](https://pubmed.ncbi.nlm.nih.gov/43086445/)

**Score 16**: journal tier 5 (+10); 7 records named (+6).

Suggested id `paper-bertillot-heterogeneity-evolves-architecture-determine-nature-2026`, paperType `translational` (a guess), journals `nature`. Would link to cancers: `colorectal`, `colon-cancer`; technologies: `multiplex-immunofluorescence`, `organoids`, `spatial-transcriptomics`, `state-arc`; pathways: `colorectal-cancer-signalling`.

> Intratumoural heterogeneity, originating from genetic, epigenetic and phenotypic diversity, is pervasive in cancer and a fundamental barrier to curative treatment. How these heterogeneous cell states emerge and co-evolve within tumours remains poorly understood. Here we develop a deep-learning framework that quantifies colorectal cancer tissue architecture and nuclear morphology at subcellular resolution to predict patient outcome. Integrating this with spatial transcriptomics, multiplex immunofluorescence and patient-derived organoids, we identify a co-evolutionary relationship between tumour architecture and cancer cell states. We identify architectural interfaces in colorectal cancer that drive cell state diversification by promoting distinct cancer stem cell programmes. Specifically, tissue fragmentation generates compressive forces that activate YAP, suppressing classical stem cell programmes and inducing fetal/regenerative stem cell states that initially manifest as hybrid states with features of partial epithelial-to-mesenchymal transition (EMT). Subsequent tumour–stroma communication through TGFβ diversifies these into distinct stem cell and EMT states. Reciprocally, β-catenin activity tunes tumour cell responsiveness to architectural cues. Collectively, this work identifies a feedforward loop between cell states and tissue architecture that drives cancer heterogeneity and cell state diversification. Machine-learning-based analyses harness this co-dependency, independently of mutational status or cancer stage, to predict patient outcome.

## 12. De novo design of high-potency dual-target therapeutic peptides with ORIDTP

Nature, 2026-11-25. Lv T, He B, Guan L, et al.. [doi:10.1038/s41586-026-11338-1](https://doi.org/10.1038/s41586-026-11338-1) · [PubMed 43086428](https://pubmed.ncbi.nlm.nih.gov/43086428/)

**Score 15**: journal tier 5 (+10); 5 records named (+5).

Suggested id `paper-lv-novo-design-high-potency-nature-2026`, paperType `basic` (a guess), journals `nature`. Would link to targets: `ctla4`, `pd1`; trials: `nct05281471`, `nct06463665`, `nct07277842`.

> Peptides capable of modulating two therapeutic targets offer opportunities for treating complex diseases 1,2 . However, the development of such peptides at both targets is challenging, limited primarily by low design success rates and weak bioactivity. Here we present ORIDTP, an artificial intelligence platform that integrates single-target knowledge transfer and dual-target reinforcement to enable the rational design of high-potency peptides. ORIDTP successfully designed dual-target co-agonists for the GLP-1R and glucagon receptor (GCGR, also known as GLR), six of which surpassed the strongest natural binders of each receptor in bioactivity. Notably, the lead peptide GA-Dual.R5.S3 induced substantial weight loss and glycaemic improvement in diet-induced obese mice, and exhibited pronounced antidiabetic effects in db/db mice, without inducing nausea or aversion. Furthermore, ORIDTP demonstrated generalizability through successful zero-shot design of dual-target co-inhibitors for structurally and mechanistically distinct immune checkpoints, PD-1 and CTLA-4. Out of 15 designed peptides, 8 blocked both checkpoint interactions and 3 further exhibited in vivo antitumour efficacy in human checkpoint knock-in tumour-bearing mice. The lead peptide IC-Dual.P3 achieved the strongest tumour growth suppression, reducing tumour volume by 94.2% relative to controls. Together, these findings establish ORIDTP as a powerful and generalizable platform for de novo dual-target peptide discovery.

## 13. Clinical acquired resistance to mutant-selective PI3Kα inhibition

Cancer Discovery, 2026-11-23. Varkaris A, Fece de la Cruz F, Okuma HS, et al.. [doi:10.1158/2159-8290.cd-26-0390](https://doi.org/10.1158/2159-8290.cd-26-0390) · [PubMed 43070795](https://pubmed.ncbi.nlm.nih.gov/43070795/)

**Score 14**: journal tier 4 (+8); 7 records named (+6).

Suggested id `paper-varkaris-clinical-acquired-resistance-mutant-cancer-discovery-2026`, paperType `translational` (a guess), journals `cancer-discovery`. Would link to cancers: `breast-cancer`; drugs: `zovegalisib`, `tersolisib`; targets: `pten`; trials: `nct05281471`, `nct06463665`; pathways: `breast-cancer-signalling`.

> Allosteric mutant-selective PI3Kα inhibitors have demonstrated promising efficacy and tolerability in clinical trials for PIK3CA-mutant HR-positive metastatic breast cancer (HR+MBC). To characterize the clinical landscape of acquired resistance to mutant-selective PI3Kα inhibitors, we analyzed serial circulating tumor DNA from 32 patients with PIK3CA-mutant HR+MBC treated with RLY-2608 (zovegalisib) or STX-478 (tersolisib). Approximately 70% of patients acquired genomic alterations within the PI3K pathway, including secondary PIK3CA-mutations (40%), PTEN-alterations (30%), and AKT1-mutations (25%). Structural modeling and functional assays revealed that secondary PIK3CA mutations cluster within the allosteric binding-pocket, are distinct from those previously reported to drive resistance to orthosteric PI3Kα inhibitors and do not confer cross-resistance between orthosteric and allosteric inhibitors. Combinations of orthosteric and allosteric PI3Kα inhibitors suppressed emergence of resistant clones and demonstrated striking synergy in vitro and in vivo. These findings define the spectrum of clinical acquired resistance to mutant-selective PI3Kα inhibitors and indicate potential strategies to overcome resistance.

## 14. Giredestrant in the Treatment of ER-Positive, HER2-Negative Early Breast Cancer

New England Journal of Medicine, 2026-11-25. Geyer CE, Bardia A, Hurvitz SA, et al.. [doi:10.1056/nejmoa2608669](https://doi.org/10.1056/nejmoa2608669)

**Score 14**: journal tier 5 (+10); 6 records named (+6); 1 citations (+1); no abstract indexed yet (-3).

Suggested id `paper-geyer-giredestrant-treatment-positive-her2-nejm-2026`, paperType `basic` (a guess), journals `nejm`. Would link to cancers: `breast-hr-positive`, `breast-cancer`; drugs: `giredestrant`; targets: `her2`; pathways: `breast-cancer-signalling`; related: `er-status`.

_No abstract indexed yet: read the paper before writing anything._

## 15. Mitochondrial profiling links tumor genotype to metabolic and immune vulnerabilities in liver cancer

Science, 2026-11-26. Unlu G, Millet A, Wangdu K, et al.. [doi:10.1126/science.aeb7608](https://doi.org/10.1126/science.aeb7608) · [PubMed 43097621](https://pubmed.ncbi.nlm.nih.gov/43097621/)

**Score 14**: journal tier 5 (+10); 4 records named (+4).

Suggested id `paper-unlu-mitochondrial-profiling-links-tumor-science-2026`, paperType `basic` (a guess), journals `science`. Would link to cancers: `hcc`; targets: `kras`, `pten`; technologies: `kras-inhibitors`.

> Although oncogenic alterations influence tumor metabolism, how they impose distinct metabolic programs within a shared tissue remains poorly defined. We developed mitochondrial profiling platforms comparing metabolites and proteins in primary liver cancer (PLC) models. Analysis of six PLCs revealed that mitochondrial metabolism is dictated by oncogene identity. Kras -driven tumors required creatine metabolism to buffer energy, whereas c -MYC -driven tumors relied on oxidative phosphorylation. Among c -MYC -driven PLCs, Pten -deficient tumors accumulated mitochondrial phosphoethanolamine, a precursor of phosphatidylethanolamine (PE). Inhibition of PE synthesis selectively impaired Pten -deficient tumor growth and extended survival, partly through CD8 + T cell infiltration and sensitization to tumor necrosis factor (TNF) - α-mediated cytotoxicity. Mechanistically, PE depletion increased the level of surface TNF receptors, promoting proinflammatory responses. These findings uncover genotype-specific metabolic liabilities and establish PE synthesis as a mechanism of immune evasion in PLC.

## 16. Transcription factor subtype governs response and resistance to DLL3-directed T cell engagement in small cell lung cancer

Cancer Cell, 2026-11-01. Vasseur D, Saito S, Gulati GS, et al.. [doi:10.1016/j.ccell.2026.10.015](https://doi.org/10.1016/j.ccell.2026.10.015) · [PubMed 43072366](https://pubmed.ncbi.nlm.nih.gov/43072366/)

**Score 14**: journal tier 4 (+8); 11 records named (+6).

Suggested id `paper-vasseur-transcription-factor-subtype-governs-cancer-cell-2026`, paperType `translational` (a guess), journals `cancer-cell`. Would link to cancers: `lung-cancer`, `sclc`; drugs: `tarlatamab`; targets: `ascl1`, `dll3`; trials: `nct07728955`, `nct06441344`; technologies: `t-cell-engager`, `state-arc`; pathways: `sclc-signalling`; related: `dll3-expression`.

> Although small cell lung cancer (SCLC) comprises transcription factor (TF)-defined molecular subtypes (ASCL1, NEUROD1, and POU2F3), whether these predict therapeutic response or evolve under therapeutic pressure remains unclear. Tarlatamab, a DLL3 × CD3 bispecific T cell engager, has transformed SCLC therapy, yet responses are heterogeneous and resistance develops in most patients. We inferred tumor gene expression from circulating chromatin in patient plasma and developed an immunocompetent syngeneic mouse model to study tarlatamab response and resistance. Across patients and mice, TF subtypes associated with response or resistance. ASCL1 tumors were enriched for response, consistent with DLL3 being an ASCL1 target gene, while NEUROD1 tumors had inferior responses and POU2F3 tumors were intrinsically resistant. Acquired resistance involved selection for a NEUROD1-high state with downregulation of the ASCL1-linked antigen DLL3 or enrichment of regulatory and exhausted T cell programs. These findings support TF-defined subtypes as clinically relevant frameworks for understanding tarlatamab response and resistance in SCLC.

## 17. Tumor Histology and Outcomes With First-Line Treatment for Advanced Urothelial Carcinoma

JAMA Oncology, 2026-11-25. Klümper N, Eckstein M, Grünwald V, et al.. [doi:10.1001/jamaoncol.2026.4855](https://doi.org/10.1001/jamaoncol.2026.4855) · [PubMed 43084265](https://pubmed.ncbi.nlm.nih.gov/43084265/)

**Score 14**: journal tier 4 (+8); 16 records named (+6).

Suggested id `paper-klumper-tumor-histology-outcomes-first-jama-oncology-2026`, paperType `observational` (a guess), journals `jama-oncology`. Would link to cancers: `urethral-urothelial-carcinoma`, `lung-squamous-cell-carcinoma`, `urothelial`; drugs: `enfortumab-vedotin`, `pembrolizumab`, `platinum-etoposide`, `avelumab`; targets: `nectin4`, `fgfr3-receptor`, `her2`; trials: `nct06976944`, `nct04153734`, `nct07381309`, `control-cipn-trial`; pathways: `bladder-cancer-signalling`; related: `nectin-4-expression`.

> Importance Urothelial carcinoma (UC) is a histologically and molecularly heterogeneous disease. Alongside pure (conventional) UC histology, approximately 25% to 40% of tumors display distinct morphologies or characteristics and are categorized as UC subtype histologies or divergent differentiation. Additionally, a small proportion of bladder cancers have pure nonurothelial histologies. Specific UC histologies are enriched within molecular subtypes, and increasing evidence has indicated that expression of therapeutic targets (eg, nectin-4, ERBB2 [formerly HER2], or FGFR3) varies by histology or molecular subtype. In this narrative review, histologic and molecular classifications of UC are introduced, including studies of therapeutic target expression, and clinical studies that have examined outcomes with first-line options for advanced UC according to tumor histology are reviewed. Observations Patients with UC histologic subtypes or divergent differentiation are underrepresented in prospective clinical trials. Retrospective studies of first-line enfortumab vedotin plus pembrolizumab treatment for advanced UC have suggested that outcomes may be worse in tumors with squamous differentiation (approximately 10%-15% of the overall UC population) compared with pure UC; further studies on the potential association with low nectin-4 expression are needed. Older studies have suggested that responses to first-line platinum-based chemotherapy are similar or slightly reduced compared with pure UC; however, contemporary studies are needed. In populations with disease control following platinum-based chemotherapy, outcomes with avelumab first-line maintenance treatment have been generally consistent across UC histologies, although variation between studies was observed. No treatment-by-histology interaction or direct comparison demonstrating differential benefits between first-line regimens has been reported. Additionally, most studies were retrospective, and several studies have only been reported at congresses. Conclusions and Relevance This review suggests that UC tumor histology may inform biological understanding and study stratification, but it is not a validated biomarker for treatment selection in advanced UC. As treatment options in UC expand, clinical advances may increasingly rely on molecular characterization.

## 18. Binding kinetics enable tumor-selective MAPK and growth suppression by a Type 1 RAF inhibitor

Science, 2026-11-26. Desaunay M, Peters TL, Matenoglou E, et al.. [doi:10.1126/science.aed6493](https://doi.org/10.1126/science.aed6493) · [PubMed 43097612](https://pubmed.ncbi.nlm.nih.gov/43097612/)

**Score 13**: journal tier 5 (+10); 3 records named (+3).

Suggested id `paper-desaunay-binding-kinetics-enable-tumor-science-2026`, paperType `basic` (a guess), journals `science`. Would link to targets: `braf`; trials: `control-cipn-trial`; related: `braf-v600e`.

> Targeting the RAS/MAPK pathway has long been constrained by dose-limiting toxicity in normal tissues at doses required for durable tumor control. Although Type 1.5 RAF inhibitors improved selectivity in BRAF(V600X)-monomer tumors, a comparable strategy for RAF dimer-driven cancers, including those with RAS mutations, has been lacking. We describe ELV-3111, a potent Type 1 RAF inhibitor that inhibits RAF dimers and exploits binding kinetics for tumor selectivity. ELV-3111 primes RAF in normal tissues, and its rapid dissociation during drug clearance generates drug-free RAF dimers that paradoxically activate MAPK signaling. RAS-mutant tumors are spared, where RAF is already primed. Combined with a MEK inhibitor, ELV-3111 restored normal tissue signaling while deepening tumor pathway inhibition, producing regressions across RAS- and BRAF-mutant experimental models. Thus, inhibitor dissociation kinetics provide a generalizable source of therapeutic index.

## 19. Blockade of CTLA-4 and PD-1 after LAG-3 and PD-1 Inhibition in a Patient with Melanoma and a Liver Transplant

New England Journal of Medicine, 2026-11-26. Qin JJ, Majumdar A, Spain L. [doi:10.1056/nejmc2610406](https://doi.org/10.1056/nejmc2610406) · [PubMed 43084794](https://pubmed.ncbi.nlm.nih.gov/43084794/)

**Score 13**: journal tier 5 (+10); 6 records named (+6); no abstract indexed yet (-3).

Suggested id `paper-qin-blockade-ctla-lag-inhibition-nejm-2026`, paperType `translational` (a guess), journals `nejm`. Would link to cancers: `melanoma`; targets: `ctla4`, `lag3`, `pd1`; trials: `nct07277842`; pathways: `melanoma-signalling`.

_No abstract indexed yet: read the paper before writing anything._

## 20. Biological augmentation of electronic health records through estimation of patient proteomes

Science Translational Medicine, 2026-11-25. Seong D, Sadeghi MA, Berson E, et al.. [doi:10.1126/scitranslmed.aeh7963](https://doi.org/10.1126/scitranslmed.aeh7963) · [PubMed 43084641](https://pubmed.ncbi.nlm.nih.gov/43084641/)

**Score 12**: journal tier 3 (+6); 8 records named (+6).

Suggested id `paper-seong-biological-augmentation-electronic-health-science-translational-medicine-2026`, paperType `observational` (a guess), journals `science-translational-medicine`. Would link to cancers: `lung-cancer`; targets: `pdl1`, `pd1`; trials: `nct05318573`, `nct07277842`; technologies: `proteomics`; pathways: `nsclc-signalling`, `sclc-signalling`.

> High-dimensional proteomic profiling can improve clinical risk prediction and provide insight into disease biology, but routine acquisition of omic data at population scale remains impractical. We developed Real-world AI-based Biomarker Inference Technology (RABIT), a machine learning framework that biologically augments electronic health records (EHRs) by projecting longitudinal clinical histories into a high-dimensional proteomic representation space learned from paired EHR and plasma proteomics. RABIT was trained using patients with paired EHRs and measured plasma proteomics and externally validated in an independent cohort with paired data. RABIT profiles showed broad concordance with measured protein expression and more closely resembled measured proteomics than their input EHR. Incorporating these biologically augmented representations improved 5-year disease onset prediction across 14 conditions (n = 449,223; mean adjusted AUPRC increase of 33.7%) and generalized to an external cohort (n = 1,038,419; mean adjusted AUPRC increase of 70.3%). RABIT profiles reproduced clinically meaningful organ-specific biological changes in response to aging and further outperformed models built from comprehensive established clinical predictors in prediction of chronic kidney disease progression, major adverse cardiovascular events in patients with established atherosclerotic cardiovascular disease, and response to anti–PD-1/PD-L1 therapy in metastatic non–small cell lung cancer. Last, RABIT enabled biological signatures derived from small discovery cohorts to be extended to population-scale clinical datasets, generating clinically relevant hypotheses linking cytomegalovirus-associated immune states to variation in brain tumor outcomes. Together, these results demonstrate that biological augmentation of EHRs can enable molecularly informed clinical prediction and hypothesis generation at population scale.

## 21. Chimeric antigen receptor macrophage–derived extracellular vesicles engage neutrophils to suppress tumors in preclinical cancer models

Science Translational Medicine, 2026-11-25. Xia P, Liu J, Zhang M, et al.. [doi:10.1126/scitranslmed.aee2583](https://doi.org/10.1126/scitranslmed.aee2583) · [PubMed 43084644](https://pubmed.ncbi.nlm.nih.gov/43084644/)

**Score 12**: journal tier 3 (+6); 7 records named (+6).

Suggested id `paper-xia-chimeric-antigen-receptor-macrophage-science-translational-medicine-2026`, paperType `translational` (a guess), journals `science-translational-medicine`. Would link to targets: `gpc3`, `casp8`, `tnfsf10`, `cd47`; trials: `nct05281471`, `nct06463665`, `control-cipn-trial`.

> Immunotherapy has transformed the treatment of hematologic cancers, but chimeric antigen receptor (CAR) T cell therapies have shown limited efficacy against solid tumors. Macrophages can infiltrate solid tumors, yet CAR macrophage therapy may be limited by systemic toxicity and the immunosuppressive tumor microenvironment. We developed a nanobody-based CAR platform targeting glypican-3 and generated CAR macrophage–derived extracellular vesicles (CAR-MEVs) as a cell-free therapeutic strategy. CAR-MEVs displayed tumor-targeting nanobodies, preferentially accumulated in glypican-3–positive tumors, and were better tolerated than CAR macrophages in mice. Across multiple murine tumor models and humanized patient-derived xenograft models, treatment with CAR-MEVs suppressed tumor growth and prolonged survival. CAR-MEVs remodeled the tumor microenvironment by reducing M2-like macrophages and increasing activated neutrophils. Mechanistically, tumor-targeted CAR-MEVs delivered tumor necrosis factor–related apoptosis-inducing ligand (TRAIL), which triggered caspase-8–dependent BAP31 cleavage, endoplasmic reticulum stress, and immunogenic cell death. The resulting danger signals promoted neutrophil recruitment and antitumor activation. Neutrophil depletion and neutrophil-specific Nos2 deletion showed that therapeutic efficacy depended predominantly on neutrophils and was partly mediated by inducible nitric oxide synthase. CAR-MEVs also enhanced the activity of CD47 blockade, leading to durable tumor control and antitumor immune memory in mice. These findings support CAR-MEVs as a tumor-targeted, cell-free immunotherapy for solid tumors.

## 22. Exploiting macropinocytosis for therapeutic intervention in RAS mutant Multiple Myeloma

Blood cancer discovery, 2026-11-23. Beals N, Ramirez C, Koide A, et al.. [doi:10.1158/2643-3230.bcd-26-0310](https://doi.org/10.1158/2643-3230.bcd-26-0310) · [PubMed 43071850](https://pubmed.ncbi.nlm.nih.gov/43071850/)

**Score 12**: journal tier 3 (+6); 8 records named (+6).

Suggested id `paper-beals-exploiting-macropinocytosis-therapeutic-intervention-blood-cancer-discovery-20`, paperType `basic` (a guess), journals `blood-cancer-discovery`. Would link to cancers: `multiple-myeloma`; targets: `fn1`, `proteasome`, `cd38`, `kras`, `nras`; technologies: `kras-inhibitors`; related: `cd38-expression`.

> Roughly 50% of newly diagnosed multiple myeloma (MM) cases harbor KRAS (25%) or NRAS (24%) mutations with an increased frequency of these mutations observed at relapse. Typically, mutant RAS-driven MM is less sensitive to existing therapies including proteasome inhibitors, immunomodulator drugs, and monoclonal anti-CD38 antibodies. Herein, we demonstrated that mutant RAS-dependent macropinocytosis can be leveraged for selective delivery of a monobody-drug conjugate (MDC) to mutant RAS-driven MM cells. This MDC delivery platform consisted of monobody (Mb), a fragment of human fibronectin, as the carrier to which monomethyl auristatin E (MMAE) was site-specifically conjugated (Mb-MMAE). Compared with standard-of-care therapeutics, Mb-MMAE displayed a substantially improved anti-tumor effect in vitro and in vivo when administered alone or with standard-of-care treatments. Furthermore, Mb-MMAE was well tolerated in vivo affording increased drug dosing compared with clinically used MMAE-antibody-drug conjugates. Our findings introduce a unique delivery strategy that could expand therapeutic opportunities for mutant RAS–driven MM.

## 23. A pincer attack to take down cancer

Cell, 2026-11-01. Cho W, Daniels KG. [doi:10.1016/j.cell.2026.10.037](https://doi.org/10.1016/j.cell.2026.10.037) · [PubMed 43085327](https://pubmed.ncbi.nlm.nih.gov/43085327/)

**Score 11**: journal tier 5 (+10); 4 records named (+4); short abstract: news, commentary or a brief (-3).

Suggested id `paper-cho-pincer-attack-take-down-cell-2026`, paperType `basic` (a guess), journals `cell`. Would link to cancers: `pancreatic`; targets: `kras`; technologies: `kras-inhibitors`; pathways: `pancreatic-cancer-signalling`.

> In this issue of Cell, Qiang et al. explore a new combination therapy that attacks pancreatic cancer from two angles. The therapy uses a KRAS inhibitor to target cancer cells, along with an AI-designed interleukin-21 mimetic to amplify an antitumor immune response mediated by effector CD4 T cells.

## 24. Human papillomavirus (HPV) infection, vaccination, and cervical screening in Britain from 1999 to 2024: findings from the repeated cross-sectional National Surveys of Sexual Attitudes and Lifestyles (Natsal)

The Lancet, 2026-11-24. Trickett E, Soldan K, Beddows S, et al.. [doi:10.1016/s0140-6736(26)01554-0](https://doi.org/10.1016/s0140-6736(26)01554-0) · [PubMed 43078110](https://pubmed.ncbi.nlm.nih.gov/43078110/)

**Score 11**: journal tier 5 (+10); 1 record named (+1).

Suggested id `paper-trickett-human-papillomavirus-hpv-infection-lancet-2026`, paperType `basic` (a guess), journals `lancet`. Would link to cancers: `cervical`.

> Background Human papillomavirus (HPV) vaccination and cervical screening have substantially reduced overall cervical cancer risk, but differences in uptake must be quantified to inform equitable access. This study aimed to provide population-level evidence of the impact of HPV vaccination on HPV types 16 and 18 (hereafter HPV-16/18) prevalence in England, Scotland, and Wales (hereafter Britain), and uptake of cervical cancer prevention interventions (ie, vaccination and screening), 15 years after the introduction of the vaccination programme in 2008. Methods We conducted the National Surveys of Sexual Attitudes and Lifestyles (Natsal), which are nationally representative, cross-sectional population surveys with individual-level data and HPV testing of biosamples. Data from Natsal-2 (1999-2001; before the vaccination programme was introduced, and included urine biosamples), Natsal-3 (2010-12; early in the vaccination programme, and included urine biosamples), and Natsal-4 (2022-24; after the vaccination programme was established, and included vaginal swab and urine biosamples) were analysed. Age-adjusted prevalence ratios (aPRs) for HPV-16/18 infection were estimated among women eligible for routine vaccination (born from Sept 1, 1995) compared with same-aged women before the vaccination programme was introduced. Combined Natsal-4 probability and non-probability data assessed factors associated with self-reported HPV vaccination and cervical screening. Findings Among 10 418 Natsal-4 women (aged 16-59 years), 1059 women in the probability sample group (aged 18-44 years) provided usable biosamples (Natsal-2 n=1849; Natsal-3 n=2407). HPV-16/18 prevalence was 86% lower (aPR 0·14, 95% CI 0·02-0·84) among those aged 18-29 years in Natsal-4 (1·6%, 95% CI 0·3-8·2) than in Natsal-2 (8·7%, 95% CI 6·7-11·3). All HPV-16/18 infections reported in Natsal-4 occurred in unvaccinated women. Of 733 routine vaccination-eligible women, 23·0% (95% CI 19·4-27·0) reported being unvaccinated. Among 3530 women (aged 25-59 years) eligible for cervical screening, 5·3% (95% CI 4·4-6·3) reported never attending screening. Non-uptake of vaccination and screening was higher among minority ethnic groups, religious groups, and those born outside the UK. Prevalence of high-risk, non-vaccine-preventable HPV (HPV 35, 39, 51, 56, and 59) infections was 4·9% (95% CI 3·7-6·4) in the total population, without any statistically significant differences between these subgroups. Women with higher-risk sexual behaviours were more likely to both be vaccinated and attend for screening. Interpretation Britain's HPV vaccination programme has driven a dramatic decline in HPV-16/18 prevalence and WHO cervical cancer elimination targets might be achievable overall if this is sustained. However, women from minority ethnic groups, religious groups, and those not born in the UK are less likely to be vaccinated and screened while remaining at risk. It is crucial to improve the reach of prevention interventions to more equitably reduce cervical cancer morbidity and mortality. Funding Wellcome Trust, Economic and Social Research Council, and the National Institute for Health Research.

## 25. Izalontamab brengitecan in metastatic breast cancer: is innovation all innovative?

The Lancet, 2026-11-01. de Vries EGE, Pe M, Trapani D. [doi:10.1016/s0140-6736(26)02160-4](https://doi.org/10.1016/s0140-6736(26)02160-4) · [PubMed 43098141](https://pubmed.ncbi.nlm.nih.gov/43098141/)

**Score 11**: journal tier 5 (+10); 4 records named (+4); no abstract indexed yet (-3).

Suggested id `paper-de-izalontamab-brengitecan-metastatic-breast-lancet-2026`, paperType `basic` (a guess), journals `lancet`. Would link to cancers: `breast-cancer`; drugs: `izalontamab-brengitecan`, `si-b001`; pathways: `breast-cancer-signalling`.

_No abstract indexed yet: read the paper before writing anything._

## 26. Selective Estrogen Receptor Degraders for Early-Stage ER-Positive Breast Cancer — Dawn of a New Era?

New England Journal of Medicine, 2026-11-25. Goetz MP. [doi:10.1056/nejme2613377](https://doi.org/10.1056/nejme2613377)

**Score 11**: journal tier 5 (+10); 4 records named (+4); no abstract indexed yet (-3).

Suggested id `paper-goetz-selective-estrogen-receptor-degraders-nejm-2026`, paperType `basic` (a guess), journals `nejm`. Would link to cancers: `breast-cancer`; targets: `estrogen-receptor`; pathways: `breast-cancer-signalling`; related: `er-status`.

_No abstract indexed yet: read the paper before writing anything._

## 27. Targeting collagen in the perivascular space restores antitumor immunity in glioma

Cancer Cell, 2026-11-01. Cheng J, Huang Y, Liang Z, et al.. [doi:10.1016/j.ccell.2026.11.001](https://doi.org/10.1016/j.ccell.2026.11.001) · [PubMed 43078102](https://pubmed.ncbi.nlm.nih.gov/43078102/)

**Score 11**: journal tier 4 (+8); 3 records named (+3).

Suggested id `paper-cheng-targeting-collagen-perivascular-space-cancer-cell-2026`, paperType `translational` (a guess), journals `cancer-cell`. Would link to cancers: `glioblastoma`; trials: `nct06936774`; pathways: `glioma-signalling`.

> The perivascular space (PVS) mediates cerebrospinal fluid (CSF)-dependent central nervous system (CNS) immune surveillance, yet its role in brain malignancies remains unclear. Here, we show that PVS serves as a conduit for CSF-derived CD8 + T cells that participate in antitumor immunity. In glioma patients, impaired PVS fluid dynamics is associated with worse outcomes. Pathologically, excessive collagen deposition in PVS impedes T cell infiltration and promotes T cell exhaustion. In murine brain tumor models, a safe dose of CSF-delivered collagenase degrades PVS collagen, enhances T cell infiltration, reduces exhaustion, and synergizes with anti-PD1 therapy. Mechanistically, tumor-associated CSF acidosis in PVS activates stromal cells via pH-sensing receptors to overproduce collagen. Targeting these receptors or neutralizing acidosis normalizes PVS collagen, restores T cell function, and improves survival. Our findings identify PVS as an important route for T cell entry and demonstrate that reversing PVS dysfunction restores immune cell trafficking and enhances antitumor immunity.

## 28. Late Recurrence After Pancreatic Neuroendocrine Tumor Resection and Surveillance Implications

JAMA Oncology, 2026-11-25. Ventin M, Cattaneo G, Gangi A, et al.. [doi:10.1001/jamaoncol.2026.4943](https://doi.org/10.1001/jamaoncol.2026.4943) · [PubMed 43084288](https://pubmed.ncbi.nlm.nih.gov/43084288/)

**Score 10**: journal tier 4 (+8); 2 records named (+2).

Suggested id `paper-ventin-late-recurrence-pancreatic-neuroendocrine-jama-oncology-2026`, paperType `observational` (a guess), journals `jama-oncology`. Would link to cancers: `neuroendocrine`; trials: `nct06936774`.

> Importance Postoperative surveillance following pancreatic neuroendocrine tumor (PanNET) resection remains based on expert consensus despite biologic heterogeneity. Current guidelines recommend surveillance for 10 years postoperatively without individual recurrence risk determination, resulting in prolonged imaging despite only a minority developing late recurrence beyond 5 years. Objective To investigate the incidence, biologic features, and factors associated with late recurrence following resection of PanNETs and develop risk-adapted framework for individualized long-term surveillance. Design, Setting, and Participants This multi-institutional retrospective cohort study included patients undergoing resection of localized well-differentiated PanNETs at 5 high-volume US academic centers. Exploratory molecular analyses were performed in an independent whole genome sequencing cohort. Data from January 2000 to December 2023 were collected and analyzed from May to July 2026. Exposure Surgical resection. Main Outcomes and Measures Long-term recurrence dynamics, clinicopathologic and molecular factors associated with late recurrence, and postoperative risk stratification for individualized surveillance. Results Among 1769 patients undergoing pancreatic resection (median [IQR] age, 59.0 [49.5-67.9] years; 935 [52.9%] male), recurrence occurred in 255 (14.4%) after a median follow-up of 63.7 (95% CI, 60.0-67.5) months. Importantly, 851 patients remained under observation beyond 5 years postoperatively with a median follow-up of 102.8 (95% CI, 99.4-106.2) months. Competing-risk analysis demonstrated a 22.6% (95% CI, 19.8%-25.5%) cumulative incidence of recurrence at 10 years postoperatively. Smoothed hazard estimates demonstrated a recurrence peak between 2 and 5 years, followed by a persistent annual recurrence hazard of 3.5% (95% CI, 2.6%-4.4%) per person-year beyond 5 years. Multifocal disease (odds ratio, 3.90; 95% CI, 1.37-11.10; P =.01) and tumor size greater than 3 cm (odds ratio, 2.58; 95% CI, 1.15-5.79; P =.02) were independently associated with late recurrence. The Lymph Node–Negative Recurrence in Pancreatic Neuroendocrine Tumors score demonstrated good discriminatory performance for projecting late recurrence (area under the receiver operating characteristic curve, 0.74; 95% CI, 0.68-0.80; P &amp;lt;.001). For patients who had no evidence of disease at 5 years, the cumulative residual recurrence incidence was 1.2% (95% CI, 0.0%-3.0%), 11.2% (95% CI, 5.6%-16.9%), and 22.9% (95% CI, 15.3%-30.4%) for low-, intermediate-, and high-risk groups (P &amp;lt;.001). Patients with low risk demonstrated an annual recurrence hazard below 0.5% per person-year beyond 5 years. Conclusions and Relevance This cohort study shows that recurrence following PanNET resection can persist beyond 5 years but varies according to individual postoperative risk profile. These findings support the transition to a risk-adapted surveillance strategy, including early surveillance discontinuation after 5 years for patients at low risk and otherwise prolonged surveillance.

## 29. The PSMAddition trial in metastatic prostate cancer

The Lancet, 2026-11-01. Rahbar K, Boegemann M. [doi:10.1016/s0140-6736(26)02002-7](https://doi.org/10.1016/s0140-6736(26)02002-7) · [PubMed 43098151](https://pubmed.ncbi.nlm.nih.gov/43098151/)

**Score 10**: journal tier 5 (+10); 3 records named (+3); no abstract indexed yet (-3).

Suggested id `paper-rahbar-psmaddition-metastatic-prostate-cancer-lancet-2026`, paperType `basic` (a guess), journals `lancet`. Would link to cancers: `prostate`; trials: `psmaddition`; pathways: `prostate-cancer-signalling`.

_No abstract indexed yet: read the paper before writing anything._

## 30. The PSMAddition trial in metastatic prostate cancer

The Lancet, 2026-11-01. Zaurito P, Gandaglia G, Montorsi F, et al.. [doi:10.1016/s0140-6736(26)02003-9](https://doi.org/10.1016/s0140-6736(26)02003-9) · [PubMed 43098149](https://pubmed.ncbi.nlm.nih.gov/43098149/)

**Score 10**: journal tier 5 (+10); 3 records named (+3); no abstract indexed yet (-3).

Suggested id `paper-zaurito-psmaddition-metastatic-prostate-cancer-lancet-2026`, paperType `basic` (a guess), journals `lancet`. Would link to cancers: `prostate`; trials: `psmaddition`; pathways: `prostate-cancer-signalling`.

_No abstract indexed yet: read the paper before writing anything._

## 31. The PSMAddition trial in metastatic prostate cancer – Authors’ reply

The Lancet, 2026-11-01. Tagawa ST, Sartor O, Eiber M, et al.. [doi:10.1016/s0140-6736(26)02150-1](https://doi.org/10.1016/s0140-6736(26)02150-1) · [PubMed 43098150](https://pubmed.ncbi.nlm.nih.gov/43098150/)

**Score 10**: journal tier 5 (+10); 3 records named (+3); no abstract indexed yet (-3).

Suggested id `paper-tagawa-psmaddition-metastatic-prostate-cancer-lancet-2026`, paperType `basic` (a guess), journals `lancet`. Would link to cancers: `prostate`; trials: `psmaddition`; pathways: `prostate-cancer-signalling`.

_No abstract indexed yet: read the paper before writing anything._

## 32. Chlorophyllin for Toxic Effect Prevention During Total Neoadjuvant Therapy in Rectal Cancer

JAMA Oncology, 2026-11-25. Unknown. [doi:10.1001/jamaoncol.2026.5134](https://doi.org/10.1001/jamaoncol.2026.5134) · [PubMed 43084256](https://pubmed.ncbi.nlm.nih.gov/43084256/)

**Score 8**: journal tier 4 (+8); 3 records named (+3); no abstract indexed yet (-3).

Suggested id `paper-anon-chlorophyllin-toxic-effect-prevention-jama-oncology-2026`, paperType `basic` (a guess), journals `jama-oncology`. Would link to cancers: `colorectal`, `rectal-cancer`; trials: `nct06162650`.

_No abstract indexed yet: read the paper before writing anything._

## 33. Smoking Cessation Among Underserved Patients Referred for Lung Cancer Screening: Research Summary

JAMA, 2026-11-24. Unknown. [doi:10.1001/jama.2026.17345](https://doi.org/10.1001/jama.2026.17345) · [PubMed 42832211](https://pubmed.ncbi.nlm.nih.gov/42832211/)

**Score 8**: journal tier 5 (+10); 1 record named (+1); no abstract indexed yet (-3).

Suggested id `paper-anon-smoking-cessation-underserved-referred-jama-2026`, paperType `translational` (a guess), journals `jama`. Would link to cancers: `lung-cancer`.

_No abstract indexed yet: read the paper before writing anything._

## 34. A reminder to clean your (perivascular) gutters: Dissolving PVS collagen enhances anti-glioma immunity

Cancer Cell, 2026-11-01. Lad M, Sati A, Aghi MK. [doi:10.1016/j.ccell.2026.10.014](https://doi.org/10.1016/j.ccell.2026.10.014) · [PubMed 43078103](https://pubmed.ncbi.nlm.nih.gov/43078103/)

**Score 7**: journal tier 4 (+8); 2 records named (+2); short abstract: news, commentary or a brief (-3).

Suggested id `paper-lad-reminder-clean-your-perivascular-cancer-cell-2026`, paperType `basic` (a guess), journals `cancer-cell`. Would link to cancers: `glioblastoma`; pathways: `glioma-signalling`.

> In this issue of Cancer Cell, Cheng et al. reveal an acidosis-GPR4-collagen axis in the perivascular space of high-grade glioma that constrains antitumor immunity. Disrupting this axis boosts CD8 + T cell infiltration and prolongs survival in mouse models, highlighting the importance of stromal cells in the tumor microenvironment.

## 35. Early breast cancer: ESMO Clinical Practice Guideline for diagnosis, treatment and follow-up

Annals of Oncology, 2026-11-01. Trapani D, Brunt AM, Dawood S, et al.. [doi:10.1016/j.annonc.2026.11.003](https://doi.org/10.1016/j.annonc.2026.11.003) · [PubMed 43085660](https://pubmed.ncbi.nlm.nih.gov/43085660/)

**Score 7**: journal tier 4 (+8); 2 records named (+2); no abstract indexed yet (-3).

Suggested id `paper-trapani-early-breast-cancer-esmo-annals-of-oncology-2026`, paperType `guideline` (a guess), journals `annals-of-oncology`. Would link to cancers: `breast-cancer`; pathways: `breast-cancer-signalling`.

_No abstract indexed yet: read the paper before writing anything._

## 36. Genetic differences shape the metabolic fates of tumors

Science, 2026-11-26. Ng SQ, Tam WL. [doi:10.1126/science.aem8439](https://doi.org/10.1126/science.aem8439) · [PubMed 43097648](https://pubmed.ncbi.nlm.nih.gov/43097648/)

**Score 7**: journal tier 5 (+10); short abstract: news, commentary or a brief (-3).

Suggested id `paper-ng-genetic-differences-shape-metabolic-science-2026`, paperType `basic` (a guess), journals `science`. No record named in the title or abstract.

> Distinct genetic alterations program metabolism to support liver tumor growth or immune evasion

## 37. Life-saving cancer drug pumped out by a plant

Nature, 2026-11-27. Unknown. [doi:10.1038/d41586-026-03801-w](https://doi.org/10.1038/d41586-026-03801-w) · [PubMed 43104107](https://pubmed.ncbi.nlm.nih.gov/43104107/)

**Score 7**: journal tier 5 (+10); no abstract indexed yet (-3).

Suggested id `paper-anon-life-saving-cancer-drug-nature-2026`, paperType `basic` (a guess), journals `nature`. No record named in the title or abstract.

_No abstract indexed yet: read the paper before writing anything._

## 38. Megaloblastic anemia mimicking acute myeloid leukemia by flow cytometry

Blood, 2026-11-26. Rieu JB, Faurel A. [doi:10.1182/blood.2026035936](https://doi.org/10.1182/blood.2026035936) · [PubMed 43097407](https://pubmed.ncbi.nlm.nih.gov/43097407/)

**Score 7**: journal tier 4 (+8); 2 records named (+2); no abstract indexed yet (-3).

Suggested id `paper-rieu-megaloblastic-anemia-mimicking-acute-blood-2026`, paperType `basic` (a guess), journals `blood`. Would link to cancers: `leukaemia`; pathways: `aml-signalling`.

_No abstract indexed yet: read the paper before writing anything._

## 39. UK AI breast cancer screening trial

The Lancet Oncology, 2026-11-01. Kirby T. [doi:10.1016/s1470-2045(26)00661-3](https://doi.org/10.1016/s1470-2045(26)00661-3) · [PubMed 43098166](https://pubmed.ncbi.nlm.nih.gov/43098166/)

**Score 7**: journal tier 4 (+8); 2 records named (+2); no abstract indexed yet (-3).

Suggested id `paper-kirby-breast-cancer-screening-lancet-oncology-2026`, paperType `basic` (a guess), journals `lancet-oncology`. Would link to cancers: `breast-cancer`; pathways: `breast-cancer-signalling`.

_No abstract indexed yet: read the paper before writing anything._

## 40. CXXC1 breaks the IRF4 self-regulatory loop in myeloma

Blood, 2026-11-26. Neri P. [doi:10.1182/blood.2026036189](https://doi.org/10.1182/blood.2026036189) · [PubMed 43097412](https://pubmed.ncbi.nlm.nih.gov/43097412/)

**Score 6**: journal tier 4 (+8); 1 record named (+1); no abstract indexed yet (-3).

Suggested id `paper-neri-cxxc1-breaks-irf4-self-blood-2026`, paperType `basic` (a guess), journals `blood`. Would link to targets: `irf4`.

_No abstract indexed yet: read the paper before writing anything._

## 41. Longitudinal Data Reveal Clinical and Molecular Correlates of Cancer Cachexia

Cancer Discovery, 2026-11-25. Unknown. [doi:10.1158/2159-8290.cd-rw2026-106](https://doi.org/10.1158/2159-8290.cd-rw2026-106) · [PubMed 43082055](https://pubmed.ncbi.nlm.nih.gov/43082055/)

**Score 6**: journal tier 4 (+8); 1 record named (+1); no abstract indexed yet (-3).

Suggested id `paper-anon-longitudinal-data-reveal-clinical-cancer-discovery-2026`, paperType `translational` (a guess), journals `cancer-discovery`. Would link to pathways: `cachexia-biology`.

_No abstract indexed yet: read the paper before writing anything._
