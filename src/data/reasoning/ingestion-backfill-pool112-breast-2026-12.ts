import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of Europe PMC fullTextXML before parsing.
// PMC4911051 3e6195b0d05bff5491e1fbe3e402738d9b6f3dcd004160964a58e725cf589c33
// PMC11727676 ee64d7d6216c309ce99ef5b4a65ec29c4d4f0f3d77d8b85fa641c6d1dffeade1
// PMC12984756 228b2cc98a8aae9b921b8cafd100bf3a63f52eb4fc4dee552e88b3ab607f9370
// PMC13473604 f9c0031a9f28bd2250fbe2097b1326ea186268c0608251263b00bc3db74ecc8a

// Subtype comparisons reuse the same tumours. The combined analysis selects
// only some datasets and only the paclitaxel arm of the BMS study.
const cohorts: Record<string, SliceAddition["cohorts"]> = {
  "tnbc-residual": [
    { id: "p112-tn-series", description: "Triple-negative breast cancer in the combined microarray and TCGA series. Availability of follow-up varied." },
    { id: "p112-tn-sites", description: "Triple-negative breast cancer with site-specific metastasis data in three public datasets.", n: 124 },
    { id: "p112-tn-md", description: "MD Anderson dataset with neoadjuvant chemotherapy response information.", n: 488 },
    { id: "p112-tn-xena", description: "XeNA dataset with neoadjuvant chemotherapy response information.", n: 122 },
    { id: "p112-tn-ispy", description: "I-SPY dataset with neoadjuvant chemotherapy response information.", n: 144 },
    { id: "p112-tn-osaka", description: "Osaka dataset with neoadjuvant chemotherapy response information.", n: 115 },
    { id: "p112-tn-bms", description: "BMS dataset with neoadjuvant chemotherapy response information.", n: 273 },
    { id: "p112-tn-md-tn", description: "MD Anderson triple-negative cases with neoadjuvant chemotherapy response information.", n: 176, containedIn: "p112-tn-md" },
    { id: "p112-tn-md-surv", description: "MD Anderson breast cancer series assessed for distant relapse after neoadjuvant chemotherapy.", overlapsWith: ["p112-tn-md"] },
    { id: "p112-tn-pooled", description: "Combined neoadjuvant series with selected datasets and the paclitaxel arm of the BMS study.", overlapsWith: ["p112-tn-md", "p112-tn-xena", "p112-tn-ispy", "p112-tn-bms"] },
    { id: "p112-tn-pooled-tn", description: "Triple-negative cases in the combined neoadjuvant analysis as reported by the authors.", n: 306, containedIn: "p112-tn-pooled" },
  ],
  "breast-surgery": [
    { id: "p112-sl-all", description: "Patients with breast cancer and complete records at Connaught Hospital in Sierra Leone from 2018 to 2021.", n: 253 },
    { id: "p112-sl-2018", description: "Connaught Hospital cohort in 2018.", containedIn: "p112-sl-all" },
    { id: "p112-sl-2019", description: "Connaught Hospital cohort in 2019.", containedIn: "p112-sl-all" },
  ],
  "breast-survivorship": [
    { id: "p112-pr-all", description: "Women with breast cancer in the linked Puerto Rico registry and insurance cohort diagnosed from 2012 to 2016.", n: 3654 },
    { id: "p112-pr-low", description: "Puerto Rico registry participants in areas with lowest to average deprivation.", n: 2123, containedIn: "p112-pr-all" },
    { id: "p112-pr-high", description: "Puerto Rico registry participants in areas with above-average to highest deprivation.", n: 1531, containedIn: "p112-pr-all" },
    { id: "p112-bh-all", description: "Women with breast cancer treated at the Clinical Centre University of Sarajevo.", n: 368 },
    { id: "p112-bh-surgery", description: "Women undergoing breast surgery in the Sarajevo series.", containedIn: "p112-bh-all" },
    { id: "p112-bh-early", description: "Women with stage I or II disease undergoing surgery in Sarajevo.", containedIn: "p112-bh-surgery" },
  ],
};

