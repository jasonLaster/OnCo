import { PaperResultSchema, type PaperResult, type PaperResultInput } from "@/lib/paper-result";
import type { Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 of the original JATS documents.
export const pool115Sources = {
  "37046096": "PMC10115649", // 9dc62fd2805809e0d9e648d983a069dd60cb8468d95109e81c839036bf604e1f
  "29216356": "PMC5889041", // 4793979d04676161b6c3f45d600cd55873efb70f70de6858a3eef8e40ab76132
  "41778185": "PMC12950885", // 3ab0f8e02d0a085cd98e65050afe4cbd35a85b66fa506725c72e334aefaf3d13
  "40847388": "PMC12374289", // 8f55d29d9637a667c8b54c5b97eb1b70f102c2efb501a368f534195ce39b61ba
};

type Clinical = Extract<PaperResultInput, { endpoint: string }>;
type Finding = Extract<Clinical, { kind: "relative-effect" | "reported-percentage" | "continuous-summary" }>;
type Row<T extends Finding = Finding> = T extends Finding ? Omit<T, "source" | "context" | "population" | "id" | "cohort"> : never;
const additions: Record<string, SliceAddition> = {};
export const pool115Results: Record<string, PaperResult[]> = {};

function study(pmid: keyof typeof pool115Sources, name: string, situation: Situation, cohorts: SliceAddition["cohorts"]) {
  const slice: SliceAddition = additions[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  slice.cohorts.push(...cohorts);
  const results: PaperResult[] = [];
  pool115Results[pmid] = results;
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pool115Sources[pmid] + "/";

  return (key: string, cohort: string, endpoint: Endpoint, inference: EvidenceLine["inference"],
    sourceSpan: { location: string; text: string }, sourceContext: { location: string; text: string },
    row: Row, statement: string, limit: string) => {
    const result = "p115-" + key;
    const population = cohorts.find(c => c.id === cohort)!.description;
    results.push(PaperResultSchema.parse({
      ...row, id: result, cohort, population, source: { section: "full-text", url, ...sourceSpan }, context: sourceContext,
    }));

    const id = result + "-claim";
    const single = row.groupBasis === "single-group";
    const paired = row.groupBasis === "repeated-measurement";
    const contrast = {
      intervention: paired ? [{ kind: "observation" as const, id: "exona-exo1000" }] : [],
      comparator: paired ? [{ kind: "observation" as const, id: "ctdna-beaming" }] : [],
      regimen: row.kind === "relative-effect"
        ? row.perUnit ?? (row.group + " versus " + row.referenceGroup)
        : row.endpoint,
    };
    slice.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: single ? "none" : "observation" });
    const applicability: Record<string, string> = {};
    if (row.subgroup) applicability.subgroup = row.subgroup.definition + ". " + limit;
    slice.claims.push({
      id, statement, situation, ...contrast, kind: endpoint === "overall-survival" || inference === "prognostic-association" ? "prognosis" : "rate",
      outcome: { endpoint, timeOrigin: row.timeOrigin },
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting", target: { claim: id }, basis: { result },
      status: single ? "open" : "residual", statement: single ? "There was no concurrent control group. " + limit : limit,
    });
  };
}

export function appendPool115(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts], bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims], defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const ci = (lower: number, upper: number) => ({ levelPercent: 95, lower, upper });
const test = (pValue: number) => ({ pValue, relation: "equal" as const });

