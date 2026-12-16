import { PaperResultSchema, type PaperResult } from "@/lib/paper-result";
import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { appendAdditions } from "./ingestion-pool";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { NEOADJUVANT_TNBC } from "./tnbc-residual/situations";

// Europe PMC fullTextXML. Hashes are of the response bytes before parsing.
const papers = {
  "42545411": "PMC13630848", // 07af05babc127138bf00b9acb136599080cc7c7ad0de41f462ad4aa4203eabd5
  "40421023": "PMC12104239", // 1714edc065d90a5ac80e58d1d53499a3f723b21c099fe1d17fafed67765a32b2
  "29310602": "PMC5759886", // 68265c01c06963bb216917e7fd17efb507ae23cd98f8d8736263145c6cb15ac6
  "40596034": "PMC12215188", // 125800ad20597ccefa382d4d485181c31f61054168657ca7be1f74dc7584bc8c
};
type Pmid = keyof typeof papers;
type Finding = Extract<PaperResult, { kind: "relative-effect" | "reported-percentage" | "observed-proportion" }>;
const tn: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"] };
const observation = (id: string) => ({ kind: "observation" as const, id });
const source = (pmid: Pmid, location: string, sourceSpan: string) => ({
  section: "full-text" as const, location, text: sourceSpan, url: `https://pmc.ncbi.nlm.nih.gov/articles/${papers[pmid]}/`,
});
const ci = (lower: number, upper: number) => ({ levelPercent: 95, lower, upper });

type Results = Record<string, PaperResult[]>;
const additions: Record<string, SliceAddition> = {};

// The receptor-specific TNBC row already exists without a citable id.
function cite(paperResults: Results, slice: SliceAddition, pmid: Pmid, finding: Finding, situation: Situation, endpoint: Endpoint,
  comparison: [string, string] | null, statement: string, limit: string, existing?: PaperResult) {
  const result = finding.id;
  if (!result || !finding.context) throw new Error("Expected a citable Pool 121 result with source context");
  const parsed = PaperResultSchema.parse(finding);
  if (existing) {
    if ("id" in existing && existing.id) throw new Error("Already bound: " + existing.id);
    const index = paperResults[pmid].indexOf(existing);
    if (index < 0) throw new Error("Mismatched publication for " + result);
    paperResults[pmid][index] = parsed;
  } else {
    paperResults[pmid].push(parsed);
  }
  const arms = comparison
    ? { intervention: [observation(comparison[0])], comparator: [observation(comparison[1])] }
    : { intervention: [{ kind: "strategy" as const, id: "neoadjuvant-chemoimmunotherapy" }], comparator: [] };
  const association = finding.kind === "relative-effect";
  const applicability: Record<string, string> = {};
  if (finding.subgroup) applicability.subgroup = limit;
  if (finding.analysis === "exploratory") applicability.analysis = limit;
  slice.bindings.push({ result, population: situation, endpoint, comparatorKind: comparison ? "active" : "none", ...arms });
  slice.claims.push({
    id: result, kind: association ? "prognosis" : "rate", statement, situation, ...arms,
    outcome: { endpoint, timeOrigin: finding.timeOrigin },
    evidence: [{ result, direction: "supports", inference: association ? "prognostic-association" : comparison ? "rate-description" : "single-arm", applicability }],
  });
  slice.defeaters.push({
    id: result + "-no-control", target: { claim: result }, basis: { result }, kind: "undercutting", status: "open",
    statement: limit,
  });
}

function sizeCohort(slice: SliceAddition, id: string, n: number, containedIn?: string) {
  const index = slice.cohorts.findIndex(c => c.id === id);
  if (index < 0) throw new Error("Missing cohort " + id);
  slice.cohorts[index] = { ...slice.cohorts[index], n, ...(containedIn && { containedIn }) };
}

