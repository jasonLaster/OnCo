import { PaperResultSchema, type PaperResult, type PaperResultInput } from "@/lib/paper-result";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of each response before parsing.
// PMC6439562 36631ac02d806d1604aa25763e151f56d0a76964d2a8cb07555f5903435d5894
// PMC7754490 747316f4fa04d86b6d373e6ad72dc1d133d5469f1fbc375327e80090b5859b77
// PMC8277199 85723c3036831692735ba3ec89d6d1a1d6cd42eb76dc1ff00083b9512a3a3184
// PMC7819999 5f2202198ac42b5d4abe0341e8b0e5a33147fd76a82568418b7ecb24d08bd47a

type Rate = Extract<PaperResultInput, { kind: "observed-proportion" | "reported-percentage" }>;
type Span = { location: string; text: string };
type Reading = {
  key: string;
  endpoint: string;
  statement: string;
  limit: string;
  sourceSpan: Span;
  sourceContext: Span;
  sourceConflict?: Rate["sourceConflict"];
  analysis?: Rate["analysis"];
  value: Pick<Extract<Rate, { kind: "observed-proportion" }>, "kind" | "groups">
    | Pick<Extract<Rate, { kind: "reported-percentage" }>, "kind" | "groups">;
};
type Series = {
  pmid: string;
  pmcid: string;
  cohort: string;
  population: string;
  n: number;
  containedIn?: string;
  assay: string;
  assessment: string;
  unit: "lesions" | "specimens" | "tumours";
  readings: Reading[];
};

const span = (location: string, text: string): Span => ({ location, text });
const counted = (group: string, numerator: number, denominator: number) => ({
  kind: "observed-proportion" as const, groups: [{ group, numerator, denominator }],
});
const reported = (group: string, percent: number, bounds?: [number, number]) => ({
  kind: "reported-percentage" as const,
  groups: [{ group, percent, ...(bounds && { confidenceInterval: { levelPercent: 95, lower: bounds[0], upper: bounds[1] } }) }],
});

