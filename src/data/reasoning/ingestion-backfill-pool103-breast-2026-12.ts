import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import { early } from "./breast-survivorship/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 before parsing.
// PMC3887284 9fba4dccbd14a599cc71f0ed82e05c6b336cad95fb6bb16c4e41abdaa6e11a0a
// PMC7782714 92fc7b9d9344246f63e338b523023bb144ce6036007d854439af6d354cc9fb2e
// PMC8081542 8945f8cb1ee64e107f741c8adb86f8848530549d1d11541e15a0a79d21999e66
// PMC13474100 2b46bc676df4f2c5f783e3d1c119b9b6be8f91a5d41af801ac6fd19795be485f
// POSH Table 4 prints the bounds for one difference in reverse order.
// Preserve that row verbatim without silently reordering its bounds.
// The Gezira survival table and the HER2 subgroup plots are images.
// Use only what their authors also state in machine-readable prose.
const cohorts: SliceAddition["cohorts"] = [
  { id: "p103-posh", n: 2956, description: "POSH participants in the UK diagnosed with invasive breast cancer at age forty or younger." },
  { id: "p103-posh-unadj", n: 2872, description: "Women in the three ethnicity groups in the unadjusted Cox model.", containedIn: "p103-posh" },
  { id: "p103-posh-adj", n: 2581, description: "Complete cases in the adjusted Cox model.", containedIn: "p103-posh-unadj" },
  { id: "p103-posh-neg", description: "ER-negative disease.", containedIn: "p103-posh" },
  { id: "p103-posh-neg-unadj", n: 974, description: "ER-negative disease, women in the three ethnicity groups in the unadjusted Cox model.", containedIn: "p103-posh-neg" },
  { id: "p103-posh-neg-adj", n: 862, description: "ER-negative disease, complete cases in the adjusted Cox model.", containedIn: "p103-posh-neg-unadj" },
  { id: "p103-posh-pos", description: "ER-positive disease.", containedIn: "p103-posh" },
  { id: "p103-posh-pos-unadj", n: 1888, description: "ER-positive disease, women in the three ethnicity groups in the unadjusted Cox model.", containedIn: "p103-posh-pos" },
  { id: "p103-posh-pos-adj", n: 1716, description: "ER-positive disease, complete cases in the adjusted Cox model.", containedIn: "p103-posh-pos-unadj" },
  { id: "p103-posh-tn", description: "Triple-negative disease.", containedIn: "p103-posh-neg" },
  { id: "p103-posh-tn-unadj", n: 524, description: "Triple-negative disease, women in the three ethnicity groups in the unadjusted Cox model.", containedIn: "p103-posh-tn" },
  { id: "p103-posh-tn-adj", n: 477, description: "Triple-negative disease, complete cases in the adjusted Cox model.", containedIn: "p103-posh-tn-unadj" },
  { id: "p103-low", n: 1304, description: "Patients with metastatic HER2-negative breast cancer and survival data in the MSKCC and Hospital Clinic cohorts." },
  { id: "p103-low-hr", description: "Patients with hormone receptor-positive disease.", containedIn: "p103-low" },
  { id: "p103-low-tn", description: "Patients with triple-negative disease.", containedIn: "p103-low" },
  { id: "p103-gez", n: 225, description: "Women treated for breast cancer at the National Cancer Institute, University of Gezira, Sudan, in 2012." },
  { id: "p103-gez-alive", n: 107, description: "Alive at last contact.", containedIn: "p103-gez" },
  { id: "p103-gez-surg", n: 183, description: "Women who underwent breast surgery.", containedIn: "p103-gez" },
  { id: "p103-gez-hr", n: 189, description: "Women with hormone receptor results.", containedIn: "p103-gez" },
  { id: "p103-ct", n: 159, description: "c-TRAK TN participants at moderate to high risk of relapse with samples available for tissue-free testing.", containedIn: "c-trak-tn-surveillance", trial: "c-trak-tn" },
  { id: "p103-ct-acc", n: 127, description: "Relapse assessment available through two years or relapse by then.", containedIn: "p103-ct", trial: "c-trak-tn" },
  { id: "p103-ct-rel", n: 45, description: "Relapse by two years.", containedIn: "p103-ct-acc", trial: "c-trak-tn" },
  { id: "p103-ct-dist", n: 28, description: "Distant recurrence by two years.", containedIn: "p103-ct-rel", trial: "c-trak-tn" },
  { id: "p103-ct-cap", n: 3, description: "ctDNA detected before adjuvant capecitabine.", containedIn: "p103-ct", trial: "c-trak-tn" },
  { id: "p103-ct-other", n: 3, description: "ctDNA detected during other adjuvant chemotherapy.", containedIn: "p103-ct", trial: "c-trak-tn" },
  { id: "p103-ct-dp", n: 42, description: "Positive on both tissue-free and digital PCR testing.", containedIn: "p103-ct", trial: "c-trak-tn" },
  { id: "p103-ct-mv", n: 133, description: "Paired tissue-free and multivariant results.", containedIn: "p103-ct", trial: "c-trak-tn" },
  { id: "p103-ct-both", n: 41, description: "Positive on both tissue-free and multivariant testing.", containedIn: "p103-ct-mv", trial: "c-trak-tn" },
  { id: "p103-ct-discord", n: 10, description: "Discordant tissue-free and multivariant results.", containedIn: "p103-ct-mv", trial: "c-trak-tn" },
  { id: "p103-ct-cns", n: 3, description: "Relapse confined to the central nervous system.", containedIn: "p103-ct-mv", trial: "c-trak-tn" },
  { id: "p103-ct-leaddp", description: "ctDNA detection and clinical relapse in the digital PCR comparison.", containedIn: "p103-ct", trial: "c-trak-tn" },
  { id: "p103-ct-leadmv", description: "Detection before clinical relapse in the multivariant comparison.", containedIn: "p103-ct-mv", trial: "c-trak-tn" },
  { id: "p103-ct-mv-only", n: 6, description: "Positive only with multivariant testing.", containedIn: "p103-ct-discord", trial: "c-trak-tn" },
];