const limits = {
  tnSurv: "Follow-up and case mix varied across retrospective datasets. The time origin is unclear and the associations cannot establish a treatment benefit.",
  tnSubset: "The authors examined multiple subtypes and outcomes. A contrast selected from these comparisons needs independent confirmation.",
  tnSite: "Only cases with metastatic site information contributed. Patients could have several sites, and follow-up was not uniform.",
  tnResponse: "Subtype was measured in pretreatment tissue. Small subgroups limit precision and response at surgery cannot establish longer survival or identify the best regimen.",
  tnPost: "Response was determined at surgery. Comparing patients by this later outcome selects on events after treatment started and cannot isolate the effect of chemotherapy.",
  tnRates: "The abstract supplies the LAR rate and confidence intervals. Patients received different regimens and these subtype estimates do not establish which treatment works best.",
  tnPool: "The authors pooled selected regimens after looking at response patterns. The reported PAM50 counts do not sum to the stated triple-negative sample size.",
  tnAmbiguous: "The paper gives a different percentage for triple-negative tumours in the same sentence. The overall figure cannot reliably describe the triple-negative subgroup.",
  tnOdds: "The paper provides no confidence intervals or matching tests for these estimates in the text. Subtype comparisons against all triple-negative cases include the subtype in its own reference group.",
  slTreatment: "The table counts multiple treatments per patient. The reported case percentages do not consistently match the size of the full cohort. The paper does not give a separate denominator.",
  slDeath: "Records were selected for completeness and some patients were lost to follow-up. These are crude proportions over differing periods of observation.",
  prDelay: "The cohort required linked claims and a mammogram before biopsy. Insurance and neighbourhood may reflect other barriers to care that the model could not measure.",
  prCrude: "These percentages describe the interval from the last mammogram to pathological diagnosis among women with linked insurance records. They do not adjust for differences between groups.",
  prSurv: "These are unadjusted survival curves. Age, comorbidities and stage may differ by insurance, and the overall test cannot identify a specific pair of groups.",
  prAdjust: "The authors stratified by age after the proportional hazards assumption failed. Residual differences between insurance groups may remain even after adjustment.",
  prModifier: "The authors compared stratum estimates. They give no direct test of the difference between neighbourhood strata in the text.",
  prGap: "These are the authors’ rounded descriptions of unadjusted survival differences. The article does not specify the scale consistently or give confidence intervals for the gaps.",
  prInteraction: "The tests concern other covariates within each deprivation stratum. They do not test whether the insurance association differs between strata.",
  bhSurv: "The records come from a single referral centre. The paper did not standardise survival for age or specify a separate starting point for progression-free survival.",
  bhConflict: "Other sections give a different estimate. The Results include confidence intervals, but the paper does not reconcile the values.",
  bhWait: "These means describe care at a single centre. The authors do not specify a common starting date for these treatment intervals.",
  bhCare: "Stage, surgical eligibility and patient preference could affect the procedure selected. The study did not compare the effectiveness of the procedures.",
  bhMast: "The abstract and Results give different percentages. The mix of stages among patients undergoing surgery limits comparisons with other centres.",
  bhMedian: "The table reports whole months. A median of zero for radiotherapy does not mean patients received no treatment. Missing dates may affect which records contributed.",
  bhCompletion: "Records of treatment and dates may be incomplete. The study does not say whether side effects prevented completion or compare outcomes by duration.",
};