const thyroSeq = {
  pmid: "30419129", pmcid: "PMC6439562", assay: "ThyroSeq v3 genomic classifier",
  unit: "lesions", assessment: "Fine-needle aspiration with surgical pathology follow-up",
} as const;
const thyroOutcome = span("Methods, Study Outcomes", "The primary outcome was the sensitivity, specificity, NPV, and PPV of the multigene GC to predict the histopathologic diagnosis of benign nodule vs cancer/NIFTP in indeterminate thyroid nodules with Bethesda III and IV cytology.");
const thyroLimit = "The study required surgical follow-up and grouped noninvasive follicular thyroid neoplasms with papillary-like nuclear features (NIFTP) with cancer. Predictive values depend on the mix of nodules tested.";
const thyroTable = "Table 1, Bethesda III and IV combined";
const thyroSet = span("Results, Molecular Analysis", "Thus, 257 (90%) samples from 232 patients were informative for molecular analysis comprising the final study set. It included samples from 154 Bethesda III, 93 Bethesda IV, and 10 Bethesda V nodules.");
const thyroSeries: Series[] = [
  {
    ...thyroSeq, cohort: "p123-thyro", n: 257, population: "Informative Bethesda III to V thyroid nodules with surgical follow-up",
    readings: [
      {
        key: "negative", endpoint: "Negative classifier result", value: counted("Informative nodules", 152, 257),
        statement: "ThyroSeq returned a negative result for 152 of 257 informative Bethesda III to V nodules.",
        sourceSpan: span("Results, Molecular Analysis", "Molecular analysis yielded a negative test result in 152 (59%) samples and a positive result in 105 (41%) samples (eTable 4 in the Supplement)."),
        sourceContext: thyroSet, limit: "These are nodules with usable sequencing results. Some patients contributed more than one nodule.",
      },
      {
        key: "missed", endpoint: "Cancer among test-negative nodules", value: counted("Test-negative nodules", 5, 152),
        statement: "Surgery found cancer in 5 of 152 nodules with a negative ThyroSeq result across Bethesda III to V.",
        sourceSpan: span("Results, Overall Test Performance", "Of 152 test-negative samples in the study cohort, 5 (3%) were found to be false-negative, all having a GC score of 0."),
        sourceContext: span("Results, Overall Test Performance", "Among them, there were 4 papillary carcinomas and 1 minimally invasive follicular carcinoma."),
        limit: "The denominator is all negative tests, including Bethesda V. This does not estimate the fraction of all cancers missed.",
      },
    ],
  },
  {
    ...thyroSeq, cohort: "p123-thyro-primary", n: 247, containedIn: "p123-thyro",
    population: "Informative Bethesda III and IV nodules in the ThyroSeq primary analysis",
    readings: [
      {
        key: "sensitivity", endpoint: "Sensitivity for cancer or NIFTP", value: reported("Cancer or NIFTP", 94, [86, 98]),
        statement: "Among Bethesda III and IV nodules with cancer or NIFTP, ThyroSeq classified 94% as positive.",
        sourceSpan: span(thyroTable, "Sensitivity, 94 (86-98)"), sourceContext: thyroOutcome, analysis: "primary", limit: thyroLimit,
      },
      {
        key: "specificity", endpoint: "Specificity for benign histology", value: reported("Benign nodules", 82, [75, 87]),
        statement: "Among benign Bethesda III and IV nodules, ThyroSeq classified 82% as negative.",
        sourceSpan: span(thyroTable, "Specificity, 82 (75-87)"), sourceContext: thyroOutcome, analysis: "primary", limit: thyroLimit,
      },
      {
        key: "npv", endpoint: "Negative predictive value", value: reported("Test-negative nodules", 97, [93, 99]),
        statement: "Among Bethesda III and IV nodules with a negative ThyroSeq result, 97% were benign on surgical pathology.",
        sourceSpan: span(thyroTable, "NPV, 97 (93-99)"), sourceContext: thyroOutcome, analysis: "primary", limit: thyroLimit,
      },
      {
        key: "ppv", endpoint: "Positive predictive value", value: reported("Test-positive nodules", 66, [56, 75]),
        statement: "Among Bethesda III and IV nodules with a positive ThyroSeq result, 66% had cancer or NIFTP.",
        sourceSpan: span(thyroTable, "PPV, 66 (56-75)"), sourceContext: thyroOutcome, analysis: "primary", limit: thyroLimit,
      },
    ],
  },
];