const limits = {
  posh: "POSH recruited young women at UK hospitals. The estimate combines different stages and treatments and may not apply to older patients.",
  crude: "Self-reported ethnicity covers broad social groups. Differences in presentation, treatment and other factors could contribute to the unadjusted association.",
  adjusted: "The model used complete cases and adjusted for body mass index and tumour features. Unmeasured social and care factors could still affect the association. It cannot establish a biological cause.",
  conflict: "The overall distant relapse-free estimate and its lower confidence limit differ between the table and the prose. This result uses the table.",
  reversed: "The table prints the bounds of the difference in reverse order. The reported group estimates and test are retained. The interval needs clarification.",
  late: "Few women remained at risk this late, particularly in the smaller groups. Blank cells cannot be read as zero survival.",
  strata: "Few women in some ethnicity groups remained at risk. Multiple subgroup comparisons and the absence of an interaction test limit interpretation.",
  local: "These are crude proportions over variable follow-up. A contralateral tumour can be a new primary.",
  care: "Treatment depended on presentation and local practice. Missing records limit comparisons and a treatment record does not establish completion.",
  categories: "The test compares the full distribution of categories. The row carrying the test label cannot establish a difference in that procedure alone.",
  low: "This exploratory analysis selected patients with metastatic disease and counted from initial diagnosis. Assay reproducibility and differing treatment histories limit comparisons.",
  lowStrata: "The text gives only the direction of the finding and refers to plotted tests. Lack of statistical significance cannot establish equal survival or predict drug benefit.",
  centre: "This hospital series excluded untreated patients and some incomplete records. It cannot establish survival across Sudan.",
  stage: "Few women presented with stage I disease. The unadjusted estimates for early stages are particularly sensitive to individual deaths.",
  node: "The comparison was univariate. Stage, treatment and incomplete follow-up could contribute to the observed differences.",
  follow: "Follow-up varied and some outcomes were unknown. These counts do not estimate survival at a fixed time.",
  survivor: "Only women who were alive at last contact contributed. This proportion cannot estimate disease-free survival for everyone diagnosed.",
  qualitative: "The discussion describes a univariate comparison. The numerical table is an image and the available text cannot establish the size of the difference.",
  access: "Treatment depended on stage, fitness and access. These records cannot establish benefit or completion of treatment.",
  samples: "Patients provided repeated specimens. Agreement or detection across samples cannot establish accuracy for an individual patient.",
  serial: "Detection depends on when and how often blood was drawn. The assay was applied retrospectively to available samples from a higher-risk group.",
  prognosis: "The assay was retrospective. A time-dependent association with relapse cannot establish that acting on a positive test improves survival.",
  ever: "Grouping patients by any later positive sample uses information unavailable at surveillance start. The medians cannot guide treatment at that starting point.",
  tiny: "Very few patients contributed to this selected subgroup. The observation cannot establish a treatment effect or reliable test performance.",
  accuracy: "The analysis excluded people lost or censored before the assessment without a recorded recurrence. Test performance may differ at other risks and follow-up times.",
  agreement: "The assays used paired samples. Agreement can include shared errors and does not establish that either testing strategy improves outcomes.",
  timing: "The order of detection depends on the sampling schedule and which assays were evaluable. Earlier detection alone does not demonstrate clinical benefit.",
  lead: "The analysis conditions on detection and relapse. Without routine imaging, metastases may already have been present at the first positive blood test.",
  leadRatio: "The prose gives a mixed-effects estimate without an explicit reference category. The endpoint is time from detection to relapse and cannot show a survival benefit.",
  cutoff: "Follow-up may be too short for relapse to appear. A positive result without documented relapse cannot be classified as a false positive from these data.",
};

