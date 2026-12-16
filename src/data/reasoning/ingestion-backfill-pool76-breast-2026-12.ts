import type { PaperResult } from "@/lib/paper-result";
import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import { COHORT_2_READER, KI67_LOW, NODE_POSITIVE } from "./hr-positive-cdk46/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { STAGE_II_III_TNBC } from "./tnbc-residual/situations";

// SHA-256 of the Europe PMC fullTextXML responses, before parsing.
// PMC3653823 0cc75365d8147df49e921cd0331464a418b2e197610c7f2f277081305ce7ac38
// PMC10504209 1ac92ec92eefcf25f9b1c7b27278754462a9888934549ec110c817579392656e
// PMC10950161 1dff088f5e30a3f8676095dc9f91a596a4b57b4e3b065b7214e0e4367d03db02
// PMC11866031 9682ee203eb472469524ef141ca8ca695aad3a72bfb1ff6038fbf93e7a080d86
// The assay populations are subsets of the parent trials. Keep tumour BRCA
// findings distinct from the germline strata used for NACATRINE.
const cohorts: SliceAddition["cohorts"] = [
  { id: "p76-dc-assay", description: "E5194 excision without radiation, sufficient tissue for expression analysis", n: 327, containedIn: "p61-dc-ecog" },
  { id: "p76-dc-hr", description: "Hormone receptor-positive DCIS by RT-PCR", n: 320, containedIn: "p76-dc-assay" },
  { id: "p76-dc-lower", description: "E5194 low or intermediate grade entry cohort with assay results", n: 273, containedIn: "p76-dc-assay" },
  { id: "p76-dc-higher", description: "E5194 high grade entry cohort with assay results", n: 54, containedIn: "p76-dc-assay" },
  // Table 1 gives 15 and 14 carriers, 58 and 59 noncarriers across the two arms.
  { id: "p76-na-mut", description: "NACATRINE germline BRCA mutation carriers", n: 29, containedIn: "nacatrine-cohort" },
  { id: "p76-na-wt", description: "NACATRINE germline BRCA wild type", n: 117, containedIn: "nacatrine-cohort" },
  { id: "p76-na-surgery", description: "NACATRINE patients with an operation recorded in Table 1", containedIn: "nacatrine-cohort" },
  { id: "p76-na-safety", description: "NACATRINE patients who started therapy, grouped by allocated arm", n: 146, containedIn: "nacatrine-cohort" },
  { id: "p76-me-long", description: "monarchE participants entering long-term safety follow-up", trial: "monarche", containedIn: "monarche-itt" },
  { id: "p76-ad-mut", description: "WSG-ADAPT-TN tumour BRCA variant", n: 42, containedIn: "adapt-tumour-variant-cohort" },
  { id: "p76-ad-wt", description: "WSG-ADAPT-TN tumour BRCA wild type", n: 224, containedIn: "adapt-tumour-variant-cohort" },
  { id: "p76-ad-gem", description: "Gemcitabine arm with sequencing results", n: 158, containedIn: "adapt-tumour-variant-cohort" },
  { id: "p76-ad-carbo", description: "Carboplatin arm with sequencing results", n: 108, containedIn: "adapt-tumour-variant-cohort" },
  { id: "p76-ad-pik", description: "Tumour PIK3CA variant", n: 22, containedIn: "adapt-tumour-variant-cohort" },
  { id: "p76-ad-pcr", description: "Complete pathological response among patients with sequencing results", n: 96, containedIn: "adapt-tumour-variant-cohort" },
  { id: "p76-ad-pam", description: "Sequenced tumours with PAM50 classification", n: 264, containedIn: "adapt-tumour-variant-cohort" },
  { id: "p76-ad-cdh", description: "Tumours with a CDH1 variant", n: 2, containedIn: "adapt-tumour-variant-cohort" },
];

const limits = {
  dcScore: "Only selected patients with sufficient tissue were studied. A score associated with recurrence after excision cannot show who benefits from radiation.",
  dcModel: "The clinical factors were measured together in a selected group with relatively few events. Associations can reflect other prognostic differences.",
  dcTam: "Tamoxifen was optional and sometimes started during follow-up. Treatment selection and timing can affect this comparison.",
  dcRisk: "Only some patients from the parent study had tissue available. The recurrence experience may differ for larger lesions or narrower margins.",
  naTotal: "The overall response count agrees with the table but differs from the sum of the arm counts in the prose. The overall percentage also conflicts with the enrolment total.",
  naPrimary: "The trial missed its prespecified response target. The table and text disagree on the response count with carboplatin and the precise P value.",
  naMarker: "Germline status was measured at baseline. A higher response rate across both arms cannot identify a greater benefit from adding carboplatin.",
  naSub: "The groups were small. The paper also labels the within-carrier result as an interaction in the prose, so differential benefit remains uncertain.",
  naSurvival: "Follow-up was immature. The methods define invasive disease-free survival from randomisation but the results use recurrence-free survival without clarifying whether the definitions agree.",
  naClinical: "Clinical response was missing in some patients on carboplatin. Clinical assessment cannot establish whether invasive disease remained at surgery.",
  naSurgery: "Surgical counts do not cover all randomised patients. Operability and patient preferences can influence which operation was performed.",
  naToxicity: "The table reports the highest grade per patient. These small groups give limited information about uncommon harms, their duration or repeated episodes.",
  naFever: "The grade-specific table and the prose give different counts for febrile neutropenia. The severity breakdown here follows the table.",
  naDose: "Dose reduction may depend on local practice in this open-label study. These data do not establish its effect on cancer control.",
  naStop: "The reported percentages do not reconcile with the numbers randomised per arm. Only the printed counts are used here.",
  meCut: "This is the earlier interim report in a selected high-risk population. Absolute gains reflect its follow-up and rounding, and later reports cover the same patients.",
  meSmall: "The smaller entry cohort had few events. Its estimates were immature and cannot establish a separate treatment effect.",
  meGroups: "The authors describe a consistent benefit without a numerical interaction test here. This cannot establish equal effects across subgroups.",
  meKi: "The Ki-67 groups overlap the main analysis. Similar subgroup results do not prove equal benefit or validate a treatment threshold.",
  meOs: "Overall survival was immature at this cutoff. Crude counts and follow-up status cannot replace the later time-to-event analysis.",
  meLiving: "This count includes only those alive with metastatic disease at the cutoff. Patients who had already died of metastatic disease are excluded.",
  meSafety: "These events were collected among patients entering long-term follow-up regardless of cause. The rates cannot be attributed to abemaciclib alone.",
  adMarker: "Tumour sequencing could not distinguish inherited from acquired variants. Only a subset of trial specimens could be analysed, and the marker groups differed at baseline.",
  adPool: "The pooled reference mixes different drugs and tumour genotypes. The direct randomised comparison within carriers was inconclusive.",
  adTreatment: "The sequencing substudy was small and treatment allocation was imbalanced. Separate response rates do not establish that tumour BRCA status predicts platinum benefit.",
  adSurvival: "Survival was secondary, with few events in the variant group. Further chemotherapy after surgery depended on response and could affect outcomes.",
  adResponse: "Response was measured after treatment. Subsequent chemotherapy was optional after complete response and otherwise required, complicating comparisons.",
  adOther: "These exploratory comparisons were not adjusted for multiple testing. Rare variants and few events limit precision.",
  adTypo: "The XML prints the lower confidence limit without its decimal point. The interval is omitted here.",
  adBiopsy: "These are results from successfully sequenced pretreatment biopsies. A tumour finding cannot establish inherited status or prevalence outside the sequenced group.",
};