type Detail = [Endpoint, keyof typeof limits, string];
const readings: Record<string, Detail> = {
  "p112-tn-os-pam50": ["overall-survival", "tnSurv", "In triple-negative disease, the log-rank test of overall survival across PAM50 subtypes gave p = 0.2."],
  "p112-tn-os-tnbctype": ["overall-survival", "tnSurv", "In triple-negative disease, the log-rank test of overall survival across TNBCtype subtypes gave p = 0.19."],
  "p112-tn-os-tnbctype-4": ["overall-survival", "tnSurv", "In triple-negative disease, the log-rank test of overall survival across TNBCtype-4 subtypes gave p = 0.1."],
  "p112-tn-rfs-pam50": ["recurrence-free-survival", "tnSurv", "In triple-negative disease, the log-rank test of relapse-free survival across PAM50 subtypes gave p = 0.16."],
  "p112-tn-rfs-tnbctype": ["recurrence-free-survival", "tnSurv", "In triple-negative disease, the log-rank test of relapse-free survival across TNBCtype subtypes gave p = 0.23."],
  "p112-tn-rfs-tnbctype-4": ["recurrence-free-survival", "tnSurv", "In triple-negative disease, the log-rank test of relapse-free survival across TNBCtype-4 subtypes gave p = 0.35."],
  "p112-tn-os-bl1": ["overall-survival", "tnSubset", "Overall survival was longer for BL1 than for the remaining refined subtypes combined (p = 0.037)."],
  "p112-tn-rfs-pam-med": ["recurrence-free-survival", "tnSurv", "Neither PAM50 group reached median relapse-free survival during follow-up."],
  "p112-tn-rfs-med": ["recurrence-free-survival", "tnSubset", "Median relapse-free survival was 1.58 years for BL2, 3.47 years for LAR and 4.25 years for M under the original classifier."],
  "p112-tn-rfs-bl1": ["recurrence-free-survival", "tnSubset", "The authors described BL1 relapse-free survival as near 60% at ten years under both subtype definitions."],
  "p112-tn-os-im": ["overall-survival", "tnSurv", "The authors described the immunomodulatory subtype as having the best overall survival under the original classifier."],
  "p112-tn-os-cox": ["overall-survival", "tnSurv", "For the continuous immunomodulatory score and overall survival, the Cox likelihood ratio test gave p = 0.0742."],
  "p112-tn-rfs-im": ["recurrence-free-survival", "tnSurv", "The authors described the immunomodulatory subtype as having the best relapse-free survival under the original classifier."],
  "p112-tn-rfs-cox": ["recurrence-free-survival", "tnSurv", "For the continuous immunomodulatory score and relapse-free survival, the Cox likelihood ratio test gave p = 0.0494."],
  "p112-tn-brain": ["distant-metastasis", "tnSite", "Among cases with site information, the authors reported brain metastasis in 11% of patients with triple-negative disease."],
  "p112-tn-brain-test": ["distant-metastasis", "tnSite", "The comparison of brain metastasis across triple-negative subtypes gave p = 0.1238."],
  "p112-tn-bone": ["distant-metastasis", "tnSite", "Among cases with site information, the authors reported bone metastasis in 19% of patients with triple-negative disease."],
  "p112-tn-bone-test": ["distant-metastasis", "tnSite", "The comparison of bone metastasis across triple-negative subtypes gave p = 0.0398."],
  "p112-tn-lung": ["distant-metastasis", "tnSite", "Among cases with site information, the authors reported lung metastasis in 31% of patients with triple-negative disease."],
  "p112-tn-lung-test": ["distant-metastasis", "tnSite", "The comparison of lung metastasis across triple-negative subtypes gave p = 0.0776."],
  "p112-tn-lung-contrast": ["distant-metastasis", "tnSite", "The study reported lung metastasis in 46% of the M subtype and 25% of other subtypes combined."],
  "p112-tn-bone-contrast": ["distant-metastasis", "tnSite", "The study reported bone metastasis in 46% of the LAR subtype and 16% of other subtypes combined."],
  "p112-tn-md-pcr": ["pathologic-complete-response", "tnResponse", "In the MD Anderson dataset, pathological complete response occurred in 34% of triple-negative cases and 11% of other breast cancers."],
  "p112-tn-xena-pcr": ["pathologic-complete-response", "tnResponse", "In the XeNA dataset, pathological complete response occurred in 17% of triple-negative cases and 6% of other breast cancers."],
  "p112-tn-xena-pam50": ["pathologic-complete-response", "tnResponse", "In the XeNA dataset the authors found no significant difference in pathological complete response across PAM50 subtypes of triple-negative disease."],
  "p112-tn-xena-tnbctype-4": ["pathologic-complete-response", "tnResponse", "In the XeNA dataset the authors found no significant difference in pathological complete response across TNBCtype-4 subtypes of triple-negative disease."],
  "p112-tn-ispy-pcr": ["pathologic-complete-response", "tnResponse", "In the I-SPY dataset, pathological complete response occurred in 32% of triple-negative cases and 19% of other breast cancers."],
  "p112-tn-ispy-pam50": ["pathologic-complete-response", "tnResponse", "In the I-SPY dataset the authors found no significant difference in pathological complete response across PAM50 subtypes of triple-negative disease."],
  "p112-tn-ispy-tnbctype-4": ["pathologic-complete-response", "tnResponse", "In the I-SPY dataset the authors found no significant difference in pathological complete response across TNBCtype-4 subtypes of triple-negative disease."],
  "p112-tn-osaka-pcr": ["pathologic-complete-response", "tnResponse", "In the Osaka dataset, pathological complete response occurred in 36% of triple-negative cases and 19% of other breast cancers."],
  "p112-tn-osaka-pam50": ["pathologic-complete-response", "tnResponse", "In the Osaka dataset the authors found no significant difference in pathological complete response across PAM50 subtypes of triple-negative disease."],
  "p112-tn-osaka-tnbctype-4": ["pathologic-complete-response", "tnResponse", "In the Osaka dataset the authors found no significant difference in pathological complete response across TNBCtype-4 subtypes of triple-negative disease."],
  "p112-tn-bms-pcr": ["pathologic-complete-response", "tnResponse", "In the BMS dataset, pathological complete response occurred in 36% of triple-negative cases and 15% of other breast cancers."],
  "p112-tn-bms-pam50": ["pathologic-complete-response", "tnResponse", "In the BMS dataset the authors found no significant difference in pathological complete response across PAM50 subtypes of triple-negative disease."],
  "p112-tn-bms-tnbctype-4": ["pathologic-complete-response", "tnResponse", "In the BMS dataset the authors found no significant difference in pathological complete response across TNBCtype-4 subtypes of triple-negative disease."],
  "p112-tn-md-pam": ["pathologic-complete-response", "tnResponse", "In the MD Anderson triple-negative group the PAM50 comparison of pathological complete response gave p = 0.1135."],
  "p112-tn-md-refined": ["pathologic-complete-response", "tnResponse", "In the MD Anderson triple-negative group the TNBCtype-4 comparison of pathological complete response gave p = 0.1074."],
  "p112-tn-md-bl1": ["pathologic-complete-response", "tnSubset", "At MD Anderson, pathological complete response occurred in 49% of BL1 cases and 31% of the remaining triple-negative cases."],
  "p112-tn-drfs-status": ["distant-disease-free-survival", "tnSurv", "At MD Anderson, distant relapse-free survival was shorter with triple-negative disease than with other breast cancers."],
  "p112-tn-drfs-response": ["distant-disease-free-survival", "tnPost", "At MD Anderson, among triple-negative cases, distant relapse-free survival was longer after pathological complete response than after residual disease."],
  "p112-tn-drfs-pam": ["distant-disease-free-survival", "tnSurv", "At MD Anderson, in triple-negative disease the PAM50 comparison of distant relapse-free survival gave p = 0.41."],
  "p112-tn-drfs-refined": ["distant-disease-free-survival", "tnSurv", "At MD Anderson, in triple-negative disease the refined subtype comparison of distant relapse-free survival gave p = 0.09."],
  "p112-tn-drfs-pcr": ["distant-disease-free-survival", "tnPost", "In the MD Anderson triple-negative group with pathological complete response, estimated distant relapse-free survival at seven years was 95%."],
  "p112-tn-drfs-bl1": ["distant-disease-free-survival", "tnSubset", "In the MD Anderson triple-negative group with BL1 disease, estimated distant relapse-free survival at seven years was 72%."],
  "p112-tn-drfs-residual": ["distant-disease-free-survival", "tnPost", "In the MD Anderson triple-negative group with residual disease, median distant relapse-free survival was 2.7 years."],
  "p112-tn-drfs-bl2": ["distant-disease-free-survival", "tnSubset", "In the MD Anderson triple-negative group with BL2 disease, median distant relapse-free survival was 2.4 years."],
  "p112-tn-drfs-bound": ["distant-disease-free-survival", "tnSurv", "For unselected triple-negative cases at MD Anderson, the Results place median distant relapse-free survival beyond seven years."],
  "p112-tn-pool-compare": ["pathologic-complete-response", "tnPool", "In the pooled analysis, pathological complete response occurred in 33% of triple-negative cases and 16% of other breast cancers."],
  "p112-tn-pool-overall": ["pathologic-complete-response", "tnAmbiguous", "The pooled analysis also reports an overall response of 21% without a clear denominator."],
  "p112-tn-pool-pam": ["pathologic-complete-response", "tnPool", "In the pooled triple-negative analysis, pathological complete response occurred in 36% of basal and 20% of non-basal cases."],
  "p112-tn-pool-subtypes": ["pathologic-complete-response", "tnPool", "The pooled comparison of pathological complete response across triple-negative subtypes gave p = 0.0282."],
  "p112-tn-pool-rates": ["pathologic-complete-response", "tnRates", "In the pooled analysis, pathological complete response occurred in 41% of BL1, 18% of BL2 and 29% of LAR cases."],
  "p112-tn-pool-bl1-test": ["pathologic-complete-response", "tnSubset", "The pooled comparison of pathological complete response for BL1 versus all other subtypes gave p = 0.0256."],
  "p112-tn-pool-bl2-test": ["pathologic-complete-response", "tnSubset", "The pooled comparison of pathological complete response for BL2 versus all other subtypes gave p = 0.0185."],
  "p112-tn-pool-or-pam": ["pathologic-complete-response", "tnOdds", "Relative to all triple-negative cases, the reported odds ratios for pathological complete response were 1.17 for Basal, 0.5 for Non-basal."],
  "p112-tn-pool-or-refined": ["pathologic-complete-response", "tnOdds", "Relative to all triple-negative cases, the reported odds ratios for pathological complete response were 1.44 for BL1, 1.21 for M, 0.44 for BL2, 0.81 for LAR."],
  "p112-tn-pool-relative": ["pathologic-complete-response", "tnOdds", "The authors described pathological complete response as 2.5 times as likely in triple-negative disease as in other breast cancers."],
  "p112-sl-mast": ["treatment-received", "slTreatment", "At Connaught Hospital, the authors reported mastectomy for 120 patients (48% of cases)."],
  "p112-sl-wle": ["treatment-received", "slTreatment", "At Connaught Hospital, the authors reported wide local excision with axillary clearance for 12 patients (4.8% of cases)."],
  "p112-sl-none": ["treatment-received", "slTreatment", "At Connaught Hospital, 38 patients (15.2% of cases) did not start treatment."],
  "p112-sl-neo": ["treatment-received", "slTreatment", "At Connaught Hospital, the authors reported neoadjuvant chemotherapy for 73 patients (29.2% of cases)."],
  "p112-sl-pall": ["treatment-received", "slTreatment", "At Connaught Hospital, the authors reported palliative care for 35 patients (14% of cases)."],
  "p112-sl-adj": ["treatment-received", "slTreatment", "At Connaught Hospital, the authors reported adjuvant chemotherapy for 84 patients (33.6% of cases)."],
  "p112-sl-hormone": ["treatment-received", "slTreatment", "At Connaught Hospital, the authors reported hormonal therapy for 98 patients (39.2% of cases)."],
  "p112-sl-abroad": ["treatment-received", "slTreatment", "At Connaught Hospital, the authors reported treatment abroad for 14 patients (5.6% of cases)."],
  "p112-sl-mortality": ["overall-survival", "slDeath", "The Connaught Hospital series recorded mortality of 21.7% during the study period."],
  "p112-sl-deaths-2018": ["overall-survival", "slDeath", "The Connaught Hospital cohort in 2018 had 10 recorded deaths (27.8%)."],
  "p112-sl-deaths-2019": ["overall-survival", "slDeath", "The Connaught Hospital cohort in 2019 had 19 recorded deaths (32.8%)."],
  "p112-pr-delay-overall": ["breast-biopsy", "prCrude", "In the Puerto Rico registry cohort, 946 of 3654 women (25.89%) waited more than sixty days between mammography and pathological diagnosis."],
  "p112-pr-delay-q3": ["breast-biopsy", "prDelay", "In Puerto Rico, the adjusted odds ratio for diagnostic delay in areas with average deprivation versus the lowest deprivation was 1.64."],
  "p112-pr-delay-q4": ["breast-biopsy", "prDelay", "In Puerto Rico, the adjusted odds ratio for diagnostic delay in areas with above-average deprivation versus the lowest deprivation was 1.62."],
  "p112-pr-delay-q5": ["breast-biopsy", "prDelay", "In Puerto Rico, the adjusted odds ratio for diagnostic delay in areas with highest deprivation versus the lowest deprivation was 1.93."],
  "p112-pr-delay-private": ["breast-biopsy", "prCrude", "With private coverage in Puerto Rico, diagnostic delays occurred in 18% of the lower deprivation group and 25% of the higher deprivation group."],
  "p112-pr-delay-medicare": ["breast-biopsy", "prCrude", "With Medicare coverage in Puerto Rico, diagnostic delays occurred in 20% of the lower deprivation group and 28% of the higher deprivation group."],
  "p112-pr-delay-dual": ["breast-biopsy", "prCrude", "With dual Medicare and Medicaid coverage in Puerto Rico, diagnostic delays occurred in 32% of the lower deprivation group and 33% of the higher deprivation group."],
  "p112-pr-delay-medicaid": ["breast-biopsy", "prCrude", "With Medicaid coverage in Puerto Rico, diagnostic delays occurred in 31% of the lower deprivation group and 32% of the higher deprivation group."],
  "p112-pr-low-os-2y": ["overall-survival", "prSurv", "In Puerto Rico neighbourhoods with lowest to average deprivation, estimated survival at 2 years was 90.69% for dual coverage, 92.06% for Medicaid coverage, 95.4% for Medicare coverage, 96.4% for private coverage."],
  "p112-pr-low-os-4y": ["overall-survival", "prSurv", "In Puerto Rico neighbourhoods with lowest to average deprivation, estimated survival at 4 years was 82.41% for dual coverage, 84.35% for Medicaid coverage, 87.69% for Medicare coverage, 92.49% for private coverage."],
  "p112-pr-low-os-6y": ["overall-survival", "prSurv", "In Puerto Rico neighbourhoods with lowest to average deprivation, estimated survival at 6 years was 74.14% for dual coverage, 79.21% for Medicaid coverage, 81.19% for Medicare coverage, 90.24% for private coverage."],
  "p112-pr-low-survival-test": ["overall-survival", "prSurv", "In Puerto Rico neighbourhoods with lowest to average deprivation, the log-rank comparison of survival across insurance groups gave p < 0.05."],
  "p112-pr-low-hr-medicaid": ["overall-survival", "prAdjust", "In Puerto Rico neighbourhoods with lowest to average deprivation, the adjusted hazard ratio for death with Medicaid versus private insurance was 2.07."],
  "p112-pr-low-hr-dual": ["overall-survival", "prAdjust", "In Puerto Rico neighbourhoods with lowest to average deprivation, the adjusted hazard ratio for death with dual Medicare and Medicaid versus private insurance was 1.84."],
  "p112-pr-low-hr-medicare": ["overall-survival", "prAdjust", "In Puerto Rico neighbourhoods with lowest to average deprivation, the adjusted hazard ratio for death with Medicare versus private insurance was 1.42."],
  "p112-pr-low-or-medicaid": ["breast-biopsy", "prDelay", "In Puerto Rico neighbourhoods with lowest to average deprivation, the adjusted odds ratio for diagnostic delay with Medicaid versus private insurance was 2.09."],
  "p112-pr-low-or-dual": ["breast-biopsy", "prDelay", "In Puerto Rico neighbourhoods with lowest to average deprivation, the adjusted odds ratio for diagnostic delay with dual Medicare and Medicaid versus private insurance was 1.87."],
  "p112-pr-high-os-2y": ["overall-survival", "prSurv", "In Puerto Rico neighbourhoods with above-average to highest deprivation, estimated survival at 2 years was 89.42% for dual coverage, 94.61% for Medicaid coverage, 95.1% for Medicare coverage, 95.86% for private coverage."],
  "p112-pr-high-os-4y": ["overall-survival", "prSurv", "In Puerto Rico neighbourhoods with above-average to highest deprivation, estimated survival at 4 years was 83.62% for dual coverage, 88.05% for Medicaid coverage, 89.04% for Medicare coverage, 89.31% for private coverage."],
  "p112-pr-high-os-6y": ["overall-survival", "prSurv", "In Puerto Rico neighbourhoods with above-average to highest deprivation, estimated survival at 6 years was 76.79% for dual coverage, 82.85% for Medicaid coverage, 83.92% for Medicare coverage, 86.21% for private coverage."],
  "p112-pr-high-survival-test": ["overall-survival", "prSurv", "In Puerto Rico neighbourhoods with above-average to highest deprivation, the log-rank comparison of survival across insurance groups gave p < 0.05."],
  "p112-pr-high-hr-medicaid": ["overall-survival", "prAdjust", "In Puerto Rico neighbourhoods with above-average to highest deprivation, the adjusted hazard ratio for death with Medicaid versus private insurance was 1.12."],
  "p112-pr-high-hr-dual": ["overall-survival", "prAdjust", "In Puerto Rico neighbourhoods with above-average to highest deprivation, the adjusted hazard ratio for death with dual Medicare and Medicaid versus private insurance was 1.35."],
  "p112-pr-high-hr-medicare": ["overall-survival", "prAdjust", "In Puerto Rico neighbourhoods with above-average to highest deprivation, the adjusted hazard ratio for death with Medicare versus private insurance was 0.77."],
  "p112-pr-high-or-medicaid": ["breast-biopsy", "prDelay", "In Puerto Rico neighbourhoods with above-average to highest deprivation, the adjusted odds ratio for diagnostic delay with Medicaid versus private insurance was 1.44."],
  "p112-pr-high-or-dual": ["breast-biopsy", "prDelay", "In Puerto Rico neighbourhoods with above-average to highest deprivation, the adjusted odds ratio for diagnostic delay with dual Medicare and Medicaid versus private insurance was 1.54."],
  "p112-pr-within-strata": ["overall-survival", "prInteraction", "Within each deprivation stratum, tests of insurance interactions with other covariates in the Puerto Rico survival models gave p > 0.05."],
  "p112-pr-modifier-survival": ["overall-survival", "prModifier", "The Puerto Rico investigators described an association between insurance and risk of death that varied by neighbourhood deprivation."],
  "p112-pr-modifier-delay": ["breast-biopsy", "prModifier", "The Puerto Rico investigators described an association between insurance and diagnostic delay that varied by neighbourhood deprivation."],
  "p112-pr-os-private-gap": ["overall-survival", "prGap", "At six years the authors described a private insurance versus Medicaid survival gap of 11% in lower deprivation areas and 3.36% in higher deprivation areas."],
  "p112-pr-os-medicare-gap": ["overall-survival", "prGap", "The Puerto Rico authors reported an approximately 7% survival gap between Medicare and dual coverage at six years in both deprivation strata."],
  "p112-bh-os-1y": ["overall-survival", "bhSurv", "In Sarajevo, estimated overall survival at 1 year was 97%."],
  "p112-bh-os-3y": ["overall-survival", "bhSurv", "In Sarajevo, estimated overall survival at 3 years was 86%."],
  "p112-bh-os-5y": ["overall-survival", "bhConflict", "In Sarajevo, estimated overall survival at 5 years was 84%."],
  "p112-bh-pfs-1y": ["progression-free-survival", "bhSurv", "In Sarajevo, estimated progression-free survival at 1 year was 96.7%."],
  "p112-bh-pfs-3y": ["progression-free-survival", "bhConflict", "In Sarajevo, estimated progression-free survival at 3 years was 78.9%."],
  "p112-bh-pfs-5y": ["progression-free-survival", "bhConflict", "In Sarajevo, estimated progression-free survival at 5 years was 75.8%."],
  "p112-bh-mast": ["treatment-received", "bhMast", "Among women who had surgery in Sarajevo, 60% underwent radical mastectomy."],
  "p112-bh-bcs": ["treatment-received", "bhCare", "Among women who had surgery in Sarajevo, 39% underwent breast-conserving surgery."],
  "p112-bh-mast-early": ["treatment-received", "bhCare", "In Sarajevo, 55% of women who had surgery for early-stage disease underwent radical mastectomy."],
  "p112-bh-stage": ["treatment-received", "bhCare", "Women with early-stage disease in Sarajevo more often had breast-conserving surgery than those with late-stage disease (p = 0.00073)."],
  "p112-bh-ct-wait": ["time-to-treatment", "bhWait", "In Sarajevo, the mean time to starting chemotherapy was 12.5 days."],
  "p112-bh-rt-wait": ["time-to-treatment", "bhWait", "In Sarajevo, the mean time to starting radiotherapy was 34.3 days."],
  "p112-bh-op-wait": ["time-to-treatment", "bhWait", "In Sarajevo, the mean time to starting surgery was 30.2 days."],
  "p112-bh-ct-complete": ["treatment-received", "bhCompletion", "In the Sarajevo series, 78% completed chemotherapy as prescribed."],
  "p112-bh-rt-complete": ["treatment-received", "bhCompletion", "In the Sarajevo series, 99.5% completed radiotherapy as prescribed."],
  "p112-bh-ct-duration": ["treatment-received", "bhCompletion", "In Sarajevo, the recorded mean duration of chemotherapy was 3.7 months."],
  "p112-bh-rt-duration": ["treatment-received", "bhCompletion", "In Sarajevo, the recorded mean duration of radiotherapy was 0.48 months."],
  "p112-bh-et-duration": ["treatment-received", "bhCompletion", "In Sarajevo, the recorded mean duration of hormonal therapy was 40.5 months."],
  "p112-bh-target-duration": ["treatment-received", "bhCompletion", "In Sarajevo, the recorded mean duration of targeted therapy was 13.5 months."],
  "p112-bh-ct-median": ["treatment-received", "bhMedian", "The Sarajevo table lists a median chemotherapy duration of 4 months."],
  "p112-bh-rt-median": ["treatment-received", "bhMedian", "The Sarajevo table lists a median radiotherapy duration of 0 months."],
  "p112-bh-et-median": ["treatment-received", "bhMedian", "The Sarajevo table lists a median hormonal therapy duration of 50 months."],
  "p112-bh-target-median": ["treatment-received", "bhMedian", "The Sarajevo table lists a median targeted therapy duration of 12 months."],
};