type Detail = [Endpoint, keyof typeof limits, string];
const details = new Map<string, Detail>([
  // PMID 24149174
  ["p103-posh-unadj-black", ["distant-disease-free-survival", "crude", "Across receptor groups, the unadjusted hazard ratio for distant relapse or breast cancer death was 1.91 for Black women compared with White women."]],
  ["p103-posh-unadj-asian", ["distant-disease-free-survival", "crude", "Across receptor groups, the unadjusted hazard ratio for distant relapse or breast cancer death was 0.96 for Asian women compared with White women."]],
  ["p103-posh-adj-black", ["distant-disease-free-survival", "adjusted", "Across receptor groups, the adjusted hazard ratio for distant relapse or breast cancer death was 1.5 for Black women compared with White women."]],
  ["p103-posh-adj-asian", ["distant-disease-free-survival", "adjusted", "Across receptor groups, the adjusted hazard ratio for distant relapse or breast cancer death was 0.85 for Asian women compared with White women."]],
  ["p103-posh-drfs-5-all", ["distant-disease-free-survival", "conflict", "Across receptor groups, estimated distant relapse-free survival at 5 years was 76.5%."]],
  ["p103-posh-drfs-5-white-black", ["distant-disease-free-survival", "crude", "Across receptor groups, estimated distant relapse-free survival at 5 years was 77% for White women and 62.8% for Black women."]],
  ["p103-posh-drfs-5-white-asian", ["distant-disease-free-survival", "crude", "Across receptor groups, estimated distant relapse-free survival at 5 years was 77% for White women and 77% for Asian women."]],
  ["p103-posh-drfs-5-black-asian", ["distant-disease-free-survival", "reversed", "Across receptor groups, estimated distant relapse-free survival at 5 years was 62.8% for Black women and 77% for Asian women."]],
  ["p103-posh-drfs-8-all", ["distant-disease-free-survival", "late", "Across receptor groups, estimated distant relapse-free survival at 8 years was 68.3%."]],
  ["p103-posh-drfs-8-white-asian", ["distant-disease-free-survival", "late", "Across receptor groups, estimated distant relapse-free survival at 8 years was 68.8% for White women and 74% for Asian women."]],
  ["p103-posh-os-5-all", ["overall-survival", "posh", "Across receptor groups, estimated overall survival at 5 years was 81.9%."]],
  ["p103-posh-os-5-white-black", ["overall-survival", "crude", "Across receptor groups, estimated overall survival at 5 years was 82.4% for White women and 71.1% for Black women."]],
  ["p103-posh-os-5-white-asian", ["overall-survival", "crude", "Across receptor groups, estimated overall survival at 5 years was 82.4% for White women and 78.7% for Asian women."]],
  ["p103-posh-os-5-black-asian", ["overall-survival", "crude", "Across receptor groups, estimated overall survival at 5 years was 71.1% for Black women and 78.7% for Asian women."]],
  ["p103-posh-os-8-all", ["overall-survival", "late", "Across receptor groups, estimated overall survival at 8 years was 67.6%."]],
  ["p103-posh-os-8-white-asian", ["overall-survival", "late", "Across receptor groups, estimated overall survival at 8 years was 68.5% for White women and 72.1% for Asian women."]],
  ["p103-posh-neg-unadj-black", ["distant-disease-free-survival", "crude", "Among women with ER-negative disease, the unadjusted hazard ratio for distant relapse or breast cancer death was 1.73 for Black women compared with White women."]],
  ["p103-posh-neg-unadj-asian", ["distant-disease-free-survival", "crude", "Among women with ER-negative disease, the unadjusted hazard ratio for distant relapse or breast cancer death was 0.82 for Asian women compared with White women."]],
  ["p103-posh-neg-adj-black", ["distant-disease-free-survival", "adjusted", "Among women with ER-negative disease, the adjusted hazard ratio for distant relapse or breast cancer death was 1.31 for Black women compared with White women."]],
  ["p103-posh-neg-adj-asian", ["distant-disease-free-survival", "adjusted", "Among women with ER-negative disease, the adjusted hazard ratio for distant relapse or breast cancer death was 0.76 for Asian women compared with White women."]],
  ["p103-posh-drfs-5-neg-all", ["distant-disease-free-survival", "posh", "Among women with ER-negative disease, estimated distant relapse-free survival at 5 years was 72.5%."]],
  ["p103-posh-drfs-5-neg-white-black", ["distant-disease-free-survival", "strata", "Among women with ER-negative disease, estimated distant relapse-free survival at 5 years was 73% for White women and 58% for Black women."]],
  ["p103-posh-drfs-5-neg-white-asian", ["distant-disease-free-survival", "strata", "Among women with ER-negative disease, estimated distant relapse-free survival at 5 years was 73% for White women and 80.1% for Asian women."]],
  ["p103-posh-drfs-5-neg-black-asian", ["distant-disease-free-survival", "strata", "Among women with ER-negative disease, estimated distant relapse-free survival at 5 years was 58% for Black women and 80.1% for Asian women."]],
  ["p103-posh-drfs-8-neg-all", ["distant-disease-free-survival", "late", "Among women with ER-negative disease, estimated distant relapse-free survival at 8 years was 68.1%."]],
  ["p103-posh-drfs-8-neg-white", ["distant-disease-free-survival", "late", "Among women with ER-negative disease, estimated distant relapse-free survival at 8 years was 68.6% for White women. No estimate was available for Black or Asian women."]],
  ["p103-posh-pos-unadj-black", ["distant-disease-free-survival", "crude", "Among women with ER-positive disease, the unadjusted hazard ratio for distant relapse or breast cancer death was 2.03 for Black women compared with White women."]],
  ["p103-posh-pos-unadj-asian", ["distant-disease-free-survival", "crude", "Among women with ER-positive disease, the unadjusted hazard ratio for distant relapse or breast cancer death was 1.04 for Asian women compared with White women."]],
  ["p103-posh-pos-adj-black", ["distant-disease-free-survival", "adjusted", "Among women with ER-positive disease, the adjusted hazard ratio for distant relapse or breast cancer death was 1.6 for Black women compared with White women."]],
  ["p103-posh-pos-adj-asian", ["distant-disease-free-survival", "adjusted", "Among women with ER-positive disease, the adjusted hazard ratio for distant relapse or breast cancer death was 0.9 for Asian women compared with White women."]],
  ["p103-posh-drfs-5-pos-all", ["distant-disease-free-survival", "posh", "Among women with ER-positive disease, estimated distant relapse-free survival at 5 years was 78.5%."]],
  ["p103-posh-drfs-5-pos-white-black", ["distant-disease-free-survival", "strata", "Among women with ER-positive disease, estimated distant relapse-free survival at 5 years was 79.1% for White women and 65.2% for Black women."]],
  ["p103-posh-drfs-5-pos-white-asian", ["distant-disease-free-survival", "strata", "Among women with ER-positive disease, estimated distant relapse-free survival at 5 years was 79.1% for White women and 74.5% for Asian women."]],
  ["p103-posh-drfs-5-pos-black-asian", ["distant-disease-free-survival", "strata", "Among women with ER-positive disease, estimated distant relapse-free survival at 5 years was 65.2% for Black women and 74.5% for Asian women."]],
  ["p103-posh-drfs-8-pos-all", ["distant-disease-free-survival", "late", "Among women with ER-positive disease, estimated distant relapse-free survival at 8 years was 68.3%."]],
  ["p103-posh-drfs-8-pos-white-asian", ["distant-disease-free-survival", "late", "Among women with ER-positive disease, estimated distant relapse-free survival at 8 years was 68.8% for White women and 74.5% for Asian women."]],
  ["p103-posh-tn-unadj-black", ["distant-disease-free-survival", "crude", "Among women with triple-negative disease, the unadjusted hazard ratio for distant relapse or breast cancer death was 1.39 for Black women compared with White women."]],
  ["p103-posh-tn-unadj-asian", ["distant-disease-free-survival", "crude", "Among women with triple-negative disease, the unadjusted hazard ratio for distant relapse or breast cancer death was 0.19 for Asian women compared with White women."]],
  ["p103-posh-tn-adj-black", ["distant-disease-free-survival", "adjusted", "Among women with triple-negative disease, the adjusted hazard ratio for distant relapse or breast cancer death was 1.18 for Black women compared with White women."]],
  ["p103-posh-tn-adj-asian", ["distant-disease-free-survival", "adjusted", "Among women with triple-negative disease, the adjusted hazard ratio for distant relapse or breast cancer death was 0.28 for Asian women compared with White women."]],
  ["p103-posh-drfs-5-tn-all", ["distant-disease-free-survival", "posh", "Among women with triple-negative disease, estimated distant relapse-free survival at 5 years was 73.3%."]],
  ["p103-posh-drfs-5-tn-white-black", ["distant-disease-free-survival", "strata", "Among women with triple-negative disease, estimated distant relapse-free survival at 5 years was 72.8% for White women and 65.8% for Black women."]],
  ["p103-posh-drfs-5-tn-white-asian", ["distant-disease-free-survival", "strata", "Among women with triple-negative disease, estimated distant relapse-free survival at 5 years was 72.8% for White women and 94.7% for Asian women."]],
  ["p103-posh-drfs-5-tn-black-asian", ["distant-disease-free-survival", "strata", "Among women with triple-negative disease, estimated distant relapse-free survival at 5 years was 65.8% for Black women and 94.7% for Asian women."]],
  ["p103-posh-drfs-8-tn-all", ["distant-disease-free-survival", "late", "Among women with triple-negative disease, estimated distant relapse-free survival at 8 years was 70.5%."]],
  ["p103-posh-drfs-8-tn-white", ["distant-disease-free-survival", "late", "Among women with triple-negative disease, estimated distant relapse-free survival at 8 years was 69.9% for White women. No estimate was available for Black or Asian women."]],
  ["p103-posh-ipsi", ["ipsilateral-breast-tumour-recurrence", "local", "Ipsilateral relapse occurred in 3% of White women, 3.4% of Black women and 1.2% of Asian women."]],
  ["p103-posh-contra", ["contralateral-breast-cancer", "local", "Contralateral tumour occurred in 2.1% of White women, 0% of Black women and 3.5% of Asian women."]],
  ["p103-posh-care-bcs", ["treatment-received", "care", "In POSH, breast-conserving surgery was recorded for 48.1% of White women, 39.8% of Black women and 48.3% of Asian women."]],
  ["p103-posh-care-mast", ["treatment-received", "care", "In POSH, mastectomy was recorded for 50.4% of White women, 54.2% of Black women and 50.6% of Asian women."]],
  ["p103-posh-care-nodal", ["treatment-received", "care", "In POSH, nodal surgery alone was recorded for 0.2% of White women, 1.7% of Black women and 0% of Asian women."]],
  ["p103-posh-care-none", ["treatment-received", "care", "In POSH, no surgery was recorded for 1.2% of White women, 4.2% of Black women and 1.2% of Asian women."]],
  ["p103-posh-care-adj", ["treatment-received", "care", "In POSH, adjuvant chemotherapy was recorded for 73.8% of White women, 65.3% of Black women and 69% of Asian women."]],
  ["p103-posh-care-neo", ["treatment-received", "care", "In POSH, neoadjuvant chemotherapy was recorded for 14.8% of White women, 23.7% of Black women and 20.7% of Asian women."]],
  ["p103-posh-care-pall", ["treatment-received", "care", "In POSH, palliative chemotherapy was recorded for 1.7% of White women, 4.2% of Black women and 3.5% of Asian women."]],
  ["p103-posh-care-tax", ["treatment-received", "care", "In POSH, anthracycline or taxane chemotherapy was recorded for 89.4% of White women, 93.2% of Black women and 92% of Asian women."]],
  ["p103-posh-care-other", ["treatment-received", "care", "In POSH, other chemotherapy was recorded for 0.9% of White women, 0% of Black women and 1.2% of Asian women."]],
  ["p103-posh-care-no-chemo", ["treatment-received", "care", "In POSH, no chemotherapy was recorded for 9.7% of White women, 6.8% of Black women and 6.9% of Asian women."]],
  ["p103-posh-care-trast", ["treatment-received", "care", "In POSH, adjuvant trastuzumab was recorded for 12.3% of White women, 7.6% of Black women and 12.6% of Asian women."]],
  ["p103-posh-care-rt", ["treatment-received", "care", "In POSH, adjuvant radiotherapy was recorded for 80.3% of White women, 73.7% of Black women and 77% of Asian women."]],
  ["p103-posh-care-et", ["treatment-received", "care", "Among women with ER-positive disease, adjuvant hormone treatment was recorded for 89.3% of White women, 80.8% of Black women and 84% of Asian women."]],
  ["p103-posh-care-medical", ["treatment-received", "care", "Among women with ER-positive disease, medical ovarian suppression was recorded for 34% of White women, 28.8% of Black women and 22% of Asian women."]],
  ["p103-posh-care-irradiation", ["treatment-received", "care", "Among women with ER-positive disease, ovarian irradiation was recorded for 0.6% of White women, 0% of Black women and 0% of Asian women."]],
  ["p103-posh-care-surgery", ["treatment-received", "care", "Among women with ER-positive disease, oophorectomy was recorded for 17.2% of White women, 6.9% of Black women and 10% of Asian women."]],
  ["p103-posh-test-surgery-0", ["treatment-received", "categories", "For definitive surgery categories, the comparison between White and Black women gave p < 0.001."]],
  ["p103-posh-test-surgery-1", ["treatment-received", "categories", "For definitive surgery categories, the comparison between White and Asian women gave p = 0.978."]],
  ["p103-posh-test-surgery-2", ["treatment-received", "categories", "For definitive surgery categories, the comparison between Black and Asian women gave p = 0.255."]],
  ["p103-posh-test-timing-0", ["treatment-received", "categories", "For chemotherapy timing categories, the comparison between White and Black women gave p = 0.007."]],
  ["p103-posh-test-timing-1", ["treatment-received", "categories", "For chemotherapy timing categories, the comparison between White and Asian women gave p = 0.221."]],
  ["p103-posh-test-timing-2", ["treatment-received", "categories", "For chemotherapy timing categories, the comparison between Black and Asian women gave p = 0.942."]],
  ["p103-posh-test-regimen-0", ["treatment-received", "categories", "For chemotherapy regimen categories, the comparison between White and Black women gave p = 0.239."]],
  ["p103-posh-test-regimen-1", ["treatment-received", "categories", "For chemotherapy regimen categories, the comparison between White and Asian women gave p = 0.653."]],
  ["p103-posh-test-regimen-2", ["treatment-received", "categories", "For chemotherapy regimen categories, the comparison between Black and Asian women gave p = 0.505."]],
  ["p103-posh-chemo", ["treatment-received", "care", "Among women with early breast cancer, 89% of Black women, 88.6% of White women and 89.7% of Asian women received chemotherapy."]],
  // PMID 33397968
  ["p103-low-os", ["overall-survival", "low", "In the metastatic cohort, the overall survival comparison between HER2-low and HER2-zero tumours gave p = 0.787."]],
  ["p103-low-hr-low", ["overall-survival", "lowStrata", "In hormone receptor-positive metastatic breast cancer, the authors reported no significant difference in overall survival between HER2-low and HER2-zero tumours."]],
  ["p103-low-hr-ihc", ["overall-survival", "lowStrata", "In hormone receptor-positive metastatic breast cancer, the authors reported no significant difference in overall survival across HER2 staining scores."]],
  ["p103-low-tn-low", ["overall-survival", "lowStrata", "In triple-negative metastatic breast cancer, the authors reported no significant difference in overall survival between HER2-low and HER2-zero tumours."]],
  ["p103-low-tn-ihc", ["overall-survival", "lowStrata", "In triple-negative metastatic breast cancer, the authors reported no significant difference in overall survival across HER2 staining scores."]],
  // PMID 33617296
  ["p103-gez-all", ["overall-survival", "centre", "Estimated overall survival at 5 years was 58%."]],
  ["p103-gez-stage", ["overall-survival", "stage", "Estimated overall survival at 5 years was 71.5% for stage I, 82.4% for stage II, 56.5% for stage III and 8.4% for stage IV."]],
  ["p103-gez-nodes", ["overall-survival", "node", "Estimated overall survival at 5 years was 83.5% with negative nodes and 63% with positive nodes."]],
  ["p103-gez-alive", ["overall-survival", "follow", "At last follow-up, 107 women (47.6%) were alive."]],
  ["p103-gez-died", ["overall-survival", "follow", "At last follow-up, 92 women (40.9%) had died."]],
  ["p103-gez-lost", ["overall-survival", "follow", "At last follow-up, 26 women (11.6%) were lost to follow-up."]],
  ["p103-gez-free", ["disease-free-survival", "survivor", "Among the 107 women alive at last follow-up, 94 (87.9%) were free of disease."]],
  ["p103-gez-progression", ["clinical-progression", "survivor", "Among the 107 women alive at last follow-up, 13 (12.1%) had disease progression."]],
  ["p103-gez-menopause", ["overall-survival", "qualitative", "The authors reported better survival before menopause than after menopause."]],
  ["p103-gez-grade", ["overall-survival", "qualitative", "The authors described a trend toward better survival with well-differentiated tumours."]],
  ["p103-gez-hr", ["overall-survival", "qualitative", "The authors reported better survival with hormone receptor-positive disease, but the difference was not statistically significant."]],
  ["p103-gez-mastectomy", ["treatment-received", "access", "Among women who had surgery, 61.7% received modified radical mastectomy."]],
  ["p103-gez-bcs", ["treatment-received", "access", "Among women who had surgery, 38.3% received breast-conserving surgery."]],
  ["p103-gez-neo", ["treatment-received", "access", "Among women who had surgery, 25.1% received neoadjuvant chemotherapy."]],
  ["p103-gez-pall", ["treatment-received", "access", "In the full cohort, 18.7% received palliative treatment."]],
  ["p103-gez-rt", ["treatment-received", "access", "In the full cohort, 70.7% received radiotherapy."]],
  ["p103-gez-et", ["treatment-received", "access", "In the full cohort, 41.8% were prescribed hormonal therapy."]],
  // PMID 42593771
  ["p103-ct-sample", ["ctdna-detection", "samples", "The tissue-free assay detected ctDNA in 123 of 1012 samples (12.2%)."]],
  ["p103-ct-patient", ["ctdna-detection", "serial", "The tissue-free assay detected ctDNA in 54 of 159 patients (34%)."]],
  ["p103-ct-by-12", ["ctdna-detection", "serial", "Estimated tissue-free ctDNA detection reached 29.4% by 12 months of surveillance."]],
  ["p103-ct-by-24", ["ctdna-detection", "serial", "Estimated tissue-free ctDNA detection reached 36.4% by 24 months of surveillance."]],
  ["p103-ct-rfs-hr", ["recurrence-free-survival", "prognosis", "During surveillance, the hazard ratio for recurrence with detectable ctDNA compared with undetectable ctDNA was 27.2 in the time-dependent model."]],
  ["p103-ct-rfs-median", ["recurrence-free-survival", "ever", "Median recurrence-free survival from surveillance start was 5.9 months with ctDNA detected at any visit and was not reached without detection."]],
  ["p103-ct-cap", ["recurrence-free-survival", "tiny", "All 3 patients with ctDNA detected before adjuvant capecitabine relapsed."]],
  ["p103-ct-other", ["recurrence-free-survival", "tiny", "All 3 patients with ctDNA detected during other adjuvant chemotherapy relapsed."]],
  ["p103-ct-sensitivity", ["ctdna-detection", "accuracy", "Sensitivity for recurrence by 24 months was 84.4% with the tissue-free assay."]],
  ["p103-ct-specificity", ["ctdna-detection", "accuracy", "Specificity for recurrence by 24 months was 87.8% with the tissue-free assay."]],
  ["p103-ct-ppv", ["ctdna-detection", "accuracy", "Positive predictive value for recurrence by 24 months was 79.2% with the tissue-free assay."]],
  ["p103-ct-npv", ["ctdna-detection", "accuracy", "Negative predictive value for recurrence by 24 months was 91.1% with the tissue-free assay."]],
  ["p103-ct-distant", ["ctdna-detection", "accuracy", "Sensitivity for distant recurrence by 24 months was 85.7% with the tissue-free assay."]],
  ["p103-ct-dp-time", ["ctdna-detection", "samples", "Agreement between the tissue-free assay and digital PCR was 94.5% across 1005 time points."]],
  ["p103-ct-dp-patient", ["ctdna-detection", "agreement", "Agreement between the tissue-free assay and digital PCR was 89.9% across 159 patients."]],
  ["p103-ct-mv-time", ["ctdna-detection", "samples", "Agreement between the tissue-free assay and the multivariant assay was 95.2% across 809 samples."]],
  ["p103-ct-mv-patient", ["ctdna-detection", "agreement", "Agreement between the tissue-free assay and the multivariant assay was 92.5% across 133 patients."]],
  ["p103-ct-dp-positive", ["ctdna-detection", "agreement", "In the digital PCR comparison, 42 patients (26.4%) had ctDNA detected on both assays."]],
  ["p103-ct-dp-negative", ["ctdna-detection", "agreement", "In the digital PCR comparison, 101 patients (63.5%) had no detection on either assay."]],
  ["p103-ct-dp-discordant", ["ctdna-detection", "agreement", "In the digital PCR comparison, 16 patients (10.1%) had discordant results."]],
  ["p103-ct-mv-positive", ["ctdna-detection", "agreement", "In the multivariant comparison, 41 patients (30.8%) had ctDNA detected on both assays."]],
  ["p103-ct-mv-negative", ["ctdna-detection", "agreement", "In the multivariant comparison, 82 patients (61.7%) had no detection on either assay."]],
  ["p103-ct-mv-discordant", ["ctdna-detection", "agreement", "In the multivariant comparison, 10 patients (7.5%) had discordant results."]],
  ["p103-ct-samples-positive", ["ctdna-detection", "samples", "With ctDNA detected by the tissue-free assay, the multivariant result agreed in 91.4% of samples."]],
  ["p103-ct-samples-negative", ["ctdna-detection", "samples", "With ctDNA not detected by the tissue-free assay, the multivariant result agreed in 95.7% of samples."]],
  ["p103-ct-dp-same", ["ctdna-detection", "timing", "Among patients positive by tissue-free testing and digital PCR, 66.7% had simultaneous first detection."]],
  ["p103-ct-dp-first", ["ctdna-detection", "timing", "Among patients positive by tissue-free testing and digital PCR, 33.3% had earlier tissue-free detection."]],
  ["p103-ct-mv-same", ["ctdna-detection", "timing", "Among patients positive by tissue-free testing and the multivariant assay, 68.3% had simultaneous first detection."]],
  ["p103-ct-mv-first", ["ctdna-detection", "timing", "Among patients positive by tissue-free testing and the multivariant assay, 2.4% had earlier tissue-free detection."]],
  ["p103-ct-mv-earlier", ["ctdna-detection", "timing", "Among patients positive by tissue-free testing and the multivariant assay, 29.3% had earlier multivariant detection."]],
  ["p103-ct-dp-lead", ["recurrence-free-survival", "lead", "Median lead time to relapse was 7.9 months with tissue-free testing and 5.8 months with digital PCR."]],
  ["p103-ct-dp-lead-hr", ["recurrence-free-survival", "leadRatio", "The mixed-effects model comparing lead time with tissue-free testing and digital PCR gave a hazard ratio of 0.57."]],
  ["p103-ct-mv-lead", ["recurrence-free-survival", "lead", "Median lead time to relapse was 7.6 months with tissue-free testing and 7.1 months with the multivariant assay."]],
  ["p103-ct-mv-lead-hr", ["recurrence-free-survival", "leadRatio", "The mixed-effects model comparing lead time with tissue-free testing and the multivariant assay gave a hazard ratio of 1.46."]],
  ["p103-ct-mv-post", ["ctdna-detection", "agreement", "By 12 months after treatment, estimated detection was 33.2% with the multivariant assay and 29% with tissue-free testing."]],
  ["p103-ct-cns", ["ctdna-detection", "tiny", "Both assays detected ctDNA before relapse in 2 of the 3 patients with isolated central nervous system relapse."]],
  ["p103-ct-missed", ["ctdna-detection", "timing", "Among patients who relapsed, 9.1% had no prior detection with either assay."]],
  ["p103-ct-repeat", ["ctdna-detection", "cutoff", "At the data cutoff, 6 patients with repeated positive results on both assays had no clinical relapse."]],
  ["p103-ct-discordant", ["ctdna-detection", "timing", "Among 10 patients with discordant results, only the tissue-free assay detected ctDNA in 4 and only the multivariant assay detected it in 6."]],
  ["p103-ct-mv-only", ["recurrence-free-survival", "tiny", "Of the 6 patients positive only with the multivariant assay, 5 relapsed."]],
  ["p103-ct-discord-relapse", ["recurrence-free-survival", "cutoff", "Among patients with discordant results, no clinical relapses were observed during follow-up in those positive only on tissue-free testing."]],
]);

