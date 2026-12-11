/**
 * Sentences quoted from the US labels, where the label prints a KATHERINE or DESTINY-Breast05 figure that the papers'
 * abstracts do not and the full texts refused automated reading. Read from DailyMed on 2026-12-11.
 */
const checkedOn = "2026-12-11";
const KADCYLA = "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=23f3c1f4-0fc8-4804-a9e3-04cf25dd302e";
const ENHERTU = "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7e67e73e-ddf4-4e4d-8b50-09d7514910b6";

export const KADCYLA_DISCONTINUATION = { label: "Kadcyla US label (DailyMed), 6.1 Early Breast Cancer, KATHERINE", url: KADCYLA, checkedOn,
  text: "One hundred and ninety (26%) patients experienced Grade ≥ 3 adverse reactions in the KADCYLA-treated group compared with 111 (15%) patients in the trastuzumab group. One hundred and thirty-three patients (18%) discontinued KADCYLA due to an adverse reaction, compared with 15 patients (2.1%) who discontinued trastuzumab due to an adverse reaction." };

export const KADCYLA_PERTUZUMAB = { label: "Kadcyla US label (DailyMed), 14.2 Early Breast Cancer, KATHERINE", url: KADCYLA, checkedOn,
  text: "Twenty percent of patients received another HER2-targeted agent in addition to trastuzumab as a component of neoadjuvant therapy; 94% of these patients received pertuzumab." };

export const KADCYLA_STRATIFICATION = { label: "Kadcyla US label (DailyMed), 14.2 Early Breast Cancer, KATHERINE", url: KADCYLA, checkedOn,
  text: "Randomization was stratified by clinical stage at presentation, hormone receptor status, preoperative HER2-directed therapy (trastuzumab, trastuzumab plus additional HER2-directed agent[s]), and pathological nodal status evaluation after preoperative therapy." };

export const ENHERTU_DISCONTINUATION = { label: "Enhertu US label (DailyMed), 6.1 DESTINY-Breast05", url: ENHERTU, checkedOn,
  text: "Permanent discontinuation of ENHERTU due to an adverse reaction occurred in 18% of patients. The adverse reaction which resulted in permanent discontinuation of ENHERTU >2% included ILD/pneumonitis." };

export const ENHERTU_NEOADJUVANT = { label: "Enhertu US label (DailyMed), 14 DESTINY-Breast05", url: ENHERTU, checkedOn,
  text: "Neoadjuvant treatment characteristics were: 21% of patients received single HER2-targeted neoadjuvant therapy; 79% received dual HER2-targeted neoadjuvant therapy; 50% of patients received anthracyclines and 100% received taxanes as part of neoadjuvant regimen." };

export const ENHERTU_DEATHS = { label: "Enhertu US label (DailyMed), 14 DESTINY-Breast05", url: ENHERTU, checkedOn,
  text: "At the time of the IDFS analysis, a total of 47 (2.9%) patients had died across both study arms." };

export const ENHERTU_INTERIM = { label: "Enhertu US label (DailyMed), 14 DESTINY-Breast05, Table 27 footnote", url: ENHERTU, checkedOn,
  text: "The stratified log-rank test p-value is compared with the allocated alpha of 0.0183 for this interim analysis (with 74% of the planned number of events for final analysis)." };