function surgery(paperResults: Results, slice: SliceAddition) {
  const pmid = "42545411";
  const cohort = "ispy-surgery-tx-cohort";
  slice.cohorts.push(
    { id: "p121-young", n: 698, description: "I-SPY2 surgical analysis, age 45 or younger.", trial: "i-spy-2", containedIn: cohort },
    { id: "p121-young-40", n: 444, description: "I-SPY2 surgical analysis, age 40 or younger.", trial: "i-spy-2", containedIn: "p121-young" },
  );
  // The article does not specify the survival clock. Do not infer one from the parent trial.
  for (const r of paperResults[pmid]) {
    if (!("endpoint" in r)) continue;
    r.cohort ??= r.population.startsWith("Patients aged 40") ? "p121-young-40"
      : r.population.startsWith("Patients aged 45") ? "p121-young" : cohort;
  }
  const breast: Situation = { cancer: "breast-cancer", clinicalStage: ["II", "III"] };
  const ages: [string, string] = ["younger-age", "older-age"];
  const context = { location: "Methods", text: "The age cutoff of 45 years was chosen to align with other planned analyses looking at outcomes for young women on the I-SPY2.0 clinical trial. A subgroup analysis of women aged ≤ 40 years was also performed." };
  const limit = "The trial had no control arm assigning surgery. Patient preferences and missing genetic test results limit interpretation of these subgroup differences.";
  const byAge = (younger: number, older: number) => [
    { group: "Age 45 or younger", percent: younger }, { group: "Older than 45", percent: older },
  ];
  const subtypeSpan = "When evaluating breast surgery type by age groups within tumor receptor subtypes, patients aged ≤ 45 years had higher rates of mastectomy than patients aged > 45 years within the HR+HER2- (66.0% vs 53.3%, p < 0.001) and the TNBC (60.3% vs 47.4%, p = 0.002) subtypes. There was no difference in breast surgery type by age within the HER2+ subtype (62.0% vs 53.9%, p = 0.12).";
  function mastectomy(id: string, receptor: NonNullable<Situation["receptorStatus"]>[number], label: string,
    younger: number, older: number, hypothesisTest: { pValue: number; relation: "equal" | "less-than" }, existing?: PaperResult) {
    const subtype = id + "-cohort";
    slice.cohorts.push({ id: subtype, description: "I-SPY2 surgical analysis, " + label + ".", trial: "i-spy-2", containedIn: cohort });
    cite(paperResults, slice, pmid, {
      id, cohort: subtype, kind: "reported-percentage", endpoint: "Mastectomy within " + label, analysisUnit: "patients", assessment: "Definitive surgery after neoadjuvant systemic therapy",
      population: "I-SPY2 participants with " + label, groupBasis: "measured-characteristic",
      subgroup: { definition: label, basis: "measured-characteristic", containedIn: cohort },
      groups: byAge(younger, older), hypothesisTest,
      source: source(pmid, "Results, breast surgery by age and subtype", subtypeSpan), context,
    }, { ...breast, receptorStatus: [receptor] }, "treatment-received", ages,
    `For ${label}, ${younger}% of patients aged 45 or younger had mastectomy compared with ${older}% of older patients.`, limit, existing);
  }
  const existing = paperResults[pmid].find(r => r.kind === "reported-percentage" && r.endpoint === "Mastectomy within triple-negative breast cancer");
  if (!existing) throw new Error("Missing I-SPY2 mastectomy row");
  mastectomy("p121-mastectomy-tn", "triple-negative", "triple-negative breast cancer", 60.3, 47.4, { pValue: 0.002, relation: "equal" }, existing);
  mastectomy("p121-mastectomy-hr", "hr-positive-her2-negative", "hormone receptor-positive, HER2-negative breast cancer", 66, 53.3, { pValue: 0.001, relation: "less-than" });
  mastectomy("p121-mastectomy-her2", "her2-positive", "HER2-positive breast cancer", 62, 53.9, { pValue: 0.12, relation: "equal" });
  cite(paperResults, slice, pmid, {
    id: "p121-axillary-dissection", cohort, kind: "reported-percentage", endpoint: "Axillary lymph node dissection",
    population: "I-SPY2 surgical analysis", assessment: "At surgery after neoadjuvant systemic therapy",
    groupBasis: "measured-characteristic", groups: byAge(35, 34.6),
    hypothesisTest: { pValue: 0.9, relation: "equal" },
    source: source(pmid, "Results, extent of axillary surgery", "There were no significant differences in extent of axillary surgery between those aged ≤ 45 years and those aged > 45 years (SLN surgery: 65.0% vs 65.4%; ALND: 35.0% vs 34.6%, p = 0.9)"),
    context: { location: "Methods", text: "Axillary surgery was classified as sentinel lymph node (SLN) surgery or axillary lymph node dissection (ALND), with patients who had both SLN surgery and ALND categorized in the ALND group." },
  }, breast, "treatment-received", ages,
  "Axillary dissection was recorded in 35% of patients aged 45 or younger and 34.6% of older patients.",
  "The trial had no control arm assigning axillary surgery. Patients who had both procedures counted in the dissection group. Similar rates cannot establish equivalent outcomes.");
}

