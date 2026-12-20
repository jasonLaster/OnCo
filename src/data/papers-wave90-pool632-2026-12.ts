import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const trialLink = (id: string) => ({ label: `ClinicalTrials.gov ${id}`, url: registry(id).url });
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

function article(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  year: number,
  registrations: string[],
): Pick<PaperInput, "kind" | "paperType" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links" | "registrations"> {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper",
    paperType: "rct",
    year,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: journal, url: `https://doi.org/${doi}` }, paperLink(pmid), { label: "Full text", url }, ...registrations.map(trialLink)],
    registrations: registrations.map(registry),
  };
}

export const trialsWave90Pool632: TrialInput[] = [
  {
    kind: "trial",
    id: "lim-ovarian-hipec",
    name: "Ovarian Cancer Cytoreductive Surgery With or Without HIPEC (NCT01091636)",
    nct: "NCT01091636",
    asOf,
    phase: "2/3",
    status: "negative",
    yearReported: 2022,
    enrolled: 184,
    sponsor: "National Cancer Center, Korea",
    allocation: { method: "randomized", ratio: "1:1", masking: "single-blind", sites: 2 },
    setting: "Stage III or IV primary advanced epithelial ovarian cancer with residual tumour under 1 cm after primary or interval cytoreductive surgery: intraoperative cisplatin HIPEC versus surgery without HIPEC",
    tldr: "In a two-centre Korean randomised trial of 184 women with stage III or IV ovarian cancer, adding heated intraperitoneal cisplatin (HIPEC) to cytoreductive surgery did not improve overall progression-free or overall survival, though an unstratified subgroup analysis suggested longer survival after interval cytoreductive surgery.",
    summary: "Lim and colleagues randomly assigned 184 women at two South Korean centres with stage III or IV primary advanced epithelial ovarian cancer and residual tumour under 1 cm after primary (n = 107) or interval (n = 77) cytoreductive surgery to intraoperative cisplatin HIPEC (75 mg/m2 at 41.5 °C for 90 minutes; n = 92) or no HIPEC (n = 92), followed by adjuvant chemotherapy in both arms.\n\nAt a median follow-up of 69.4 months (145 progressions), the trial missed its primary endpoint: median progression-free survival was 19.8 months with HIPEC versus 18.8 months in the control group (P = 0.43), and median overall survival was 69.5 versus 61.3 months (P = 0.52). In the unstratified subgroup undergoing interval cytoreductive surgery after neoadjuvant chemotherapy (n = 77), median PFS was 17.4 versus 15.4 months (HR 0.60, 95% CI 0.37 to 0.99, P = 0.04) and median OS was 61.8 versus 48.2 months (HR 0.53, 95% CI 0.29 to 0.96, P = 0.04), whereas no benefit was seen after primary cytoreductive surgery (median PFS 23.9 vs 29.7 months). Grade 3 or 4 adverse events occurred in 93.5% versus 87.0% of patients, with higher grade 3 or 4 electrolyte disturbance (80.4% vs 44.6%, P < 0.001) and any-grade acute kidney injury (20.7% vs 6.5%, P = 0.005) in the HIPEC arm.",
    result: "Adding HIPEC to cytoreductive surgery did not improve overall PFS (19.8 vs 18.8 months, P = 0.43) or OS (69.5 vs 61.3 months, P = 0.52); in the unstratified interval cytoreductive surgery subgroup, PFS HR was 0.60 (P = 0.04) and OS HR was 0.53 (P = 0.04).",
    arms: [
      { name: "Cytoreductive surgery plus intraoperative cisplatin HIPEC (75 mg/m2, 41.5 °C, 90 min)", role: "experimental", n: 92 },
      { name: "Cytoreductive surgery without HIPEC", role: "active-comparator", n: 92 },
    ],
    cancers: ["ovarian"],
    drugs: ["cisplatin"],
    keyPapers: ["paper-lim-ovarian-hipec-jamasurg-2022", "paper-kov-hipec-quality-of-life"],
    links: [trialLink("NCT01091636"), paperLink("35262624"), { label: "PubMed Central (QoL report)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9250851/" }],
  },
];