// TRACERx. The DFS clock starts at registration, even though sampling was at surgery.
const tracer = study("37046096", "nsclc-resected", { cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"] }, [
  { id: "p115-tracerx", description: "TRACERx, operable NSCLC with tumour sequencing eligible for survival analysis", n: 392,
    trial: "tracerx", overlapsWith: ["tracerx-plasma-cohort"] },
]);
const dfsContext = { location: "Methods, Prognosis analyses", text: "With these considerations, a total of 392 patients were eligible for survival analyses. DFS was defined as the period from the date of registration to the time of radiological confirmation of the recurrence of the primary tumour registered for TRACERx or the time of death by any cause." };
const heterogeneity = "a significant association was observed between SCNA ITH and shorter DFS (Fig. 4a; hazard ratio (HR) = 1.38, 95% CI = 1.03–1.83), and no significant relationship was observed between mutational ITH and DFS (Fig. 4b; HR = 0.85, 95% CI = 0.64–1.13).";
const doubling = "we found that the presence of a subclonal WGD event was significantly associated with shorter DFS (subclonal WGD compared with no WGD, HR = 1.63, 95% CI = 1.08–2.47; subclonal WGD compared with truncal WGD, HR = 1.56, 95% CI = 1.11–2.22; Fig. 4d and Extended Data Fig. 10e).";
const expansion = "Patients with tumours with large recent subclonal expansions were associated with significantly shorter DFS (split by the median, HR = 1.70, 95% CI =  1.27–2.28; or as a continuous variable, HR = 1.32 per 0.3 increase in recent clonal expansion score, 95% CI = 1.12–1.55; Fig. 4e, Extended Data Fig. 10g and Methods).";
const adjusted = "Finally, we combined our previous (SCNA ITH) and two new ITH-based prognostic indicators (subclonal WGD and recent subclonal expansion) in a multivariable model that included tumour stage, age, pack-years, histology and adjuvant therapy status. Recent subclonal expansion score, but not SCNA ITH or subclonal WGD, remained a significant predictor of DFS (split by the median, HR = 1.53, 95% CI = 1.13–2.1; or as a continuous variable, HR = 1.25 per 0.3 increase, 95% CI = 1.06–1.5; Fig. 4h).";
const selection = "The survival analysis required enough tumour regions for sequencing. A prognostic marker cannot establish who benefits from treatment.";
const correlated = "The markers came from the same tumours. Only recent subclonal expansion retained a significant association in the joint model.";
const modelLimit = "The model adjusts for clinical factors and other genomic markers in the same cohort. Its predictive performance in a new population is unknown.";

function dfs(key: string, text: string, predictor: { group: string; referenceGroup: string } | { perUnit: string },
  estimate: number, lower: number, upper: number, statement: string, limit: string, joint = false) {
  tracer("tracerx-" + key, "p115-tracerx", "disease-free-survival", "prognostic-association",
    { location: "Genomic ITH and prognosis", text }, dfsContext, {
      kind: "relative-effect", measure: "hazard-ratio", endpoint: "Disease-free survival",
      endpointDefinition: "Radiologically confirmed recurrence of the registered primary tumour or death from any cause",
      groupBasis: "measured-characteristic", timeOrigin: "registration", ...predictor,
      estimate, confidenceInterval: ci(lower, upper),
      ...(joint && { adjustment: "adjusted", model: { type: "cox", covariates: [
        "SCNA heterogeneity", "Subclonal whole genome doubling", "Tumour stage", "Age", "Pack-years", "Histology", "Adjuvant therapy status",
      ] } }),
    }, statement, limit);
}
dfs("scna", heterogeneity, { group: "High copy number heterogeneity", referenceGroup: "Low copy number heterogeneity" }, 1.38, 1.03, 1.83,
  "Greater variation in copy number changes across tumour regions was associated with shorter disease-free survival in TRACERx.", correlated);
dfs("mutation", heterogeneity, { group: "High mutational heterogeneity", referenceGroup: "Low mutational heterogeneity" }, 0.85, 0.64, 1.13,
  "The interval for mutational heterogeneity included no difference in disease-free survival in TRACERx.", selection);
dfs("subclonal", doubling, { group: "Subclonal whole genome doubling", referenceGroup: "No whole genome doubling" }, 1.63, 1.08, 2.47,
  "Disease-free survival was shorter with subclonal whole genome doubling than with no genome doubling.", correlated);
dfs("subclonal-truncal", doubling, { group: "Subclonal whole genome doubling", referenceGroup: "Truncal whole genome doubling" }, 1.56, 1.11, 2.22,
  "Disease-free survival was shorter with subclonal than with truncal whole genome doubling.", correlated);
