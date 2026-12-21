import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
function published(pmcid: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper" as const, asOf,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: "Full text at PubMed Central", url }],
  };
}

export const papersPool708: PaperInput[] = [
  {
    ...published("PMC4948023"), id: "paper-wang-ki67-weekly-platinum",
    name: "Value of Ki-67 expression in triple-negative breast cancer before and after neoadjuvant chemotherapy with weekly paclitaxel plus carboplatin",
    authors: "Wang RX, Chen S, Jin X, Shao ZM", journal: "Scientific Reports", year: 2016,
    doi: "10.1038/srep30091", pmid: "27426056", paperType: "observational", studyRole: "biomarker-substudy",
    cancers: ["tnbc"], drugs: ["paclitaxel", "carboplatin"], participants: 280,
    analysisTiming: { medianFollowUpMonths: 39 },
    cohorts: [{ name: "Shanghai phase II study, triple-negative subset", n: 280, role: "study-cohort",
      subgroups: [{ label: "Pathological complete response", n: 95 }, { label: "Residual disease", n: 185 }] }],
    biomarkerDefinitions: [{ name: "Ki-67", method: "Immunohistochemistry, percentage of nuclei staining positive among at least 1000 cells", timepoint: "Before chemotherapy and at surgery in residual tumours" }],
    tldr: "In this breast cancer study, patients whose tumours had higher levels of the growth marker Ki-67 before chemotherapy more often had no invasive cancer left at surgery.",
    summary: "Women with stage II or III triple-negative breast cancer received weekly paclitaxel and carboplatin. Pathologists checked the breast and lymph nodes for invasive cancer at surgery. Women with residual disease then received anthracycline chemotherapy. The researchers followed patients from surgery until relapse or death.",
    findings: [
      "At surgery, 95 of 280 patients had a pathological complete response. This occurred in 14 of 99 in the low Ki-67 group, 25 of 85 in the middle group and 56 of 96 in the high group.",
      "Over a median follow-up of 39 months, 4 of 95 patients with a complete response and 60 of 185 with residual disease had a recurrence.",
      "Among women with residual disease, a larger fall in Ki-67 was associated with longer relapse-free survival. The adjusted hazard ratio was 0.986 (95% confidence interval 0.978 to 0.994). Baseline and postoperative Ki-67 considered separately were not significant in the multivariable model."
    ],
    whatItMeans: "The change in Ki-67 may give information about prognosis when invasive cancer remains. Everyone received the same preoperative chemotherapy, so the study cannot tell which regimen to choose.",
    caveats: [
      "The text and Table 1 differ on where a Ki-67 value of 50% falls. Table 3 includes four involved nodes in its highest category while the prose says more than four.",
      "The authors describe logistic regression for complete response but label the ratios as hazard ratios. Their effect measure is unclear."
    ],
  },
  {
    ...published("PMC7072175"), id: "paper-koch-parsortix-ctc-detection",
    name: "Pre-Analytical and Analytical Variables of Label-Independent Enrichment and Automated Detection of Circulating Tumor Cells in Cancer Patients",
    authors: "Koch C, Joosse SA, Schneegans S, et al.", journal: "Cancers", year: 2020,
    doi: "10.3390/cancers12020442", pmid: "32069934", paperType: "methods", studyRole: "primary-report",
    cancers: ["breast-cancer"],
    cohorts: [
      { name: "Cassette comparison in metastatic breast cancer", role: "comparison", n: 37, description: "43 samples including repeat visits" },
      { name: "Blood tubes in metastatic lung and gastrointestinal cancer", role: "validation", n: 13 },
      { name: "Manual and semi-automated screening in metastatic breast cancer", role: "comparison", n: 16, description: "27 samples including some from the cassette comparison" }
    ],
    tldr: "The way a laboratory processed blood affected how many circulating tumour cells it found in samples from people with metastatic cancer.",
    summary: "Koch and colleagues compared filters with different gap sizes using paired blood samples from people with metastatic breast cancer. They also compared blood collection tubes in people with lung or gastrointestinal cancer and tested semi-automated cell counting against manual review.",
    findings: ["Combining both filters, the team detected at least one circulating tumour cell in 12 of 37 patients and in 14 of 43 samples.", "Manual and semi-automated counts agreed exactly in 20 of 27 samples."],
    whatItMeans: "The study helps laboratories compare methods. It did not test whether acting on the counts helps patients live longer.",
    caveats: ["Some patients contributed more than one sample. The percentage printed for the semi-automated method disagrees with the reported count of 14 positive samples out of 27."],
  },
  {
    ...published("PMC7043949"), id: "paper-park-single-port-mastectomy",
    name: "Development of Robotic Mastectomy Using a Single-Port Surgical Robot System",
    authors: "Park HS, Lee J, Lee H, et al.", journal: "Journal of Breast Cancer", year: 2020,
    doi: "10.4048/jbc.2020.23.e3", pmid: "32140275", paperType: "case-report", studyRole: "primary-report",
    participants: 1, cancers: ["breast-cancer"],
    tldr: "Surgeons used a single-port robot to remove both breasts while preserving the nipples in one woman with ductal carcinoma in situ.",
    summary: "The team placed implants immediately after surgery. Pathology showed ductal carcinoma in situ in both breasts. The patient had a minor burn on the right breast and no major immediate complication.",
    findings: ["Surgery including reconstruction took 619 minutes. The patient went home on day 15.", "She returned on day 55 with redness and warmth in the right breast. Symptoms subsided after one day of antibiotics, dressings and drainage."],
    whatItMeans: "This case describes the operation and the care the patient needed afterwards.",
    caveats: ["One case cannot establish the complication rate or compare long-term cancer outcomes with other operations."],
  },
];

export const linksPool708: Record<string, string[]> = {
  tnbc: ["paper-wang-ki67-weekly-platinum"],
  "breast-cancer": ["paper-koch-parsortix-ctc-detection"],
  dcis: ["paper-park-single-port-mastectomy"],
};