const mptx = {
  pmid: "32767735", pmcid: "PMC7754490", unit: "lesions",
  assessment: "Archived aspirates compared with unanimous surgical pathology",
} as const;
const mptxTable = "Table 3, panel A, observed test performance";
const mptxThresholds = span("Statistical analysis", "For MPTX performance, diagnostic sensitivity was calculated at the threshold for negative MPTX results and diagnostic specificity was calculated at the threshold for positive MPTX results using 3 × 2 contingency tables comparing MPTX test results to unanimous consensus histopathology.");
const mptxValues = span("Statistical analysis", "The NPV of negative MPTX results, PPV of positive MPTX results, and rate of disease (ROD) in moderate MPTX results were determined using these 3 × 2 contingency tables. Moderate ROD is defined as the number of nodules with moderate MPTX test results that were malignant or NIFTP divided by the number of nodules with moderate MPTX test results.");
const mptxLimit = "Only resected nodules with unanimous pathology contributed. The observed values depend on this mix of cases. The study used different thresholds for sensitivity and specificity.";
const mptxSeries: Series[] = [
  {
    ...mptx, cohort: "p123-panel", n: 197, population: "Bethesda III to V nodules with unanimous surgical pathology in the multiplatform study",
    assay: "ThyGeNEXT mutation panel alone",
    readings: [
      {
        key: "ras", endpoint: "Individual RAS mutations among mutation panel false positives",
        value: counted("False-positive panel results", 36, 40),
        statement: "Individual RAS mutations accounted for 36 of 40 false positives on the mutation panel alone.",
        sourceSpan: span("Results, Observed expanded mutation panel test performance", "Notably, 90% (36/40) of all mutation panel false positive results were due to individual RAS mutations that were primarily found in benign adenomas (Table S1)."),
        sourceContext: span("Results, Observed expanded mutation panel test performance", "We first evaluated performance of the expanded mutation panel test by itself, without the addition of the microRNA risk classifier test (Table 1, ThyGeNEXT)."),
        limit: "The authors selected false positives for this analysis. It cannot show the risk of cancer among all nodules with a RAS mutation.",
      },
    ],
  },
  {
    ...mptx, cohort: "p123-mptx", containedIn: "p123-panel", n: 178, assay: "ThyGeNEXT and ThyraMIR (MPTX)",
    population: "Bethesda III and IV nodules with unanimous surgical pathology in the observed MPTX analysis",
    readings: [
      {
        key: "sensitivity", endpoint: "Observed sensitivity at the negative threshold", value: reported("Malignancy or NIFTP", 93, [82, 98]),
        statement: "The observed MPTX column reports 93% sensitivity at the negative threshold for Bethesda III and IV nodules.",
        sourceSpan: span(mptxTable, "93 (82‐98) Negative threshold"), sourceContext: mptxThresholds,
        sourceConflict: {
          location: "Results, Observed MPTX test performance",
          text: "High sensitivity (95%) for malignancy was achieved at the threshold for negative MPTX results in nodules with Bethesda III and IV cytology (Table 3A; n = 178; 30% disease prevalence).",
          note: "The prose gives the value in the adjusted column. The observed column is used here.",
        },
        limit: "The results text disagrees with the observed column. The threshold counts moderate as well as positive results as detecting disease.",
      },
      {
        key: "specificity", endpoint: "Observed specificity at the positive threshold", value: reported("Benign nodules", 90, [84, 95]),
        statement: "MPTX had 90% specificity at the positive threshold in Bethesda III and IV nodules.",
        sourceSpan: span(mptxTable, "90 (84‐95) Positive threshold"), sourceContext: mptxThresholds, limit: mptxLimit,
      },
      {
        key: "npv", endpoint: "Observed negative predictive value", value: reported("Negative MPTX", 95, [88, 99]),
        statement: "Among Bethesda III and IV nodules with a negative MPTX result, 95% were benign.",
        sourceSpan: span(mptxTable, "95 (88‐99)"), sourceContext: mptxValues, limit: mptxLimit,
      },
      {
        key: "ppv", endpoint: "Observed positive predictive value", value: reported("Positive MPTX", 74, [60, 86]),
        statement: "Among Bethesda III and IV nodules with a positive MPTX result, 74% had malignancy or NIFTP.",
        sourceSpan: span(mptxTable, "74 (60‐86)"), sourceContext: mptxValues, limit: mptxLimit,
      },
      {
        key: "moderate", endpoint: "Observed disease rate in the moderate category", value: reported("Moderate MPTX", 30, [17, 44]),
        statement: "Among Bethesda III and IV nodules with a moderate MPTX result, 30% had malignancy or NIFTP.",
        sourceSpan: span(mptxTable, "30 (17‐44)"), sourceContext: mptxValues,
        limit: "A moderate result left substantial uncertainty. The study grouped NIFTP with cancer and separately estimated a prevalence-adjusted rate.",
      },
    ],
  },
];

