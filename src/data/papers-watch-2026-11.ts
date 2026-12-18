import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-11-03";
type P = Omit<PaperInput, "kind" | "asOf"> & { asOf?: string };
const p = (x: P): PaperInput => ({ kind: "paper", asOf, ...x });

/**
 * Papers added from the landmark-paper watch (scripts/landmark-papers.ts, weekly from 3 November 2026), and the paper
 * whose absence prompted it. Each DOI was resolved through Crossref and its PubMed id through PubMed's own DOI index
 * on the day (Europe PMC's search was unavailable on 3 November); figures and claims are taken from the abstract only.
 *
 * The regulatory T cell paper (owner ask of 1 November 2026, "map new cancer research as it is published"): the abstract
 * states no patient numbers and does not name the PI3K-delta inhibitor used in mice, so the record carries neither.
 */
export const papersWatch202611: PaperInput[] = [
  p({ id: "paper-gamble-preinvasive-treg-axis-lung-cancer-interception-nature-2026", name: "A preinvasive regulatory T cell axis for lung cancer interception",
    tldr: "Before lung cancer becomes invasive, a family of immune-dampening cells (effector regulatory T cells) builds up in the precancerous airway lining and in the blood, and rising levels marked people whose early cancers grew fast. In mice, blocking the PI3K-delta signal these cells depend on reduced lung tumours.",
    summary: "A study led from the UCL Cancer Institute, University College London, of how the T cell network changes as non-small-cell lung cancer develops, in patients with preinvasive lung lesions followed by autofluorescence bronchoscopy and CT imaging. The team profiled immune cells across tissues and blood with several molecular methods.\n\nEffector regulatory CD4 T cells expressing the transcription factor BATF accumulated in high-grade premalignant airway lesions and were clonally related to effector regulatory T cells circulating in the blood. Circulating levels rose as preinvasive lesions progressed, so the process could be followed with a blood sample, and the emergence of this clonally coordinated circuit defined rapid progression in patients whose early-stage cancer was found by CT screening.\n\nIn mice, carcinogen-driven lung tumour formation set up a matching preinvasive regulatory T cell axis across blood, airways and draining lymph nodes, ending in an expansion of BATF-positive regulatory T cells in the lung and in immature tertiary lymphoid structures around the airways rich in them. Inhibiting PI3K-delta prevented those structures forming, lowered regulatory T cells in blood and lung, raised local conventional type 1 dendritic cells (cDC1s) and reduced lung tumour incidence and size. The authors propose the network as a way both to track and to target preinvasive immune regulation for lung cancer interception.",
    journal: "Nature", year: 2026, doi: "10.1038/s41586-026-11066-6", pmid: "42844481",
    authors: "Gamble S, Whiteman ZE, Peinador-Marín C, et al.", paperType: "translational", changedPractice: false,
    findings: [
      "Effector regulatory T cells expressing BATF accumulated in high-grade premalignant airway lesions and were clonally related to effector regulatory T cells in the blood.",
      "Circulating effector regulatory T cells rose progressively during preinvasive progression, allowing lung tumour development to be tracked in peripheral blood.",
      "Emergence of the clonally coordinated effector regulatory T cell circuit defined rapid progression in patients with early-stage non-small-cell lung cancer detected during CT screening.",
      "In carcinogen-exposed mice, PI3K-delta inhibition abrogated regulatory T cell-rich immature tertiary lymphoid structures, reduced circulating and lung regulatory T cells, increased local cDC1 dendritic cells and reduced lung tumour incidence and size.",
    ],
    whatItMeans: "Late-stage lung cancer is rarely curable, so the authors look for ways to act before a cancer becomes invasive. This paper points to two things that could move the fight earlier. First, a blood signal: immune cells that suppress the response to the tumour rise as precancerous airway lesions progress, which could one day help decide which screen-detected nodules or lesions need treatment now. Second, a target: in mice, blocking the PI3K-delta signal these cells use prevented the immune changes and reduced tumours. Neither is a test or a treatment yet; both need trials in people at high risk.",
    caveats: [
      "The interception result (fewer and smaller lung tumours) is in mice only; no prevention trial in people is reported.",
      "The abstract gives no patient numbers, no accuracy figures for the blood signal and does not name the PI3K-delta inhibitor or its dose, so OnCo carries none.",
      "PI3K-delta inhibitors licensed for blood cancers cause immune-related side effects such as colitis and liver inflammation (see the PIK3CD record), which would weigh heavily in healthy people at risk.",
    ],
    links: [{ label: "Nature 2026", url: "https://doi.org/10.1038/s41586-026-11066-6" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/42844481/" }],
    cancers: ["lung-cancer", "nsclc"], targets: ["pik3cd"], technologies: ["low-dose-ct-screening"], pathways: ["tumor-microenvironment"],
    terms: ["t-cell", "tertiary-lymphoid-structures", "dysplasia", "bronchoscopy"], institutions: ["uclh"], journals: ["nature"],
    bottlenecks: ["b-tme-immunosuppression"], related: ["idea-field-interception", "cure-paths"], tags: ["landmark-watch", "interception", "regulatory-t-cells"] }),

  // ---- Watch of 16 to 23 November 2026 (pull request 490), written 25 November 2026. Each DOI was resolved through
  // Crossref and each PubMed id through Europe PMC and PubMed E-utilities on the day, and the abstract read as raw
  // text from PubMed; every figure below is the abstract's. Registry facts are from the ClinicalTrials.gov API.
  p({ id: "paper-pace-nodes-early-adverse-events-lancet-oncol-2026", asOf: "2026-11-25",
    name: "Prostate and pelvic nodal stereotactic body radiotherapy (SBRT) versus prostate-only SBRT for high-risk, localised prostate cancer (PACE-NODES): early adverse event results from an international, open-label, phase 3, randomised controlled trial",
    aka: ["PACE-NODES early adverse events"],
    tldr: "In men with high-risk prostate cancer having five sessions of stereotactic radiotherapy, also treating the pelvic lymph nodes caused more short-term bowel side effects (28.0 against 21.3 percent) and no more urinary ones. Side effects peaked at two weeks and were similar by twelve weeks. Whether treating the nodes controls the cancer better is not yet known.",
    summary: "PACE-NODES is a phase 3, open-label, randomised trial at 47 hospitals in the UK, Ireland and New Zealand in men with high-risk localised prostate cancer (Gleason score 8 to 10, stage T3a to T4, or prostate-specific antigen above 20 ng/mL) who were planned for at least 12 months of hormone therapy. Men were assigned 1:1 to stereotactic body radiotherapy to the prostate alone (36.25 Gy) or to the prostate and pelvic lymph nodes (36.25 Gy to the prostate and 25 Gy to the nodes), each in five fractions on alternate days. The primary endpoint, time to biochemical or clinical failure, is not yet mature. This paper is the preplanned safety analysis of secondary endpoints, analysed by the treatment men received.\n\nBetween 9 September 2022 and 31 July 2025, 1,166 men were randomised, 583 to each group, at a median age of 72.7 years. Eighteen did not receive radiotherapy, and a further 60 (17 assigned to prostate-only treatment and 43 to prostate and nodal treatment) did not receive the radiotherapy they were allocated, mostly where planning constraints were not met. The analysis covers 555 men who received prostate-only treatment and 511 who received prostate and nodal treatment and had completed acute follow-up, at a median follow-up of 13.8 months.\n\nGrade 2 or worse gastrointestinal events within 12 weeks occurred in 118 of 555 men (21.3 percent) after prostate-only treatment and 143 of 511 (28.0 percent) after prostate and nodal treatment, a difference of 6.7 percentage points (95% CI 1.6 to 11.9; p=0.011; odds ratio 1.44, 95% CI 1.09 to 1.91). Grade 2 or worse genitourinary events occurred in 223 (40.2 percent) and 183 (35.8 percent), 4.4 percentage points fewer with nodal treatment (95% CI 10.2 fewer to 1.5 more; p=0.14). Both kinds of event peaked at 2 weeks and were low and similar between groups at 12 weeks, and there were no treatment-related deaths. Follow-up continues for late side effects and cancer control.",
    journal: "The Lancet Oncology", year: 2026, doi: "10.1016/s1470-2045(26)00465-1", pmid: "43063962",
    authors: "Pathmanathan A, Jain S, Cafferty FH, et al.", paperType: "rct", changedPractice: false, participants: 1166,
    studyDesign: {
      allocation: { method: "randomized", masking: "open-label", ratio: "1:1", sites: 47, assignmentNote: "Acute safety by treatment received among those completing acute follow-up." },
      arms: [
        { name: "Prostate-only stereotactic radiotherapy", role: "active-comparator", n: 583 },
        { name: "Prostate and pelvic nodal stereotactic radiotherapy", role: "experimental", n: 583 },
      ],
    },
    studyRole: "secondary-analysis",
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT05613023", url: "https://clinicaltrials.gov/study/NCT05613023", relation: "primary-study", statedIn: "abstract" }],
    analysisTiming: { medianFollowUpMonths: 13.8 },
    findings: [
      "Grade 2 or worse gastrointestinal events within 12 weeks: 118 of 555 (21.3 percent) with prostate-only stereotactic radiotherapy against 143 of 511 (28.0 percent) with prostate and pelvic nodal treatment; difference 6.7 percentage points (95% CI 1.6 to 11.9; p=0.011), odds ratio 1.44 (1.09 to 1.91).",
      "Grade 3 gastrointestinal events: 8 men (1.4 percent) with prostate-only treatment and 11 (2.2 percent) with nodal treatment; one grade 4 event (0.2 percent), in the prostate-only group.",
      "Grade 2 or worse genitourinary events: 223 of 555 (40.2 percent) against 183 of 511 (35.8 percent), not significantly different (p=0.14; odds ratio 0.83, 95% CI 0.65 to 1.06); grade 3 events in 7 men (1.3 percent) and 2 men (0.4 percent), with no grade 4 events.",
      "Genitourinary and gastrointestinal events peaked at 2 weeks and were low and similar between groups at 12 weeks; there were no treatment-related deaths.",
      "Patient-reported bowel function at 4 weeks: an important decrease in 208 of 379 (54.9 percent) after prostate-only treatment and 239 of 365 (65.5 percent) after nodal treatment.",
      "Moderate or severe urinary symptoms at 4 weeks were reported by 312 of 431 (72.4 percent) and 284 of 395 (71.9 percent), and the fall in overall health score was similar in the two groups.",
    ],
    whatItMeans: "Radiotherapy for high-risk prostate cancer usually takes several weeks. PACE-NODES tests a five-session course, and asks whether the pelvic lymph nodes should be treated as well as the prostate. This first report is about safety only. Treating the nodes meant more bowel side effects in the first weeks, about 28 men in 100 against 21 in 100 having moderate or worse problems, and urinary side effects were no more common. In both groups side effects peaked at two weeks and had settled to low, similar levels by twelve weeks. The trial has not yet reported how well either approach controls the cancer, so it does not yet settle whether five-session treatment, with or without the nodes, should be used for high-risk disease.",
    caveats: [
      "We reviewed the abstract only. The full text was not available to us.",
      "The bowel and urinary questionnaires had different numbers of respondents. The abstract gives no denominator for the overall health scores.",
      "The primary endpoint, time to biochemical or clinical failure, is not mature; this report cannot say whether nodal treatment improves cancer control.",
      "Only side effects within 12 weeks are reported. Late bowel and urinary effects, which can appear months or years after radiotherapy, need the longer follow-up the authors say is continuing.",
      "The analysis is by treatment received, not by assigned group: 43 men assigned to nodal treatment and 17 assigned to prostate-only treatment did not receive their allocated radiotherapy, mostly because planning constraints could not be met.",
      "The trial was open label, so patients and clinicians knew which treatment was given when side effects were reported.",
    ],
    links: [{ label: "The Lancet Oncology 2026", url: "https://doi.org/10.1016/s1470-2045(26)00465-1" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/43063962/" }, { label: "ClinicalTrials.gov NCT05613023", url: "https://clinicaltrials.gov/study/NCT05613023" }],
    cancers: ["prostate-high-risk", "prostate"], technologies: ["sbrt", "androgen-deprivation"], trials: ["pace-nodes", "pace-b"], terms: ["hypofractionation"],
    institutions: ["icr-london", "prostate-cancer-uk"], journals: ["lancet-oncology"], tags: ["landmark-watch", "radiotherapy", "prostate"] }),

  p({ id: "paper-forte-long-term-follow-up-blood-2026", asOf: "2026-11-25",
    name: "Carfilzomib-based strategies in transplant-eligible multiple myeloma: long-term follow-up of the phase 2 FORTE trial",
    aka: ["FORTE long-term follow-up"],
    tldr: "After about eight years of follow-up in a trial for newly diagnosed multiple myeloma, carfilzomib, lenalidomide and dexamethasone with a stem cell transplant held the disease longest: a median of 98 months, against 70 months for the same drugs without a transplant and 67 months for a cyclophosphamide version. Adding carfilzomib to lenalidomide maintenance also lengthened remission.",
    summary: "FORTE is a randomised phase 2 trial in patients aged 65 or under with newly diagnosed multiple myeloma who were eligible for transplant. The first randomisation compared carfilzomib-lenalidomide-dexamethasone followed by autologous stem cell transplantation (KRd-ASCT), twelve cycles of the same triplet without transplant (KRd12), and carfilzomib-cyclophosphamide-dexamethasone followed by transplant (KCd-ASCT). Eligible patients were then randomised a second time to maintenance with carfilzomib for two years plus lenalidomide until progression (KR) or lenalidomide alone until progression (R). This paper reports extended follow-up, a median of 99 months from the first randomisation and 85 months from the second.\n\nKRd-ASCT gave a median progression-free survival of 98 months, against 70 months with KRd12 (hazard ratio 0.71, p=0.027) and 67 months with KCd-ASCT (hazard ratio 0.66, p=0.006). Time to second progression also favoured KRd-ASCT over KRd12 (hazard ratio 0.65, p=0.02) and over KCd-ASCT (hazard ratio 0.68, p=0.04). Overall survival was better with KRd-ASCT than with KCd-ASCT (76 against 68 percent at eight years; hazard ratio 0.65, p=0.04); the abstract reports no overall survival comparison between KRd-ASCT and KRd12.\n\nIn the maintenance comparison, KR improved progression-free survival over lenalidomide alone (hazard ratio 0.67, p=0.02), with a time-dependent effect that persisted up to two years after carfilzomib was stopped, and no difference in time to second progression or overall survival. The median duration of measurable residual disease negativity was 50.5 months with KR and 38 months with R. The cumulative incidence of second primary malignancies was 6 percent.",
    journal: "Blood", year: 2026, doi: "10.1182/blood.2026035635", pmid: "43038178",
    authors: "Bertuglia G, D'Agostino M, Rota-Scalabrini D, et al.", paperType: "rct", changedPractice: false,
    findings: [
      "Median follow-up was 99 months from the first randomisation and 85 months from the second.",
      "Median progression-free survival: 98 months with KRd plus transplant, 70 months with twelve cycles of KRd (hazard ratio 0.71, p=0.027) and 67 months with KCd plus transplant (hazard ratio 0.66, p=0.006).",
      "Time to second progression favoured KRd plus transplant over KRd12 (hazard ratio 0.65, p=0.02) and over KCd plus transplant (hazard ratio 0.68, p=0.04).",
      "Eight-year overall survival was 76 percent with KRd plus transplant against 68 percent with KCd plus transplant (hazard ratio 0.65, p=0.04).",
      "Carfilzomib-lenalidomide maintenance improved progression-free survival over lenalidomide alone (hazard ratio 0.67, p=0.02), with no difference in time to second progression or overall survival.",
      "In the abstract's words, carfilzomib-lenalidomide maintenance \"significantly increased rate of measurable residual disease (MRD) conversion (sHR 0.47, p=0.03) during active treatment, and reduced MRD resurgence (sHR 0.53, p=0.001) versus R\"; median duration of MRD negativity was 50.5 against 38 months.",
      "MRD-negative patients had longer progression-free survival with carfilzomib-lenalidomide (hazard ratio 0.60, p=0.031); MRD-positive patients benefited mainly while carfilzomib was being given (hazard ratio 0.46, p=0.05).",
      "The cumulative incidence of second primary malignancies was 6 percent.",
    ],
    whatItMeans: "For people with newly diagnosed myeloma who are fit for a stem cell transplant, this is long follow-up of a trial that used carfilzomib where most regimens use bortezomib. It supports two things. First, the transplant still added something: the same three drugs held the disease for a median of 98 months with a transplant and 70 months without. Second, adding two years of carfilzomib to lenalidomide maintenance lengthened remission, though it has not lengthened life so far. None of the trial's regimens included a CD38 antibody such as daratumumab, which is part of today's standard first treatment, so the trial does not tell us how these approaches compare with current four-drug care.",
    caveats: ["The full text of this paper was not available to us. The result figures recorded for it come from its abstract alone, and anything the abstract leaves out is not recorded here.", 
      "FORTE is a phase 2 trial; its registered primary outcome was the rate of at least a very good partial response, and the abstract does not say which of the long-term comparisons were prespecified.",
      "The abstract gives no patient numbers per arm and no confidence intervals; the registry records 477 participants enrolled.",
      "No arm contained a CD38 antibody, so the results do not show how carfilzomib-based treatment compares with daratumumab-containing quadruplets.",
      "The maintenance benefit is in progression-free survival only; no difference in time to second progression or overall survival was seen.",
      "The abstract does not report cardiovascular or other toxicity apart from second primary malignancies.",
    ],
    links: [{ label: "Blood 2026", url: "https://doi.org/10.1182/blood.2026035635" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/43038178/" }, { label: "ClinicalTrials.gov NCT02203643", url: "https://clinicaltrials.gov/study/NCT02203643" }],
    cancers: ["myeloma-transplant-eligible", "multiple-myeloma"], drugs: ["carfilzomib", "lenalidomide", "dexamethasone", "cyclophosphamide"], technologies: ["autologous-stem-cell-transplant"],
    trials: ["forte-myeloma"], terms: ["mrd-negativity-myeloma", "maintenance-therapy"], journals: ["blood"], tags: ["landmark-watch", "myeloma"] }),

  p({ id: "paper-potter-ct-screening-small-cell-lung-cancer-jama-oncol-2026", asOf: "2026-11-25",
    name: "Computed Tomography Screening and Small Cell Lung Cancer Stage Shift and Survival",
    tldr: "Among 17,099 older Americans diagnosed with small-cell lung cancer, the 5.5 percent who had a screening CT scan in the year before diagnosis were less often found with cancer that had already spread (44.2 against 70.4 percent) and more were alive three years later (28.0 against 10.8 percent). The groups were compared after the fact, so this does not prove screening was the cause.",
    summary: "A retrospective cohort study using Medicare data linked to the Surveillance, Epidemiology, and End Results cancer registries. It identified patients in the United States aged 65 to 78 who were diagnosed with small-cell lung cancer from 2015 to 2021, with follow-up through 2022. Patients who had one or more low-dose CT lung cancer screening examinations in the 12 months before diagnosis formed the screened group; all others formed the unscreened group. The primary outcomes were stage at diagnosis and overall survival after diagnosis.\n\nOf 17,099 patients (median age 72.0 years; 52.6 percent female), 949 (5.5 percent) were in the screened group and 16,150 (94.5 percent) in the unscreened group. Distant disease at diagnosis was found in 419 of 949 screened patients (44.2 percent) against 11,376 of 16,150 unscreened patients (70.4 percent; P<.001). Three-year overall survival was 28.0 percent (95% CI 24.9 to 31.2) in the screened group against 10.8 percent (95% CI 10.3 to 11.3) in the unscreened group (P<.001). Both findings were consistent in a propensity score-matched analysis.\n\nThe authors conclude that receipt of lung cancer screening was associated with a shift toward earlier-stage small-cell lung cancer at diagnosis and with improved overall survival.",
    journal: "JAMA Oncology", year: 2026, doi: "10.1001/jamaoncol.2026.4667", pmid: "43056109",
    authors: "Potter AL, Kothagundla S, Ananthanarayanan A, et al.", paperType: "observational", changedPractice: false, participants: 17099,
    findings: [
      "17,099 Medicare beneficiaries aged 65 to 78 were diagnosed with small-cell lung cancer from 2015 to 2021; 949 (5.5 percent) had at least one low-dose CT screening examination in the 12 months before diagnosis.",
      "Distant disease at diagnosis: 419 of 949 (44.2 percent) screened against 11,376 of 16,150 (70.4 percent) unscreened (P<.001).",
      "Three-year overall survival: 28.0 percent (95% CI 24.9 to 31.2) screened against 10.8 percent (95% CI 10.3 to 11.3) unscreened (P<.001).",
      "Both findings were consistent in a propensity score-matched analysis.",
    ],
    whatItMeans: "Screening trials showed that low-dose CT lowers deaths from lung cancer overall, but small-cell lung cancer grows fast and it has been unclear whether screening finds it in time to matter. In this study of US Medicare patients, those whose small-cell cancer was diagnosed within a year of a screening scan were less often diagnosed after it had spread, and more of them were alive at three years. This is an association in records, not a trial: it cannot separate the effect of screening from differences between people who attend screening and people who do not.",
    caveats: [
      "Retrospective and observational. People who attend screening differ from those who do not in health and in access to care; propensity score matching adjusts only for what was measured.",
      "Survival was counted from diagnosis. Finding a cancer earlier lengthens survival measured this way even if the date of death does not change (lead-time bias), and the abstract reports overall survival, not deaths from lung cancer in a screened population.",
      "Only 5.5 percent of patients were in the screened group, and the screened group is defined by a scan in the year before diagnosis, not by whether the scan found the cancer.",
      "The cohort is Medicare beneficiaries aged 65 to 78; the abstract does not address younger people eligible for screening.",
    ],
    links: [{ label: "JAMA Oncology 2026", url: "https://doi.org/10.1001/jamaoncol.2026.4667" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/43056109/" }],
    cancers: ["sclc", "lung-cancer"], technologies: ["low-dose-ct-screening"], terms: ["stage-shift", "lead-time-bias", "screening"],
    journals: ["jama-oncology"], tags: ["landmark-watch", "screening", "lung"] }),

  p({ id: "paper-irma-partial-breast-irradiation-jco-2026", asOf: "2026-11-25",
    name: "Partial-Breast Irradiation Versus Whole-Breast Irradiation for Low-Risk Invasive Breast Carcinoma: 5-Year Results of the Multicenter, Randomized, Phase III IRMA Trial",
    aka: ["IRMA trial 5-year results"],
    tldr: "In 3,309 patients with low-risk breast cancer, ten twice-daily radiotherapy treatments to part of the breast were compared with radiotherapy to the whole breast. At five years the cancer had come back in the treated breast in 1.0 percent against 0.8 percent. The trial's formal test that the shorter treatment is no worse was not met, although the difference was under 0.2 percentage points.",
    summary: "IRMA is a randomised phase 3 trial at 35 centres that asked whether external beam accelerated partial-breast irradiation gives local control that is non-inferior to whole-breast irradiation. Patients aged 49 or over with invasive breast cancer, resection margins of at least 2 mm, a tumour of 3 cm or less and pN0 to pN1 nodal status were assigned 1:1 to whole-breast irradiation or to partial-breast irradiation of 38.5 Gy in 10 fractions given twice daily. Neither patients nor investigators were masked. The primary endpoint was ipsilateral breast tumour recurrence in a modified intention-to-treat analysis. The design assumed a five-year recurrence rate of 4 percent with whole-breast treatment and aimed to exclude a 2 percent increase, with a non-inferiority margin for the hazard ratio of 1.5.\n\nBetween 2007 and 2019, 3,309 patients were randomised, 1,652 to partial-breast and 1,657 to whole-breast irradiation; 84 were excluded from the analysis. At a median follow-up of 97.5 months, the five-year cumulative incidence of recurrence in the treated breast was 1.0 percent (95% CI 0.6 to 1.6) with partial-breast irradiation and 0.8 percent (95% CI 0.5 to 1.4) with whole-breast irradiation. The hazard ratio was 1.18 (90% CI 0.63 to 2.20), and the upper confidence limit crossed the prespecified margin.\n\nThe authors conclude that formal statistical non-inferiority was not demonstrated, that the absolute difference was less than 0.2 percent, and that external beam partial-breast irradiation is a reasonable clinical alternative to whole-breast irradiation for low-risk patients.",
    journal: "Journal of Clinical Oncology", year: 2026, doi: "10.1200/jco-26-00969", pmid: "43044095",
    authors: "Meduri B, Baldissera A, Iotti C, et al.", paperType: "rct", changedPractice: false, participants: 3309,
    studyDesign: {
      allocation: { method: "randomized", ratio: "1:1", masking: "open-label", sites: 35 },
      arms: [
        { name: "Accelerated partial-breast irradiation", role: "experimental", n: 1652 },
        { name: "Whole-breast irradiation", role: "active-comparator", n: 1657 },
      ],
    },
    studyRole: "primary-report",
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT01803958", url: "https://clinicaltrials.gov/study/NCT01803958", relation: "primary-study", statedIn: "abstract" }],
    analysisTiming: { medianFollowUpMonths: 97.5 },
    findings: [
      "3,309 patients were randomised between 2007 and 2019 (1,652 to accelerated partial-breast irradiation, 1,657 to whole-breast irradiation); 84 were excluded from the analysis; median follow-up was 97.5 months.",
      "Five-year cumulative incidence of ipsilateral breast tumour recurrence: 1.0 percent (95% CI 0.6 to 1.6) with partial-breast irradiation against 0.8 percent (95% CI 0.5 to 1.4) with whole-breast irradiation.",
      "Hazard ratio for partial-breast against whole-breast irradiation 1.18 (90% CI 0.63 to 2.20); the upper limit crossed the non-inferiority margin of 1.5, so formal non-inferiority was not demonstrated.",
      "The design had assumed a five-year recurrence rate of 4 percent with whole-breast irradiation; the observed rate was 0.8 percent.",
    ],
    whatItMeans: "After a lumpectomy for a small, low-risk breast cancer, radiotherapy can be given to the whole breast or only to the area around where the tumour was. In this large trial the cancer came back in the treated breast in about 1 in 100 patients within five years whichever was used. Recurrences were far rarer than the trial had planned for (it assumed 4 percent with whole-breast treatment), and its statistical test did not formally confirm that partial-breast treatment is no worse; the authors still judge it a reasonable alternative for low-risk patients. The schedule tested was twice a day for ten treatments, and this abstract does not report how the breast looked or felt afterwards, which is where an earlier trial of the same schedule found a disadvantage.",
    caveats: [
      "We reviewed the abstract only. The full text was not available to us.",
      "The abstract reports 84 exclusions without giving the numbers left in each arm. The rounded recurrence rates cannot establish the exact absolute difference.",
      "Non-inferiority was not formally demonstrated: the upper limit of the 90% confidence interval for the hazard ratio (2.20) exceeds the prespecified margin of 1.5.",
      "The observed recurrence rate was far below the 4 percent the design assumed, and the confidence interval for the hazard ratio is wide (0.63 to 2.20).",
      "The abstract reports no late toxicity, cosmetic or patient-reported outcomes. RAPID, which used the same twice-daily 38.5 Gy schedule, found worse late toxicity and cosmesis than whole-breast treatment.",
      "Results are at five years, from a trial that recruited from 2007 to 2019; breast recurrences can occur later.",
      "The trial was open label, and the abstract does not give the whole-breast schedule used.",
    ],
    links: [{ label: "Journal of Clinical Oncology 2026", url: "https://doi.org/10.1200/jco-26-00969" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/43044095/" }, { label: "ClinicalTrials.gov NCT01803958", url: "https://clinicaltrials.gov/study/NCT01803958" }],
    cancers: ["breast-cancer"], trials: ["irma-apbi", "rapid", "import-low", "nsabp-b39"], terms: ["partial-breast-irradiation", "non-inferiority"],
    journals: ["jco"], tags: ["landmark-watch", "radiotherapy", "breast"] }),

  p({ id: "paper-miglioretti-medical-imaging-childhood-brain-tumour-risk-jama-2026", asOf: "2026-11-25",
    name: "Medical Imaging and Pediatric and Adolescent Brain Tumor Risk",
    tldr: "In 3.7 million children followed in the United States and Ontario, the risk of a brain tumour rose with the radiation dose the brain received from medical scans. Exposure comparable to one head CT was associated with about 8 extra brain tumours per 10,000 children by age 21, roughly one for every 1,266 head CT scans. The authors call for scans to be clinically justified and the dose kept low.",
    summary: "A retrospective cohort study of children born from 1996 through 2016 who were enrolled from birth in six US health care systems or in Ontario, Canada, and were alive and free of cancer at age 2. Follow-up ran to 31 December 2017 at the US sites and 31 December 2024 in Ontario. The exposure was the cumulative radiation dose to the brain from medical imaging, lagged by two years; the outcome was a new brain or other central nervous system tumour.\n\nAmong 3,704,860 children followed for 45,671,641 person-years (mean 12.3 years), 1,536 brain tumours were diagnosed. The mean dose to the brain from one head CT examination was 66.2 mGy. Compared with no exposure, the hazard ratio rose with cumulative dose: 1.12 (95% CI 1.01 to 1.26) for more than 0 to less than 1 mGy, 1.71 (0.88 to 2.96) for 1 to less than 5 mGy, 1.86 (1.16 to 2.81) for 5 to less than 50 mGy, 2.30 (1.64 to 3.12) for 50 to less than 75 mGy, 2.02 (1.13 to 3.30) for 75 to less than 100 mGy, 2.81 (1.53 to 4.66) for 100 to less than 150 mGy and 3.85 (2.43 to 5.75) for 150 mGy or more. The excess relative risk per 100 mGy was 1.27 (95% CI 0.83 to 1.77; P<.001), and 1.51 (1.00 to 2.11) for aggressive histologies.\n\nBy age 21, exposure comparable to one head CT was associated with 7.9 excess brain tumours per 10,000 children, or approximately one excess tumour per 1,266 head CT examinations. The estimated population-attributable fraction was 10.1 percent (95% CI 5.8 to 14.2). The authors conclude that the findings support careful clinical justification and dose minimisation when imaging with ionising radiation is indicated in children.",
    journal: "JAMA", year: 2026, doi: "10.1001/jama.2026.20441", pmid: "43056070",
    authors: "Miglioretti DL, Alber SA, Kwan ML, et al.", paperType: "observational", changedPractice: false, participants: 3704860,
    findings: [
      "3,704,860 children were followed for 45,671,641 person-years (mean follow-up 12.3 years); 1,536 brain tumours were diagnosed.",
      "The mean radiation dose to the brain from one head CT examination was 66.2 mGy (SD 22.2).",
      "Brain tumour risk rose with cumulative dose compared with no exposure, from a hazard ratio of 1.12 (95% CI 1.01 to 1.26) below 1 mGy to 2.30 (1.64 to 3.12) at 50 to less than 75 mGy and 3.85 (2.43 to 5.75) at 150 mGy or more.",
      "Excess relative risk per 100 mGy was 1.27 (95% CI 0.83 to 1.77; P<.001) overall and 1.51 (1.00 to 2.11; P<.001) for aggressive histologies.",
      "By age 21, exposure comparable to one head CT was associated with 7.9 excess brain tumours per 10,000 children, approximately one excess tumour per 1,266 head CT examinations.",
      "The estimated population-attributable fraction was 10.1 percent (95% CI 5.8 to 14.2).",
    ],
    whatItMeans: "CT scans and some other medical imaging use ionising radiation. This study of 3.7 million children found that those whose brains had received more radiation from scans were more likely to develop a brain tumour later, in step with the dose. For any one child the added risk from a single head CT is small: about 8 extra tumours for every 10,000 children scanned. The authors do not argue against scans that are needed; they call for each scan to be clinically justified and for the dose to be kept as low as possible.",
    caveats: [
      "Observational: children are scanned for a reason, and some reasons for imaging may themselves be linked to brain tumour risk. The exposure was lagged by two years, which limits but does not remove the chance that a scan prompted by early symptoms of a tumour is counted as its cause; the abstract does not describe further adjustment.",
      "The hazard ratio for the 1 to less than 5 mGy band (1.71, 95% CI 0.88 to 2.96) was not statistically significant.",
      "Follow-up at the US sites ended in 2017 and the mean follow-up was 12.3 years, so tumours arising later in adult life are not counted.",
      "The figures for excess tumours per 10,000 children and per head CT are estimates for an exposure the abstract calls \"comparable to 1 head CT\", and it gives no confidence intervals for them.",
    ],
    links: [{ label: "JAMA 2026", url: "https://doi.org/10.1001/jama.2026.20441" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/43056070/" }],
    cancers: ["brain-tumours"], technologies: ["ct"], journals: ["jama"], tags: ["landmark-watch", "risk", "imaging", "paediatric"] }),

  p({ id: "paper-etentamig-pooled-phase-1-myeloma-blood-2026", asOf: "2026-11-25",
    name: "Etentamig in Relapsed/Refractory Multiple Myeloma: Pooled Phase 1 Data of an Investigational BCMA Bispecific Antibody",
    aka: ["Etentamig pooled phase 1 data"],
    tldr: "Etentamig is an experimental antibody for multiple myeloma that links immune T cells to myeloma cells and is given by drip every three or four weeks. In 146 patients whose myeloma had returned after at least three earlier treatments, about two in three responded. Severe low white cell counts occurred in 38 percent and severe infections in 23 percent. There was no comparison group.",
    summary: "Etentamig is an investigational bispecific T-cell engager that binds B-cell maturation antigen (BCMA) and CD3. The abstract describes a low-affinity CD3 binding domain, a bivalent high-avidity BCMA binding domain and retained FcRn binding, which supports dosing every four weeks after a single step-up dose. This paper pools long-term efficacy and safety from the ongoing open-label phase 1 dose escalation and expansion study (NCT03933735) and Arm A of the phase 1b study (NCT05650632) in adults with relapsed or refractory multiple myeloma, triple-class exposure and at least three prior lines of therapy. In phase 1, patients received etentamig 60 mg every four weeks or 40 mg every three weeks; in phase 1b, a step-up dose on day 1 and 60 mg every four weeks from day 4.\n\nAmong 146 patients (median age 68 years; median of 4 prior lines, range 3 to 23), median follow-up was 13 months (range 1 to 48). Objective responses occurred in 66 percent and a very good partial response or better in 54 percent. Median duration of response and median progression-free survival were not reached. Grade 3 or 4 neutropenia occurred in 38 percent and grade 3 or 4 infection in 23 percent.\n\nIn phase 1b Arm A (23 patients), with modified dexamethasone premedication and one step-up dose, cytokine release syndrome occurred in 30 percent (26 percent grade 1 and 4 percent grade 2), with a median onset of 22.3 hours and resolution in a median of 20.7 hours.",
    journal: "Blood", year: 2026, doi: "10.1182/blood.2026034590", pmid: "43038173",
    authors: "Baljevic M, Voorhees P, Rodriguez C, et al.", paperType: "observational", changedPractice: false, participants: 146,
    findings: [
      "146 patients with relapsed or refractory multiple myeloma, triple-class exposure and at least three prior lines (median 4, range 3 to 23) were pooled from two early-phase studies; median follow-up was 13 months (range 1 to 48).",
      "Objective response in 66 percent and very good partial response or better in 54 percent.",
      "Median duration of response and median progression-free survival were not reached.",
      "Grade 3 or 4 neutropenia in 38 percent and grade 3 or 4 infection in 23 percent.",
      "In phase 1b Arm A (23 patients, one step-up dose, modified dexamethasone premedication), cytokine release syndrome occurred in 30 percent: 26 percent grade 1 and 4 percent grade 2, with median onset at 22.3 hours (range 5.5 to 29.6) and resolution in 20.7 hours (range 1.8 to 131.7).",
    ],
    whatItMeans: "Etentamig belongs to a class of antibodies that bring a patient's own T cells to myeloma cells, a class whose known risks include an immune reaction called cytokine release syndrome. It is designed to be given every four weeks after one starter dose. These early results in heavily treated patients show that about two in three responded, and in the small group given the newest dosing plan the immune reactions were mild or moderate. The results come from early trials without a comparison group; a randomised phase 3 trial against standard treatments is under way and will show whether etentamig improves on what patients can already receive.",
    caveats: ["The full text of this paper was not available to us. The result figures recorded for it come from its abstract alone, and anything the abstract leaves out is not recorded here.", 
      "Pooled, single-arm, early-phase data with no comparison group; the abstract gives no confidence intervals.",
      "Median follow-up was 13 months, and the medians for duration of response and progression-free survival had not been reached.",
      "The cytokine release syndrome figures come from 23 patients in one arm of the phase 1b study, not from the whole pooled population.",
      "The abstract calls the safety profile manageable while reporting grade 3 or 4 infection in 23 percent; it does not report deaths, treatment discontinuations or neurotoxicity.",
      "The trials are run by the drug's maker, AbbVie (the sponsor named on both registry records).",
    ],
    links: [{ label: "Blood 2026", url: "https://doi.org/10.1182/blood.2026034590" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/43038173/" }, { label: "ClinicalTrials.gov NCT03933735", url: "https://clinicaltrials.gov/study/NCT03933735" }, { label: "ClinicalTrials.gov NCT05650632", url: "https://clinicaltrials.gov/study/NCT05650632" }],
    cancers: ["myeloma-relapsed-refractory", "multiple-myeloma"], targets: ["bcma"], technologies: ["t-cell-engager"], trials: ["nct03933735", "nct06158841"], companies: ["abbvie"],
    journals: ["blood"], tags: ["landmark-watch", "myeloma", "bispecific"] }),

  p({ id: "paper-alneo-neoadjuvant-alectinib-jco-2026", asOf: "2026-11-25",
    name: "Alectinib as Neoadjuvant Treatment in Potentially Resectable Stage III Anaplastic Lymphoma Kinase-Positive Non-Small Cell Lung Cancer: ALNEO Phase II Trial (GOIRC-01-2020-ML42316)",
    aka: ["ALNEO trial"],
    tldr: "Eight weeks of alectinib tablets before surgery were tested in 33 people with stage III ALK-positive non-small-cell lung cancer that might be removable. In 14 of them (42 percent) a tenth or less of the tumour was still alive at surgery, including 4 with none, and 28 went on to have the operation. There was no comparison group, and it is too early to know the effect on survival.",
    summary: "ALNEO is an open-label, single-arm, multicentre phase 2 study in treatment-naive patients with potentially resectable stage III ALK-positive non-small-cell lung cancer. Patients received neoadjuvant alectinib 600 mg twice daily for 8 weeks, then surgery, then adjuvant alectinib for up to 96 weeks. The primary endpoint was major pathological response, defined as 10 percent or less residual viable tumour cells, assessed by blinded independent central review.\n\nFrom May 2021 to July 2024, 33 patients were enrolled; the median age was 62 years, 70 percent were female and 52 percent had never smoked. Clinical stage was IIIA in 64 percent and IIIB in 36 percent. All completed neoadjuvant treatment and 28 (85 percent) underwent surgery, most commonly lobectomy (75 percent), with complete (R0) resection in 24 (86 percent). A major pathological response was seen in 14 patients (42 percent; 95% CI 26 to 61), including four pathological complete responses (12 percent; 95% CI 3 to 28). The objective response rate was 67 percent. Adjuvant treatment was started in 26 patients (79 percent).\n\nAfter a median follow-up of 26.8 months, median event-free, disease-free and overall survival were not reached, and six patients (18 percent) had a recurrence. Grade 3 or worse adverse events occurred in 9 percent during neoadjuvant treatment and 27 percent during adjuvant treatment. The authors report that the study met its primary endpoint.",
    journal: "Journal of Clinical Oncology", year: 2026, doi: "10.1200/jco-26-00854", pmid: "43063368",
    authors: "Leonetti A, Boni L, Gnetti L, et al.", paperType: "nonrandomized-trial", changedPractice: false, participants: 33,
    studyDesign: {
      allocation: { method: "non-randomized", masking: "open-label", designType: "single-arm" },
      arms: [
        { name: "Neoadjuvant alectinib followed by surgery and adjuvant alectinib", role: "single-arm", n: 33 },
      ],
    },
    sampleFlow: [
      { stage: "Enrolled", n: 33 },
      { stage: "Underwent surgery", n: 28 },
      { stage: "Started adjuvant treatment", n: 26 },
    ],
    studyRole: "primary-report",
    analysisTiming: { medianFollowUpMonths: 26.8 },
    findings: [
      "33 treatment-naive patients with potentially resectable stage III ALK-positive non-small-cell lung cancer (64 percent stage IIIA, 36 percent stage IIIB) received alectinib 600 mg twice daily for 8 weeks before surgery; all completed neoadjuvant treatment.",
      "Major pathological response, the primary endpoint: 14 of 33 patients (42 percent; 95% CI 26 to 61), including four pathological complete responses (12 percent; 95% CI 3 to 28).",
      "28 patients (85 percent) underwent surgery, most commonly lobectomy (75 percent); R0 resection was achieved in 24 (86 percent).",
      "Objective response rate 67 percent; adjuvant alectinib was started in 26 patients (79 percent).",
      "At a median follow-up of 26.8 months, median event-free, disease-free and overall survival were not reached; six patients (18 percent) had a recurrence.",
      "Grade 3 or worse adverse events: 9 percent during neoadjuvant treatment and 27 percent during adjuvant treatment.",
    ],
    whatItMeans: "Alectinib is already given after surgery for ALK-positive lung cancer. This small trial asked whether giving it first, for eight weeks, can shrink a stage III tumour before the operation. In about four in ten patients little living tumour was left, and most patients went on to surgery. Five of the 33 did not have an operation. With no comparison group and survival results still immature, the trial shows that the approach is feasible and active, in the authors' words, and does not show that it is better than surgery followed by alectinib or than chemoradiotherapy.",
    caveats: [
      "We reviewed the abstract only. The full text was not available to us.",
      "The abstract gives no separate safety denominators for treatment before and after surgery. It does not state how many people contributed to each survival analysis.",
      "Single-arm phase 2 trial of 33 patients; there is no comparison with surgery followed by adjuvant alectinib, with chemotherapy and immunotherapy before surgery, or with chemoradiotherapy.",
      "Major pathological response is a surrogate endpoint; median event-free, disease-free and overall survival had not been reached at 26.8 months.",
      "Five patients (15 percent) did not undergo surgery; the abstract does not say why.",
      "The abstract does not state the response rate the trial needed to meet its primary endpoint.",
      "Neoadjuvant alectinib is not an approved use.",
    ],
    links: [{ label: "Journal of Clinical Oncology 2026", url: "https://doi.org/10.1200/jco-26-00854" }, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/43063368/" }, { label: "ClinicalTrials.gov NCT05015010", url: "https://clinicaltrials.gov/study/NCT05015010" }],
    cancers: ["alk-positive-nsclc", "nsclc"], drugs: ["alectinib"], targets: ["alk"], trials: ["alneo", "alina"], terms: ["neoadjuvant-adjuvant", "major-pathological-response"],
    journals: ["jco"], tags: ["landmark-watch", "lung", "neoadjuvant"] }),
];

const tAsOf = "2026-11-25";
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });
const t = (x: Omit<TrialInput, "kind" | "asOf" | "tags">): TrialInput => ({ kind: "trial", asOf: tAsOf, tags: ["landmark-watch"], ...x });

/**
 * Trial records for the papers above whose trials the corpus did not hold (checked by registry id and by name on
 * 25 November 2026). Design facts and figures are from the abstracts; sponsor, status, start date and registered
 * enrolment are from the ClinicalTrials.gov API read the same day. Registered in src/data/index.ts.
 */
export const trialsWatch202611: TrialInput[] = [
  t({ id: "pace-nodes", name: "PACE-NODES", aka: ["PACE-NODES trial"], nct: "NCT05613023", phase: "3", status: "active",
    sponsor: "Institute of Cancer Research, United Kingdom", started: "2022-09-09", startedType: "actual",
    enrolled: 1166, enrolledBasis: "randomised", enrolledNote: "1,166 men were randomly assigned between 9 September 2022 and 31 July 2025, 583 to each group (Lancet Oncology 2026); the registry entry, last updated on 19 September 2024, gives an estimated enrolment of 1,128.",
    setting: "High-risk localised prostate cancer (Gleason score 8 to 10, stage T3a to T4, or PSA above 20 ng/mL) with at least 12 months of hormone therapy planned: five-fraction stereotactic body radiotherapy to the prostate and pelvic lymph nodes against five-fraction stereotactic body radiotherapy to the prostate alone",
    tldr: "PACE-NODES asks whether men with high-risk prostate cancer do better when five sessions of stereotactic radiotherapy also treat the pelvic lymph nodes. Early results in 1,166 men show more short-term bowel side effects with the larger treatment area, and side effects were low and similar by twelve weeks. Whether it controls the cancer better is not yet known.",
    summary: "PACE-NODES is a phase 3, open-label, randomised trial run from the Institute of Cancer Research at 47 hospitals in the UK, Ireland and New Zealand, funded by Prostate Cancer UK. Men with high-risk localised prostate cancer who are planned for at least 12 months of hormone therapy are assigned 1:1 to stereotactic body radiotherapy to the prostate alone (36.25 Gy in five fractions) or to the prostate and the pelvic lymph nodes (36.25 Gy to the prostate and 25 Gy to the nodes in five fractions), on alternate days. The primary endpoint is time to biochemical or clinical failure, and it is not yet mature.\n\nThe first report, a preplanned safety analysis in The Lancet Oncology in November 2026, covers 555 men who received prostate-only treatment and 511 who received prostate and nodal treatment, at a median follow-up of 13.8 months. Grade 2 or worse gastrointestinal events within 12 weeks occurred in 21.3 percent after prostate-only treatment and 28.0 percent after nodal treatment (difference 6.7 percentage points, 95% CI 1.6 to 11.9; p=0.011). Grade 2 or worse genitourinary events occurred in 40.2 and 35.8 percent (p=0.14). Side effects peaked at 2 weeks and were low and similar between groups at 12 weeks, with no treatment-related deaths.\n\nPACE-NODES follows PACE-B, which established five-fraction stereotactic radiotherapy in low- and intermediate-risk disease. The paper states that 1,166 men were recruited by 31 July 2025 and that the trial is ongoing; the ClinicalTrials.gov entry, last updated in September 2024, still lists it as recruiting.",
    result: "Early safety analysis only (Lancet Oncology 2026): grade 2 or worse gastrointestinal events within 12 weeks in 28.0 percent with prostate and pelvic nodal treatment against 21.3 percent with prostate-only treatment (p=0.011); genitourinary events 35.8 against 40.2 percent (p=0.14); similar by 12 weeks. The primary endpoint, biochemical or clinical failure, has not been reported.",
    outcomes: [
      { endpoint: "Grade 2 or worse gastrointestinal adverse events within 12 weeks (secondary endpoint, by treatment received)", unit: "%", arms: [{ name: "Prostate-only stereotactic radiotherapy", n: 555, value: 21.3 }, { name: "Prostate and pelvic nodal stereotactic radiotherapy", n: 511, value: 28.0, note: "difference 6.7 percentage points, 95% CI 1.6 to 11.9; odds ratio 1.44, 95% CI 1.09 to 1.91" }], p: "0.011", source: "https://doi.org/10.1016/s1470-2045(26)00465-1" },
      { endpoint: "Grade 2 or worse genitourinary adverse events within 12 weeks (secondary endpoint, by treatment received)", unit: "%", arms: [{ name: "Prostate-only stereotactic radiotherapy", n: 555, value: 40.2 }, { name: "Prostate and pelvic nodal stereotactic radiotherapy", n: 511, value: 35.8, note: "odds ratio 0.83, 95% CI 0.65 to 1.06" }], p: "0.14", source: "https://doi.org/10.1016/s1470-2045(26)00465-1" },
    ],
    cancers: ["prostate-high-risk", "prostate"], technologies: ["sbrt", "androgen-deprivation"], institutions: ["icr-london", "prostate-cancer-uk"], trials: ["pace-b"], terms: ["hypofractionation"],
    keyPapers: ["paper-pace-nodes-early-adverse-events-lancet-oncol-2026"],
    links: [ct("NCT05613023"), { label: "Pathmanathan and colleagues, Lancet Oncology 2026", url: "https://doi.org/10.1016/s1470-2045(26)00465-1" }] }),

  t({ id: "forte-myeloma", name: "FORTE", aka: ["FORTE trial"], nct: "NCT02203643", phase: "2", status: "completed",
    sponsor: "Mario Boccadoro, University of Turin (sponsor-investigator, as registered)", started: "2015-02", enrolled: 477,
    setting: "Newly diagnosed multiple myeloma in transplant-eligible patients aged 65 or under: carfilzomib-lenalidomide-dexamethasone with autologous stem cell transplant, twelve cycles of the same triplet without transplant, or carfilzomib-cyclophosphamide-dexamethasone with transplant, followed by maintenance with carfilzomib plus lenalidomide or lenalidomide alone",
    tldr: "FORTE compared three carfilzomib-based first treatments for multiple myeloma in people fit for a stem cell transplant. After about eight years, carfilzomib, lenalidomide and dexamethasone with a transplant kept the disease away longest, a median of 98 months, and adding carfilzomib to lenalidomide maintenance lengthened remission further.",
    summary: "FORTE is a randomised phase 2 trial in patients aged 65 or under with newly diagnosed multiple myeloma who were eligible for transplant. The first randomisation compared carfilzomib-lenalidomide-dexamethasone followed by autologous stem cell transplantation (KRd-ASCT), twelve cycles of the same triplet without transplant (KRd12), and carfilzomib-cyclophosphamide-dexamethasone followed by transplant (KCd-ASCT). A second randomisation compared maintenance with carfilzomib for two years plus lenalidomide until progression against lenalidomide alone. The registry records 477 participants and a primary outcome of at least a very good partial response.\n\nLong-term follow-up was published in Blood in November 2026, at a median of 99 months from the first randomisation and 85 months from the second. Median progression-free survival was 98 months with KRd-ASCT, 70 months with KRd12 (hazard ratio 0.71, p=0.027) and 67 months with KCd-ASCT (hazard ratio 0.66, p=0.006). Eight-year overall survival was 76 percent with KRd-ASCT against 68 percent with KCd-ASCT (hazard ratio 0.65, p=0.04). Carfilzomib-lenalidomide maintenance improved progression-free survival over lenalidomide alone (hazard ratio 0.67, p=0.02), with no difference in time to second progression or overall survival. The cumulative incidence of second primary malignancies was 6 percent.\n\nNo arm included a CD38 antibody, so the trial does not compare these regimens with the daratumumab-containing quadruplets now used for transplant-eligible myeloma.",
    result: "At a median of 99 months: median progression-free survival 98 months with KRd plus transplant against 70 months with twelve cycles of KRd (hazard ratio 0.71, p=0.027) and 67 months with KCd plus transplant (hazard ratio 0.66, p=0.006). Carfilzomib-lenalidomide maintenance improved progression-free survival over lenalidomide alone (hazard ratio 0.67, p=0.02), with no overall survival difference.",
    outcomes: [
      { endpoint: "Median progression-free survival from first randomisation (long-term follow-up, median 99 months)", unit: "months", arms: [{ name: "KRd plus autologous transplant", value: 98 }, { name: "KRd for twelve cycles, no transplant", value: 70, note: "hazard ratio 0.71 for KRd plus transplant against this arm, p=0.027" }, { name: "KCd plus autologous transplant", value: 67, note: "hazard ratio 0.66 for KRd plus transplant against this arm, p=0.006" }], source: "https://doi.org/10.1182/blood.2026035635" },
      { endpoint: "Overall survival at 8 years", unit: "%", arms: [{ name: "KRd plus autologous transplant", value: 76 }, { name: "KCd plus autologous transplant", value: 68 }], hr: 0.65, p: "0.04", source: "https://doi.org/10.1182/blood.2026035635" },
      { endpoint: "Progression-free survival from second randomisation (maintenance)", arms: [{ name: "Carfilzomib for two years plus lenalidomide" }, { name: "Lenalidomide alone" }], hr: 0.67, p: "0.02", source: "https://doi.org/10.1182/blood.2026035635" },
    ],
    cancers: ["myeloma-transplant-eligible", "multiple-myeloma"], drugs: ["carfilzomib", "lenalidomide", "dexamethasone", "cyclophosphamide"], technologies: ["autologous-stem-cell-transplant"], terms: ["mrd-negativity-myeloma", "maintenance-therapy"],
    keyPapers: ["paper-forte-long-term-follow-up-blood-2026"],
    links: [ct("NCT02203643"), { label: "Bertuglia and colleagues, Blood 2026", url: "https://doi.org/10.1182/blood.2026035635" }] }),

  t({ id: "irma-apbi", name: "IRMA", aka: ["IRMA trial", "IRMA partial-breast irradiation trial"], nct: "NCT01803958", phase: "3", status: "negative", design: "non-inferiority", yearReported: 2026,
    sponsor: "Regione Emilia-Romagna", started: "2007-04",
    enrolled: 3309, enrolledBasis: "randomised", enrolledNote: "3,309 patients were randomly assigned between 2007 and 2019, 1,652 to partial-breast and 1,657 to whole-breast irradiation, and 84 were excluded from the analysis (JCO 2026); the registry records an actual enrolment of 3,302.",
    setting: "Low-risk invasive breast cancer after breast-conserving surgery in patients aged 49 or over (margins of at least 2 mm, tumour of 3 cm or less, pN0 to pN1): external beam accelerated partial-breast irradiation of 38.5 Gy in ten fractions twice daily against whole-breast irradiation, with ipsilateral breast tumour recurrence as the primary endpoint",
    tldr: "IRMA compared ten twice-daily radiotherapy treatments to part of the breast with radiotherapy to the whole breast after surgery for low-risk breast cancer. At five years the cancer had returned in the treated breast in about 1 percent of patients in both groups. The difference was under 0.2 percentage points, but the trial's formal test that the shorter treatment is no worse was not met.",
    summary: "IRMA is a randomised, open-label phase 3 trial at 35 centres in patients aged 49 or over with low-risk invasive breast cancer treated by breast-conserving surgery. It compared external beam accelerated partial-breast irradiation, 38.5 Gy in ten fractions given twice daily, with whole-breast irradiation. The primary endpoint was ipsilateral breast tumour recurrence, with a non-inferiority margin for the hazard ratio of 1.5; the design assumed a five-year recurrence rate of 4 percent with whole-breast treatment.\n\nBetween 2007 and 2019, 3,309 patients were randomised. At a median follow-up of 97.5 months, the five-year cumulative incidence of recurrence in the treated breast was 1.0 percent (95% CI 0.6 to 1.6) with partial-breast irradiation and 0.8 percent (95% CI 0.5 to 1.4) with whole-breast irradiation. The hazard ratio was 1.18 (90% CI 0.63 to 2.20); because the upper limit crossed the margin, formal non-inferiority was not demonstrated, which is why this record is marked negative. The authors conclude that, with an absolute difference of less than 0.2 percent, external beam partial-breast irradiation is a reasonable clinical alternative for low-risk patients.\n\nThe 2026 abstract reports no late toxicity or cosmetic outcomes. RAPID, which used the same twice-daily schedule, found recurrence non-inferior but late toxicity and cosmesis worse than with whole-breast treatment, and NSABP B-39/RTOG 0413 did not establish equivalence; the partial-breast irradiation page sets the trials side by side.",
    result: "Five-year ipsilateral breast tumour recurrence 1.0 percent with twice-daily partial-breast irradiation against 0.8 percent with whole-breast irradiation; hazard ratio 1.18 (90% CI 0.63 to 2.20), upper limit above the non-inferiority margin of 1.5, so non-inferiority was not formally demonstrated.",
    outcomes: [
      { endpoint: "Ipsilateral breast tumour recurrence at 5 years (hazard ratio with 90 percent confidence interval)", primary: true, unit: "%", arms: [{ name: "Accelerated partial-breast irradiation, 38.5 Gy in 10 twice-daily fractions", value: 1.0, note: "95 percent confidence interval 0.6 to 1.6" }, { name: "Whole-breast irradiation", value: 0.8, note: "95 percent confidence interval 0.5 to 1.4" }], hr: 1.18, ci: [0.63, 2.20], source: "https://doi.org/10.1200/jco-26-00969" },
    ],
    cancers: ["breast-cancer"], trials: ["rapid", "nsabp-b39", "import-low"], terms: ["partial-breast-irradiation", "non-inferiority"],
    keyPapers: ["paper-irma-partial-breast-irradiation-jco-2026"],
    links: [ct("NCT01803958"), { label: "Meduri and colleagues, JCO 2026", url: "https://doi.org/10.1200/jco-26-00969" }] }),

  t({ id: "alneo", name: "ALNEO", aka: ["ALNEO trial", "GOIRC-01-2020-ML42316"], nct: "NCT05015010", phase: "2", status: "positive", yearReported: 2026,
    sponsor: "Gruppo Oncologico Italiano di Ricerca Clinica", started: "2021-05-20", startedType: "actual", enrolled: 33,
    setting: "Potentially resectable stage III ALK-positive non-small-cell lung cancer, previously untreated: alectinib 600 mg twice daily for 8 weeks before surgery and for up to 96 weeks after it, single arm, with major pathological response as the primary endpoint",
    tldr: "ALNEO tested eight weeks of alectinib tablets before surgery in 33 people with stage III ALK-positive non-small-cell lung cancer that might be removable. In 14 of them (42 percent) a tenth or less of the tumour was still alive at surgery, which met the trial's goal. There was no comparison group, and it is too early to know the effect on survival.",
    summary: "ALNEO is an open-label, single-arm, multicentre phase 2 study run by the Gruppo Oncologico Italiano di Ricerca Clinica in treatment-naive patients with potentially resectable stage III ALK-positive non-small-cell lung cancer. Patients received alectinib 600 mg twice daily for 8 weeks, then surgery, then adjuvant alectinib for up to 96 weeks. The primary endpoint was major pathological response (10 percent or less residual viable tumour cells) by blinded independent central review.\n\nResults were published in the Journal of Clinical Oncology in November 2026. Of 33 patients enrolled from May 2021 to July 2024, all completed neoadjuvant treatment and 28 (85 percent) underwent surgery, with R0 resection in 24 (86 percent). A major pathological response was seen in 14 patients (42 percent; 95% CI 26 to 61), including four pathological complete responses (12 percent; 95% CI 3 to 28), and the objective response rate was 67 percent. After a median follow-up of 26.8 months, median event-free, disease-free and overall survival were not reached and six patients (18 percent) had a recurrence. Grade 3 or worse adverse events occurred in 9 percent during neoadjuvant and 27 percent during adjuvant treatment.\n\nThe authors report that the study met its primary endpoint. It has no comparison arm, so it does not show how neoadjuvant alectinib compares with surgery followed by adjuvant alectinib, the approach tested in ALINA.",
    result: "Major pathological response in 14 of 33 patients (42 percent; 95% CI 26 to 61), including 4 pathological complete responses (12 percent); 28 (85 percent) underwent surgery; median event-free and overall survival not reached at 26.8 months. Primary endpoint met; single arm.",
    outcomes: [
      { endpoint: "Major pathological response by blinded independent central review", primary: true, unit: "%", arms: [{ name: "Neoadjuvant alectinib", n: 33, value: 42, note: "14 of 33; 95% CI 26 to 61; includes 4 pathological complete responses (12 percent)" }], source: "https://doi.org/10.1200/jco-26-00854" },
    ],
    cancers: ["alk-positive-nsclc", "nsclc"], drugs: ["alectinib"], targets: ["alk"], trials: ["alina"], terms: ["neoadjuvant-adjuvant", "major-pathological-response"],
    keyPapers: ["paper-alneo-neoadjuvant-alectinib-jco-2026"],
    links: [ct("NCT05015010"), { label: "Leonetti and colleagues, JCO 2026", url: "https://doi.org/10.1200/jco-26-00854" }] }),
];