const rows: [string, Endpoint, keyof typeof limits, string][] = [
  // E5194, selected women treated with excision alone.
  ["p76-dc-score", "ipsilateral-breast-tumour-recurrence", "dcScore", "For a 50-point increase in DCIS Score, the hazard ratio for an ipsilateral breast event was 2.31 (95% CI 1.15 to 4.49) adjusted for tamoxifen use."],
  ["p76-dc-crude", "ipsilateral-breast-tumour-recurrence", "dcScore", "For a 50-point increase in DCIS Score, the hazard ratio for an ipsilateral breast event was 2.38 (95% CI 1.19 to 4.6) without adjustment."],
  ["p76-dc-invasive", "ipsilateral-breast-tumour-recurrence", "dcScore", "For a 50-point increase in DCIS Score, the hazard ratio for an invasive ipsilateral breast event was 3.68 (95% CI 1.34 to 9.62) without adjustment."],
  ["p76-dc-score-model", "ipsilateral-breast-tumour-recurrence", "dcScore", "For a 50-point increase in DCIS Score, the hazard ratio for an ipsilateral breast event was 2.37 (95% CI 1.14 to 4.76) adjusted for tumour size and menopause."],
  ["p76-dc-recurrence", "ipsilateral-breast-tumour-recurrence", "dcScore", "For a 50-point increase in Recurrence Score, the hazard ratio for an ipsilateral breast event was 0.75 (95% CI 0.16 to 2.79) in hormone receptor-positive DCIS, adjusted for tamoxifen use."],
  ["p76-dc-tam-score", "ipsilateral-breast-tumour-recurrence", "dcTam", "For tamoxifen use versus no tamoxifen, the hazard ratio for a same-breast event was 0.56 (95% CI 0.24 to 1.15), adjusted for DCIS Score."],
  ["p76-dc-tam-rs", "ipsilateral-breast-tumour-recurrence", "dcTam", "For tamoxifen use versus no tamoxifen, the hazard ratio for a same-breast event was 0.56 (95% CI 0.24 to 1.16), adjusted for Recurrence Score in hormone receptor-positive disease."],
  ["p76-dc-age", "ipsilateral-breast-tumour-recurrence", "dcModel", "A 10-year increase in age had an unadjusted hazard ratio of 0.78 (95% CI 0.6 to 1.0) for a same-breast event."],
  ["p76-dc-menopause", "ipsilateral-breast-tumour-recurrence", "dcModel", "Postmenopause versus premenopause had an unadjusted hazard ratio of 0.51 (95% CI 0.29 to 0.95) for a same-breast event."],
  ["p76-dc-size", "ipsilateral-breast-tumour-recurrence", "dcModel", "A 5-mm increase in tumour size had an unadjusted hazard ratio of 1.51 (95% CI 1.12 to 2.0) for a same-breast event."],
  ["p76-dc-medium", "ipsilateral-breast-tumour-recurrence", "dcModel", "Tumour size 6 to 10 mm versus 5 mm or less had an unadjusted hazard ratio of 1.16 (95% CI 0.58 to 2.44) for a same-breast event."],
  ["p76-dc-large", "ipsilateral-breast-tumour-recurrence", "dcModel", "Tumour size over 10 mm versus 5 mm or less had an unadjusted hazard ratio of 1.81 (95% CI 0.82 to 4.03) for a same-breast event."],
  ["p76-dc-tam", "ipsilateral-breast-tumour-recurrence", "dcTam", "Tamoxifen use versus no tamoxifen had an unadjusted hazard ratio of 0.54 (95% CI 0.23 to 1.09) for a same-breast event."],
  ["p76-dc-margin-mid", "ipsilateral-breast-tumour-recurrence", "dcModel", "Margin 5 to 9 mm versus under 5 mm had an unadjusted hazard ratio of 0.75 (95% CI 0.38 to 1.5) for a same-breast event."],
  ["p76-dc-margin-wide", "ipsilateral-breast-tumour-recurrence", "dcModel", "Margin at least 10 mm or no tumour on re-excision versus under 5 mm had an unadjusted hazard ratio of 1.18 (95% CI 0.56 to 2.42) for a same-breast event."],
  ["p76-dc-cohort", "ipsilateral-breast-tumour-recurrence", "dcModel", "High-grade entry cohort versus low or intermediate grade entry cohort had an unadjusted hazard ratio of 1.09 (95% CI 0.49 to 2.16) for a same-breast event."],
  ["p76-dc-grade-mid", "ipsilateral-breast-tumour-recurrence", "dcModel", "Intermediate grade versus low grade had an unadjusted hazard ratio of 1.44 (95% CI 0.51 to 6.01) for a same-breast event."],
  ["p76-dc-grade-high", "ipsilateral-breast-tumour-recurrence", "dcModel", "High grade versus low grade had an unadjusted hazard ratio of 1.14 (95% CI 0.38 to 4.95) for a same-breast event."],
  ["p76-dc-necrosis-mid", "ipsilateral-breast-tumour-recurrence", "dcModel", "Comedo necrosis up to 30% versus none had an unadjusted hazard ratio of 0.8 (95% CI 0.3 to 1.81) for a same-breast event."],
  ["p76-dc-necrosis-high", "ipsilateral-breast-tumour-recurrence", "dcModel", "Comedo necrosis above 30% versus none had an unadjusted hazard ratio of 1.42 (95% CI 0.69 to 2.72) for a same-breast event."],
  ["p76-dc-van-nuys", "ipsilateral-breast-tumour-recurrence", "dcModel", "Intermediate Van Nuys risk versus low van nuys risk had an unadjusted hazard ratio of 1.04 (95% CI 0.57 to 1.86) for a same-breast event."],
  ["p76-dc-menopause-size", "ipsilateral-breast-tumour-recurrence", "dcModel", "For postmenopause versus premenopause, the hazard ratio for a same-breast event was 0.49 (95% CI 0.27 to 0.9), adjusted for size."],
  ["p76-dc-size-menopause", "ipsilateral-breast-tumour-recurrence", "dcModel", "For a 5-mm increase in tumour size, the hazard ratio for a same-breast event was 1.54 (95% CI 1.14 to 2.02), adjusted for menopause."],
  ["p76-dc-menopause-score", "ipsilateral-breast-tumour-recurrence", "dcModel", "For postmenopause versus premenopause, the hazard ratio for a same-breast event was 0.49 (95% CI 0.27 to 0.9), adjusted for size and DCIS Score."],
  ["p76-dc-size-score", "ipsilateral-breast-tumour-recurrence", "dcModel", "For a 5-mm increase in tumour size, the hazard ratio for a same-breast event was 1.52 (95% CI 1.11 to 2.01), adjusted for menopause and DCIS Score."],
  ["p76-dc-size-test", "ipsilateral-breast-tumour-recurrence", "dcModel", "The overall test for an association between tumour size categories and same-breast events gave P = 0.31."],
  ["p76-dc-margin-test", "ipsilateral-breast-tumour-recurrence", "dcModel", "The overall test for an association between margin categories and same-breast events gave P = 0.47."],
  ["p76-dc-grade-assessment", "ipsilateral-breast-tumour-recurrence", "dcModel", "Neither local nor central grading showed a statistically significant association with the risk of a same-breast event."],
  ["p76-dc-grade-test", "ipsilateral-breast-tumour-recurrence", "dcModel", "The overall test for an association between central grade and same-breast events gave P = 0.69."],
  ["p76-dc-necrosis-test", "ipsilateral-breast-tumour-recurrence", "dcModel", "The overall test for an association between comedo necrosis extent and same-breast events gave P = 0.47."],
  ["p76-dc-events-all", "ipsilateral-breast-tumour-recurrence", "dcRisk", "The investigators recorded 46 events in the same breast after excision without radiation."],
  ["p76-dc-events-only", "ipsilateral-breast-tumour-recurrence", "dcRisk", "The investigators recorded 26 DCIS-only recurrences in the same breast after excision without radiation."],
  ["p76-dc-events-invasive", "ipsilateral-breast-tumour-recurrence", "dcRisk", "The investigators recorded 20 invasive cancers in the same breast after excision without radiation."],
  ["p76-dc-any-risk", "ipsilateral-breast-tumour-recurrence", "dcScore", "Ten-year risks of an ipsilateral breast event were 10.6%, 26.7% and 25.9% for low, intermediate and high DCIS Scores, respectively."],
  ["p76-dc-invasive-risk", "ipsilateral-breast-tumour-recurrence", "dcScore", "Ten-year risks of an invasive ipsilateral breast event were 3.7%, 12.3% and 19.2% for low, intermediate and high DCIS Scores, respectively."],
  ["p76-dc-lower", "ipsilateral-breast-tumour-recurrence", "dcRisk", "After excision alone for low or intermediate grade DCIS up to 2.5 cm, the ten-year risk of an event in the same breast was 14.6%."],
  ["p76-dc-higher", "ipsilateral-breast-tumour-recurrence", "dcRisk", "After excision alone for high grade DCIS up to 1 cm, the ten-year risk of an event in the same breast was 19.0%."],
  ["p76-dc-contra-dcis", "contralateral-breast-cancer", "dcModel", "The study found no statistically significant association between DCIS Score and cancer in the other breast."],
  ["p76-dc-contra-rs", "contralateral-breast-cancer", "dcModel", "The study found no statistically significant association between Recurrence Score and cancer in the other breast."],
  ["p76-dc-consistency", "ipsilateral-breast-tumour-recurrence", "dcTam", "The authors described a similar association between DCIS Score and same-breast events with and without tamoxifen."],
  ["p76-dc-proliferation-all", "ipsilateral-breast-tumour-recurrence", "dcModel", "The authors reported an association between proliferation gene expression and ipsilateral breast event risk without giving an estimate in the text."],
  ["p76-dc-proliferation-invasive", "ipsilateral-breast-tumour-recurrence", "dcModel", "The authors reported an association between proliferation gene expression and invasive ipsilateral breast event risk without giving an estimate in the text."],

  // NACATRINE, including both severity bands for every term in Table 4.
  ["p76-na-total", "pathologic-complete-response", "naTotal", "Across both arms the authors report 54 complete responses (36.7%). The count and percentage do not reconcile with the randomised total."],
  ["p76-na-odds", "pathologic-complete-response", "naPrimary", "The table gives an odds ratio of 1.85 (95% CI 0.91 to 3.75) for pathological complete response with versus without carboplatin."],
  ["p76-na-response-table", "pathologic-complete-response", "naPrimary", "The table reports 32 complete responses (43.8%) with carboplatin and 22 (30.1%) without it. The prose reports a different count."],
  ["p76-na-brca", "pathologic-complete-response", "naMarker", "Across regimens the odds ratio for complete response was 3.74 (95% CI 1.58 to 8.82) for germline BRCA carriers versus noncarriers."],
  ["p76-na-odds-mut", "pathologic-complete-response", "naSub", "For germline BRCA carriers, the odds ratio for complete response with versus without carboplatin was 2.75 (95% CI 0.58 to 12.98)."],
  ["p76-na-odds-wt", "pathologic-complete-response", "naSub", "For BRCA wild type, the odds ratio for complete response with versus without carboplatin was 1.67 (95% CI 0.75 to 3.68)."],
  ["p76-na-os", "overall-survival", "naSurvival", "In NACATRINE (neoadjuvant chemotherapy for stage II or III triple-negative breast cancer), the overall survival hazard ratio with versus without carboplatin was 1.14 (95% CI 0.58 to 2.22)."],
  ["p76-na-os-median", "overall-survival", "naSurvival", "Median overall survival had not been reached after median follow-up of 47.7 months."],
  ["p76-na-rfs", "recurrence-free-survival", "naSurvival", "For recurrence-free survival, the hazard ratio with versus without carboplatin was 1.19 (95% CI 0.65 to 2.21)."],
  ["p76-na-rfs-median", "recurrence-free-survival", "naSurvival", "Median recurrence-free survival had not been reached after median follow-up of 47.7 months."],
  ["p76-na-rfs-rate", "recurrence-free-survival", "naSurvival", "At three years, 66% with carboplatin and 69.6% without it were free from recurrence."],
  ["p76-na-clinical-test", "objective-response", "naClinical", "The comparison across clinical response categories gave P = 0.766."],
  ["p76-na-complete", "clinical-complete-response", "naClinical", "Complete clinical response was recorded in 56.2% with carboplatin and 56.2% without it."],
  ["p76-na-partial", "objective-response", "naClinical", "Partial clinical response was recorded in 24.7% with carboplatin and 32.8% without it."],
  ["p76-na-stable", "objective-response", "naClinical", "Stable disease was recorded in 5.5% with carboplatin and 5.5% without it."],
  ["p76-na-progression", "clinical-progression", "naClinical", "Clinical progression was recorded in 8.2% with carboplatin and 5.5% without it."],
  ["p76-na-bcs", "treatment-received", "naSurgery", "Breast-conserving surgery was recorded in 28.6% with carboplatin and 36.1% without it."],
  ["p76-na-mast", "treatment-received", "naSurgery", "Mastectomy was recorded in 71.4% with carboplatin and 63.9% without it."],
  ["p76-na-bcs-total", "treatment-received", "naSurgery", "The paper reports an overall breast conservation rate of 32.3% after neoadjuvant chemotherapy."],
  ["p76-na-anaemia-lower", "adverse-event", "naToxicity", "For anaemia of grade 1 or 2, the counts were 63 with carboplatin and 55 without it."],
  ["p76-na-anaemia-severe", "adverse-event", "naToxicity", "For anaemia of grade 3 or higher, the counts were 1 with carboplatin and 1 without it."],
  ["p76-na-neutropenia-lower", "adverse-event", "naToxicity", "For neutropenia of grade 1 or 2, the counts were 47 with carboplatin and 27 without it."],
  ["p76-na-neutropenia-severe", "adverse-event", "naToxicity", "For neutropenia of grade 3 or higher, the counts were 11 with carboplatin and 8 without it."],
  ["p76-na-platelets-lower", "adverse-event", "naToxicity", "For thrombocytopenia of grade 1 or 2, the counts were 5 with carboplatin and 2 without it."],
  ["p76-na-platelets-severe", "adverse-event", "naToxicity", "For thrombocytopenia of grade 3 or higher, the counts were 0 with carboplatin and 0 without it."],
  ["p76-na-fever-lower", "adverse-event", "naFever", "For febrile neutropenia of grade 1 or 2, the counts were 4 with carboplatin and 1 without it."],
  ["p76-na-fever-severe", "adverse-event", "naFever", "For febrile neutropenia of grade 3 or higher, the counts were 1 with carboplatin and 0 without it."],
  ["p76-na-nausea-lower", "adverse-event", "naToxicity", "For nausea of grade 1 or 2, the counts were 56 with carboplatin and 57 without it."],
  ["p76-na-nausea-severe", "adverse-event", "naToxicity", "For nausea of grade 3 or higher, the counts were 0 with carboplatin and 0 without it."],
  ["p76-na-vomiting-lower", "adverse-event", "naToxicity", "For vomiting of grade 1 or 2, the counts were 18 with carboplatin and 22 without it."],
  ["p76-na-vomiting-severe", "adverse-event", "naToxicity", "For vomiting of grade 3 or higher, the counts were 0 with carboplatin and 0 without it."],
  ["p76-na-fatigue-lower", "adverse-event", "naToxicity", "For fatigue of grade 1 or 2, the counts were 58 with carboplatin and 56 without it."],
  ["p76-na-fatigue-severe", "adverse-event", "naToxicity", "For fatigue of grade 3 or higher, the counts were 1 with carboplatin and 0 without it."],
  ["p76-na-mucositis-lower", "adverse-event", "naToxicity", "For mucositis of grade 1 or 2, the counts were 20 with carboplatin and 21 without it."],
  ["p76-na-mucositis-severe", "adverse-event", "naToxicity", "For mucositis of grade 3 or higher, the counts were 0 with carboplatin and 0 without it."],
  ["p76-na-enzymes-lower", "adverse-event", "naToxicity", "For raised ALT or AST of grade 1 or 2, the counts were 16 with carboplatin and 14 without it."],
  ["p76-na-enzymes-severe", "adverse-event", "naToxicity", "For raised ALT or AST of grade 3 or higher, the counts were 0 with carboplatin and 0 without it."],
  ["p76-na-neuropathy-lower", "adverse-event", "naToxicity", "For neuropathy of grade 1 or 2, the counts were 31 with carboplatin and 31 without it."],
  ["p76-na-neuropathy-severe", "adverse-event", "naToxicity", "For neuropathy of grade 3 or higher, the counts were 4 with carboplatin and 0 without it."],
  ["p76-na-pruritus-lower", "adverse-event", "naToxicity", "For pruritus of grade 1 or 2, the counts were 16 with carboplatin and 22 without it."],
  ["p76-na-pruritus-severe", "adverse-event", "naToxicity", "For pruritus of grade 3 or higher, the counts were 1 with carboplatin and 0 without it."],
  ["p76-na-rash-lower", "adverse-event", "naToxicity", "Grade 1 or 2 rash was reported in 19.2% with carboplatin and 27.4% without it."],
  ["p76-na-rash-severe", "adverse-event", "naToxicity", "For rash of grade 3 or higher, the counts were 0 with carboplatin and 0 without it."],
  ["p76-na-reduced", "treatment-received", "naDose", "Dose reduction was reported for 22 patients with carboplatin and 7 without it."],
  ["p76-na-haem", "treatment-received", "naDose", "Dose reduction for haematological toxicity was reported for 19 patients with carboplatin and 7 without it."],
  ["p76-na-other", "treatment-received", "naDose", "Dose reduction for non-haematological toxicity was reported for 3 patients with carboplatin and 0 without it."],
  ["p76-na-stop", "treatment-discontinuation", "naStop", "The table lists 13 discontinuations with carboplatin and 9 without it. The percentages do not match the full arm sizes."],

  // monarchE interim report. The earlier ingestion owns the main IDFS and OS ratios.
  ["p76-me-idfs-all-events", "invasive-disease-free-survival", "meCut", "In the full trial, the interim report counted 407 invasive disease-free survival events with abemaciclib plus endocrine therapy and 585 with endocrine therapy alone."],
  ["p76-me-idfs-one-events", "invasive-disease-free-survival", "meCut", "In cohort 1, the interim report counted 382 invasive disease-free survival events with abemaciclib plus endocrine therapy and 553 with endocrine therapy alone."],
  ["p76-me-idfs-one-5y", "invasive-disease-free-survival", "meCut", "In cohort 1, five-year invasive disease-free survival was 83.2% with abemaciclib plus endocrine therapy and 75.3% with endocrine therapy alone."],
  ["p76-me-idfs-high-events", "invasive-disease-free-survival", "meKi", "In cohort 1 with high Ki-67, the interim report counted 176 invasive disease-free survival events with abemaciclib plus endocrine therapy and 251 with endocrine therapy alone."],
  ["p76-me-idfs-high-5y", "invasive-disease-free-survival", "meKi", "In cohort 1 with high Ki-67, five-year invasive disease-free survival was 81.0% with abemaciclib plus endocrine therapy and 72.0% with endocrine therapy alone."],
  ["p76-me-idfs-low-events", "invasive-disease-free-survival", "meKi", "In cohort 1 with low Ki-67, the interim report counted 116 invasive disease-free survival events with abemaciclib plus endocrine therapy and 171 with endocrine therapy alone."],
  ["p76-me-idfs-low-5y", "invasive-disease-free-survival", "meKi", "In cohort 1 with low Ki-67, five-year invasive disease-free survival was 86.3% with abemaciclib plus endocrine therapy and 80.2% with endocrine therapy alone."],
  ["p76-me-idfs-two-events", "invasive-disease-free-survival", "meSmall", "In cohort 2, the interim report counted 25 invasive disease-free survival events with abemaciclib plus endocrine therapy and 32 with endocrine therapy alone."],
  ["p76-me-nodes", "invasive-disease-free-survival", "meGroups", "The authors described a consistent benefit from adding abemaciclib across groups defined by number of involved nodes."],
  ["p76-me-endocrine", "invasive-disease-free-survival", "meGroups", "The authors described a consistent benefit from adding abemaciclib across groups defined by choice of endocrine therapy."],
  ["p76-me-idfs-consistent", "invasive-disease-free-survival", "meKi", "The authors described a consistent invasive disease-free survival benefit from adding abemaciclib across Ki-67 groups."],
  ["p76-me-idfs-gain-2", "invasive-disease-free-survival", "meCut", "At 2 years the authors reported an absolute invasive disease-free survival gain of 2.8 percentage points with added abemaciclib."],
  ["p76-me-idfs-gain-3", "invasive-disease-free-survival", "meCut", "At 3 years the authors reported an absolute invasive disease-free survival gain of 4.8 percentage points with added abemaciclib."],
  ["p76-me-idfs-gain-4", "invasive-disease-free-survival", "meCut", "At 4 years the authors reported an absolute invasive disease-free survival gain of 6 percentage points with added abemaciclib."],
  ["p76-me-idfs-gain-5", "invasive-disease-free-survival", "meCut", "At 5 years the authors reported an absolute invasive disease-free survival gain of 7.6 percentage points with added abemaciclib."],
  ["p76-me-drfs-all-events", "distant-disease-free-survival", "meCut", "In the full trial, the interim report counted 345 distant relapse-free survival events with abemaciclib plus endocrine therapy and 501 with endocrine therapy alone."],
  ["p76-me-drfs-all-hr", "distant-disease-free-survival", "meCut", "In the full trial, the interim hazard ratio for distant relapse-free survival with abemaciclib plus endocrine therapy versus endocrine therapy alone was 0.675 (95% CI 0.588 to 0.774)."],
  ["p76-me-drfs-all-5y", "distant-disease-free-survival", "meCut", "In the full trial, five-year distant relapse-free survival was 86.0% with abemaciclib plus endocrine therapy and 79.2% with endocrine therapy alone."],
  ["p76-me-drfs-one-events", "distant-disease-free-survival", "meCut", "In cohort 1, the interim report counted 325 distant relapse-free survival events with abemaciclib plus endocrine therapy and 477 with endocrine therapy alone."],
  ["p76-me-drfs-one-hr", "distant-disease-free-survival", "meCut", "In cohort 1, the interim hazard ratio for distant relapse-free survival with abemaciclib plus endocrine therapy versus endocrine therapy alone was 0.665 (95% CI 0.577 to 0.765)."],
  ["p76-me-drfs-one-5y", "distant-disease-free-survival", "meCut", "In cohort 1, five-year distant relapse-free survival was 85.6% with abemaciclib plus endocrine therapy and 78.5% with endocrine therapy alone."],
  ["p76-me-drfs-high-events", "distant-disease-free-survival", "meKi", "In cohort 1 with high Ki-67, the interim report counted 152 distant relapse-free survival events with abemaciclib plus endocrine therapy and 221 with endocrine therapy alone."],
  ["p76-me-drfs-high-hr", "distant-disease-free-survival", "meKi", "In cohort 1 with high Ki-67, the interim hazard ratio for distant relapse-free survival with abemaciclib plus endocrine therapy versus endocrine therapy alone was 0.634 (95% CI 0.515 to 0.781)."],
  ["p76-me-drfs-high-5y", "distant-disease-free-survival", "meKi", "In cohort 1 with high Ki-67, five-year distant relapse-free survival was 83.4% with abemaciclib plus endocrine therapy and 75.2% with endocrine therapy alone."],
  ["p76-me-drfs-low-events", "distant-disease-free-survival", "meKi", "In cohort 1 with low Ki-67, the interim report counted 96 distant relapse-free survival events with abemaciclib plus endocrine therapy and 143 with endocrine therapy alone."],
  ["p76-me-drfs-low-hr", "distant-disease-free-survival", "meKi", "In cohort 1 with low Ki-67, the interim hazard ratio for distant relapse-free survival with abemaciclib plus endocrine therapy versus endocrine therapy alone was 0.664 (95% CI 0.512 to 0.861)."],
  ["p76-me-drfs-low-5y", "distant-disease-free-survival", "meKi", "In cohort 1 with low Ki-67, five-year distant relapse-free survival was 88.6% with abemaciclib plus endocrine therapy and 83.5% with endocrine therapy alone."],
  ["p76-me-drfs-two-events", "distant-disease-free-survival", "meSmall", "In cohort 2, the interim report counted 20 distant relapse-free survival events with abemaciclib plus endocrine therapy and 24 with endocrine therapy alone."],
  ["p76-me-drfs-two-hr", "distant-disease-free-survival", "meSmall", "In cohort 2, the interim hazard ratio for distant relapse-free survival with abemaciclib plus endocrine therapy versus endocrine therapy alone was 0.892 (95% CI 0.485 to 1.643)."],
  ["p76-me-drfs-consistent", "distant-disease-free-survival", "meKi", "The authors described a consistent distant relapse-free survival benefit from adding abemaciclib across Ki-67 groups."],
  ["p76-me-drfs-gain-2", "distant-disease-free-survival", "meCut", "At 2 years the authors reported an absolute distant relapse-free survival gain of 2.5 percentage points with added abemaciclib."],
  ["p76-me-drfs-gain-3", "distant-disease-free-survival", "meCut", "At 3 years the authors reported an absolute distant relapse-free survival gain of 4.1 percentage points with added abemaciclib."],
  ["p76-me-drfs-gain-4", "distant-disease-free-survival", "meCut", "At 4 years the authors reported an absolute distant relapse-free survival gain of 5.3 percentage points with added abemaciclib."],
  ["p76-me-drfs-gain-5", "distant-disease-free-survival", "meCut", "At 5 years the authors reported an absolute distant relapse-free survival gain of 6.7 percentage points with added abemaciclib."],
  ["p76-me-os-all-events", "overall-survival", "meOs", "In the full trial, the interim report counted 208 deaths with abemaciclib plus endocrine therapy and 234 with endocrine therapy alone."],
  ["p76-me-os-one-events", "overall-survival", "meOs", "In cohort 1, the interim report counted 197 deaths with abemaciclib plus endocrine therapy and 223 with endocrine therapy alone."],
  ["p76-me-os-one-hr", "overall-survival", "meOs", "In cohort 1, the interim hazard ratio for overall survival with abemaciclib plus endocrine therapy versus endocrine therapy alone was 0.894 (95% CI 0.738 to 1.084)."],
  ["p76-me-os-high-events", "overall-survival", "meOs", "In cohort 1 with high Ki-67, the interim report counted 92 deaths with abemaciclib plus endocrine therapy and 121 with endocrine therapy alone."],
  ["p76-me-os-low-events", "overall-survival", "meOs", "In cohort 1 with low Ki-67, the interim report counted 56 deaths with abemaciclib plus endocrine therapy and 62 with endocrine therapy alone."],
  ["p76-me-os-low-hr", "overall-survival", "meOs", "In cohort 1 with low Ki-67, the interim hazard ratio for overall survival with abemaciclib plus endocrine therapy versus endocrine therapy alone was 0.911 (95% CI 0.633 to 1.309)."],
  ["p76-me-os-two-events", "overall-survival", "meOs", "In cohort 2, the interim report counted 11 deaths with abemaciclib plus endocrine therapy and 11 with endocrine therapy alone."],
  ["p76-me-os-two-hr", "overall-survival", "meOs", "In cohort 2, the interim hazard ratio for overall survival with abemaciclib plus endocrine therapy versus endocrine therapy alone was 1.078 (95% CI 0.465 to 2.501)."],
  ["p76-me-living-metastatic", "distant-metastasis", "meLiving", "At the interim analysis, 138 patients were alive with metastatic disease on the abemaciclib arm versus 269 on endocrine therapy alone."],
  ["p76-me-deaths", "overall-survival", "meOs", "Death from any cause at the interim analysis was reported for 7.4% with added abemaciclib and 8.3% with endocrine therapy alone."],
  ["p76-me-alive", "overall-survival", "meOs", "At the interim analysis, the proportions alive and still in follow-up were 84% with added abemaciclib and 81.4% with endocrine therapy alone."],
  ["p76-me-lost", "overall-survival", "meOs", "Withdrawal or loss to follow-up at the interim analysis was reported for 8.6% with added abemaciclib and 10.3% with endocrine therapy alone."],
  ["p76-me-serious", "adverse-event", "meSafety", "In long-term follow-up, serious adverse events occurred in 6.5% with added abemaciclib and 7.3% with endocrine therapy alone."],
  ["p76-me-serious-infection", "adverse-event", "meSafety", "The authors reported more serious infections with endocrine therapy alone during long-term follow-up."],
  ["p76-me-serious-gi", "adverse-event", "meSafety", "The authors reported more serious gastrointestinal disorders with endocrine therapy alone during long-term follow-up."],

  // WSG-ADAPT-TN secondary analysis of pretreatment biopsies.
  ["p76-ad-pcr-strict", "pathologic-complete-response", "adMarker", "Using the ypT0/ypN0 definition, complete response occurred in 45.2% with a tumour BRCA variant versus 30.8% with wild type."],
  ["p76-ad-pcr-standard", "pathologic-complete-response", "adMarker", "Using the ypT0is/ypN0 definition, complete response occurred in 45.2% with a tumour BRCA variant versus 34.4% with wild type."],
  ["p76-ad-or-brca", "pathologic-complete-response", "adMarker", "The odds ratio for complete response was 1.58 (95% CI 0.81 to 3.07) for tumour BRCA variants versus wild type."],
  ["p76-ad-or-pool", "pathologic-complete-response", "adPool", "The odds ratio for complete response was 3.41 (95% CI 1.11 to 10.5) for the BRCA variant carboplatin subgroup versus everyone else."],
  ["p76-ad-or-within", "pathologic-complete-response", "adMarker", "The odds ratio for complete response was 1.96 (95% CI 0.61 to 6.29) for tumour BRCA variants versus wild type on carboplatin."],
  ["p76-ad-or-gem-adjusted", "pathologic-complete-response", "adMarker", "The odds ratio for complete response was 2.34 (95% CI 0.88 to 6.19) for tumour BRCA variants versus wild type on gemcitabine after adjustment."],
  ["p76-ad-or-all-adjusted", "pathologic-complete-response", "adMarker", "The odds ratio for complete response was 1.87 (95% CI 0.87 to 4) for tumour BRCA variants versus wild type after adjustment."],
  ["p76-ad-or-carbo-adjusted", "pathologic-complete-response", "adMarker", "The odds ratio for complete response was 1.47 (95% CI 0.41 to 5.21) for tumour BRCA variants versus wild type on carboplatin after adjustment."],
  ["p76-ad-mut-pcr", "pathologic-complete-response", "adTreatment", "Among patients with tumour BRCA variants, complete response occurred in 64.3% with carboplatin and 35.7% with gemcitabine."],
  ["p76-ad-wt-pcr", "pathologic-complete-response", "adTreatment", "In BRCA wild-type tumours the reported complete response rates were 47.9% with carboplatin and 24.6% with gemcitabine."],
  ["p76-ad-pcr-consistency", "pathologic-complete-response", "adTreatment", "The authors suggested a larger response difference with a tumour BRCA variant. They did not report an interaction test."],
  ["p76-ad-tp53-pcr", "pathologic-complete-response", "adOther", "The authors reported little association between tumour TP53 variants and pathological complete response."],
  ["p76-ad-pik-pcr", "pathologic-complete-response", "adOther", "Among those with a tumour PIK3CA variant, the reported complete response rate was 18.2%."],
  ["p76-ad-idfs-events", "invasive-disease-free-survival", "adSurvival", "The sequenced cohort had 64 invasive disease-free survival events at a median follow-up of 60 months."],
  ["p76-ad-os-events", "overall-survival", "adSurvival", "The sequenced cohort had 44 overall survival events at a median follow-up of 60 months."],
  ["p76-ad-idfs-mut-hr", "invasive-disease-free-survival", "adSurvival", "For tumours with a pathogenic BRCA variant, the invasive disease-free survival hazard ratio with carboplatin versus gemcitabine was 0.54 (95% CI 0.11 to 2.6)."],
  ["p76-ad-idfs-mut-rates", "invasive-disease-free-survival", "adSurvival", "For tumours with a pathogenic BRCA variant, five-year invasive disease-free survival was 84.4% with carboplatin and 74.1% with gemcitabine."],
  ["p76-ad-idfs-wt-hr", "invasive-disease-free-survival", "adSurvival", "For BRCA wild-type tumours, the invasive disease-free survival hazard ratio with carboplatin versus gemcitabine was 1.02 (95% CI 0.6 to 1.74)."],
  ["p76-ad-idfs-wt-rates", "invasive-disease-free-survival", "adSurvival", "For BRCA wild-type tumours, five-year invasive disease-free survival was 75.2% with carboplatin and 75.7% with gemcitabine."],
  ["p76-ad-os-mut-hr", "overall-survival", "adSurvival", "For tumours with a pathogenic BRCA variant, the overall survival hazard ratio with carboplatin versus gemcitabine was 0.41 (95% CI 0.05 to 3.54)."],
  ["p76-ad-os-wt-hr", "overall-survival", "adSurvival", "For BRCA wild-type tumours, the overall survival hazard ratio with carboplatin versus gemcitabine was 1.18 (95% CI 0.62 to 2.23)."],
  ["p76-ad-os-wt-rates", "overall-survival", "adSurvival", "For BRCA wild-type tumours, five-year overall survival was 77.8% with carboplatin and 82.8% with gemcitabine."],
  ["p76-ad-idfs-brca", "invasive-disease-free-survival", "adMarker", "Five-year invasive disease-free survival was 77.1% with a tumour BRCA variant and 75.4% with wild type."],
  ["p76-ad-idfs-wt-response", "invasive-disease-free-survival", "adResponse", "For BRCA wild-type tumours, five-year invasive disease-free survival was 65.4% without complete response and 94.4% with complete response."],
  ["p76-ad-idfs-mut-response", "invasive-disease-free-survival", "adResponse", "For tumours with a pathogenic BRCA variant, five-year invasive disease-free survival was 68.5% without complete response and 87.2% with complete response."],
  ["p76-ad-os-wt-response", "overall-survival", "adResponse", "For BRCA wild-type tumours, five-year overall survival was 71.9% without complete response and 97% with complete response."],
  ["p76-ad-os-mut-response", "overall-survival", "adResponse", "For tumours with a pathogenic BRCA variant, five-year overall survival was 72.6% without complete response and 100% with complete response."],
  ["p76-ad-idfs-response-events", "invasive-disease-free-survival", "adResponse", "Among 96 patients with a complete response, 8 invasive disease-free survival events were recorded."],
  ["p76-ad-tp53-rates", "invasive-disease-free-survival", "adOther", "Five-year invasive disease-free survival was 74% with a tumour TP53 variant and 87.4% with wild type."],
  ["p76-ad-tp53-os", "overall-survival", "adOther", "The authors described a less distinct association between tumour TP53 status and overall survival."],
  ["p76-ad-pik3ca-rates", "invasive-disease-free-survival", "adOther", "Five-year invasive disease-free survival was 56.1% with a tumour PIK3CA variant and 77.6% with wild type."],
  ["p76-ad-pik3ca-os", "overall-survival", "adOther", "The authors described a less distinct association between tumour PIK3CA status and overall survival."],
  ["p76-ad-pik-hr", "invasive-disease-free-survival", "adTypo", "For tumour PIK3CA variants versus wild type, the invasive disease-free survival hazard ratio was 1.61 (P = 0.19)."],
  ["p76-ad-biopsy-brca1", "breast-biopsy", "adBiopsy", "Pathogenic variants in BRCA1 alone were found in 37 pretreatment tumour samples (13.9%)."],
  ["p76-ad-biopsy-brca-both", "breast-biopsy", "adBiopsy", "Pathogenic variants in both BRCA1 and BRCA2 were found in 2 pretreatment tumour samples (0.8%)."],
  ["p76-ad-biopsy-brca2", "breast-biopsy", "adBiopsy", "Pathogenic variants in BRCA2 alone were found in 3 pretreatment tumour samples (1.1%)."],
  ["p76-ad-biopsy-brca-any", "breast-biopsy", "adBiopsy", "Pathogenic variants in either or both BRCA genes were found in 42 pretreatment tumour samples (15.8%)."],
  ["p76-ad-biopsy-tp53", "breast-biopsy", "adBiopsy", "Pathogenic variants in TP53 were found in 233 pretreatment tumour samples (87.6%)."],
  ["p76-ad-biopsy-pik3ca", "breast-biopsy", "adBiopsy", "Pathogenic variants in PIK3CA were found in 22 pretreatment tumour samples (8.3%)."],
  ["p76-ad-biopsy-pten", "breast-biopsy", "adBiopsy", "Pathogenic variants in PTEN were found in 15 pretreatment tumour samples (5.6%)."],
  ["p76-ad-biopsy-palb2", "breast-biopsy", "adBiopsy", "Pathogenic variants in PALB2 were found in 5 pretreatment tumour samples (1.9%)."],
  ["p76-ad-biopsy-bard1", "breast-biopsy", "adBiopsy", "Pathogenic variants in BARD1 were found in 3 pretreatment tumour samples (1.1%)."],
  ["p76-ad-biopsy-fancm", "breast-biopsy", "adBiopsy", "Pathogenic variants in FANCM were found in 3 pretreatment tumour samples (1.1%)."],
  ["p76-ad-biopsy-cdh1", "breast-biopsy", "adBiopsy", "Pathogenic variants in CDH1 were found in 2 pretreatment tumour samples (0.8%)."],
  ["p76-ad-biopsy-chek2", "breast-biopsy", "adBiopsy", "Pathogenic variants in CHEK2 were found in 2 pretreatment tumour samples (0.8%)."],
  ["p76-ad-biopsy-rad50", "breast-biopsy", "adBiopsy", "A pathogenic variant in RAD50 was found in 1 pretreatment tumour sample (0.4%)."],
  ["p76-ad-biopsy-rad51c", "breast-biopsy", "adBiopsy", "A pathogenic variant in RAD51C was found in 1 pretreatment tumour sample (0.4%)."],
  ["p76-ad-biopsy-rad51d", "breast-biopsy", "adBiopsy", "A pathogenic variant in RAD51D was found in 1 pretreatment tumour sample (0.4%)."],
  ["p76-ad-biopsy-stk11", "breast-biopsy", "adBiopsy", "A pathogenic variant in STK11 was found in 1 pretreatment tumour sample (0.4%)."],
  ["p76-ad-biopsy-xrcc2", "breast-biopsy", "adBiopsy", "A pathogenic variant in XRCC2 was found in 1 pretreatment tumour sample (0.4%)."],
  ["p76-ad-biopsy-map3k1", "breast-biopsy", "adBiopsy", "A pathogenic variant in MAP3K1 was found in 1 pretreatment tumour sample (0.4%)."],
  ["p76-ad-biopsy-none", "breast-biopsy", "adBiopsy", "No pathogenic variant was identified in 22 pretreatment samples (8.3%)."],
  ["p76-ad-pam50", "breast-biopsy", "adBiopsy", "The nonbasal subtype was found in 56.3% of tumours with PIK3CA or PTEN variants and 9.1% without them."],
  ["p76-ad-cdh", "breast-biopsy", "adBiopsy", "Both CDH1-positive samples were from invasive lobular cancers."],
];