const afirma = {
  pmid: "34009369", pmcid: "PMC8277199", unit: "specimens", assay: "Afirma Xpression Atlas",
  assessment: "RNA sequencing of thyroid aspirates",
} as const;
const reanalysis = span("Materials and Methods", "Testing that was not performed clinically was done via analysis of the original RNA sequencing data file. No FNA samples were physically reprocessed. Blinded to clinical outcomes status, these samples were reanalyzed using the expanded Afirma XA pipeline.");
const panelLimit = "These figures describe the alterations this panel detected in submitted samples. They cannot predict response to a targeted drug.";
const variants = "Results, Overall prevalence of variants and fusions per Bethesda category";
const excision = "Results, Positive predictive value of ALK, BRAF, NTRK, and RET fusions";
const pathology = span(excision, "Consecutive cohorts of Bethesda III/IV nodules with ALK, BRAF, NTRK, or RET fusions (other than RET/PTC1 and RET/PTC3) that were submitted to Veracyte for molecular analysis were identified. Local surgical pathology diagnoses were sought with IRB approval. Only 1 nodule per patient was included.");
const excisionLimit = "Only a small subset with local excision pathology contributed. These proportions count carcinoma alone and cannot establish risk in unselected nodules.";
const afirmaSeries: Series[] = [
  {
    ...afirma, cohort: "p123-xa", n: 18286, population: "Afirma GSC suspicious Bethesda III or IV aspirates and Bethesda V or VI aspirates",
    readings: [
      {
        key: "suspicious", endpoint: "At least one alteration on the expanded panel in suspicious Bethesda III or IV aspirates",
        value: reported("GSC suspicious Bethesda III or IV", 44),
        statement: "The expanded Afirma panel found at least one alteration in 44% of Bethesda III or IV nodules classified as suspicious.",
        sourceSpan: span(variants, "Among all 16 594 GSC suspicious, cytologically indeterminate thyroid nodules (shown in Table 1), 42% had at least 1 alteration identified on the original Afirma XA panel. This percentage increased to 44% on the expanded Afirma XA panel with 7331 samples having at least 1 alteration."),
        sourceContext: reanalysis, limit: panelLimit,
      },
      {
        key: "v", endpoint: "At least one variant or fusion in Bethesda V aspirates", value: counted("Bethesda V", 534, 837),
        statement: "Afirma found at least one variant or fusion in 534 of 837 Bethesda V nodules.",
        sourceSpan: span(variants, "Among 837 Bethesda V nodules, 534 (64%) contained at least 1 variant or fusion."),
        sourceContext: reanalysis, limit: panelLimit,
      },
      {
        key: "vi", endpoint: "At least one variant or fusion in Bethesda VI aspirates", value: counted("Bethesda VI", 740, 855),
        statement: "Afirma found at least one variant or fusion in 740 of 855 Bethesda VI nodules.",
        sourceSpan: span(variants, "Among 855 Bethesda VI nodules, 740 (87%) contained at least 1 variant or fusion."),
        sourceContext: reanalysis, limit: panelLimit,
      },
    ],
  },
  {
    ...afirma, cohort: "p123-fusion", n: 64, unit: "lesions", assessment: "Local pathology after excision",
    population: "Bethesda III or IV fusion-positive nodules with excision pathology, excluding RET/PTC1 and RET/PTC3",
    readings: [
      {
        key: "alk", endpoint: "Malignancy with an ALK fusion", value: counted("ALK fusion", 9, 15),
        statement: "Local pathology found malignancy in 9 of 15 excised nodules with an ALK fusion.",
        sourceSpan: span(excision, "Fifteen ALK fusion partners included 10 STRN and 5 EML4. Nine (60%) were in malignant tumors (Fig. 3), whereas 6 (4 STRN and 2 EML4) were identified in adenomatoid or hyperplastic nodules (positive predictive value [PPV] = 60%)."),
        sourceContext: pathology, limit: excisionLimit,
      },
      {
        key: "braf", endpoint: "Carcinoma with a BRAF fusion", value: counted("BRAF fusion", 13, 17),
        statement: "Local pathology found carcinoma in 13 of 17 excised nodules with a BRAF fusion.",
        sourceSpan: span(excision, "Seventeen BRAF fusion partners included 5 AGK, 6 SND1, 2 CCNY, 2 MKRN1, 1 POR, and 1 MACF1. Final pathologic diagnoses included 13 carcinomas (76%), 1 noninvasive follicular thyroid neoplasm with papillary-like nuclear features (NIFTP) (AGK), and 3 follicular adenomas (1 each AGK, SND1, and MKRN1) (PPV = 76%)."),
        sourceContext: pathology, limit: excisionLimit,
      },
      {
        key: "ntrk", endpoint: "Carcinoma with an NTRK fusion", value: counted("NTRK fusion", 24, 25),
        statement: "Local pathology found carcinoma in 24 of 25 excised nodules with an NTRK fusion.",
        sourceSpan: span(excision, "Twenty-five NTRK fusion partners included 20 ETV6, 3 TPM3, and 2 RBPMS. Their excisional diagnoses included 24 carcinomas (96%) and 1 (ETV6) hyperplastic nodule (PPV = 96%)."),
        sourceContext: pathology, limit: excisionLimit,
      },
      {
        key: "ret", endpoint: "Carcinoma with a selected RET fusion", value: counted("Selected RET fusions", 6, 7),
        statement: "Local pathology found carcinoma in 6 of 7 excised nodules with a selected RET fusion. The remaining nodule was NIFTP.",
        sourceSpan: span(excision, "Seven RET fusion partners included 3 ERC1, 1 TRIM33, 1 AKAP13, 1 PRKAR1A, and 1 FKBP15. Excisional pathologic diagnoses included 6 carcinomas (86%) and 1 NIFTP (ERC1) (PPV = 100%)."),
        sourceContext: pathology, limit: "The reported predictive value includes NIFTP. The researchers also excluded two common RET fusions from this small series.",
      },
    ],
  },
];