function chemoimmunotherapy(paperResults: Results, slice: SliceAddition) {
  const pmid = "40421023";
  const cohort = "chemoimmune-neo-pcr-cohort";
  for (const r of paperResults[pmid]) {
    if (!("endpoint" in r)) continue;
    r.cohort ??= cohort;
    if (r.endpoint.startsWith("Disease-free survival")) r.timeOrigin ??= "surgery";
  }
  const population = "Early triple-negative breast cancer treated with chemoimmunotherapy before surgery at Sun Yat-sen University Cancer Center";
  const context = { location: "Methods, endpoints", text: "The primary endpoint was pCR. The secondary endpoint was disease-free survival (DFS), defined as the time from surgery to the first recurrence, progression, or last follow-up (April 2024)." };
  const limit = "There was no control group without chemoimmunotherapy. The investigators selected cutoffs in the same small cohort. These associations cannot establish who benefits from adding immunotherapy.";
  function odds(marker: string, name: string, cutoff: number, span: string,
    crude: [number, number, number, number, "less-than" | "equal"], adjusted: [number, number, number, number, "equal"]) {
    for (const values of [crude, adjusted]) {
      const adjustedModel = values === adjusted;
      const [estimate, lower, upper, pValue, relation] = values;
      cite(paperResults, slice, pmid, {
        id: `p121-${marker}-${adjustedModel ? "adjusted" : "crude"}`, cohort, kind: "relative-effect", measure: "odds-ratio",
        endpoint: "Failure to achieve pathological complete response", endpointType: "surrogate", population,
        groupBasis: "measured-characteristic", group: `${name} above ${cutoff}`, referenceGroup: `${name} at or below ${cutoff}`,
        analysis: "exploratory", adjustment: adjustedModel ? "adjusted" : "unadjusted", model: { type: "logistic" },
        estimate, confidenceInterval: ci(lower, upper), hypothesisTest: { pValue, relation },
        source: source(pmid, "Table 2, " + (adjustedModel ? "multivariate" : "univariate") + " analysis for non-pCR", span), context,
      }, NEOADJUVANT_TNBC, "pathologic-complete-response", ["high-" + marker, "low-" + marker],
      `For a baseline ${name} above ${cutoff} versus at or below it, the ${adjustedModel ? "adjusted" : "unadjusted"} odds ratio for missing a complete pathological response was ${estimate}.`, limit);
    }
  }
  odds("plr", "platelet-to-lymphocyte ratio", 140.24, "Baseline PLR (>140.24 vs. ≤140.24) | 5.25 (2.08, 13.21) | <0.001 | 5.95 (1.70, 20.89) | 0.005",
    [5.25, 2.08, 13.21, 0.001, "less-than"], [5.95, 1.70, 20.89, 0.005, "equal"]);
  odds("siri", "systemic inflammation response index", 2.03, "Baseline SIRI (>2.03 vs. ≤2.03) | 5.07 (1.73, 14.87) | 0.003 | 4.77 (1.10, 20.78) | 0.037",
    [5.07, 1.73, 14.87, 0.003, "equal"], [4.77, 1.10, 20.78, 0.037, "equal"]);
  // Results disagree on the number with distant metastasis. Only use total progression.
  cite(paperResults, slice, pmid, {
    id: "p121-progression", cohort, kind: "observed-proportion", endpoint: "Disease progression during follow-up",
    population, assessment: "During follow-up after surgery", groupBasis: "single-group",
    groups: [{ group: "After chemoimmunotherapy and surgery", numerator: 13, denominator: 112 }],
    source: source(pmid, "Results, progression by response", "Moreover, among the 13 patients who experienced disease progression during follow-up, 8 (61.5%) patients had achieved PR, 4 (30.8%) had SD, and 1 (7.7%) had PD."),
    context: { location: "Results, patients", text: "A total of 112 patients were enrolled and divided into pCR (n=55) and non-pCR (n=57) groups." },
  }, NEOADJUVANT_TNBC, "clinical-progression", null, "During follow-up, 13 of 112 patients had disease progression.",
  "There was no control group. Follow-up varied, and the paper gives conflicting counts for distant metastases. This crude count cannot establish a treatment effect or a fixed-time risk.");
}