export const papersWave90Pool632: PaperInput[] = [
  {
    ...article("35246418", "PMC8900028", "10.1136/bmjopen-2021-053083", "BMJ Open", 2022, ["NCT00134030"]),
    id: "paper-hazewinkel-euramos1-multistate-2022",
    name: "Disease progression in osteosarcoma: a multistate model for the EURAMOS-1 randomised clinical trial",
    authors: "Hazewinkel AD, Lancia C, Anninga J, et al.",
    studyRole: "secondary-analysis",
    participants: 1631,
    trials: ["euramos-1"],
    cancers: ["osteosarcoma"],
    drugs: ["methotrexate", "doxorubicin", "cisplatin", "ifosfamide", "etoposide", "peginterferon-alfa-2b"],
    analysisTiming: { medianFollowUpMonths: 60, population: "Metastases-free resected osteosarcoma subset of EURAMOS-1 (n = 1,631 of 2,260 registered)" },
    tldr: "In a multistate model of 1,631 metastases-free osteosarcoma patients from EURAMOS-1, axial tumour site strongly predicted local recurrence and subsequent death, poor histological response strongly predicted new metastases with a hazard that declined over time, and age under 12 had lower initial event risk but higher risk of death after relapse.",
    summary: "Hazewinkel and colleagues fitted a seven-state, ten-transition multistate Cox regression model to 1,631 metastases-free patients with resected high-grade osteosarcoma from the phase 3 EURAMOS-1 trial (combining randomised and non-randomised patients because primary analyses showed no benefit from experimental postoperative regimens), followed from surgery for a median of 5 years (maximum 9 years).\n\nOverall, 526 patients had a first intermediate event—local recurrence (n = 61), new metastatic disease (n = 407), both simultaneously (n = 35), or secondary malignancy (n = 23)—and 305 died (280 after an intermediate event and 25 directly after surgery). Axial tumour site versus non-proximal limb site strongly increased the hazard of local recurrence (HR 10.837, 95% CI 8.458 to 13.885), death after local recurrence (HR 11.535, 95% CI 6.113 to 21.767), and event-free death (HR 6.919, 95% CI 4.497 to 10.65). Poor histological response (≥10% viable tumour) increased new metastatic disease (initial HR 5.814, 95% CI 5.314 to 6.361; time-varying effect 0.986, 95% CI 0.985 to 0.987) and local recurrence (HR 1.755, 95% CI 1.444 to 2.133). Intralesional versus wide/radical excision increased local recurrence (HR 2.082, 95% CI 1.32 to 3.285) and second metastatic relapse (HR 4.095, 95% CI 2.609 to 6.428).",
    findings: [
      "Among 1,631 metastases-free resected osteosarcoma patients followed from surgery (median 5 years), 526 had an intermediate event (407 new metastases, 61 local recurrence, 35 both, 23 secondary malignancy) and 305 died.",
      "Axial tumour site versus other limb site was associated with higher hazards of local recurrence (HR 10.837, 95% CI 8.458 to 13.885), event-free death (HR 6.919, 95% CI 4.497 to 10.65), and death after local recurrence (HR 11.535, 95% CI 6.113 to 21.767), and lower hazard of new metastatic disease (HR 0.700, 95% CI 0.564 to 0.869).",
      "Poor histological response (≥10% viable tumour) was associated with higher hazards of new metastatic disease (constant HR 5.814, 95% CI 5.314 to 6.361, declining over time with time-effect HR 0.986, 95% CI 0.985 to 0.987), local recurrence (HR 1.755, 95% CI 1.444 to 2.133), combined local recurrence and new metastasis (HR 3.818, 95% CI 2.856 to 5.104), and secondary malignancy (HR 2.072, 95% CI 1.479 to 2.904).",
      "Patients aged under 12 versus 12 to 18 had lower hazards of local recurrence (HR 0.662, 95% CI 0.509 to 0.861) and new metastatic disease (HR 0.798, 95% CI 0.724 to 0.88), but higher hazard of death after local recurrence (HR 2.401, 95% CI 1.517 to 3.799).",
    ],
    whatItMeans: "Prognostic factors in resected osteosarcoma act differently across disease stages: axial tumours carry the highest risk of local failure and poor histological response drives early metastatic relapse, while relapse in younger children carries high mortality despite lower initial recurrence rates.",
    caveats: [
      "Secondary prognostic multistate analysis combining randomised and non-randomised metastases-free EURAMOS-1 patients; estimates are observational prognostic associations rather than randomised treatment effects.",
      "Of 1,631 patients, 1,264 were complete cases and missing predictor values (up to 19% for tumour volume, plus 16 unknown excisions) were handled with 10-fold multiple imputation.",
      "Histological response violated proportional hazards for Surgery → new metastatic disease and New metastatic disease → death and was modelled with an exponential time interaction; in the Results text, the worked formula prints 0.985 instead of Table 2's 0.986 for the time-varying effect, and prose rounds several Table 2–3 confidence bounds slightly differently.",
    ],
  },
  {
    ...article("35247871", "PMC9058904", "10.1016/j.esmoop.2022.100410", "ESMO Open", 2022, ["NCT02125461"]),
    id: "paper-senan-pacific-stage-iiia-n2-2022",
    name: "Outcomes with durvalumab after chemoradiotherapy in stage IIIA-N2 non-small-cell lung cancer: an exploratory analysis from the PACIFIC trial",
    authors: "Senan S, Özgüroğlu M, Daniel D, et al.",
    studyRole: "secondary-analysis",
    participants: 713,
    trials: ["pacific"],
    cancers: ["nsclc"],
    drugs: ["durvalumab"],
    analysisTiming: { medianFollowUpMonths: 25.2, dataCutoff: "2018-03-22", population: "Intention-to-treat subgroups with stage IIIA-N2 (n = 287) or without stage IIIA-N2 (n = 426) NSCLC" },
    tldr: "In a post hoc exploratory analysis of PACIFIC, consolidation durvalumab after chemoradiotherapy was associated with longer PFS, OS, and TTDM and higher ORR than placebo in both stage IIIA-N2 (n = 287) and non-IIIA-N2 (n = 426) unresectable stage III NSCLC, with broadly similar safety.",
    summary: "Senan and colleagues report a post hoc exploratory analysis of the phase 3 PACIFIC trial (n = 713) comparing consolidation durvalumab versus placebo after platinum-based concurrent chemoradiotherapy in patients with stage IIIA-N2 NSCLC (n = 287: 197 durvalumab, 90 placebo) and without stage IIIA-N2 NSCLC (n = 426: 279 durvalumab, 147 placebo).\n\nAt the primary PFS cut-off (13 February 2017; median follow-up 14.5 months), unstratified PFS favoured durvalumab in both stage IIIA-N2 (HR 0.46, 95% CI 0.33 to 0.65) and non-IIIA-N2 (HR 0.62, 95% CI 0.48 to 0.80) subgroups, as did TTDM (HR 0.45 and 0.63) and ORR (33.5% vs 15.7% in IIIA-N2; 24.8% vs 16.2% in non-IIIA-N2). At the primary OS cut-off (22 March 2018; median follow-up 25.2 months), unstratified OS HR was 0.56 (95% CI 0.39 to 0.79) in stage IIIA-N2 and 0.78 (95% CI 0.57 to 1.06) in non-IIIA-N2. Grade 3 or 4 all-causality adverse events occurred in 34.9% versus 24.7% (IIIA-N2) and 31.1% versus 30.3% (non-IIIA-N2), and discontinuations due to adverse events in 16.4% versus 9.0% and 14.6% versus 10.3%.",
    findings: [
      "At the primary PFS cut-off (median follow-up 14.5 months), PFS HR for durvalumab versus placebo was 0.46 (95% CI 0.33 to 0.65) in stage IIIA-N2 (n = 287) and 0.62 (95% CI 0.48 to 0.80) in non-IIIA-N2 NSCLC (n = 426).",
      "At the primary OS cut-off (median follow-up 25.2 months), OS HR was 0.56 (95% CI 0.39 to 0.79) in stage IIIA-N2 and 0.78 (95% CI 0.57 to 1.06) in non-IIIA-N2 NSCLC.",
      "Time to death or distant metastasis HR was 0.45 (95% CI 0.30 to 0.69) in stage IIIA-N2 and 0.63 (95% CI 0.45 to 0.88) in non-IIIA-N2; ORR among response-assessable patients was 33.5% vs 15.7% and 24.8% vs 16.2%.",
      "In the as-treated population, grade 3 or 4 all-causality adverse events occurred in 34.9% vs 24.7% (stage IIIA-N2) and 31.1% vs 30.3% (non-IIIA-N2); any-grade pneumonitis/radiation pneumonitis occurred in 36.9% vs 27.0% and 31.8% vs 23.4%.",
    ],
    whatItMeans: "The benefit of consolidation durvalumab after concurrent chemoradiotherapy in PACIFIC was consistent in unresectable stage IIIA-N2 NSCLC as well as other stage III subgroups, though these post hoc analyses do not directly compare chemoradiotherapy plus durvalumab with surgical approaches.",
    caveats: [
      "Post hoc, exploratory subgroup analysis of PACIFIC using unstratified Cox models without formal interaction testing or multiplicity control; PACIFIC enrolled only patients judged unresectable.",
      "Data are from the earlier primary PFS (13 February 2017) and primary OS (22 March 2018) cut-offs rather than the later 5-year PACIFIC update; baseline imbalances existed within the placebo arm (more men and fewer prior cCRT responses in stage IIIA-N2).",
      "ORR includes unconfirmed responses in response-assessable patients; PFS and OS Kaplan–Meier medians are plotted in Figures 1–2 rather than printed in text tables.",
    ],
  },
  {
    ...article("35262624", "PMC8908225", "10.1001/jamasurg.2022.0143", "JAMA Surgery", 2022, ["NCT01091636"]),
    id: "paper-lim-ovarian-hipec-jamasurg-2022",
    name: "Survival After Hyperthermic Intraperitoneal Chemotherapy and Primary or Interval Cytoreductive Surgery in Ovarian Cancer: A Randomized Clinical Trial",
    authors: "Lim MC, Chang SJ, Park B, et al.",
    studyRole: "primary-report",
    participants: 184,
    trials: ["lim-ovarian-hipec"],
    cancers: ["ovarian"],
    drugs: ["cisplatin"],
    analysisTiming: { medianFollowUpMonths: 69.4, dataCutoff: "2020-01-10", population: "Intention-to-treat population (n = 184)" },
    tldr: "In a two-centre Korean randomised trial of 184 women with stage III or IV ovarian cancer, adding cisplatin HIPEC to cytoreductive surgery did not improve overall PFS or OS; in the unstratified interval cytoreductive surgery subgroup, both PFS and OS favoured HIPEC.",
    summary: "Lim and colleagues randomly assigned 184 Korean women with stage III or IV primary advanced epithelial ovarian cancer and residual tumour under 1 cm after primary (n = 107) or interval (n = 77) cytoreductive surgery to intraoperative cisplatin HIPEC (75 mg/m2 at 41.5 °C for 90 minutes; n = 92) or control without HIPEC (n = 92).\n\nAfter a median follow-up of 69.4 months (145 progressions), the trial missed its primary endpoint: median PFS was 19.8 months with HIPEC versus 18.8 months in the control group (P = 0.43), and median OS was 69.5 versus 61.3 months (P = 0.52). In the unstratified subgroup undergoing interval cytoreductive surgery after neoadjuvant chemotherapy (n = 77), median PFS was 17.4 versus 15.4 months (HR 0.60, 95% CI 0.37 to 0.99, P = 0.04) and median OS was 61.8 versus 48.2 months (HR 0.53, 95% CI 0.29 to 0.96, P = 0.04). After primary cytoreductive surgery (n = 107), median PFS was 23.9 versus 29.7 months and median OS was 71.3 months versus not reached. Grade 3 or 4 adverse events occurred in 86 (93.5%) versus 80 (87.0%) patients, with significantly more grade 3 or 4 electrolyte disturbance (80.4% vs 44.6%, P < 0.001) and any-grade acute kidney injury (20.7% vs 6.5%, P = 0.005) with HIPEC.",
    findings: [
      "Primary endpoint was not met: overall median PFS was 19.8 months (IQR 13.7 to 55.4) with HIPEC versus 18.8 months (IQR 13.0 to 43.2) in the control group (P = 0.43; 145 progressions).",
      "Overall median OS was 69.5 months with HIPEC versus 61.3 months in the control group (P = 0.52).",
      "In the unstratified interval cytoreductive surgery subgroup (n = 77: 34 HIPEC, 43 control), median PFS was 17.4 vs 15.4 months (HR 0.60, 95% CI 0.37 to 0.99, P = 0.04) and median OS was 61.8 vs 48.2 months (HR 0.53, 95% CI 0.29 to 0.96, P = 0.04); in primary cytoreductive surgery (n = 107), median PFS was 23.9 vs 29.7 months.",
      "Grade 3 or 4 adverse events occurred in 86/92 (93.5%) with HIPEC versus 80/92 (87.0%) in control, with higher grade 3 or 4 electrolyte disturbance (74 [80.4%] vs 41 [44.6%], P < 0.001), grade 3 or 4 bowel fistula/perforation/leakage (5 [5.4%] vs 0), and any-grade acute kidney injury (19 [20.7%] vs 6 [6.5%], P = 0.005).",
    ],
    whatItMeans: "Adding cisplatin HIPEC did not improve survival across all women undergoing cytoreductive surgery for advanced ovarian cancer and increased electrolyte and kidney toxicities; any benefit appeared confined to the unstratified interval cytoreductive surgery subgroup after neoadjuvant chemotherapy.",
    caveats: [
      "The trial missed its primary overall PFS endpoint (P = 0.43); randomisation was not stratified by primary versus interval cytoreductive surgery, FIGO stage, or BRCA/HRD status, resulting in baseline imbalances (more primary CRS and stage III in the HIPEC arm).",
      "Small two-centre single-blind trial in South Korea (n = 184); 87 of 92 (94.6%) patients assigned to HIPEC actually received HIPEC, and overall PFS and OS hazard ratios are not printed in the main text or abstract.",
      "Subgroup analyses within the interval cytoreductive surgery cohort were exploratory and unadjusted for multiple testing; post-publication letters in JAMA Surgery (PMIDs 35895050, 35895070, 35895071) discussed trial methodology and interpretation.",
    ],
  },
  {
    ...article("35275991", "PMC9365376", "10.1158/1078-0432.CCR-21-2840", "Clinical Cancer Research", 2022, ["NCT02075840"]),
    id: "paper-dziadziuszko-alex-cfdna-2022",
    name: "Circulating Cell-free DNA as a Prognostic Biomarker in Patients with Advanced ALK+ Non–small Cell Lung Cancer in the Global Phase III ALEX Trial",
    authors: "Dziadziuszko R, Peters S, Mok T, et al.",
    studyRole: "biomarker-substudy",
    participants: 276,
    trials: ["alex"],
    cancers: ["nsclc"],
    drugs: ["alectinib", "crizotinib"],
    analysisTiming: { medianFollowUpMonths: 48.2, dataCutoff: "2019-11-29", population: "Biomarker-evaluable population of ALEX with baseline plasma cfDNA (n = 276 of 303 randomised)" },
    tldr: "In a retrospective biomarker analysis of 276 patients in the phase 3 ALEX trial, higher baseline plasma cfDNA (>11.53 ng/mL) was independently associated with shorter PFS and OS in both alectinib and crizotinib arms, while alectinib prolonged PFS over crizotinib in both cfDNA subgroups.",
    summary: "Dziadziuszko and colleagues retrospectively evaluated baseline plasma circulating cell-free DNA (cfDNA) in 276 of 303 randomised patients with untreated advanced ALK-positive NSCLC from the phase 3 ALEX trial (137 alectinib, 139 crizotinib; median cfDNA 11.53 ng/mL, range 1.6 to 64.5), using the November 30, 2018 cut-off for PFS, ORR, and DoR and the November 29, 2019 cut-off for OS.\n\nAlectinib prolonged investigator-assessed PFS compared with crizotinib in both the ≤median cfDNA subgroup (HR 0.38, 95% CI 0.23 to 0.61, P < 0.0001) and the >median cfDNA subgroup (HR 0.43, 95% CI 0.29 to 0.65, P < 0.0001). Higher baseline cfDNA (>median vs ≤median) was associated with shorter PFS in both unadjusted and multivariate analyses in the alectinib arm (adjusted HR 2.04, 95% CI 1.07 to 3.89, P = 0.0305) and crizotinib arm (adjusted HR 1.83, 95% CI 1.11 to 3.00, P = 0.0169), and with shorter immature OS (alectinib adjusted HR 2.52, 95% CI 1.08 to 5.88, P = 0.0333; crizotinib adjusted HR 2.63, 95% CI 1.27 to 5.47, P = 0.0096). ORR did not differ significantly by cfDNA level in either arm.",
    findings: [
      "Alectinib versus crizotinib investigator-assessed PFS HR was 0.38 (95% CI 0.23 to 0.61, P < 0.0001; median NE vs 14.8 months) in the ≤median cfDNA subgroup (n = 138) and 0.43 (95% CI 0.29 to 0.65, P < 0.0001; median 14.8 vs 8.6 months) in the >median cfDNA subgroup (n = 138).",
      "Baseline cfDNA >median versus ≤median was associated with higher progression risk in both arms: alectinib unadjusted HR 1.94 (P = 0.0071) and adjusted HR 2.04 (95% CI 1.07 to 3.89, P = 0.0305); crizotinib unadjusted HR 2.10 (P = 0.0001) and adjusted HR 1.83 (95% CI 1.11 to 3.00, P = 0.0169).",
      "In immature 5-year OS data (29 November 2019 cut-off), >median versus ≤median cfDNA was associated with lower survival probability in both arms: alectinib adjusted HR 2.52 (95% CI 1.08 to 5.88, P = 0.0333) and crizotinib adjusted HR 2.63 (95% CI 1.27 to 5.47, P = 0.0096).",
      "Investigator-assessed ORR did not differ significantly between ≤median and >median cfDNA in the alectinib arm (88.7% [n = 62] vs 86.6% [n = 67], P = 0.9191) or crizotinib arm (80.3% [n = 71] vs 72.3% [n = 65], P = 0.3720).",
    ],
    whatItMeans: "Baseline plasma cfDNA concentration appears to be a prognostic marker of tumour burden and shorter progression-free and overall survival in advanced ALK-positive NSCLC regardless of ALK inhibitor, rather than a predictive marker selecting between alectinib and crizotinib.",
    caveats: [
      "Retrospective, exploratory biomarker analysis of 276 of 303 ALEX patients (27 samples unavailable) using the sample median (11.53 ng/mL) as cut-off without prospective validation or multiplicity adjustment.",
      "Overall survival data from the November 29, 2019 cut-off remain immature, with medians not estimable in both ≤median arms and in the >median alectinib arm.",
      "Within the >median cfDNA subgroup, the alectinib arm had slightly higher rates of baseline CNS lesions (47.9% vs 41.8%) and TP53 mutations (44.8% vs 32.8%) than the crizotinib arm; PFS, ORR, and DoR were investigator-assessed.",
    ],
  },
];