const breast: Situation = { cancer: "breast-cancer" };
const metastatic: Situation = { ...breast, clinicalStage: ["IV"] };

function population(cohort: string): Situation {
  if (cohort.startsWith("p103-ct")) return { ...early, receptorStatus: ["triple-negative"] };
  if (cohort === "p103-low-tn") return { ...metastatic, receptorStatus: ["triple-negative"] };
  if (cohort === "p103-low-hr") return { ...metastatic, receptorStatus: ["hr-positive-her2-negative"] };
  if (cohort === "p103-low") return { ...metastatic, receptorStatus: ["hr-positive-her2-negative", "triple-negative"] };
  if (cohort.startsWith("p103-posh-tn")) return { ...breast, receptorStatus: ["triple-negative"] };
  if (cohort.startsWith("p103-posh-pos")) return { ...breast, hormoneReceptor: ["positive"] };
  // Negative ER alone does not establish negative PR.
  return breast;
}

function assayFor(result: string) {
  if (result.startsWith("p103-low-")) return "HER2 immunohistochemistry with amplification assessment";
  if (!result.startsWith("p103-ct-")) return undefined;
  if (result.startsWith("p103-ct-dp-")) return "Tissue-free ctDNA and digital PCR";
  if (/^p103-ct-(mv-|samples-|cns$|missed$|repeat$|discord)/.test(result)) {
    return "Tissue-free and multivariant tumour-informed ctDNA";
  }
  return "Tissue-free ctDNA methylation assay";
}