function sardinia(paperResults: Results, slice: SliceAddition) {
  const pmid = "29310602";
  const cohort = "p121-sardinia";
  slice.cohorts.push(
    { id: cohort, n: 841, description: "Sardinian patients with triple-negative breast cancer and follow-up for mortality." },
    { id: "p121-sardinia-dfs", n: 825, description: "Recurrence analysis excluding missing recurrence information and metastasis at diagnosis.", containedIn: cohort },
  );
  for (const r of paperResults[pmid]) {
    if (!("endpoint" in r)) continue;
    r.cohort ??= /node-positive/i.test(r.population) ? "node-ratio-os-cohort"
      : r.endpoint.startsWith("Disease-free survival") ? "p121-sardinia-dfs" : cohort;
    if (r.kind === "landmark-rate" || r.kind === "relative-effect") r.timeOrigin ??= "diagnosis";
  }
  // Use the second model in Table 2. Earlier extractions include estimates
  // adjusted only for centre and age, including the same T4 and pN3 contrasts.
  const context = { location: "Methods, survival definitions", text: "Overall survival (OS) was defined as the time between the date at diagnosis and the date of death (from any cause); disease-free survival (DFS) was defined as the time from the date at diagnosis to the date of local recurrence of TNBC, occurrence of other primary cancers, clinical metastatic diseases, death, or last follow-up visit, whichever occurred first." };
  function mortality(group: string, referenceGroup: string, estimate: number, lower: number, upper: number, span: string) {
    cite(paperResults, slice, pmid, {
      id: "p121-os-" + group.toLowerCase(), cohort, kind: "relative-effect", measure: "hazard-ratio",
      population: "Sardinian triple-negative breast cancer cohort, complete cases in the adjusted model",
      endpoint: "Overall survival", timeOrigin: "diagnosis", groupBasis: "measured-characteristic", group, referenceGroup,
      adjustment: "adjusted", model: { type: "cox" }, estimate, confidenceInterval: ci(lower, upper),
      source: source(pmid, "Table 2, mortality, HRb", span), context,
    }, tn, "overall-survival", [group.toLowerCase(), referenceGroup.toLowerCase()],
    `In the Sardinian cohort, the adjusted hazard ratio for death from any cause was ${estimate} for ${group} versus ${referenceGroup}.`,
    "There was no treatment control group. Missing vital status excluded many patients, and only complete records entered this model. Stage associations cannot determine treatment benefit.");
  }
  mortality("T2", "T1", 2.41, 1.40, 4.15, "T2 | 364 | 67 (18.4) | 2.71 (1.74–4.23) | 2.41 (1.40–4.15)");
  mortality("T3", "T1", 2.24, 1.00, 5.06, "T3 | 55 | 13 (23.6) | 2.85 (1.46–5.55) | 2.24 (1.00–5.06)");
  mortality("T4", "T1", 5.13, 2.21, 11.9, "T4 | 43 | 17 (39.5) | 8.13 (4.44–14.9) | 5.13 (2.21–11.9)");
  mortality("pN1", "pN0", 2.04, 1.22, 3.40, "pN1 | 185 | 42 (22.7) | 2.63 (1.69–4.10) | 2.04 (1.22–3.40)");
  mortality("pN2", "pN0", 3.11, 1.70, 5.68, "pN2 | 88 | 21 (23.9) | 3.54 (2.06–6.06) | 3.11 (1.70–5.68)");
  mortality("pN3", "pN0", 3.18, 1.51, 6.71, "pN3 | 46 | 19 (41.3) | 6.10 (3.44–10.8) | 3.18 (1.51–6.71)");
}