dfs("truncal", "By contrast, tumours with one or more truncal, but not a subclonal, WGD had a similar prognosis to those without any WGD event (HR = 1.04, 95% CI = 0.73–1.49).", { group: "Truncal whole genome doubling only", referenceGroup: "No whole genome doubling" }, 1.04, 0.73, 1.49,
  "For truncal whole genome doubling alone versus no doubling, the interval included no difference in disease-free survival.", selection);
const split = { group: "Higher recent subclonal expansion score", referenceGroup: "Lower score, split at the median" };
const continuous = { perUnit: "Per 0.3 increase in recent subclonal expansion score" };
dfs("expansion", expansion, split, 1.70, 1.27, 2.28,
  "Patients with higher recent subclonal expansion scores had shorter disease-free survival in TRACERx.", selection);
dfs("expansion-continuous", expansion, continuous, 1.32, 1.12, 1.55,
  "The hazard of recurrence or death rose with the recent subclonal expansion score when analysed on a continuous scale.", selection);
dfs("adjusted", adjusted, split, 1.53, 1.13, 2.1,
  "The association between higher recent subclonal expansion and shorter disease-free survival persisted after adjustment.", modelLimit, true);
dfs("adjusted-continuous", adjusted, continuous, 1.25, 1.06, 1.5,
  "In the adjusted model, the hazard of recurrence or death increased with the continuous expansion score.", modelLimit, true);

// TIGER-X. Matched plasma assays, with different tissue-positive denominators by mutation.
const tiger = study("29216356", "metastatic-nsclc", { cancer: "egfr-mutant-nsclc" }, [
  { id: "p115-tiger", description: "TIGER-X advanced EGFR-mutant NSCLC plasma study", n: 84 },
  { id: "p115-tiger-a", description: "TIGER-X representative sample", n: 56, containedIn: "p115-tiger", overlapsWith: ["p115-tiger-b", "p115-tiger-c"] },
  { id: "p115-tiger-b", description: "TIGER-X low T790M copy number by BEAMing", n: 50, containedIn: "p115-tiger", overlapsWith: ["p115-tiger-c"] },
  { id: "p115-tiger-c", description: "TIGER-X intrathoracic disease (M0/M1a)", n: 21, containedIn: "p115-tiger" },
]);
const tigerContext = { location: "Results, Patient characteristics", text: "The subjects in this study (n = 84) fell into three partially overlapping subgroups as illustrated in Figure 1. Patients in subgroup A (n = 56) were chosen to be representative of the TIGER-X study population, and an additional n = 28 analytically challenging patients were selected based on prior BEAMing data to make up subgroup B (n = 50) consisting of cases with low-copy T790M (<10 copies/mL). Patients in subgroup C (n = 21) all have intrathoracic metastatic disease (M0/M1a), a clinical feature which has been shown previously to be especially challenging for EGFR mutation detection using ctDNA [13, 17]." };
const pairedLimit = "The assays used different platforms and different starting material. The overlapping groups cannot provide independent confirmation.";
const lowLimit = "Selection relied on the BEAMing result itself, which can favour the other assay. This group overlaps the representative sample.";
const chestLimit = "Few tissue-positive samples were available and the groups overlap. These detection rates cannot establish a survival benefit from testing.";
const paired = {
  a: "All 84 plasma samples were tested with EXO1000, using exoNA, and compared with existing data by BEAMing, using ctDNA only. In 54 samples with valid tumor tissue, from subgroup A, the sensitivity of using exoNA (98%, 53/54) was significantly higher (P = 0.004, Supplementary material S3, available at Annals of Oncology online) than ctDNA (82%, 44/54) for activating EGFR mutations. Similarly, the sensitivity for the T790M mutation was higher for exoNA (90%, 44/49) than for ctDNA (84%, 41/49) (Table 2).",
  b: "This difference in sensitivity between the two methods increased in subgroup B (n = 50), with sensitivity 81% (39/48) for exoNA and 58% (28/48) for ctDNA for activating EGFR mutations (P = 0.003), and 61% (23/38) over 53% (20/38) for T790M (P = 0.5, Supplementary material S4, available at Annals of Oncology online).",
  c: "The difference between the two approaches was greatest in subgroup C (n = 21) of patients with intrathoracic (M0/M1a) disease, where the sensitivity for activating mutations was 74% (14/19) for exoNA and only 26% (5/19) for ctDNA (P = 0.003), and 31% (5/16) and 19% (3/16), respectively, for T790M, although not significant (P = 0.5, Table 2).",
};