const papers: Record<string, string[]> = {
  "tnbc-residual": ["27310713"],
  "breast-surgery": ["39806275"],
  "breast-survivorship": ["41827629", "42236771"],
};

function population(id: string, endpoint: Endpoint): Situation {
  const breast: Situation = { cancer: "breast-cancer" };
  if (id === "p112-bh-mast-early") return { ...breast, clinicalStage: ["I", "II"] };
  if (!id.startsWith("p112-tn-")) return breast;
  const mixed = [
    "p112-tn-md-pcr", "p112-tn-xena-pcr", "p112-tn-ispy-pcr", "p112-tn-osaka-pcr", "p112-tn-bms-pcr",
    "p112-tn-drfs-status", "p112-tn-pool-compare", "p112-tn-pool-relative", "p112-tn-pool-overall",
  ].includes(id);
  if (!mixed) breast.receptorStatus = ["triple-negative"];
  if (endpoint === "pathologic-complete-response") breast.phase = ["neoadjuvant"];
  return breast;
}

export function appendPool112(name: string, slice: SliceAddition) {
  if (!papers[name]) return;
  slice.cohorts.push(...cohorts[name]);
  for (const pmid of papers[name]) {
    for (const row of paperResults[pmid]) {
      if (!("id" in row) || !row.id?.startsWith("p112-")) continue;
      const result = row.id;
      const [endpoint, reason, statement] = readings[result];
      const situation = population(result, endpoint);
      const single = row.groupBasis === "single-group";
      const limit = limits[reason];
      const applicability: Record<string, string> = {};
      if (row.subgroup) applicability.subgroup = limit;
      const assay = row.endpoint.includes("PAM50") ? "PAM50"
        : row.endpoint.includes("TNBCtype-4") ? "TNBCtype-4"
        : row.endpoint.includes("original TNBCtype") ? "TNBCtype" : undefined;
      const regimen = row.kind === "relative-effect" ? row.group + " versus " + row.referenceGroup
        : row.kind === "comparison-test" ? row.groups.join(" versus ")
        : row.kind === "interaction-test" || row.kind === "effect-modification-claim" ? row.contrast
        : row.kind === "duration-bound" ? row.population
        : row.kind === "landmark-rate" || row.kind === "reported-percentage" || row.kind === "continuous-summary"
          || row.kind === "median-time-to-event" || row.kind === "stated-comparison"
          ? row.groups?.map(g => g.group).join(" / ") : undefined;
      slice.bindings.push({ result, population: situation, endpoint, regimen, assay, comparatorKind: single ? "none" : "observation" });
      slice.claims.push({
        id: result, situation, statement, regimen, assay, outcome: { endpoint, timeOrigin: row.timeOrigin },
        kind: single || endpoint === "treatment-received" ? "rate" : "prognosis",
        evidence: [{ result, direction: "supports", applicability,
          inference: single ? "observational-rate" : "prognostic-association" }],
      });
      slice.defeaters.push({
        id: result + (single ? "-no-control" : "-limit"), target: { claim: result }, basis: { result },
        kind: "undercutting", status: single || row.sourceConflict || reason === "prModifier" ? "open" : "residual",
        statement: single ? "This estimate has no control group. " + limit : limit,
      });
    }
  }
}