const sarcoma = {
  pmid: "33479225", pmcid: "PMC7819999", unit: "tumours", assay: "Sarcoma DNA methylation classifier",
  assessment: "Validation against institutional diagnosis",
} as const;
const validation = "Results, Classifier performance validated in a clinical cohort";
const seriesContext = span(validation, "Next, the sarcoma classifier performance was validated on 428 additional cases, mostly representing relapsed and refractory soft tissue and bone tumours, enrolled in the MNP2.0, PTT2.0, INFORM or NCT MASTER trials, which are focused on molecular analysis");
const discordance = span(validation, "A discrepant classifier prediction with a calibrated classifier prediction score ≥0.9 was encountered in 59/428 cases (14%). In these cases, molecular data were screened for subtype-specific alterations.");
const validationLimit = "Most tumours were relapsed or refractory. The validation cohort lacked central pathology review, so agreement with the local diagnosis cannot establish diagnostic accuracy.";
const reviewLimit = "Only discordant predictions underwent this review. Molecular findings could not settle every disagreement, and the study did not measure the effect of changing treatment.";
const sarcomaSeries: Series[] = [
  {
    ...sarcoma, cohort: "p123-sarcoma", n: 428, population: "Soft tissue and bone tumours in the independent methylation validation series",
    readings: [
      {
        key: "classified", endpoint: "Classifier score reaching the reporting threshold", value: counted("Validation tumours", 322, 428),
        statement: "The sarcoma classifier reached the score threshold of 0.9 in 322 of 428 validation tumours.",
        sourceSpan: span(validation, "A calibrated score ≥0.9 was reached for 322 of 428 cases (75%)."),
        sourceContext: seriesContext, limit: validationLimit,
      },
      {
        key: "unclassified", endpoint: "Classifier score below the reporting threshold", value: counted("Validation tumours", 106, 428),
        statement: "The sarcoma classifier left 106 of 428 tumours below the score threshold of 0.9.",
        sourceSpan: span(validation, "The 0.9 threshold was not reached for 106 of 428 cases (25%)."),
        sourceContext: seriesContext, limit: "Low tumour content or a subtype missing from the reference set could prevent classification. A low score does not rule out sarcoma.",
      },
      {
        key: "matched", endpoint: "Agreement with institutional diagnosis", value: counted("Validation tumours", 263, 428),
        statement: "The predicted methylation class or family agreed with the local diagnosis in 263 of 428 validation tumours.",
        sourceSpan: span(validation, "The respective methylation class or -family matched with the institutional diagnosis in 263/428 cases (61%)."),
        sourceContext: seriesContext, limit: validationLimit,
      },
      {
        key: "discordant", endpoint: "Disagreement with institutional diagnosis above the reporting threshold", value: counted("Validation tumours", 59, 428),
        statement: "In 59 of 428 tumours, the classifier met the reporting threshold but disagreed with the local diagnosis.",
        sourceSpan: span(validation, "A discrepant classifier prediction with a calibrated classifier prediction score ≥0.9 was encountered in 59/428 cases (14%)."),
        sourceContext: seriesContext, limit: validationLimit,
      },
    ],
  },
  {
    ...sarcoma, cohort: "p123-discordant", n: 59, containedIn: "p123-sarcoma",
    population: "Discordant sarcoma predictions at or above the reporting threshold", assessment: "Review of subtype-specific molecular alterations",
    readings: [
      {
        key: "revised", endpoint: "Revision in favour of methylation class", value: counted("Discordant tumours", 29, 59),
        statement: "Reviewers revised the initial diagnosis in favour of the predicted class in 29 of 59 discordant cases.",
        sourceSpan: span(validation, "The initial diagnosis was revised in favour of the predicted methylation class in 29/59 cases."),
        sourceContext: discordance, limit: reviewLimit,
      },
      {
        key: "unresolved", endpoint: "Unresolved disagreement", value: counted("Discordant tumours", 26, 59),
        statement: "Reviewers could not resolve 26 of 59 disagreements between the sarcoma classifier and histology.",
        sourceSpan: span(validation, "In 26/59 cases the discrepancy between histological diagnosis and classifier prediction could not be resolved due to lack of entity specific mutations."),
        sourceContext: discordance, limit: reviewLimit,
      },
      {
        key: "retained", endpoint: "Retention of initial diagnosis", value: counted("Discordant tumours", 4, 59),
        statement: "Reviewers retained the initial diagnosis despite the classifier prediction in 4 of 59 discordant cases.",
        sourceSpan: span(validation, "The initial diagnosis was retained against the predicted methylation class in 4/59 cases (Fig. 4)."),
        sourceContext: discordance, limit: reviewLimit,
      },
    ],
  },
];