function detection(group: keyof typeof paired, marker: "activating" | "t790m", denominator: number,
  exo: [number, number], dna: [number, number], pValue: number, statement: string, limit: string) {
  const mutation = marker === "activating" ? "Activating EGFR mutation" : "EGFR T790M";
  const footnote = group === "a" && marker === "t790m";
  tiger("tiger-" + group + "-" + marker, "p115-tiger-" + group, "ctdna-detection", "observational-comparison",
    { location: "Results, Concordance of tumor and plasma mutations", text: paired[group] },
    footnote ? { location: "Table 2 footnote b", text: "P-value (exoNA versus ctDNA) is 0.004 for activating mutations and 0.25 for T790M." } : tigerContext, {
      kind: "reported-percentage", endpoint: mutation + " detection in plasma among tissue-positive cases",
      endpointType: "biomarker", groupBasis: "repeated-measurement", assessment: "Pretreatment plasma",
      subgroup: { definition: { a: "Representative sample", b: "Low T790M copy number", c: "Intrathoracic disease" }[group], basis: "measured-characteristic" },
      hypothesisTest: test(pValue), nAnalysed: denominator,
      groups: [
        { group: "EXO1000 on exoNA", numerator: exo[0], denominator, percent: exo[1] },
        { group: "BEAMing on ctDNA", numerator: dna[0], denominator, percent: dna[1] },
      ],
    }, statement, limit);
}
detection("a", "activating", 54, [53, 98], [44, 82], 0.004,
  "In the representative TIGER-X sample, the combined assay detected more tissue-confirmed activating EGFR mutations than BEAMing.", pairedLimit);
detection("a", "t790m", 49, [44, 90], [41, 84], 0.25,
  "In the representative TIGER-X sample, the difference in detection of the resistance mutation was uncertain.", pairedLimit);
detection("b", "activating", 48, [39, 81], [28, 58], 0.003,
  "Among patients selected for low resistance mutation counts, the combined assay detected more activating EGFR mutations than BEAMing.", lowLimit);
detection("b", "t790m", 38, [23, 61], [20, 53], 0.5,
  "In the low-copy group, the difference in detection of the resistance mutation was uncertain.", lowLimit);
detection("c", "activating", 19, [14, 74], [5, 26], 0.003,
  "In patients with disease confined to the chest, the combined assay detected more tissue-confirmed activating EGFR mutations than BEAMing.", chestLimit);
detection("c", "t790m", 16, [5, 31], [3, 19], 0.5,
  "In patients with disease confined to the chest, both assays missed most tissue-confirmed resistance mutations.", chestLimit);