const owner = (id: string) => id.startsWith("p76-dc-") ? "breast-surgery"
  : id.startsWith("p76-me-") ? "hr-positive-cdk46" : "tnbc-residual";

function population(id: string, cohort: string): Situation {
  if (id.startsWith("p76-dc-")) return { cancer: "ductal-carcinoma-in-situ" };
  if (id.startsWith("p76-me-")) {
    if (cohort === "monarche-cohort-2") return COHORT_2_READER;
    if (cohort === "monarche-cohort-1-ki67-low") return KI67_LOW;
    if (cohort === "monarche-cohort-1-ki67-high") return { ...NODE_POSITIVE, ki67: ["20-percent-or-more"] };
    return NODE_POSITIVE;
  }
  if (id.startsWith("p76-ad-")) return { cancer: "breast-cancer", phase: ["neoadjuvant"], receptorStatus: ["triple-negative"] };
  if (cohort === "p76-na-mut") return { ...STAGE_II_III_TNBC, germlineBrca: ["pathogenic-variant"] };
  if (cohort === "p76-na-wt") return { ...STAGE_II_III_TNBC, germlineBrca: ["no-variant"] };
  return STAGE_II_III_TNBC;
}

type Clinical = Extract<PaperResult, { endpoint: string; groupBasis: string }>;
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay">;
const observed = (qualifier: string): InterventionItem => ({ kind: "observation", id: "measured-characteristic", qualifier });