export function appendPool103(name: string, slice: SliceAddition) {
  if (name !== "tnbc-residual" && name !== "breast-survivorship") return;
  const surveillance = name === "tnbc-residual";
  slice.cohorts.push(...cohorts.filter(c => c.id.startsWith("p103-ct") === surveillance));
  for (const pmid of surveillance ? ["42593771"] : ["24149174", "33397968", "33617296"]) {
    for (const r of paperResults[pmid]) {
      if (!("id" in r) || !r.id?.startsWith("p103-")) continue;
      const result = r.id;
      const detail = details.get(result);
      if (!detail || !r.cohort) throw new Error("Missing Pool 103 result details for " + result);
      if (r.kind !== "relative-effect" && r.kind !== "comparison-test" && r.kind !== "reported-percentage"
        && r.kind !== "landmark-rate" && r.kind !== "observed-proportion" && r.kind !== "stated-comparison"
        && r.kind !== "event-count" && r.kind !== "median-time-to-event") throw new Error("Unexpected Pool 103 result " + result);

      const [endpoint, reason, statement] = detail;
      const situation = result === "p103-posh-chemo" ? early : population(r.cohort);
      const assay = assayFor(result);
      const single = r.groupBasis === "single-group";
      const regimen = r.kind === "relative-effect" ? (r.referenceGroup === "not-stated" ? assay : r.group + " versus " + r.referenceGroup)
        : r.kind === "comparison-test" ? r.groups.join(" versus ") : r.groups.map(g => g.group).join(" / ");
      const limit = limits[reason];
      const applicability: Record<string, string> = {};
      if (r.subgroup) applicability.subgroup = limit;
      if (r.analysis === "exploratory") applicability.analysis = limit;
      slice.bindings.push({ result, population: situation, endpoint, regimen, assay, comparatorKind: single ? "none" : "observation" });
      slice.claims.push({
        id: result, situation, statement, regimen, assay, outcome: { endpoint, timeOrigin: r.timeOrigin },
        kind: single || endpoint === "treatment-received" || endpoint === "ctdna-detection" ? "rate" : "prognosis",
        evidence: [{ result, direction: "supports", applicability,
          inference: single ? "observational-rate" : r.groupBasis === "repeated-measurement" || endpoint === "treatment-received"
            ? "observational-comparison" : "prognostic-association" }],
      });
      slice.defeaters.push({
        id: result + (single ? "-no-control" : "-limit"), target: { claim: result }, basis: { result },
        kind: "undercutting", status: single || reason === "conflict" || reason === "reversed" ? "open" : "residual",
        statement: single ? "This estimate has no control group. " + limit : limit,
      });
    }
  }
}