function seer(paperResults: Results, slice: SliceAddition) {
  const pmid = "40596034";
  const cohort = "seer-response-os-cohort";
  slice.cohorts.push({ id: "p121-seer", n: 3573, description: "SEER triple-negative invasive ductal breast cancer cohort after neoadjuvant chemotherapy." });
  for (const r of paperResults[pmid]) {
    if (!("endpoint" in r)) continue;
    r.cohort ??= r.population.startsWith("Training group") ? cohort : "p121-seer";
    if (r.kind === "relative-effect") r.timeOrigin ??= "diagnosis";
  }
  const context = { location: "Methods, endpoints", text: "The endpoints encompassed overall survival (OS) and cancer-specific survival (CSS). OS was defined as the time from diagnosis of TN-IDC to the last follow-up or death from any cause, and CSS was defined as the time from diagnosis of TN-IDC to death from the disease." };
  function survival(id: string, group: string, referenceGroup: string, estimate: number, lower: number, upper: number,
    pValue: number, span: string) {
    const response = referenceGroup === "complete response";
    const limit = response
      ? "There was no untreated control group. Response was measured after the survival clock started. Subsequent treatment information was incomplete, and the model was fitted in this same sample."
      : "There was no treatment control group. These are associations in the training sample. The model includes related measures of disease extent, which can affect individual estimates.";
    cite(paperResults, slice, pmid, {
      id: "p121-css-" + id, cohort, kind: "relative-effect", measure: "hazard-ratio", endpoint: "Cancer-specific survival",
      endpointDefinition: "Time from diagnosis to death from triple-negative invasive ductal breast cancer",
      timeOrigin: "diagnosis", population: "SEER training group after neoadjuvant chemotherapy for triple-negative invasive ductal breast cancer",
      groupBasis: response ? "observed-outcome" : "measured-characteristic", group, referenceGroup,
      adjustment: "adjusted", model: { type: "cox" }, estimate, confidenceInterval: ci(lower, upper),
      hypothesisTest: { pValue, relation: span.split("|").at(-1)?.includes("<") ? "less-than" : "equal", sidedness: "two-sided" },
      source: { ...source(pmid, "Table 4, multiple-factor analysis of cancer-specific survival", span),
        tableHeader: "HR(95%CI) | z(p) | HR(95%CI) | z(p)" }, context,
    }, NEOADJUVANT_TNBC, "disease-specific-survival", [id, referenceGroup.toLowerCase().replaceAll(" ", "-")],
    `In the SEER training group, the adjusted hazard ratio for breast cancer death was ${estimate} for ${group} versus ${referenceGroup}.`, limit);
  }
  survival("no-remission", "no remission", "complete response", 6.44, 4.71, 8.8, 0.001, "NR | 11.46(8.57–15.32) | 16.463 (< 0.001) | 6.44(4.71–8.8) | 11.694 (< 0.001)");
  survival("partial-response", "partial response", "complete response", 3.12, 2.40, 4.05, 0.001, "PR | 5.16(4.03–6.61) | 12.96 (< 0.001) | 3.12(2.40–4.05) | 8.473 (< 0.001)");
  survival("t2", "T2", "T1", 1.67, 1.04, 2.70, 0.034, "T2 | 1.33(1.04–1.69) | 2.304 (0.021) | 1.67(1.04–2.70) | 2.120 (0.034)");
  survival("t3-4", "T3 or T4", "T1", 2.38, 1.48, 3.84, 0.001, "T3-4 | 3.34(2.63–4.25) | 9.9079 (< 0.001) | 2.38(1.48–3.84) | 3.559 (< 0.001)");
  survival("n1", "N1", "N0", 1.31, 0.92, 1.86, 0.130, "N1 | 2.72(2.24–3.32) | 9.989 (< 0.001) | 1.31(0.92–1.86) | 1.515 (0.130)");
  survival("n2", "N2", "N0", 1.15, 0.76, 1.74, 0.496, "N2 | 5.57(4.4–7.05) | 14.282 (< 0.001) | 1.15(0.76–1.74) | 0.681 (0.496)");
  survival("n3", "N3", "N0", 1.89, 1.26, 2.84, 0.002, "N3 | 7.55(5.92–9.64) | 16.251 (< 0.001) | 1.89(1.26–2.84) | 3.080 (0.002)");
}

export function appendPool121Results(paperResults: Results) {
  const tnbc: SliceAddition = { claims: [], bindings: [], cohorts: [], defeaters: [] };
  chemoimmunotherapy(paperResults, tnbc);
  sardinia(paperResults, tnbc);
  seer(paperResults, tnbc);
  additions["tnbc-residual"] = tnbc;
  const breast: SliceAddition = { claims: [], bindings: [], cohorts: [], defeaters: [] };
  surgery(paperResults, breast);
  additions["breast-surgery"] = breast;
}

export function appendPool121(name: string, slice: SliceAddition) {
  if (name === "breast-surgery") sizeCohort(slice, "ispy-surgery-tx-cohort", 1737);
  if (name === "tnbc-residual") {
    sizeCohort(slice, "chemoimmune-neo-pcr-cohort", 112);
    sizeCohort(slice, "node-ratio-os-cohort", 319, "p121-sardinia");
    sizeCohort(slice, "seer-response-os-cohort", 2501, "p121-seer");
  }
  appendAdditions(additions, name, slice);
}