function contrast(id: string, r: Clinical): Contrast {
  if (r.groupBasis === "assigned-treatment") {
    // Background endocrine therapy and the shared NACATRINE backbone are
    // implicit, matching the original bindings in their respective slices.
    if (id.startsWith("p76-me-")) return { intervention: ["abemaciclib"], comparator: [], comparatorKind: "observation" };
    if (id.startsWith("p76-na-")) return { intervention: ["carboplatin"], comparator: [], comparatorKind: "observation" };
    return { intervention: ["nab-paclitaxel", "carboplatin"], comparator: ["nab-paclitaxel", "gemcitabine"], comparatorKind: "active" };
  }
  // Biopsy findings are specimen readouts. Identify the assay and keep
  // them separate from clinical response and from uptake of biopsy.
  const assay = r.endpointType === "biomarker" ? "Pretreatment tumour sequencing" : undefined;
  if (r.groupBasis === "single-group") {
    return { intervention: [observed(r.population + ", " + r.endpoint)], comparator: [], comparatorKind: "none", assay };
  }
  // Keep continuous predictors continuous and multi-category tests intact.
  // These are observations in a trial, not randomised treatment contrasts.
  const labels = r.kind === "relative-effect" ? (r.perUnit ? [r.perUnit] : [r.group!, r.referenceGroup!])
    : r.kind === "effect-modification-claim" ? [r.contrast, r.modifier]
    : "groups" in r && r.groups ? r.groups.map(g => typeof g === "string" ? g : g.group) : [];
  if (!labels.length) throw new Error("Missing measured contrast for " + id);
  return {
    intervention: [observed(labels.length > 2 ? labels.join(" / ") : labels[0])],
    comparator: labels.length === 2 ? [observed(labels[1])] : [], comparatorKind: "observation", assay,
  };
}