// SOLCA Quito. The direction of the survival contrast follows the results and abstract.
const quito = study("41778185", "gynae-endometrial-cervical", { cancer: "cervical" }, [
  { id: "p115-quito", description: "Women treated for cervical cancer at SOLCA Quito across all reported stages", n: 1363 },
]);
const pathway = { location: "Methods", text: "This included patients whose initial approach was in the public health system with subsequent referral to SOLCA (Group 1) for complementary treatment or those with an initial comprehensive approach at the SOLCA Oncology Hospital in Quito (Group 2). The primary outcome was defined as overall survival, understood as the time from diagnosis to death or the end of the follow-up period." };
quito("quito-survival", "p115-quito", "overall-survival", "observational-comparison",
  { location: "Results, Survival analysis", text: "Kaplan-Meier survival analysis indicated differences in survival outcomes between Groups 2 and 1, with an HR: 0.85 (95% confidence interval: 0.73–1), p = 0.06 (Figure 2)." }, pathway, {
    kind: "relative-effect", endpoint: "Overall survival", measure: "hazard-ratio", analysis: "primary",
    group: "Comprehensive care at SOLCA", referenceGroup: "Public system followed by referral to SOLCA",
    groupBasis: "received-treatment", timeOrigin: "diagnosis", estimate: 0.85, confidenceInterval: ci(0.73, 1), hypothesisTest: test(0.06),
  }, "Across stages in Quito, the confidence interval for the hazard of death included no difference between initial care at SOLCA and public referral.",
  "Stage and access to care could differ by referral pathway. The methods describe inferring hazards from curves and reverse the group order used in the results.");
quito("quito-wait", "p115-quito", "time-to-treatment", "observational-comparison",
  { location: "Results, Time of treatment initiation", text: "The average time to treatment initiation, defined as the administration of any oncological therapeutic modality (surgical, radiotherapy or systemic), was 162 days for Group 1 and 62 days for Group 2. The test revealed a statistically significant difference between the two groups (p = 0.004) (Figure 1)." }, pathway, {
    kind: "continuous-summary", endpoint: "Time to first cancer treatment", groupBasis: "received-treatment",
    measure: "Mean waiting time", measureUnit: "days", hypothesisTest: test(0.004),
    groups: [
      { group: "Public system followed by referral to SOLCA", summary: { statistic: "mean", value: 162 } },
      { group: "Comprehensive care at SOLCA", summary: { statistic: "mean", value: 62 } },
    ],
    sourceConflict: { location: "Table 1", text: "Overall survival (mean in days) | 162.2 | 61.9 | 0.004",
      note: "The table labels the means as survival. The abstract and the results prose identify them as waiting times and round them to whole days." },
  }, "Women referred from the public system waited longer on average to start cervical cancer treatment than women seen at SOLCA from the outset.",
  "The study included only women who reached SOLCA. The waiting times cannot separate the referral process from other barriers to care.");

// The Syrian series counted treatments received. Patients could receive both treatments.
const syria = study("40847388", "ovarian-maintenance", { cancer: "ovarian" }, [
  { id: "p115-syria", description: "Primary ovarian cancer recorded at three Syrian university hospitals during the conflict", n: 531 },
]);
const syriaContext = { location: "Results", text: "Between January 2017 and July 2021, a total of 531 patients with primary OC were retrieved from the archives of medical records." };
const treatment = { location: "Results", text: "A total of 500 patients (94.2%) received chemotherapy, while 396 patients (74.6%) underwent surgery. Additionally, 13 patients (2.4%) did not receive either treatment." };
function received(key: string, endpoint: string, numerator: number, percent: number, statement: string, limit: string) {
  syria("syria-" + key, "p115-syria", "treatment-received", "single-arm", treatment, syriaContext, {
    kind: "reported-percentage", endpoint, assessment: "Recorded treatment during hospital care", groupBasis: "single-group",
    groups: [{ group: "All primary ovarian cancers", numerator, denominator: 531, percent }],
  }, statement, limit);
}
received("chemotherapy", "Chemotherapy received", 500, 94.2,
  "In the Syrian hospital series, 94.2% of patients with ovarian cancer received chemotherapy.",
  "Referral hospitals may miss people unable to reach care during the conflict. Receipt does not establish completion or benefit.");
received("surgery", "Surgery received", 396, 74.6,
  "In the Syrian hospital series, 74.6% of patients with ovarian cancer underwent surgery.",
  "The records do not establish who was fit for surgery or whether all visible tumour was removed.");
received("neither", "Neither surgery nor chemotherapy received", 13, 2.4,
  "In the Syrian hospital series, 2.4% of patients with ovarian cancer received neither surgery nor chemotherapy.",
  "The records cannot distinguish a medical reason for omitting treatment from lack of access.");