// As in Pool 96, the graph groups laboratory profiles under treatment-received.
// Keep the assay and the exact measurement on each binding and the unit on the
// result. None of these measurements describes response to a treatment.
export const pool123Results: Record<string, PaperResult[]> = {};
const additions: Record<string, SliceAddition> = {};
for (const series of [...thyroSeries, ...mptxSeries, ...afirmaSeries, ...sarcomaSeries]) {
  const { pmid, pmcid, cohort, n, containedIn, population, assay, unit, assessment } = series;
  const isSarcoma = pmid === sarcoma.pmid;
  const name = isSarcoma ? "soft-tissue-sarcoma" : "thyroid-treatment";
  const situation = { cancer: isSarcoma ? "sarcoma" : "thyroid" };
  const extra: SliceAddition = additions[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  extra.cohorts.push({ id: cohort, n, description: population, containedIn });
  for (const reading of series.readings) {
    const { key, endpoint, analysis, sourceSpan, sourceContext, sourceConflict, statement, limit, value } = reading;
    const result = cohort + "-" + key;
    const row: Rate = {
      ...value, id: result, cohort, population, endpoint, endpointType: "biomarker",
      groupBasis: "single-group", analysisUnit: unit, assessment, analysis,
      source: { section: "full-text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`, ...sourceSpan },
      context: sourceContext, sourceConflict,
    };
    (pool123Results[pmid] ??= []).push(PaperResultSchema.parse(row));
    const contrast = { intervention: [], comparator: [], assay: assay + ", " + endpoint };
    const id = result + "-claim";
    extra.bindings.push({ result, population: situation, ...contrast, comparatorKind: "none", endpoint: "treatment-received" });
    extra.claims.push({
      id, statement, situation, ...contrast, kind: "rate", outcome: { endpoint: "treatment-received" },
      evidence: [{ result, direction: "supports", inference: "rate-description" }],
    });
    extra.defeaters.push({
      id: result + "-no-control", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "open", statement: "There was no concurrent treatment control. " + limit,
    });
  }
}

export function appendPool123(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