const results = new Map(["23641039", "37578666", "38194616", "40009381"]
  .flatMap(pmid => paperResults[pmid]).flatMap(r => "id" in r && r.id ? [[r.id, r] as const] : []));

export function appendPool76(name: string, slice: SliceAddition) {
  if (!["breast-surgery", "tnbc-residual", "hr-positive-cdk46"].includes(name)) return;
  slice.cohorts.push(...cohorts.filter(c => owner(c.id) === name));
  for (const [result, endpoint, reason, statement] of rows) {
    if (owner(result) !== name) continue;
    const r = results.get(result);
    if (!r || !("cohort" in r) || !r.cohort || !("groupBasis" in r)) throw new Error("Missing Pool 76 result " + result);
    const situation = population(result, r.cohort);
    const { comparatorKind, ...arms } = contrast(result, r);
    const single = r.groupBasis === "single-group";
    const assigned = r.groupBasis === "assigned-treatment";
    const rate = ["reported-percentage", "observed-proportion", "landmark-rate", "event-count"].includes(r.kind);
    const kind = r.endpointType === "safety" ? "safety" : single || r.endpointType === "biomarker" ? "rate"
      : !assigned ? "prognosis" : rate ? "rate" : "effect";
    const limit = limits[reason];
    const applicability: Record<string, string> = {};
    if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
    if (r.analysis === "exploratory") applicability.analysis = limit;
    if (r.maturity?.final === false) applicability.immature = limit;
    if (kind === "effect" && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
      applicability.imprecise = "The interval includes lower and higher values than the reference.";
    }
    slice.bindings.push({ result, population: situation, endpoint, comparatorKind, ...arms });
    slice.claims.push({
      id: result, statement, situation, kind, ...arms, outcome: { endpoint, timeOrigin: r.timeOrigin },
      evidence: [{
        result, direction: "supports", applicability,
        inference: single ? "single-arm" : r.endpointType === "biomarker" ? "rate-description"
          : !assigned ? "prognostic-association" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
      }],
    });
    const target = { claim: result }, basis = { result };
    slice.defeaters.push({ id: result + "-limit", target, basis, kind: "undercutting", status: "residual", statement: limit });
    if (single || result.startsWith("p76-dc-") || ["p76-ad-gem", "p76-ad-carbo"].includes(r.cohort)) {
      slice.defeaters.push({
        id: result + "-no-control", target, basis, kind: "undercutting", status: "open",
        statement: result.startsWith("p76-dc-") ? "Everyone underwent excision without radiation. There is no radiation control arm."
          : "This descriptive estimate has no control group and cannot establish a treatment effect.",
      });
    }
  }
}
